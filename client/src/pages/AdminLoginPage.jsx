import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowLeft, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/itemApi';

export default function AdminLoginPage() {
  const { isAdmin, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both admin email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      showToast('Welcome back, Admin!', 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-wrapper auth-page">
      <div className="container auth-container">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} />
          Back to Student Portal
        </Link>

        <div className="auth-card">
          <div className="auth-header">
            <img
              src="/kct-logo.jpg"
              alt="Kumaraguru College of Technology Official Logo"
              className="auth-logo"
            />
            <div className="auth-badge">
              <ShieldCheck size={14} />
              Admin Portal
            </div>
            <h1>CampusFind Admin Login</h1>
            <p>Sign in to manage lost &amp; found reports, update statuses, and verify returns.</p>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="admin-email">Admin Email</label>
              <div className="input-icon-wrap">
                <Mail size={16} className="input-icon" />
                <input
                  id="admin-email"
                  type="email"
                  placeholder="admin@kct.ac.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="admin-password">Password</label>
              <div className="input-icon-wrap">
                <Lock size={16} className="input-icon" />
                <input
                  id="admin-password"
                  type="password"
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={submitting}>
              <ShieldCheck size={18} />
              {submitting ? 'Signing in...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <p className="auth-note">
            Credentials are configured securely via <code>ADMIN_EMAIL</code> and{' '}
            <code>ADMIN_PASSWORD</code> in <code>server/.env</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
