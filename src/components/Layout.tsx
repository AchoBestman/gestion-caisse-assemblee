import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ArrowLeftRight, 
  FilePieChart, 
  Settings, 
  LogOut,
  Church,
  User as UserIcon,
  Shield,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="layout">
      <aside className="sidebar glass">
        <div className="logo" style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingBottom: '2rem', borderBottom: '1px solid var(--glass-border)', marginBottom: '1rem', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Church size={32} color="var(--primary)" />
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Caisse Église</h2>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{user?.assembly_name}</p>
            </div>
          </div>
          <button 
            onClick={toggleTheme} 
            className="btn-icon" 
            style={{ padding: '0.4rem', borderRadius: '8px', background: 'var(--glass)' }}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
        
        <nav>
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
            <LayoutDashboard size={20} />
            <span>Tableau de bord</span>
          </NavLink>
          <NavLink to="/transactions" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <ArrowLeftRight size={20} />
            <span>Transactions</span>
          </NavLink>
          <NavLink to="/reports" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <FilePieChart size={20} />
            <span>Rapports</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Settings size={20} />
            <span>Paramètres</span>
          </NavLink>

          {user?.role === 'root' && (
            <NavLink to="/assemblies" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Church size={20} />
              <span>Assemblées</span>
            </NavLink>
          )}

          {user?.role === 'root' && (
            <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Shield size={20} />
              <span>Utilisateurs</span>
            </NavLink>
          )}
        </nav>

        <div style={{ position: 'absolute', bottom: '2rem', left: '1.5rem', width: 'calc(100% - 3rem)' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.5rem', padding: '0 0.5rem' }}>
            <div style={{ width: '36px', height: '36px', background: 'var(--primary)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
              <UserIcon size={18} />
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{user?.full_name}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{user?.role}</div>
            </div>
          </div>

          <button 
            className="nav-link" 
            style={{ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', color: '#fb7185' }}
            onClick={logout}
          >
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
