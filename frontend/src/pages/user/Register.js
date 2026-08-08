import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PasswordInput from '../../components/common/PasswordInput';
import { Alert } from '../../components/common/UI';

const QUESTIONS = [
  'What is your favorite color?',
  'What city were you born in?',
  'What is your pet\'s name?',
  'What was your first school?',
  'What is your mother\'s maiden name?',
];

export default function Register() {
  const { registerUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    decoyPassword: '',
    recoveryQuestion: QUESTIONS[0],
    recoveryAnswer: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.password === form.decoyPassword) {
      setError('Real password and decoy password must be different');
      return;
    }

    setLoading(true);
    try {
      const data = await registerUser(form);
      if (data.success) {
        setSuccess('Account created. Redirecting to login...');
        setTimeout(() => navigate('/login', { replace: true }), 1200);
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div className="auth-header">
          <Link to="/" className="brand-mark">SDV</Link>
          <h1>Create Vault Account</h1>
          <p>Set a real password for confidential data and a decoy password for dummy data.</p>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />
        <Alert type="success" message={success} />

        <form onSubmit={handleSubmit} className="auth-form form-grid">
          <div>
            <label className="form-label" htmlFor="name">Full Name</label>
            <input id="name" className="form-input" value={form.name} onChange={update('name')} required />
          </div>
          <div>
            <label className="form-label" htmlFor="email">Email</label>
            <input id="email" type="email" className="form-input" value={form.email} onChange={update('email')} required />
          </div>
          <div>
            <label className="form-label" htmlFor="phone">Phone (optional)</label>
            <input id="phone" className="form-input" value={form.phone} onChange={update('phone')} />
          </div>
          <div>
            <label className="form-label" htmlFor="password">Real Password</label>
            <PasswordInput id="password" value={form.password} onChange={update('password')} required autoComplete="new-password" />
          </div>
          <div>
            <label className="form-label" htmlFor="decoyPassword">Decoy Password</label>
            <PasswordInput id="decoyPassword" value={form.decoyPassword} onChange={update('decoyPassword')} required autoComplete="new-password" />
          </div>
          <div>
            <label className="form-label" htmlFor="recoveryQuestion">Recovery Question</label>
            <select id="recoveryQuestion" className="form-input" value={form.recoveryQuestion} onChange={update('recoveryQuestion')}>
              {QUESTIONS.map((q) => (
                <option key={q} value={q}>{q}</option>
              ))}
            </select>
          </div>
          <div className="full">
            <label className="form-label" htmlFor="recoveryAnswer">Recovery Answer</label>
            <input id="recoveryAnswer" className="form-input" value={form.recoveryAnswer} onChange={update('recoveryAnswer')} required />
          </div>

          <div className="full">
            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? 'Creating account...' : 'Register'}
            </button>
          </div>
        </form>

        <div className="auth-links">
          <Link to="/login">Already have an account? Sign in</Link>
        </div>
      </div>
    </div>
  );
}
