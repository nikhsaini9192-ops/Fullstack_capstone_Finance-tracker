import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const onLogout = () => {
    logout();
    navigate('/login');
  };
  return (
    <header className="navbar">
      <span className="brand">FinTrack</span>
      <nav className="nav-links">
        <NavLink to="/" end>Dashboard</NavLink>
        <NavLink to="/transactions">Transactions</NavLink>
        <NavLink to="/budgets">Budgets</NavLink>
        <NavLink to="/goals">Goals</NavLink>
      </nav>
      <div className="nav-user">
        <span className="muted">{user.name}</span>
        <button className="btn btn-outline" onClick={onLogout}>Logout</button>
      </div>
    </header>
  );
}
