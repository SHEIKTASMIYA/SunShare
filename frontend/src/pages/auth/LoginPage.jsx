import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Eye, EyeOff } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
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

  return (
    <main className="login-viewport">
      <div className="login-card">
        <div className="auth-card-header">
          <BrandLogo />
          <h2 className="auth-card-title">Welcome Back</h2>
          <p className="auth-card-subtitle">Sign in to your account.</p>
        </div>

        {authError && (
          <div className="alert-banner alert-danger mb-3">
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="section-stack" style={{ gap: 16 }}>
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
                className="auth-password-toggle"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          <label className="auth-remember-label">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ accentColor: 'var(--color-primary)' }}
            />
            Remember me
          </label>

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

        <p className="auth-register-prompt">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="auth-register-link">
            Register here
          </Link>
        </p>
      </div>
    </main>
  );
}
