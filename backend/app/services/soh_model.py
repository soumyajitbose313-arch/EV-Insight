from dataclasses import dataclass
import hashlib
import json
import logging
from typing import TYPE_CHECKING, Literal

from pydantic import BaseModel, Field

from app.core.config import Settings
from app.core.errors import ApiError
from app.schemas.advanced import FEATURE_NAMES, FEATURE_UNITS, SOH_SCOPE, PackFeatures
from app.schemas.common import Warning

if TYPE_CHECKING:
    from xgboost import Booster


logger = logging.getLogger(__name__)
SYNTHETIC_WARNING = "This model was trained on synthetic pack data. Its predictions are not validated for real EV batteries."


class PreprocessingMetadata(BaseModel):
    name: Literal["complete_case_numeric_v1"]
    fit_required: Literal[False]


class ArtifactMetadata(BaseModel):
    model_name: str = Field(min_length=1)
    model_version: str = Field(min_length=1)
    framework: Literal["xgboost"]
    artifact_format: Literal["xgboost_json"]
    artifact_sha256: str = Field(pattern=r"^[a-f0-9]{64}$")
    target: Literal["state_of_health_pct"]
    target_unit: Literal["percent"]
    prediction_scope: Literal["synthetic_pack_soh_experiment"]
    prediction_field: Literal["predicted_soh_percent"]
    source_filter: Literal["source_dataset == synthetic_pack"]
    feature_names: tuple[str, ...]
    feature_units: dict[str, str]
    preprocessing: PreprocessingMetadata
    limitation: str = Field(min_length=1)
    split_manifest_sha256: str | None = None
    held_out_rows: int | None = None
    held_out_batteries: int | None = None
    held_out_metrics: dict[str, float] | None = None


@dataclass(frozen=True)
class SOHModel:
    booster: "Booster"
    metadata: ArtifactMetadata

    def predict(self, rows: list[PackFeatures]) -> list[float]:
        import numpy as np
        from xgboost.core import XGBoostError

        matrix = np.array(
            [[getattr(row, key) for key in self.metadata.feature_names] for row in rows],
            dtype=np.float32,
        )
        try:
            output = self.booster.inplace_predict(matrix, strict_shape=True)
        except XGBoostError as exc:
            logger.exception("SOH model inference failed")
            raise inference_error() from exc
        if output.shape != (len(rows), 1) or not np.isfinite(output).all():
            logger.error("SOH model returned an invalid prediction array")
            raise inference_error()
        return output[:, 0].tolist()

    def details(self) -> dict:
        return {
            "model_name": self.metadata.model_name,
            "model_version": self.metadata.model_version,
            "prediction_scope": SOH_SCOPE,
            "limitation": self.metadata.limitation,
        }


@dataclass(frozen=True)
class ModelState:
    model: SOHModel | None = None
    reason: str | None = None

    def require_model(self) -> SOHModel:
        if self.model is None:
            raise ApiError(503, "ML_MODEL_UNAVAILABLE", "Advanced SOH prediction is unavailable.")
        return self.model


def inference_error() -> ApiError:
    return ApiError(500, "ML_INFERENCE_FAILED", "The model could not produce a valid prediction.")


def load_soh_model(settings: Settings) -> ModelState:
    if not settings.ml_enabled:
        return ModelState(reason="ml_disabled")
    model_path = settings.resolve_backend_path(settings.ml_model_path)
    metadata_path = settings.resolve_backend_path(settings.ml_metadata_path)
    if not model_path.is_file() or not metadata_path.is_file():
        return ModelState(reason="model_artifact_not_found")

    try:
        from xgboost import Booster
        from xgboost.core import XGBoostError
    except Exception:
        # The native library can raise before Python finishes importing XGBoost.
        logger.exception("Could not import the XGBoost runtime")
        return ModelState(reason="model_runtime_unavailable")

    try:
        metadata = ArtifactMetadata.model_validate_json(metadata_path.read_bytes())
        if metadata.feature_names != FEATURE_NAMES or metadata.feature_units != FEATURE_UNITS:
            raise ValueError("Model feature order or units are incompatible")
        data = bytearray(model_path.read_bytes())
        if model_path.suffix.lower() != ".json" or hashlib.sha256(data).hexdigest() != metadata.artifact_sha256:
            raise ValueError("Model file checksum or extension is incompatible")
        if not data.lstrip().startswith(b"{"):
            raise ValueError("Model artifact must be native XGBoost JSON")
        booster = Booster(params={"nthread": 2})
        booster.load_model(data)
        if tuple(booster.feature_names or ()) != FEATURE_NAMES or booster.num_features() != len(FEATURE_NAMES):
            raise ValueError("Native model feature order is incompatible")
        learner = json.loads(booster.save_config())["learner"]
        if learner["objective"]["name"] != "reg:squarederror" or learner["learner_model_param"]["num_target"] != "1":
            raise ValueError("Native model must perform single output regression")
        logger.info("Loaded SOH model %s version %s", metadata.model_name, metadata.model_version)
        return ModelState(model=SOHModel(booster, metadata))
    except (KeyError, OSError, ValueError, XGBoostError) as exc:
        logger.warning("Configured SOH artifact rejected (%s)", type(exc).__name__)
        return ModelState(reason="model_artifact_incompatible")


def warnings_for_prediction(prediction: float) -> list[Warning]:
    if 0 <= prediction <= 100:
        return []
    return [Warning(
        code="SOH_PREDICTION_OUT_OF_RANGE",
        message="The model returned an SOH estimate outside 0 to 100 percent.",
    )]
