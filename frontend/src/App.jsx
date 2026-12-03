import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { SiteLayout, ProtectedRoute } from './components/SiteShell.jsx';
import Home from './pages/Home.jsx';
import Scholarships from './pages/Scholarships.jsx';
import Schemes from './pages/Schemes.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Profile from './pages/Profile.jsx';
import EligibilityChecker, { EligibilityResults } from './pages/Eligibility.jsx';
import SavedScholarships from './pages/SavedScholarships.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

function NotFound() {
  return (
    <main className="page-wrap not-found">
      <span className="eyebrow">404 · Page not found</span>
      <h1>This page is not part of the map.</h1>
      <p>Try returning to the home page to find a scholarship or scheme.</p>
      <Link className="button button-primary" to="/">Go home</Link>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="scholarships" element={<Scholarships />} />
        <Route path="schemes" element={<Schemes />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="admin/login" element={<AdminLogin />} />
        <Route path="eligibility" element={<EligibilityChecker />} />
        <Route path="eligibility/results" element={<EligibilityResults />} />
        <Route element={<ProtectedRoute requiredRole="user" />}>
          <Route path="profile" element={<Profile />} />
          <Route path="saved" element={<SavedScholarships />} />
        </Route>
        <Route element={<ProtectedRoute requiredRole="admin" />}>
          <Route path="admin" element={<AdminDashboard />} />
        </Route>
        <Route path="404" element={<NotFound />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Route>
    </Routes>
  );
}
