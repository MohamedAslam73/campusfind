import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <img
            src="/kct-logo.jpg"
            alt="Kumaraguru College of Technology Official Logo"
            className="footer-logo"
          />
          <div>
            <p className="footer-title">
              Campus<span>Find</span>
            </p>
            <p className="footer-tagline">Lost Something? Let&apos;s Find It Together!</p>
            <p className="footer-sub">Kumaraguru College of Technology, Coimbatore</p>
          </div>
        </div>

        <div className="footer-links">
          <h4>Quick Links</h4>
          <Link to="/">Home</Link>
          <Link to="/browse">Browse Items</Link>
          <Link to="/report-lost">Report Lost</Link>
          <Link to="/report-found">Report Found</Link>
          <Link to="/about">About</Link>
          <Link to="/admin/login">Admin Portal</Link>
        </div>

        <div className="footer-meta">
          <h4>About Portal</h4>
          <p>
            A centralized lost and found management system built for the KCT student community
            using the MERN stack.
          </p>
          <p className="footer-copy">© {new Date().getFullYear()} CampusFind • KCT</p>
        </div>
      </div>
    </footer>
  );
}
