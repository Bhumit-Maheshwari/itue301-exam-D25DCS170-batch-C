import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../utils/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to={role === 'doctor' ? '/doctor' : '/book'} replace />;
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint =
        mode === 'register' ? `${API_BASE}/api/v1/auth/register` : `${API_BASE}/api/v1/auth/login`;
      const payload =
        mode === 'register' ? { name, email, password, phone } : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Authentication failed (HTTP ${res.status})`);
      }

      const loggedUser = data.user || {
        email,
        role: data.role || 'patient',
        name: data.name || name || email,
      };
      login(loggedUser, data.token);
      navigate(loggedUser.role === 'doctor' ? '/doctor' : '/book');
    } catch (err) {
      setError(err.message || 'Unable to connect to the MediSlot server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-container">
      <div className="card auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Register Patient
          </button>
        </div>

        <div className="page-header">
          <h1>{mode === 'register' ? 'Create Patient Account' : 'Sign in to MediSlot'}</h1>
          <p className="subtitle">
            {mode === 'register'
              ? 'Register as a patient to book and track your clinic appointments.'
              : 'Sign in with your patient or doctor credentials.'}
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <>
              <label className="field">
                <span>Full Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Mehta"
                  required
                />
              </label>

              <label className="field">
                <span>Phone (10 digits)</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  pattern="[0-9]{10}"
                  required
                />
              </label>
            </>
          )}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@medislot.in"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
              minLength={mode === 'register' ? 6 : undefined}
              required
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading
              ? mode === 'register'
                ? 'Creating account...'
                : 'Signing in...'
              : mode === 'register'
                ? 'Register'
                : 'Sign In'}
          </button>
        </form>
      </div>
    </section>
  );
}
