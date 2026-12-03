import { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/scholarships', label: 'Scholarships' },
  { to: '/schemes', label: 'Government schemes' },
  { to: '/eligibility', label: 'Eligibility checker' },
];

export function Brand({ light = false }) {
  return (
    <Link className={`brand${light ? ' brand-light' : ''}`} to="/" aria-label="ScholarSetu home">
      <span className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className="brand-name">Scholar<span>Setu</span></span>
    </Link>
  );
}

export function SiteLayout() {
  return (
    <div className="site-shell">
      <Navbar />
      <Outlet />
      <Footer />
    </div>
  );
}

function Navbar() {
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  function closeMenu() {
    setOpen(false);
  }

  function handleLogout() {
    logout();
    closeMenu();
  }

  return (
    <header className="site-header">
      <div className="nav-container flex items-center justify-between">
        <Brand />
        <button
          type="button"
          className="menu-toggle"
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
          <span />
        </button>
        <nav id="main-navigation" className={`main-nav${open ? ' main-nav-open' : ''}`} aria-label="Main navigation">
          <div className="nav-links">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={closeMenu}
                className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="nav-actions">
            {loading ? (
              <span className="nav-loading" aria-label="Checking your session" />
            ) : user?.role === 'admin' ? (
              <>
                <Link
                  className={`nav-link${location.pathname.startsWith('/admin') ? ' nav-link-active' : ''}`}
                  to="/admin"
                  onClick={closeMenu}
                >
                  Admin dashboard
                </Link>
                <button type="button" className="button button-quiet button-small" onClick={handleLogout}>
                  Sign out
                </button>
              </>
            ) : user ? (
              <>
                <Link className="nav-link" to="/saved" onClick={closeMenu}>Saved</Link>
                <Link
                  className={`nav-link nav-account${location.pathname === '/profile' ? ' nav-link-active' : ''}`}
                  to="/profile"
                  onClick={closeMenu}
                >
                  {user.fullName?.split(' ')[0] || 'My profile'}
                </Link>
                <button type="button" className="button button-quiet button-small" onClick={handleLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link className="nav-login" to="/login" onClick={closeMenu}>Log in</Link>
                <Link className="button button-primary button-small" to="/register" onClick={closeMenu}>
                  Create account
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Brand light />
          <p>Clearer paths to the support you deserve.</p>
        </div>
        <div className="footer-links">
          <div>
            <h2>Explore</h2>
            <Link to="/scholarships">Scholarships</Link>
            <Link to="/schemes">Government schemes</Link>
            <Link to="/eligibility">Eligibility checker</Link>
          </div>
          <div>
            <h2>Your account</h2>
            <Link to="/profile">Profile</Link>
            <Link to="/saved">Saved scholarships</Link>
            <Link to="/register">Create account</Link>
            <Link to="/admin/login">Admin sign in</Link>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} ScholarSetu</span>
        <p>ScholarSetu is an informational guide. Final eligibility is determined by the official scheme authority. Always confirm details on the official website.</p>
      </div>
    </footer>
  );
}

export function ProtectedRoute({ requiredRole = 'user' }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState label="Checking your account…" />;
  if (!user) {
    return (
      <Navigate
        to={requiredRole === 'admin' ? '/admin/login' : '/login'}
        state={{ from: location }}
        replace
      />
    );
  }
  if (user.role !== requiredRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  }
  return <Outlet />;
}

export function PageHeading({ eyebrow, title, description, children }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="page-heading-actions">{children}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="loading-state" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">✦</span>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({
  title = 'We could not load this information',
  message = 'Check your connection and try again.',
  onRetry,
  retryLabel = 'Try again',
}) {
  return (
    <section className="error-state" role="alert">
      <span className="error-state-icon" aria-hidden="true">!</span>
      <h2>{title}</h2>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="button button-outline" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </section>
  );
}

export function Disclaimer({ className = '' }) {
  return (
    <p className={`disclaimer ${className}`}>
      <strong>Important:</strong> ScholarSetu is an informational guide. Final eligibility is determined by the official scheme authority. Always confirm details on the official website.
    </p>
  );
}
