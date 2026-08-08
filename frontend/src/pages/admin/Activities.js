import React, { useEffect, useState, useCallback, useRef } from 'react';
import { adminAPI } from '../../api/services';
import AdminLayout from '../../components/layouts/AdminLayout';
import { Spinner, Alert, formatDate } from '../../components/common/UI';

const ACTIONS = [
  '',
  'register',
  'login_real',
  'login_decoy',
  'login_failed',
  'logout',
  'upload',
  'create_note',
  'update_item',
  'delete_item',
  'view_item',
  'download',
  'password_change',
  'decoy_password_change',
  'recovery_attempt',
  'recovery_success',
  'account_update',
  'admin_login',
  'admin_logout',
  'user_status_change',
  'admin_created',
];

export default function Activities() {
  const [activities, setActivities] = useState([]);
  const [action, setAction] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fetching = useRef(false);

  const load = useCallback(async (silent = false) => {
    if (fetching.current) return;
    fetching.current = true;
    if (!silent) setLoading(true);
    try {
      const res = await adminAPI.getActivities({
        action: action || undefined,
        limit: 100,
      });
      setActivities(res.data.activities || []);
      setError('');
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Failed to load activities');
    } finally {
      fetching.current = false;
      if (!silent) setLoading(false);
    }
  }, [action]);

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 10000);
    return () => clearInterval(interval);
  }, [load]);

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h2>Activity Monitor</h2>
          <p>Login events, vault actions, and security signals</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => load()}>Refresh</button>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      <div className="toolbar">
        <select className="form-input" value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="">All actions</option>
          {ACTIONS.filter(Boolean).map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      {loading && activities.length === 0 ? (
        <div className="center-pad"><Spinner /></div>
      ) : (
        <div className="table-wrap panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Action</th>
                <th>User / Admin</th>
                <th>Details</th>
                <th>Vault</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((a) => (
                <tr key={a._id} className={a.action.includes('decoy') || a.action.includes('failed') ? 'row-warn' : ''}>
                  <td>{formatDate(a.createdAt)}</td>
                  <td><span className="chip">{a.action}</span></td>
                  <td>{a.user?.email || a.admin?.email || '—'}</td>
                  <td>{a.details}</td>
                  <td>{a.vaultType}</td>
                  <td>{a.ipAddress || '—'}</td>
                </tr>
              ))}
              {activities.length === 0 && (
                <tr><td colSpan={6} className="muted">No activities</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
