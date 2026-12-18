from decimal import Decimal, ROUND_HALF_UP

from app.core.config import Settings
from app.schemas.common import Warning
from app.schemas.quick_assessment import QuickAssessmentRequest, QuickAssessmentResult


def round_decimal(value: Decimal, places: int) -> Decimal:
    quantum = Decimal(1).scaleb(-places)
    return value.quantize(quantum, rounding=ROUND_HALF_UP)


def assess_quick(request: QuickAssessmentRequest, settings: Settings) -> QuickAssessmentResult:
    battery = request.battery
    original_capacity = Decimal(str(battery.original_capacity_kwh))
    measured_capacity = Decimal(str(battery.current_measured_capacity_kwh))
    soc = Decimal(str(battery.state_of_charge_percent))

    soh_percent = measured_capacity / original_capacity * 100
    usable_energy = measured_capacity * soc / 100

    consumption_profiles = {
        "city": request.consumption.city_kwh_per_100km,
        "highway": request.consumption.highway_kwh_per_100km,
        "mixed": request.consumption.mixed_kwh_per_100km,
    }
    consumption_used = {profile: rate for profile, rate in consumption_profiles.items() if rate is not None}
    estimated_ranges = {
        profile: int(round_decimal(usable_energy * 100 / Decimal(str(rate)), 0))
        for profile, rate in consumption_used.items()
    }

    warnings = [Warning(code="RANGE_IS_ESTIMATE", message="Range assumes the supplied consumption rates remain constant.")]
    if measured_capacity > original_capacity:
        warnings.append(Warning(code="MEASURED_CAPACITY_ABOVE_ORIGINAL", message="Measured capacity exceeds the original capacity; check the measurement and units."))
    warning_low = Decimal(str(settings.soh_warning_low_pct))
    warning_high = Decimal(str(settings.soh_warning_high_pct))
    if not warning_low <= soh_percent <= warning_high:
        warnings.append(Warning(code="SOH_OUTSIDE_EXPECTED_RANGE", message="Calculated SOH is outside the configured review range; check the inputs."))
    if not (battery.measurement_source or "").strip():
        warnings.append(Warning(code="MEASUREMENT_SOURCE_UNVERIFIED", message="No measurement source was provided."))

    return QuickAssessmentResult(
        soh_percent=float(round_decimal(soh_percent, 1)),
        capacity_loss_percent=float(round_decimal(100 - soh_percent, 1)),
        estimated_remaining_capacity_kwh=float(round_decimal(measured_capacity, 2)),
        state_of_charge_percent=battery.state_of_charge_percent,
        usable_energy_kwh=float(round_decimal(usable_energy, 2)),
        range_estimates_km=estimated_ranges,
        consumption_assumptions=consumption_used,
        measurement_source=battery.measurement_source,
        measurement_date=battery.measurement_date,
        warnings=warnings,
        limitations=[
            "SOH is calculated from supplied capacities; it is not an ML prediction or independent battery test.",
            "Range is an estimate based on supplied consumption and SOC, without weather, terrain, or driving adjustments.",
        ],
    )

