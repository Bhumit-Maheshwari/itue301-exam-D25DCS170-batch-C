import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    return (
      <section className="card access-denied">
        <h2>Access Denied</h2>
        <p>
          This page requires the <strong>{requiredRole}</strong> role. You are currently signed in as{' '}
          <strong>{role || 'unknown'}</strong>.
        </p>
        <Link to="/my-appointments" className="btn btn-primary">
          Go to My Appointments
        </Link>
      </section>
    );
  }

  return children;
}
