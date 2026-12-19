import BrandLogo from '../components/common/BrandLogo';

export default function AuthLayout({ children, wide = false }) {
  return (
    <div className="auth-page">
      <div className="auth-showcase">
        <div>
          <BrandLogo dark />
        </div>

        <div className="auth-showcase-content">
          <h1 className="auth-showcase-title">
            Community Renewable Energy Sharing Platform
          </h1>
          <p className="auth-showcase-desc">
            SunShare helps communities monitor renewable energy generation, manage surplus energy offers, and coordinate energy requests.
          </p>
        </div>
      </div>

      <main className="auth-form-panel">
        <div className={`auth-card ${wide ? 'auth-card-wide' : ''}`}>{children}</div>
      </main>
    </div>
  );
}
