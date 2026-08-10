import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../../api/services';
import PasswordInput from '../../components/common/PasswordInput';
import { Alert } from '../../components/common/UI';

export default function Recovery() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchQuestion = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authAPI.getRecoveryQuestion(email.trim());
      setQuestion(res.data.recoveryQuestion);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not find account');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authAPI.resetPassword({
        email: email.trim(),
        recoveryAnswer: answer,
        newPassword,
      });
      if (res.data.success) {
        setSuccess(res.data.message);
        setTimeout(() => navigate('/login', { replace: true }), 1500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Recovery failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-ambient" aria-hidden="true" />
      <div className="auth-card auth-enter">
        <div className="auth-header">
          <Link to="/" className="brand-mark">SDV</Link>
          <h1>Account Recovery</h1>
          <p>Reset your vault password using your security question.</p>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />
        <Alert type="success" message={success} />

        {step === 1 ? (
          <form onSubmit={fetchQuestion} className="auth-form">
            <label className="form-label" htmlFor="email">Registered Email</label>
            <input
              id="email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? 'Checking...' : 'Continue'}
            </button>
          </form>
        ) : (
          <form onSubmit={resetPassword} className="auth-form">
            <div className="info-box">
              <strong>Security Question</strong>
              <p>{question}</p>
            </div>
            <label className="form-label" htmlFor="answer">Your Answer</label>
            <input id="answer" className="form-input" value={answer} onChange={(e) => setAnswer(e.target.value)} required />

            <label className="form-label" htmlFor="newPassword">New Password</label>
            <PasswordInput id="newPassword" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required autoComplete="new-password" />

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}

        <div className="auth-links">
          <Link to="/login">Back to login</Link>
        </div>
      </div>
    </div>
  );
}
