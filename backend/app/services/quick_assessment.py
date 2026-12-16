from decimal import Decimal, ROUND_HALF_UP

from app.core.config import Settings
from app.schemas.common import Warning
from app.schemas.quick_assessment import QuickAssessmentRequest, QuickAssessmentResult


def _rounded(value: Decimal, places: int) -> float:
    quantum = Decimal(1).scaleb(-places)
    return float(value.quantize(quantum, rounding=ROUND_HALF_UP))


def assess_quick(request: QuickAssessmentRequest, settings: Settings) -> QuickAssessmentResult:
    battery = request.battery
    original = Decimal(str(battery.original_capacity_kwh))
    measured = Decimal(str(battery.current_measured_capacity_kwh))
    soc = Decimal(str(battery.state_of_charge_percent))

    soh = measured / original * Decimal(100)
    remaining = measured
    usable = remaining * soc / Decimal(100)

    ranges: dict[str, int] = {}
    assumptions: dict[str, float] = {}
    for profile, value in (
        ("city", request.consumption.city_kwh_per_100km),
        ("highway", request.consumption.highway_kwh_per_100km),
        ("mixed", request.consumption.mixed_kwh_per_100km),
    ):
        if value is not None:
            consumption = Decimal(str(value))
            ranges[profile] = int((usable * 100 / consumption).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
            assumptions[profile] = value

    warnings = [Warning(code="RANGE_IS_ESTIMATE", message="Range assumes the supplied consumption rates remain constant.")]
    if measured > original:
        warnings.append(Warning(code="MEASURED_CAPACITY_ABOVE_ORIGINAL", message="Measured capacity exceeds the original capacity; check the measurement and units."))
    if soh < Decimal(str(settings.soh_warning_low_pct)) or soh > Decimal(str(settings.soh_warning_high_pct)):
        warnings.append(Warning(code="SOH_OUTSIDE_EXPECTED_RANGE", message="Calculated SOH is outside the configured review range; check the inputs."))
    if not (battery.measurement_source or "").strip():
        warnings.append(Warning(code="MEASUREMENT_SOURCE_UNVERIFIED", message="No measurement source was provided."))

    return QuickAssessmentResult(
        soh_percent=_rounded(soh, 1),
        capacity_loss_percent=_rounded(Decimal(100) - soh, 1),
        estimated_remaining_capacity_kwh=_rounded(remaining, 2),
        state_of_charge_percent=battery.state_of_charge_percent,
        usable_energy_kwh=_rounded(usable, 2),
        range_estimates_km=ranges,
        consumption_assumptions=assumptions,
        measurement_source=battery.measurement_source,
        measurement_date=battery.measurement_date,
        warnings=warnings,
        limitations=[
            "SOH is calculated from supplied capacities; it is not an ML prediction or independent battery test.",
            "Range is an estimate based on supplied consumption and SOC, without weather, terrain, or driving adjustments.",
        ],
    )

