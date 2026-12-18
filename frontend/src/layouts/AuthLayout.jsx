import { Sun, Zap, ShieldCheck } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';

export default function AuthLayout({ children, wide = false }) {
  return (
    <div className="auth-page">
      <div className="auth-showcase">
        <div>
          <BrandLogo dark />
        </div>

        <div className="auth-showcase-content">
          <div className="auth-showcase-pill">
            <Sun size={15} />
            <span>Community Renewable Energy Exchange</span>
          </div>
          <h1 className="auth-showcase-title">
            Powering neighborhoods through shared solar intelligence.
          </h1>
          <p className="auth-showcase-desc">
            Track rooftop solar generation, verify monthly energy readings, and discover
            local surplus-to-demand opportunities across your cooperative microgrid.
          </p>

          <div className="auth-metrics-row">
            <div className="auth-metric-card">
              <div className="auth-metric-val">60.3 MWh</div>
              <div className="auth-metric-label">Community Solar Logged</div>
            </div>
            <div className="auth-metric-card">
              <div className="auth-metric-val">42.8 t</div>
              <div className="auth-metric-label">Est. CO₂ Avoided</div>
            </div>
            <div className="auth-metric-card">
              <div className="auth-metric-val">83+</div>
              <div className="auth-metric-label">Active Members</div>
            </div>
          </div>
        </div>

        <div className="auth-illustration-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'rgba(250, 204, 21, 0.16)',
                color: '#facc15',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Zap size={22} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#ffffff' }}>
                Verified Opportunity Matching
              </div>
              <div style={{ fontSize: '0.82rem', color: '#bbf7d0', marginTop: 2 }}>
                Connect estimated prosumer surplus with nearby farms, clinics, and residences.
              </div>
            </div>
            <ShieldCheck size={20} style={{ color: '#10b981', marginLeft: 'auto', flexShrink: 0 }} />
          </div>
        </div>
      </div>

      <main className="auth-form-panel">
        <div className={`auth-card ${wide ? 'auth-card-wide' : ''}`}>{children}</div>
      </main>
    </div>
  );
}
