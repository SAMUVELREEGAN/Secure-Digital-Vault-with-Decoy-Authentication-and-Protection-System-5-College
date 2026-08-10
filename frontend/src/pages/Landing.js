import React from 'react';
import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="landing">
      <div className="landing-bg" aria-hidden="true">
        <div className="landing-orb landing-orb-a" />
        <div className="landing-orb landing-orb-b" />
        <div className="landing-grid" />
      </div>

      <header className="landing-nav">
        <div className="landing-logo">
          <span className="brand-mark pulse-mark">SDV</span>
        </div>
        <div className="landing-actions">
          <Link to="/login" className="btn btn-ghost">Sign In</Link>
          <Link to="/admin/login" className="btn btn-outline">Admin</Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="hero-stage" aria-hidden="true">
          <div className="vault-illustration">
            <div className="vault-ring vault-ring-outer" />
            <div className="vault-ring vault-ring-mid" />
            <div className="vault-door">
              <div className="vault-lock">
                <span className="vault-keyhole" />
              </div>
              <div className="vault-bolts">
                <i /><i /><i /><i />
              </div>
            </div>
            <div className="vault-glow" />
          </div>
        </div>

        <div className="hero-copy">
          <p className="brand-hero">Secure Digital Vault</p>
          <h1>Keep secrets invisible under pressure</h1>
          <p className="lede">
            One password opens your real files. Any other password shows only harmless dummy data.
          </p>
          <div className="hero-cta">
            <Link to="/register" className="btn btn-primary btn-lg">Create Vault Account</Link>
            <Link to="/login" className="btn btn-outline btn-lg">Unlock Vault</Link>
          </div>
        </div>
      </section>

      <section className="landing-features">
        <article className="feature-block stagger-1">
          <h3>Invisible decoy access</h3>
          <p>Wrong credentials still open a vault — but never your real documents.</p>
        </article>
        <article className="feature-block stagger-2">
          <h3>Encrypted at rest</h3>
          <p>Notes and files stay encrypted and isolated per session.</p>
        </article>
        <article className="feature-block stagger-3">
          <h3>Live monitoring</h3>
          <p>Admins track logins and vault activity across the system.</p>
        </article>
      </section>
    </div>
  );
}
