from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException
import httpx

from app.api.v1.auth import router as auth_router
from app.api.v1.ml import router as ml_router
from app.api.v1.quick_assessment import router as quick_router
from app.api.v1.reports import router as reports_router
from app.core.config import Settings, get_settings
from app.core.errors import ApiError, error_response
from app.core.request_context import RequestContext, response_meta
from app.schemas.common import ErrorDetail, HealthData, ReadinessData, SuccessEnvelope
from app.services.soh_model import ModelState, load_soh_model
from app.services.supabase import Supabase


logger = logging.getLogger(__name__)
HTTP_ERRORS = {
    400: ("BAD_REQUEST", "The request body could not be read."),
    404: ("NOT_FOUND", "Endpoint not found."),
    405: ("METHOD_NOT_ALLOWED", "Method not allowed."),
    413: ("REQUEST_TOO_LARGE", "Request exceeds the size limit."),
    415: ("UNSUPPORTED_MEDIA_TYPE", "Unsupported request content type."),
}


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    csv_path = f"{settings.api_v1_prefix}/ml/predict-csv"

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        application.state.soh_model = load_soh_model(settings)
        async with httpx.AsyncClient(timeout=8, follow_redirects=False, trust_env=False) as http:
            application.state.supabase = Supabase(settings, http)
            yield

    application = FastAPI(
        title="EV Insight API",
        version="1.0.0",
        debug=settings.debug and settings.app_env == "development",
        lifespan=lifespan,
    )
    application.state.settings = settings
    application.state.soh_model = ModelState(reason="model_not_initialized")
    application.add_middleware(
        RequestContext, csv_path=csv_path, max_upload_bytes=settings.max_upload_bytes
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type", "X-Request-ID"],
        expose_headers=["X-Request-ID"],
    )

    @application.middleware("http")
    async def private_cache_control(request: Request, call_next):
        response = await call_next(request)
        path = request.url.path
        for namespace in ("auth", "reports"):
            prefix = f"{settings.api_v1_prefix}/{namespace}"
            if path == prefix or path.startswith(prefix + "/"):
                response.headers["Cache-Control"] = "no-store"
                break
        return response

    @application.exception_handler(ApiError)
    async def handle_api_error(request: Request, exc: ApiError):
        return error_response(request, exc)

    @application.exception_handler(RequestValidationError)
    async def handle_validation(request: Request, exc: RequestValidationError):
        details = []
        for issue in exc.errors():
            location = issue.get("loc", ())
            if location and location[0] == "body":
                location = location[1:]
            field = ".".join(map(str, location)) or "body"
            details.append(ErrorDetail(field=field, issue=issue.get("msg", "Invalid value")))
        return error_response(request, ApiError(422, "INVALID_INPUT", "Request validation failed.", details))

    @application.exception_handler(HTTPException)
    async def handle_http_error(request: Request, exc: HTTPException):
        code, message = HTTP_ERRORS.get(exc.status_code, ("HTTP_ERROR", "Request failed."))
        if request.url.path.rstrip("/").endswith(csv_path):
            if exc.status_code == 400:
                code, message = "INVALID_CSV", "Send one CSV file in the multipart field file."
            elif exc.status_code == 413:
                code = "FILE_TOO_LARGE"
        return error_response(request, ApiError(exc.status_code, code, message), exc.headers)

    @application.exception_handler(Exception)
    async def handle_unexpected(request: Request, exc: Exception):
        logger.exception("Unhandled request error; request_id=%s", request.state.request_id)
        return error_response(request, ApiError(500, "INTERNAL_ERROR", "An unexpected server error occurred."))

    @application.get("/health", response_model=SuccessEnvelope[HealthData], tags=["health"])
    def health(request: Request):
        return SuccessEnvelope(data=HealthData(service=settings.app_name), meta=response_meta(request))

    @application.get("/health/ready", response_model=SuccessEnvelope[ReadinessData], tags=["health"])
    def ready(request: Request):
        status = request.app.state.soh_model
        data = ReadinessData(
            ml_analysis="available" if status.model else "unavailable",
            ml_reason=status.reason,
        )
        return SuccessEnvelope(data=data, meta=response_meta(request))

    application.include_router(quick_router, prefix=settings.api_v1_prefix, tags=["assessments"])
    application.include_router(ml_router, prefix=settings.api_v1_prefix)
    application.include_router(auth_router, prefix=settings.api_v1_prefix)
    application.include_router(reports_router, prefix=settings.api_v1_prefix)
    return application


app = create_app()
