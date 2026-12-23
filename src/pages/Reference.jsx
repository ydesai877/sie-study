import { useEffect, useMemo, useState } from 'react'
import REF from '../data/reference.json'

// Reference: the accounts, rules, and formulas found in the question bank.
// Data comes from src/data/reference.json. Each table has cols and rows.
// Click a row to open it as a flashcard. Up and down arrows move to the next or previous row.
const TABS = REF.sections

const rowKey = (table, r) => `${table.title}::${r[0]}`

export default function Reference({ query }) {
  const start = new URLSearchParams(query || '').get('tab')
  const [tab, setTab] = useState(TABS.some((t) => t.key === start) ? start : TABS[0].key)
  const [q, setQ] = useState('')
  const [openKey, setOpenKey] = useState(null)
  const section = TABS.find((t) => t.key === tab)

  // Tables with their rows after the search filter.
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return section.tables
      .map((table) => ({ table, rows: s ? table.rows.filter((r) => r.join(' ').toLowerCase().includes(s)) : table.rows }))
      .filter((x) => x.rows.length > 0)
  }, [section, q])

  // One flat list in screen order. The arrows walk this list.
  const flat = useMemo(() => shown.flatMap(({ table, rows }) => rows.map((r) => ({ key: rowKey(table, r), table, r }))), [shown])
  const idx = openKey ? flat.findIndex((x) => x.key === openKey) : -1
  const current = idx >= 0 ? flat[idx] : null

  const step = (d) => {
    if (flat.length === 0) return
    setOpenKey(flat[(idx + d + flat.length) % flat.length].key)
  }

  useEffect(() => {
    if (!current) return
    const onKey = (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); step(1) }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); step(-1) }
      else if (e.key === 'Escape') { e.preventDefault(); setOpenKey(null) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Keep the table row in view, so closing the card leaves you at the same place.
  useEffect(() => {
    if (!openKey) return
    document.querySelector(`[data-ref="${CSS.escape(openKey)}"]`)?.scrollIntoView({ block: 'center' })
  }, [openKey])

  const switchTab = (key) => { setTab(key); setOpenKey(null); setQ('') }

  return (
    <div>
      <h1>Reference</h1>
      <p className="muted">
        Account types, rules, and formulas found in the questions. Click a row to open it as a flashcard. Use the up and down arrow keys to move to the next or previous item. The Mentions column counts questions that name the item. The IDs are example questions.
      </p>
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={t.key === tab ? 'active' : ''} onClick={() => switchTab(t.key)}>{t.title}</button>
        ))}
      </div>
      <input className="ref-search" type="text" placeholder="Search this tab" value={q} onChange={(e) => { setQ(e.target.value); setOpenKey(null) }} />

      {shown.map(({ table, rows }) => (
        <div key={table.title}>
          <h2>{table.title} ({rows.length})</h2>
          <div className="ref-wrap">
            <table className="ref-table">
              <thead>
                <tr>{table.cols.map((c) => <th key={c}>{c}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const key = rowKey(table, r)
                  return (
                    <tr
                      key={key}
                      data-ref={key}
                      className={`ref-row${key === openKey ? ' on' : ''}`}
                      tabIndex={0}
                      onClick={() => setOpenKey(key)}
                      onKeyDown={(e) => { if (e.key === 'Enter') setOpenKey(key) }}
                    >
                      {r.map((cell, i) => (i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i}>{cell}</td>))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      {shown.length === 0 && <div className="card muted">No match.</div>}

      {current && <FlashCard item={current} pos={idx + 1} total={flat.length} onStep={step} onClose={() => setOpenKey(null)} />}
    </div>
  )
}

function FlashCard({ item, pos, total, onStep, onClose }) {
  const { table, r } = item
  const [name, main, ...rest] = r
  const [, mainLabel, ...restLabels] = table.cols
  return (
    <div className="ref-modal" onClick={onClose}>
      <div className="ref-pop card" role="dialog" aria-label={name} onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="ref-tag">{table.title}</span>
          <button className="hud-x" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <h2 className="ref-term">{name}</h2>
        <div className="ref-label">{mainLabel}</div>
        <p className="ref-main">{main}</p>
        {restLabels.map((label, i) => (
          <div key={label} className="ref-field">
            <div className="ref-label">{label}</div>
            <div>{rest[i]}</div>
          </div>
        ))}
        <div className="row ref-nav">
          <button className="btn secondary sm" onClick={() => onStep(-1)}>↑ Previous</button>
          <span className="muted small">{pos} / {total} · Esc to close</span>
          <button className="btn secondary sm" onClick={() => onStep(1)}>Next ↓</button>
        </div>
      </div>
    </div>
  )
}
