import { useMemo, useState } from 'react'
import { chapterName } from '../data/chapters'
import { QUESTION_BY_ID } from '../lib/questions'
import { useStore } from '../lib/store'
import { PASS, fmt } from '../components/ExamRunner'

const LETTERS = 'ABCDEFGH'
const pctOf = (e) => Math.round((e.score / e.total) * 100)
const color = (e) => (e.score / e.total >= PASS ? 'var(--proficient)' : 'var(--weak)')

// Every timed exam you finished: Mastery, Final, Random Final, Mix Final, and Mock Exam.
// Exams taken before this page existed saved only a score, so they have no questions to show.
export default function PastExams({ query }) {
  const state = useStore()
  const ts = Number(new URLSearchParams(query || '').get('ts'))
  const exam = ts ? state.exams.find((e) => e.ts === ts) : null
  const list = useMemo(() => [...state.exams].reverse(), [state.exams])

  if (exam) return <ExamReview exam={exam} />

  return (
    <div>
      <h1>Past Exams</h1>
      <p className="muted">Timed exams you finished, newest first. Open one to see each question, your answer, the right answer, and the explanation.</p>
      {list.length === 0 && <div className="card muted">No finished exams yet. Take a timed exam and it will show here.</div>}
      {list.length > 0 && (
        <div className="card">
          <table>
            <thead><tr><th>Date</th><th>Exam</th><th className="right">Score</th><th className="right">Time</th><th></th></tr></thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.ts}>
                  <td>{new Date(e.ts).toLocaleString()}</td>
                  <td>{e.label ?? 'Mock Exam'}</td>
                  <td className="right" style={{ color: color(e) }}>{pctOf(e)}% ({e.score}/{e.total})</td>
                  <td className="right">{fmt(e.seconds)}</td>
                  <td className="right">
                    {e.answers ? <a href={`#/past-exams?ts=${e.ts}`}>Review</a> : <span className="muted small" title="Saved before question review existed">no detail</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function ExamReview({ exam }) {
  const [only, setOnly] = useState('all') // 'all' | 'missed'
  const rows = useMemo(
    () => (exam.answers ?? []).map((a, i) => ({ a, n: i + 1, q: QUESTION_BY_ID[a.id] })),
    [exam],
  )
  const isRight = (r) => r.q && r.a.pick === r.q.answer
  const shown = only === 'missed' ? rows.filter((r) => !isRight(r)) : rows

  if (!exam.answers) {
    return (
      <div>
        <a href="#/past-exams">← All past exams</a>
        <h1>{exam.label ?? 'Mock Exam'}</h1>
        <div className="card muted">This exam was saved before question review existed. Only the score was kept: {pctOf(exam)}% ({exam.score}/{exam.total}).</div>
      </div>
    )
  }

  return (
    <div>
      <a href="#/past-exams">← All past exams</a>
      <h1>{exam.label ?? 'Mock Exam'}</h1>
      <p className="muted">
        {new Date(exam.ts).toLocaleString()} · <span style={{ color: color(exam) }}>{pctOf(exam)}% ({exam.score}/{exam.total})</span> · {fmt(exam.seconds)}
      </p>
      <div className="tabs">
        <button className={only === 'all' ? 'active' : ''} onClick={() => setOnly('all')}>All questions ({rows.length})</button>
        <button className={only === 'missed' ? 'active' : ''} onClick={() => setOnly('missed')}>Missed or skipped ({rows.filter((r) => !isRight(r)).length})</button>
      </div>
      {shown.length === 0 && <div className="card muted">Nothing here. You answered every question correctly.</div>}
      {shown.map(({ a, n, q }) => {
        if (!q) {
          return <div key={a.id} className="card muted">Question {n} ({a.id}) is no longer in the question bank.</div>
        }
        const right = a.pick === q.answer
        return (
          <div key={a.id} className="card" data-qid={q.id}>
            <div className="qmeta">
              Question {n} · {chapterName(q.chapter)}{q.topic ? ` · ${q.topic}` : ''} · <span style={{ color: right ? 'var(--proficient)' : 'var(--weak)' }}>{a.pick == null ? 'skipped' : right ? 'correct' : 'wrong'}</span>
            </div>
            {q.exhibit && <div className={`exhibit${q.exhibitMono ? ' mono' : ''}`}>{q.exhibit}</div>}
            <div className="question-text">{q.question}</div>
            {q.choices.map((c, i) => {
              const cls = i === q.answer ? 'correct' : i === a.pick ? 'wrong' : ''
              return (
                <div key={i} className={`choice review ${cls}`}>
                  <span className="letter">{LETTERS[i]}</span>
                  <span>
                    {c}
                    {i === a.pick && <span className="small muted"> · your answer</span>}
                    {i === q.answer && i !== a.pick && <span className="small muted"> · right answer</span>}
                  </span>
                </div>
              )
            })}
            {q.explanation && <div className="explain"><div style={{ whiteSpace: 'pre-wrap' }}>{q.explanation}</div></div>}
          </div>
        )
      })}
    </div>
  )
}
