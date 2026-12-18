import { useState, useMemo, useCallback } from 'react';
import { Check, X } from 'lucide-react';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import {
  REQUEST_STATUSES,
  formatKwh,
  formatCurrency,
  formatDate,
} from '../../utils/formatters';

export default function CoordinatorRequests() {
  const { usersList } = useAuth();
  const { requests, communities, updateRequestStatus, showToast } = useAppData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const getUserName = useCallback(
    (id) => usersList.find((u) => u.userId === id)?.fullName || `User #${id}`,
    [usersList]
  );
  const getCommunityName = (id) =>
    communities.find((c) => c.communityId === id)?.communityName || `Community #${id}`;

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        String(r.requestId).includes(q) ||
        getUserName(r.userId).toLowerCase().includes(q);
      const matchesStatus = !statusFilter || r.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [requests, getUserName, search, statusFilter]);

  const handleStatusChange = async (requestId, status) => {
    try {
      await updateRequestStatus(requestId, status);
    } catch (err) {
      showToast(err.message || 'Unable to update request status.', 'error');
    }
  };

  const columns = [
    { key: 'requestId', header: 'Request ID', render: (r) => <span className="font-semibold">#{r.requestId}</span> },
    { key: 'user', header: 'Member', render: (r) => getUserName(r.userId) },
    { key: 'community', header: 'Community', render: (r) => getCommunityName(r.communityId) },
    { key: 'requestedKwh', header: 'Requested', render: (r) => formatKwh(r.requestedKwh) },
    { key: 'pricePerKwh', header: 'Max Price', render: (r) => formatCurrency(r.pricePerKwh) },
    { key: 'requestDate', header: 'Request Date', render: (r) => formatDate(r.requestDate) },
    { key: 'requiredUntil', header: 'Required Until', render: (r) => formatDate(r.requiredUntil) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.status === 'PENDING' ? (
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleStatusChange(r.requestId, 'APPROVED')}
            >
              <Check size={14} /> Approve
            </button>
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={() => handleStatusChange(r.requestId, 'REJECTED')}
            >
              <X size={14} /> Reject
            </button>
          </div>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
  ];

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Energy Requests Management</h1>
          <p className="page-subtitle">
            Review `PENDING` member demand and approve eligible requests (`APPROVED`) for allocation.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <SearchBar value={search} onChange={setSearch} placeholder="Search Request ID or member..." />
            <FilterDropdown value={statusFilter} onChange={setStatusFilter} options={REQUEST_STATUSES} allLabel="All Statuses" />
          </div>
        </div>

        <DataTable columns={columns} data={filtered} rowKey="requestId" />
      </div>
    </div>
  );
}
