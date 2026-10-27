import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Briefcase, Building2, BarChart2,
  Globe, Calculator, ShieldAlert, FileText, Settings, LogOut
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/deals', label: 'Deal Workspaces', icon: Briefcase },
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/financials', label: 'Financial Analysis', icon: BarChart2 },
  { to: '/intelligence', label: 'Market Intelligence', icon: Globe },
  { to: '/valuation', label: 'Synergy & Valuation', icon: Calculator },
  { to: '/risks', label: 'Risk Register', icon: ShieldAlert },
  { to: '/reports', label: 'Reports', icon: FileText },
];

const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-text">DealScope</div>
        <div className="sidebar-logo-sub">M&amp;A Intelligence</div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Workspace</div>
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Icon size={15} />
            <span>{label}</span>
          </NavLink>
        ))}

        <div className="sidebar-section-label" style={{ marginTop: 16 }}>Account</div>
        <NavLink to="/settings" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          <Settings size={15} />
          <span>Settings</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: '50%',
            background: 'rgba(107, 175, 141, 0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, fontWeight: 700, color: '#6BAF8D', flexShrink: 0,
          }}>
            {user?.name?.[0]?.toUpperCase() ?? 'A'}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'rgba(232,235,228,0.9)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name ?? 'Analyst'}
            </div>
            <div style={{ fontSize: 10, color: '#8E9E8E', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.email}
            </div>
          </div>
        </div>
        <button className="sidebar-link" style={{ width: '100%' }} onClick={handleLogout}>
          <LogOut size={14} />
          <span style={{ fontSize: 12 }}>Sign out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
