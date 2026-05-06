import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();
  const { pathname }     = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => pathname === path ? 'nav-link active' : 'nav-link';

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="brand-icon">⚡</span>
        <span className="brand-text">TaskFlow</span>
      </div>

      <div className="navbar-links">
        <Link to="/dashboard" className={isActive('/dashboard')}>Dashboard</Link>
        <Link to="/tasks"     className={isActive('/tasks')}>Tasks</Link>
        <Link to="/projects"  className={isActive('/projects')}>Projects</Link>
        {user.role === 'admin' && (
          <Link to="/users" className={isActive('/users')}>
            Users
            <span className="admin-badge">Admin</span>
          </Link>
        )}
      </div>

      <div className="navbar-user">
        <div className="user-avatar">
          {user.name.charAt(0).toUpperCase()}
        </div>
        <div className="user-info">
          <span className="user-name">{user.name}</span>
          <span className={`role-badge role-${user.role}`}>{user.role}</span>
        </div>
        <button onClick={handleLogout} className="btn-logout">
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
