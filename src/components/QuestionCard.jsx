import { useEffect, useMemo, useState } from 'react'
import { shuffleChoices, sourceLabel } from '../lib/questions'
import { chapterName } from '../data/chapters'

const LETTERS = 'ABCDEFGH'

// Pace target per question. The real SIE gives 105 minutes for 85 questions (75 scored plus
// 10 unscored), about 74 seconds each. The bar fills over this time, turns amber, then red.
// It never moves you on. In practice mode it stops when you check your answer.
export const PACE_SECONDS = 75

function PaceBar({ paused }) {
  return (
    <div className="pace" aria-hidden="true" title={`Pace: about ${PACE_SECONDS} seconds per question`}>
      <div className="pace-fill" style={{ animationDuration: `${PACE_SECONDS}s`, animationPlayState: paused ? 'paused' : 'running' }} />
    </div>
  )
}

// One multiple-choice question. Parents pass key={q.id} so state resets per question.
// mode 'practice': reveal answer + explanation on submit, then Next.
// mode 'exam': no feedback, just record the pick and move on.
// shuffle false keeps Cerifi's A-D order (used by the Exams page).
export default function QuestionCard({ q, onExit, mode = 'practice', onAnswer, onNext, initialPick = null, salt, shuffle = true }) {
  const [sessionSalt] = useState(() => salt ?? String(Date.now()))
  const view = useMemo(
    () => (shuffle ? shuffleChoices(q, sessionSalt) : { choices: q.choices, answer: q.answer }),
    [q, sessionSalt, shuffle],
  )
  const [pick, setPick] = useState(initialPick)
  const [submitted, setSubmitted] = useState(false)

  const choose = (i) => {
    setPick(i)
    if (mode === 'exam') onAnswer?.(i === view.answer, i)
  }

  const submit = () => {
    setSubmitted(true)
    onAnswer?.(pick === view.answer, pick)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      const i = LETTERS.indexOf(e.key.toUpperCase())
      if (i >= 0 && i < view.choices.length && !submitted) choose(i)
      if (e.key === 'Enter') {
        if (mode === 'practice' && !submitted && pick != null) submit()
        else if (submitted || mode === 'exam') onNext?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const correct = pick === view.answer
  const showFeedback = mode === 'practice' && submitted

  return (
    <>
    <div className="hud-bar">
      {onExit && <button type="button" className="hud-x" aria-label="End session" title="End session" onClick={onExit}>✕</button>}
      <PaceBar paused={showFeedback} />
    </div>
    <div className="card" data-qid={q.id}>
      <div className="qmeta">
        {chapterName(q.chapter)}
        {q.section ? ` · ${q.section}` : ''}
        {q.topic ? ` · ${q.topic}` : ''}
        {' · '}
        <span>{sourceLabel(q)}</span>
      </div>
      {q.exhibit && <div className={`exhibit${q.exhibitMono ? ' mono' : ''}`}>{q.exhibit}</div>}
      <div className="question-text">{q.question}</div>
      {view.choices.map((c, i) => {
        let cls = 'choice'
        if (showFeedback) {
          if (i === view.answer) cls += ' correct'
          else if (i === pick) cls += ' wrong'
        } else if (i === pick) cls += ' selected'
        return (
          <button key={i} className={cls} disabled={showFeedback} onClick={() => { if (window.getSelection()?.toString().trim()) return; choose(i) }}>
            <span className="letter">{LETTERS[i]}</span>
            {c}
          </button>
        )
      })}
      {showFeedback && (
        <div className={`explain ${correct ? 'good' : 'bad'}`}>
          <strong>{correct ? 'Correct.' : `Incorrect. The answer is ${LETTERS[view.answer]}.`}</strong>
          {q.explanation && <p style={{ marginTop: '0.4rem', marginBottom: 0, whiteSpace: 'pre-wrap' }}>{q.explanation}</p>}
        </div>
      )}
      <div className="row" style={{ marginTop: '1rem', justifyContent: 'space-between' }}>
        <span className="muted small">Keys: A-D to pick, Enter to {mode === 'practice' && !submitted ? 'check' : 'continue'}</span>
        {mode === 'practice' && !submitted && (
          <button className="btn" disabled={pick == null} onClick={submit}>Check</button>
        )}
        {(showFeedback || mode === 'exam') && (
          <button className="btn" onClick={onNext}>Next</button>
        )}
      </div>
    </div>
    </>
  )
}
