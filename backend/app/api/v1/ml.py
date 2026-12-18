from functools import lru_cache
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, File, Request, UploadFile
from pydantic import BaseModel, ConfigDict, Field, FiniteFloat, ValidationError

from app.core.errors import ApiError
from app.core.request_context import response_meta
from app.schemas.advanced import FEATURE_NAMES, BatchPrediction, PackFeatures, PredictionRow, SinglePrediction
from app.schemas.common import ErrorEnvelope, SuccessEnvelope, Warning
from app.services.prediction_csv import validate_csv_upload
from app.services.soh_model import SYNTHETIC_WARNING, ArtifactMetadata, warnings_for_prediction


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
        meta=response_meta(request),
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
        meta=response_meta(request),
    )


class FeatureBounds(BaseModel):
    min: FiniteFloat
    max: FiniteFloat


class ScenarioSupport(BaseModel):
    artifact_sha256: str
    split_manifest_sha256: str
    bounds: dict[str, FeatureBounds]


class CycleScenario(BaseModel):
    model_config = ConfigDict(extra="forbid")
    features: PackFeatures
    end_cycle: Annotated[int, Field(strict=True, ge=1)]
    model_name: str
    model_version: str


class CycleDecaySweep(BaseModel):
    model_config = ConfigDict(extra="forbid")
    features: PackFeatures
    end_cycle: Annotated[int, Field(strict=True, ge=1, le=5000)]
    include_cycle: Annotated[int, Field(strict=True, ge=0, le=5000)]
    model_name: str
    model_version: str


@lru_cache(maxsize=1)
def stored_support() -> ScenarioSupport | None:
    path = Path(__file__).resolve().parents[2] / "services/soh_v1_support.json"
    try:
        support = ScenarioSupport.model_validate_json(path.read_bytes())
        if set(support.bounds) == set(FEATURE_NAMES) and all(
            item.min <= item.max for item in support.bounds.values()
        ):
            return support
    except (OSError, ValidationError):
        pass
    return None


def verified_bounds(metadata: ArtifactMetadata):
    support = stored_support()
    if (
        support is not None
        and support.artifact_sha256 == metadata.artifact_sha256
        and support.split_manifest_sha256 == metadata.split_manifest_sha256
    ):
        return support.bounds
    return None


@router.get("/model-info")
def model_information(request: Request):
    model = request.app.state.soh_model.require_model()
    metadata = model.metadata
    return SuccessEnvelope(
        data={
            **model.details(),
            "held_out_rows": metadata.held_out_rows,
            "held_out_batteries": metadata.held_out_batteries,
            "held_out_metrics": metadata.held_out_metrics,
            "scenario_bounds": verified_bounds(metadata),
        },
        meta=response_meta(request),
    )


@router.post("/cycle-scenario")
def cycle_scenario(payload: CycleScenario, request: Request):
    model = request.app.state.soh_model.require_model()
    if (payload.model_name, payload.model_version) != (
        model.metadata.model_name, model.metadata.model_version
    ):
        raise ApiError(409, "MODEL_CHANGED", "Run the CSV with the current model before exploring a scenario.")
    bounds = verified_bounds(model.metadata)
    if bounds is None:
        raise ApiError(422, "SCENARIO_UNAVAILABLE", "Verified development ranges are unavailable for this model.")

    for key, limits in bounds.items():
        value = getattr(payload.features, key)
        if not limits.min <= value <= limits.max:
            raise ApiError(422, "OUTSIDE_MODEL_SUPPORT", f"{key} falls outside the observed development range.")
    start = int(payload.features.cycle_count)
    end = payload.end_cycle
    if not start < end <= bounds["cycle_count"].max:
        raise ApiError(422, "OUTSIDE_MODEL_SUPPORT", "Choose a later cycle count within the observed development range.")
    steps = min(20, end - start)
    cycles = [start + (end - start) * index // steps for index in range(steps + 1)]
    inputs = [payload.features.model_copy(update={"cycle_count": cycle}) for cycle in cycles]
    points = [
        {"cycle_count": cycle, "predicted_soh_percent": value, "warnings": warnings_for_prediction(value)}
        for cycle, value in zip(cycles, model.predict(inputs), strict=True)
    ]
    return SuccessEnvelope(
        data={**model.details(), "points": points},
        meta=response_meta(request),
    )


@router.post("/cycle-decay")
def cycle_decay(payload: CycleDecaySweep, request: Request):
    model = request.app.state.soh_model.require_model()
    if (payload.model_name, payload.model_version) != (
        model.metadata.model_name,
        model.metadata.model_version,
    ):
        raise ApiError(409, "MODEL_CHANGED", "Run the CSV with the current model before viewing battery decay.")

    end = payload.end_cycle
    include = payload.include_cycle
    if include > end:
        raise ApiError(422, "INVALID_CYCLE_RANGE", "The uploaded cycle count must not exceed the decay range.")

    evenly_spaced = [end * index // 20 for index in range(21)]
    cycles = sorted(set([0, *evenly_spaced, include]))
    inputs = [payload.features.model_copy(update={"cycle_count": cycle}) for cycle in cycles]
    points = [
        {
            "cycle_count": cycle,
            "predicted_soh_percent": value,
            "warnings": warnings_for_prediction(value),
        }
        for cycle, value in zip(cycles, model.predict(inputs), strict=True)
    ]
    return SuccessEnvelope(
        data={**model.details(), "points": points},
        meta=response_meta(request),
    )
