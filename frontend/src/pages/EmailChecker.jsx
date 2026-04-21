import { useState } from 'react'
import { Mail, Search, AlertTriangle, FileText } from 'lucide-react'
import ThreatBadge from '../components/ThreatBadge'
import ScoreGauge from '../components/ScoreGauge'
import ExplanationPanel from '../components/ExplanationPanel'
import client from '../api/client'
import './EmailChecker.css'

const PHISHING_EXAMPLE = `Subject: URGENT: Your PayPal account has been suspended

Dear Customer,

We have detected suspicious activity on your PayPal account. Your account access has been temporarily suspended for security reasons.

To restore access, please verify your identity immediately by clicking the link below:

http://paypa1-secure-verify.xyz/account/restore?token=abc123

You must complete this within 24 hours or your account will be permanently closed.

Provide your full name, email address, password, and bank account details to complete verification.

PayPal Security Team`

const SAFE_EXAMPLE = `Hi Sarah,

Following up on our meeting yesterday — I've attached the updated project timeline as discussed. The Q2 milestones have been shifted by one week to accommodate the design review phase.

Please review sections 3 and 5 in particular and let me know if the new dates work for your team.

Looking forward to your feedback by end of this week.

Best regards,
James`

export default function EmailChecker() {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const check = async () => {
    if (!text.trim()) return
    setLoading(true)
    setResult(null)
    setError(null)
    try {
      const { data } = await client.post('/api/check-email', { text: text.trim() })
      setResult(data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to reach backend. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="page-title">Email Scam Classifier</h1>
      <p className="page-subtitle">Paste any email content to detect phishing and social engineering attacks</p>

      <div className="card">
        <div className="section-header">
          <div className="icon-wrap"><Mail size={16} /></div>
          <h2>Paste Email Content</h2>
        </div>

        <div className="input-group">
          <label className="input-label" htmlFor="email-input">Raw email text (subject + body)</label>
          <textarea
            id="email-input"
            className="input-field"
            placeholder="Paste the full email here including subject line…"
            value={text}
            onChange={e => setText(e.target.value)}
            rows={9}
          />
        </div>

        <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:20 }}>
          <button
            id="example-phishing-email-btn"
            className="btn btn-ghost"
            style={{ fontSize:'0.8rem', padding:'8px 14px' }}
            onClick={() => setText(PHISHING_EXAMPLE)}
          >🔴 Phishing Example</button>
          <button
            id="example-safe-email-btn"
            className="btn btn-ghost"
            style={{ fontSize:'0.8rem', padding:'8px 14px' }}
            onClick={() => setText(SAFE_EXAMPLE)}
          >🟢 Safe Example</button>
          <button
            id="clear-email-btn"
            className="btn btn-ghost"
            style={{ fontSize:'0.8rem', padding:'8px 14px' }}
            onClick={() => { setText(''); setResult(null); setError(null) }}
          >Clear</button>
        </div>

        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <button
            id="check-email-btn"
            className="btn btn-primary"
            onClick={check}
            disabled={loading || !text.trim()}
          >
            <Search size={16} />
            {loading ? 'Analyzing…' : 'Analyze Email'}
          </button>
          {text && (
            <span style={{ fontSize:'0.82rem', color:'var(--text-muted)' }}>
              <FileText size={13} style={{ display:'inline', marginRight:4 }} />
              {text.split(/\s+/).filter(Boolean).length} words
            </span>
          )}
        </div>
      </div>

      {loading && (
        <div className="loading-wrap">
          <div className="spinner" />
          <span>Running NLP threat analysis…</span>
        </div>
      )}

      {error && <div className="error-box"><AlertTriangle size={18} />{error}</div>}

      {result && (
        <div className="result-panel">
          <div className="grid-2">
            {/* Score + Badge */}
            <div className="card" style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:24, textAlign:'center' }}>
              <ScoreGauge score={result.score} />
              <ThreatBadge label={result.label} large />
              <div className="info-list" style={{ width:'100%', textAlign:'left' }}>
                <div className="info-row">
                  <span className="info-key">Classification</span>
                  <span className="info-val">{result.label}</span>
                </div>
                <div className="info-row">
                  <span className="info-key">Threat Score</span>
                  <span className="info-val">{result.score} / 100</span>
                </div>
                <div className="info-row">
                  <span className="info-key">Word Count</span>
                  <span className="info-val">{result.word_count}</span>
                </div>
              </div>
            </div>

            {/* Explanation */}
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <ExplanationPanel explanation={result.explanation} label={result.label} />

              {/* What to do */}
              <div className="card" style={{
                border: result.label === 'Phishing'
                  ? '1px solid rgba(255,45,85,0.25)'
                  : '1px solid rgba(57,255,20,0.2)'
              }}>
                <div className="section-header">
                  <div className="icon-wrap">
                    <AlertTriangle size={16} color={result.label==='Phishing' ? 'var(--accent-red)' : 'var(--accent-green)'} />
                  </div>
                  <h2>Recommended Action</h2>
                </div>
                {result.label === 'Phishing' ? (
                  <ul style={{ paddingLeft:18, display:'flex', flexDirection:'column', gap:8, fontSize:'0.87rem', color:'var(--text-secondary)' }}>
                    <li>Do <strong style={{color:'var(--accent-red)'}}>NOT</strong> click any links in this email</li>
                    <li>Do not reply with personal or financial information</li>
                    <li>Report to your email provider as phishing/spam</li>
                    <li>If you already clicked — change your passwords immediately</li>
                    <li>Contact your bank if financial info was requested</li>
                  </ul>
                ) : (
                  <ul style={{ paddingLeft:18, display:'flex', flexDirection:'column', gap:8, fontSize:'0.87rem', color:'var(--text-secondary)' }}>
                    <li>Email appears legitimate — no major threat indicators</li>
                    <li>Always verify sender domain for important messages</li>
                    <li>Stay cautious with unexpected attachments</li>
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
