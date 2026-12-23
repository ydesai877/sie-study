import { useMemo, useState } from 'react'
import REF from '../data/reference.json'

// Reference: the accounts, rules, and formulas found in the question bank.
// Data comes from src/data/reference.json. Each table has cols and rows.
const TABS = REF.sections

function Table({ table, q }) {
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return table.rows
    return table.rows.filter((r) => r.join(' ').toLowerCase().includes(s))
  }, [table, q])
  if (rows.length === 0) return null
  return (
    <>
      <h2>{table.title} ({rows.length})</h2>
      <div className="ref-wrap">
        <table className="ref-table">
          <thead>
            <tr>{table.cols.map((c) => <th key={c}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                {r.map((cell, i) => (i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i}>{cell}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

export default function Reference({ query }) {
  const start = new URLSearchParams(query || '').get('tab')
  const [tab, setTab] = useState(TABS.some((t) => t.key === start) ? start : TABS[0].key)
  const [q, setQ] = useState('')
  const section = TABS.find((t) => t.key === tab)

  return (
    <div>
      <h1>Reference</h1>
      <p className="muted">
        Account types, rules, and formulas found in the questions. The Mentions column counts questions that name the item. The IDs are example questions.
      </p>
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={t.key === tab ? 'active' : ''} onClick={() => setTab(t.key)}>{t.title}</button>
        ))}
      </div>
      <input
        className="ref-search"
        type="text"
        placeholder="Search this tab"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {section.tables.map((t) => <Table key={t.title} table={t} q={q} />)}
    </div>
  )
}
