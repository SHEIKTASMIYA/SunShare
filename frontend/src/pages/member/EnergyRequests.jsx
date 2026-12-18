import { useState, useMemo } from 'react';
import { HandCoins, Plus, XCircle } from 'lucide-react';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import {
  REQUEST_STATUSES,
  formatKwh,
  formatCurrency,
  formatDate,
} from '../../utils/formatters';

export default function EnergyRequests() {
  const { user } = useAuth();
  const { requests, communities, getUserCommunityId, createRequest, updateRequestStatus, showToast } = useAppData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState(() => ({
    communityId: getUserCommunityId(user?.userId) ? String(getUserCommunityId(user?.userId)) : '',
    requestedKwh: '',
    pricePerKwh: '',
    requestDate: new Date().toISOString().slice(0, 10),
    requiredUntil: '',
  }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const defaultComm = getUserCommunityId(user?.userId);
  const effectiveCommunityId = form.communityId || (defaultComm ? String(defaultComm) : '');

  const filtered = useMemo(() => {
    return requests
      .filter((r) => r.userId === user?.userId)
      .filter((r) => {
        const q = search.toLowerCase();
        const matchesSearch = !q || String(r.requestId).includes(q) || r.requestDate.includes(q);
        const matchesStatus = !statusFilter || r.status === statusFilter;
        return matchesSearch && matchesStatus;
      });
  }, [requests, user?.userId, search, statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const errs = {};
    if (!effectiveCommunityId) errs.communityId = 'Select a community.';
    if (!form.requestedKwh || Number(form.requestedKwh) <= 0) errs.requestedKwh = 'Must be > 0 kWh.';
    if (form.pricePerKwh !== '' && Number(form.pricePerKwh) <= 0) {
      errs.pricePerKwh = 'Must be > 0 if specified (`energy_requests` CHECK).';
    }
    if (!form.requestDate) errs.requestDate = 'Request date is required.';
    if (form.requiredUntil && form.requiredUntil < form.requestDate) {
      errs.requiredUntil = 'Required until must be on or after request date.';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await createRequest({ ...form, communityId: effectiveCommunityId }, user);
      setCreateOpen(false);
      setForm((p) => ({ ...p, requestedKwh: '', pricePerKwh: '' }));
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      await updateRequestStatus(requestId, 'CANCELLED');
    } catch (err) {
      showToast(err.message || 'Unable to cancel request.', 'error');
    }
  };

  const columns = [
    { key: 'requestId', header: 'Request ID', render: (r) => <span className="font-semibold">#{r.requestId}</span> },
    { key: 'requestedKwh', header: 'Requested Energy', render: (r) => formatKwh(r.requestedKwh) },
    { key: 'pricePerKwh', header: 'Max Price / kWh', render: (r) => formatCurrency(r.pricePerKwh) },
    { key: 'requestDate', header: 'Request Date', render: (r) => formatDate(r.requestDate) },
    { key: 'requiredUntil', header: 'Required Until', render: (r) => formatDate(r.requiredUntil) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (r) =>
        r.status === 'PENDING' || r.status === 'APPROVED' ? (
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => handleCancelRequest(r.requestId)}
          >
            <XCircle size={14} /> Cancel
          </button>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
  ];

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">My Energy Requests</h1>
          <p className="page-subtitle">
            Submit and manage community solar demand requests (`energy_requests`).
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} /> Create Energy Request
        </button>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <SearchBar value={search} onChange={setSearch} placeholder="Search Request ID or date..." />
            <FilterDropdown value={statusFilter} onChange={setStatusFilter} options={REQUEST_STATUSES} allLabel="All Statuses" />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          rowKey="requestId"
          emptyTitle="No energy requests yet"
          emptyDescription="Submit an energy request so your coordinator can allocate available solar offers."
        />
      </div>

      <Modal
        isOpen={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setSubmitError('');
        }}
        title="Create Energy Request (`energy_requests`)"
      >
        {submitError && (
          <div className="alert-banner alert-danger mb-3">
            <span>{submitError}</span>
          </div>
        )}
        <form onSubmit={handleCreate}>
          <div className="form-grid">
            <FormInput
              label="Community"
              name="communityId"
              type="select"
              value={effectiveCommunityId}
              onChange={(e) => setForm((p) => ({ ...p, communityId: e.target.value }))}
              options={communities.map((c) => ({
                value: String(c.communityId),
                label: c.communityName,
              }))}
              required
              fullWidth
              error={errors.communityId}
            />
            <FormInput
              label="Requested Energy (kWh)"
              name="requestedKwh"
              type="number"
              min="0.01"
              step="0.01"
              value={form.requestedKwh}
              onChange={(e) => setForm((p) => ({ ...p, requestedKwh: e.target.value }))}
              placeholder="Must be > 0"
              required
              error={errors.requestedKwh}
            />
            <FormInput
              label="Preferred Max Price / kWh (Optional)"
              name="pricePerKwh"
              type="number"
              min="0.01"
              step="0.01"
              value={form.pricePerKwh}
              onChange={(e) => setForm((p) => ({ ...p, pricePerKwh: e.target.value }))}
              placeholder="Leave blank or > 0"
              error={errors.pricePerKwh}
            />
            <FormInput
              label="Request Date"
              name="requestDate"
              type="date"
              value={form.requestDate}
              onChange={(e) => setForm((p) => ({ ...p, requestDate: e.target.value }))}
              required
              error={errors.requestDate}
            />
            <FormInput
              label="Required Until (Optional)"
              name="requiredUntil"
              type="date"
              value={form.requiredUntil}
              onChange={(e) => setForm((p) => ({ ...p, requiredUntil: e.target.value }))}
              error={errors.requiredUntil}
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <HandCoins size={16} /> {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
