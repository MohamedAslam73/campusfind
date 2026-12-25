import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SearchX, PackageCheck, ArrowLeft, ShieldCheck } from 'lucide-react';
import { createItem, extractErrorMessage } from '../api/itemApi';
import { useToast } from '../context/ToastContext';
import ItemForm from '../components/ItemForm';

export default function ReportPage({ type = 'Lost' }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState(null);

  const isLost = type === 'Lost';

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerErrors(null);
    try {
      const res = await createItem({ ...payload, type });
      showToast(res.message || `${type} item reported successfully!`, 'success');
      navigate('/browse');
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
                  ? 'Share clear details about your lost belonging so fellow KCT students can help find it.'
                  : 'Thank you for helping the KCT community! Describe the found item so its owner can claim it.'}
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
              onCancel={() => navigate('/browse')}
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
                <li>Add distinguishing marks like colour, brand, or sticker details.</li>
                <li>Double-check your email or phone number so others can reach you quickly.</li>
                <li>
                  {isLost
                    ? 'Mark your report as Returned once you recover your item.'
                    : 'Please hand over high-value items like ID cards or wallets to the campus office if unclaimed.'}
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
