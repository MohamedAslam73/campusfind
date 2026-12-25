import { Link } from 'react-router-dom';
import {
  Target,
  ShieldCheck,
  Users,
  Zap,
  Database,
  Layers,
  ArrowRight,
} from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="container">
          <span className="section-eyebrow">About CampusFind</span>
          <h1 className="page-title">Helping KCT Find What Matters</h1>
          <p className="page-subtitle">
            A centralized digital lost and found portal designed exclusively for Kumaraguru
            College of Technology.
          </p>
        </div>
      </div>

      <div className="container page-content about-content">
        <section className="about-hero-card">
          <img
            src="/kct-logo.jpg"
            alt="Kumaraguru College of Technology Official Logo"
            className="about-logo"
          />
          <div>
            <h2>Why We Built CampusFind</h2>
            <p>
              Every day across KCT&apos;s campus — from the Mahatma Gandhi Central Library and
              academic blocks to canteens, labs, and parking areas — students accidentally misplace
              ID cards, calculators, chargers, keys, wallets, and books. Until now, recovery relied
              on scattered WhatsApp groups and word of mouth, where important messages quickly get
              buried.
            </p>
            <p>
              <strong>CampusFind</strong> solves this with one organized, searchable, real-time
              portal where any student can report a lost or found item, locate matching reports in
              seconds, and mark items as returned once reunited.
            </p>
          </div>
        </section>

        <section className="about-grid">
          <div className="about-feature-card">
            <div className="about-feature-icon">
              <Target size={22} />
            </div>
            <h3>Centralized Hub</h3>
            <p>
              All lost and found reports live in one structured MongoDB-backed directory instead of
              disconnected chat threads.
            </p>
          </div>

          <div className="about-feature-card">
            <div className="about-feature-icon">
              <Zap size={22} />
            </div>
            <h3>Fast Search &amp; Filters</h3>
            <p>
              Filter reports by Lost/Found type, item category, Open/Returned status, and keyword
              search sorted by the latest submissions.
            </p>
          </div>

          <div className="about-feature-card">
            <div className="about-feature-icon">
              <Users size={22} />
            </div>
            <h3>Built for KCT Students</h3>
            <p>
              Pre-configured with familiar KCT campus landmarks and common student item categories
              for quick reporting on desktop or mobile.
            </p>
          </div>

          <div className="about-feature-card">
            <div className="about-feature-icon">
              <ShieldCheck size={22} />
            </div>
            <h3>Full Report Lifecycle</h3>
            <p>
              Edit report details, toggle items from Open to Returned, and confirm before deleting
              any report to prevent accidental data loss.
            </p>
          </div>
        </section>

        <section className="about-tech-card">
          <div className="about-tech-header">
            <Layers size={22} />
            <h2>Technology Stack &amp; Architecture</h2>
          </div>
          <div className="tech-pills">
            <span>React.js (Vite)</span>
            <span>React Router</span>
            <span>Axios</span>
            <span>Node.js</span>
            <span>Express.js</span>
            <span>MongoDB</span>
            <span>Mongoose</span>
          </div>
          <p className="about-tech-note">
            <Database size={16} />
            All statistics and item cards are dynamically served from the Express REST API and
            persisted in MongoDB with server-side validation and centralized error handling.
          </p>
        </section>

        <section className="about-cta">
          <h2>Lost or Found Something on Campus Today?</h2>
          <p>Help keep KCT connected — submit a report or browse active listings now.</p>
          <div className="empty-btn-row">
            <Link to="/report-lost" className="btn btn-lost btn-lg">
              Report Lost Item
            </Link>
            <Link to="/report-found" className="btn btn-found btn-lg">
              Report Found Item
            </Link>
            <Link to="/browse" className="btn btn-secondary btn-lg">
              Browse Items
              <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
