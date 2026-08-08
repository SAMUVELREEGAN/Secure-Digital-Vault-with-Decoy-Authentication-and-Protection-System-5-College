import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../api/services';
import AdminLayout from '../../components/layouts/AdminLayout';
import { Spinner, Alert, formatDate } from '../../components/common/UI';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const mounted = useRef(true);
  const fetching = useRef(false);

  const load = useCallback(async (silent = false) => {
    if (fetching.current) return;
    fetching.current = true;
    if (!silent) setLoading(true);
    try {
      const res = await adminAPI.dashboard();
      if (mounted.current) {
        setData(res.data);
        setError('');
      }
    } catch (err) {
      if (mounted.current) {
        setError(err.response?.data?.message || 'Failed to load dashboard');
      }
    } finally {
      fetching.current = false;
      if (mounted.current && !silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    load();

    // Poll for live sync of user activity without full remount flicker
    const interval = setInterval(() => load(true), 15000);

    return () => {
      mounted.current = false;
      clearInterval(interval);
    };
  }, [load]);

  const stats = data?.stats;

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h2>Admin Dashboard</h2>
          <p>System overview and recent security activity</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => load()} disabled={loading}>
          Refresh
        </button>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading && !data ? (
        <div className="center-pad"><Spinner /></div>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat-card"><span className="stat-label">Users</span><strong className="stat-value">{stats?.totalUsers ?? 0}</strong></div>
            <div className="stat-card"><span className="stat-label">Active Users</span><strong className="stat-value">{stats?.activeUsers ?? 0}</strong></div>
            <div className="stat-card"><span className="stat-label">Vault Items</span><strong className="stat-value">{stats?.totalVaultItems ?? 0}</strong></div>
            <div className="stat-card"><span className="stat-label">Real / Decoy</span><strong className="stat-value sm">{stats?.realItems ?? 0} / {stats?.decoyItems ?? 0}</strong></div>
            <div className="stat-card"><span className="stat-label">Real Logins</span><strong className="stat-value">{stats?.loginReal ?? 0}</strong></div>
            <div className="stat-card"><span className="stat-label">Decoy Logins</span><strong className="stat-value">{stats?.loginDecoy ?? 0}</strong></div>
            <div className="stat-card"><span className="stat-label">Failed Logins</span><strong className="stat-value">{stats?.loginFailed ?? 0}</strong></div>
            <div className="stat-card"><span className="stat-label">Admins</span><strong className="stat-value">{stats?.totalAdmins ?? 0}</strong></div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>Recent Activity</h3>
              <Link to="/admin/activities" className="btn btn-sm btn-ghost">View all</Link>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Details</th>
                    <th>Vault</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.recentActivities || []).map((a) => (
                    <tr key={a._id}>
                      <td>{formatDate(a.createdAt)}</td>
                      <td><span className="chip">{a.action}</span></td>
                      <td>{a.user?.email || a.admin?.email || '—'}</td>
                      <td>{a.details}</td>
                      <td>{a.vaultType}</td>
                    </tr>
                  ))}
                  {(!data?.recentActivities || data.recentActivities.length === 0) && (
                    <tr><td colSpan={5} className="muted">No activity yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
