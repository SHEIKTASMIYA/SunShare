import { useState } from 'react';
import { Building2, Plus, MapPin, Users, Edit3 } from 'lucide-react';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/forms/FormInput';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { formatDate } from '../../utils/formatters';

export default function CommunityManagement() {
  const { user, usersList } = useAuth();
  const {
    communities,
    communityMembers,
    addCommunity,
    updateCommunity,
    assignCommunityMember,
    showToast,
  } = useAppData();

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [membersModalCommunity, setMembersModalCommunity] = useState(null);
  const [assignUserId, setAssignUserId] = useState('');

  const [form, setForm] = useState({
    communityName: '',
    description: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const getMemberCount = (communityId) =>
    communityMembers.filter(
      (m) => m.communityId === communityId && m.membershipStatus === 'ACTIVE'
    ).length;

  const handleCreate = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.communityName.trim()) errs.communityName = 'Community name is required.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await addCommunity(form, user);
      setCreateOpen(false);
      setForm({ communityName: '', description: '', address: '', city: '', state: '', postalCode: '' });
    } catch (err) {
      showToast(err.message || 'Unable to create community.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing.communityName.trim()) return;
    setSubmitting(true);
    try {
      await updateCommunity(editing.communityId, editing);
      setEditing(null);
    } catch (err) {
      showToast(err.message || 'Unable to update community.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignMember = async (communityId, targetUserId, status) => {
    try {
      await assignCommunityMember(communityId, targetUserId, status);
      showToast(`Membership updated to ${status}.`);
    } catch (err) {
      showToast(err.message || 'Unable to update membership.', 'error');
    }
  };

  const membersForModal = membersModalCommunity
    ? communityMembers.filter((m) => m.communityId === membersModalCommunity.communityId)
    : [];

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Community Management</h1>
          <p className="page-subtitle">
            Manage `communities` and `community_members` enrollments across the cooperative.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} /> Create Community
        </button>
      </div>

      {communities.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No communities created yet"
          description="Create your first renewable energy community so prosumers and members can join."
        />
      ) : (
        <div className="grid-cards">
          {communities.map((c) => (
          <div key={c.communityId} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                  Community #{c.communityId}
                </span>
                <h3 style={{ fontSize: '1.08rem', marginTop: 2 }}>{c.communityName}</h3>
              </div>
              <span className="status-badge badge-success">
                <Users size={12} /> {getMemberCount(c.communityId)} Active
              </span>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              {c.description || 'No description provided.'}
            </p>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              <MapPin size={14} style={{ marginTop: 2, flexShrink: 0 }} />
              <span>
                {c.address}, {c.city}, {c.state} – {c.postalCode}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setMembersModalCommunity(c);
                  setAssignUserId(usersList[0]?.userId ? String(usersList[0].userId) : '');
                }}
              >
                <Users size={14} /> Members
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setEditing({ ...c })}
              >
                <Edit3 size={14} /> Edit
              </button>
            </div>
          </div>
        ))}
        </div>
      )}

      {/* Create Community Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Community (`communities`)"
      >
        <form onSubmit={handleCreate}>
          <div className="form-grid">
            <FormInput
              label="Community Name"
              name="communityName"
              value={form.communityName}
              onChange={(e) => setForm((p) => ({ ...p, communityName: e.target.value }))}
              required
              fullWidth
              error={errors.communityName}
            />
            <FormInput
              label="Address"
              name="address"
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              fullWidth
            />
            <FormInput
              label="City"
              name="city"
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
            />
            <FormInput
              label="State"
              name="state"
              value={form.state}
              onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
            />
            <FormInput
              label="Postal Code"
              name="postalCode"
              value={form.postalCode}
              onChange={(e) => setForm((p) => ({ ...p, postalCode: e.target.value }))}
            />
            <FormInput
              label="Description"
              name="description"
              type="textarea"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              fullWidth
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Building2 size={16} /> {submitting ? 'Saving...' : 'Save Community'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Community Modal */}
      <Modal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Community"
      >
        {editing && (
          <form onSubmit={handleUpdate}>
            <div className="form-grid">
              <FormInput
                label="Community Name"
                name="communityName"
                value={editing.communityName}
                onChange={(e) => setEditing((p) => ({ ...p, communityName: e.target.value }))}
                required
                fullWidth
              />
              <FormInput
                label="Address"
                name="address"
                value={editing.address || ''}
                onChange={(e) => setEditing((p) => ({ ...p, address: e.target.value }))}
                fullWidth
              />
              <FormInput
                label="City"
                name="city"
                value={editing.city || ''}
                onChange={(e) => setEditing((p) => ({ ...p, city: e.target.value }))}
              />
              <FormInput
                label="State"
                name="state"
                value={editing.state || ''}
                onChange={(e) => setEditing((p) => ({ ...p, state: e.target.value }))}
              />
              <FormInput
                label="Postal Code"
                name="postalCode"
                value={editing.postalCode || ''}
                onChange={(e) => setEditing((p) => ({ ...p, postalCode: e.target.value }))}
              />
              <FormInput
                label="Description"
                name="description"
                type="textarea"
                value={editing.description || ''}
                onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
                fullWidth
              />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Community Members Modal */}
      <Modal
        isOpen={Boolean(membersModalCommunity)}
        onClose={() => setMembersModalCommunity(null)}
        title={membersModalCommunity ? `Members — ${membersModalCommunity.communityName}` : ''}
        size="lg"
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setMembersModalCommunity(null)}>
            Close
          </button>
        }
      >
        {membersModalCommunity && (
          <div className="section-stack" style={{ gap: 16 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <FormInput
                  label="Enroll / Reactivate User"
                  name="assignUser"
                  type="select"
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value)}
                  options={usersList.map((u) => ({
                    value: String(u.userId),
                    label: `${u.fullName} (${u.role})`,
                  }))}
                />
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (assignUserId) {
                    handleAssignMember(membersModalCommunity.communityId, assignUserId, 'ACTIVE');
                  }
                }}
              >
                Assign Active
              </button>
            </div>

            <div className="section-stack" style={{ gap: 8 }}>
              {membersForModal.map((m) => {
                const usr = usersList.find((u) => u.userId === m.userId);
                return (
                  <div
                    key={m.membershipId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: 'var(--color-bg)',
                      border: '1px solid var(--color-border)',
                    }}
                  >
                    <div>
                      <div className="font-semibold">
                        {usr?.fullName || `User #${m.userId}`} ({usr?.role})
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                        Membership #{m.membershipId} • Joined {formatDate(m.joinedAt)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <StatusBadge status={m.membershipStatus} />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() =>
                          handleAssignMember(
                            m.communityId,
                            m.userId,
                            m.membershipStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
                          )
                        }
                      >
                        {m.membershipStatus === 'ACTIVE' ? 'Set INACTIVE' : 'Set ACTIVE'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
