import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, KeyRound, Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import BrandLogo from '../../components/common/BrandLogo';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/forms/FormInput';
import { useAuth } from '../../hooks/useAuth';
import { useAppData } from '../../hooks/useAppData';
import { isValidEmail } from '../../utils/validators';
import { ROLE_HOME_ROUTES } from '../../utils/formatters';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useAppData();

  const [email, setEmail] = useState(localStorage.getItem('sunshare_remember_email') || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(localStorage.getItem('sunshare_remember_email')));
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const nextErrors = {};
    if (!isValidEmail(email)) nextErrors.email = 'Please enter a valid email address.';
    if (!password) nextErrors.password = 'Password is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const signedInUser = await login({ email, password });
      if (rememberMe) {
        localStorage.setItem('sunshare_remember_email', email.trim());
      } else {
        localStorage.removeItem('sunshare_remember_email');
      }
      showToast(`Welcome back, ${signedInUser.fullName}!`);
      navigate(ROLE_HOME_ROUTES[signedInUser.role] || '/', { replace: true });
    } catch (err) {
      setAuthError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (!isValidEmail(resetEmail)) return;
    setResetSent(true);
    showToast(`Password reset instructions prepared for ${resetEmail}`);
  };

  return (
    <AuthLayout>
      <div className="mb-4">
        <BrandLogo />
        <h2 style={{ fontSize: '1.45rem', marginTop: 18 }}>Welcome back</h2>
        <p className="text-muted mt-1">
          Sign in to access your SunShare renewable energy dashboard.
        </p>
      </div>

      {authError && (
        <div className="alert-banner alert-danger mb-3">
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="section-stack" style={{ gap: 14 }}>
        <FormInput
          label="Email Address"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@sunshare.org"
          required
          error={errors.email}
        />

        <div className="form-field">
          <label htmlFor="password" className="form-label">
            Password <span className="form-required">*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={`form-control ${errors.password ? 'has-error' : ''}`}
              style={{ paddingRight: 40 }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'transparent',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
              }}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {errors.password && <span className="form-error">{errors.password}</span>}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem' }}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ accentColor: 'var(--color-primary)' }}
            />
            Remember me
          </label>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--color-primary)', padding: '4px 6px' }}
            onClick={() => {
              setResetEmail(email);
              setResetSent(false);
              setForgotOpen(true);
            }}
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={submitting}
          style={{ width: '100%', marginTop: 4 }}
        >
          <LogIn size={18} />
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
        New to SunShare?{' '}
        <Link to="/register" style={{ color: 'var(--color-primary)', fontWeight: 700 }}>
          Create an account
        </Link>
      </p>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
      >
        {resetSent ? (
          <div className="section-stack" style={{ gap: 14 }}>
            <div className="alert-banner alert-info">
              <span>
                Self-service email reset tokens are not yet configured in this backend build. Contact your Cooperative Coordinator to update account access for <strong>{resetEmail}</strong>.
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary" onClick={() => setForgotOpen(false)}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} className="section-stack" style={{ gap: 14 }}>
            <p className="text-muted">
              Enter your registered email address to receive password recovery instructions.
            </p>
            <FormInput
              label="Registered Email"
              name="resetEmail"
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="name@sunshare.org"
              required
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" onClick={() => setForgotOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                <KeyRound size={16} />
                Send Reset Link
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AuthLayout>
  );
}
