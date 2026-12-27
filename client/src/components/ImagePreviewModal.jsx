import { useEffect, useState } from 'react';
import { X, Image as ImageIcon } from 'lucide-react';
import { fetchItemImageBlobUrl, extractErrorMessage } from '../api/itemApi';
import Loader from './Loader';

export default function ImagePreviewModal({ item, onClose }) {
  const [imageUrl, setImageUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let createdUrl = '';
    const controller = new AbortController();

    async function load() {
      if (!item) return;
      setImageUrl('');
      setError('');

      if (!item.hasImage) {
        setError('No Image Available');
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        createdUrl = await fetchItemImageBlobUrl(item._id, { signal: controller.signal });
        if (active) {
          setImageUrl(createdUrl);
        } else {
          URL.revokeObjectURL(createdUrl);
          createdUrl = '';
        }
      } catch (err) {
        if (active && !controller.signal.aborted) setError(extractErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [item]);

  if (!item) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-preview-title"
      onClick={onClose}
    >
      <div className="modal-card modal-image-lg" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close image preview"
        >
          <X size={18} />
        </button>

        <h3 id="image-preview-title" className="image-modal-title">
          {item.itemName} — Uploaded Image
        </h3>

        {loading ? (
          <Loader label="Loading report image..." />
        ) : error || !imageUrl ? (
          <div className="no-image-placeholder no-image-lg">
            <ImageIcon size={24} />
            <span>{error || 'No Image Available'}</span>
          </div>
        ) : (
          <div className="image-modal-frame">
            <img src={imageUrl} alt={item.itemName} className="image-modal-full" />
          </div>
        )}
      </div>
    </div>
  );
}
