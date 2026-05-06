import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * PrivateRoute — wraps any route that requires authentication.
 * Saves the attempted URL so we can redirect back after login.
 */
const PrivateRoute = ({ children }) => {
  const { user } = useAuth();
  const location  = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

export default PrivateRoute;
