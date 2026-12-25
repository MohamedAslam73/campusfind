import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SearchX, PackageCheck, ArrowLeft, ShieldCheck } from 'lucide-react';
import { createItem, extractErrorMessage } from '../api/itemApi';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import ItemForm from '../components/ItemForm';

function createSubmissionKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export default function ReportPage({ type = 'Lost' }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { isAdmin } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState(null);
  const submissionKeyRef = useRef(createSubmissionKey());

  const isLost = type === 'Lost';

  const handleSubmit = async (payload, imageFile) => {
    setSubmitting(true);
    setServerErrors(null);
    try {
      const formData = new FormData();
      Object.entries({ ...payload, type }).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          formData.append(key, String(val));
        }
      });
      formData.append('idempotencyKey', submissionKeyRef.current);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await createItem(formData);
      submissionKeyRef.current = createSubmissionKey();

      showToast(res.message || `${type} item reported successfully!`, 'success');
      if (res.emailDelivery) {
        if (res.emailDelivery.sent) {
          showToast(res.emailDelivery.message, 'info', 5500);
        } else {
          showToast(res.emailDelivery.message, 'info', 6000);
        }
      }

      navigate(isAdmin ? '/admin' : '/');
    } catch (err) {
      if (err.response?.data?.errors) {
        setServerErrors(err.response.data.errors);
      }
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className={`page-header ${isLost ? 'page-header-lost' : 'page-header-found'}`}>
        <div className="container">
          <Link to="/" className="back-link">
            <ArrowLeft size={16} />
            Back to Home
          </Link>
          <div className="report-header-row">
            <div className={`report-header-icon ${isLost ? 'icon-lost' : 'icon-found'}`}>
              {isLost ? <SearchX size={28} /> : <PackageCheck size={28} />}
            </div>
            <div>
              <h1 className="page-title">Report a {type} Item</h1>
              <p className="page-subtitle">
                {isLost
                  ? 'Share clear details about your lost belonging so the KCT CampusFind admin team can help recover it.'
                  : 'Thank you for helping the KCT community! Describe the found item so its owner can be contacted.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container page-content">
        <div className="form-layout">
          <div className="form-card">
            <ItemForm
              key={type}
              mode="create"
              defaultType={type}
              submitting={submitting}
              serverErrors={serverErrors}
              onSubmit={handleSubmit}
              onCancel={() => navigate('/')}
            />
          </div>

          <aside className="form-aside">
            <div className="tip-card">
              <div className="tip-icon">
                <ShieldCheck size={20} />
              </div>
              <h3>Reporting Tips</h3>
              <ul>
                <li>Mention exact KCT blocks, rooms, or landmarks (e.g., Central Library 2nd Floor).</li>
                <li>Optionally attach a clear photo (JPG, JPEG, PNG up to 400 KB) for faster verification.</li>
                <li>Double-check your email ID — you will receive an automatic confirmation email.</li>
                <li>Your contact details stay private and are visible only to authenticated KCT admins.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
