import { useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { SHELF } from '../lib/books'
import LearnView from './LearnView'

const ALL = Object.values(SHELF).flat()
const START = '2026-12-28'
const corner = { position: 'fixed', right: 12, bottom: 12, fontSize: 11, opacity: 0.6, zIndex: 20 }
const small = { fontSize: 12, color: 'var(--text2)' }

export default function LearnHome(api) {
  const { learnings, loading, addLearning, getWeekScore } = api
  const [status, setStatus] = useState({})
  const [classic, setClassic] = useState(false)
  const [picked, setPicked] = useState('')
  const [minutes, setMinutes] = useState(30)
  const [note, setNote] = useState('')
  const [applied, setApplied] = useState(false)

  useEffect(() => onSnapshot(doc(db, 'lo_settings', 'books'), s => setStatus(s.data() || {})), [])
  const mark = (title, value) => setDoc(doc(db, 'lo_settings', 'books'), { [title]: value }, { merge: true })

  if (loading) return <p style={{ color: 'var(--text3)' }}>Loading...</p>
  if (classic) return <><LearnView {...api} /><button className="btn btn-sm" style={{ ...corner, opacity: 1 }} onClick={() => setClassic(false)}>← Back</button></>

  const reading = ALL.filter(b => status[b[0]] === 'reading')
  const finished = ALL.filter(b => status[b[0]] === 'done').length
  const book = reading.find(b => b[0] === picked) || reading[0]
  const last = book && learnings.find(l => l.date >= START && l.title === book[0] && l.takeaways?.length)

  const save = async () => {
    await addLearning({ type: 'book', title: book[0], author: book[1], duration: minutes / 60, takeaways: note.trim() ? [note.trim()] : [], applied })
    setNote(''); setApplied(false)
  }

  return (
    <div className="fade-in" style={{ maxWidth: 680, margin: '0 auto', paddingBottom: 40 }}>
      <div className="section-header">
        <div className="section-title">📚 Learn</div>
        <span style={small}>{finished}/{ALL.length} books · {getWeekScore()}/100 this week</span>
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
        </div>
      )}
      {!book && <p style={{ marginBottom: 12 }}>Open a theme and tap “Start” on your first book. ⭐ marks good places to begin.</p>}

      {Object.entries(SHELF).map(([theme, books]) => (
        <details key={theme} style={{ borderBottom: '1px solid var(--border)' }}>
          <summary style={{ cursor: 'pointer', padding: '12px 0', fontWeight: 600 }}>
            {theme} <span style={small}>{books.filter(b => status[b[0]] === 'done').length}/{books.length}</span>
          </summary>
          {books.map(([title, author, why, starter]) => (
            <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0 8px 14px' }}>
              <div style={{ flex: 1 }}>
                <div>{starter ? '⭐ ' : ''}{title}</div>
                <div style={small}>{author}. {why}.</div>
              </div>
              <button className="btn btn-sm" onClick={() => mark(title, !status[title] ? 'reading' : status[title] === 'reading' ? 'done' : '')}>
                {!status[title] ? 'Start' : status[title] === 'reading' ? 'Finish' : '✓ Done'}
              </button>
            </div>
          ))}
        </details>
      ))}

      <button className="btn btn-sm" style={corner} onClick={() => setClassic(true)}>Old data</button>
    </div>
  )
}
