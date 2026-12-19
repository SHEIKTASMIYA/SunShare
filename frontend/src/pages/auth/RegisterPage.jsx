import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { validateRegistrationForm } from '../../utils/validators';
import { ROLE_HOME_ROUTES, ROLES } from '../../utils/formatters';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { communities, assignCommunityMember, showToast } = useAppData();

  const [values, setValues] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    role: ROLES.PROSUMER,
    communityId: communities[0]?.communityId ? String(communities[0].communityId) : '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveCommunityId =
    values.communityId || (communities[0]?.communityId ? String(communities[0].communityId) : '');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const payload = { ...values, communityId: effectiveCommunityId };
    const nextErrors = validateRegistrationForm(payload, communities.length > 0);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await register(payload);
      if (effectiveCommunityId) {
        await assignCommunityMember(effectiveCommunityId, res.user.userId, 'ACTIVE');
      }
      showToast(`Account created! Welcome to SunShare, ${res.user.fullName}.`);
      navigate(ROLE_HOME_ROUTES[res.user.role] || '/', { replace: true });
    } catch (err) {
      setSubmitError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-viewport">
      <div className="login-card login-card-wide">
        <div className="mb-4">
        <BrandLogo />
        <h2 style={{ fontSize: '1.45rem', marginTop: 16 }}>Join SunShare Cooperative</h2>
        <p className="text-muted mt-1">
          Register your account and enroll in a local renewable energy community.
        </p>
      </div>

      {submitError && (
        <div className="alert-banner alert-danger mb-3">
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <FormInput
            label="Full Name"
            name="fullName"
            value={values.fullName}
            onChange={handleChange}
            placeholder="e.g., Aarav Kulkarni"
            required
            error={errors.fullName}
          />
          <FormInput
            label="Email Address"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            placeholder="name@example.com"
            required
            error={errors.email}
          />
          <FormInput
            label="Phone Number"
            name="phoneNumber"
            value={values.phoneNumber}
            onChange={handleChange}
            placeholder="+91 9820144210"
            hint="Max 15 characters"
            error={errors.phoneNumber}
          />
          <FormInput
            label="Role Selection"
            name="role"
            type="select"
            value={values.role}
            onChange={handleChange}
            required
            error={errors.role}
            options={[
              { value: ROLES.PROSUMER, label: 'Prosumer (Solar Panel Owner)' },
              { value: ROLES.MEMBER, label: 'Community Member (Electricity Consumer)' },
              { value: ROLES.COORDINATOR, label: 'Cooperative Coordinator (Platform Manager)' },
            ]}
          />
          <FormInput
            label="Community"
            name="communityId"
            type="select"
            value={effectiveCommunityId}
            onChange={handleChange}
            placeholder={communities.length > 0 ? 'Select a community...' : 'No communities registered yet'}
            required={communities.length > 0}
            fullWidth
            hint={communities.length === 0 ? 'Optional for initial Coordinator setup before creating communities.' : undefined}
            error={errors.communityId}
            options={communities.map((c) => ({
              value: String(c.communityId),
              label: `${c.communityName} (${c.city}, ${c.state})`,
            }))}
          />
          <FormInput
            label="Password"
            name="password"
            type="password"
            value={values.password}
            onChange={handleChange}
            placeholder="Minimum 6 characters"
            required
            error={errors.password}
          />
          <FormInput
            label="Confirm Password"
            name="confirmPassword"
            type="password"
            value={values.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter password"
            required
            error={errors.confirmPassword}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={submitting}
          style={{ width: '100%', marginTop: 20 }}
        >
          <UserPlus size={18} />
          {submitting ? 'Creating Account...' : 'Create SunShare Account'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 18, fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--color-primary)', fontWeight: 700 }}>
          Sign in
        </Link>
      </p>
      </div>
    </main>
  );
}
