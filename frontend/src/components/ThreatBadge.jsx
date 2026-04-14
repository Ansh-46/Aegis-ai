import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react'
import './ThreatBadge.css'

const CONFIG = {
  Safe:      { icon: CheckCircle,  cls: 'badge-safe',      dot: 'green', label: 'SAFE' },
  Suspicious:{ icon: AlertTriangle,cls: 'badge-suspicious', dot: 'amber', label: 'SUSPICIOUS' },
  Phishing:  { icon: XCircle,      cls: 'badge-malicious',  dot: 'red',   label: 'PHISHING' },
  Malicious: { icon: XCircle,      cls: 'badge-malicious',  dot: 'red',   label: 'MALICIOUS' },
  Normal:    { icon: CheckCircle,  cls: 'badge-safe',       dot: 'green', label: 'NORMAL' },
  Critical:  { icon: XCircle,      cls: 'badge-malicious',  dot: 'red',   label: 'CRITICAL' },
}

export default function ThreatBadge({ label, large = false }) {
  const cfg = CONFIG[label] || CONFIG['Suspicious']
  const Icon = cfg.icon
  return (
    <div className={`threat-badge ${cfg.cls} ${large ? 'badge-large' : ''}`}>
      <span className={`pulse-dot ${cfg.dot}`} />
      <Icon size={large ? 22 : 15} strokeWidth={2.2} />
      <span className="badge-text">{cfg.label}</span>
    </div>
  )
}
