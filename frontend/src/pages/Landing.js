import React from 'react';
import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="landing">
      <div className="landing-bg" />
      <header className="landing-nav">
        <div className="landing-logo">
          <span className="brand-mark">SDV</span>
          <span>Secure Digital Vault</span>
        </div>
        <div className="landing-actions">
          <Link to="/login" className="btn btn-ghost">User Login</Link>
          <Link to="/admin/login" className="btn btn-primary">Admin</Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="hero-copy">
          <p className="eyebrow">Decoy Authentication · Encrypted Storage</p>
          <h1>Protect confidential data with dual-password vault security</h1>
          <p className="lede">
            Open your real vault with the genuine password. Under coercion, the decoy
            password reveals only harmless dummy data — keeping secrets undetectable.
          </p>
          <div className="hero-cta">
            <Link to="/register" className="btn btn-primary btn-lg">Create Vault Account</Link>
            <Link to="/login" className="btn btn-outline btn-lg">Sign In</Link>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="vault-illustration">
            <div className="vault-door">
              <div className="vault-lock" />
            </div>
            <div className="vault-glow" />
          </div>
        </div>
      </section>

      <section className="landing-features">
        <article>
          <h3>Dual Password Auth</h3>
          <p>Real and decoy passwords unlock completely separate vaults.</p>
        </article>
        <article>
          <h3>Encrypted Storage</h3>
          <p>Notes and documents are encrypted and isolated per vault mode.</p>
        </article>
        <article>
          <h3>Activity Monitoring</h3>
          <p>Admins track logins, decoy access, and security events in real time.</p>
        </article>
      </section>
    </div>
  );
}
