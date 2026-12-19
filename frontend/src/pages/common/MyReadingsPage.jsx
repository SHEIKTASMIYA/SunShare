import { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Plus, AlertCircle } from 'lucide-react';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { readingService } from '../../services/readingService';
import {
  formatKwh,
  formatDate,
  formatDateRange,
  ROLES,
  READING_STATUSES,
} from '../../utils/formatters';

const PAGE_SIZE = 6;

export default function MyReadingsPage() {
  const { user, usersList } = useAuth();
  const { readings, installations, readingReviews } = useAppData();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedReading, setSelectedReading] = useState(null);
  const [qualitySummary, setQualitySummary] = useState([]);

  const isProsumer = user?.role === ROLES.PROSUMER;

  useEffect(() => {
    let active = true;
    if (!isProsumer || !user?.userId) return undefined;
    readingService
      .getDataQuality()
      .then((res) => {
        if (active && Array.isArray(res)) setQualitySummary(res);
      })
      .catch(() => {
        // Non-blocking quality indicator
      });
    return () => {
      active = false;
    };
  }, [isProsumer, user?.userId]);

  const getAssetLabel = useCallback(
    (r) => {
      if (r.readingSource === 'MEMBER_METER' || !r.installationId) {
        return 'Member Utility Meter';
      }
      const ins = installations.find((i) => i.installationId === r.installationId);
      return ins ? ins.installationName : `Installation #${r.installationId}`;
    },
    [installations]
  );

  const getLatestReview = (readingId) =>
    readingReviews.find((rv) => rv.readingId === readingId);

  const filteredReadings = useMemo(() => {
    return readings
      .filter((r) => r.userId === Number(user?.userId))
      .filter((r) => {
        const assetLabel = getAssetLabel(r).toLowerCase();
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          String(r.readingId).includes(q) ||
          assetLabel.includes(q) ||
          r.periodStart.includes(q) ||
          r.periodEnd.includes(q);
        const matchesSource = !sourceFilter || r.readingSource === sourceFilter;
        const matchesStatus = !statusFilter || r.status === statusFilter;
        return matchesSearch && matchesSource && matchesStatus;
      });
  }, [readings, getAssetLabel, user?.userId, search, sourceFilter, statusFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredReadings.slice(start, start + PAGE_SIZE);
  }, [filteredReadings, currentPage]);

  const columns = [
    {
      key: 'readingId',
      header: 'Reading ID',
      render: (r) => <span className="font-semibold">#{r.readingId}</span>,
    },
    {
      key: 'period',
      header: 'Reporting Period',
      render: (r) => (
        <div>
          <div className="font-semibold">{formatDateRange(r.periodStart, r.periodEnd)}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
            {getAssetLabel(r)} ({r.readingSource})
          </div>
        </div>
      ),
    },
    {
      key: 'generationKwh',
      header: 'Generation',
      render: (r) => formatKwh(r.generationKwh),
    },
    {
      key: 'consumptionKwh',
      header: 'Consumption',
      render: (r) => formatKwh(r.consumptionKwh),
    },
    {
      key: 'submittedAt',
      header: 'Submitted',
      render: (r) => formatDate(r.submittedAt),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (r) => (
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setSelectedReading(r)}
        >
          <Eye size={14} /> View
        </button>
      ),
    },
  ];

  const selectedReview = selectedReading ? getLatestReview(selectedReading.readingId) : null;

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">My Energy Readings</h1>
          <p className="page-subtitle">
            Review submitted `energy_readings` records, status badges, and coordinator `reading_reviews` remarks.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() =>
            navigate(isProsumer ? '/prosumer/submit-reading' : '/member/submit-consumption')
          }
        >
          <Plus size={16} />
          {isProsumer ? 'Submit Energy Reading' : 'Submit Consumption'}
        </button>
      </div>

      {isProsumer && qualitySummary.length > 0 && (
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Reading Completeness & Missing Periods</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
            {qualitySummary.map((q) => (
              <div
                key={q.installationId}
                style={{
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-surface-muted)',
                  fontSize: '0.84rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                  <span>{q.installationName}</span>
                  <span>{q.completenessPct}%</span>
                </div>
                <div style={{ color: 'var(--color-text-muted)', marginTop: 4 }}>
                  Approved: {q.approvedMonths?.length || 0} · Missing: {q.missingMonths?.length || 0}
                  {q.missingMonths?.length > 0 ? ` (${q.missingMonths.slice(0, 3).join(', ')})` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <SearchBar
              value={search}
              onChange={(v) => {
                setSearch(v);
                setCurrentPage(1);
              }}
              placeholder="Search Reading ID, installation, or YYYY-MM..."
            />
            <FilterDropdown
              value={sourceFilter}
              onChange={(v) => {
                setSourceFilter(v);
                setCurrentPage(1);
              }}
              options={['INSTALLATION', 'MEMBER_METER']}
              allLabel="All Sources"
            />
            <FilterDropdown
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setCurrentPage(1);
              }}
              options={READING_STATUSES}
              allLabel="All Statuses"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={paginated}
          rowKey="readingId"
          emptyTitle="No readings found"
          emptyDescription="Submit your reading or clear filters to see records."
        />

        <Pagination
          currentPage={currentPage}
          totalItems={filteredReadings.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
        />
      </div>

      <Modal
        isOpen={Boolean(selectedReading)}
        onClose={() => setSelectedReading(null)}
        title={selectedReading ? `Reading Details — #${selectedReading.readingId}` : ''}
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setSelectedReading(null)}>
            Close
          </button>
        }
      >
        {selectedReading && (
          <div className="section-stack" style={{ gap: 16 }}>
            <div className="detail-grid">
              <div>
                <div className="detail-item-label">Reporting Period</div>
                <div className="detail-item-value">
                  {formatDateRange(selectedReading.periodStart, selectedReading.periodEnd)}
                </div>
              </div>
              <div>
                <div className="detail-item-label">Status</div>
                <div className="mt-1"><StatusBadge status={selectedReading.status} /></div>
              </div>
              <div>
                <div className="detail-item-label">Reading Source</div>
                <div className="detail-item-value">{selectedReading.readingSource}</div>
              </div>
              <div>
                <div className="detail-item-label">Asset</div>
                <div className="detail-item-value">{getAssetLabel(selectedReading)}</div>
              </div>
              <div>
                <div className="detail-item-label">Generation (kWh)</div>
                <div className="detail-item-value">{formatKwh(selectedReading.generationKwh)}</div>
              </div>
              <div>
                <div className="detail-item-label">Consumption (kWh)</div>
                <div className="detail-item-value">{formatKwh(selectedReading.consumptionKwh)}</div>
              </div>
              <div>
                <div className="detail-item-label">Grid Import (kWh)</div>
                <div className="detail-item-value">{formatKwh(selectedReading.gridImportKwh)}</div>
              </div>
              <div>
                <div className="detail-item-label">Grid Export (kWh)</div>
                <div className="detail-item-value">{formatKwh(selectedReading.gridExportKwh)}</div>
              </div>
              <div>
                <div className="detail-item-label">Self Consumption (kWh)</div>
                <div className="detail-item-value">{formatKwh(selectedReading.selfConsumptionKwh)}</div>
              </div>
              <div>
                <div className="detail-item-label">Submitted At</div>
                <div className="detail-item-value">{formatDate(selectedReading.submittedAt)}</div>
              </div>
            </div>

            {selectedReview && (
              <div className={`alert-banner ${selectedReading.status === 'REJECTED' ? 'alert-danger' : 'alert-info'}`}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div className="font-semibold">
                    Review ({selectedReview.reviewStatus}) by{' '}
                    {selectedReview.coordinatorName ||
                      usersList.find((u) => u.userId === selectedReview.coordinatorId)?.fullName ||
                      `Coordinator #${selectedReview.coordinatorId}`}{' '}
                    on {formatDate(selectedReview.reviewedAt)}
                  </div>
                  {selectedReview.reviewComments && (
                    <div style={{ marginTop: 3 }}>{selectedReview.reviewComments}</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
