const number = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const positive = value => number(value) > 0 ? value : null;
const percent = value => number(value) !== null && value >= 0 && value <= 100 ? value : null;
const fmt = (value, units, digits = 1) => value === null
  ? 'Unavailable'
  : new Intl.NumberFormat('en', { maximumFractionDigits: digits }).format(value) + units;
const cleanRange = (values, assumptions) => ['city', 'highway', 'mixed'].flatMap(name => {
  const value = number(values?.[name]);
  return value === null || value < 0 ? [] : [{ name, value, consumption: positive(assumptions?.[name]) }];
});

export const METRICS = [
  { id: 'soh', label: 'Battery health', pin: 'SOH', anchor: [-2.9, 1.58, 0.75], size: [4.65, 0.76, 2.18], center: [-2.21, 1, 1.32] },
  { id: 'capacity', label: 'Remaining capacity', pin: 'Capacity', anchor: [0.22, 1.48, -1.73], size: [4.45, 0.76, 2.18], center: [-0.68, 1, -1.32] },
  { id: 'soc', label: 'Current charge', pin: 'SOC', anchor: [2.45, 1.6, 1.72], size: [1.38, 0.75, 2.15], center: [2.43, 1, 1.32] },
  { id: 'temperature', label: 'Temperature', pin: 'Temp', anchor: [-0.66, 0.63, 2.98], size: [7.72, 0.24, 0.36], center: [-0.75, 0.59, 2.58] },
  { id: 'range', label: 'Estimated range', pin: 'Range', anchor: [4.25, 1.42, -0.32], size: [1.38, 0.99, 3.84], center: [4.37, 0.95, 0] },
];

export function adaptResult(response, context = {}) {
  const result = response?.success === true ? response.data : response;
  const kind = result?.assessment_type;
  const quick = kind === 'quick';
  const advanced = kind === 'advanced_ml' || kind === 'advanced_ml_csv';
  const row = kind === 'advanced_ml_csv'
    ? (Array.isArray(result.predictions) ? result.predictions : []).find(item => item?.row_number === (context.rowNumber ?? 1))
    : result;
  const selected = quick || (advanced && !!row);
  const explicitSoh = number(context.selectedSoh);
  const soh = quick
    ? number(result.soh_percent)
    : advanced
      ? (explicitSoh ?? number(row?.predicted_soh_percent))
      : null;
  const rated = selected ? positive(context.ratedCapacityKwh ?? (quick ? context.input?.battery?.original_capacity_kwh : null)) : null;
  const estimate = advanced && rated !== null && soh !== null && soh >= 0 && soh <= 100 ? number(rated * soh / 100) : null;
  const capacity = quick ? number(result.estimated_remaining_capacity_kwh) : estimate;
  const soc = quick ? percent(result.state_of_charge_percent) : selected ? percent(context.socPercent) : null;
  const usable = quick ? number(result.usable_energy_kwh) : null;
  const measuredTemp = selected ? number(context.packTemperatureC) : null;
  const ambient = advanced && selected ? number(context.input?.avg_ambient_temp_c) : null;
  const temperature = measuredTemp ?? ambient;
  const ranges = quick
    ? cleanRange(result.range_estimates_km, result.consumption_assumptions)
    : selected ? cleanRange(context.rangeEstimatesKm, context.consumptionAssumptions) : [];
  const primary = ranges.find(range => range.name === 'mixed') ?? ranges[0];
  const warnings = [
    ...(Array.isArray(result?.warnings) ? result.warnings : []),
    ...(kind === 'advanced_ml_csv' && Array.isArray(row?.warnings) ? row.warnings : []),
  ].flatMap(warning => typeof warning?.message === 'string' ? [warning.message] : []);
  if (advanced && !row) warnings.push('Select a prediction row from the uploaded CSV.');

  return {
    soh, soc, warnings,
    mode: quick ? 'Quick Assessment' : advanced ? 'Advanced Analysis' : 'Pack overview',
    scope: advanced ? 'Synthetic pack experiment' : quick ? 'Capacity calculation' : 'Illustrative battery pack',
    version: advanced && typeof result.model_version === 'string' ? result.model_version : null,
    fields: {
      soh: {
        value: fmt(soh, '%', 2),
        source: soh === null ? 'Awaiting result' : quick ? 'Measured-capacity calculation' : 'XGBoost prediction',
        description: quick
          ? 'Current measured capacity divided by original capacity. It shows how much of the original pack capacity remains.'
          : advanced
            ? 'The model estimates retained capacity from eight pack-level inputs. This prediction describes a synthetic pack experiment.'
            : 'State of health expresses retained capacity as a percentage of the original pack capacity.',
        fill: soh,
      },
      capacity: {
        value: fmt(capacity, ' kWh', 2),
        source: capacity === null ? 'Rated capacity needed' : quick ? 'Quick Assessment result' : 'Derived from predicted SOH',
        description: quick
          ? 'The measured amount the pack can hold at full charge. The energy available right now also depends on current charge.'
          : estimate !== null
            ? 'Estimated full-charge capacity equals the supplied rated pack capacity multiplied by predicted SOH. This is a synthetic model estimate, not a measured capacity.'
            : 'A valid predicted SOH and a confirmed rated capacity are needed for a full-charge capacity estimate.',
        facts: rated === null ? [] : [['Original rated capacity', fmt(rated, ' kWh', 2)]],
      },
      soc: {
        value: fmt(soc, '%', 2),
        source: soc === null ? 'Current SOC needed' : 'Supplied charge reading',
        description: 'State of charge shows how full the pack is right now. Advanced Analysis can display a supplied current SOC reading alongside the SOH prediction.',
        fill: soc,
        facts: usable === null ? [] : [['Energy available now', fmt(usable, ' kWh', 2)]],
      },
      temperature: {
        value: fmt(temperature, ' °C'),
        source: measuredTemp !== null ? 'Supplied pack reading' : ambient !== null ? 'Ambient input for this row' : 'Temperature unavailable',
        description: measuredTemp !== null
          ? 'The pack temperature from the supplied reading. The cutaway points to the illustrative cooling rail.'
          : ambient !== null
            ? 'The average surrounding temperature supplied to the model for this row. It does not describe temperature inside the battery pack.'
            : 'A pack temperature reading can be supplied for this pointer. Advanced can also display the selected row’s ambient temperature as a labeled input.',
      },
      range: {
        value: fmt(primary?.value ?? null, ' km', 0),
        source: primary ? (quick ? 'Quick Assessment estimate' : 'Supplied range estimate') : 'Range estimate unavailable',
        description: primary
          ? 'Estimated distance depends on available energy and the consumption for each driving scenario.'
          : 'Range requires usable energy and a driving consumption assumption. The Advanced SOH endpoint returns SOH for each feature row.',
        facts: ranges.map(({ name, value, consumption }) => [
          name[0].toUpperCase() + name.slice(1),
          fmt(value, ' km', 0) + (consumption === null ? '' : ' at ' + fmt(consumption, ' kWh/100 km')),
        ]),
      },
    },
  };
}
