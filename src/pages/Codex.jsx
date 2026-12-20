import { useState } from 'react'
import { chapterName } from '../data/chapters'
import { QUESTION_BY_ID } from '../lib/questions'
import { useStore } from '../lib/store'
import { GLOSSARY_SIZE, deleteTerm, setTermDefinition } from '../lib/terms'

const clip = (s, n) => (s.length > n ? `${s.slice(0, n)}...` : s)

// The Codex: every term you flagged with "I don't know this term".
export default function Codex() {
  const state = useStore()
  const [drafts, setDrafts] = useState({})
  const terms = [...state.terms].sort((a, b) => b.ts - a.ts)
  const open = terms.filter((t) => !t.definition)
  const done = terms.filter((t) => t.definition)

  return (
    <div>
      <h1>Codex</h1>
      <p className="muted">
        Terms you did not know. Drag over a word in a question and choose "I don't know this term". The app checks {GLOSSARY_SIZE} built-in terms. A match becomes a flashcard at once. For the rest, you type the definition here.
      </p>
      {terms.length === 0 && <div className="card muted">The Codex is empty. Drag over a word in an exam question to log your first term.</div>}

      {open.length > 0 && (
        <>
          <h2>Needs a definition ({open.length})</h2>
          {open.map((t) => (
            <div key={t.id} className="card">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>{t.term}</h3>
                <button className="btn secondary sm" onClick={() => deleteTerm(t.id)}>Remove</button>
              </div>
              <Context t={t} />
              <label className="field" style={{ marginTop: '0.6rem' }}>
                <span>Definition</span>
                <textarea
                  value={drafts[t.id] ?? ''}
                  placeholder="Type the definition in your own words"
                  onChange={(e) => setDrafts({ ...drafts, [t.id]: e.target.value })}
                />
              </label>
              <button className="btn sm" disabled={!(drafts[t.id] ?? '').trim()} onClick={() => setTermDefinition(t.id, drafts[t.id])}>Save and make flashcard</button>
            </div>
          ))}
        </>
      )}

      {done.length > 0 && (
        <>
          <h2>In your flashcards ({done.length})</h2>
          <p className="muted small">These are in Practice mode (Flashcards and Typing) and in Daily Review. <a href="#/flashcards">Open Flashcards</a></p>
          {done.map((t) => (
            <div key={t.id} className="card">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>{t.term}</h3>
                <button className="btn secondary sm" onClick={() => { if (confirm('Remove this term from the Codex? The flashcard stays.')) deleteTerm(t.id) }}>Remove</button>
              </div>
              <Context t={t} />
              <p style={{ marginBottom: 0 }}>{t.definition}</p>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

function Context({ t }) {
  const q = QUESTION_BY_ID[t.qids[0]]
  return (
    <div className="small muted">
      {t.chapter != null && chapterName(t.chapter)}
      {t.hits > 1 && ` · flagged ${t.hits} times`}
      {q && <> · from: "{clip(q.question, 110)}"</>}
    </div>
  )
}
