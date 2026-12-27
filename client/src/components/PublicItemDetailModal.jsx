import { X, MapPin, Calendar, Tag, Image as ImageIcon } from 'lucide-react';
import { formatDate } from '../constants/categories';
import { getPublicItemImageUrl } from '../api/itemApi';
import TrackingTimeline from './TrackingTimeline';

/**
 * Privacy-safe detail modal for students (public users).
 * Shows ONLY uploaded image, item name, type, category, location, date, and real tracking timeline.
 * NEVER exposes student name, roll number, department, year, phone number, email ID, or description.
 */
export default function PublicItemDetailModal({ item, onClose }) {
  if (!item) return null;

  const isLost = item.type === 'Lost';
  const isReturned =
    item.status === 'Returned' || item.trackingStatus === 'Returned Successfully';
  const isNotReturned = item.trackingStatus === 'Not Returned';
  const statusLabel =
    item.trackingStatus ||
    (isReturned ? 'Returned Successfully' : isLost ? 'Searching' : 'Found');

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="public-detail-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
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
          <span
            className={`badge ${
              isReturned
                ? 'badge-returned'
                : isNotReturned
                  ? 'badge-lost'
                  : 'badge-open'
            }`}
          >
            {statusLabel}
          </span>
          <span className="item-category-chip">
            <Tag size={13} />
            {item.category}
          </span>
        </div>

        <h2 id="public-detail-title" className="detail-title">
          {item.itemName}
        </h2>

        <div className="public-modal-image-wrap">
          {item.hasImage ? (
            <img
              src={getPublicItemImageUrl(item._id)}
              alt={item.itemName}
              className="public-modal-image"
            />
          ) : (
            <div className="public-item-no-image public-modal-no-image">
              <ImageIcon size={28} />
              <span>No Image Available</span>
            </div>
          )}
        </div>

        <div className="detail-section-label">Public Item Information</div>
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
        </div>

        <div className="detail-section-label">Tracking Timeline</div>
        <div className="detail-box detail-box-full">
          <TrackingTimeline
            type={item.type}
            trackingStatus={item.trackingStatus}
            status={item.status}
          />
        </div>

        <p className="public-privacy-note">
          Student personal details (name, roll number, phone number, and email) are kept private
          and visible only to authenticated KCT admins.
        </p>
      </div>
    </div>
  );
}
