/**
 * VirusTotalPanel.jsx
 * Renders the VirusTotal OSINT section inside the URL Checker result card.
 */
import { ExternalLink, Shield, AlertTriangle, CheckCircle, Cpu } from 'lucide-react'
import './VirusTotalPanel.css'

function statBar(value, total, color) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <div className="vt-bar-wrap">
      <div className="vt-bar-track">
        <div className="vt-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="vt-bar-pct" style={{ color }}>{value}</span>
    </div>
  )
}

export default function VirusTotalPanel({ vt }) {
  if (!vt) return null

  if (!vt.available) {
    return (
      <div className="card vt-unavailable">
        <div className="section-header">
          <div className="icon-wrap"><Shield size={16} /></div>
          <h2>VirusTotal OSINT</h2>
        </div>
        <div className="vt-unavail-body">
          <Cpu size={32} color="var(--text-muted)" />
          <p>VirusTotal intelligence is not configured.</p>
          <p className="vt-key-hint">
            Set <code>VIRUSTOTAL_API_KEY</code> in your environment to enable real-world threat intelligence.
          </p>
          <a
            href="https://www.virustotal.com/gui/home/url"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost vt-link-btn"
          >
            <ExternalLink size={14} /> Open VirusTotal
          </a>
        </div>
      </div>
    )
  }

  const { malicious, suspicious, harmless, undetected, total_engines, flagging_engines, reputation } = vt
  const threatLevel = malicious > 5 ? 'critical'
                    : malicious > 0 ? 'malicious'
                    : suspicious > 3 ? 'suspicious'
                    : 'clean'

  const levelConfig = {
    critical:   { color: 'var(--accent-red)',   label: 'CRITICAL',   Icon: AlertTriangle },
    malicious:  { color: 'var(--accent-red)',   label: 'MALICIOUS',  Icon: AlertTriangle },
    suspicious: { color: 'var(--accent-amber)', label: 'SUSPICIOUS', Icon: AlertTriangle },
    clean:      { color: 'var(--accent-green)', label: 'CLEAN',      Icon: CheckCircle   },
  }
  const { color, label, Icon } = levelConfig[threatLevel]

  return (
    <div className="card vt-panel">
      <div className="section-header">
        <div className="icon-wrap"><Shield size={16} /></div>
        <h2>VirusTotal OSINT</h2>
        <span className="vt-verdict-badge" style={{ color, borderColor: color, background: `${color}15` }}>
          <Icon size={12} /> {label}
        </span>
      </div>

      {/* Engine stats row */}
      <div className="vt-stats-row">
        <div className="vt-stat">
          <span className="vt-stat-val" style={{ color: 'var(--accent-red)' }}>{malicious}</span>
          <span className="vt-stat-label">Malicious</span>
          {statBar(malicious, total_engines, 'var(--accent-red)')}
        </div>
        <div className="vt-stat">
          <span className="vt-stat-val" style={{ color: 'var(--accent-amber)' }}>{suspicious}</span>
          <span className="vt-stat-label">Suspicious</span>
          {statBar(suspicious, total_engines, 'var(--accent-amber)')}
        </div>
        <div className="vt-stat">
          <span className="vt-stat-val" style={{ color: 'var(--accent-green)' }}>{harmless}</span>
          <span className="vt-stat-label">Harmless</span>
          {statBar(harmless, total_engines, 'var(--accent-green)')}
        </div>
        <div className="vt-stat">
          <span className="vt-stat-val" style={{ color: 'var(--text-muted)' }}>{undetected}</span>
          <span className="vt-stat-label">Undetected</span>
          {statBar(undetected, total_engines, 'var(--text-muted)')}
        </div>
      </div>

      <div className="vt-meta-row">
        <span className="vt-meta-item">
          Total engines: <strong>{total_engines}</strong>
        </span>
        <span className="vt-meta-item">
          Reputation: <strong style={{ color: reputation >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
            {reputation > 0 ? `+${reputation}` : reputation}
          </strong>
        </span>
      </div>

      {/* Flagging engines */}
      {flagging_engines?.length > 0 && (
        <div className="vt-engines">
          <div className="vt-engines-label">Flagging engines:</div>
          <div className="vt-engine-tags">
            {flagging_engines.map(name => (
              <span key={name} className="tag tag-red">{name}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
