import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

import { csvColumns, type CsvRun } from '@/features/advanced-analysis/csv';
import { formatValue, warningText } from '@/features/results/format';

export async function downloadAdvancedReport(run: CsvRun) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 42;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('EV Insight - Advanced Battery Report', 42, y);
  y += 24;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(75);
  doc.text(`Source: ${run.fileName}`, 42, y);
  y += 16;
  doc.text(
    `Model: ${run.prediction.model_name} v${run.prediction.model_version}`,
    42,
    y,
  );
  y += 16;
  doc.text(run.prediction.prediction_scope, 42, y);
  y += 22;

  doc.setTextColor(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Batch summary', 42, y);
  y += 10;

  const predictions = run.prediction.predictions.map((prediction) => prediction.predicted_soh_percent);
  const average = predictions.reduce((sum, value) => sum + value, 0) / predictions.length;
  const sorted = [...predictions].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]! ) / 2;
  const lowest = Math.min(...predictions);
  const highest = Math.max(...predictions);
  const outOfRange = predictions.filter((value) => value < 0 || value > 100).length;

  autoTable(doc, {
    startY: y,
    head: [['Metric', 'Value']],
    body: [
      ['Observations', String(run.rows.length)],
      ['Average predicted SOH', `${formatValue(average)}%`],
      ['Median predicted SOH', `${formatValue(median)}%`],
      ['Lowest predicted SOH', `${formatValue(lowest)}%`],
      ['Highest predicted SOH', `${formatValue(highest)}%`],
      ['Outside 0-100%', String(outOfRange)],
    ],
    margin: { left: 42, right: 42 },
    theme: 'grid',
  });

  y = (doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
    ? (doc as typeof doc & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22
    : y + 140;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Prediction detail', 42, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [[
      'CSV line',
      'Battery',
      'Predicted SOH',
      'Warnings',
      ...csvColumns.map(({ label, unit }) => `${label} (${unit})`),
    ]],
    body: run.rows.map((row, index) => {
      const prediction = run.prediction.predictions[index];
      return [
        String(row.line),
        row.batteryLabel || '-',
        `${formatValue(prediction?.predicted_soh_percent ?? Number.NaN)}%`,
        prediction?.warnings?.length ? prediction.warnings.map(warningText).join('; ') : '-',
        ...csvColumns.map(({ key }) => formatValue(row.features[key])),
      ];
    }),
    margin: { left: 42, right: 42 },
    styles: { fontSize: 7, cellPadding: 4 },
    headStyles: { fillColor: [41, 98, 255] },
  });

  y = (doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
    ? (doc as typeof doc & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22
    : y + 100;

  if (y > doc.internal.pageSize.getHeight() - 100) {
    doc.addPage();
    y = 42;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Limitations', 42, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const limitations = [
    run.prediction.limitation,
    'The model was trained on synthetic pack data and is not validated for real EV battery diagnosis.',
    'Results should not be used as a safety inspection, certification, warranty decision, or purchase recommendation.',
  ];
  for (const limitation of limitations) {
    const lines = doc.splitTextToSize(`- ${limitation}`, pageWidth - 84);
    doc.text(lines, 42, y);
    y += lines.length * 12 + 6;
  }

  const fileName = `ev-insight-advanced-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fileName);
}
