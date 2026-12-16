from decimal import DecimalException

from fastapi import APIRouter, Request

from app.core.errors import ApiError
from app.schemas.common import ErrorEnvelope, Meta, SuccessEnvelope
from app.schemas.quick_assessment import QuickAssessmentRequest, QuickAssessmentResult
from app.services.quick_assessment import assess_quick


router = APIRouter()


def meta(request: Request) -> Meta:
    return Meta(request_id=request.state.request_id)


@router.post(
    "/assessments/quick",
    response_model=SuccessEnvelope[QuickAssessmentResult],
    responses={422: {"model": ErrorEnvelope}},
)
def quick_assessment(payload: QuickAssessmentRequest, request: Request) -> SuccessEnvelope[QuickAssessmentResult]:
    try:
        result = assess_quick(payload, request.app.state.settings)
    except (DecimalException, OverflowError) as exc:
        raise ApiError(422, "INVALID_INPUT", "The capacities or consumption produce a result outside the supported numeric range.") from exc
    return SuccessEnvelope(data=result, meta=meta(request))

