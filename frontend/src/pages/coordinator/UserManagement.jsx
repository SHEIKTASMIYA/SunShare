import { useState, useMemo } from 'react';
import { Eye, UserCheck, UserX } from 'lucide-react';
import DataTable from '../../components/tables/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { ROLE_LABELS, formatDate } from '../../utils/formatters';

export default function UserManagement() {
  const { usersList, updateManagedUser, user: currentUser } = useAuth();
  const { communities, getUserCommunityId, showToast } = useAppData();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);

  const getCommunityName = (userId) => {
    const cid = getUserCommunityId(userId);
    return communities.find((c) => c.communityId === cid)?.communityName || `Community #${cid}`;
  };

  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        String(u.userId).includes(q);
      const matchesRole = !roleFilter || u.role === roleFilter;
      const matchesStatus = !statusFilter || u.accountStatus === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [usersList, search, roleFilter, statusFilter]);

  const handleToggleStatus = async (target) => {
    if (target.userId === currentUser?.userId) {
      showToast('You cannot deactivate your own active coordinator session.', 'warning');
      return;
    }
    const nextStatus = target.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await updateManagedUser(target.userId, { accountStatus: nextStatus });
      showToast(`${target.fullName} marked as ${nextStatus}.`);
    } catch (err) {
      showToast(err.message || 'Unable to update user account status.', 'error');
    }
  };

  const columns = [
    {
      key: 'fullName',
      header: 'User',
      render: (u) => (
        <div>
          <div className="font-semibold">{u.fullName}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
            #{u.userId} • {u.email}
          </div>
        </div>
      ),
    },
    { key: 'role', header: 'Role', render: (u) => ROLE_LABELS[u.role] || u.role },
    { key: 'phoneNumber', header: 'Phone', render: (u) => u.phoneNumber || '—' },
    { key: 'community', header: 'Community', render: (u) => getCommunityName(u.userId) },
    { key: 'createdAt', header: 'Created', render: (u) => formatDate(u.createdAt) },
    { key: 'accountStatus', header: 'Status', render: (u) => <StatusBadge status={u.accountStatus} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedUser(u)}>
            <Eye size={14} /> View
          </button>
          <button
            type="button"
            className={`btn btn-sm ${u.accountStatus === 'ACTIVE' ? 'btn-danger-outline' : 'btn-primary'}`}
            onClick={() => handleToggleStatus(u)}
          >
            {u.accountStatus === 'ACTIVE' ? <><UserX size={14} /> Deactivate</> : <><UserCheck size={14} /> Activate</>}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">
            Manage `users` records, roles (`PROSUMER`, `MEMBER`, `COORDINATOR`), and `account_status`.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search name, email, or user ID..."
            />
            <FilterDropdown
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: 'PROSUMER', label: 'PROSUMER' },
                { value: 'MEMBER', label: 'MEMBER' },
                { value: 'COORDINATOR', label: 'COORDINATOR' },
              ]}
              allLabel="All Roles"
            />
            <FilterDropdown
              value={statusFilter}
              onChange={setStatusFilter}
              options={['ACTIVE', 'INACTIVE']}
              allLabel="All Statuses"
            />
          </div>
        </div>

        <DataTable columns={columns} data={filteredUsers} rowKey="userId" />
      </div>

      <Modal
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser ? `User Profile — ${selectedUser.fullName}` : ''}
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setSelectedUser(null)}>
            Close
          </button>
        }
      >
        {selectedUser && (
          <div className="detail-grid">
            <div>
              <div className="detail-item-label">User ID</div>
              <div className="detail-item-value">#{selectedUser.userId}</div>
            </div>
            <div>
              <div className="detail-item-label">Role</div>
              <div className="detail-item-value">{selectedUser.role}</div>
            </div>
            <div>
              <div className="detail-item-label">Email</div>
              <div className="detail-item-value">{selectedUser.email}</div>
            </div>
            <div>
              <div className="detail-item-label">Phone Number</div>
              <div className="detail-item-value">{selectedUser.phoneNumber || '—'}</div>
            </div>
            <div>
              <div className="detail-item-label">Account Status</div>
              <div className="mt-1"><StatusBadge status={selectedUser.accountStatus} /></div>
            </div>
            <div>
              <div className="detail-item-label">Community</div>
              <div className="detail-item-value">{getCommunityName(selectedUser.userId)}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
