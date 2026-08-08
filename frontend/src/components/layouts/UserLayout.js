import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function UserLayout({ children }) {
  const { user, vaultMode, logoutUser } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logoutUser();
    navigate('/login', { replace: true });
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="app-shell user-shell">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">SDV</div>
          <div>
            <strong>Secure Vault</strong>
            <span className={`vault-badge ${vaultMode}`}>
              {vaultMode === 'decoy' ? 'Decoy Mode' : 'Real Vault'}
            </span>
          </div>
        </div>

        <nav className="sidebar-nav" onClick={closeMenu}>
          <NavLink to="/dashboard" end>Dashboard</NavLink>
          <NavLink to="/vault">My Vault</NavLink>
          <NavLink to="/profile">Profile</NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</div>
            <div>
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-block" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      </aside>

      {menuOpen && <div className="sidebar-backdrop" onClick={closeMenu} />}

      <div className="main-area">
        <header className="topbar">
          <button type="button" className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <span />
            <span />
            <span />
          </button>
          <div className="topbar-title">
            <h1>Digital Vault</h1>
            <p>{vaultMode === 'decoy' ? 'Protected decoy session' : 'Encrypted real vault session'}</p>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
