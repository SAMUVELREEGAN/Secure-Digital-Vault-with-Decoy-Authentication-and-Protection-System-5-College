import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PasswordInput from '../../components/common/PasswordInput';
import { Alert } from '../../components/common/UI';

export default function AdminLogin() {
  const { loginAdmin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await loginAdmin(email.trim(), password);
      if (data.success) {
        navigate('/admin/dashboard', { replace: true });
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page admin-auth">
      <div className="auth-ambient admin-ambient" aria-hidden="true" />
      <div className="auth-card auth-enter">
        <div className="auth-header">
          <Link to="/" className="brand-mark admin">ADM</Link>
          <h1>Admin Sign In</h1>
          <p>Access the control center to monitor users and vault activity.</p>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit} className="auth-form">
          <label className="form-label" htmlFor="admin-email">Email</label>
          <input
            id="admin-email"
            type="email"
            className="form-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="username"
          />
          <label className="form-label" htmlFor="admin-password">Password</label>
          <PasswordInput
            id="admin-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Signing in...' : 'Enter Admin Panel'}
          </button>
        </form>

        <div className="auth-links">
          <Link to="/login">User login</Link>
          <Link to="/">Home</Link>
        </div>
      </div>
    </div>
  );
}
