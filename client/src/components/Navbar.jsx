import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/browse', label: 'Browse Items' },
  { to: '/report-lost', label: 'Report Lost' },
  { to: '/report-found', label: 'Report Found' },
  { to: '/about', label: 'About' },
];

export default function Navbar() {
  const { isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar-wrapper">
      <div className="container navbar">
        <Link to="/" className="brand" onClick={closeMenu}>
          <img
            src="/kct-logo.jpg"
            alt="Kumaraguru College of Technology Official Logo"
            className="brand-logo"
          />
          <div className="brand-text">
            <span className="brand-name">
              Campus<span className="brand-accent">Find</span>
            </span>
            <span className="brand-sub">KCT Lost &amp; Found Portal</span>
          </div>
        </Link>

        <nav className={`nav-links ${menuOpen ? 'nav-links-open' : ''}`} aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={closeMenu}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
            >
              {link.label}
            </NavLink>
          ))}

          <NavLink
            to={isAdmin ? '/admin' : '/admin/login'}
            onClick={closeMenu}
            className={({ isActive }) => `nav-admin-btn ${isActive ? 'nav-admin-active' : ''}`}
          >
            <ShieldCheck size={15} />
            {isAdmin ? 'Admin Panel' : 'Admin'}
          </NavLink>
        </nav>

        <button
          type="button"
          className="nav-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}
