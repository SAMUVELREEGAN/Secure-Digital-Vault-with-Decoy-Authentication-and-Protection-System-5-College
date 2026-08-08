import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { adminAPI } from '../../api/services';
import AdminLayout from '../../components/layouts/AdminLayout';
import { Spinner, Alert, formatBytes, formatDate } from '../../components/common/UI';

export default function UserDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getUser(id);
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load user');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [load]);

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <Link to="/admin/users" className="back-link">← Users</Link>
          <h2>{data?.user?.name || 'User Detail'}</h2>
          <p>{data?.user?.email}</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={load}>Refresh</button>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading && !data ? (
        <div className="center-pad"><Spinner /></div>
      ) : data ? (
        <>
          <div className="stat-grid">
            <div className="stat-card"><span className="stat-label">Status</span><strong className="stat-value sm">{data.user.isActive ? 'Active' : 'Inactive'}</strong></div>
            <div className="stat-card"><span className="stat-label">Last Login</span><strong className="stat-value sm">{formatDate(data.user.lastLogin)}</strong></div>
            <div className="stat-card"><span className="stat-label">Login Type</span><strong className="stat-value sm">{data.user.lastLoginType || '—'}</strong></div>
            <div className="stat-card"><span className="stat-label">Joined</span><strong className="stat-value sm">{formatDate(data.user.createdAt)}</strong></div>
          </div>

          <div className="panels-2">
            <div className="panel">
              <h3>Real Vault ({data.realVault.length})</h3>
              <ul className="simple-list">
                {data.realVault.map((i) => (
                  <li key={i._id}>
                    <strong>{i.title}</strong>
                    <span>{i.category} · {i.hasFile ? formatBytes(i.fileSize) : 'note'} · {formatDate(i.createdAt)}</span>
                  </li>
                ))}
                {data.realVault.length === 0 && <li className="muted">Empty</li>}
              </ul>
            </div>
            <div className="panel">
              <h3>Decoy Vault ({data.decoyVault.length})</h3>
              <ul className="simple-list">
                {data.decoyVault.map((i) => (
                  <li key={i._id}>
                    <strong>{i.title}</strong>
                    <span>{i.category} · {i.hasFile ? formatBytes(i.fileSize) : 'note'} · {formatDate(i.createdAt)}</span>
                  </li>
                ))}
                {data.decoyVault.length === 0 && <li className="muted">Empty</li>}
              </ul>
            </div>
          </div>

          <div className="panel">
            <h3>User Activity</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Action</th>
                    <th>Details</th>
                    <th>Vault</th>
                  </tr>
                </thead>
                <tbody>
                  {data.activities.map((a) => (
                    <tr key={a._id}>
                      <td>{formatDate(a.createdAt)}</td>
                      <td><span className="chip">{a.action}</span></td>
                      <td>{a.details}</td>
                      <td>{a.vaultType}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </AdminLayout>
  );
}
