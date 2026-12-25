import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  AlertCircle,
  RefreshCw,
  Plus,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {
  fetchItems,
  updateItemStatus,
  deleteItem,
  extractErrorMessage,
} from '../api/itemApi';
import { ITEM_CATEGORIES } from '../constants/categories';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import ItemCard from '../components/ItemCard';
import ItemDetailModal from '../components/ItemDetailModal';
import ImagePreviewModal from '../components/ImagePreviewModal';
import ConfirmModal from '../components/ConfirmModal';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

export default function BrowsePage() {
  const { showToast } = useToast();
  const { isAdmin, checkingAuth } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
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
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadItems = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const params = { sort: sortOrder };
      if (debouncedSearch) params.search = debouncedSearch;
      if (typeFilter) params.type = typeFilter;
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await fetchItems(params);
      setItems(res.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, debouncedSearch, typeFilter, categoryFilter, statusFilter, sortOrder]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const hasActiveFilters = Boolean(
    searchInput || typeFilter || categoryFilter || statusFilter || sortOrder !== 'latest'
  );

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setTypeFilter('');
    setCategoryFilter('');
    setStatusFilter('');
    setSortOrder('latest');
  };

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'Returned' ? 'Open' : 'Returned';
    setUpdatingId(item._id);
    try {
      const res = await updateItemStatus(item._id, nextStatus);
      showToast(res.message, 'success');
      if (selectedItem?._id === item._id) setSelectedItem(res.data);
      await loadItems();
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
      await loadItems();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="container page-header-inner">
          <div>
            <span className="section-eyebrow">KCT Campus Directory</span>
            <h1 className="page-title">Browse Lost &amp; Found Items</h1>
            <p className="page-subtitle">
              {isAdmin
                ? 'Search, filter, update, or mark reported campus belongings as returned.'
                : 'Student reports are protected and accessible only to authenticated KCT admins.'}
            </p>
          </div>
          <div className="page-header-actions">
            <Link to="/report-lost" className="btn btn-lost">
              <Plus size={16} />
              Report Lost
            </Link>
            <Link to="/report-found" className="btn btn-found">
              <Plus size={16} />
              Report Found
            </Link>
          </div>
        </div>
      </div>

      <div className="container page-content">
        {checkingAuth ? (
          <Loader label="Checking access..." />
        ) : !isAdmin ? (
          <EmptyState
            icon={Lock}
            title="Admin Access Required to View Reports"
            description="To protect student privacy, reported items and student contact details (name, phone number, and email) are restricted to authenticated CampusFind admins."
            action={
              <div className="empty-btn-row">
                <Link to="/admin/login" className="btn btn-primary">
                  <ShieldCheck size={16} />
                  Admin Login
                </Link>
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
          <>
            <section className="filter-bar" aria-label="Search and filter items">
              <div className="search-field">
                <Search size={18} className="search-icon" />
                <input
                  type="search"
                  placeholder="Search by item name, location, roll no, or department..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  aria-label="Search items"
                />
              </div>

              <div className="filter-controls">
                <div className="filter-select-wrap">
                  <SlidersHorizontal size={15} />
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    aria-label="Filter by Lost or Found"
                  >
                    <option value="">All Types</option>
                    <option value="Lost">Lost</option>
                    <option value="Found">Found</option>
                  </select>
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                >
                  <option value="">All Categories</option>
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by status"
                >
                  <option value="">All Statuses</option>
                  <option value="Open">Open</option>
                  <option value="Returned">Returned</option>
                </select>

                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  aria-label="Sort reports"
                >
                  <option value="latest">Latest First</option>
                  <option value="oldest">Oldest First</option>
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleResetFilters}
                  >
                    <RotateCcw size={15} />
                    Reset
                  </button>
                )}
              </div>
            </section>

            {!loading && !error && (
              <p className="results-count">
                Showing <strong>{items.length}</strong> {items.length === 1 ? 'report' : 'reports'}
                {hasActiveFilters ? ' matching your filters' : ''}
              </p>
            )}

            {loading ? (
              <Loader label="Loading reported items..." />
            ) : error ? (
              <div className="error-banner" role="alert">
                <AlertCircle size={20} />
                <div>
                  <strong>Unable to load items</strong>
                  <p>{error}</p>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={loadItems}>
                  <RefreshCw size={15} />
                  Retry
                </button>
              </div>
            ) : items.length === 0 ? (
              <EmptyState
                title={hasActiveFilters ? 'No matching items found' : 'No items reported yet'}
                description={
                  hasActiveFilters
                    ? 'Try clearing your search or adjusting the filters above.'
                    : 'Once students submit Lost or Found reports, they will appear here.'
                }
                action={
                  hasActiveFilters ? (
                    <button type="button" className="btn btn-primary" onClick={handleResetFilters}>
                      Clear All Filters
                    </button>
                  ) : null
                }
              />
            ) : (
              <div className="items-grid">
                {items.map((item) => (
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
          </>
        )}
      </div>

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
