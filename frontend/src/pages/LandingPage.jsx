import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ClipboardList,
  Info,
  Menu,
  Share2,
  ShieldCheck,
  Sun,
  Users,
  X,
  Zap,
} from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import solarHeroImg from '../assets/solar-hero.jpg';
import './LandingPage.css';

const ABOUT_POINTS = [
  {
    icon: Activity,
    title: 'Monitor Generation & Consumption',
    description:
      'Track renewable electricity produced by solar installations alongside household and member consumption readings.',
  },
  {
    icon: Zap,
    title: 'Identify & Manage Surplus',
    description:
      'Calculate potential surplus energy from approved readings so prosumers can list available clean energy.',
  },
  {
    icon: Users,
    title: 'Coordinate Community Exchange',
    description:
      'Connect prosumer energy offers with community member requests through coordinator-managed workflows.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: 'Step 1',
    icon: Sun,
    title: 'Generate Energy',
    description:
      'Prosumer generates electricity using a solar installation and records energy readings.',
  },
  {
    step: 'Step 2',
    icon: Share2,
    title: 'Share Surplus',
    description:
      'The platform identifies available surplus energy and allows prosumers to create energy offers.',
  },
  {
    step: 'Step 3',
    icon: ClipboardList,
    title: 'Coordinate Energy Needs',
    description:
      'Community members submit energy requests, and coordinators review and manage the available offers and requests.',
  },
];

const KEY_FEATURES = [
  {
    icon: Activity,
    title: 'Energy Monitoring',
    description: 'Record and monitor generation, consumption and grid export.',
  },
  {
    icon: Zap,
    title: 'Energy Offers',
    description: 'Allow prosumers to list their available surplus energy.',
  },
  {
    icon: ClipboardList,
    title: 'Energy Requests',
    description: 'Allow community members to request additional energy.',
  },
  {
    icon: ShieldCheck,
    title: 'Community Management',
    description: 'Help coordinators review readings and manage community activities.',
  },
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div className="landing-page" id="home">
      {/* Navigation Bar */}
      <header className="landing-nav">
        <div className="landing-container landing-nav-inner">
          <a href="#home" className="landing-nav-brand" aria-label="SunShare Home">
            <BrandLogo size="md" />
          </a>

          <nav className="landing-nav-links" aria-label="Primary Navigation">
            <a href="#home" className="landing-nav-link">
              Home
            </a>
            <a href="#about" className="landing-nav-link">
              About
            </a>
            <a href="#how-it-works" className="landing-nav-link">
              How It Works
            </a>
            <a href="#features" className="landing-nav-link">
              Features
            </a>
          </nav>

          <div className="landing-nav-actions">
            <Link to="/login" className="landing-btn landing-btn-outline">
              Login
            </Link>
            <Link to="/register" className="landing-btn landing-btn-primary">
              Register
            </Link>
          </div>

          <button
            type="button"
            className="landing-mobile-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        <div className={`landing-mobile-menu ${mobileMenuOpen ? 'open' : ''}`}>
          <a href="#home" className="landing-nav-link" onClick={closeMobileMenu}>
            Home
          </a>
          <a href="#about" className="landing-nav-link" onClick={closeMobileMenu}>
            About
          </a>
          <a href="#how-it-works" className="landing-nav-link" onClick={closeMobileMenu}>
            How It Works
          </a>
          <a href="#features" className="landing-nav-link" onClick={closeMobileMenu}>
            Features
          </a>
          <div className="landing-mobile-actions">
            <Link to="/login" className="landing-btn landing-btn-outline" onClick={closeMobileMenu}>
              Login
            </Link>
            <Link to="/register" className="landing-btn landing-btn-primary" onClick={closeMobileMenu}>
              Register
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="landing-hero">
          <div className="landing-container landing-hero-grid">
            <div>
              <h1 className="landing-hero-title">
                Share Clean Energy. Build Greener Communities.
              </h1>
              <p className="landing-hero-desc">
                SunShare helps communities monitor renewable energy generation, manage surplus
                energy offers, and coordinate energy requests through a community-based energy
                sharing platform.
              </p>
              <div className="landing-hero-actions">
                <Link to="/register" className="landing-btn landing-btn-primary landing-btn-lg">
                  Get Started
                  <ArrowRight size={18} />
                </Link>
                <Link to="/login" className="landing-btn landing-btn-outline landing-btn-lg">
                  Login
                </Link>
              </div>
            </div>

            <div className="landing-hero-media">
              <img
                src={solarHeroImg}
                alt="Solar panels installed in a green community environment under natural sunlight"
                className="landing-hero-img"
              />
            </div>
          </div>
        </section>

        {/* About SunShare Section */}
        <section id="about" className="landing-section">
          <div className="landing-container">
            <div className="landing-section-header">
              <h2 className="landing-section-title">About SunShare</h2>
              <p className="landing-section-subtitle">
                SunShare is a community renewable energy platform designed to help prosumers and
                energy consumers coordinate surplus renewable energy within their communities.
              </p>
            </div>

            <div className="landing-about-grid">
              {ABOUT_POINTS.map((point) => {
                const Icon = point.icon;
                return (
                  <div key={point.title} className="landing-about-item">
                    <div className="landing-about-icon">
                      <Icon size={20} />
                    </div>
                    <h3>{point.title}</h3>
                    <p>{point.description}</p>
                  </div>
                );
              })}
            </div>

            <div className="landing-scope-note">
              <Info size={18} />
              <span>
                <strong>Platform Scope:</strong> SunShare provides energy monitoring, analysis, and
                community coordination tools. It does not perform direct physical electricity
                transmission or replace utility grid infrastructure.
              </span>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="landing-section landing-section-tinted">
          <div className="landing-container">
            <div className="landing-section-header">
              <h2 className="landing-section-title">How It Works</h2>
              <p className="landing-section-subtitle">
                A straightforward three-step workflow connecting solar prosumers, community members,
                and cooperative coordinators.
              </p>
            </div>

            <div className="landing-steps-grid">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="landing-step-card">
                    <div className="landing-step-top">
                      <span className="landing-step-badge">{item.step}</span>
                      <Icon size={22} className="landing-step-icon" />
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Key Features Section */}
        <section id="features" className="landing-section">
          <div className="landing-container">
            <div className="landing-section-header">
              <h2 className="landing-section-title">Key Features</h2>
              <p className="landing-section-subtitle">
                Essential tools to track renewable energy data and coordinate community participation.
              </p>
            </div>

            <div className="landing-features-grid">
              {KEY_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="landing-feature-card">
                    <div className="landing-feature-icon">
                      <Icon size={22} />
                    </div>
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final Call-to-Action Section */}
        <section className="landing-cta">
          <div className="landing-container">
            <h2 className="landing-cta-title">Be Part of a Greener Community</h2>
            <p className="landing-cta-desc">
              Start monitoring and coordinating renewable energy within your community.
            </p>
            <Link to="/register" className="landing-btn landing-btn-secondary landing-btn-lg">
              Get Started
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container">
          <div className="landing-footer-top">
            <div className="landing-footer-brand">
              <BrandLogo size="sm" />
              <p className="landing-footer-desc">
                Community Renewable Energy Sharing Platform for monitoring generation, surplus
                offers, and energy requests.
              </p>
            </div>

            <div className="landing-footer-links">
              <a href="#home">Home</a>
              <a href="#about">About</a>
              <a href="#features">Features</a>
              <Link to="/login">Login</Link>
            </div>
          </div>

          <div className="landing-footer-bottom">
            <span>SunShare – Community Renewable Energy Exchange</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
