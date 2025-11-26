
import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

interface AuthGuardProps {
  children: React.ReactNode;
}

const AuthGuard = ({ children }: AuthGuardProps) => {
  const { isAuthenticated, user } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isAuthenticated) {
      // Redirect to login if not authenticated
      navigate('/login', { replace: true });
    } else {
      // Basic role-based routing
      const path = location.pathname;
      
      // If user is a doctor but trying to access admin routes
      if (user?.tipo === 'medico' && path.startsWith('/admin')) {
        navigate('/medico/agenda', { replace: true });
      }
      
      // If user is an admin but trying to access doctor routes
      if (user?.tipo === 'admin' && path.startsWith('/medico')) {
        navigate('/admin/dashboard', { replace: true });
      }
      
      // Redirect from root to the correct dashboard
      if (path === '/') {
        if (user?.tipo === 'medico') {
          navigate('/medico/agenda', { replace: true });
        } else if (user?.tipo === 'admin') {
          navigate('/admin/dashboard', { replace: true });
        }
      }
    }
  }, [isAuthenticated, navigate, location.pathname, user?.tipo]);

  return isAuthenticated ? <>{children}</> : null;
};

export default AuthGuard;
