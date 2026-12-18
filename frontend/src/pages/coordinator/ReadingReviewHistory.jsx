import { useState, useMemo } from 'react';
import { Eye } from 'lucide-react';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { formatKwh, formatDate, formatDateRange } from '../../utils/formatters';

const PAGE_SIZE = 7;

export default function ReadingReviewHistory() {
  const { usersList } = useAuth();
  const { readingReviews, readings, installations } = useAppData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState(null);

  const enriched = useMemo(() => {
    return readingReviews
      .map((rv) => {
        const reading = readings.find((r) => r.readingId === rv.readingId);
        const owner = usersList.find((u) => u.userId === reading?.userId);
        const coordinator = usersList.find((u) => u.userId === rv.coordinatorId);
        const asset = reading?.installationId
          ? installations.find((i) => i.installationId === reading.installationId)?.installationName
          : 'Member Utility Meter';
        return {
          ...rv,
          reading,
          owner,
          coordinatorName: rv.coordinatorName || coordinator?.fullName || `Coordinator #${rv.coordinatorId}`,
          asset,
        };
      })
      .filter((item) => {
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          String(item.readingId).includes(q) ||
          (item.owner?.fullName || '').toLowerCase().includes(q) ||
          (item.asset || '').toLowerCase().includes(q);
        const matchesStatus = !statusFilter || item.reviewStatus === statusFilter;
        return matchesSearch && matchesStatus;
      });
  }, [readingReviews, readings, usersList, installations, search, statusFilter]);

  const paginated = enriched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = [
    { key: 'reviewId', header: 'Review ID', render: (rv) => <span className="font-semibold">#{rv.reviewId}</span> },
    { key: 'readingId', header: 'Reading ID', render: (rv) => `#${rv.readingId}` },
    {
      key: 'owner',
      header: 'User',
      render: (rv) => (
        <div>
          <div className="font-semibold">{rv.owner?.fullName || '—'}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{rv.owner?.role}</div>
        </div>
      ),
    },
    { key: 'asset', header: 'Asset', render: (rv) => rv.asset || '—' },
    {
      key: 'period',
      header: 'Period',
      render: (rv) =>
        rv.reading ? formatDateRange(rv.reading.periodStart, rv.reading.periodEnd) : '—',
    },
    {
      key: 'gen',
      header: 'Generation',
      render: (rv) => formatKwh(rv.reading?.generationKwh),
    },
    {
      key: 'cons',
      header: 'Consumption',
      render: (rv) => formatKwh(rv.reading?.consumptionKwh),
    },
    { key: 'reviewStatus', header: 'Decision', render: (rv) => <StatusBadge status={rv.reviewStatus} /> },
    { key: 'reviewedAt', header: 'Reviewed', render: (rv) => formatDate(rv.reviewedAt) },
    {
      key: 'actions',
      header: 'Details',
      render: (rv) => (
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(rv)}>
          <Eye size={14} /> View
        </button>
      ),
    },
  ];

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Reading Review History</h1>
          <p className="page-subtitle">
            Audit trail from `reading_reviews` (`APPROVED` and `REJECTED` decisions).
          </p>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <SearchBar
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search user, reading ID, or asset..."
            />
            <FilterDropdown
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={['APPROVED', 'REJECTED']}
              allLabel="All Decisions"
            />
          </div>
        </div>

        <DataTable columns={columns} data={paginated} rowKey="reviewId" />
        <Pagination
          currentPage={page}
          totalItems={enriched.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      <Modal
        isOpen={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Review #${viewing.reviewId} (Reading #${viewing.readingId})` : ''}
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setViewing(null)}>
            Close
          </button>
        }
      >
        {viewing && (
          <div className="section-stack" style={{ gap: 14 }}>
            <div className="detail-grid">
              <div>
                <div className="detail-item-label">User</div>
                <div className="detail-item-value">{viewing.owner?.fullName || '—'}</div>
              </div>
              <div>
                <div className="detail-item-label">Decision</div>
                <div className="mt-1"><StatusBadge status={viewing.reviewStatus} /></div>
              </div>
              <div>
                <div className="detail-item-label">Coordinator</div>
                <div className="detail-item-value">{viewing.coordinatorName}</div>
              </div>
              <div>
                <div className="detail-item-label">Reviewed At</div>
                <div className="detail-item-value">{formatDate(viewing.reviewedAt)}</div>
              </div>
            </div>
            {viewing.reviewComments && (
              <div className={`alert-banner ${viewing.reviewStatus === 'REJECTED' ? 'alert-danger' : 'alert-info'}`}>
                <div>
                  <div className="font-semibold">Review Comments</div>
                  <div className="mt-1">{viewing.reviewComments}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
