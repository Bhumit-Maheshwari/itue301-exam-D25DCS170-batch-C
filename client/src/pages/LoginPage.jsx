import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../utils/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to={role === 'doctor' ? '/doctor' : '/book'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Login failed (HTTP ${res.status})`);
      }

      const loggedUser = data.user || { email, role: data.role || 'patient', name: data.name || email };
      login(loggedUser, data.token);
      navigate(loggedUser.role === 'doctor' ? '/doctor' : '/book');
    } catch (err) {
      setError(err.message || 'Unable to connect to the MediSlot server.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (demoRole) => {
    const demoUser =
      demoRole === 'doctor'
        ? { _id: 'demo-doc-user', name: 'Dr. Ananya Sharma', email: 'ananya@medislot.in', role: 'doctor' }
        : { _id: 'demo-pat-user', name: 'Aarav Mehta', email: 'aarav@medislot.in', role: 'patient' };
    login(demoUser, `demo-token-${demoRole}`);
    navigate(demoRole === 'doctor' ? '/doctor' : '/book');
  };

  return (
    <section className="auth-container">
      <div className="card auth-card">
        <div className="page-header">
          <h1>Sign in to MediSlot</h1>
          <p className="subtitle">Book clinic appointments, track visits, and manage consultations.</p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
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
              placeholder="Enter your password"
              required
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="demo-box">
          <p className="demo-title">Offline UI Preview (when backend is not running)</p>
          <div className="demo-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => handleDemoLogin('patient')}
            >
              Demo Patient Login
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => handleDemoLogin('doctor')}
            >
              Demo Doctor Login
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
