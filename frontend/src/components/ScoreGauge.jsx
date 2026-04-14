import { useEffect, useRef } from 'react'
import './ScoreGauge.css'

const COLORS = {
  safe:       '#39ff14',
  suspicious: '#ffaa00',
  malicious:  '#ff2d55',
}

function getColor(score) {
  if (score < 40) return COLORS.safe
  if (score < 70) return COLORS.suspicious
  return COLORS.malicious
}

export default function ScoreGauge({ score = 0 }) {
  const canvasRef = useRef(null)
  const color = getColor(score)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const cx = canvas.width / 2
    const cy = canvas.height / 2
    const r = 68

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Background arc
    ctx.beginPath()
    ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25)
    ctx.strokeStyle = 'rgba(0,212,255,0.1)'
    ctx.lineWidth = 10
    ctx.lineCap = 'round'
    ctx.stroke()

    // Animated foreground arc
    const fraction = score / 100
    const startAngle = Math.PI * 0.75
    const endAngle = startAngle + fraction * Math.PI * 1.5

    // Gradient
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
    grad.addColorStop(0, color + 'aa')
    grad.addColorStop(1, color)

    ctx.beginPath()
    ctx.arc(cx, cy, r, startAngle, endAngle)
    ctx.strokeStyle = grad
    ctx.lineWidth = 10
    ctx.lineCap = 'round'
    ctx.shadowColor = color
    ctx.shadowBlur = 18
    ctx.stroke()

    // Score text
    ctx.shadowBlur = 0
    ctx.fillStyle = color
    ctx.font = 'bold 28px JetBrains Mono, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(score, cx, cy - 8)

    ctx.fillStyle = 'rgba(122, 155, 192, 0.9)'
    ctx.font = '500 11px Inter, sans-serif'
    ctx.fillText('THREAT SCORE', cx, cy + 18)
  }, [score, color])

  const label = score < 40 ? 'LOW RISK' : score < 70 ? 'MEDIUM RISK' : 'HIGH RISK'
  const labelColor = getColor(score)

  return (
    <div className="score-gauge">
      <canvas ref={canvasRef} width={170} height={170} />
      <div className="gauge-label" style={{ color: labelColor }}>{label}</div>
    </div>
  )
}
