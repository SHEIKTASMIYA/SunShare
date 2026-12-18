import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Calendar, HandCoins, Eye } from 'lucide-react';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { formatKwh, formatCurrency, formatDateRange } from '../../utils/formatters';

export default function AvailableOffers() {
  const { user, usersList } = useAuth();
  const { offers, installations, communities, createRequest } = useAppData();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [viewingOffer, setViewingOffer] = useState(null);
  const [requestOffer, setRequestOffer] = useState(null);
  const [reqForm, setReqForm] = useState(() => ({
    requestedKwh: '',
    pricePerKwh: '',
    requestDate: new Date().toISOString().slice(0, 10),
    requiredUntil: '',
  }));
  const [reqErrors, setReqErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const getOwnerName = useCallback(
    (userId) => usersList.find((u) => u.userId === userId)?.fullName || `Prosumer #${userId}`,
    [usersList]
  );
  const getInstallation = useCallback(
    (id) => installations.find((i) => i.installationId === id),
    [installations]
  );
  const getInstallationName = useCallback(
    (id) => getInstallation(id)?.installationName || `Installation #${id}`,
    [getInstallation]
  );
  const getCommunityName = (id) =>
    communities.find((c) => c.communityId === id)?.communityName || `Community #${id}`;

  const availableOffers = useMemo(() => {
    return offers
      .filter((o) => o.status === 'AVAILABLE')
      .filter((o) => {
        const q = search.toLowerCase();
        return (
          !q ||
          String(o.offerId).includes(q) ||
          getOwnerName(o.userId).toLowerCase().includes(q) ||
          getInstallationName(o.installationId).toLowerCase().includes(q)
        );
      });
  }, [offers, getOwnerName, getInstallationName, search]);

  const openRequestModal = (offer) => {
    setRequestOffer(offer);
    setReqErrors({});
    setSubmitError('');
    setReqForm({
      requestedKwh: String(offer.offeredKwh || ''),
      pricePerKwh: Number(offer.pricePerKwh) > 0 ? String(offer.pricePerKwh) : '',
      requestDate: new Date().toISOString().slice(0, 10),
      requiredUntil: offer.availableUntil || '',
    });
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const errs = {};
    if (!reqForm.requestedKwh || Number(reqForm.requestedKwh) <= 0) {
      errs.requestedKwh = 'Enter energy amount > 0 kWh.';
    }
    if (reqForm.pricePerKwh !== '' && Number(reqForm.pricePerKwh) <= 0) {
      errs.pricePerKwh = 'Max price must be > 0 if specified.';
    }
    if (!reqForm.requestDate) {
      errs.requestDate = 'Request date is required.';
    }
    if (reqForm.requiredUntil && reqForm.requiredUntil < reqForm.requestDate) {
      errs.requiredUntil = 'Required until must be on or after request date.';
    }
    setReqErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await createRequest(
        {
          communityId: requestOffer.communityId,
          requestedKwh: reqForm.requestedKwh,
          pricePerKwh: reqForm.pricePerKwh,
          requestDate: reqForm.requestDate,
          requiredUntil: reqForm.requiredUntil,
        },
        user
      );
      setRequestOffer(null);
      navigate('/member/requests');
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit energy request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Available Energy Offers</h1>
          <p className="page-subtitle">
            Browse `AVAILABLE` solar surplus offers (`energy_offers`) published by community prosumers.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate('/member/requests')}
        >
          <HandCoins size={16} /> My Energy Requests
        </button>
      </div>

      <div className="toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search Offer ID, prosumer, or installation..."
        />
      </div>

      {availableOffers.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No available offers right now"
          description="Submit an energy request and your coordinator will notify you when new solar surplus offers open."
        />
      ) : (
        <div className="grid-cards">
          {availableOffers.map((offer) => (
            <div key={offer.offerId} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                    Offer #{offer.offerId} • Reading #{offer.readingId}
                  </span>
                  <h3 style={{ fontSize: '1.05rem', marginTop: 2 }}>{getInstallationName(offer.installationId)}</h3>
                </div>
                <StatusBadge status={offer.status} />
              </div>

              <div className="detail-grid" style={{ padding: 12, borderRadius: 10, background: 'var(--color-bg)' }}>
                <div>
                  <div className="detail-item-label">Offered kWh</div>
                  <div className="detail-item-value" style={{ color: 'var(--color-primary)' }}>
                    {formatKwh(offer.offeredKwh)}
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Price</div>
                  <div className="detail-item-value">{formatCurrency(offer.pricePerKwh)}</div>
                </div>
                <div>
                  <div className="detail-item-label">Prosumer</div>
                  <div className="detail-item-value" style={{ fontSize: '0.85rem' }}>
                    {getOwnerName(offer.userId)}
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Community</div>
                  <div className="detail-item-value" style={{ fontSize: '0.85rem' }}>
                    {getCommunityName(offer.communityId)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                <Calendar size={14} />
                <span>Available: {formatDateRange(offer.availableFrom, offer.availableUntil)}</span>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => setViewingOffer(offer)}
                >
                  <Eye size={14} /> Details
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => openRequestModal(offer)}
                >
                  <HandCoins size={14} /> Request Energy
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Offer Details Modal */}
      <Modal
        isOpen={Boolean(viewingOffer)}
        onClose={() => setViewingOffer(null)}
        title={viewingOffer ? `Energy Offer #${viewingOffer.offerId} Details` : ''}
        footer={
          viewingOffer && (
            <>
              <button type="button" className="btn btn-outline" onClick={() => setViewingOffer(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const target = viewingOffer;
                  setViewingOffer(null);
                  openRequestModal(target);
                }}
              >
                <HandCoins size={15} /> Request Energy
              </button>
            </>
          )
        }
      >
        {viewingOffer && (
          <div className="section-stack" style={{ gap: 14 }}>
            <div className="alert-banner alert-info">
              <span>
                SunShare coordinates energy allocation matching within your community. No direct physical electricity transfer occurs between individual meters.
              </span>
            </div>
            <div className="detail-grid">
              <div>
                <div className="detail-item-label">Installation</div>
                <div className="detail-item-value">{getInstallationName(viewingOffer.installationId)}</div>
              </div>
              <div>
                <div className="detail-item-label">Prosumer</div>
                <div className="detail-item-value">{getOwnerName(viewingOffer.userId)}</div>
              </div>
              <div>
                <div className="detail-item-label">Offered Capacity</div>
                <div className="detail-item-value">{formatKwh(viewingOffer.offeredKwh)}</div>
              </div>
              <div>
                <div className="detail-item-label">Price per kWh</div>
                <div className="detail-item-value">{formatCurrency(viewingOffer.pricePerKwh)}</div>
              </div>
              <div>
                <div className="detail-item-label">Community</div>
                <div className="detail-item-value">{getCommunityName(viewingOffer.communityId)}</div>
              </div>
              <div>
                <div className="detail-item-label">Availability Window</div>
                <div className="detail-item-value">
                  {formatDateRange(viewingOffer.availableFrom, viewingOffer.availableUntil)}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Request Energy Modal */}
      <Modal
        isOpen={Boolean(requestOffer)}
        onClose={() => setRequestOffer(null)}
        title={requestOffer ? `Request Energy (Community: ${getCommunityName(requestOffer.communityId)})` : ''}
      >
        {requestOffer && (
          <form onSubmit={handleSubmitRequest} className="section-stack" style={{ gap: 14 }}>
            {submitError && (
              <div className="alert-banner alert-danger">
                <span>{submitError}</span>
              </div>
            )}
            <div className="alert-banner alert-info">
              <span>
                Submitting a request referencing Offer #{requestOffer.offerId} ({formatKwh(requestOffer.offeredKwh)} at {formatCurrency(requestOffer.pricePerKwh)}) for coordinator allocation.
              </span>
            </div>
            <div className="form-grid">
              <FormInput
                label="Requested Energy (kWh)"
                name="requestedKwh"
                type="number"
                min="0.01"
                step="0.01"
                value={reqForm.requestedKwh}
                onChange={(e) => setReqForm((p) => ({ ...p, requestedKwh: e.target.value }))}
                required
                error={reqErrors.requestedKwh}
              />
              <FormInput
                label="Preferred Max Price / kWh"
                name="pricePerKwh"
                type="number"
                min="0.01"
                step="0.01"
                value={reqForm.pricePerKwh}
                onChange={(e) => setReqForm((p) => ({ ...p, pricePerKwh: e.target.value }))}
                hint="Leave blank for any price, or set >= offer price"
                error={reqErrors.pricePerKwh}
              />
              <FormInput
                label="Request Date"
                name="requestDate"
                type="date"
                value={reqForm.requestDate}
                onChange={(e) => setReqForm((p) => ({ ...p, requestDate: e.target.value }))}
                required
                error={reqErrors.requestDate}
              />
              <FormInput
                label="Required Until (Optional)"
                name="requiredUntil"
                type="date"
                value={reqForm.requiredUntil}
                onChange={(e) => setReqForm((p) => ({ ...p, requiredUntil: e.target.value }))}
                error={reqErrors.requiredUntil}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" onClick={() => setRequestOffer(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <HandCoins size={16} /> {submitting ? 'Submitting...' : 'Submit Energy Request'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
