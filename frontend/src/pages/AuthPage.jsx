import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    accountType: 'student',
  });
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to={user.role === 'admin' ? '/admin' : '/profile'} replace />;

  async function submit(event) {
    event.preventDefault();
    if (isRegister && values.password !== values.confirmPassword) {
      toast.error('The passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const credentials = {
        email: values.email.trim(),
        password: values.password,
      };
      if (isRegister) {
        await register({
          ...credentials,
          fullName: values.fullName.trim(),
          accountType: values.accountType,
        });
        toast.success('Your account is ready.');
      } else {
        await login(credentials);
        toast.success('Welcome back.');
      }
      const destination = location.state?.from?.pathname || '/profile';
      navigate(destination, { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration" aria-hidden="true">
        <span className="auth-decoration-circle" />
        <span className="auth-decoration-line" />
      </div>
      <section className="auth-card">
        <span className="eyebrow">{isRegister ? 'Start your journey' : 'Welcome back'}</span>
        <h1>{isRegister ? 'Create your account.' : 'Sign in to ScholarSetu.'}</h1>
        <p className="auth-intro">
          {isRegister
            ? 'Save opportunities and keep your profile ready for eligibility checks.'
            : 'Pick up where you left off and see your saved opportunities.'}
        </p>
        <form className="auth-form" onSubmit={submit}>
          {isRegister && (
            <label className="form-field">
              <span>Full name</span>
              <input
                type="text"
                autoComplete="name"
                maxLength="120"
                required
                value={values.fullName}
                onChange={(event) => setValues({ ...values, fullName: event.target.value })}
                placeholder="Your name"
              />
            </label>
          )}
          <label className="form-field">
            <span>Email address</span>
            <input
              type="email"
              autoComplete="email"
              maxLength="254"
              required
              value={values.email}
              onChange={(event) => setValues({ ...values, email: event.target.value })}
              placeholder="you@example.com"
            />
          </label>
          {isRegister && (
            <label className="form-field">
              <span>Account type</span>
              <select
                value={values.accountType}
                onChange={(event) => setValues({ ...values, accountType: event.target.value })}
              >
                <option value="student">Student</option>
                <option value="citizen">Citizen</option>
              </select>
            </label>
          )}
          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              minLength="8"
              maxLength="128"
              required
              value={values.password}
              onChange={(event) => setValues({ ...values, password: event.target.value })}
              placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
            />
          </label>
          {isRegister && (
            <label className="form-field">
              <span>Confirm password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength="8"
                maxLength="128"
                required
                value={values.confirmPassword}
                onChange={(event) => setValues({ ...values, confirmPassword: event.target.value })}
                placeholder="Enter your password again"
              />
            </label>
          )}
          <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
            {!submitting && <span aria-hidden="true">→</span>}
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New to ScholarSetu?'}
          {' '}
          <Link to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        <p className="auth-privacy">Your account is used to save your profile and opportunities. Your password is never shown or stored in your browser.</p>
      </section>
    </main>
  );
}
