import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="container not-found">
      <div className="empty-state">
        <div className="empty-state-icon">
          <Compass size={32} />
        </div>
        <h1>404 — Page Not Found</h1>
        <p>Looks like this page is also lost! Let&apos;s head back to CampusFind.</p>
        <Link to="/" className="btn btn-primary">
          <ArrowLeft size={16} />
          Back to Home
        </Link>
      </div>
    </div>
  );
}
