import { useState } from 'react'
import { ChevronDown, ChevronUp, Brain, AlertCircle } from 'lucide-react'
import './ExplanationPanel.css'

export default function ExplanationPanel({ explanation = [], label }) {
  const [open, setOpen] = useState(true)

  const accent =
    label === 'Safe' || label === 'Normal' ? 'var(--accent-green)'
    : label === 'Suspicious' ? 'var(--accent-amber)'
    : 'var(--accent-red)'

  return (
    <div className="explanation-panel" style={{ '--ep-accent': accent }}>
      <button
        className="ep-header"
        onClick={() => setOpen(o => !o)}
        id="explanation-toggle"
        aria-expanded={open}
      >
        <div className="ep-title">
          <Brain size={17} style={{ color: accent }} />
          <span>AI Explanation Engine</span>
          <span className="ep-count">{explanation.length} finding{explanation.length !== 1 ? 's' : ''}</span>
        </div>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {open && (
        <ul className="ep-list">
          {explanation.map((item, i) => (
            <li key={i} className="ep-item">
              <AlertCircle size={14} style={{ color: accent, flexShrink: 0, marginTop: 2 }} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
