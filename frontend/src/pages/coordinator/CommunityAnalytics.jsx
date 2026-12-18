import { useState, useMemo } from 'react';
import { Sun, Zap, Building2, Users, UserCheck, CheckCircle2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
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
import {
  formatNumber,
  formatMonthLabel,
  formatMonthlyTrendsFromApi,
  buildMonthlyReadingSeries,
} from '../../utils/formatters';

const TIMEFRAMES = ['Current Month', 'Last 3 Months', 'Last 6 Months', 'All Recorded'];

export default function CommunityAnalytics() {
  const { usersList } = useAuth();
  const { installations, readings, monthlyTrends } = useAppData();
  const [timeframe, setTimeframe] = useState('All Recorded');

  const fullSeries = useMemo(() => {
    const apiTrends = formatMonthlyTrendsFromApi(monthlyTrends);
    const base = apiTrends.length > 0 ? apiTrends : buildMonthlyReadingSeries(readings);
    const participantsByMonth = {};
    readings.forEach((r) => {
      const key = r.periodStart ? String(r.periodStart).slice(0, 7) : null;
      if (!key) return;
      if (!participantsByMonth[key]) {
        participantsByMonth[key] = { prosumers: new Set(), members: new Set() };
      }
      if (r.readingSource === 'INSTALLATION') participantsByMonth[key].prosumers.add(r.userId);
      else participantsByMonth[key].members.add(r.userId);
    });
    return base.map((row) => ({
      ...row,
      month: row.month || formatMonthLabel(row.rawMonth),
      prosumers: participantsByMonth[row.rawMonth]?.prosumers.size ?? 0,
      members: participantsByMonth[row.rawMonth]?.members.size ?? 0,
    }));
  }, [monthlyTrends, readings]);

  const series = useMemo(() => {
    if (timeframe === 'Current Month') return fullSeries.slice(-1);
    if (timeframe === 'Last 3 Months') return fullSeries.slice(-3);
    if (timeframe === 'Last 6 Months') return fullSeries.slice(-6);
    return fullSeries;
  }, [timeframe, fullSeries]);

  const totalGen = series.reduce((s, m) => s + m.generation, 0);
  const totalCons = series.reduce((s, m) => s + m.consumption, 0);
  const activeProsumers = usersList.filter((u) => u.role === 'PROSUMER' && u.accountStatus === 'ACTIVE').length;
  const participatingMembers = usersList.filter((u) => u.role === 'MEMBER' && u.accountStatus === 'ACTIVE').length;
  const approvedCount = readings.filter((r) => r.status === 'APPROVED').length;

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Community Energy Analytics</h1>
          <p className="page-subtitle">
            Cooperative-wide solar generation, demand profiles, and member participation metrics.
          </p>
        </div>
        <FilterDropdown
          value={timeframe}
          onChange={setTimeframe}
          options={TIMEFRAMES}
          allLabel=""
          ariaLabel="Select timeframe"
        />
      </div>

      {/* 6 Summary Cards */}
      <div className="grid-stats">
        <StatCard
          label="Total Renewable Generation"
          value={`${formatNumber(totalGen)} kWh`}
          icon={Sun}
          color="yellow"
          subtitle={timeframe}
        />
        <StatCard
          label="Total Community Consumption"
          value={`${formatNumber(totalCons)} kWh`}
          icon={Zap}
          color="blue"
          subtitle={timeframe}
        />
        <StatCard
          label="Total Installations"
          value={installations.length}
          icon={Building2}
          color="green"
        />
        <StatCard
          label="Active Prosumers"
          value={activeProsumers}
          icon={UserCheck}
          color="emerald"
        />
        <StatCard
          label="Participating Members"
          value={participatingMembers}
          icon={Users}
          color="blue"
        />
        <StatCard
          label="Approved Readings"
          value={approvedCount}
          icon={CheckCircle2}
          color="green"
        />
      </div>

      {series.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No community analytics series yet"
            description="Charts will appear automatically once approved installation and meter readings exist in the database."
          />
        </div>
      ) : (
        <div className="grid-2">
          <ChartCard
            title="Generation vs Consumption"
            subtitle={`Cooperative balance across ${timeframe}`}
            height={310}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="generation" name="Generation (kWh)" fill="#166534" radius={[5, 5, 0, 0]} />
                <Bar dataKey="consumption" name="Consumption (kWh)" fill="#facc15" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Monthly Energy Generation"
            subtitle="Verified solar kWh logged across all arrays"
            height={310}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="generation"
                  name="Solar Generation (kWh)"
                  stroke="#166534"
                  fill="#dcfce7"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Monthly Energy Consumption"
            subtitle="Aggregated member & facility demand"
            height={300}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="consumption" name="Consumption (kWh)" fill="#10b981" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Community Participation"
            subtitle="Unique monthly submitting prosumers and members"
            height={300}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="prosumers" name="Submitting Prosumers" stroke="#166534" strokeWidth={2.5} />
                <Line type="monotone" dataKey="members" name="Submitting Members" stroke="#0284c7" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}
    </div>
  );
}
