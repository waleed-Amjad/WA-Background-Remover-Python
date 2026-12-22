import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowUpRight, Menu, ScanLine, X } from "lucide-react";
import { useAuthContext } from "../../contexts/AuthContext";

function Navigation() {
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuthContext();
  const account = isAuthenticated ? "/user/dashboard" : "/auth/login";

  return (
    <header className="site-header" onKeyDown={event => {
      if (event.key === "Escape") setOpen(false);
    }}>
      <div className="site-shell header-inner">
        <Link className="wordmark" to="/">
          <span className="brand-icon"><ScanLine size={18} aria-hidden="true" /></span>
          WA Remover
        </Link>
        <button className="icon-button menu-toggle" aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav id="main-navigation" aria-label="Main navigation" className={`main-nav ${open ? "is-open" : ""}`}>
          <div className="nav-links">
            <Link to="/#tools" onClick={() => setOpen(false)}>Tools</Link>
            <Link to="/#how-it-works" onClick={() => setOpen(false)}>How it works</Link>
            <NavLink to="/help-center">Help</NavLink>
          </div>
          <div className="nav-actions">
            <NavLink to={account}>{isAuthenticated ? "Account" : "Log in"}</NavLink>
            <Link to="/upload" className="studio-button studio-button--ink studio-button--small">
              Open editor <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  return <Navigation key={pathname} />;
}
