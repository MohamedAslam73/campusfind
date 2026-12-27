import { MapPin, Calendar, Tag, Image as ImageIcon } from 'lucide-react';
import { formatDate } from '../constants/categories';
import { getPublicItemImageUrl } from '../api/itemApi';

/**
 * Privacy-safe card shown to students (public users).
 * Displays ONLY the item image (if uploaded), item name, category, type, location, date & tracking status.
 * NEVER displays student name, roll number, department, year, phone number, or email ID.
 */
export default function PublicItemCard({ item }) {
  const isLost = item.type === 'Lost';
  const isReturned = item.status === 'Returned' || item.trackingStatus === 'Returned Successfully';
  const statusLabel = item.trackingStatus || (isReturned ? 'Returned Successfully' : isLost ? 'Searching' : 'Found');

  return (
    <article className={`item-card public-item-card ${isReturned ? 'item-card-returned' : ''}`}>
      <div className="public-item-image-wrap">
        {item.hasImage ? (
          <img
            src={getPublicItemImageUrl(item._id)}
            alt={item.itemName}
            className="public-item-image"
            loading="lazy"
          />
        ) : (
          <div className="public-item-no-image">
            <ImageIcon size={26} />
            <span>No Image Available</span>
          </div>
        )}
      </div>

      <div className="item-card-header">
        <span className={`badge ${isLost ? 'badge-lost' : 'badge-found'}`}>
          {item.type}
        </span>
        <span className={`badge ${isReturned ? 'badge-returned' : 'badge-open'}`}>
          {statusLabel}
        </span>
      </div>

      <div className="item-card-body">
        <h3 className="item-card-title">{item.itemName}</h3>

        <div className="item-category-chip">
          <Tag size={13} />
          <span>{item.category}</span>
        </div>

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
        </dl>
      </div>
    </article>
  );
}
