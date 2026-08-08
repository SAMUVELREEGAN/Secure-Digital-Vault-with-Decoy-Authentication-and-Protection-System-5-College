import React, { useEffect, useState, useCallback } from 'react';
import { adminAPI } from '../../api/services';
import AdminLayout from '../../components/layouts/AdminLayout';
import PasswordInput from '../../components/common/PasswordInput';
import { Spinner, Alert, Modal, formatDate } from '../../components/common/UI';
import { useAuth } from '../../context/AuthContext';

export default function Admins() {
  const { admin: currentAdmin } = useAuth();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getAdmins();
      setAdmins(res.data.admins || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admins');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addAdmin = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await adminAPI.addAdmin(form);
      setSuccess('Admin created successfully');
      setOpen(false);
      setForm({ name: '', email: '', password: '' });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create admin');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (a) => {
    try {
      await adminAPI.updateAdminStatus(a._id, !a.isActive);
      setSuccess(`Admin ${a.email} ${a.isActive ? 'deactivated' : 'activated'}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h2>Admin List</h2>
          <p>Manage administrator accounts</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
          Add Admin
        </button>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? (
        <div className="center-pad"><Spinner /></div>
      ) : (
        <div className="table-wrap panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Status</th>
                <th>Last Login</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => (
                <tr key={a._id}>
                  <td>{a.name}{currentAdmin?._id === a._id ? ' (You)' : ''}</td>
                  <td>{a.email}</td>
                  <td>
                    <span className={`chip ${a.isActive ? 'chip-ok' : 'chip-bad'}`}>
                      {a.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>{formatDate(a.lastLogin)}</td>
                  <td>{formatDate(a.createdAt)}</td>
                  <td>
                    {currentAdmin?._id !== a._id && (
                      <button type="button" className="btn btn-sm btn-ghost" onClick={() => toggleStatus(a)}>
                        {a.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        title="Add Admin"
        onClose={() => setOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" form="add-admin-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creating...' : 'Create Admin'}
            </button>
          </>
        }
      >
        <form id="add-admin-form" onSubmit={addAdmin} className="auth-form">
          <label className="form-label">Name</label>
          <input
            className="form-input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <label className="form-label">Email</label>
          <input
            type="email"
            className="form-input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <label className="form-label">Password</label>
          <PasswordInput
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            autoComplete="new-password"
          />
        </form>
      </Modal>
    </AdminLayout>
  );
}
