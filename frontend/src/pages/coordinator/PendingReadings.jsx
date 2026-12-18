import { useState, useMemo, useCallback } from 'react';
import { Check, X, Eye } from 'lucide-react';
import DataTable from '../../components/tables/DataTable';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { formatKwh, formatDate, formatDateRange } from '../../utils/formatters';

export default function PendingReadings() {
  const { user, usersList } = useAuth();
  const { readings, installations, reviewReading, showToast } = useAppData();

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [viewing, setViewing] = useState(null);
  const [approving, setApproving] = useState(null);
  const [approvalComments, setApprovalComments] = useState('');
  const [rejecting, setRejecting] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const getUser = useCallback(
    (userId) => usersList.find((u) => u.userId === userId),
    [usersList]
  );
  const getAssetName = useCallback(
    (r) => {
      if (!r.installationId) return 'Member Utility Meter';
      return installations.find((i) => i.installationId === r.installationId)?.installationName || `Installation #${r.installationId}`;
    },
    [installations]
  );

  const pendingReadings = useMemo(() => {
    return readings
      .filter((r) => r.status === 'PENDING')
      .filter((r) => {
        const uName = (getUser(r.userId)?.fullName || '').toLowerCase();
        const aName = getAssetName(r).toLowerCase();
        const q = search.toLowerCase();
        const matchesSearch = !q || uName.includes(q) || aName.includes(q) || String(r.readingId).includes(q);
        const matchesSource = !sourceFilter || r.readingSource === sourceFilter;
        return matchesSearch && matchesSource;
      });
  }, [readings, getUser, getAssetName, search, sourceFilter]);

  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await reviewReading(approving.readingId, 'APPROVED', approvalComments.trim(), user);
      setApproving(null);
      setApprovalComments('');
    } catch (err) {
      showToast(err.message || 'Unable to approve reading.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim() || rejectionReason.trim().length < 8) {
      setReasonError('Please provide a clear rejection reason (at least 8 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await reviewReading(rejecting.readingId, 'REJECTED', rejectionReason.trim(), user);
      setRejecting(null);
      setRejectionReason('');
      setReasonError('');
    } catch (err) {
      showToast(err.message || 'Unable to reject reading.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'user',
      header: 'Submitted User',
      render: (r) => {
        const u = getUser(r.userId);
        return (
          <div>
            <div className="font-semibold">{u?.fullName || `User #${r.userId}`}</div>
            <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
              {u?.role} • #{r.readingId}
            </div>
          </div>
        );
      },
    },
    {
      key: 'asset',
      header: 'Source / Asset',
      render: (r) => (
        <div>
          <div>{getAssetName(r)}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{r.readingSource}</div>
        </div>
      ),
    },
    {
      key: 'period',
      header: 'Reporting Period',
      render: (r) => formatDateRange(r.periodStart, r.periodEnd),
    },
    { key: 'generation', header: 'Generation', render: (r) => formatKwh(r.generationKwh) },
    { key: 'consumption', header: 'Consumption', render: (r) => formatKwh(r.consumptionKwh) },
    { key: 'submittedAt', header: 'Submitted', render: (r) => formatDate(r.submittedAt) },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(r)} title="Inspect">
            <Eye size={14} />
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setApproving(r);
              setApprovalComments('');
            }}
          >
            <Check size={14} /> Approve
          </button>
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => {
              setRejecting(r);
              setRejectionReason('');
              setReasonError('');
            }}
          >
            <X size={14} /> Reject
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Pending Reading Approvals</h1>
          <p className="page-subtitle">
            Verify `PENDING` readings and persist decisions into `reading_reviews` (`APPROVED` / `REJECTED`).
          </p>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search user, installation, or reading ID..."
            />
            <FilterDropdown
              value={sourceFilter}
              onChange={setSourceFilter}
              options={['INSTALLATION', 'MEMBER_METER']}
              allLabel="All Sources"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={pendingReadings}
          rowKey="readingId"
          emptyTitle="All caught up!"
          emptyDescription="There are no PENDING energy readings awaiting review."
        />
      </div>

      {/* View Details Modal */}
      <Modal
        isOpen={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Inspect Reading #${viewing.readingId}` : ''}
        footer={
          viewing && (
            <>
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  setRejecting(target);
                }}
              >
                Reject
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  setApproving(target);
                }}
              >
                Approve
              </button>
            </>
          )
        }
      >
        {viewing && (
          <div className="detail-grid">
            <div>
              <div className="detail-item-label">Submitted User</div>
              <div className="detail-item-value">{getUser(viewing.userId)?.fullName}</div>
            </div>
            <div>
              <div className="detail-item-label">Reading Source</div>
              <div className="detail-item-value">{viewing.readingSource}</div>
            </div>
            <div>
              <div className="detail-item-label">Asset</div>
              <div className="detail-item-value">{getAssetName(viewing)}</div>
            </div>
            <div>
              <div className="detail-item-label">Period</div>
              <div className="detail-item-value">{formatDateRange(viewing.periodStart, viewing.periodEnd)}</div>
            </div>
            <div>
              <div className="detail-item-label">Generation</div>
              <div className="detail-item-value">{formatKwh(viewing.generationKwh)}</div>
            </div>
            <div>
              <div className="detail-item-label">Consumption</div>
              <div className="detail-item-value">{formatKwh(viewing.consumptionKwh)}</div>
            </div>
            <div>
              <div className="detail-item-label">Grid Import</div>
              <div className="detail-item-value">{formatKwh(viewing.gridImportKwh)}</div>
            </div>
            <div>
              <div className="detail-item-label">Grid Export</div>
              <div className="detail-item-value">{formatKwh(viewing.gridExportKwh)}</div>
            </div>
            <div>
              <div className="detail-item-label">Self Consumption</div>
              <div className="detail-item-value">{formatKwh(viewing.selfConsumptionKwh)}</div>
            </div>
          </div>
        )}
      </Modal>

      {/* Approve Modal with Optional Comments */}
      <Modal
        isOpen={Boolean(approving)}
        onClose={() => setApproving(null)}
        title={approving ? `Approve Reading #${approving.readingId}` : ''}
      >
        {approving && (
          <form onSubmit={handleApproveSubmit} className="section-stack" style={{ gap: 14 }}>
            <p className="text-muted">
              Confirm `APPROVED` status for Reading #{approving.readingId} submitted by{' '}
              <strong>{getUser(approving.userId)?.fullName}</strong>.
            </p>
            <FormInput
              label="Review Comments (Optional)"
              name="approvalComments"
              type="textarea"
              rows={3}
              value={approvalComments}
              onChange={(e) => setApprovalComments(e.target.value)}
              placeholder="Optional verification notes for `reading_reviews.review_comments`..."
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" onClick={() => setApproving(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Approving...' : 'Confirm Approval'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        title={rejecting ? `Reject Reading #${rejecting.readingId}` : ''}
      >
        {rejecting && (
          <form onSubmit={handleRejectSubmit} className="section-stack" style={{ gap: 14 }}>
            <p className="text-muted">
              Provide `review_comments` explaining why Reading #{rejecting.readingId} is being rejected.
            </p>
            <FormInput
              label="Rejection Comments"
              name="rejectionReason"
              type="textarea"
              rows={4}
              value={rejectionReason}
              onChange={(e) => {
                setRejectionReason(e.target.value);
                if (reasonError) setReasonError('');
              }}
              placeholder="e.g., Generation figure exceeds rated array output for period..."
              required
              error={reasonError}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" onClick={() => setRejecting(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
