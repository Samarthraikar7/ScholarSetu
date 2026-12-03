import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminLogin() {
  const { user, loading, adminLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user?.role === 'admin') return <Navigate to="/admin" replace />;

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const admin = await adminLogin({ email: email.trim(), password });
      if (admin.role !== 'admin') {
        throw new Error('This account does not have administrator access.');
      }
      toast.success('Admin access granted.');
      navigate(location.state?.from?.pathname || '/admin', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page admin-login-page">
      <section className="auth-card">
        <span className="eyebrow">Administrator access</span>
        <h1>Sign in to your dashboard.</h1>
        <p className="auth-intro">Use the administrator account configured by your ScholarSetu operator.</p>
        <form className="auth-form" onSubmit={submit}>
          <label className="form-field">
            <span>Admin email</span>
            <input
              type="email"
              autoComplete="username"
              maxLength="254"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@example.com"
            />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              maxLength="128"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your admin password"
            />
          </label>
          <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Admin sign in'}
            {!submitting && <span aria-hidden="true">→</span>}
          </button>
        </form>
        <p className="auth-switch"><Link to="/">Return to ScholarSetu</Link></p>
        <p className="auth-privacy">Administrator sign-in is separate from student and citizen accounts.</p>
      </section>
    </main>
  );
}
