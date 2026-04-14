import { useEffect, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Shield, AlertTriangle, CheckCircle, XCircle, RefreshCw, Clock, Link, Mail, Activity } from 'lucide-react'
import ThreatBadge from '../components/ThreatBadge'
import client from '../api/client'
import { useWebSocket } from '../api/WebSocketProvider'
import './Dashboard.css'

const TYPE_ICON = { URL: Link, Email: Mail, Behavior: Activity }

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const { latestScan } = useWebSocket()

  const load = async () => {
    try {
      setRefreshing(true)
      const { data } = await client.get('/api/dashboard/stats')
      setStats(data)
      setError(null)
    } catch (e) {
      setError('Cannot reach backend. Make sure the server is running on port 8000.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { load() }, [])

  // Auto-refresh when a new scan happens via WebSocket
  useEffect(() => {
    if (latestScan) {
      load()
    }
  }, [latestScan])

  if (loading && !stats) return (
    <div className="loading-wrap">
      <div className="spinner" />
      <span>Loading threat intelligence…</span>
    </div>
  )

  if (error) return (
    <div style={{ padding: 40 }}>
      <div className="error-box"><AlertTriangle size={18} />{error}</div>
    </div>
  )

  const { total_scans, threats_blocked, safe_count, suspicious_count, malicious_count,
          daily_scan_data, recent_scans } = stats

  return (
    <div className="dashboard-page">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Security Dashboard</h1>
          <p className="page-subtitle">Real-time threat intelligence overview</p>
        </div>
        <button
          id="refresh-dashboard-btn"
          className="btn btn-ghost"
          onClick={load}
          disabled={refreshing}
        >
          <RefreshCw size={15} className={refreshing ? 'spin-icon' : ''} />
          Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card cyan">
          <Shield size={48} className="stat-icon" color="var(--accent-cyan)" />
          <div className="stat-value">{total_scans}</div>
          <div className="stat-label">Total Scans</div>
        </div>
        <div className="stat-card red">
          <XCircle size={48} className="stat-icon" color="var(--accent-red)" />
          <div className="stat-value">{threats_blocked}</div>
          <div className="stat-label">Threats Blocked</div>
        </div>
        <div className="stat-card amber">
          <AlertTriangle size={48} className="stat-icon" color="var(--accent-amber)" />
          <div className="stat-value">{suspicious_count}</div>
          <div className="stat-label">Suspicious</div>
        </div>
        <div className="stat-card green">
          <CheckCircle size={48} className="stat-icon" color="var(--accent-green)" />
          <div className="stat-value">{safe_count}</div>
          <div className="stat-label">Safe</div>
        </div>
      </div>

      {/* Chart + Alerts */}
      <div className="grid-2">
        {/* 7-Day Chart */}
        <div className="card">
          <div className="section-header">
            <div className="icon-wrap"><Shield size={16} /></div>
            <h2>7-Day Scan Volume</h2>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={daily_scan_data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradSafe" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#39ff14" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#39ff14" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradSusp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ffaa00" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ffaa00" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradMal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ff2d55" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#ff2d55" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.07)" />
              <XAxis dataKey="date" tick={{ fill: '#7a9bc0', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#7a9bc0', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#081428', border: '1px solid rgba(0,212,255,0.2)', borderRadius: 8, fontSize: 13 }}
                labelStyle={{ color: '#e8f4ff', fontWeight: 600 }}
              />
              <Area type="monotone" dataKey="safe"       stroke="#39ff14" strokeWidth={2} fill="url(#gradSafe)" name="Safe" />
              <Area type="monotone" dataKey="suspicious" stroke="#ffaa00" strokeWidth={2} fill="url(#gradSusp)" name="Suspicious" />
              <Area type="monotone" dataKey="malicious"  stroke="#ff2d55" strokeWidth={2} fill="url(#gradMal)"  name="Malicious" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Threat Breakdown */}
        <div className="card">
          <div className="section-header">
            <div className="icon-wrap"><AlertTriangle size={16} /></div>
            <h2>Threat Breakdown</h2>
          </div>
          <div className="threat-breakdown">
            {[
              { label: 'Safe',       count: safe_count,       total: total_scans, color: '#39ff14' },
              { label: 'Suspicious', count: suspicious_count, total: total_scans, color: '#ffaa00' },
              { label: 'Malicious',  count: malicious_count,  total: total_scans, color: '#ff2d55' },
            ].map(({ label, count, total, color }) => (
              <div key={label} className="breakdown-row">
                <div className="breakdown-meta">
                  <span className="breakdown-label">{label}</span>
                  <span className="breakdown-count" style={{ color }}>{count}</span>
                </div>
                <div className="breakdown-bar-track">
                  <div
                    className="breakdown-bar-fill"
                    style={{ width: `${total > 0 ? Math.round(count / total * 100) : 0}%`, background: color, boxShadow: `0 0 8px ${color}60` }}
                  />
                </div>
                <span className="breakdown-pct">{total > 0 ? Math.round(count / total * 100) : 0}%</span>
              </div>
            ))}
          </div>

          {/* Threat score legend */}
          <div className="divider" />
          <div className="legend-row">
            {[['#39ff14','0–39','Safe'],['#ffaa00','40–69','Suspicious'],['#ff2d55','70–100','Malicious']].map(([c, r, l]) => (
              <div key={l} className="legend-item">
                <span className="legend-dot" style={{ background: c, boxShadow: `0 0 6px ${c}` }} />
                <span className="legend-range" style={{ color: c }}>{r}</span>
                <span className="legend-label">{l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Scans */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="section-header">
          <div className="icon-wrap"><Clock size={16} /></div>
          <h2>Recent Scan Events</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Type</th>
                <th>Target</th>
                <th>Result</th>
                <th>Score</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {recent_scans.map(scan => {
                const IconC = TYPE_ICON[scan.type] || Shield
                return (
                  <tr key={scan.id}>
                    <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>#{scan.id}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <IconC size={14} color="var(--accent-cyan)" />
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{scan.type}</span>
                      </div>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {scan.target}
                    </td>
                    <td><ThreatBadge label={scan.label} /></td>
                    <td>
                      <span className="mono" style={{
                        color: scan.score >= 70 ? 'var(--accent-red)' : scan.score >= 40 ? 'var(--accent-amber)' : 'var(--accent-green)',
                        fontWeight: 600, fontSize: '0.9rem'
                      }}>{scan.score}</span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{scan.timestamp}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
