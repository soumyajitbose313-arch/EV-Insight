import { BatchDashboard } from '@/features/results/BatchDashboard';
import type { CsvRun } from '@/features/advanced-analysis/csv';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PageContainer } from '@/components/layout/PageContainer';

const previewRun: CsvRun = {
  fileName: 'used_ev_demo_batch.csv',
  rows: [
    {
      line: 7,
      batteryLabel: 'Demo 85% Battery',
      features: { cycle_count: 720, pack_capacity_kwh: 58.4, avg_charging_power_kw: 10.5, fast_charge_ratio: 0.22, avg_depth_of_discharge_pct: 32, avg_ambient_temp_c: 20, voltage_avg_v: 370, current_avg_a: 18 },
    },
  ],
  prediction: {
    model_name: 'xgboost_soh_regressor',
    model_version: '1.0.0',
    prediction_scope: 'synthetic_pack_soh_experiment',
    limitation: 'Experimental synthetic pack SOH. Performance does not establish real EV battery health.',
    row_count: 1,
    warnings: [{ code: 'SYNTHETIC_DATA_MODEL', message: 'This model was trained on synthetic pack data. Its predictions are not validated for real EV batteries.' }],
    predictions: [
      { row_number: 1, predicted_soh_percent: 85, warnings: [] },
    ],
  },
};

export function AdvancedDashboardPreviewPage() {
  useDocumentTitle('Advanced Dashboard Preview');
  return (
    <PageContainer>
      <div className="py-8">
        <BatchDashboard run={previewRun} />
      </div>
    </PageContainer>
  );
}
