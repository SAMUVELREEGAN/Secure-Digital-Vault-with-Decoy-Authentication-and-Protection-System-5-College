import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { userAPI } from '../../api/services';
import UserLayout from '../../components/layouts/UserLayout';
import { Spinner, Alert, formatBytes, formatDate } from '../../components/common/UI';

export default function UserDashboard() {
  const { user, vaultMode } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userAPI.dashboard();
      setStats(res.data.stats);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <UserLayout>
      <div className="page-header">
        <div>
          <h2>Welcome, {user?.name}</h2>
          <p>
            You are in <strong>{vaultMode === 'decoy' ? 'decoy' : 'real'}</strong> vault mode.
          </p>
        </div>
        <Link to="/vault" className="btn btn-primary">Open Vault</Link>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <div className="center-pad"><Spinner /></div>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <span className="stat-label">Vault Items</span>
              <strong className="stat-value">{stats?.totalItems ?? 0}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Storage Used</span>
              <strong className="stat-value">{formatBytes(stats?.totalSize)}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Last Login</span>
              <strong className="stat-value sm">{formatDate(stats?.lastLogin)}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Session Mode</span>
              <strong className={`stat-value sm mode-${vaultMode}`}>
                {vaultMode === 'decoy' ? 'Decoy' : 'Real'}
              </strong>
            </div>
          </div>

          <div className="panel">
            <h3>Categories</h3>
            {stats?.byCategory && Object.keys(stats.byCategory).length > 0 ? (
              <div className="chip-row">
                {Object.entries(stats.byCategory).map(([cat, count]) => (
                  <span key={cat} className="chip">{cat}: {count}</span>
                ))}
              </div>
            ) : (
              <p className="muted">No items yet. Upload documents or create notes in your vault.</p>
            )}
          </div>

          {vaultMode === 'decoy' && (
            <div className="info-banner">
              This session shows decoy data only. Real confidential files are not accessible here.
            </div>
          )}
        </>
      )}
    </UserLayout>
  );
}
