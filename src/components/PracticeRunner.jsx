import { useState } from 'react'
import { chapterName } from '../data/chapters'
import { recordAnswer } from '../lib/actions'
import { useFocusMode } from '../lib/focus'
import QuestionCard from './QuestionCard'
import { Confetti, ScoreRing, roundMessage } from './Celebration'

// Practice session: instant feedback after each question, summary at the end.
// Wrong answers go into the Daily Review queue through recordAnswer.
// The session hides how many questions are left, so you can stay on the question in front of you.
// numbered: show the question's position in the list on the summary (for Cerifi exams).
export default function PracticeRunner({ qs, shuffle = true, numbered = false, onRestart, onExit, restartLabel = 'Another round', exitLabel = 'Change filters' }) {
  useFocusMode()
  const [i, setI] = useState(0)
  const [results, setResults] = useState([])
  const correct = results.filter((r) => r.correct).length

  if (i >= qs.length) {
    const pct = qs.length ? Math.round((correct / qs.length) * 100) : 0
    const msg = roundMessage(pct)
    const missed = results.filter((r) => !r.correct)
    return (
      <div>
        {msg.confetti && <Confetti />}
        <div className="qmeta">Session complete</div>
        <h1>{msg.title}</h1>
        <div className="card">
          <ScoreRing pct={pct} />
          <p className="muted" style={{ textAlign: 'center' }}>{correct} of {qs.length} correct. {msg.sub}</p>
          {missed.length > 0 && (
            <>
              <h3 style={{ marginTop: '1rem' }}>Missed</h3>
              <table>
                <tbody>
                  {missed.map((r) => (
                    <tr key={r.q.id}>
                      <td className="small muted">{numbered && `Q${qs.indexOf(r.q) + 1} · `}{chapterName(r.q.chapter)}{r.q.topic ? ` · ${r.q.topic}` : ''}</td>
                      <td>{r.q.question}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <div className="row" style={{ marginTop: '1rem' }}>
            <button className="btn" onClick={onRestart}>{restartLabel}</button>
            <button className="btn secondary" onClick={onExit}>{exitLabel}</button>
          </div>
        </div>
      </div>
    )
  }

  const q = qs[i]
  return (
    <div>
      <QuestionCard
        key={q.id}
        q={q}
        mode="practice"
        shuffle={shuffle}
        onAnswer={(ok) => {
          recordAnswer(q.id, ok, 'practice')
          setResults((r) => [...r, { q, correct: ok }])
        }}
        onNext={() => setI((n) => n + 1)}
      />
      <button className="btn secondary sm" onClick={onExit}>End session</button>
    </div>
  )
}
