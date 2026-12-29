import { Fragment, useEffect, useState } from 'react'
import { formatDate } from '../lib/utils'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { SHELF, RESERVE } from '../lib/books'
import LearnView from './LearnView'

// Every book under its category, main shelf and reserve together
const LIBRARY = Object.keys(SHELF).map(theme => [theme, [...SHELF[theme], ...(RESERVE[theme] || [])]])
const ALL = LIBRARY.flatMap(([, books]) => books)
const DEFAULT_RESERVE = Object.values(RESERVE).flat().map(b => b[0])
const GOAL = 27
const isDone = v => !!v?.startsWith('done')
const START = '2026-12-28'
const corner = { position: 'fixed', right: 12, bottom: 12, fontSize: 11, opacity: 0.6, zIndex: 20 }
const small = { fontSize: 12, color: 'var(--text2)' }

export default function LearnHome(api) {
  const { learnings, loading, addLearning, getWeekScore } = api
  const [status, setStatus] = useState({})
  const [classic, setClassic] = useState(false)
  const [picked, setPicked] = useState('')
  const [swap, setSwap] = useState(null)
  const [minutes, setMinutes] = useState(30)
  const [note, setNote] = useState('')
  const [applied, setApplied] = useState(false)

  useEffect(() => onSnapshot(doc(db, 'lo_settings', 'books'), s => setStatus(s.data() || {})), [])
  const mark = (title, value) => setDoc(doc(db, 'lo_settings', 'books'), { [title]: value }, { merge: true })

  if (loading) return <p style={{ color: 'var(--text3)' }}>Loading...</p>
  if (classic) return <><LearnView {...api} /><button className="btn btn-sm" style={{ ...corner, opacity: 1 }} onClick={() => setClassic(false)}>← Back</button></>

  const reserve = status._reserve || DEFAULT_RESERVE
  const shelf = LIBRARY.map(([theme, books]) => [theme, books.filter(b => !reserve.includes(b[0]))])
  // Suggestions take one book from each category in turn
  const queue = ALL.map((_, i) => shelf.map(([, books]) => books[i])).flat().filter(Boolean)
  const reading = ALL.filter(b => status[b[0]] === 'reading')
  const book = reading.find(b => b[0] === picked) || reading[0]
  const finished = ALL.filter(b => isDone(status[b[0]])).length
  const thisYear = ALL.filter(b => status[b[0]]?.startsWith('done:2027')).length
  const expected = Math.floor(Math.max(0, (new Date() - new Date(2027, 0, 1)) / 86400000 / 365) * GOAL)
  const pace = expected === 0 ? '' : thisYear >= expected ? ' · on pace' : ` · ${expected - thisYear} behind`
  const next = !book && queue.find(b => !status[b[0]])
  const last = book && learnings.find(l => l.date >= START && l.title === book[0] && l.takeaways?.length)

  const save = async () => {
    await addLearning({ type: 'book', title: book[0], author: book[1], duration: minutes / 60, takeaways: note.trim() ? [note.trim()] : [], applied })
    setNote(''); setApplied(false)
  }

  return (
    <div className="fade-in" style={{ maxWidth: 680, margin: '0 auto', paddingBottom: 40 }}>
      <div className="section-header">
        <div className="section-title">📚 Learn</div>
        <span style={small}>{thisYear}/{GOAL} in 2027{pace} · {getWeekScore()}/100 this week</span>
      </div>

      {book && (
        <div className="card" style={{ display: 'grid', gap: 10, marginBottom: 20 }}>
          {reading.length > 1
            ? <select value={book[0]} onChange={e => setPicked(e.target.value)} aria-label="Book">{reading.map(b => <option key={b[0]}>{b[0]}</option>)}</select>
            : <div style={{ fontSize: 18, fontWeight: 700 }}>{book[0]}</div>}
          {last && <div style={small}>Last idea: {last.takeaways[0]}</div>}
          <div style={{ display: 'flex', gap: 6 }}>
            {[15, 30, 45, 60].map(m => <button key={m} className={`btn ${minutes === m ? 'btn-primary' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setMinutes(m)}>{m} min</button>)}
          </div>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="One idea worth keeping" aria-label="One idea worth keeping" />
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={applied} onChange={e => setApplied(e.target.checked)} style={{ width: 18, height: 18 }} /> I applied something
          </label>
          <button className="btn btn-primary" style={{ justifyContent: 'center' }} onClick={save}>Log reading</button>
          <button className="btn btn-sm" onClick={() => mark(book[0], `done:${formatDate()}`)}>I finished this book</button>
        </div>
      )}
      {next && (
        <div className="card next-book" style={{ marginBottom: 20 }}>
          <style>{`.next-book{border-color:var(--accent);animation:nextPulse 2.4s ease-in-out infinite}@keyframes nextPulse{50%{box-shadow:0 0 0 6px var(--accent-glow)}}@media (prefers-reduced-motion:reduce){.next-book{animation:none}}`}</style>
          <div style={small}>👉 Read next</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{next[0]}</div>
          <div style={{ ...small, marginBottom: 10 }}>{next[1]}. {next[2]}.</div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => mark(next[0], 'reading')}>Start reading</button>
        </div>
      )}

      {shelf.map(([theme, books]) => (
        <details key={theme} style={{ borderBottom: '1px solid var(--border)' }}>
          <summary style={{ cursor: 'pointer', padding: '12px 0', fontWeight: 600 }}>
            {theme} <span style={small}>{books.filter(b => isDone(status[b[0]])).length}/{books.length}</span>
          </summary>
          {books.map(([title, author, why, star]) => (
            <Fragment key={title}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0 8px 14px' }}>
                <div style={{ flex: 1 }}>
                  <div>{title}{star ? <span title="Shortlisted" style={{ color: 'var(--accent2)', marginLeft: 6 }}>★</span> : null}</div>
                  <div style={small}>{author}. {why}.</div>
                </div>
                {!status[title] && <button className="btn btn-sm" onClick={() => setSwap(swap === title ? null : title)} aria-label={`Swap ${title}`} aria-expanded={swap === title}>⇄</button>}
                <button className="btn btn-sm" onClick={() => mark(title, !status[title] ? 'reading' : status[title] === 'reading' ? `done:${formatDate()}` : '')}>
                  {!status[title] ? 'Start' : status[title] === 'reading' ? 'Finish' : '✓ Done'}
                </button>
              </div>
              {swap === title && (
                <div className="card" style={{ margin: '0 0 8px 14px', padding: 12 }}>
                  <div style={{ ...small, marginBottom: 4 }}>Reserve List. Highlighted books fit {theme}. Tap one to swap.</div>
                  {LIBRARY.flatMap(([home, all]) => all.filter(b => reserve.includes(b[0])).map(b => ({ b, fits: home === theme }))).map(({ b, fits }) => (
                    <button key={b[0]} onClick={() => { mark('_reserve', [...reserve.filter(t => t !== b[0]), title]); setSwap(null) }}
                      style={{ display: 'block', width: '100%', textAlign: 'left', padding: '7px 10px', marginTop: 4, borderRadius: 8, cursor: 'pointer', font: 'inherit', color: 'var(--text)',
                        border: `1px solid ${fits ? 'var(--accent)' : 'transparent'}`, background: fits ? 'var(--accent-glow)' : 'none', opacity: fits ? 1 : 0.6 }}>
                      {fits ? '● ' : ''}{b[0]}<span style={{ ...small, marginLeft: 6 }}>{b[1]}</span>
                    </button>
                  ))}
                </div>
              )}
            </Fragment>
          ))}
        </details>
      ))}
      <details style={{ marginTop: 16, opacity: 0.8 }}>
        <summary style={{ cursor: 'pointer', padding: '8px 0' }}>Reserve ({reserve.length})</summary>
        {ALL.filter(b => reserve.includes(b[0])).map(([title, author, why]) => (
          <div key={title} style={{ padding: '6px 0 6px 14px' }}>{title}<div style={small}>{author}. {why}.</div></div>
        ))}
      </details>

      <button className="btn btn-sm" style={corner} onClick={() => setClassic(true)}>Old data</button>
    </div>
  )
}
