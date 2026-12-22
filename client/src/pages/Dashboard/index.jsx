import { Link, Navigate, NavLink, Route, Routes } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useAuthContext } from "../../contexts/AuthContext";

export default function Dashboard() {
  const { user, isAuthenticated, loading, handleLogout } = useAuthContext();

  if (loading) return <div className="site-shell account-page" role="status">Loading your account…</div>;
  if (!isAuthenticated) return <Navigate to="/auth/login" replace />;

  return (
    <section className="site-shell account-page entrance">
      <p className="eyebrow">Your account</p>
      <h1>Good to see you, <em>{user.username}.</em></h1>
      <nav className="account-nav" aria-label="Account">
        <NavLink to="/user/dashboard/user">Overview</NavLink>
        <NavLink to="/user/dashboard/profile">Profile</NavLink>
        <NavLink to="/user/dashboard/settings">Settings</NavLink>
        <NavLink to="/user/dashboard/logout">Log out</NavLink>
      </nav>
      <Routes>
        <Route index element={<Navigate to="user" replace />} />
        <Route path="user" element={<div className="account-panel">
          <h2>Your workspace</h2>
          <Link className="studio-button studio-button--accent" to="/upload">Open editor <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>} />
        <Route path="profile" element={<div className="account-panel">
          <h2>Profile</h2>
          <dl><dt>Username</dt><dd>{user.username}</dd><dt>Email</dt><dd>{user.email}</dd></dl>
        </div>} />
        <Route path="settings" element={<div className="account-panel"><h2>Settings</h2><p>Your account has no adjustable preferences yet.</p></div>} />
        <Route path="logout" element={<div className="account-panel">
          <h2>Log out?</h2>
          <button className="studio-button studio-button--ink" onClick={handleLogout}>Log out</button>
        </div>} />
        <Route path="*" element={<Navigate to="/user/dashboard/user" replace />} />
      </Routes>
    </section>
  );
}
