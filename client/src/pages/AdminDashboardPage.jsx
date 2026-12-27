import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  ClipboardList,
  Clock,
  CheckCircle2,
  SearchX,
  Search,
  SlidersHorizontal,
  RotateCcw,
  Eye,
  Pencil,
  Trash2,
  LogOut,
  Plus,
  AlertCircle,
  RefreshCw,
  FileSpreadsheet,
  Image as ImageIcon,
} from 'lucide-react';
import {
  fetchItems,
  fetchItemStats,
  updateItemStatus,
  linkRelatedReport,
  retryItemNotifications,
  deleteItem,
  exportReportsExcel,
  extractErrorMessage,
} from '../api/itemApi';
import {
  ITEM_CATEGORIES,
  formatDate,
  LOST_TRACKING_STATUSES,
  FOUND_TRACKING_STATUSES,
} from '../constants/categories';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import ItemDetailModal from '../components/ItemDetailModal';
import ImagePreviewModal from '../components/ImagePreviewModal';
import ConfirmModal from '../components/ConfirmModal';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

export default function AdminDashboardPage() {
  const { admin, isAdmin, checkingAuth, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalReports: 0,
    openItems: 0,
    returnedItems: 0,
    lostItems: 0,
    foundItems: 0,
  });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('latest');

  const [selectedItem, setSelectedItem] = useState(null);
  const [previewImageItem, setPreviewImageItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [retryingId, setRetryingId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exportingType, setExportingType] = useState('');
  const dashboardRequestRef = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadData = useCallback(async () => {
    dashboardRequestRef.current?.abort();
    if (!isAdmin) return;
    const controller = new AbortController();
    dashboardRequestRef.current = controller;
    setLoading(true);
    setError('');
    try {
      const params = { sort: sortOrder };
      if (debouncedSearch) params.search = debouncedSearch;
      if (typeFilter) params.type = typeFilter;
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;

      const [statsRes, itemsRes] = await Promise.all([
        fetchItemStats({ signal: controller.signal }),
        fetchItems(params, { signal: controller.signal }),
      ]);
      if (!controller.signal.aborted) {
        setStats(statsRes.data);
        setItems(itemsRes.data);
      }
    } catch (err) {
      if (!controller.signal.aborted) setError(extractErrorMessage(err));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [isAdmin, debouncedSearch, typeFilter, categoryFilter, statusFilter, sortOrder]);

  useEffect(() => {
    loadData();
    return () => dashboardRequestRef.current?.abort();
  }, [loadData]);

  if (checkingAuth) {
    return (
      <div className="container page-content">
        <Loader label="Checking admin session..." />
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleExport = async (type) => {
    setExportingType(type);
    try {
      const filename = await exportReportsExcel(type);
      showToast(`Downloaded ${filename}`, 'success');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/admin/login');
      }
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setExportingType('');
    }
  };

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'Returned' ? 'Open' : 'Returned';
    setUpdatingId(item._id);
    try {
      const res = await updateItemStatus(item._id, nextStatus);
      showToast(res.message, 'success');
      if (selectedItem?._id === item._id) setSelectedItem(res.data);
      await loadData();
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/admin/login');
      }
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdateTracking = async (item, trackingStatus) => {
    setUpdatingId(item._id);
    try {
      const res = await updateItemStatus(item._id, { trackingStatus });
      showToast(res.message, 'success');
      if (selectedItem?._id === item._id) setSelectedItem(res.data);
      await loadData();
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/admin/login');
      }
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleLinkReport = async (item, linkedItemId) => {
    setUpdatingId(item._id);
    try {
      const res = await linkRelatedReport(item._id, linkedItemId);
      showToast(res.message, 'success');
      if (selectedItem?._id === item._id) setSelectedItem(res.data);
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRetryNotifications = async (item) => {
    setRetryingId(item._id);
    try {
      const res = await retryItemNotifications(item._id);
      showToast(res.message, 'info');
      if (selectedItem?._id === item._id) setSelectedItem(res.data);
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setRetryingId(null);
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
      await loadData();
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/admin/login');
      }
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Signed out of Admin Portal.', 'info');
    navigate('/');
  };

  const hasFilters = Boolean(
    searchInput || typeFilter || categoryFilter || statusFilter || sortOrder !== 'latest'
  );

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setTypeFilter('');
    setCategoryFilter('');
    setStatusFilter('');
    setSortOrder('latest');
  };

  return (
    <div className="page-wrapper">
      <div className="page-header admin-page-header">
        <div className="container page-header-inner">
          <div>
            <div className="admin-eyebrow">
              <ShieldCheck size={15} />
              Admin Management Portal
            </div>
            <h1 className="page-title">CampusFind Dashboard</h1>
            <p className="page-subtitle">
              Signed in as <strong>{admin?.email}</strong> — review, export, edit, mark returned,
              or delete KCT lost &amp; found reports.
            </p>
          </div>
          <div className="page-header-actions">
            <Link to="/report-lost" className="btn btn-secondary">
              <Plus size={16} />
              Add Report
            </Link>
            <button type="button" className="btn btn-danger-outline" onClick={handleLogout}>
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="container page-content admin-content">
        <div className="stats-grid admin-stats-grid">
          <StatCard
            label="Total Reports"
            value={loading ? '—' : stats.totalReports}
            icon={ClipboardList}
            variant="navy"
          />
          <StatCard
            label="Open Reports"
            value={loading ? '—' : stats.openItems}
            icon={Clock}
            variant="blue"
          />
          <StatCard
            label="Returned Items"
            value={loading ? '—' : stats.returnedItems}
            icon={CheckCircle2}
            variant="teal"
          />
          <StatCard
            label="Lost / Found"
            value={loading ? '—' : `${stats.lostItems} / ${stats.foundItems}`}
            icon={SearchX}
            variant="rose"
          />
        </div>

        {/* Excel Export Bar */}
        <section className="export-bar" aria-label="Export reports to Excel">
          <div className="export-bar-info">
            <FileSpreadsheet size={20} className="export-bar-icon" />
            <div>
              <strong>Export Reports to Excel (.xlsx)</strong>
              <p>Download formatted spreadsheets of CampusFind reports.</p>
            </div>
          </div>
          <div className="export-bar-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={Boolean(exportingType)}
              onClick={() => handleExport('all')}
            >
              <FileSpreadsheet size={15} />
              {exportingType === 'all' ? 'Exporting...' : 'Export All Reports'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={Boolean(exportingType)}
              onClick={() => handleExport('Lost')}
            >
              <FileSpreadsheet size={15} />
              {exportingType === 'Lost' ? 'Exporting...' : 'Export Lost Reports'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={Boolean(exportingType)}
              onClick={() => handleExport('Found')}
            >
              <FileSpreadsheet size={15} />
              {exportingType === 'Found' ? 'Exporting...' : 'Export Found Reports'}
            </button>
          </div>
        </section>

        <section className="filter-bar" aria-label="Filter admin reports">
          <div className="search-field">
            <Search size={18} className="search-icon" />
            <input
              type="search"
              placeholder="Search item, location, student, roll no, or dept..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <div className="filter-controls">
            <div className="filter-select-wrap">
              <SlidersHorizontal size={15} />
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="">All Types</option>
                <option value="Lost">Lost</option>
                <option value="Found">Found</option>
              </select>
            </div>

            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All Categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="Returned">Returned</option>
            </select>

            <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
              <option value="latest">Latest First</option>
              <option value="oldest">Oldest First</option>
            </select>

            {hasFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
                <RotateCcw size={15} />
                Reset
              </button>
            )}
          </div>
        </section>

        {loading ? (
          <Loader label="Loading reports for admin review..." />
        ) : error ? (
          <div className="error-banner" role="alert">
            <AlertCircle size={20} />
            <div>
              <strong>Could not load admin dashboard</strong>
              <p>{error}</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadData}>
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No matching reports' : 'Database has no reports yet'}
            description={
              hasFilters
                ? 'Try resetting your filters to see all submissions.'
                : 'New student Lost and Found reports will appear here for management.'
            }
            action={
              hasFilters ? (
                <button type="button" className="btn btn-primary" onClick={resetFilters}>
                  Reset Filters
                </button>
              ) : null
            }
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Tracking &amp; Emails</th>
                  <th>Location &amp; Date</th>
                  <th>Student Details</th>
                  <th>Contact</th>
                  <th>Image</th>
                  <th className="th-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isLost = item.type === 'Lost';
                  const isReturned = item.status === 'Returned';
                  const isBusy = updatingId === item._id;
                  const isRetrying = retryingId === item._id;
                  const trackingOptions = isLost
                    ? LOST_TRACKING_STATUSES
                    : FOUND_TRACKING_STATUSES;
                  const currentTracking =
                    item.trackingStatus ||
                    (isReturned ? 'Returned Successfully' : isLost ? 'Searching' : 'Found');
                  const notif = item.notifications || {};
                  const subStatus =
                    notif.submissionReceipt?.status || item.confirmationEmailStatus || 'pending';
                  const returnKey = isLost ? 'ownerReturnReceipt' : 'finderReturnReceipt';
                  const returnNotifStatus = notif[returnKey]?.status || 'not_applicable';
                  const canRetry =
                    subStatus === 'failed' ||
                    subStatus === 'pending' ||
                    (currentTracking === 'Returned Successfully' &&
                      (returnNotifStatus === 'failed' || returnNotifStatus === 'pending'));

                  return (
                    <tr key={item._id}>
                      <td>
                        <div className="table-item-name">{item.itemName}</div>
                        <div className="table-sub">
                          <span className={`badge ${isLost ? 'badge-lost' : 'badge-found'}`}>
                            {item.type}
                          </span>{' '}
                          {item.category}
                        </div>
                      </td>
                      <td>
                        <select
                          className="tracking-select"
                          aria-label={`Tracking status for ${item.itemName}`}
                          value={currentTracking}
                          disabled={isBusy}
                          onChange={(e) => handleUpdateTracking(item, e.target.value)}
                        >
                          {trackingOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        <div className="notif-list">
                          <span className={`notif-pill notif-${subStatus}`}>
                            Receipt: {subStatus}
                          </span>
                          {returnNotifStatus !== 'not_applicable' && (
                            <span className={`notif-pill notif-${returnNotifStatus}`}>
                              Return: {returnNotifStatus}
                            </span>
                          )}
                          {canRetry && (
                            <button
                              type="button"
                              className="btn-link-retry"
                              disabled={isRetrying}
                              onClick={() => handleRetryNotifications(item)}
                            >
                              {isRetrying ? 'Retrying...' : 'Retry'}
                            </button>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="table-primary">{item.location}</div>
                        <div className="table-sub">{formatDate(item.date)}</div>
                      </td>
                      <td>
                        <div className="table-primary">
                          {item.studentName}
                          {item.rollNo ? ` (${item.rollNo})` : ''}
                        </div>
                        <div className="table-sub">
                          {[item.department, item.year].filter(Boolean).join(' • ') || '—'}
                        </div>
                      </td>
                      <td>
                        <div className="table-sub">
                          {item.phone ? (
                            <a href={`tel:${item.phone}`} className="contact-link">
                              {item.phone}
                            </a>
                          ) : (
                            '—'
                          )}
                        </div>
                        <div className="table-sub">
                          {item.email ? (
                            <a href={`mailto:${item.email}`} className="contact-link">
                              {item.email}
                            </a>
                          ) : (
                            '—'
                          )}
                        </div>
                      </td>
                      <td>
                        {item.hasImage ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setPreviewImageItem(item)}
                          >
                            <ImageIcon size={14} />
                            View Image
                          </button>
                        ) : (
                          <span className="no-image-text">No Image Available</span>
                        )}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="View Details"
                            onClick={() => setSelectedItem(item)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${isReturned ? 'btn-secondary' : 'btn-success'}`}
                            disabled={isBusy}
                            onClick={() => handleToggleStatus(item)}
                          >
                            {isReturned ? <RotateCcw size={13} /> : <CheckCircle2 size={13} />}
                            {isBusy ? '...' : isReturned ? 'Reopen' : 'Return'}
                          </button>
                          <Link
                            to={`/edit/${item._id}`}
                            className="icon-btn icon-btn-edit"
                            title="Edit Report"
                          >
                            <Pencil size={15} />
                          </Link>
                          <button
                            type="button"
                            className="icon-btn icon-btn-delete"
                            title="Delete Report"
                            onClick={() => setItemToDelete(item)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ItemDetailModal
        item={selectedItem}
        allItems={items}
        onClose={() => setSelectedItem(null)}
        onToggleStatus={handleToggleStatus}
        onUpdateTracking={handleUpdateTracking}
        onLinkReport={handleLinkReport}
        onRetryNotifications={handleRetryNotifications}
        onDelete={setItemToDelete}
        onOpenImagePreview={(item) => setPreviewImageItem(item)}
        updatingId={updatingId}
        retryingId={retryingId}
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
            ? `Permanently delete "${itemToDelete.itemName}" reported by ${itemToDelete.studentName}? This cannot be undone.`
            : ''
        }
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setItemToDelete(null)}
      />
    </div>
  );
}
