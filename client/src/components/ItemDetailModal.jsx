import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  MapPin,
  Calendar,
  Tag,
  User,
  Hash,
  GraduationCap,
  Phone,
  Mail,
  Clock,
  CheckCircle2,
  RotateCcw,
  Pencil,
  Trash2,
  Image as ImageIcon,
  MailCheck,
  RefreshCw,
  Link2,
} from 'lucide-react';
import {
  formatDate,
  LOST_TRACKING_STATUSES,
  FOUND_TRACKING_STATUSES,
} from '../constants/categories';
import { fetchItemImageBlobUrl } from '../api/itemApi';

export default function ItemDetailModal({
  item,
  allItems = [],
  onClose,
  onToggleStatus,
  onUpdateTracking,
  onLinkReport,
  onRetryNotifications,
  onDelete,
  updatingId = null,
  retryingId = null,
  showAdminActions = true,
  onOpenImagePreview,
}) {
  const [imageUrl, setImageUrl] = useState('');
  const [loadingImage, setLoadingImage] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl = '';
    const controller = new AbortController();

    async function loadImage() {
      setImageUrl('');
      if (!item?.hasImage) {
        setLoadingImage(false);
        return;
      }
      setLoadingImage(true);
      try {
        createdUrl = await fetchItemImageBlobUrl(item._id, { signal: controller.signal });
        if (active) {
          setImageUrl(createdUrl);
        } else {
          URL.revokeObjectURL(createdUrl);
          createdUrl = '';
        }
      } catch {
        if (active) setImageUrl('');
      } finally {
        if (active) setLoadingImage(false);
      }
    }

    loadImage();
    return () => {
      active = false;
      controller.abort();
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [item]);

  if (!item) return null;

  const isLost = item.type === 'Lost';
  const isReturned = item.status === 'Returned';
  const isBusy = updatingId === item._id;
  const isRetrying = retryingId === item._id;
  const trackingOptions = isLost ? LOST_TRACKING_STATUSES : FOUND_TRACKING_STATUSES;
  const currentTracking =
    item.trackingStatus || (isReturned ? 'Returned Successfully' : isLost ? 'Searching' : 'Found');
  const oppositeTypeItems = allItems.filter((candidate) => candidate.type !== item.type);
  const notif = item.notifications || {};
  const subStatus = notif.submissionReceipt?.status || item.confirmationEmailStatus || 'pending';
  const returnKey = isLost ? 'ownerReturnReceipt' : 'finderReturnReceipt';
  const returnNotifStatus = notif[returnKey]?.status || 'not_applicable';
  const canRetry =
    subStatus === 'failed' ||
    subStatus === 'pending' ||
    (currentTracking === 'Returned Successfully' &&
      (returnNotifStatus === 'failed' || returnNotifStatus === 'pending'));

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="detail-title">
      <div className="modal-card">
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close item details"
        >
          <X size={18} />
        </button>

        <div className="detail-badges">
          <span className={`badge ${isLost ? 'badge-lost' : 'badge-found'}`}>
            {item.type} Item
          </span>
          <span className={`badge ${isReturned ? 'badge-returned' : 'badge-open'}`}>
            {currentTracking}
          </span>
          <span className="item-category-chip">
            <Tag size={13} />
            {item.category}
          </span>
        </div>

        <h2 id="detail-title" className="detail-title">
          {item.itemName}
        </h2>

        <p className="detail-desc">{item.description}</p>

        <div className="detail-section-label">Uploaded Image</div>
        <div className="detail-image-box">
          {!item.hasImage ? (
            <div className="no-image-placeholder">
              <ImageIcon size={18} />
              <span>No Image Available</span>
            </div>
          ) : loadingImage ? (
            <p className="field-hint">Loading image...</p>
          ) : imageUrl ? (
            <button
              type="button"
              className="detail-image-btn"
              onClick={() => onOpenImagePreview?.(item)}
              title="Click to enlarge image"
            >
              <img src={imageUrl} alt={item.itemName} className="detail-image-thumb" />
              <span>Click image to enlarge</span>
            </button>
          ) : (
            <div className="no-image-placeholder">
              <ImageIcon size={18} />
              <span>No Image Available</span>
            </div>
          )}
        </div>

        <div className="detail-section-label">Item Information</div>
        <div className="detail-grid">
          <div className="detail-box">
            <span className="detail-box-label">
              <MapPin size={14} /> Location
            </span>
            <p>{item.location}</p>
          </div>
          <div className="detail-box">
            <span className="detail-box-label">
              <Calendar size={14} /> Date {isLost ? 'Lost' : 'Found'}
            </span>
            <p>{formatDate(item.date)}</p>
          </div>
          <div className="detail-box">
            <span className="detail-box-label">
              <Clock size={14} /> Reported On
            </span>
            <p>{formatDate(item.createdAt)}</p>
          </div>
          {isReturned && item.returnedAt && (
            <div className="detail-box detail-box-success">
              <span className="detail-box-label">
                <CheckCircle2 size={14} /> Marked Returned On
              </span>
              <p>{formatDate(item.returnedAt)}</p>
            </div>
          )}
        </div>

        <div className="detail-section-label">Student Contact Details</div>
        <div className="detail-grid">
          <div className="detail-box">
            <span className="detail-box-label">
              <User size={14} /> Name
            </span>
            <p>{item.studentName}</p>
          </div>
          <div className="detail-box">
            <span className="detail-box-label">
              <Hash size={14} /> Roll No
            </span>
            <p>{item.rollNo || '—'}</p>
          </div>
          <div className="detail-box">
            <span className="detail-box-label">
              <GraduationCap size={14} /> Department &amp; Year
            </span>
            <p>{[item.department, item.year].filter(Boolean).join(' • ') || '—'}</p>
          </div>
          <div className="detail-box">
            <span className="detail-box-label">
              <Phone size={14} /> Contact Number
            </span>
            <p>
              {item.phone ? (
                <a href={`tel:${item.phone}`} className="contact-link">
                  {item.phone}
                </a>
              ) : (
                '—'
              )}
            </p>
          </div>
          <div className="detail-box detail-box-full">
            <span className="detail-box-label">
              <Mail size={14} /> Email ID
            </span>
            <p>
              {item.email ? (
                <a href={`mailto:${item.email}`} className="contact-link">
                  {item.email}
                </a>
              ) : (
                '—'
              )}
            </p>
          </div>
        </div>

        {showAdminActions && (
          <>
            <div className="detail-section-label">Tracking, Linked Report &amp; Email Receipts</div>
            <div className="detail-admin-panel">
              {onUpdateTracking && (
                <div className="detail-admin-row">
                  <label htmlFor="detail-tracking-select">Tracking Status</label>
                  <select
                    id="detail-tracking-select"
                    className="tracking-select"
                    value={currentTracking}
                    disabled={isBusy}
                    onChange={(e) => onUpdateTracking(item, e.target.value)}
                  >
                    {trackingOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {onLinkReport && (
                <div className="detail-admin-row">
                  <label htmlFor="detail-link-select">
                    <Link2 size={13} /> Linked {isLost ? 'Found' : 'Lost'} Report
                  </label>
                  <select
                    id="detail-link-select"
                    className="tracking-select"
                    value={item.linkedItemId || ''}
                    disabled={isBusy}
                    onChange={(e) => onLinkReport(item, e.target.value || null)}
                  >
                    <option value="">None (Not Linked)</option>
                    {oppositeTypeItems.map((candidate) => (
                      <option key={candidate._id} value={candidate._id}>
                        {candidate.itemName} ({candidate.rollNo || candidate.studentName})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="notif-status-row">
                <span className={`notif-pill notif-${subStatus}`}>
                  <MailCheck size={13} />
                  Submission Receipt: {subStatus}
                </span>
                {returnNotifStatus !== 'not_applicable' && (
                  <span className={`notif-pill notif-${returnNotifStatus}`}>
                    <MailCheck size={13} />
                    {isLost ? 'Return Receipt' : 'Return Confirmation'}: {returnNotifStatus}
                  </span>
                )}
                {canRetry && onRetryNotifications && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={isRetrying}
                    onClick={() => onRetryNotifications(item)}
                  >
                    <RefreshCw size={13} />
                    {isRetrying ? 'Retrying...' : 'Retry Notification'}
                  </button>
                )}
              </div>
              {(notif.submissionReceipt?.error || notif[returnKey]?.error) && (
                <p className="notif-error-note">
                  <strong>Email error:</strong>{' '}
                  {notif.submissionReceipt?.error || notif[returnKey]?.error}
                </p>
              )}
            </div>
          </>
        )}

        {showAdminActions && (
          <div className="detail-actions">
            {onToggleStatus && (
              <button
                type="button"
                className={`btn ${isReturned ? 'btn-secondary' : 'btn-success'}`}
                onClick={() => onToggleStatus(item)}
                disabled={isBusy}
              >
                {isReturned ? <RotateCcw size={16} /> : <CheckCircle2 size={16} />}
                {isBusy ? 'Updating...' : isReturned ? 'Reopen Report' : 'Mark as Returned'}
              </button>
            )}
            <Link to={`/edit/${item._id}`} className="btn btn-secondary" onClick={onClose}>
              <Pencil size={16} />
              Edit Report
            </Link>
            {onDelete && (
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={() => onDelete(item)}
              >
                <Trash2 size={16} />
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
