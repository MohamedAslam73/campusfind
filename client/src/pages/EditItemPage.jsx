import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Pencil } from 'lucide-react';
import { fetchItemById, updateItem, extractErrorMessage } from '../api/itemApi';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import ItemForm from '../components/ItemForm';
import Loader from '../components/Loader';

export default function EditItemPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { isAdmin, checkingAuth } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await fetchItemById(id, { signal: controller.signal });
        if (active) setItem(res.data);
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
    };
  }, [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerErrors(null);
    try {
      const res = await updateItem(id, payload);
      showToast(res.message || 'Item report updated successfully!', 'success');
      navigate('/admin');
    } catch (err) {
      if (err.response?.data?.errors) {
        setServerErrors(err.response.data.errors);
      }
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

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

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="container">
          <Link to="/browse" className="back-link">
            <ArrowLeft size={16} />
            Back to Browse Items
          </Link>
          <div className="report-header-row">
            <div className="report-header-icon icon-edit">
              <Pencil size={24} />
            </div>
            <div>
              <h1 className="page-title">Edit Item Report</h1>
              <p className="page-subtitle">
                Update item details, contact information, or change the status from Open to
                Returned.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container page-content">
        {loading ? (
          <Loader label="Loading report details..." />
        ) : error ? (
          <div className="error-banner" role="alert">
            <AlertCircle size={20} />
            <div>
              <strong>Could not load report</strong>
              <p>{error}</p>
            </div>
            <Link to="/browse" className="btn btn-secondary btn-sm">
              Back to Browse
            </Link>
          </div>
        ) : (
          <div className="form-card form-card-single">
            <ItemForm
              mode="edit"
              initialValues={item}
              submitting={submitting}
              serverErrors={serverErrors}
              onSubmit={handleSubmit}
              onCancel={() => navigate('/admin')}
            />
          </div>
        )}
      </div>
    </div>
  );
}
