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
} from 'lucide-react';
import { formatDate } from '../constants/categories';

export default function ItemDetailModal({
  item,
  onClose,
  onToggleStatus,
  onDelete,
  updatingId = null,
  showAdminActions = true,
}) {
  if (!item) return null;

  const isLost = item.type === 'Lost';
  const isReturned = item.status === 'Returned';
  const isBusy = updatingId === item._id;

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
            Status: {item.status}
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
