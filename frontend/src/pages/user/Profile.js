import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { userAPI } from '../../api/services';
import UserLayout from '../../components/layouts/UserLayout';
import PasswordInput from '../../components/common/PasswordInput';
import { Alert } from '../../components/common/UI';

export default function Profile() {
  const { user, vaultMode, updateUserLocal } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newDecoyPassword, setNewDecoyPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await userAPI.updateProfile({ name, phone });
      updateUserLocal(res.data.user);
      setSuccess('Profile updated');
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const savePasswords = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = { currentPassword };
      if (newPassword) payload.newPassword = newPassword;
      if (newDecoyPassword) payload.newDecoyPassword = newDecoyPassword;
      await userAPI.updatePasswords(payload);
      setSuccess('Passwords updated');
      setCurrentPassword('');
      setNewPassword('');
      setNewDecoyPassword('');
    } catch (err) {
      setError(err.response?.data?.message || 'Password update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <UserLayout>
      <div className="page-header">
        <div>
          <h2>Profile & Security</h2>
          <p>Manage your account details and vault passwords.</p>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      <div className="panels-2">
        <div className="panel">
          <h3>Account Details</h3>
          <form onSubmit={saveProfile} className="auth-form">
            <label className="form-label">Name</label>
            <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} required />
            <label className="form-label">Email</label>
            <input className="form-input" value={user?.email || ''} disabled />
            <label className="form-label">Phone</label>
            <input className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>

        <div className="panel">
          <h3>Change Passwords</h3>
          {vaultMode === 'decoy' ? (
            <p className="muted">Password changes are only available in a real vault session.</p>
          ) : (
            <form onSubmit={savePasswords} className="auth-form">
              <label className="form-label">Current Real Password</label>
              <PasswordInput value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
              <label className="form-label">New Real Password (optional)</label>
              <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
              <label className="form-label">New Decoy Password (optional)</label>
              <PasswordInput value={newDecoyPassword} onChange={(e) => setNewDecoyPassword(e.target.value)} autoComplete="new-password" />
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Updating...' : 'Update Passwords'}
              </button>
            </form>
          )}
        </div>
      </div>
    </UserLayout>
  );
}
