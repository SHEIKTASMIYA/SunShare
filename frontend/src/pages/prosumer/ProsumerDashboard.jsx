import { useNavigate } from 'react-router-dom';
import {
  Sun,
  Zap,
  Sparkles,
  Building2,
  Clock,
  CheckCircle2,
  Plus,
  ArrowRight,
  Leaf,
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
  formatKwh,
  formatDate,
  formatDateRange,
  formatCurrency,
  estimateCo2AvoidedKg,
  buildMonthlyReadingSeries,
} from '../../utils/formatters';

export default function ProsumerDashboard() {
  const { user } = useAuth();
  const { installations, readings, offers, emissionFactors, userSurplus, userAnalytics } = useAppData();
  const navigate = useNavigate();

  const activeFactor = emissionFactors[0]?.factorValue ?? null;

  const myInstallations = installations.filter((i) => i.userId === user?.userId);
  const myReadings = readings.filter((r) => r.userId === user?.userId);
  const myApprovedReadings = myReadings.filter((r) => r.status === 'APPROVED');
  const myOffers = offers.filter((o) => o.userId === user?.userId);
  const monthlySeries = buildMonthlyReadingSeries(myApprovedReadings, true);

  const totalGeneration =
    userAnalytics?.total_generation ??
    myApprovedReadings.reduce((acc, r) => acc + (r.generationKwh || 0), 0);
  const totalConsumption =
    userAnalytics?.total_consumption ??
    myApprovedReadings.reduce((acc, r) => acc + (r.consumptionKwh || 0), 0);
  const estimatedSurplus =
    userSurplus?.surplusKwh ?? Math.max(0, totalGeneration - totalConsumption);
  const pendingCount = myReadings.filter((r) => r.status === 'PENDING').length;
  const approvedCount = myReadings.filter((r) => r.status === 'APPROVED').length;
  const rejectedCount = myReadings.filter((r) => r.status === 'REJECTED').length;

  const getInstallationName = (id) =>
    installations.find((i) => i.installationId === id)?.installationName || `Installation #${id}`;

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Prosumer Overview</h1>
          <p className="page-subtitle">
            Monitor rooftop solar output, household load, and published energy offers for {user?.fullName}.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate('/prosumer/installations/new')}
          >
            <Plus size={16} />
            Add Installation
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/prosumer/submit-reading')}
          >
            Submit Energy Reading
          </button>
        </div>
      </div>

      {/* 6 Summary Cards */}
      <div className="grid-stats">
        <StatCard
          label="Total Solar Generation"
          value={`${formatNumber(totalGeneration)} kWh`}
          icon={Sun}
          color="yellow"
          subtitle="logged across installations"
        />
        <StatCard
          label="Household Consumption"
          value={`${formatNumber(totalConsumption)} kWh`}
          icon={Zap}
          color="blue"
          subtitle="logged across readings"
        />
        <StatCard
          label="Estimated Potential Surplus"
          value={`${formatNumber(estimatedSurplus)} kWh`}
          icon={Sparkles}
          color="emerald"
          trend="Offer-ready"
          subtitle="for energy offers"
        />
        <StatCard
          label="Registered Installations"
          value={myInstallations.length}
          icon={Building2}
          color="green"
          subtitle={`${myInstallations.reduce((s, i) => s + i.capacityKw, 0).toFixed(1)} kW total`}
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
          subtitle="APPROVED submissions"
        />
      </div>

      {/* 4 Charts */}
      <div className="grid-2">
        <ChartCard
          title="Monthly Solar Generation"
          subtitle="Verified and logged solar output (kWh)"
        >
          {monthlySeries.length === 0 ? (
            <EmptyState
              title="No monthly generation logs yet"
              description="Submit an installation energy reading to populate your generation chart."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="generation" name="Solar Generation (kWh)" fill="#166534" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Monthly Household Consumption"
          subtitle="Reported residential electricity demand (kWh)"
        >
          {monthlySeries.length === 0 ? (
            <EmptyState
              title="No consumption logs yet"
              description="Consumption metrics appear here once readings are logged."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="consumption"
                  name="Household Consumption (kWh)"
                  stroke="#0284c7"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Generation vs Consumption"
          subtitle="Monthly solar yield compared against household usage"
        >
          {monthlySeries.length === 0 ? (
            <EmptyState
              title="No comparison data yet"
              description="Log monthly readings to compare solar generation vs household usage."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="generation" name="Generation (kWh)" fill="#10b981" radius={[5, 5, 0, 0]} />
                <Bar dataKey="consumption" name="Consumption (kWh)" fill="#facc15" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Energy History & Estimated Surplus"
          subtitle="Monthly trajectory of estimated surplus potential"
        >
          {monthlySeries.length === 0 ? (
            <EmptyState
              title="No surplus trajectory yet"
              description="Estimated surplus history updates from your submitted readings."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="surplus"
                  name="Est. Potential Surplus (kWh)"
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
              <h3 className="card-title">My Solar Installations</h3>
              <p className="card-subtitle">Active arrays registered on your profile</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/prosumer/installations')}
            >
              Manage <ArrowRight size={14} />
            </button>
          </div>
          <div className="section-stack" style={{ gap: 12 }}>
            {myInstallations.length === 0 ? (
              <p className="text-muted">No solar installations registered yet.</p>
            ) : (
              myInstallations.map((ins) => (
                <div
                  key={ins.installationId}
                  style={{
                    padding: 14,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <div className="font-semibold">{ins.installationName}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                      {ins.installationType} • {ins.capacityKw} kW • #{ins.installationId}
                    </div>
                  </div>
                  <StatusBadge status={ins.installationStatus} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Reading Approval Status</h3>
              <p className="card-subtitle">Breakdown of submitted `energy_readings`</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/prosumer/readings')}
            >
              View All <ArrowRight size={14} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10,
              marginBottom: 16,
            }}
          >
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--color-success-bg)', textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-success-text)' }}>{approvedCount}</div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-success-text)' }}>APPROVED</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--color-warning-bg)', textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-warning-text)' }}>{pendingCount}</div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-warning-text)' }}>PENDING</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--color-danger-bg)', textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-danger-text)' }}>{rejectedCount}</div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-danger-text)' }}>REJECTED</div>
            </div>
          </div>

          <h4 style={{ fontSize: '0.88rem', marginBottom: 10 }}>Recent Energy Readings</h4>
          <div className="section-stack" style={{ gap: 8 }}>
            {myReadings.slice(0, 3).map((rdg) => (
              <div
                key={rdg.readingId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-bg)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                    #{rdg.readingId} — {getInstallationName(rdg.installationId)}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                    {formatDateRange(rdg.periodStart, rdg.periodEnd)} • Gen: {formatKwh(rdg.generationKwh)}
                  </div>
                </div>
                <StatusBadge status={rdg.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* My Energy Offers + Environmental Insight */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">My Energy Offers</h3>
              <p className="card-subtitle">Surplus offers linked to approved readings (`energy_offers`)</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/prosumer/offers')}
            >
              Manage Offers <ArrowRight size={14} />
            </button>
          </div>
          <div className="section-stack" style={{ gap: 12 }}>
            {myOffers.length === 0 ? (
              <p className="text-muted">No energy offers created yet.</p>
            ) : (
              myOffers.slice(0, 3).map((offer) => (
                <div
                  key={offer.offerId}
                  style={{
                    padding: 14,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-bg)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                      Offer #{offer.offerId} • {getInstallationName(offer.installationId)}
                    </span>
                    <StatusBadge status={offer.status} />
                  </div>
                  <div style={{ fontSize: '0.81rem', color: 'var(--color-text-secondary)', marginTop: 6 }}>
                    Offered: <strong>{offer.offeredKwh} kWh</strong> • Price: <strong>{formatCurrency(offer.pricePerKwh)}</strong> • Valid {formatDate(offer.availableFrom)} – {formatDate(offer.availableUntil)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Environmental Impact Estimate</h3>
              <p className="card-subtitle">Calculated using active `emission_factors` rate</p>
            </div>
          </div>
          <div className="alert-banner alert-info">
            <Leaf size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Estimated CO₂ Offset:</strong>{' '}
              {activeFactor !== null ? (
                <>
                  Your approved solar generation represents roughly{' '}
                  <strong>{formatNumber(estimateCo2AvoidedKg(totalGeneration, activeFactor), 1)} kg CO₂e</strong> avoided (using{' '}
                  {activeFactor} {emissionFactors[0]?.unit || 'kg CO2e/kWh'}).
                </>
              ) : (
                'No emission factor configured for CO₂ offset estimation.'
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
