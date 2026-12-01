import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'student' ? '/student' : '/teacher');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(demoEmail, 'password123');
      navigate(user.role === 'student' ? '/student' : '/teacher');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <div className="brand" style={{ justifyContent: 'center', fontSize: '1.35rem' }}>
            <span className="brand-badge">EP</span>
            <span>ExamPortal</span>
          </div>
          <p className="page-subtitle">Online Examination System — Sign in to continue</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@examportal.edu"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '10px', textAlign: 'center' }}>
            Quick Demo Login (password: <code>password123</code>)
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => quickLogin('student@examportal.edu')} disabled={submitting}>
              Student Demo
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => quickLogin('teacher@examportal.edu')} disabled={submitting}>
              Teacher Demo
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => quickLogin('admin@examportal.edu')} disabled={submitting}>
              Admin Demo
            </button>
          </div>
        </div>

        <p style={{ marginTop: '18px', textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          New here?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
