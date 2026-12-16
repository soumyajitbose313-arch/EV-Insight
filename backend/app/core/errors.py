from fastapi import Request
from fastapi.responses import JSONResponse

from app.schemas.common import ErrorBody, ErrorDetail, ErrorEnvelope, Meta


class ApiError(Exception):
    def __init__(
        self, status: int, code: str, message: str, details: list[ErrorDetail] | None = None
    ) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message
        self.details = details or []


def error_response(
    request: Request, error: ApiError, headers: dict[str, str] | None = None
) -> JSONResponse:
    request_id = request.state.request_id
    envelope = ErrorEnvelope(
        error=ErrorBody(code=error.code, message=error.message, details=error.details),
        meta=Meta(request_id=request_id),
    )
    return JSONResponse(
        status_code=error.status,
        content=envelope.model_dump(mode="json"),
        headers={**(headers or {}), "X-Request-ID": request_id},
    )
