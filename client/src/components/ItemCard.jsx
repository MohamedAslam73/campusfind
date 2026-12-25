import { Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Tag,
  User,
  GraduationCap,
  Phone,
  Mail,
  CheckCircle2,
  RotateCcw,
  Pencil,
  Trash2,
  Eye,
} from 'lucide-react';
import { formatDate } from '../constants/categories';

export default function ItemCard({
  item,
  onView,
  onToggleStatus,
  onDelete,
  showActions = true,
  updatingId = null,
}) {
  const isLost = item.type === 'Lost';
  const isReturned = item.status === 'Returned';
  const isBusy = updatingId === item._id;

  return (
    <article className={`item-card ${isReturned ? 'item-card-returned' : ''}`}>
      <div className="item-card-header">
        <span className={`badge ${isLost ? 'badge-lost' : 'badge-found'}`}>
          {item.type}
        </span>
        <span className={`badge ${isReturned ? 'badge-returned' : 'badge-open'}`}>
          {item.status}
        </span>
      </div>

      <div className="item-card-body">
        <h3 className="item-card-title">{item.itemName}</h3>

        <div className="item-category-chip">
          <Tag size={13} />
          <span>{item.category}</span>
        </div>

        <p className="item-card-desc">{item.description}</p>

        <dl className="item-meta-list">
          <div>
            <dt>
              <MapPin size={14} />
              <span className="sr-only">Location</span>
            </dt>
            <dd>{item.location}</dd>
          </div>
          <div>
            <dt>
              <Calendar size={14} />
              <span className="sr-only">Date</span>
            </dt>
            <dd>{formatDate(item.date)}</dd>
          </div>
          <div>
            <dt>
              <User size={14} />
              <span className="sr-only">Student</span>
            </dt>
            <dd className="item-contact">
              {item.studentName}
              {item.rollNo ? ` • ${item.rollNo}` : ''}
            </dd>
          </div>
          {(item.department || item.year) && (
            <div>
              <dt>
                <GraduationCap size={14} />
                <span className="sr-only">Department and Year</span>
              </dt>
              <dd>
                {[item.department, item.year].filter(Boolean).join(' • ')}
              </dd>
            </div>
          )}
          {item.phone && (
            <div>
              <dt>
                <Phone size={14} />
                <span className="sr-only">Phone</span>
              </dt>
              <dd>
                <a href={`tel:${item.phone}`} className="contact-link">
                  {item.phone}
                </a>
              </dd>
            </div>
          )}
          {item.email && (
            <div>
              <dt>
                <Mail size={14} />
                <span className="sr-only">Email</span>
              </dt>
              <dd>
                <a href={`mailto:${item.email}`} className="contact-link">
                  {item.email}
                </a>
              </dd>
            </div>
          )}
        </dl>
      </div>

      <div className="item-card-footer">
        {onView && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onView(item)}>
            <Eye size={15} />
            Details
          </button>
        )}

        {showActions && (
          <div className="item-card-actions">
            {onToggleStatus && (
              <button
                type="button"
                className={`btn btn-sm ${isReturned ? 'btn-secondary' : 'btn-success'}`}
                onClick={() => onToggleStatus(item)}
                disabled={isBusy}
                title={isReturned ? 'Reopen this report' : 'Mark item as Returned'}
              >
                {isReturned ? <RotateCcw size={14} /> : <CheckCircle2 size={14} />}
                {isBusy ? 'Saving...' : isReturned ? 'Reopen' : 'Mark Returned'}
              </button>
            )}

            <Link
              to={`/edit/${item._id}`}
              className="icon-btn icon-btn-edit"
              title="Edit report"
              aria-label={`Edit ${item.itemName}`}
            >
              <Pencil size={15} />
            </Link>

            {onDelete && (
              <button
                type="button"
                className="icon-btn icon-btn-delete"
                onClick={() => onDelete(item)}
                title="Delete report"
                aria-label={`Delete ${item.itemName}`}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
