import { Link } from "react-router-dom";
import { ScanLine } from "lucide-react";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-shell footer-inner">
        <Link to="/" className="wordmark">
          <span className="brand-icon"><ScanLine size={18} aria-hidden="true" /></span>
          WA Remover
        </Link>
        <nav aria-label="Footer navigation">
          <Link to="/about">About</Link>
          <Link to="/help-center">Help center</Link>
          <Link to="/upload">Editor</Link>
        </nav>
      </div>
    </footer>
  );
}
