import { useState } from 'react'
import { Shield, Lock, User, Eye, EyeOff, AlertTriangle } from 'lucide-react'
import { useAuth } from '../api/AuthProvider'
import './Login.css'

export default function Login() {
  const { login, loading, error } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) return
    await login(username.trim(), password.trim())
  }

  return (
    <div className="login-root">
      {/* Ambient orbs */}
      <div className="login-orb orb-cyan" />
      <div className="login-orb orb-purple" />

      <div className="login-card">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">
            <Shield size={28} color="#000" strokeWidth={2.5} />
          </div>
          <div>
            <div className="login-logo-name">AEGIS AI</div>
            <div className="login-logo-tag">Cyber Intelligence Platform</div>
          </div>
        </div>

        <h1 className="login-title">Admin Access</h1>
        <p className="login-subtitle">Authenticate to access the security dashboard</p>

        {/* Hint */}
        <div className="login-hint">
          <span className="login-hint-key">Default:</span>
          <code>admin</code> / <code>aegis2025</code>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {/* Username */}
          <div className="login-field">
            <label htmlFor="login-username" className="login-label">
              <User size={13} /> Username
            </label>
            <input
              id="login-username"
              className="input-field"
              type="text"
              placeholder="admin"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
            />
          </div>

          {/* Password */}
          <div className="login-field">
            <label htmlFor="login-password" className="login-label">
              <Lock size={13} /> Password
            </label>
            <div className="login-pass-wrap">
              <input
                id="login-password"
                className="input-field"
                type={showPass ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="login-eye-btn"
                onClick={() => setShowPass(s => !s)}
                tabIndex={-1}
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="error-box" style={{ marginTop: 0 }}>
              <AlertTriangle size={16} /> {error}
            </div>
          )}

          <button
            id="login-submit-btn"
            className="btn btn-primary login-btn"
            type="submit"
            disabled={loading || !username.trim() || !password.trim()}
          >
            {loading ? (
              <><span className="login-spinner" /> Authenticating…</>
            ) : (
              <><Shield size={16} /> Access Dashboard</>
            )}
          </button>
        </form>

        <div className="login-footer">
          <span className="pulse-dot green" />
          System Online — v2.0.0
        </div>
      </div>
    </div>
  )
}
