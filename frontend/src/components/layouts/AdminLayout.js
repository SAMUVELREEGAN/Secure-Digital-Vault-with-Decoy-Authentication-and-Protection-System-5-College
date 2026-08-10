import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function AdminLayout({ children }) {
  const { admin, logoutAdmin } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="app-shell admin-shell">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark admin">ADM</div>
          <div>
            <strong>Admin Panel</strong>
            <span className="sidebar-tagline">Control center</span>
          </div>
        </div>

        <nav className="sidebar-nav" onClick={closeMenu}>
          <NavLink to="/admin/dashboard" end>Dashboard</NavLink>
          <NavLink to="/admin/users">Users</NavLink>
          <NavLink to="/admin/activities">Activities</NavLink>
          <NavLink to="/admin/vaults">Vault Records</NavLink>
          <NavLink to="/admin/reports">Reports</NavLink>
          <NavLink to="/admin/admins">Admins</NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar admin">{admin?.name?.charAt(0)?.toUpperCase() || 'A'}</div>
            <div>
              <strong>{admin?.name}</strong>
              <small>{admin?.email}</small>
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
            <h1>Administration</h1>
            <p>Monitor users, vaults, and security events</p>
          </div>
        </header>
        <main className="page-content reveal-page">{children}</main>
      </div>
    </div>
  );
}
