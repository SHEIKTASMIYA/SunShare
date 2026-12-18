import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sun,
  MapPin,
  Calendar,
  Zap,
  Plus,
  Eye,
  Edit3,
  Power,
  Trash2,
} from 'lucide-react';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { validateInstallationForm } from '../../utils/validators';
import { formatDate } from '../../utils/formatters';

const INSTALLATION_TYPES = [
  'Residential Rooftop',
  'Solar Carport',
  'Commercial Rooftop',
  'Agricultural Solar',
  'Community Microgrid',
];

export default function MyInstallations() {
  const { user } = useAuth();
  const { installations, communities, updateInstallation, deleteInstallation, showToast } = useAppData();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(null);

  const getCommunityName = (id) =>
    communities.find((c) => c.communityId === id)?.communityName || `Community #${id}`;

  const myInstallations = useMemo(() => {
    return installations
      .filter((i) => i.userId === user?.userId)
      .filter((i) => {
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          i.installationName.toLowerCase().includes(q) ||
          (i.location || '').toLowerCase().includes(q) ||
          String(i.installationId).includes(q);
        const matchesType = !typeFilter || i.installationType === typeFilter;
        const matchesStatus = !statusFilter || i.installationStatus === statusFilter;
        return matchesSearch && matchesType && matchesStatus;
      });
  }, [installations, user?.userId, search, typeFilter, statusFilter]);

  const openEditModal = (ins) => {
    setEditing(ins);
    setEditValues({ ...ins, communityId: String(ins.communityId) });
    setEditErrors({});
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const errs = validateInstallationForm(editValues);
    setEditErrors(errs);
    if (Object.keys(errs).length > 0) return;
    try {
      await updateInstallation(editing.installationId, editValues);
      setEditing(null);
    } catch (err) {
      showToast(err.message || 'Unable to update installation.', 'error');
    }
  };

  const handleToggleStatus = async (ins) => {
    const nextStatus = ins.installationStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await updateInstallation(ins.installationId, { installationStatus: nextStatus });
    } catch (err) {
      showToast(err.message || 'Unable to update installation status.', 'error');
    }
  };

  return (
    <div className="section-stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">My Solar Installations</h1>
          <p className="page-subtitle">
            Manage your `installations` records, capacity ratings, and `ACTIVE`/`INACTIVE` status.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/prosumer/installations/new')}
          >
            <Plus size={16} />
            Add Installation
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="toolbar-group" style={{ flex: 1 }}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by installation name, ID, or location..."
          />
          <FilterDropdown
            value={typeFilter}
            onChange={setTypeFilter}
            options={INSTALLATION_TYPES}
            allLabel="All Types"
          />
          <FilterDropdown
            value={statusFilter}
            onChange={setStatusFilter}
            options={['ACTIVE', 'INACTIVE']}
            allLabel="All Statuses"
          />
        </div>
      </div>

      {myInstallations.length === 0 ? (
        <EmptyState
          icon={Sun}
          title="No solar installations match your filter"
          description="Register your rooftop or agricultural solar system to start logging energy readings."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/prosumer/installations/new')}
            >
              <Plus size={16} />
              Register First Installation
            </button>
          }
        />
      ) : (
        <div className="grid-cards">
          {myInstallations.map((ins) => (
            <div key={ins.installationId} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                    #{ins.installationId} • {ins.installationType}
                  </span>
                  <h3 style={{ fontSize: '1.08rem', marginTop: 2 }}>{ins.installationName}</h3>
                </div>
                <StatusBadge status={ins.installationStatus} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Zap size={16} style={{ color: 'var(--color-primary)' }} />
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Capacity</div>
                    <div className="font-semibold">{ins.capacityKw} kW</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Calendar size={16} style={{ color: 'var(--color-secondary)' }} />
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Commissioned</div>
                    <div className="font-semibold">{formatDate(ins.commissioningDate)}</div>
                  </div>
                </div>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--color-primary)', fontWeight: 600 }}>
                {getCommunityName(ins.communityId)}
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
                <MapPin size={15} style={{ marginTop: 2, flexShrink: 0, color: 'var(--color-text-muted)' }} />
                <span>{ins.location || 'No location specified'}</span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewing(ins)}>
                  <Eye size={14} /> Details
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditModal(ins)}>
                  <Edit3 size={14} /> Edit
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleToggleStatus(ins)}>
                  <Power size={14} /> {ins.installationStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => setConfirmDelete(ins)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Installation Details — ${viewing.installationName}` : ''}
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setViewing(null)}>
            Close
          </button>
        }
      >
        {viewing && (
          <div className="section-stack" style={{ gap: 16 }}>
            <div className="detail-grid">
              <div>
                <div className="detail-item-label">Installation ID</div>
                <div className="detail-item-value">#{viewing.installationId}</div>
              </div>
              <div>
                <div className="detail-item-label">Status</div>
                <div className="mt-1"><StatusBadge status={viewing.installationStatus} /></div>
              </div>
              <div>
                <div className="detail-item-label">Installation Type</div>
                <div className="detail-item-value">{viewing.installationType}</div>
              </div>
              <div>
                <div className="detail-item-label">Solar Capacity</div>
                <div className="detail-item-value">{viewing.capacityKw} kW</div>
              </div>
              <div>
                <div className="detail-item-label">Commissioning Date</div>
                <div className="detail-item-value">{formatDate(viewing.commissioningDate)}</div>
              </div>
              <div>
                <div className="detail-item-label">Community</div>
                <div className="detail-item-value">{getCommunityName(viewing.communityId)}</div>
              </div>
            </div>
            <div>
              <div className="detail-item-label">Location (`installations.location`)</div>
              <div className="detail-item-value">{viewing.location}</div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Solar Installation"
        size="lg"
      >
        {editing && (
          <form onSubmit={handleSaveEdit}>
            <div className="form-grid">
              <FormInput
                label="Installation Name"
                name="installationName"
                value={editValues.installationName || ''}
                onChange={(e) => setEditValues((p) => ({ ...p, installationName: e.target.value }))}
                required
                error={editErrors.installationName}
              />
              <FormInput
                label="Installation Type"
                name="installationType"
                type="select"
                value={editValues.installationType || ''}
                onChange={(e) => setEditValues((p) => ({ ...p, installationType: e.target.value }))}
                options={INSTALLATION_TYPES}
                required
                error={editErrors.installationType}
              />
              <FormInput
                label="Solar Capacity (kW)"
                name="capacityKw"
                type="number"
                min="0.01"
                step="0.01"
                value={editValues.capacityKw || ''}
                onChange={(e) => setEditValues((p) => ({ ...p, capacityKw: e.target.value }))}
                required
                error={editErrors.capacityKw}
              />
              <FormInput
                label="Status"
                name="installationStatus"
                type="select"
                value={editValues.installationStatus || 'ACTIVE'}
                onChange={(e) => setEditValues((p) => ({ ...p, installationStatus: e.target.value }))}
                options={['ACTIVE', 'INACTIVE']}
              />
              <FormInput
                label="Community"
                name="communityId"
                type="select"
                value={editValues.communityId || ''}
                onChange={(e) => setEditValues((p) => ({ ...p, communityId: e.target.value }))}
                options={communities.map((c) => ({
                  value: String(c.communityId),
                  label: c.communityName,
                }))}
                required
                error={editErrors.communityId}
              />
              <FormInput
                label="Commissioning Date"
                name="commissioningDate"
                type="date"
                value={editValues.commissioningDate || ''}
                onChange={(e) => setEditValues((p) => ({ ...p, commissioningDate: e.target.value }))}
                required
                error={editErrors.commissioningDate}
              />
              <FormInput
                label="Location"
                name="location"
                value={editValues.location || ''}
                onChange={(e) => setEditValues((p) => ({ ...p, location: e.target.value }))}
                placeholder="Street, City, State, Postal Code (max 255 chars)"
                fullWidth
                error={editErrors.location}
              />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={async () => {
          try {
            await deleteInstallation(confirmDelete.installationId);
            setConfirmDelete(null);
          } catch (err) {
            showToast(err.message || 'Cannot delete installation (it may be referenced by readings or offers).', 'error');
            setConfirmDelete(null);
          }
        }}
        title="Delete Installation?"
        message={`Are you sure you want to delete "${confirmDelete?.installationName}"?`}
        confirmLabel="Delete Installation"
        confirmVariant="danger"
      />
    </div>
  );
}
