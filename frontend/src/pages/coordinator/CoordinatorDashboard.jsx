import { useNavigate } from 'react-router-dom';
import {
  Users,
  Sun,
  Zap,
  Activity,
  ClockAlert,
  GitMerge,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import StatCard from '../../components/dashboard/StatCard';
import ChartCard from '../../components/charts/ChartCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import {
  formatNumber,
  formatDate,
  formatDateRange,
  ROLE_LABELS,
  formatMonthLabel,
  formatMonthlyTrendsFromApi,
  buildMonthlyReadingSeries,
} from '../../utils/formatters';

export default function CoordinatorDashboard() {
  const { usersList } = useAuth();
  const {
    communities,
    installations,
    readings,
    offers,
    requests,
    allocations,
    monthlyTrends,
  } = useAppData();
  const navigate = useNavigate();

  const approvedReadings = readings.filter((r) => r.status === 'APPROVED');
  const pendingReadings = readings.filter((r) => r.status === 'PENDING');
  const rejectedReadings = readings.filter((r) => r.status === 'REJECTED');

  const apiTrends = formatMonthlyTrendsFromApi(monthlyTrends);
  const readingSeries = buildMonthlyReadingSeries(readings);
  const energySeries = apiTrends.length > 0 ? apiTrends : readingSeries;

  const participationMap = {};
  readings.forEach((r) => {
    const key = r.periodStart ? String(r.periodStart).slice(0, 7) : null;
    if (!key) return;
    if (!participationMap[key]) {
      participationMap[key] = {
        rawMonth: key,
        month: formatMonthLabel(key),
        prosumerSet: new Set(),
        memberSet: new Set(),
      };
    }
    if (r.readingSource === 'INSTALLATION') participationMap[key].prosumerSet.add(r.userId);
    else participationMap[key].memberSet.add(r.userId);
  });
  const participationSeries = Object.values(participationMap)
    .sort((a, b) => a.rawMonth.localeCompare(b.rawMonth))
    .map((m) => ({
      month: m.month,
      prosumers: m.prosumerSet.size,
      members: m.memberSet.size,
    }));

  const totalApprovedGen = approvedReadings.reduce((s, r) => s + (r.generationKwh || 0), 0);
  const totalCommunityConsumption = approvedReadings.reduce((s, r) => s + (r.consumptionKwh || 0), 0);
  const activeAllocations = allocations.filter((a) => a.status !== 'CANCELLED');

  const highVarianceReadings = readings.filter(
    (r) => (r.generationKwh && r.generationKwh > 2500) || (r.consumptionKwh && r.consumptionKwh > 1400)
  );

  const getUserName = (userId) =>
    usersList.find((u) => u.userId === userId)?.fullName || `User #${userId}`;

  const getAssetName = (r) => {
    if (!r.installationId) return 'Member Utility Meter';
    return installations.find((i) => i.installationId === r.installationId)?.installationName || `Installation #${r.installationId}`;
  };

  const approvalStatsData = [
    { name: 'APPROVED', value: approvedReadings.length, color: '#16a34a' },
    { name: 'PENDING', value: pendingReadings.length, color: '#eab308' },
    { name: 'REJECTED', value: rejectedReadings.length, color: '#dc2626' },
  ];

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Cooperative Coordinator Control Center</h1>
          <p className="page-subtitle">
            Oversight across {communities.length} communities, users, installations, reading reviews, offers, requests, and allocations.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate('/coordinator/allocations')}
          >
            Manage Allocations
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/coordinator/pending-readings')}
          >
            Review Pending ({pendingReadings.length})
          </button>
        </div>
      </div>

      {/* 6 Summary Cards */}
      <div className="grid-stats">
        <StatCard
          label="Total Registered Users"
          value={usersList.length}
          icon={Users}
          color="green"
          subtitle={`${usersList.filter((u) => u.accountStatus === 'ACTIVE').length} ACTIVE accounts`}
        />
        <StatCard
          label="Total Solar Installations"
          value={installations.length}
          icon={Sun}
          color="yellow"
          subtitle={`${installations.reduce((s, i) => s + i.capacityKw, 0).toFixed(1)} kW capacity`}
        />
        <StatCard
          label="Total Approved Generation"
          value={`${formatNumber(totalApprovedGen)} kWh`}
          icon={Zap}
          color="emerald"
          trend="APPROVED"
          subtitle="verified solar output"
        />
        <StatCard
          label="Total Community Consumption"
          value={`${formatNumber(totalCommunityConsumption)} kWh`}
          icon={Activity}
          color="blue"
          subtitle="logged across readings"
        />
        <StatCard
          label="Pending Readings"
          value={pendingReadings.length}
          icon={ClockAlert}
          color="red"
          subtitle="awaiting `reading_reviews`"
        />
        <StatCard
          label="Active Allocations"
          value={activeAllocations.length}
          icon={GitMerge}
          color="green"
          subtitle={`${offers.filter((o) => o.status === 'AVAILABLE').length} open offers • ${requests.filter((r) => r.status === 'APPROVED').length} approved requests`}
        />
      </div>

      {/* 4 Charts */}
      <div className="grid-2">
        <ChartCard
          title="Community Generation Trends"
          subtitle="Renewable solar output across cooperative arrays (kWh)"
        >
          {energySeries.length === 0 ? (
            <EmptyState
              title="No generation trends yet"
              description="Approved solar readings will populate the generation trend chart."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={energySeries}>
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
          )}
        </ChartCard>

        <ChartCard
          title="Community Consumption Trends"
          subtitle="Member & facility demand logged across periods (kWh)"
        >
          {energySeries.length === 0 ? (
            <EmptyState
              title="No consumption trends yet"
              description="Logged readings will populate community consumption bars."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={energySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="consumption" name="Consumption (kWh)" fill="#10b981" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Monthly Participation"
          subtitle="Active submitting prosumers vs community members"
        >
          {participationSeries.length === 0 ? (
            <EmptyState
              title="No participation data yet"
              description="Unique active submitters by month appear here."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={participationSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="prosumers" name="Prosumers" stroke="#166534" strokeWidth={2.5} />
                <Line type="monotone" dataKey="members" name="Community Members" stroke="#facc15" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Reading Approval Statistics"
          subtitle="Current distribution of `energy_readings.status`"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={approvalStatsData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={92}
                paddingAngle={4}
                label
              >
                {approvalStatsData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Additional Sections */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Pending Reading Approvals</h3>
              <p className="card-subtitle">Queue awaiting `reading_reviews`</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/coordinator/pending-readings')}
            >
              Manage Queue <ArrowRight size={14} />
            </button>
          </div>
          <div className="section-stack" style={{ gap: 10 }}>
            {pendingReadings.slice(0, 4).map((r) => (
              <div
                key={r.readingId}
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <div className="font-semibold" style={{ fontSize: '0.88rem' }}>
                    {getUserName(r.userId)} (#{r.readingId})
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                    {getAssetName(r)} • {formatDateRange(r.periodStart, r.periodEnd)} • Gen: {r.generationKwh} / Cons: {r.consumptionKwh} kWh
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">High-Variance Readings</h3>
              <p className="card-subtitle">Automated outlier check on pending/submitted kWh</p>
            </div>
          </div>
          <div className="section-stack" style={{ gap: 10 }}>
            {highVarianceReadings.slice(0, 4).map((r) => (
              <div key={r.readingId} className="alert-banner alert-warning">
                <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div className="font-semibold">
                    Reading #{r.readingId} — {getUserName(r.userId)}
                  </div>
                  <div style={{ fontSize: '0.8rem', marginTop: 2 }}>
                    {r.generationKwh > 2500
                      ? `High generation reported (${r.generationKwh} kWh)`
                      : `High consumption reported (${r.consumptionKwh} kWh)`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-3">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Users</h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/coordinator/users')}
            >
              Users
            </button>
          </div>
          <div className="section-stack" style={{ gap: 10 }}>
            {usersList.slice(0, 4).map((u) => (
              <div
                key={u.userId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: 8,
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <div>
                  <div className="font-semibold" style={{ fontSize: '0.85rem' }}>{u.fullName}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                    {ROLE_LABELS[u.role]} • Joined {formatDate(u.createdAt)}
                  </div>
                </div>
                <StatusBadge status={u.accountStatus} />
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Energy Offers</h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/coordinator/offers')}
            >
              Offers
            </button>
          </div>
          <div className="section-stack" style={{ gap: 10 }}>
            {offers.slice(0, 3).map((o) => (
              <div
                key={o.offerId}
                style={{
                  padding: 10,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-bg)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span className="font-semibold" style={{ fontSize: '0.83rem' }}>Offer #{o.offerId}</span>
                  <StatusBadge status={o.status} />
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                  {getUserName(o.userId)} • {o.offeredKwh} kWh
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Allocations</h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/coordinator/allocations')}
            >
              Allocations
            </button>
          </div>
          <div className="section-stack" style={{ gap: 10 }}>
            {allocations.slice(0, 4).map((a) => (
              <div
                key={a.allocationId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.81rem',
                }}
              >
                <div>
                  <div className="font-semibold">
                    Alloc #{a.allocationId} (Offer #{a.offerId} → Req #{a.requestId})
                  </div>
                  <div style={{ color: 'var(--color-text-muted)' }}>
                    {a.allocatedKwh} kWh @ ₹{a.pricePerKwh}/kWh
                  </div>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
