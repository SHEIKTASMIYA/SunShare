import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileCheck2, CheckCircle2 } from 'lucide-react';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { validateReadingDates } from '../../utils/validators';

export default function SubmitEnergyReading() {
  const { user } = useAuth();
  const { installations, submitReading } = useAppData();
  const navigate = useNavigate();

  const myInstallations = installations.filter(
    (i) => i.userId === user?.userId && i.installationStatus === 'ACTIVE'
  );

  const [values, setValues] = useState({
    installationId: myInstallations[0]?.installationId ? String(myInstallations[0].installationId) : '',
    periodStart: '2026-12-01',
    periodEnd: '2026-12-31',
    generationKwh: '',
    consumptionKwh: '',
    gridImportKwh: '',
    gridExportKwh: '',
    selfConsumptionKwh: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const effectiveInstallationId =
    values.installationId || (myInstallations[0]?.installationId ? String(myInstallations[0].installationId) : '');

  const chosenIns = myInstallations.find(
    (i) => i.installationId === Number(effectiveInstallationId)
  );
  let suspiciousGenerationWarning = '';
  if (
    chosenIns &&
    chosenIns.capacityKw > 0 &&
    values.periodStart &&
    values.periodEnd &&
    values.periodEnd >= values.periodStart &&
    values.generationKwh !== ''
  ) {
    const days = Math.floor((new Date(values.periodEnd) - new Date(values.periodStart)) / 86400000) + 1;
    const suspiciousLimit = chosenIns.capacityKw * 10 * days;
    const physicalLimit = chosenIns.capacityKw * 24 * days;
    const genNum = Number(values.generationKwh);
    if (genNum > suspiciousLimit && genNum <= physicalLimit) {
      suspiciousGenerationWarning = `Unusually high solar generation (${genNum.toFixed(1)} kWh exceeds ${suspiciousLimit.toFixed(1)} kWh heuristic for ${chosenIns.capacityKw} kW over ${days} day(s)). You can still submit for coordinator review.`;
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const nextErrors = { ...validateReadingDates(values.periodStart, values.periodEnd) };

    if (!effectiveInstallationId) nextErrors.installationId = 'Select an active installation.';
    if (values.generationKwh === '' || Number(values.generationKwh) < 0) {
      nextErrors.generationKwh = 'Enter solar generation >= 0 kWh.';
    }
    if (values.consumptionKwh !== '' && Number(values.consumptionKwh) < 0) {
      nextErrors.consumptionKwh = 'Consumption cannot be negative.';
    }
    if (values.gridImportKwh !== '' && Number(values.gridImportKwh) < 0) {
      nextErrors.gridImportKwh = 'Grid import cannot be negative.';
    }
    if (values.gridExportKwh !== '' && Number(values.gridExportKwh) < 0) {
      nextErrors.gridExportKwh = 'Grid export cannot be negative.';
    } else if (
      values.gridExportKwh !== '' &&
      values.generationKwh !== '' &&
      Number(values.gridExportKwh) > Number(values.generationKwh)
    ) {
      nextErrors.gridExportKwh = 'Grid export cannot exceed total generation.';
    }
    if (values.selfConsumptionKwh !== '' && Number(values.selfConsumptionKwh) < 0) {
      nextErrors.selfConsumptionKwh = 'Self consumption cannot be negative.';
    } else if (
      values.selfConsumptionKwh !== '' &&
      values.generationKwh !== '' &&
      Number(values.selfConsumptionKwh) > Number(values.generationKwh)
    ) {
      nextErrors.selfConsumptionKwh = 'Self-consumption cannot exceed total generation.';
    }

    const chosenInsForCheck = myInstallations.find(
      (i) => i.installationId === Number(effectiveInstallationId)
    );
    if (
      chosenInsForCheck &&
      chosenInsForCheck.capacityKw > 0 &&
      values.periodStart &&
      values.periodEnd &&
      values.periodEnd >= values.periodStart &&
      values.generationKwh !== ''
    ) {
      const msPerDay = 86400000;
      const days = Math.floor((new Date(values.periodEnd) - new Date(values.periodStart)) / msPerDay) + 1;
      const physicalMax = chosenInsForCheck.capacityKw * 24 * days;
      if (Number(values.generationKwh) > physicalMax) {
        nextErrors.generationKwh = `Generation exceeds physical maximum (${physicalMax.toFixed(1)} kWh) for ${chosenInsForCheck.capacityKw} kW over ${days} day(s).`;
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const chosenIns = myInstallations.find(
      (i) => i.installationId === Number(effectiveInstallationId)
    );

    setSubmitting(true);
    try {
      const payload = {
        readingSource: 'INSTALLATION',
        installationId: Number(effectiveInstallationId),
        communityId: chosenIns?.communityId,
        periodStart: values.periodStart,
        periodEnd: values.periodEnd,
        generationKwh: values.generationKwh,
        consumptionKwh: values.consumptionKwh === '' ? 0 : values.consumptionKwh,
        gridImportKwh: values.gridImportKwh,
        gridExportKwh: values.gridExportKwh,
        selfConsumptionKwh: values.selfConsumptionKwh,
      };
      await submitReading(payload, user);
      setSubmittedRecord({ ...payload, status: 'PENDING' });
    } catch (err) {
      setSubmitError(err.message || 'Failed to submit reading.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section-stack" style={{ maxWidth: 860 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Submit Prosumer Energy Reading</h1>
          <p className="page-subtitle">
            Log an `INSTALLATION` reading (`reading_source = INSTALLATION`) for coordinator approval.
          </p>
        </div>
      </div>

      {submitError && (
        <div className="alert-banner alert-danger">
          <span>{submitError}</span>
        </div>
      )}

      {suspiciousGenerationWarning && (
        <div className="alert-banner alert-warning">
          <span>{suspiciousGenerationWarning}</span>
        </div>
      )}

      {submittedRecord && (
        <div className="alert-banner alert-info">
          <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ flex: 1 }}>
            <div className="font-semibold">
              Reading submitted successfully!
            </div>
            <div style={{ marginTop: 4 }}>
              Logged {submittedRecord.generationKwh} kWh ({submittedRecord.periodStart} to {submittedRecord.periodEnd}). Status: <strong>{submittedRecord.status}</strong>.
            </div>
            <div style={{ marginTop: 10, display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate('/prosumer/readings')}
              >
                View My Readings
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setSubmittedRecord(null);
                  setValues((p) => ({
                    ...p,
                    generationKwh: '',
                    consumptionKwh: '',
                    gridImportKwh: '',
                    gridExportKwh: '',
                    selfConsumptionKwh: '',
                  }));
                }}
              >
                Submit Another Reading
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <FormInput
              label="Select Installation"
              name="installationId"
              type="select"
              value={effectiveInstallationId}
              onChange={handleChange}
              placeholder="Choose an active solar installation..."
              options={myInstallations.map((ins) => ({
                value: String(ins.installationId),
                label: `${ins.installationName} (${ins.capacityKw} kW) — #${ins.installationId}`,
              }))}
              required
              fullWidth
              error={errors.installationId}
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
              label="Solar Generation (kWh)"
              name="generationKwh"
              type="number"
              min="0"
              step="0.01"
              value={values.generationKwh}
              onChange={handleChange}
              placeholder="e.g., 1140.00"
              required
              error={errors.generationKwh}
            />
            <FormInput
              label="Household Consumption (kWh) (Optional)"
              name="consumptionKwh"
              type="number"
              min="0"
              step="0.01"
              value={values.consumptionKwh}
              onChange={handleChange}
              placeholder="Defaults to 0 if left blank"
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
              placeholder="Optional"
              error={errors.gridImportKwh}
            />
            <FormInput
              label="Grid Export (kWh) (Optional)"
              name="gridExportKwh"
              type="number"
              min="0"
              step="0.01"
              value={values.gridExportKwh}
              onChange={handleChange}
              placeholder="Optional"
              hint="Must be > 0 kWh (and APPROVED) to create Energy Offers"
              error={errors.gridExportKwh}
            />
            <FormInput
              label="Self Consumption (kWh) (Optional)"
              name="selfConsumptionKwh"
              type="number"
              min="0"
              step="0.01"
              value={values.selfConsumptionKwh}
              onChange={handleChange}
              placeholder="Optional (`self_consumption_kwh`)"
              error={errors.selfConsumptionKwh}
            />
            <FormInput
              label="Reading Source"
              name="readingSource"
              value="INSTALLATION"
              disabled
              hint="Enforced by `energy_readings` CHECK constraint"
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/prosumer/dashboard')}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <FileCheck2 size={16} />
              {submitting ? 'Submitting...' : 'Submit Energy Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
