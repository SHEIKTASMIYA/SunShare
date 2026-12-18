import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sun, ArrowLeft } from 'lucide-react';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { validateInstallationForm } from '../../utils/validators';

const INSTALLATION_TYPES = [
  'Residential Rooftop',
  'Solar Carport',
  'Commercial Rooftop',
  'Agricultural Solar',
  'Community Microgrid',
];

export default function AddInstallation() {
  const { user } = useAuth();
  const { communities, getUserCommunityId, addInstallation } = useAppData();
  const navigate = useNavigate();

  const [values, setValues] = useState(() => ({
    installationName: '',
    installationType: 'Residential Rooftop',
    capacityKw: '',
    communityId: getUserCommunityId(user?.userId) ? String(getUserCommunityId(user?.userId)) : '',
    location: '',
    commissioningDate: new Date().toISOString().slice(0, 10),
  }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const defaultComm = getUserCommunityId(user?.userId);
  const effectiveCommunityId = values.communityId || (defaultComm ? String(defaultComm) : '');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const payload = { ...values, communityId: effectiveCommunityId };
    const nextErrors = validateInstallationForm(payload);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await addInstallation(payload, user);
      navigate('/prosumer/installations');
    } catch (err) {
      setSubmitError(err.message || 'Unable to save installation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section-stack" style={{ maxWidth: 860 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Register Solar Installation</h1>
          <p className="page-subtitle">
            Create an `installations` record tied to your account and community.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => navigate('/prosumer/installations')}
        >
          <ArrowLeft size={16} />
          Back to Installations
        </button>
      </div>

      {submitError && (
        <div className="alert-banner alert-danger">
          <span>{submitError}</span>
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput
              label="Installation Name"
              name="installationName"
              value={values.installationName}
              onChange={handleChange}
              placeholder="e.g., Baner Rooftop Array Beta"
              required
              error={errors.installationName}
            />
            <FormInput
              label="Installation Type"
              name="installationType"
              type="select"
              value={values.installationType}
              onChange={handleChange}
              options={INSTALLATION_TYPES}
              required
              error={errors.installationType}
            />
            <FormInput
              label="Solar Capacity (kW)"
              name="capacityKw"
              type="number"
              min="0.01"
              step="0.01"
              value={values.capacityKw}
              onChange={handleChange}
              placeholder="e.g., 6.50"
              required
              error={errors.capacityKw}
            />
            <FormInput
              label="Commissioning Date"
              name="commissioningDate"
              type="date"
              value={values.commissioningDate}
              onChange={handleChange}
              required
              error={errors.commissioningDate}
            />
            <FormInput
              label="Community"
              name="communityId"
              type="select"
              value={effectiveCommunityId}
              onChange={handleChange}
              options={communities.map((c) => ({
                value: String(c.communityId),
                label: `${c.communityName} (${c.city})`,
              }))}
              required
              fullWidth
              error={errors.communityId}
            />
            <FormInput
              label="Location"
              name="location"
              value={values.location}
              onChange={handleChange}
              placeholder="Full address, city, state, postal code (max 255 chars)"
              fullWidth
              error={errors.location}
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/prosumer/installations')}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Sun size={16} />
              {submitting ? 'Saving...' : 'Save Installation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
