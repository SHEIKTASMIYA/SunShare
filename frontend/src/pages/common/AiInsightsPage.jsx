import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Sparkles,
  Activity,
  AlertTriangle,
  Lightbulb,
  RefreshCw,
  ShieldCheck,
  Info,
  Sun,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { aiService } from '../../services/aiService';
import StatCard from '../../components/dashboard/StatCard';
import ChartCard from '../../components/charts/ChartCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { ROLES, formatKwh, formatNumber } from '../../utils/formatters';
import '../../styles/ai-insights.css';

function parseJsonSafe(str, fallback = null) {
  if (!str) return fallback;
  if (typeof str !== 'string') return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function formatMonthLabel(yr, mo) {
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[(mo - 1) % 12] || mo} ${yr}`;
}

function getBadgeVariant(status) {
  const key = String(status || '').toUpperCase();
  if (['NORMAL', 'APPROVED', 'ML_MODEL'].includes(key)) return 'badge-success';
  if (['ANOMALY DETECTED', 'FLAGGED', 'REJECTED', 'HIGH'].includes(key)) return 'badge-danger';
  if (['PENDING_REVIEW', 'FALLBACK', 'PROTOTYPE', 'MEDIUM'].includes(key)) return 'badge-warning';
  if (['ACKNOWLEDGED', 'LOW'].includes(key)) return 'badge-info';
  return 'badge-neutral';
}

export default function AiInsightsPage() {
  const { user } = useAuth();
  const { readings, showToast } = useAppData();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Optional weather inputs for solar generation forecast (never fabricated if left blank)
  const [showWeatherForm, setShowWeatherForm] = useState(false);
  const [weatherInputs, setWeatherInputs] = useState({
    dailyIrradiationKwhM2: '',
    ambientTempMeanC: '',
    ambientTempMaxC: '',
    daylightHours: '',
    weatherSource: 'user_provided',
  });

  // Coordinator anomaly review modal
  const [reviewModalAlert, setReviewModalAlert] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('ACKNOWLEDGED');
  const [reviewNotes, setReviewNotes] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [selectedReadingId, setSelectedReadingId] = useState('');
  const [checkingReading, setCheckingReading] = useState(false);

  const isCoordinator = user?.role === ROLES.COORDINATOR;
  const isProsumer = user?.role === ROLES.PROSUMER;

  const loadDashboard = useCallback(
    async (forceRefresh = false) => {
      if (!user?.userId) return;
      try {
        setError('');
        if (forceRefresh) setRefreshing(true);
        else setLoading(true);

        const data = await aiService.getDashboard({ refresh: forceRefresh });
        setDashboard(data);
      } catch (err) {
        setError(err.message || 'Failed to load AI insights.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user?.userId]
  );

  useEffect(() => {
    let active = true;
    if (!user?.userId) return undefined;
    (async () => {
      try {
        const data = await aiService.getDashboard({ refresh: false });
        if (active) {
          setError('');
          setDashboard(data);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load AI insights.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.userId]);

  const handleRefreshConsumption = async () => {
    try {
      setRefreshing(true);
      const res = await aiService.runConsumptionPrediction({});
      setDashboard((prev) => (prev ? { ...prev, consumptionPrediction: res } : prev));
      showToast('Consumption forecast updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to update consumption forecast.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleRefreshGeneration = async (e) => {
    if (e) e.preventDefault();
    try {
      setRefreshing(true);
      const payload = {};
      if (weatherInputs.dailyIrradiationKwhM2 !== '') {
        payload.dailyIrradiationKwhM2 = Number(weatherInputs.dailyIrradiationKwhM2);
      }
      if (weatherInputs.ambientTempMeanC !== '') {
        payload.ambientTempMeanC = Number(weatherInputs.ambientTempMeanC);
      }
      if (weatherInputs.ambientTempMaxC !== '') {
        payload.ambientTempMaxC = Number(weatherInputs.ambientTempMaxC);
      }
      if (weatherInputs.daylightHours !== '') {
        payload.daylightHours = Number(weatherInputs.daylightHours);
      }
      if (
        payload.dailyIrradiationKwhM2 !== undefined ||
        payload.ambientTempMeanC !== undefined ||
        payload.ambientTempMaxC !== undefined ||
        payload.daylightHours !== undefined
      ) {
        payload.weatherSource = weatherInputs.weatherSource || 'user_provided';
      }

      const res = await aiService.runGenerationPrediction(payload);
      setDashboard((prev) => (prev ? { ...prev, generationPrediction: res } : prev));
      showToast('Solar generation forecast updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to update generation forecast.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleGenerateRecommendations = async () => {
    try {
      setRefreshing(true);
      const res = await aiService.generateRecommendations({});
      setDashboard((prev) =>
        prev
          ? {
              ...prev,
              recommendations: res.recommendations || [],
              recommendationsDisclaimer: res.disclaimer || prev.recommendationsDisclaimer,
            }
          : prev
      );
      showToast('Recommendations refreshed.', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to generate recommendations.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleDismissRecommendation = async (recommendationId) => {
    try {
      await aiService.dismissRecommendation(recommendationId);
      setDashboard((prev) =>
        prev
          ? {
              ...prev,
              recommendations: (prev.recommendations || []).filter(
                (r) => Number(r.recommendation_id) !== Number(recommendationId)
              ),
            }
          : prev
      );
      showToast('Recommendation dismissed.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to dismiss recommendation.', 'error');
    }
  };

  const handleCheckReadingAnomaly = async () => {
    if (!selectedReadingId) {
      showToast('Select a reading to analyze.', 'error');
      return;
    }
    try {
      setCheckingReading(true);
      const res = await aiService.checkReadingAnomaly(selectedReadingId);
      if (res.mlAvailable === false) {
        showToast(res.error || 'ML service unavailable.', 'error');
      } else {
        showToast(
          res.anomaly
            ? 'Anomaly flagged for coordinator review (reading was NOT auto-rejected).'
            : 'Reading checked: no anomaly detected.',
          res.anomaly ? 'warning' : 'success'
        );
      }
      await loadDashboard(false);
    } catch (err) {
      showToast(err.message || 'Anomaly check failed.', 'error');
    } finally {
      setCheckingReading(false);
    }
  };

  const handleSubmitAnomalyReview = async (e) => {
    e.preventDefault();
    if (!reviewModalAlert) return;
    try {
      setSubmittingReview(true);
      await aiService.reviewAnomaly(reviewModalAlert.alert_id, {
        reviewStatus,
        reviewNotes,
      });
      showToast('Anomaly review status updated.', 'success');
      setReviewModalAlert(null);
      setReviewNotes('');
      await loadDashboard(false);
    } catch (err) {
      showToast(err.message || 'Failed to update anomaly review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const modelStatus = dashboard?.modelStatus || {};
  const mlAvailable = modelStatus.mlAvailable !== false;
  const consumptionPred = useMemo(
    () => dashboard?.consumptionPrediction || {},
    [dashboard?.consumptionPrediction]
  );
  const generationPred = useMemo(
    () => dashboard?.generationPrediction || {},
    [dashboard?.generationPrediction]
  );
  const anomalies = Array.isArray(dashboard?.anomalies) ? dashboard.anomalies : [];
  const recommendations = Array.isArray(dashboard?.recommendations) ? dashboard.recommendations : [];
  const communityInsights = dashboard?.communityInsights || null;

  const myAccessibleReadings = useMemo(() => {
    if (isCoordinator) return readings || [];
    return (readings || []).filter((r) => Number(r.userId) === Number(user?.userId));
  }, [readings, isCoordinator, user?.userId]);

  const consumptionChartData = useMemo(() => {
    const hist = Array.isArray(consumptionPred.historicalSeries) ? consumptionPred.historicalSeries : [];
    const rows = hist.map((row) => ({
      period: formatMonthLabel(row.yr, row.mo),
      actual: row.consumption_kwh !== null && row.consumption_kwh !== undefined ? Number(row.consumption_kwh) : null,
      predicted: null,
    }));
    if (
      consumptionPred.predictedConsumptionKwh !== null &&
      consumptionPred.predictedConsumptionKwh !== undefined
    ) {
      rows.push({
        period: `${formatMonthLabel(consumptionPred.targetYear, consumptionPred.targetMonth)} (Est.)`,
        actual: null,
        predicted: Number(consumptionPred.predictedConsumptionKwh),
      });
    }
    return rows;
  }, [consumptionPred]);

  const generationChartData = useMemo(() => {
    const hist = Array.isArray(generationPred.historicalSeries) ? generationPred.historicalSeries : [];
    const rows = hist.map((row) => ({
      period: formatMonthLabel(row.yr, row.mo),
      actual: row.generation_kwh !== null && row.generation_kwh !== undefined ? Number(row.generation_kwh) : null,
      predicted: null,
    }));
    if (
      generationPred.applicable &&
      generationPred.predictedGenerationKwh !== null &&
      generationPred.predictedGenerationKwh !== undefined
    ) {
      rows.push({
        period: `${formatMonthLabel(generationPred.targetYear, generationPred.targetMonth)} (Est.)`,
        actual: null,
        predicted: Number(generationPred.predictedGenerationKwh),
      });
    }
    return rows;
  }, [generationPred]);

  const estimatedSurplusKwh = useMemo(() => {
    if (
      generationPred.applicable &&
      generationPred.predictedGenerationKwh != null &&
      consumptionPred.predictedConsumptionKwh != null
    ) {
      return Number(generationPred.predictedGenerationKwh) - Number(consumptionPred.predictedConsumptionKwh);
    }
    return null;
  }, [generationPred, consumptionPred]);

  const pendingAnomaliesCount = anomalies.filter(
    (a) => a.requires_review && a.review_status === 'PENDING_REVIEW'
  ).length;
  const detectedAnomaliesCount = anomalies.filter((a) => Boolean(a.anomaly_detected)).length;

  const contextSubtitle = useMemo(() => {
    const parts = [`Target Period: ${dashboard?.predictionPeriod || 'Next Month'}`];
    if (generationPred.installationName) {
      parts.push(`${generationPred.installationName} (${generationPred.installationCapacityKw} kW)`);
    } else if (communityInsights?.communityId) {
      parts.push(`Community #${communityInsights.communityId}`);
    }
    return parts.join(' · ');
  }, [dashboard?.predictionPeriod, generationPred.installationName, generationPred.installationCapacityKw, communityInsights]);

  if (loading) {
    return (
      <div className="section-stack">
        <div className="page-header" style={{ marginBottom: 4 }}>
          <div>
            <h1 className="page-title">AI & ML Energy Insights</h1>
            <p className="page-subtitle">Loading approved history, forecasts, and anomaly checks...</p>
          </div>
        </div>
        <div className="ai-kpi-grid">
          <div className="ai-skeleton-card" />
          <div className="ai-skeleton-card" />
          <div className="ai-skeleton-card" />
          <div className="ai-skeleton-card" />
        </div>
        <div className="ai-charts-grid">
          <div className="ai-skeleton-card ai-skeleton-chart" />
          <div className="ai-skeleton-card ai-skeleton-chart" />
        </div>
      </div>
    );
  }

  return (
    <div className="section-stack">
      {/* A. Compact Page Header */}
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={22} color="#166534" />
            AI & ML Energy Insights
          </h1>
          <p className="page-subtitle">
            Forecasts, anomaly alerts, and energy-sharing guidance from approved readings. {contextSubtitle}
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? 'ai-spin' : ''} />
            {refreshing ? 'Refreshing...' : 'Refresh All Insights'}
          </button>
        </div>
      </div>

      {/* Error State with Retry */}
      {error && (
        <div className="alert alert-danger" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadDashboard(false)}>
            Retry
          </button>
        </div>
      )}

      {/* Offline ML Service Warning */}
      {!mlAvailable && (
        <div className="alert alert-warning" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={18} />
          <div>
            <strong>ML Service Unavailable:</strong> {modelStatus.error || 'Python FastAPI service is unreachable.'} Cached results (if available) are shown; core SunShare features remain operational.
          </div>
        </div>
      )}

      {/* B. Four Equal-Sized Overview KPI Cards */}
      <div className="ai-kpi-grid">
        <StatCard
          label="Predicted Consumption"
          value={
            consumptionPred.predictedConsumptionKwh != null
              ? formatKwh(consumptionPred.predictedConsumptionKwh)
              : 'Insufficient History'
          }
          subtitle={
            consumptionPred.fallbackUsed
              ? `Fallback estimate (${consumptionPred.approvedHistoryMonths ?? 0} mo)`
              : `Approved history (${consumptionPred.approvedHistoryMonths ?? 0} mo)`
          }
          icon={Activity}
          color="blue"
        />

        <StatCard
          label="Predicted Solar Generation"
          value={
            generationPred.applicable && generationPred.predictedGenerationKwh != null
              ? formatKwh(generationPred.predictedGenerationKwh)
              : generationPred.applicable
                ? 'Unavailable'
                : 'N/A'
          }
          subtitle={
            generationPred.applicable && generationPred.installationCapacityKw
              ? `${generationPred.installationCapacityKw} kW · ${generationPred.weatherSource || 'not_provided'}`
              : 'Prosumer solar installations only'
          }
          icon={Sun}
          color="green"
        />

        <StatCard
          label="Anomaly Alerts"
          value={formatNumber(detectedAnomaliesCount)}
          subtitle={
            pendingAnomaliesCount > 0
              ? `${pendingAnomaliesCount} pending coordinator review`
              : 'All alerts reviewed or normal'
          }
          icon={AlertTriangle}
          color={pendingAnomaliesCount > 0 ? 'red' : 'green'}
        />

        <StatCard
          label="Active Recommendations"
          value={formatNumber(recommendations.length)}
          subtitle={
            estimatedSurplusKwh !== null
              ? `Est. balance: ${estimatedSurplusKwh >= 0 ? '+' : ''}${formatKwh(estimatedSurplusKwh)}`
              : 'Hybrid advisory guidance'
          }
          icon={Lightbulb}
          color="emerald"
        />
      </div>

      {/* C. Compact Platform Information Notice */}
      <div className="ai-notice-bar">
        <Info size={17} />
        <span>
          <strong>Platform Boundary:</strong> SunShare estimates potential surplus and energy-sharing opportunities from approved readings. It does <strong>not</strong> physically transfer electricity between homes or guarantee utility savings.
        </span>
      </div>

      {/* 5. Consumption & Solar Generation Forecast Charts */}
      <div className="ai-charts-grid">
        <ChartCard
          title="Monthly Consumption Forecast"
          subtitle={`Approved monthly consumption vs ${consumptionPred.predictionPeriod || 'next month'} forecast`}
          action={
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleRefreshConsumption}
              disabled={refreshing}
            >
              Recalculate
            </button>
          }
          height={290}
        >
          {consumptionChartData.length === 0 ? (
            <EmptyState
              title="No Approved Consumption History"
              description="Submit monthly consumption readings and wait for coordinator approval to unlock consumption forecasts."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={consumptionChartData} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="period"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  tickMargin={8}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  width={62}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  tickFormatter={(v) => `${v}`}
                  label={{ value: 'kWh', angle: -90, position: 'insideLeft', offset: 10, fill: '#64748b', fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value, name) => [`${Number(value).toFixed(1)} kWh`, name]}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '13px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                <Bar dataKey="actual" name="Approved Actual (kWh)" fill="#0284c7" radius={[6, 6, 0, 0]} maxBarSize={44} />
                <Bar dataKey="predicted" name="Forecast (kWh)" fill="#d97706" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {(isProsumer || generationPred.applicable) && (
          <ChartCard
            title="Solar Generation Forecast"
            subtitle={
              generationPred.installationName
                ? `${generationPred.installationName} (${generationPred.installationCapacityKw} kW rated)`
                : 'Solar prototype forecast'
            }
            action={
              <div className="ai-toolbar">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowWeatherForm((v) => !v)}
                >
                  {showWeatherForm ? 'Hide Weather' : 'Weather Context'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleRefreshGeneration()}
                  disabled={refreshing}
                >
                  Recalculate
                </button>
              </div>
            }
            height={290}
          >
            {generationChartData.length === 0 ? (
              <EmptyState
                title="No Generation Data Available"
                description={generationPred.explanation || 'Register an active solar installation to view generation forecasts.'}
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={generationChartData} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="period"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    tickMargin={8}
                    axisLine={{ stroke: '#cbd5e1' }}
                  />
                  <YAxis
                    width={62}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    label={{ value: 'kWh', angle: -90, position: 'insideLeft', offset: 10, fill: '#64748b', fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value, name) => [`${Number(value).toFixed(1)} kWh`, name]}
                    contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '13px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    name="Approved Generation (kWh)"
                    stroke="#16a34a"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#16a34a' }}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    name="Forecast Generation (kWh)"
                    stroke="#d97706"
                    strokeWidth={3}
                    dot={{ r: 6, fill: '#d97706' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        )}
      </div>

      {/* Optional Weather Context Form */}
      {showWeatherForm && (isProsumer || generationPred.applicable) && (
        <form className="card ai-weather-form" onSubmit={handleRefreshGeneration}>
          <div className="card-header" style={{ marginBottom: 8 }}>
            <div>
              <h3 className="card-title">Optional Weather Context</h3>
              <p className="card-subtitle">Provide local forecast inputs if known; leave blank to use default fallback.</p>
            </div>
          </div>
          <div className="ai-weather-grid">
            <div className="form-group">
              <label className="form-label">Daily Irradiation (kWh/m²/day)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="12"
                className="form-input"
                value={weatherInputs.dailyIrradiationKwhM2}
                onChange={(e) => setWeatherInputs((p) => ({ ...p, dailyIrradiationKwhM2: e.target.value }))}
                placeholder="e.g. 5.5"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Mean Ambient Temp (°C)</label>
              <input
                type="number"
                step="0.1"
                className="form-input"
                value={weatherInputs.ambientTempMeanC}
                onChange={(e) => setWeatherInputs((p) => ({ ...p, ambientTempMeanC: e.target.value }))}
                placeholder="e.g. 29.0"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max Ambient Temp (°C)</label>
              <input
                type="number"
                step="0.1"
                className="form-input"
                value={weatherInputs.ambientTempMaxC}
                onChange={(e) => setWeatherInputs((p) => ({ ...p, ambientTempMaxC: e.target.value }))}
                placeholder="e.g. 35.0"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Daylight Hours</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="24"
                className="form-input"
                value={weatherInputs.daylightHours}
                onChange={(e) => setWeatherInputs((p) => ({ ...p, daylightHours: e.target.value }))}
                placeholder="e.g. 12.5"
              />
            </div>
          </div>
          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={refreshing}>
              Run Forecast with Weather
            </button>
          </div>
        </form>
      )}

      {/* 6. Clean Structured Forecast Details */}
      <div className="ai-details-grid">
        <div className="card">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <div>
              <h3 className="card-title">Consumption Forecast Details</h3>
              <p className="card-subtitle">Period: {consumptionPred.predictionPeriod || '—'}</p>
            </div>
            <StatusBadge
              status={consumptionPred.fallbackUsed ? 'FALLBACK ESTIMATE' : 'ML PROTOTYPE'}
              variant={consumptionPred.fallbackUsed ? 'badge-warning' : 'badge-info'}
            />
          </div>
          <div className="ai-meta-list">
            <div className="ai-meta-item">
              <span className="ai-meta-label">Predicted Value</span>
              <span className="ai-meta-value">
                {consumptionPred.predictedConsumptionKwh != null
                  ? formatKwh(consumptionPred.predictedConsumptionKwh)
                  : 'Insufficient History'}
              </span>
            </div>
            <div className="ai-meta-item">
              <span className="ai-meta-label">Approved History</span>
              <span className="ai-meta-value">{consumptionPred.approvedHistoryMonths ?? 0} months</span>
            </div>
            <div className="ai-meta-item">
              <span className="ai-meta-label">Method</span>
              <span className="ai-meta-value">{consumptionPred.modelMode || '—'}</span>
            </div>
            <div className="ai-meta-item">
              <span className="ai-meta-label">Expected Range</span>
              <span className="ai-meta-value">
                {consumptionPred.lowerBoundKwh != null && consumptionPred.upperBoundKwh != null
                  ? `${formatKwh(consumptionPred.lowerBoundKwh)} – ${formatKwh(consumptionPred.upperBoundKwh)}`
                  : '—'}
              </span>
            </div>
          </div>
          <p className="ai-explanation-note">
            {consumptionPred.explanation || 'No consumption forecast explanation available.'}
          </p>
        </div>

        {(isProsumer || generationPred.applicable) && (
          <div className="card">
            <div className="card-header" style={{ marginBottom: 4 }}>
              <div>
                <h3 className="card-title">Solar Generation Forecast Details</h3>
                <p className="card-subtitle">Period: {generationPred.predictionPeriod || '—'}</p>
              </div>
              <StatusBadge
                status={generationPred.fallbackUsed ? 'FALLBACK ESTIMATE' : 'PROTOTYPE'}
                variant={generationPred.fallbackUsed ? 'badge-warning' : 'badge-info'}
              />
            </div>
            <div className="ai-meta-list">
              <div className="ai-meta-item">
                <span className="ai-meta-label">Predicted Generation</span>
                <span className="ai-meta-value">
                  {generationPred.predictedGenerationKwh != null
                    ? formatKwh(generationPred.predictedGenerationKwh)
                    : 'Unavailable'}
                </span>
              </div>
              <div className="ai-meta-item">
                <span className="ai-meta-label">Installation Capacity</span>
                <span className="ai-meta-value">
                  {generationPred.installationCapacityKw != null
                    ? `${generationPred.installationCapacityKw} kW`
                    : '—'}
                </span>
              </div>
              <div className="ai-meta-item">
                <span className="ai-meta-label">Weather Source</span>
                <span className="ai-meta-value">{generationPred.weatherSource || 'not_provided'}</span>
              </div>
              <div className="ai-meta-item">
                <span className="ai-meta-label">Method</span>
                <span className="ai-meta-value">{generationPred.modelMode || '—'}</span>
              </div>
            </div>
            <p className="ai-explanation-note">
              {generationPred.explanation || 'No generation forecast explanation available.'}
            </p>
          </div>
        )}
      </div>

      {/* Coordinator Community-Level Insights */}
      {isCoordinator && communityInsights && (
        <ChartCard
          title={`Coordinator Community Insights (Community #${communityInsights.communityId})`}
          subtitle={`Total Active Capacity: ${
            communityInsights.totalCapacityKw != null ? `${communityInsights.totalCapacityKw} kW` : '—'
          } · Pending Anomaly Reviews: ${communityInsights.pendingAnomalyReviews ?? 0}`}
          height={250}
        >
          {Array.isArray(communityInsights.approvedMonthlySeries) &&
          communityInsights.approvedMonthlySeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={communityInsights.approvedMonthlySeries.map((r) => ({
                  period: formatMonthLabel(r.yr, r.mo),
                  generation: Number(r.generation_kwh || 0),
                  consumption: r.consumption_kwh != null ? Number(r.consumption_kwh) : 0,
                }))}
                margin={{ top: 10, right: 16, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#64748b' }} tickMargin={8} />
                <YAxis
                  width={62}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  label={{ value: 'kWh', angle: -90, position: 'insideLeft', offset: 10, fill: '#64748b', fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value, name) => [`${Number(value).toFixed(1)} kWh`, name]}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '13px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                <Bar dataKey="generation" name="Approved Generation (kWh)" fill="#16a34a" radius={[6, 6, 0, 0]} maxBarSize={44} />
                <Bar dataKey="consumption" name="Approved Consumption (kWh)" fill="#0284c7" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState
              title="No Approved Community Readings"
              description="Approved community readings will appear here once coordinators approve submitted meters."
            />
          )}
        </ChartCard>
      )}

      {/* 7. Anomaly Detection & Review Queue */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Anomaly Detection & Review Queue</h3>
            <p className="card-subtitle">
              Flag-only statistical checks against approved monthly history. Anomalous readings are never auto-rejected.
            </p>
          </div>
          <div className="ai-toolbar">
            <select
              className="form-input ai-select-compact"
              value={selectedReadingId}
              onChange={(e) => setSelectedReadingId(e.target.value)}
            >
              <option value="">Select a reading to check...</option>
              {myAccessibleReadings.map((r) => (
                <option key={r.readingId} value={r.readingId}>
                  #{r.readingId} · {r.periodStart} ({r.status})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleCheckReadingAnomaly}
              disabled={checkingReading || !selectedReadingId}
            >
              {checkingReading ? 'Checking...' : 'Run Anomaly Check'}
            </button>
          </div>
        </div>

        {anomalies.length === 0 ? (
          <EmptyState
            title="No Anomaly Checks Recorded"
            description="New readings are evaluated automatically on submission, or you can select a reading above to run a check."
          />
        ) : (
          <div className="ai-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reading</th>
                  <th>User</th>
                  <th>Period</th>
                  <th>Gen / Cons (kWh)</th>
                  <th>ML Status</th>
                  <th>Score</th>
                  <th>Review Status</th>
                  <th>Explanation</th>
                  {isCoordinator && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {anomalies.map((alert) => {
                  const flags = parseJsonSafe(alert.flags_json, []);
                  const isAnom = Boolean(alert.anomaly_detected);
                  const mlLabel = isAnom ? 'ANOMALY DETECTED' : 'NORMAL';
                  return (
                    <tr key={alert.alert_id}>
                      <td>#{alert.reading_id}</td>
                      <td>{alert.user_name || `User #${alert.user_id}`}</td>
                      <td>{alert.period_start ? String(alert.period_start).slice(0, 7) : '—'}</td>
                      <td>
                        {formatKwh(alert.generation_kwh)} / {formatKwh(alert.consumption_kwh)}
                      </td>
                      <td>
                        <StatusBadge status={mlLabel} variant={getBadgeVariant(mlLabel)} />
                        {Array.isArray(flags) && flags.length > 0 && (
                          <div className="ai-flag-list">
                            {flags.map((flag) => (
                              <span key={flag} className="ai-flag-chip">
                                {flag}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>{alert.anomaly_score != null ? Number(alert.anomaly_score).toFixed(2) : '—'}</td>
                      <td>
                        <StatusBadge
                          status={alert.review_status}
                          variant={getBadgeVariant(alert.review_status)}
                        />
                      </td>
                      <td>
                        <div className="ai-anomaly-explanation">{alert.explanation}</div>
                      </td>
                      {isCoordinator && (
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setReviewModalAlert(alert);
                              setReviewStatus(
                                alert.review_status === 'PENDING_REVIEW' ? 'ACKNOWLEDGED' : alert.review_status
                              );
                              setReviewNotes(alert.review_notes || '');
                            }}
                          >
                            <ShieldCheck size={14} /> Review
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 8. Energy-Saving & Coordination Recommendations */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Energy-Saving & Coordination Recommendations</h3>
            <p className="card-subtitle">
              {dashboard?.recommendationsDisclaimer ||
                'Advisory guidance based on approved readings and forecasts. Estimated surplus does not represent physical electricity transfer.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleGenerateRecommendations}
            disabled={refreshing}
          >
            Generate Recommendations
          </button>
        </div>

        {recommendations.length === 0 ? (
          <EmptyState
            title="No Active Recommendations"
            description="Click Generate Recommendations to evaluate your latest approved readings and forecasts."
          />
        ) : (
          <div className="ai-rec-grid">
            {recommendations.map((rec) => {
              const metrics = parseJsonSafe(rec.supporting_metrics_json, {});
              return (
                <div key={rec.recommendation_id} className="ai-rec-card">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="ai-rec-header">
                      <StatusBadge status={rec.priority} variant={getBadgeVariant(rec.priority)} />
                      <span className="ai-rec-category">{rec.rec_type}</span>
                    </div>
                    <h4 className="ai-rec-title">{rec.title}</h4>
                    <p className="ai-rec-body">{rec.explanation}</p>
                    {rec.suggested_action && (
                      <div className="ai-rec-action">
                        <strong>Suggested Action:</strong> {rec.suggested_action}
                      </div>
                    )}
                    {metrics && Object.keys(metrics).length > 0 && (
                      <div className="ai-rec-metrics">
                        {Object.entries(metrics).map(([k, v]) => (
                          <span key={k} className="ai-metric-chip">
                            {k}: <strong>{String(v)}</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="ai-rec-footer">
                    <span className="ai-rec-basis">{rec.evidence_basis || rec.prediction_period}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleDismissRecommendation(rec.recommendation_id)}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Coordinator Anomaly Review Modal */}
      <Modal
        isOpen={Boolean(reviewModalAlert)}
        onClose={() => setReviewModalAlert(null)}
        title={`Review Anomaly Alert #${reviewModalAlert?.alert_id || ''}`}
      >
        <form onSubmit={handleSubmitAnomalyReview}>
          <p className="ai-rec-body" style={{ marginBottom: 14 }}>
            {reviewModalAlert?.explanation}
          </p>
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label className="form-label">Review Decision</label>
            <select
              className="form-input"
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value)}
            >
              <option value="ACKNOWLEDGED">Acknowledged (Keep Reading Pending)</option>
              <option value="APPROVED">Verified / Cleared</option>
              <option value="DISMISSED">Dismiss Alert</option>
              <option value="REJECTED">Flagged Confirmed</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label">Coordinator Notes</label>
            <textarea
              className="form-input"
              rows={3}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Optional review notes for audit trail..."
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setReviewModalAlert(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submittingReview}>
              {submittingReview ? 'Saving...' : 'Save Review'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
