import { useState } from 'react'
import { Activity, Search, AlertTriangle, Info } from 'lucide-react'
import ThreatBadge from '../components/ThreatBadge'
import ScoreGauge from '../components/ScoreGauge'
import ExplanationPanel from '../components/ExplanationPanel'
import client from '../api/client'
import './BehaviorMonitor.css'

const FIELDS = [
  { key: 'login_hour',          label: 'Login Hour',             min: 0,   max: 23,   step: 1,    unit: 'hr',  hint: 'Hour of login (0–23, 24h format)' },
  { key: 'session_duration_min',label: 'Session Duration',       min: 0,   max: 600,  step: 5,    unit: 'min', hint: 'How long was the session?' },
  { key: 'failed_attempts',     label: 'Failed Login Attempts',  min: 0,   max: 60,   step: 1,    unit: '',    hint: 'Number of failed authentication attempts' },
  { key: 'requests_per_min',    label: 'Requests / Minute',      min: 0,   max: 300,  step: 1,    unit: 'rpm', hint: 'API/page requests per minute' },
  { key: 'download_mb',         label: 'Data Downloaded',        min: 0,   max: 2000, step: 10,   unit: 'MB',  hint: 'Volume of data downloaded in session' },
  { key: 'unique_ips',          label: 'Unique IPs',             min: 1,   max: 10,   step: 1,    unit: '',    hint: 'How many distinct IP addresses used?' },
  { key: 'typing_speed_wpm',    label: 'Typing Speed',           min: 0,   max: 500,  step: 5,    unit: 'wpm', hint: 'Words per minute typed (>150 = suspicious)' },
  { key: 'mouse_movement_score',label: 'Mouse Naturalness',      min: 0,   max: 100,  step: 1,    unit: '/100',hint: 'How human-like are the mouse movements?' },
  { key: 'night_activity_ratio',label: 'Night Activity Ratio',   min: 0,   max: 1,    step: 0.05, unit: '',    hint: 'Fraction of activity during night hours (0–1)' },
  { key: 'country_change',      label: 'Country Change Detected',min: 0,   max: 1,    step: 1,    unit: '',    hint: '0 = No, 1 = Yes — sudden geolocation shift' },
]

const DEFAULTS_NORMAL = {
  login_hour: 9, session_duration_min: 30, failed_attempts: 0, requests_per_min: 8,
  download_mb: 25, unique_ips: 1, typing_speed_wpm: 55, mouse_movement_score: 85,
  night_activity_ratio: 0, country_change: 0,
}

const DEFAULTS_ANOMALOUS = {
  login_hour: 3, session_duration_min: 240, failed_attempts: 18, requests_per_min: 180,
  download_mb: 850, unique_ips: 5, typing_speed_wpm: 290, mouse_movement_score: 12,
  night_activity_ratio: 0.85, country_change: 1,
}

export default function BehaviorMonitor() {
  const [values, setValues] = useState(DEFAULTS_NORMAL)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const set = (key, val) => setValues(v => ({ ...v, [key]: parseFloat(val) }))

  const analyze = async () => {
    setLoading(true); setResult(null); setError(null)
    try {
      const { data } = await client.post('/api/check-behavior', values)
      setResult(data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Backend not reachable.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="page-title">Behavior Anomaly Monitor</h1>
      <p className="page-subtitle">Detect unusual user activity patterns using Isolation Forest ML</p>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Controls */}
        <div className="card">
          <div className="section-header">
            <div className="icon-wrap"><Activity size={16} /></div>
            <h2>Behavior Parameters</h2>
          </div>

          <div style={{ display:'flex', gap:10, marginBottom:20 }}>
            <button
              id="preset-normal-btn"
              className="btn btn-ghost"
              style={{ fontSize:'0.8rem', padding:'8px 14px' }}
              onClick={() => { setValues(DEFAULTS_NORMAL); setResult(null) }}
            >🟢 Normal Preset</button>
            <button
              id="preset-anomalous-btn"
              className="btn btn-ghost"
              style={{ fontSize:'0.8rem', padding:'8px 14px' }}
              onClick={() => { setValues(DEFAULTS_ANOMALOUS); setResult(null) }}
            >🔴 Anomalous Preset</button>
          </div>

          <div className="slider-list">
            {FIELDS.map(({ key, label, min, max, step, unit, hint }) => (
              <div key={key} className="slider-item">
                <div className="slider-meta">
                  <span className="slider-label">{label}</span>
                  <span className="slider-value mono">
                    {values[key]}{unit ? ' ' + unit : ''}
                  </span>
                </div>
                <input
                  id={`slider-${key}`}
                  type="range"
                  className="slider-field"
                  min={min} max={max} step={step}
                  value={values[key]}
                  onChange={e => set(key, e.target.value)}
                />
                <div className="slider-hint">
                  <Info size={11} />
                  <span>{hint}</span>
                </div>
              </div>
            ))}
          </div>

          <button
            id="analyze-behavior-btn"
            className="btn btn-primary"
            style={{ marginTop: 24, width: '100%', justifyContent: 'center' }}
            onClick={analyze}
            disabled={loading}
          >
            <Search size={16} />
            {loading ? 'Running Anomaly Detection…' : 'Analyze Behavior'}
          </button>
        </div>

        {/* Results */}
        <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
          {loading && (
            <div className="loading-wrap">
              <div className="spinner" />
              <span>Running Isolation Forest…</span>
            </div>
          )}

          {error && <div className="error-box"><AlertTriangle size={18} />{error}</div>}

          {result && (
            <>
              {/* Score + status */}
              <div className="card" style={{ textAlign:'center', display:'flex', flexDirection:'column', alignItems:'center', gap:20 }}>
                <ScoreGauge score={result.score} />
                <ThreatBadge label={result.risk_level} large />
                <div className="info-list" style={{ width:'100%', textAlign:'left' }}>
                  <div className="info-row">
                    <span className="info-key">Anomaly Detected</span>
                    <span className="info-val" style={{ color: result.anomaly ? 'var(--accent-red)' : 'var(--accent-green)' }}>
                      {result.anomaly ? 'YES' : 'NO'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-key">Risk Level</span>
                    <span className="info-val">{result.risk_level}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-key">Anomaly Score</span>
                    <span className="info-val">{result.score} / 100</span>
                  </div>
                </div>
              </div>

              {/* Flags */}
              {result.flags?.length > 0 && (
                <div className="card">
                  <div className="section-header">
                    <div className="icon-wrap"><AlertTriangle size={16} /></div>
                    <h2>Active Threat Flags</h2>
                  </div>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                    {result.flags.map(f => (
                      <span key={f} className="tag tag-red" style={{ textTransform:'none', letterSpacing:0 }}>
                        {f.replace(/-/g,' ')}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <ExplanationPanel explanation={result.explanation} label={result.risk_level} />
            </>
          )}

          {!result && !loading && (
            <div className="card" style={{ opacity:0.5, textAlign:'center', padding:48 }}>
              <Activity size={40} color="var(--text-muted)" style={{ margin:'0 auto 12px' }} />
              <p style={{ color:'var(--text-muted)', fontSize:'0.9rem' }}>
                Adjust the sliders and click Analyze to detect anomalies
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
