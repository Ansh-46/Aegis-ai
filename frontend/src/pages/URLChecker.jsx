import { useState } from 'react'
import { Link2, Search, Shield, AlertTriangle } from 'lucide-react'
import ThreatBadge from '../components/ThreatBadge'
import ScoreGauge from '../components/ScoreGauge'
import ExplanationPanel from '../components/ExplanationPanel'
import VirusTotalPanel from '../components/VirusTotalPanel'
import client from '../api/client'

const EXAMPLES = [
  { label: '🔴 Phishing', url: 'http://paypa1-secure-login.xyz/account/verify?token=abc123' },
  { label: '🟡 Suspicious', url: 'http://192.168.1.100/admin/panel' },
  { label: '🟢 Safe', url: 'https://google.com' },
]

export default function URLChecker() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const check = async () => {
    if (!url.trim()) return
    setLoading(true)
    setResult(null)
    setError(null)
    try {
      const { data } = await client.post('/api/check-url', { url: url.trim() })
      setResult(data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to reach backend. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  const handleKey = e => { if (e.key === 'Enter') check() }

  return (
    <div>
      <h1 className="page-title">URL Phishing Detector</h1>
      <p className="page-subtitle">Analyze any URL for phishing, malware, and obfuscation indicators</p>

      {/* Input */}
      <div className="card">
        <div className="section-header">
          <div className="icon-wrap"><Link2 size={16} /></div>
          <h2>Enter URL</h2>
        </div>
        <div className="input-group">
          <label className="input-label" htmlFor="url-input">URL to analyze</label>
          <input
            id="url-input"
            className="input-field"
            type="text"
            placeholder="https://example.com or paste any suspicious link…"
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={handleKey}
          />
        </div>

        {/* Example buttons */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
          {EXAMPLES.map(ex => (
            <button
              key={ex.url}
              id={`example-${ex.label.replace(/\s+/g,'-').toLowerCase()}`}
              className="btn btn-ghost"
              style={{ fontSize: '0.8rem', padding: '8px 14px' }}
              onClick={() => setUrl(ex.url)}
            >
              {ex.label}
            </button>
          ))}
        </div>

        <button
          id="check-url-btn"
          className="btn btn-primary"
          onClick={check}
          disabled={loading || !url.trim()}
        >
          <Search size={16} />
          {loading ? 'Analyzing…' : 'Analyze URL'}
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="loading-wrap">
          <div className="spinner" />
          <span>Running 16-feature ML analysis + OSINT lookup…</span>
        </div>
      )}

      {/* Error */}
      {error && <div className="error-box"><AlertTriangle size={18} />{error}</div>}

      {/* Result */}
      {result && (
        <div className="result-panel">
          {/* Top result row */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="url-result-top">
              <div className="url-result-left">
                <ThreatBadge label={result.label} large />
                <div className="url-display">
                  <Shield size={14} color="var(--text-muted)" />
                  <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                    {result.url}
                  </span>
                </div>
              </div>
              <ScoreGauge score={result.score} />
            </div>
          </div>

          {/* Features grid */}
          <div className="grid-2" style={{ marginBottom: 20 }}>
            <div className="card">
              <div className="section-header">
                <div className="icon-wrap"><Shield size={16} /></div>
                <h2>Extracted Features</h2>
              </div>
              <div className="info-list">
                {Object.entries(result.features).map(([k, v]) => (
                  <div key={k} className="info-row">
                    <span className="info-key">{k.replace(/_/g, ' ')}</span>
                    <span className="info-val">{typeof v === 'number' ? v : String(v)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Quick flags */}
              <div className="card">
                <div className="section-header">
                  <div className="icon-wrap"><AlertTriangle size={16} /></div>
                  <h2>Risk Flags</h2>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {[
                    [!result.features.has_https,         'No HTTPS',           'red'],
                    [result.features.suspicious_tld,     'Suspicious TLD',     'red'],
                    [result.features.has_ip,             'IP Address',         'red'],
                    [result.features.is_shortener,       'URL Shortener',      'amber'],
                    [result.features.has_at_symbol,      '@ Symbol',           'amber'],
                    [result.features.contains_brand,     'Brand Spoofing',     'amber'],
                    [result.features.has_double_slash,   'Double Slash',       'amber'],
                    [result.features.url_length > 75,    'Long URL',           'amber'],
                    [result.features.hyphen_count > 2,   'Many Hyphens',       'amber'],
                    [result.features.has_https && result.features.subdomain_count <= 1 && !result.features.suspicious_tld, 'Clean Domain', 'green'],
                  ].filter(([cond]) => cond).map(([, label, cls]) => (
                    <span key={label} className={`tag tag-${cls}`}>{label}</span>
                  ))}
                </div>
              </div>
              <ExplanationPanel explanation={result.explanation} label={result.label} />
            </div>
          </div>

          {/* VirusTotal OSINT */}
          <VirusTotalPanel vt={result.vt_intel} />
        </div>
      )}
    </div>
  )
}
