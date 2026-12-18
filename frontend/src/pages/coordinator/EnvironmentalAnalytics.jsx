import { useState } from 'react';
import { Leaf, Trees, Sun, Award, Info, Plus } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import StatCard from '../../components/dashboard/StatCard';
import ChartCard from '../../components/charts/ChartCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/forms/FormInput';
import EmptyState from '../../components/common/EmptyState';
import { useAppData } from '../../hooks/useAppData';
import {
  formatNumber,
  formatDate,
  estimateCo2AvoidedKg,
  formatMonthlyTrendsFromApi,
  buildMonthlyReadingSeries,
} from '../../utils/formatters';

export default function EnvironmentalAnalytics() {
  const { emissionFactors, readings, monthlyTrends, environmentalImpact, addEmissionFactor, showToast } = useAppData();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(() => ({
    region: '',
    factorValue: '0.71',
    unit: 'kg CO2e/kWh',
    sourceName: '',
    effectiveFrom: new Date().toISOString().slice(0, 10),
    effectiveTo: '',
  }));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const activeFactor = emissionFactors.find((f) => !f.effectiveTo) || emissionFactors[0];
  const factorVal = activeFactor?.factorValue ?? 0.71;

  const apiSeries = formatMonthlyTrendsFromApi(monthlyTrends);
  const approvedReadingSeries = buildMonthlyReadingSeries(readings.filter((r) => r.status === 'APPROVED'));
  const baseSeries = apiSeries.length > 0 ? apiSeries : approvedReadingSeries;

  const impactSeries = baseSeries.map((m) => ({
    month: m.month,
    generation: m.generation,
    co2AvoidedKg: Math.round(estimateCo2AvoidedKg(m.generation, factorVal)),
    renewableSharePct: Math.min(100, Math.round((m.generation / Math.max(1, m.consumption)) * 100)),
  }));

  const totalAnnualGen =
    environmentalImpact?.total_renewable_generation ??
    baseSeries.reduce((s, m) => s + m.generation, 0);
  const totalCo2Kg =
    Number(environmentalImpact?.estimated_co2_avoided_kg || 0) > 0
      ? Number(environmentalImpact.estimated_co2_avoided_kg)
      : estimateCo2AvoidedKg(totalAnnualGen, factorVal);
  const totalCo2Tonnes = totalCo2Kg / 1000;
  const equivTrees = Math.round(totalCo2Kg / 21.77);

  const handleCreateFactor = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.region.trim()) errs.region = 'Region is required.';
    if (form.factorValue === '' || Number(form.factorValue) < 0) errs.factorValue = 'Must be >= 0.';
    if (!form.effectiveFrom) errs.effectiveFrom = 'Effective from date is required.';
    if (form.effectiveTo && form.effectiveTo < form.effectiveFrom) {
      errs.effectiveTo = 'Effective to must be >= effective from.';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await addEmissionFactor(form);
      setAddOpen(false);
      setForm((p) => ({ ...p, region: '', sourceName: '', effectiveTo: '' }));
    } catch (err) {
      showToast(err.message || 'Unable to save emission factor.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { key: 'factorId', header: 'ID', render: (f) => `#${f.factorId}` },
    { key: 'region', header: 'Region', render: (f) => <span className="font-semibold">{f.region}</span> },
    { key: 'factorValue', header: 'Factor Value', render: (f) => `${f.factorValue} ${f.unit}` },
    { key: 'sourceName', header: 'Source', render: (f) => f.sourceName || '—' },
    { key: 'effectiveFrom', header: 'Effective From', render: (f) => formatDate(f.effectiveFrom) },
    { key: 'effectiveTo', header: 'Effective To', render: (f) => (f.effectiveTo ? formatDate(f.effectiveTo) : 'Active') },
  ];

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Environmental Impact & Emission Factors</h1>
          <p className="page-subtitle">
            Estimated carbon offset powered by `emission_factors` records.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
          <Plus size={16} /> Add Emission Factor
        </button>
      </div>

      <div className="alert-banner alert-info">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Estimation Disclosure:</strong> Metrics below are <strong>estimates</strong> using active emission factor{' '}
          <strong>{factorVal} {activeFactor?.unit || 'kg CO2e/kWh'}</strong> ({activeFactor?.region || 'Default Grid'}).{' '}
          Backend analytics matches <code>emission_factors.region</code> directly against <code>communities.state</code>.
        </div>
      </div>

      <div className="grid-stats">
        <StatCard
          label="Est. CO₂ Emissions Avoided"
          value={`${formatNumber(totalCo2Tonnes, 1)} tonnes`}
          icon={Leaf}
          color="green"
          subtitle={`${formatNumber(totalCo2Kg, 0)} kg CO2e est.`}
        />
        <StatCard
          label="Renewable Energy Contribution"
          value={`${formatNumber(totalAnnualGen)} kWh`}
          icon={Sun}
          color="yellow"
          subtitle="estimated annual clean output"
        />
        <StatCard
          label="Est. Equivalent Tree-Years"
          value={formatNumber(equivTrees)}
          icon={Trees}
          color="emerald"
          subtitle="carbon sequestration proxy"
        />
        <StatCard
          label="Active Emission Factor"
          value={`${factorVal}`}
          icon={Award}
          color="green"
          subtitle={activeFactor?.unit || 'kg CO2e/kWh'}
        />
      </div>

      {impactSeries.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No approved generation data yet"
            description="Environmental carbon offset trends populate once approved solar generation readings are available."
          />
        </div>
      ) : (
        <div className="grid-2">
          <ChartCard
            title="Monthly Estimated CO₂ Avoided (kg)"
            subtitle="Estimated greenhouse gas emissions offset by cooperative solar generation"
            height={300}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={impactSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="co2AvoidedKg"
                  name="Est. CO₂ Avoided (kg)"
                  stroke="#166534"
                  fill="#dcfce7"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Monthly Renewable Offset Ratio (%)"
            subtitle="Estimated solar generation as a percentage of community demand"
            height={300}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={impactSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="renewableSharePct"
                  name="Est. Renewable Ratio (%)"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Emission Factors (`emission_factors`)</h3>
            <p className="card-subtitle">Regional grid emission factors configured in the database</p>
          </div>
        </div>
        <DataTable columns={columns} data={emissionFactors} rowKey="factorId" />
      </div>

      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Emission Factor (`emission_factors`)"
      >
        <form onSubmit={handleCreateFactor}>
          <div className="form-grid">
            <FormInput
              label="Region"
              name="region"
              value={form.region}
              onChange={(e) => setForm((p) => ({ ...p, region: e.target.value }))}
              placeholder="e.g., India – Maharashtra Western Grid"
              required
              fullWidth
              error={errors.region}
            />
            <FormInput
              label="Factor Value"
              name="factorValue"
              type="number"
              min="0"
              step="0.000001"
              value={form.factorValue}
              onChange={(e) => setForm((p) => ({ ...p, factorValue: e.target.value }))}
              required
              error={errors.factorValue}
            />
            <FormInput
              label="Unit"
              name="unit"
              value={form.unit}
              onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
            />
            <FormInput
              label="Source Name"
              name="sourceName"
              value={form.sourceName}
              onChange={(e) => setForm((p) => ({ ...p, sourceName: e.target.value }))}
              placeholder="e.g., CEA CO2 Baseline v19.0"
              fullWidth
            />
            <FormInput
              label="Effective From"
              name="effectiveFrom"
              type="date"
              value={form.effectiveFrom}
              onChange={(e) => setForm((p) => ({ ...p, effectiveFrom: e.target.value }))}
              required
              error={errors.effectiveFrom}
            />
            <FormInput
              label="Effective To (Optional)"
              name="effectiveTo"
              type="date"
              value={form.effectiveTo}
              onChange={(e) => setForm((p) => ({ ...p, effectiveTo: e.target.value }))}
              error={errors.effectiveTo}
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setAddOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Factor'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
