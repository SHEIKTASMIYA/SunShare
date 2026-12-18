import { useNavigate } from 'react-router-dom';
import {
  Zap,
  Calendar,
  Clock,
  CheckCircle2,
  Sun,
  ArrowRight,
  Leaf,
  Sparkles,
} from 'lucide-react';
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
} from 'recharts';
import StatCard from '../../components/dashboard/StatCard';
import ChartCard from '../../components/charts/ChartCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import {
  formatNumber,
  formatKwh,
  formatDate,
  formatDateRange,
  formatCurrency,
  buildMonthlyReadingSeries,
  formatMonthlyTrendsFromApi,
} from '../../utils/formatters';

export default function MemberDashboard() {
  const { user } = useAuth();
  const {
    readings,
    offers,
    requests,
    posts,
    participants,
    monthlyTrends,
    communityAnalytics,
    userAnalytics,
  } = useAppData();
  const navigate = useNavigate();

  const myReadings = readings.filter((r) => r.userId === user?.userId);
  const myRequests = requests.filter((r) => r.userId === user?.userId);
  const availableOffers = offers.filter((o) => o.status === 'AVAILABLE');
  const mySeries = buildMonthlyReadingSeries(myReadings);
  const communitySeries = formatMonthlyTrendsFromApi(monthlyTrends);

  const totalConsumption =
    userAnalytics?.total_consumption ??
    myReadings.reduce((acc, r) => acc + (r.consumptionKwh || 0), 0);
  const latestReading = myReadings[0];
  const monthlyConsumption = latestReading?.consumptionKwh || 0;
  const pendingCount = myReadings.filter((r) => r.status === 'PENDING').length;
  const approvedCount = myReadings.filter((r) => r.status === 'APPROVED').length;
  const communityRenewable =
    communityAnalytics?.total_generation ??
    communitySeries.reduce((acc, m) => acc + m.generation, 0);

  const publishedInitiatives = posts.filter((p) => p.postStatus === 'PUBLISHED').slice(0, 3);
  const getInterestedCount = (postId) =>
    participants.filter(
      (pt) => pt.postId === postId && pt.participationStatus === 'INTERESTED'
    ).length;

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Community Member Overview</h1>
          <p className="page-subtitle">
            Track your `MEMBER_METER` consumption readings, `energy_requests`, and available community offers.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate('/member/requests')}
          >
            New Energy Request
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/member/submit-consumption')}
          >
            Submit Consumption
          </button>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div className="grid-stats">
        <StatCard
          label="Total Electricity Consumption"
          value={`${formatNumber(totalConsumption)} kWh`}
          icon={Zap}
          color="blue"
          subtitle="across submitted periods"
        />
        <StatCard
          label="Latest Period Consumption"
          value={`${formatNumber(monthlyConsumption)} kWh`}
          icon={Calendar}
          color="emerald"
          subtitle="most recent reading"
        />
        <StatCard
          label="Pending Readings"
          value={pendingCount}
          icon={Clock}
          color="yellow"
          subtitle="PENDING coordinator review"
        />
        <StatCard
          label="Approved Readings"
          value={approvedCount}
          icon={CheckCircle2}
          color="green"
          subtitle="APPROVED statements"
        />
        <StatCard
          label="Community Renewable Energy"
          value={`${formatNumber(communityRenewable)} kWh`}
          icon={Sun}
          color="yellow"
          subtitle="approved community generation"
        />
      </div>

      {/* 3 Charts */}
      <div className="grid-3">
        <ChartCard
          title="Monthly Consumption"
          subtitle="Recent electricity demand (kWh)"
        >
          {mySeries.length === 0 ? (
            <EmptyState
              title="No consumption readings yet"
              description="Submit your meter readings to view monthly demand."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Bar dataKey="consumption" name="Consumption (kWh)" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Consumption History"
          subtitle="Electricity usage trajectory"
        >
          {mySeries.length === 0 ? (
            <EmptyState
              title="No usage history yet"
              description="Historical trend populates automatically from your readings."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="consumption"
                  name="kWh Consumed"
                  stroke="#166534"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Community Generation Trends"
          subtitle="Cooperative solar production (kWh)"
        >
          {communitySeries.length === 0 ? (
            <EmptyState
              title="No community trends yet"
              description="Approved community solar readings will appear here."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={communitySeries.slice(-6)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="generation"
                  name="Community Solar (kWh)"
                  stroke="#166534"
                  fill="#dcfce7"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Additional Sections */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">My Energy Requests</h3>
              <p className="card-subtitle">Active and historical `energy_requests`</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/member/requests')}
            >
              Manage <ArrowRight size={14} />
            </button>
          </div>
          {myRequests.length === 0 ? (
            <p className="text-muted">No energy requests submitted yet.</p>
          ) : (
            myRequests.map((req) => (
              <div
                key={req.requestId}
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 10,
                }}
              >
                <div>
                  <div className="font-semibold">
                    Request #{req.requestId} • {formatKwh(req.requestedKwh)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                    Date: {formatDate(req.requestDate)} • Target Price: {formatCurrency(req.pricePerKwh)}
                  </div>
                </div>
                <StatusBadge status={req.status} />
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Consumption Readings</h3>
              <p className="card-subtitle">Latest `MEMBER_METER` submissions</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/member/readings')}
            >
              All Readings <ArrowRight size={14} />
            </button>
          </div>
          <div className="section-stack" style={{ gap: 8 }}>
            {myReadings.slice(0, 3).map((r) => (
              <div
                key={r.readingId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-bg)',
                }}
              >
                <div>
                  <div className="font-semibold" style={{ fontSize: '0.86rem' }}>
                    #{r.readingId} • {formatKwh(r.consumptionKwh)}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                    {formatDateRange(r.periodStart, r.periodEnd)} • {r.readingSource}
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Insights + Available Offers + Published Initiatives */}
      <div className="grid-3">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Community Energy Insights</h3>
          </div>
          <div className="alert-banner alert-info mb-3">
            <Leaf size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              Neighborhood rooftop arrays generated an estimated <strong>5,490 kWh</strong> in November across participating prosumers.
            </div>
          </div>
          <p style={{ fontSize: '0.83rem', color: 'var(--color-text-muted)' }}>
            Tip: Submit your monthly consumption reading promptly to support accurate cooperative allocation planning.
          </p>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Available Energy Offers</h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/member/offers')}
            >
              View All
            </button>
          </div>
          <div className="section-stack" style={{ gap: 10 }}>
            {availableOffers.slice(0, 2).map((o) => (
              <div
                key={o.offerId}
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 600, fontSize: '0.86rem' }}>Offer #{o.offerId}</span>
                  <StatusBadge status={o.status} />
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  {o.offeredKwh} kWh • {formatCurrency(o.pricePerKwh)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Published Initiatives</h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/member/community-board')}
            >
              Board
            </button>
          </div>
          <div className="section-stack" style={{ gap: 10 }}>
            {publishedInitiatives.map((post) => (
              <div
                key={post.postId}
                style={{
                  padding: 10,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-bg)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.84rem' }}>
                  <Sparkles size={14} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
                  <span>{post.title}</span>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', marginTop: 3 }}>
                  {getInterestedCount(post.postId)} interested • {post.initiativeType}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
