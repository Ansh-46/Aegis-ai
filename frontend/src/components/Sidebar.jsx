import { useLocation, useNavigate } from 'react-router-dom'
import { Shield, LayoutDashboard, Link, Mail, Activity, Cpu, Clock, LogOut, User } from 'lucide-react'
import { useAuth } from '../api/AuthProvider'
import './Sidebar.css'

const navItems = [
  { path: '/',         icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/url',      icon: Link,            label: 'URL Checker' },
  { path: '/email',    icon: Mail,            label: 'Email Classifier' },
  { path: '/behavior', icon: Activity,        label: 'Behavior Monitor' },
  { path: '/history',  icon: Clock,           label: 'Scan History' },
]

export default function Sidebar() {
  const location = useLocation()
  const navigate  = useNavigate()
  const { user, logout } = useAuth()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">
          <Shield size={20} color="#000" strokeWidth={2.5} />
        </div>
        <div className="logo-text">
          <span className="logo-name">AEGIS AI</span>
          <span className="logo-tagline">Cyber Intelligence</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <span className="nav-section-label">Navigation</span>
        {navItems.map(({ path, icon: Icon, label }) => (
          <div
            key={path}
            id={`nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
            className={`nav-item ${location.pathname === path ? 'active' : ''}`}
            onClick={() => navigate(path)}
            role="button"
            tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && navigate(path)}
          >
            <Icon size={18} className="nav-icon" />
            {label}
          </div>
        ))}
      </nav>

      {/* Footer: user + logout */}
      <div className="sidebar-footer">
        {/* Logged-in user */}
        {user && (
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <User size={13} />
            </div>
            <span className="sidebar-user-name">{user}</span>
          </div>
        )}

        {/* System status */}
        <div className="system-status">
          <span className="pulse-dot green" />
          <span>System:</span>
          <span className="status-label">ONLINE</span>
        </div>

        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Cpu size={13} color="var(--text-muted)" />
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            Aegis AI v2.0.0
          </span>
        </div>

        {/* Logout button */}
        <button
          id="sidebar-logout-btn"
          className="sidebar-logout-btn"
          onClick={handleLogout}
          title="Sign out"
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
