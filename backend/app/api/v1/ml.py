from typing import Annotated

from fastapi import APIRouter, File, Request, UploadFile

from app.api.v1.router import meta
from app.schemas.advanced import BatchPrediction, PackFeatures, PredictionRow, SinglePrediction
from app.schemas.common import ErrorEnvelope, SuccessEnvelope, Warning
from app.services.prediction_csv import validate_csv_upload
from app.services.soh_model import SYNTHETIC_WARNING, warnings_for_prediction


router = APIRouter(prefix="/ml", tags=["advanced analysis"])
COMMON_ERRORS = {
    422: {"model": ErrorEnvelope},
    500: {"model": ErrorEnvelope},
    503: {"model": ErrorEnvelope},
}


def synthetic_warning() -> Warning:
    return Warning(code="SYNTHETIC_DATA_MODEL", message=SYNTHETIC_WARNING)


@router.post(
    "/predict",
    response_model=SuccessEnvelope[SinglePrediction],
    responses={413: {"model": ErrorEnvelope}, **COMMON_ERRORS},
)
def predict(payload: PackFeatures, request: Request) -> SuccessEnvelope[SinglePrediction]:
    model = request.app.state.soh_model.require_model()
    (prediction,) = model.predict([payload])
    return SuccessEnvelope(
        data=SinglePrediction(
            **model.details(),
            predicted_soh_percent=prediction,
            warnings=[synthetic_warning(), *warnings_for_prediction(prediction)],
        ),
        meta=meta(request),
    )


@router.post(
    "/predict-csv",
    response_model=SuccessEnvelope[BatchPrediction],
    responses={**COMMON_ERRORS, **{status: {"model": ErrorEnvelope} for status in (400, 413, 415)}},
    form_limits={"max_files": 1, "max_fields": 0},
)
def predict_csv(
    request: Request, file: Annotated[UploadFile, File(description="CSV containing the eight ordered pack features")]
) -> SuccessEnvelope[BatchPrediction]:
    model = request.app.state.soh_model.require_model()
    rows = validate_csv_upload(file, request.app.state.settings)
    results = [
        PredictionRow(row_number=number, predicted_soh_percent=prediction, warnings=warnings_for_prediction(prediction))
        for number, prediction in enumerate(model.predict(rows), start=1)
    ]
    return SuccessEnvelope(
        data=BatchPrediction(
            **model.details(), row_count=len(results), predictions=results, warnings=[synthetic_warning()]
        ),
        meta=meta(request),
    )
