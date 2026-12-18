import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileCheck2, CheckCircle2 } from 'lucide-react';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { validateReadingDates } from '../../utils/validators';

export default function SubmitConsumption() {
  const { user } = useAuth();
  const { communities, getUserCommunityId, submitReading } = useAppData();
  const navigate = useNavigate();

  const [values, setValues] = useState(() => ({
    communityId: getUserCommunityId(user?.userId) ? String(getUserCommunityId(user?.userId)) : '',
    periodStart: '2026-12-01',
    periodEnd: '2026-12-31',
    consumptionKwh: '',
    gridImportKwh: '',
  }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);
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
    const errs = { ...validateReadingDates(values.periodStart, values.periodEnd) };
    if (!effectiveCommunityId) errs.communityId = 'Select a community.';
    if (values.consumptionKwh === '' || Number(values.consumptionKwh) <= 0) {
      errs.consumptionKwh = 'Enter electricity consumption > 0 kWh.';
    }
    if (values.gridImportKwh !== '' && Number(values.gridImportKwh) < 0) {
      errs.gridImportKwh = 'Grid import cannot be negative.';
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        readingSource: 'MEMBER_METER',
        installationId: null,
        communityId: Number(effectiveCommunityId),
        periodStart: values.periodStart,
        periodEnd: values.periodEnd,
        generationKwh: 0,
        consumptionKwh: values.consumptionKwh,
        gridImportKwh: values.gridImportKwh === '' ? values.consumptionKwh : values.gridImportKwh,
        gridExportKwh: null,
        selfConsumptionKwh: null,
      };
      await submitReading(payload, user);
      setSubmittedRecord({ ...payload, status: 'PENDING' });
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit reading.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section-stack" style={{ maxWidth: 820 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Submit Consumption Reading</h1>
          <p className="page-subtitle">
            Log a `MEMBER_METER` reading (`installation_id = NULL`, `generation_kwh = 0`) for coordinator review.
          </p>
        </div>
      </div>

      {submitError && (
        <div className="alert-banner alert-danger">
          <span>{submitError}</span>
        </div>
      )}

      {submittedRecord && (
        <div className="alert-banner alert-info">
          <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <div className="font-semibold">
              Consumption reading submitted!
            </div>
            <div style={{ marginTop: 4 }}>
              Reported {submittedRecord.consumptionKwh} kWh ({submittedRecord.periodStart} to {submittedRecord.periodEnd}). Status: <strong>{submittedRecord.status}</strong>.
            </div>
            <div style={{ marginTop: 10, display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate('/member/readings')}
              >
                View My Readings
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setSubmittedRecord(null);
                  setValues((p) => ({ ...p, consumptionKwh: '', gridImportKwh: '' }));
                }}
              >
                Log Another
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput
              label="Community"
              name="communityId"
              type="select"
              value={effectiveCommunityId}
              onChange={handleChange}
              options={communities.map((c) => ({
                value: String(c.communityId),
                label: c.communityName,
              }))}
              required
              error={errors.communityId}
            />
            <FormInput
              label="Reading Source"
              name="readingSource"
              value="MEMBER_METER"
              disabled
              hint="Enforced by `energy_readings` CHECK constraint"
            />
            <FormInput
              label="Period Start Date"
              name="periodStart"
              type="date"
              value={values.periodStart}
              onChange={handleChange}
              required
              error={errors.periodStart}
            />
            <FormInput
              label="Period End Date"
              name="periodEnd"
              type="date"
              value={values.periodEnd}
              onChange={handleChange}
              required
              error={errors.periodEnd}
            />
            <FormInput
              label="Electricity Consumption (kWh)"
              name="consumptionKwh"
              type="number"
              min="0.01"
              step="0.01"
              value={values.consumptionKwh}
              onChange={handleChange}
              placeholder="e.g., 335.00"
              required
              error={errors.consumptionKwh}
            />
            <FormInput
              label="Grid Import (kWh) (Optional)"
              name="gridImportKwh"
              type="number"
              min="0"
              step="0.01"
              value={values.gridImportKwh}
              onChange={handleChange}
              placeholder="Defaults to consumption kWh"
              error={errors.gridImportKwh}
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/member/dashboard')}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <FileCheck2 size={16} />
              {submitting ? 'Submitting...' : 'Submit Consumption'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
