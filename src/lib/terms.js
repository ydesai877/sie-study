import glossary from '../data/glossary.json'
import { QUESTION_BY_ID, SEED_CARDS } from './questions'
import { addCard, updateCard } from './actions'
import { getState, setState } from './store'
import { cardsFor } from './subjects'

// Terms you flag with "I don't know this term". Stored in state.terms:
//   { id, term, norm, chapter, qids: [question ids], ts, hits, definition?, cardId? }
// A term with a definition also has a flashcard (cardId). Seed flashcards are reused, not copied.

// Lower case, no punctuation, and no plural "s", so "Puts" matches "put".
export function normTerm(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .join(' ')
}

const aliasesOf = (term) => term.split(/\s*[()/]\s*/).map((s) => s.trim()).filter(Boolean)

// Built-in glossary: the seed flashcards plus src/data/glossary.json.
const ENTRIES = [
  ...SEED_CARDS.map((c) => ({ term: c.term, chapter: c.chapter, definition: c.definition, card: c.id, names: aliasesOf(c.term) })),
  ...glossary.map((g) => ({ term: g.term, chapter: g.chapter, definition: g.definition, names: [...aliasesOf(g.term), ...g.aliases] })),
]
const INDEX = new Map()
for (const e of ENTRIES) for (const n of [e.term, ...e.names]) if (!INDEX.has(normTerm(n))) INDEX.set(normTerm(n), e)

export const GLOSSARY_SIZE = ENTRIES.length
export const findGlossary = (text) => INDEX.get(normTerm(text)) ?? null

// Save a flagged word. Returns { entry, matched, repeat }.
export function flagTerm(text, qid) {
  const clean = String(text).replace(/\s+/g, ' ').trim()
  const g = findGlossary(clean)
  const term = g ? g.term : clean
  const norm = normTerm(term)
  const q = QUESTION_BY_ID[qid]
  const found = getState().terms.find((t) => t.norm === norm)
  if (found) {
    const entry = { ...found, hits: found.hits + 1, ts: Date.now(), qids: found.qids.includes(qid) ? found.qids : [...found.qids, qid] }
    setState((s) => ({ ...s, terms: s.terms.map((t) => (t.id === found.id ? entry : t)) }))
    return { entry, matched: !!entry.definition, repeat: true }
  }
  const chapter = q?.chapter ?? g?.chapter
  let cardId
  if (g) {
    const mine = cardsFor('sie', getState().cards).find((c) => normTerm(c.term) === norm)
    cardId = g.card ?? mine?.id ?? addCard({ term: g.term, definition: g.definition, chapter: g.chapter ?? chapter })
  }
  const entry = {
    id: `term-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    term, norm, chapter, qids: qid ? [qid] : [], ts: Date.now(), hits: 1,
    ...(g ? { definition: g.definition, cardId } : {}),
  }
  setState((s) => ({ ...s, terms: [...s.terms, entry] }))
  return { entry, matched: !!g, repeat: false }
}

// You type the definition for a term the glossary did not know. This also makes the flashcard.
export function setTermDefinition(id, definition) {
  const def = definition.trim()
  const t = getState().terms.find((x) => x.id === id)
  if (!t || !def) return
  let cardId = t.cardId
  if (cardId && !cardId.startsWith('seed-')) updateCard(cardId, { definition: def })
  else if (!cardId) cardId = addCard({ term: t.term, definition: def, chapter: t.chapter })
  setState((s) => ({ ...s, terms: s.terms.map((x) => (x.id === id ? { ...x, definition: def, cardId } : x)) }))
}

// Removes the Codex entry. The flashcard stays; delete it on the Flashcards tab if you want.
export function deleteTerm(id) {
  setState((s) => ({ ...s, terms: s.terms.filter((t) => t.id !== id) }))
}
