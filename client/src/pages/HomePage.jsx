import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  SearchX,
  PackageCheck,
  CheckCircle2,
  ArrowRight,
  PlusCircle,
  Search,
  Handshake,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import {
  fetchItems,
  fetchItemStats,
  updateItemStatus,
  deleteItem,
  extractErrorMessage,
} from '../api/itemApi';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import ItemCard from '../components/ItemCard';
import ItemDetailModal from '../components/ItemDetailModal';
import ImagePreviewModal from '../components/ImagePreviewModal';
import ConfirmModal from '../components/ConfirmModal';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

export default function HomePage() {
  const { showToast } = useToast();
  const { isAdmin } = useAuth();
  const [stats, setStats] = useState({
    totalReports: 0,
    lostItems: 0,
    foundItems: 0,
    returnedItems: 0,
  });
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [previewImageItem, setPreviewImageItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const statsRes = await fetchItemStats();
      setStats(statsRes.data);

      if (isAdmin) {
        const itemsRes = await fetchItems({ sort: 'latest', limit: 6 });
        setRecentItems(itemsRes.data);
      } else {
        setRecentItems([]);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'Returned' ? 'Open' : 'Returned';
    setUpdatingId(item._id);
    try {
      const res = await updateItemStatus(item._id, nextStatus);
      showToast(res.message, 'success');
      if (selectedItem?._id === item._id) setSelectedItem(res.data);
      await loadDashboard();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    setDeleting(true);
    try {
      const res = await deleteItem(itemToDelete._id);
      showToast(res.message, 'success');
      if (selectedItem?._id === itemToDelete._id) setSelectedItem(null);
      if (previewImageItem?._id === itemToDelete._id) setPreviewImageItem(null);
      setItemToDelete(null);
      await loadDashboard();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="home-page">
      {/* Hero section inspired by KCT PULSE visual clarity & KCT official navy crest */}
      <section className="hero">
        <div className="hero-glow hero-glow-blue" aria-hidden="true" />
        <div className="hero-glow hero-glow-teal" aria-hidden="true" />
        <div className="hero-grid-overlay" aria-hidden="true" />

        <div className="container hero-content">
          <div className="hero-pill">
            <img
              src="/kct-logo.jpg"
              alt="KCT Emblem"
              className="hero-pill-logo"
            />
            <span>Built for Kumaraguru College of Technology</span>
          </div>

          <h1 className="hero-title">
            Welcome to <span className="hero-gradient-text">CampusFind</span>
          </h1>

          <div className="hero-actions">
            <Link to="/report-lost" className="btn btn-hero-lost btn-lg">
              <SearchX size={19} />
              Report Lost Item
            </Link>
            <Link to="/report-found" className="btn btn-hero-found btn-lg">
              <PackageCheck size={19} />
              Report Found Item
            </Link>
          </div>
        </div>
      </section>

      {/* Real-time MongoDB Statistics */}
      <section className="stats-section">
        <div className="container">
          <div className="stats-grid">
            <StatCard
              label="Total Reports"
              value={loading ? '—' : stats.totalReports}
              icon={ClipboardList}
              variant="navy"
              hint="All campus submissions"
            />
            <StatCard
              label="Lost Items"
              value={loading ? '—' : stats.lostItems}
              icon={SearchX}
              variant="rose"
              hint="Reported missing"
            />
            <StatCard
              label="Found Items"
              value={loading ? '—' : stats.foundItems}
              icon={PackageCheck}
              variant="blue"
              hint="Waiting to be claimed"
            />
            <StatCard
              label="Returned Items"
              value={loading ? '—' : stats.returnedItems}
              icon={CheckCircle2}
              variant="teal"
              hint="Reunited with owners"
            />
          </div>
        </div>
      </section>

      {/* Admin-only Recent Reports OR Student Privacy Notice */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">
                {isAdmin ? 'Admin Live Feed' : 'Student Privacy Protected'}
              </span>
              <h2 className="section-title">
                {isAdmin ? 'Recently Reported Items' : 'Private Report Review'}
              </h2>
              <p className="section-subtitle">
                {isAdmin
                  ? 'Latest lost and found submissions fetched directly from the CampusFind database.'
                  : 'Submitted reports and student contact details are visible only to authenticated KCT admins.'}
              </p>
            </div>
            <Link to={isAdmin ? '/admin' : '/admin/login'} className="btn btn-secondary">
              {isAdmin ? 'Open Admin Dashboard' : 'Admin Login'}
              <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <Loader label="Loading campus statistics..." />
          ) : error ? (
            <div className="error-banner" role="alert">
              <AlertCircle size={20} />
              <div>
                <strong>Could not load campus statistics</strong>
                <p>{error}</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadDashboard}>
                <RefreshCw size={15} />
                Retry
              </button>
            </div>
          ) : !isAdmin ? (
            <EmptyState
              icon={Lock}
              title="Student Reports Are Private"
              description="To protect student privacy, individual reports, names, phone numbers, and email addresses are never shown publicly. Submit your report above and our admin team will review it."
              action={
                <div className="empty-btn-row">
                  <Link to="/report-lost" className="btn btn-lost">
                    Report Lost Item
                  </Link>
                  <Link to="/report-found" className="btn btn-found">
                    Report Found Item
                  </Link>
                  <Link to="/admin/login" className="btn btn-secondary">
                    <ShieldCheck size={16} />
                    Admin Login
                  </Link>
                </div>
              }
            />
          ) : recentItems.length === 0 ? (
            <EmptyState
              title="No reports yet"
              description="No lost or found items have been submitted yet."
              action={
                <div className="empty-btn-row">
                  <Link to="/report-lost" className="btn btn-lost">
                    Report Lost Item
                  </Link>
                  <Link to="/report-found" className="btn btn-found">
                    Report Found Item
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="items-grid">
              {recentItems.map((item) => (
                <ItemCard
                  key={item._id}
                  item={item}
                  onView={setSelectedItem}
                  showActions={isAdmin}
                  onToggleStatus={handleToggleStatus}
                  onDelete={setItemToDelete}
                  updatingId={updatingId}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="section section-soft">
        <div className="container">
          <div className="section-center-header">
            <span className="section-eyebrow">Simple 3-Step Process</span>
            <h2 className="section-title">How CampusFind Works</h2>
            <p className="section-subtitle">
              Replacing scattered WhatsApp messages with one secure, centralized portal for KCT.
            </p>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-num">01</div>
              <div className="step-icon">
                <PlusCircle size={24} />
              </div>
              <h3>Submit a Report</h3>
              <p>
                Post details about a lost or found item including category, campus location, date,
                optional photo, and your contact info.
              </p>
            </div>

            <div className="step-card">
              <div className="step-num">02</div>
              <div className="step-icon">
                <Search size={24} />
              </div>
              <h3>Instant Confirmation</h3>
              <p>
                Receive an automatic email confirmation with your Report ID while your submission
                is reviewed privately by the admin team.
              </p>
            </div>

            <div className="step-card">
              <div className="step-num">03</div>
              <div className="step-icon">
                <Handshake size={24} />
              </div>
              <h3>Verify &amp; Return</h3>
              <p>
                The KCT CampusFind admin team matches reports, contacts the student, and marks the
                report as Returned once recovered.
              </p>
            </div>
          </div>
        </div>
      </section>

      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        showAdminActions={isAdmin}
        onToggleStatus={isAdmin ? handleToggleStatus : undefined}
        onDelete={isAdmin ? setItemToDelete : undefined}
        onOpenImagePreview={(item) => setPreviewImageItem(item)}
        updatingId={updatingId}
      />

      <ImagePreviewModal
        item={previewImageItem}
        onClose={() => setPreviewImageItem(null)}
      />

      <ConfirmModal
        isOpen={Boolean(itemToDelete)}
        title="Delete Item Report?"
        message={
          itemToDelete
            ? `Are you sure you want to permanently delete "${itemToDelete.itemName}"? This action cannot be undone.`
            : ''
        }
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setItemToDelete(null)}
      />
    </div>
  );
}
