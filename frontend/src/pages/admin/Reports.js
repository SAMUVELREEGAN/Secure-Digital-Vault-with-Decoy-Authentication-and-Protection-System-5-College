import React, { useEffect, useState, useCallback, useRef } from 'react';
import { adminAPI } from '../../api/services';
import AdminLayout from '../../components/layouts/AdminLayout';
import { Spinner, Alert, formatDate } from '../../components/common/UI';

export default function Reports() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fetching = useRef(false);

  const load = useCallback(async (silent = false) => {
    if (fetching.current) return;
    fetching.current = true;
    if (!silent) setLoading(true);
    try {
      const res = await adminAPI.getReports();
      setReport(res.data.report);
      setError('');
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Failed to generate report');
    } finally {
      fetching.current = false;
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 20000);
    return () => clearInterval(interval);
  }, [load]);

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h2>System Reports</h2>
          <p>Aggregated security and usage metrics</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => load()}>Refresh</button>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading && !report ? (
        <div className="center-pad"><Spinner /></div>
      ) : report ? (
        <>
          <p className="muted">Generated {formatDate(report.generatedAt)}</p>

          <div className="stat-grid">
            <div className="stat-card"><span className="stat-label">Total Users</span><strong className="stat-value">{report.users.total}</strong></div>
            <div className="stat-card"><span className="stat-label">Active Users</span><strong className="stat-value">{report.users.active}</strong></div>
            <div className="stat-card"><span className="stat-label">Real Vault Items</span><strong className="stat-value">{report.totals.realVaultItems}</strong></div>
            <div className="stat-card"><span className="stat-label">Decoy Vault Items</span><strong className="stat-value">{report.totals.decoyVaultItems}</strong></div>
            <div className="stat-card"><span className="stat-label">Total Activities</span><strong className="stat-value">{report.totals.totalActivities}</strong></div>
          </div>

          <div className="panels-2">
            <div className="panel">
              <h3>Actions Breakdown</h3>
              <ul className="simple-list">
                {report.activitiesByAction.map((a) => (
                  <li key={a._id}>
                    <strong>{a._id}</strong>
                    <span>{a.count}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel">
              <h3>Security Events</h3>
              <ul className="simple-list">
                {report.securityEvents.map((e) => (
                  <li key={e._id}>
                    <strong>{e.action}</strong>
                    <span>{e.user?.email || '—'} · {formatDate(e.createdAt)}</span>
                  </li>
                ))}
                {report.securityEvents.length === 0 && <li className="muted">No flagged events</li>}
              </ul>
            </div>
          </div>

          <div className="panel">
            <h3>Vault by Category</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Vault Type</th>
                    <th>Count</th>
                    <th>Total Size</th>
                  </tr>
                </thead>
                <tbody>
                  {report.vaultByCategory.map((v, idx) => (
                    <tr key={idx}>
                      <td>{v._id.category}</td>
                      <td>{v._id.isDecoy ? 'Decoy' : 'Real'}</td>
                      <td>{v.count}</td>
                      <td>{v.totalSize}</td>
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
