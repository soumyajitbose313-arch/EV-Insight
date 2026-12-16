from datetime import date
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat, model_validator

from app.schemas.common import Warning


PositiveFinite = Annotated[FiniteFloat, Field(gt=0, strict=True)]
NonnegativeFinite = Annotated[FiniteFloat, Field(ge=0, strict=True)]
SocPercent = Annotated[FiniteFloat, Field(ge=0, le=100, strict=True)]


class VehicleInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    make: str | None = Field(default=None, max_length=100)
    model: str | None = Field(default=None, max_length=100)
    variant: str | None = Field(default=None, max_length=100)
    model_year: int | None = Field(default=None, ge=1886)
    odometer_km: NonnegativeFinite | None = None


class BatteryInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    original_capacity_kwh: PositiveFinite
    current_measured_capacity_kwh: PositiveFinite
    state_of_charge_percent: SocPercent
    measurement_source: str | None = Field(default=None, max_length=200)
    measurement_date: date | None = None


class ConsumptionInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    city_kwh_per_100km: PositiveFinite | None = None
    highway_kwh_per_100km: PositiveFinite | None = None
    mixed_kwh_per_100km: PositiveFinite | None = None

    @model_validator(mode="after")
    def require_profile(self) -> "ConsumptionInput":
        if all(
            value is None
            for value in (
                self.city_kwh_per_100km,
                self.highway_kwh_per_100km,
                self.mixed_kwh_per_100km,
            )
        ):
            raise ValueError("At least one consumption profile is required")
        return self


class QuickAssessmentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vehicle: VehicleInput | None = None
    battery: BatteryInput
    consumption: ConsumptionInput


class QuickAssessmentResult(BaseModel):
    assessment_type: str = "quick"
    method: str = "capacity_ratio"
    soh_percent: float
    capacity_loss_percent: float
    estimated_remaining_capacity_kwh: float
    state_of_charge_percent: float
    usable_energy_kwh: float
    range_estimates_km: dict[str, int]
    consumption_assumptions: dict[str, float]
    measurement_source: str | None
    measurement_date: date | None
    warnings: list[Warning]
    limitations: list[str]

