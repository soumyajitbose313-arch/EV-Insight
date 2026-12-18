const LINES = [
  'Original battery capacity: the battery’s full capacity when new, in kWh. Example: 40 kWh.',
  'Current measured battery capacity: how much energy the battery can now hold when fully charged, in kWh. Example: 34 kWh.',
  'Current state of charge (SOC): the charge percentage currently shown on the dashboard. Example: 80%.',
  'Energy consumption: your driving figure in kWh per 100 km. Example: 16 kWh/100 km.',
];

export function InputGuide({
  note,
  heading = 'Examples',
  lines = LINES,
}: {
  note: string;
  heading?: string;
  lines?: readonly string[];
}) {
  return (
    <div className="max-w-3xl space-y-2 px-1 text-xs font-normal text-muted select-none">
      <p>{heading}</p>
      <ul className="space-y-1">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p>{note}</p>
    </div>
  );
}
