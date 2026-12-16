from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat, field_validator

from app.schemas.common import Warning


FLOAT32_MAX = 3.4028234663852886e38
SOH_SCOPE = "synthetic_pack_soh_experiment"
Numeric = Annotated[FiniteFloat, Field(strict=True, ge=-FLOAT32_MAX, le=FLOAT32_MAX)]


class PackFeatures(BaseModel):
    model_config = ConfigDict(extra="forbid")

    cycle_count: Annotated[Numeric, Field(ge=0)]
    pack_capacity_kwh: Annotated[Numeric, Field(gt=0)]
    avg_charging_power_kw: Annotated[Numeric, Field(ge=0)]
    fast_charge_ratio: Annotated[Numeric, Field(ge=0, le=1)]
    avg_depth_of_discharge_pct: Annotated[Numeric, Field(ge=0, le=100)]
    avg_ambient_temp_c: Numeric
    voltage_avg_v: Annotated[Numeric, Field(gt=0)]
    current_avg_a: Numeric

    @field_validator("cycle_count")
    @classmethod
    def check_cycle_count(cls, value: float) -> float:
        if not value.is_integer():
            raise ValueError("Cycle count must be a whole number.")
        return value


FEATURE_NAMES = tuple(PackFeatures.model_fields)
FEATURE_UNITS = {
    "cycle_count": "count",
    "pack_capacity_kwh": "kWh",
    "avg_charging_power_kw": "kW",
    "fast_charge_ratio": "fraction_0_to_1",
    "avg_depth_of_discharge_pct": "percent",
    "avg_ambient_temp_c": "degC",
    "voltage_avg_v": "V",
    "current_avg_a": "A",
}


class ModelDetails(BaseModel):
    model_name: str
    model_version: str
    prediction_scope: Literal["synthetic_pack_soh_experiment"] = SOH_SCOPE
    limitation: str
    warnings: list[Warning]


class SinglePrediction(ModelDetails):
    assessment_type: Literal["advanced_ml"] = "advanced_ml"
    predicted_soh_percent: FiniteFloat


class PredictionRow(BaseModel):
    row_number: int
    predicted_soh_percent: FiniteFloat
    warnings: list[Warning]


class BatchPrediction(ModelDetails):
    assessment_type: Literal["advanced_ml_csv"] = "advanced_ml_csv"
    row_count: int
    predictions: list[PredictionRow]
