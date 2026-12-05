import { useEffect, useMemo, useState } from 'react'

const COLORS = ['var(--accent)', 'var(--proficient)', 'var(--borderline)', 'var(--weak)', '#a855f7']

// Falling confetti, pure CSS. The pieces fall once and then stay out of the way.
export function Confetti({ count = 60 }) {
  const pieces = useMemo(
    () => Array.from({ length: count }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      dur: 2.4 + Math.random() * 1.8,
      size: 7 + Math.random() * 6,
      color: COLORS[i % COLORS.length],
      rot: Math.round(Math.random() * 360),
      drift: Math.round((Math.random() - 0.5) * 180),
    })),
    [count],
  )
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.left}%`, width: p.size, height: p.size * 0.45, background: p.color,
            animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, '--drift': `${p.drift}px`, '--rot': `${p.rot}deg`,
          }}
        />
      ))}
    </div>
  )
}

// A ring that fills to the score.
export function ScoreRing({ pct }) {
  const r = 54
  const c = 2 * Math.PI * r
  const color = pct >= 80 ? 'var(--proficient)' : pct >= 60 ? 'var(--borderline)' : 'var(--weak)'
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setShown(pct), 80)
    return () => clearTimeout(t)
  }, [pct])
  return (
    <div className="ring">
      <svg viewBox="0 0 140 140" width="160" height="160" role="img" aria-label={`${pct}% correct`}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--line)" strokeWidth="12" />
        <circle
          cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - shown / 100)} transform="rotate(-90 70 70)"
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="ring-label">{pct}%</div>
    </div>
  )
}

// Headline for the end of a round. Confetti only at or above the 70% pass line.
export function roundMessage(pct) {
  if (pct >= 90) return { title: 'Outstanding round', sub: 'Well above the 70% pass line.', confetti: true }
  if (pct >= 70) return { title: 'Passing round', sub: 'You are at or above the 70% pass line.', confetti: true }
  if (pct >= 50) return { title: 'Solid effort', sub: 'Study the missed questions below, then go again.', confetti: false }
  return { title: 'Round done', sub: 'Study the missed questions below, then try again.', confetti: false }
}
