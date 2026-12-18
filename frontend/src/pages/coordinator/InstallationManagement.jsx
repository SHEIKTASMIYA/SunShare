import { useState, useMemo, useCallback } from 'react';
import { Eye, Power } from 'lucide-react';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { formatDate } from '../../utils/formatters';

export default function InstallationManagement() {
  const { usersList } = useAuth();
  const { installations, communities, updateInstallation, showToast } = useAppData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewing, setViewing] = useState(null);

  const getOwnerName = useCallback(
    (userId) => usersList.find((u) => u.userId === userId)?.fullName || `User #${userId}`,
    [usersList]
  );
  const getCommunityName = (cid) =>
    communities.find((c) => c.communityId === cid)?.communityName || `Community #${cid}`;

  const filtered = useMemo(() => {
    return installations.filter((ins) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        ins.installationName.toLowerCase().includes(q) ||
        getOwnerName(ins.userId).toLowerCase().includes(q) ||
        (ins.location || '').toLowerCase().includes(q);
      const matchesStatus = !statusFilter || ins.installationStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [installations, getOwnerName, search, statusFilter]);

  const columns = [
    {
      key: 'installationName',
      header: 'Installation',
      render: (ins) => (
        <div>
          <div className="font-semibold">{ins.installationName}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            #{ins.installationId} • {ins.installationType}
          </div>
        </div>
      ),
    },
    { key: 'owner', header: 'Prosumer', render: (ins) => getOwnerName(ins.userId) },
    { key: 'community', header: 'Community', render: (ins) => getCommunityName(ins.communityId) },
    { key: 'capacityKw', header: 'Capacity', render: (ins) => `${ins.capacityKw} kW` },
    { key: 'commissioningDate', header: 'Commissioned', render: (ins) => formatDate(ins.commissioningDate) },
    { key: 'installationStatus', header: 'Status', render: (ins) => <StatusBadge status={ins.installationStatus} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (ins) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(ins)}>
            <Eye size={14} /> View
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={async () => {
              try {
                await updateInstallation(ins.installationId, {
                  installationStatus: ins.installationStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                });
              } catch (err) {
                showToast(err.message || 'Unable to update installation status.', 'error');
              }
            }}
          >
            <Power size={14} /> {ins.installationStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Installation Management</h1>
          <p className="page-subtitle">
            Oversee all `installations` across communities and owners.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <SearchBar value={search} onChange={setSearch} placeholder="Search installation, owner, or location..." />
            <FilterDropdown
              value={statusFilter}
              onChange={setStatusFilter}
              options={['ACTIVE', 'INACTIVE']}
              allLabel="All Statuses"
            />
          </div>
        </div>

        <DataTable columns={columns} data={filtered} rowKey="installationId" />
      </div>

      <Modal
        isOpen={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? viewing.installationName : ''}
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setViewing(null)}>
            Close
          </button>
        }
      >
        {viewing && (
          <div className="detail-grid">
            <div>
              <div className="detail-item-label">Owner</div>
              <div className="detail-item-value">{getOwnerName(viewing.userId)}</div>
            </div>
            <div>
              <div className="detail-item-label">Capacity</div>
              <div className="detail-item-value">{viewing.capacityKw} kW</div>
            </div>
            <div>
              <div className="detail-item-label">Type</div>
              <div className="detail-item-value">{viewing.installationType}</div>
            </div>
            <div>
              <div className="detail-item-label">Status</div>
              <div className="mt-1"><StatusBadge status={viewing.installationStatus} /></div>
            </div>
            <div>
              <div className="detail-item-label">Community</div>
              <div className="detail-item-value">{getCommunityName(viewing.communityId)}</div>
            </div>
            <div>
              <div className="detail-item-label">Commissioning Date</div>
              <div className="detail-item-value">{formatDate(viewing.commissioningDate)}</div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <div className="detail-item-label">Location (`installations.location`)</div>
              <div className="detail-item-value">{viewing.location}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
