import { useState, useMemo, useCallback } from 'react';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import {
  OFFER_STATUSES,
  formatKwh,
  formatCurrency,
  formatDateRange,
} from '../../utils/formatters';

export default function CoordinatorOffers() {
  const { usersList } = useAuth();
  const { offers, installations, communities, updateOfferStatus, showToast } = useAppData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const getUserName = useCallback(
    (id) => usersList.find((u) => u.userId === id)?.fullName || `User #${id}`,
    [usersList]
  );
  const getInstallationName = useCallback(
    (id) => installations.find((i) => i.installationId === id)?.installationName || `Installation #${id}`,
    [installations]
  );
  const getCommunityName = (id) =>
    communities.find((c) => c.communityId === id)?.communityName || `Community #${id}`;

  const filtered = useMemo(() => {
    return offers.filter((o) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        String(o.offerId).includes(q) ||
        getUserName(o.userId).toLowerCase().includes(q) ||
        getInstallationName(o.installationId).toLowerCase().includes(q);
      const matchesStatus = !statusFilter || o.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [offers, getUserName, getInstallationName, search, statusFilter]);

  const columns = [
    { key: 'offerId', header: 'Offer ID', render: (o) => <span className="font-semibold">#{o.offerId}</span> },
    {
      key: 'user',
      header: 'Prosumer & Installation',
      render: (o) => (
        <div>
          <div className="font-semibold">{getUserName(o.userId)}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            {getInstallationName(o.installationId)} • Reading #{o.readingId}
          </div>
        </div>
      ),
    },
    { key: 'community', header: 'Community', render: (o) => getCommunityName(o.communityId) },
    { key: 'offeredKwh', header: 'Offered', render: (o) => formatKwh(o.offeredKwh) },
    { key: 'pricePerKwh', header: 'Price', render: (o) => formatCurrency(o.pricePerKwh) },
    { key: 'window', header: 'Available Window', render: (o) => formatDateRange(o.availableFrom, o.availableUntil) },
    { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    {
      key: 'actions',
      header: 'Update Status',
      render: (o) => (
        <select
          className="filter-select"
          value={o.status}
          onChange={async (e) => {
            try {
              await updateOfferStatus(o.offerId, e.target.value);
            } catch (err) {
              showToast(err.message || 'Unable to update offer status.', 'error');
            }
          }}
          aria-label={`Update status for offer ${o.offerId}`}
          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
        >
          {OFFER_STATUSES.map((st) => (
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
          <h1 className="page-title">Energy Offers Management</h1>
          <p className="page-subtitle">
            Oversee all `energy_offers` (`AVAILABLE`, `RESERVED`, `COMPLETED`, `CANCELLED`).
          </p>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <SearchBar value={search} onChange={setSearch} placeholder="Search Offer ID, prosumer, or installation..." />
            <FilterDropdown value={statusFilter} onChange={setStatusFilter} options={OFFER_STATUSES} allLabel="All Statuses" />
          </div>
        </div>

        <DataTable columns={columns} data={filtered} rowKey="offerId" />
      </div>
    </div>
  );
}
