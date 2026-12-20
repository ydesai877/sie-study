import { useEffect, useRef, useState } from 'react'
import { flagTerm } from '../lib/terms'

// Grow the selection to whole words, so a drag that misses a letter still saves the full word.
function snapToWords(sel) {
  const range = sel.getRangeAt(0)
  const isWord = (c) => /[A-Za-z0-9]/.test(c)
  const s = range.startContainer
  const e = range.endContainer
  let from = range.startOffset
  let to = range.endOffset
  if (s.nodeType === 3) while (from > 0 && isWord(s.textContent[from - 1])) from--
  if (e.nodeType === 3) while (to < e.textContent.length && isWord(e.textContent[to])) to++
  if (s.nodeType === 3 && from !== range.startOffset) range.setStart(s, from)
  if (e.nodeType === 3 && to !== range.endOffset) range.setEnd(e, to)
  sel.removeAllRanges()
  sel.addRange(range)
}

// Drag over a word or phrase inside any element marked data-qid (a question card).
// A small chip appears: "I don't know this term". One click saves it to the Codex.
export default function TermFlagger() {
  const [chip, setChip] = useState(null) // { x, y, text, qid }
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  useEffect(() => {
    const check = () => {
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return setChip(null)
      snapToWords(sel)
      const text = sel.toString().replace(/\s+/g, ' ').trim()
      if (text.length < 2 || text.length > 80) return setChip(null)
      const host = (n) => (n?.nodeType === 1 ? n : n?.parentElement)?.closest?.('[data-qid]')
      const a = host(sel.anchorNode)
      if (!a || a !== host(sel.focusNode)) return setChip(null)
      const r = sel.getRangeAt(0).getBoundingClientRect()
      setChip({ x: r.left + r.width / 2, y: r.top > 70 ? r.top - 10 : r.bottom + 10, above: r.top > 70, text, qid: a.dataset.qid })
    }
    const later = () => setTimeout(check, 0)
    const hide = () => setChip(null)
    const onChange = () => { if (window.getSelection()?.isCollapsed) setChip(null) }
    document.addEventListener('mouseup', later)
    document.addEventListener('touchend', later)
    document.addEventListener('keyup', later)
    document.addEventListener('selectionchange', onChange)
    window.addEventListener('scroll', hide, true)
    return () => {
      document.removeEventListener('mouseup', later)
      document.removeEventListener('touchend', later)
      document.removeEventListener('keyup', later)
      document.removeEventListener('selectionchange', onChange)
      window.removeEventListener('scroll', hide, true)
    }
  }, [])

  const flag = () => {
    if (!chip) return
    const { entry, matched, repeat } = flagTerm(chip.text, chip.qid)
    window.getSelection()?.removeAllRanges()
    setChip(null)
    setToast(
      repeat ? `"${entry.term}" is already in your Codex`
        : matched ? `Logged "${entry.term}". Definition found. Flashcard added.`
        : `Logged "${entry.term}". Add a definition in the Codex.`,
    )
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 3000)
  }

  return (
    <>
      {chip && (
        <button
          type="button"
          className="flag-chip"
          style={{ left: Math.min(Math.max(chip.x, 110), window.innerWidth - 110), top: chip.y, transform: chip.above ? 'translate(-50%, -100%)' : 'translateX(-50%)' }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={flag}
        >
          I don't know this term
        </button>
      )}
      {toast && <div className="flag-toast" role="status">{toast}</div>}
    </>
  )
}
