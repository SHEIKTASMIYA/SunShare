import { useState, useMemo } from 'react';
import { GitMerge, Plus } from 'lucide-react';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import {
  ALLOCATION_STATUSES,
  formatKwh,
  formatCurrency,
  formatDateTime,
} from '../../utils/formatters';

export default function EnergyAllocations() {
  const { usersList } = useAuth();
  const {
    allocations,
    offers,
    requests,
    createAllocation,
    updateAllocationStatus,
    showToast,
  } = useAppData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const openOffers = offers.filter((o) => o.status === 'AVAILABLE' || o.status === 'RESERVED');
  const approvedRequests = requests.filter((r) => r.status === 'APPROVED');

  const [form, setForm] = useState({
    offerId: '',
    requestId: '',
    allocatedKwh: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveOfferId = form.offerId || (openOffers[0]?.offerId ? String(openOffers[0].offerId) : '');
  const effectiveRequestId =
    form.requestId || (approvedRequests[0]?.requestId ? String(approvedRequests[0].requestId) : '');

  const selectedOffer = openOffers.find((o) => o.offerId === Number(effectiveOfferId));

  const getUserName = (id) =>
    usersList.find((u) => u.userId === id)?.fullName || `User #${id}`;

  const filtered = useMemo(() => {
    return allocations.filter((a) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        String(a.allocationId).includes(q) ||
        String(a.offerId).includes(q) ||
        String(a.requestId).includes(q);
      const matchesStatus = !statusFilter || a.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [allocations, search, statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const errs = {};
    if (!effectiveOfferId) errs.offerId = 'Select an energy offer (`offer_id`).';
    if (!effectiveRequestId) errs.requestId = 'Select an approved request (`request_id`).';
    if (!form.allocatedKwh || Number(form.allocatedKwh) <= 0) errs.allocatedKwh = 'Must be > 0 kWh.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await createAllocation({
        ...form,
        offerId: effectiveOfferId,
        requestId: effectiveRequestId,
      });
      setCreateOpen(false);
      setForm((p) => ({ ...p, allocatedKwh: '' }));
    } catch (err) {
      setSubmitError(err.message || 'Unable to create energy allocation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (allocationId, nextStatus) => {
    try {
      await updateAllocationStatus(allocationId, nextStatus);
    } catch (err) {
      showToast(err.message || 'Unable to update allocation status.', 'error');
    }
  };

  const columns = [
    { key: 'allocationId', header: 'Allocation ID', render: (a) => <span className="font-semibold">#{a.allocationId}</span> },
    {
      key: 'offerId',
      header: 'Offer (`offer_id`)',
      render: (a) => {
        const off = offers.find((o) => o.offerId === a.offerId);
        return (
          <div>
            <div className="font-semibold">Offer #{a.offerId}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              {off ? `${getUserName(off.userId)} (${off.offeredKwh} kWh)` : '—'}
            </div>
          </div>
        );
      },
    },
    {
      key: 'requestId',
      header: 'Request (`request_id`)',
      render: (a) => {
        const req = requests.find((r) => r.requestId === a.requestId);
        return (
          <div>
            <div className="font-semibold">Request #{a.requestId}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              {req ? `${getUserName(req.userId)} (${req.requestedKwh} kWh)` : '—'}
            </div>
          </div>
        );
      },
    },
    { key: 'allocatedKwh', header: 'Allocated kWh', render: (a) => formatKwh(a.allocatedKwh) },
    { key: 'pricePerKwh', header: 'Price / kWh', render: (a) => formatCurrency(a.pricePerKwh) },
    { key: 'allocatedAt', header: 'Allocated At', render: (a) => formatDateTime(a.allocatedAt) },
    { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    {
      key: 'actions',
      header: 'Update Status',
      render: (a) => (
        <select
          className="filter-select"
          value={a.status}
          onChange={(e) => handleStatusUpdate(a.allocationId, e.target.value)}
          aria-label={`Update allocation ${a.allocationId}`}
          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
        >
          {['CONFIRMED', 'COMPLETED', 'CANCELLED'].map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
      ),
    },
  ];

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Energy Allocations</h1>
          <p className="page-subtitle">
            Pair `energy_offers` and `energy_requests` into `energy_allocations` (`UNIQUE(offer_id, request_id)`).
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} /> Create Allocation
        </button>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <SearchBar value={search} onChange={setSearch} placeholder="Search Allocation, Offer, or Request ID..." />
            <FilterDropdown value={statusFilter} onChange={setStatusFilter} options={ALLOCATION_STATUSES} allLabel="All Statuses" />
          </div>
        </div>

        <DataTable columns={columns} data={filtered} rowKey="allocationId" />
      </div>

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Energy Allocation (`energy_allocations`)"
      >
        {submitError && (
          <div className="alert-banner alert-danger mb-3">
            <span>{submitError}</span>
          </div>
        )}
        <form onSubmit={handleCreate}>
          <div className="form-grid">
            <FormInput
              label="Select Offer (`offer_id`)"
              name="offerId"
              type="select"
              value={effectiveOfferId}
              onChange={(e) => setForm((p) => ({ ...p, offerId: e.target.value }))}
              placeholder="Choose AVAILABLE/RESERVED offer..."
              options={openOffers.map((o) => ({
                value: String(o.offerId),
                label: `Offer #${o.offerId} — ${getUserName(o.userId)} (${o.offeredKwh} kWh @ ₹${o.pricePerKwh})`,
              }))}
              required
              fullWidth
              error={errors.offerId}
            />
            <FormInput
              label="Select Approved Request (`request_id`)"
              name="requestId"
              type="select"
              value={effectiveRequestId}
              onChange={(e) => setForm((p) => ({ ...p, requestId: e.target.value }))}
              placeholder="Choose APPROVED request..."
              options={approvedRequests.map((r) => ({
                value: String(r.requestId),
                label: `Request #${r.requestId} — ${getUserName(r.userId)} (${r.requestedKwh} kWh)`,
              }))}
              required
              fullWidth
              error={errors.requestId}
            />
            <FormInput
              label="Allocated kWh"
              name="allocatedKwh"
              type="number"
              min="0.01"
              step="0.01"
              value={form.allocatedKwh}
              onChange={(e) => setForm((p) => ({ ...p, allocatedKwh: e.target.value }))}
              required
              error={errors.allocatedKwh}
            />
            <FormInput
              label="Offer Unit Price (₹/kWh)"
              name="pricePerKwh"
              value={selectedOffer ? String(selectedOffer.pricePerKwh) : '0.00'}
              disabled
              hint="Automatically set from the selected Offer by the backend"
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <GitMerge size={16} /> {submitting ? 'Creating...' : 'Create Allocation'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
