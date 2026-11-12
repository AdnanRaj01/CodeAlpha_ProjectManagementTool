import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';
import { FullPageSpinner } from './Spinner.jsx';

// Only logged-in users can see these pages
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}

// Login/Register pages: logged-in users are sent back to where they came from
export function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (user) {
    const from = location.state?.from;
    return <Navigate to={from ? from.pathname + from.search : '/dashboard'} replace />;
  }
  return children;
}