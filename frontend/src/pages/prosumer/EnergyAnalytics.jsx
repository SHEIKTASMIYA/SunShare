import { useState } from 'react';
import { Sun, Zap, Sparkles, Leaf } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import StatCard from '../../components/dashboard/StatCard';
import ChartCard from '../../components/charts/ChartCard';
import FilterDropdown from '../../components/common/FilterDropdown';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { formatNumber, estimateCo2AvoidedKg, buildMonthlyReadingSeries } from '../../utils/formatters';

const PERIOD_OPTIONS = ['Last 3 Months', 'Last 6 Months', 'All Recorded'];

export default function EnergyAnalytics() {
  const { user } = useAuth();
  const { readings, emissionFactors } = useAppData();
  const [period, setPeriod] = useState('All Recorded');

  const activeFactor = emissionFactors[0]?.factorValue ?? null;
  const myReadings = readings.filter((r) => r.userId === user?.userId && r.status === 'APPROVED');
  const fullSeries = buildMonthlyReadingSeries(myReadings, true);

  const data =
    period === 'Last 3 Months'
      ? fullSeries.slice(-3)
      : period === 'Last 6 Months'
      ? fullSeries.slice(-6)
      : fullSeries;

  const totalGen = data.reduce((s, d) => s + d.generation, 0);
  const totalCons = data.reduce((s, d) => s + d.consumption, 0);
  const totalSurplus = data.reduce((s, d) => s + d.surplus, 0);
  const selfSufficiency = totalGen > 0 ? Math.min(100, Math.round((totalGen / Math.max(1, totalCons)) * 100)) : 0;

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Prosumer Energy Analytics</h1>
          <p className="page-subtitle">
            Detailed solar generation performance, self-consumption ratio, and estimated surplus potential.
          </p>
        </div>
        <FilterDropdown
          value={period}
          onChange={setPeriod}
          options={PERIOD_OPTIONS}
          allLabel=""
          ariaLabel="Analytics timeframe"
        />
      </div>

      <div className="grid-stats">
        <StatCard
          label="Period Solar Generation"
          value={`${formatNumber(totalGen)} kWh`}
          icon={Sun}
          color="yellow"
        />
        <StatCard
          label="Period Household Load"
          value={`${formatNumber(totalCons)} kWh`}
          icon={Zap}
          color="blue"
        />
        <StatCard
          label="Est. Potential Surplus"
          value={`${formatNumber(totalSurplus)} kWh`}
          icon={Sparkles}
          color="emerald"
          subtitle={`${selfSufficiency}% generation-to-load ratio`}
        />
        <StatCard
          label="Est. CO₂ Emissions Avoided"
          value={
            activeFactor !== null
              ? `${formatNumber(estimateCo2AvoidedKg(totalGen, activeFactor), 0)} kg`
              : 'Not Configured'
          }
          icon={Leaf}
          color="green"
          subtitle={
            activeFactor !== null
              ? `factor: ${activeFactor} ${emissionFactors[0]?.unit || 'kg CO2e/kWh'}`
              : 'Configure an emission factor to estimate CO₂'
          }
        />
      </div>

      {data.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No energy readings recorded yet"
            description="Submit solar installation readings to visualize generation, consumption, and surplus analytics."
          />
        </div>
      ) : (
        <>
          <div className="grid-2">
            <ChartCard
              title="Solar Generation vs Household Consumption"
              subtitle={`Comparison across ${period}`}
              height={310}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="generation" name="Solar Generation (kWh)" fill="#166534" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="consumption" name="Consumption (kWh)" fill="#facc15" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Estimated Potential Surplus Trend"
              subtitle="Available solar surplus eligible for Energy Offers"
              height={310}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="surplus"
                    name="Estimated Surplus (kWh)"
                    stroke="#10b981"
                    fill="#d1fae5"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <ChartCard
            title="Net Yield Stability Curve"
            subtitle="Monthly generation trajectory across seasonal irradiance changes"
            height={280}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="generation" name="Solar Output (kWh)" stroke="#166534" strokeWidth={2.5} />
                <Line type="monotone" dataKey="surplus" name="Surplus (kWh)" stroke="#10b981" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </>
      )}
    </div>
  );
}
