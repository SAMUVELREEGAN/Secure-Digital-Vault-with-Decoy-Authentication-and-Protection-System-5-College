import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../api/services';
import AdminLayout from '../../components/layouts/AdminLayout';
import { Spinner, Alert, formatDate } from '../../components/common/UI';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fetching = useRef(false);

  const load = useCallback(async () => {
    if (fetching.current) return;
    fetching.current = true;
    setLoading(true);
    try {
      const res = await adminAPI.getUsers({
        search: search || undefined,
        status: status || undefined,
      });
      setUsers(res.data.users || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      fetching.current = false;
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  // Periodic sync so user actions appear in admin
  useEffect(() => {
    const interval = setInterval(() => {
      adminAPI.getUsers({
        search: search || undefined,
        status: status || undefined,
      }).then((res) => setUsers(res.data.users || [])).catch(() => {});
    }, 12000);
    return () => clearInterval(interval);
  }, [search, status]);

  const toggleStatus = async (user) => {
    try {
      await adminAPI.updateUserStatus(user._id, !user.isActive);
      setSuccess(`User ${user.email} ${user.isActive ? 'deactivated' : 'activated'}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Status update failed');
    }
  };

  const removeUser = async (user) => {
    if (!window.confirm(`Delete ${user.email} and all vault data?`)) return;
    try {
      await adminAPI.deleteUser(user._id);
      setSuccess('User deleted');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h2>Users</h2>
          <p>Manage registered vault users</p>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      <div className="toolbar">
        <input
          className="form-input"
          placeholder="Search name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {loading && users.length === 0 ? (
        <div className="center-pad"><Spinner /></div>
      ) : (
        <div className="table-wrap panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Status</th>
                <th>Real Vault</th>
                <th>Decoy Vault</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`chip ${u.isActive ? 'chip-ok' : 'chip-bad'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>{u.realVaultCount}</td>
                  <td>{u.decoyVaultCount}</td>
                  <td>{formatDate(u.lastLogin)}</td>
                  <td className="actions-cell">
                    <Link to={`/admin/users/${u._id}`} className="btn btn-sm btn-outline">View</Link>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => toggleStatus(u)}>
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => removeUser(u)}>Delete</button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={7} className="muted">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
