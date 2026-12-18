import { useState, useMemo, useCallback } from 'react';
import { Zap, Plus, XCircle } from 'lucide-react';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import {
  OFFER_STATUSES,
  formatKwh,
  formatCurrency,
  formatDateRange,
} from '../../utils/formatters';

export default function EnergyOffers() {
  const { user } = useAuth();
  const { offers, installations, readings, createOffer, updateOfferStatus, showToast } = useAppData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const myInstallations = installations.filter(
    (i) => i.userId === user?.userId && i.installationStatus === 'ACTIVE'
  );
  const myApprovedReadings = readings.filter(
    (r) =>
      r.userId === user?.userId &&
      r.readingSource === 'INSTALLATION' &&
      r.status === 'APPROVED' &&
      Number(r.gridExportKwh || 0) > 0
  );

  const [form, setForm] = useState({
    installationId: '',
    readingId: '',
    offeredKwh: '',
    pricePerKwh: '4.50',
    availableFrom: '2026-12-18',
    availableUntil: '2027-01-18',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveInstallationId =
    form.installationId || (myInstallations[0]?.installationId ? String(myInstallations[0].installationId) : '');
  const effectiveReadingId =
    form.readingId || (myApprovedReadings[0]?.readingId ? String(myApprovedReadings[0].readingId) : '');

  const selectedReading = myApprovedReadings.find((r) => r.readingId === Number(effectiveReadingId));
  const alreadyOfferedForReading = selectedReading
    ? offers
        .filter((o) => o.readingId === selectedReading.readingId && o.status !== 'CANCELLED')
        .reduce((sum, o) => sum + Number(o.offeredKwh || 0), 0)
    : 0;
  const remainingExportKwh = selectedReading
    ? Math.max(0, Number(selectedReading.gridExportKwh || 0) - alreadyOfferedForReading)
    : 0;

  const getInstallationName = useCallback(
    (id) => installations.find((i) => i.installationId === id)?.installationName || `Installation #${id}`,
    [installations]
  );

  const filtered = useMemo(() => {
    return offers
      .filter((o) => o.userId === user?.userId)
      .filter((o) => {
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          String(o.offerId).includes(q) ||
          getInstallationName(o.installationId).toLowerCase().includes(q);
        const matchesStatus = !statusFilter || o.status === statusFilter;
        return matchesSearch && matchesStatus;
      });
  }, [offers, getInstallationName, user?.userId, search, statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const errs = {};
    if (!effectiveInstallationId) errs.installationId = 'Select an installation.';
    if (!effectiveReadingId) {
      errs.readingId = 'An APPROVED reading with Grid Export > 0 kWh is required.';
    }
    if (!form.offeredKwh || Number(form.offeredKwh) <= 0) {
      errs.offeredKwh = 'Must be > 0 kWh.';
    } else if (selectedReading && Number(form.offeredKwh) > remainingExportKwh) {
      errs.offeredKwh = `Exceeds remaining verified export (${remainingExportKwh.toFixed(2)} kWh).`;
    }
    if (form.pricePerKwh === '' || Number(form.pricePerKwh) < 0) errs.pricePerKwh = 'Must be >= 0.';
    if (!form.availableFrom) errs.availableFrom = 'Start date is required.';
    if (!form.availableUntil || form.availableUntil < form.availableFrom) {
      errs.availableUntil = 'End date must be on or after start date.';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const ins = myInstallations.find((i) => i.installationId === Number(effectiveInstallationId));
    setSubmitting(true);
    try {
      await createOffer(
        {
          ...form,
          installationId: effectiveInstallationId,
          readingId: effectiveReadingId,
          communityId: selectedReading?.communityId || ins?.communityId,
        },
        user
      );
      setCreateOpen(false);
      setForm((p) => ({ ...p, offeredKwh: '' }));
    } catch (err) {
      setSubmitError(err.message || 'Unable to publish energy offer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOffer = async (offerId) => {
    try {
      await updateOfferStatus(offerId, 'CANCELLED');
    } catch (err) {
      showToast(err.message || 'Unable to cancel offer.', 'error');
    }
  };

  const columns = [
    { key: 'offerId', header: 'Offer ID', render: (o) => <span className="font-semibold">#{o.offerId}</span> },
    {
      key: 'installationId',
      header: 'Installation & Reading',
      render: (o) => (
        <div>
          <div className="font-semibold">{getInstallationName(o.installationId)}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
            Based on Reading #{o.readingId}
          </div>
        </div>
      ),
    },
    { key: 'offeredKwh', header: 'Offered Energy', render: (o) => formatKwh(o.offeredKwh) },
    { key: 'pricePerKwh', header: 'Price / kWh', render: (o) => formatCurrency(o.pricePerKwh) },
    {
      key: 'window',
      header: 'Availability Window',
      render: (o) => formatDateRange(o.availableFrom, o.availableUntil),
    },
    { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (o) =>
        o.status === 'AVAILABLE' ? (
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => handleCancelOffer(o.offerId)}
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
          <h1 className="page-title">My Energy Offers</h1>
          <p className="page-subtitle">
            Publish surplus solar capacity from APPROVED readings into `energy_offers`.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} /> Create Energy Offer
        </button>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <SearchBar value={search} onChange={setSearch} placeholder="Search Offer ID or installation..." />
            <FilterDropdown value={statusFilter} onChange={setStatusFilter} options={OFFER_STATUSES} allLabel="All Statuses" />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          rowKey="offerId"
          emptyTitle="No energy offers yet"
          emptyDescription="Create an offer backed by an APPROVED installation reading."
        />
      </div>

      <Modal
        isOpen={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setSubmitError('');
        }}
        title="Create Energy Offer (`energy_offers`)"
        size="lg"
      >
        {myApprovedReadings.length === 0 && (
          <div className="alert-banner alert-warning mb-3">
            <span>
              No eligible APPROVED installation readings with <strong>Grid Export &gt; 0 kWh</strong> were found. Submit an installation reading with Grid Export and have it approved by your Coordinator first.
            </span>
          </div>
        )}
        {submitError && (
          <div className="alert-banner alert-danger mb-3">
            <span>{submitError}</span>
          </div>
        )}
        <form onSubmit={handleCreate}>
          <div className="form-grid">
            <FormInput
              label="Solar Installation"
              name="installationId"
              type="select"
              value={effectiveInstallationId}
              onChange={(e) => setForm((p) => ({ ...p, installationId: e.target.value }))}
              options={myInstallations.map((i) => ({
                value: String(i.installationId),
                label: `${i.installationName} (${i.capacityKw} kW)`,
              }))}
              required
              error={errors.installationId}
            />
            <FormInput
              label="Approved Reading Reference"
              name="readingId"
              type="select"
              value={effectiveReadingId}
              onChange={(e) => setForm((p) => ({ ...p, readingId: e.target.value }))}
              options={myApprovedReadings.map((r) => ({
                value: String(r.readingId),
                label: `#${r.readingId} (${r.periodStart} to ${r.periodEnd} — Export: ${r.gridExportKwh} kWh)`,
              }))}
              hint={
                selectedReading
                  ? `Remaining offerable export: ${remainingExportKwh.toFixed(2)} kWh of ${selectedReading.gridExportKwh} kWh`
                  : undefined
              }
              required
              error={errors.readingId}
            />
            <FormInput
              label="Offered Energy (kWh)"
              name="offeredKwh"
              type="number"
              min="0.01"
              step="0.01"
              value={form.offeredKwh}
              onChange={(e) => setForm((p) => ({ ...p, offeredKwh: e.target.value }))}
              placeholder="Must be > 0"
              required
              error={errors.offeredKwh}
            />
            <FormInput
              label="Price per kWh (₹)"
              name="pricePerKwh"
              type="number"
              min="0"
              step="0.01"
              value={form.pricePerKwh}
              onChange={(e) => setForm((p) => ({ ...p, pricePerKwh: e.target.value }))}
              required
              error={errors.pricePerKwh}
            />
            <FormInput
              label="Available From"
              name="availableFrom"
              type="date"
              value={form.availableFrom}
              onChange={(e) => setForm((p) => ({ ...p, availableFrom: e.target.value }))}
              required
              error={errors.availableFrom}
            />
            <FormInput
              label="Available Until"
              name="availableUntil"
              type="date"
              value={form.availableUntil}
              onChange={(e) => setForm((p) => ({ ...p, availableUntil: e.target.value }))}
              required
              error={errors.availableUntil}
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Zap size={16} /> {submitting ? 'Publishing...' : 'Publish Offer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
