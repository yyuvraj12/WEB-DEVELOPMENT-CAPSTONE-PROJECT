import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isStaff = user.role === 'teacher' || user.role === 'admin';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-badge">EP</span>
          <span>ExamPortal</span>
        </NavLink>

        <nav className="nav-links">
          {user.role === 'student' && (
            <>
              <NavLink to="/student" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Exams
              </NavLink>
              <NavLink to="/history" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Attempt History
              </NavLink>
            </>
          )}

          {isStaff && (
            <>
              <NavLink to="/teacher" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Dashboard
              </NavLink>
              <NavLink to="/questions" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Question Bank
              </NavLink>
              <NavLink to="/exams/create" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Exam Builder
              </NavLink>
              <NavLink to="/analytics" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Class Analytics
              </NavLink>
            </>
          )}

          {user.role === 'admin' && (
            <NavLink to="/admin/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Users
            </NavLink>
          )}
        </nav>

        <div className="nav-user">
          <div className="user-pill">
            <strong>{user.name}</strong>
            <span className="badge badge-primary">{user.role}</span>
          </div>
          <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
