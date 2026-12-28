import { useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { SHELF } from '../lib/books'
import LearnView from './LearnView'

const ALL = Object.values(SHELF).flat()
const START = '2026-12-28'
const small = { fontSize: 12, color: 'var(--text2)' }

export default function LearnHome(api) {
  const { learnings, loading, addLearning, getDueRegular, recordReview, getWeekScore } = api
  const [status, setStatus] = useState({})
  const [tab, setTab] = useState('now')
  const [classic, setClassic] = useState(false)
  const [minutes, setMinutes] = useState(30)
  const [note, setNote] = useState('')
  const [applied, setApplied] = useState(false)
  const [picked, setPicked] = useState('')

  useEffect(() => onSnapshot(doc(db, 'lo_settings', 'books'), s => setStatus(s.data() || {})), [])
  const mark = (title, value) => setDoc(doc(db, 'lo_settings', 'books'), { [title]: value }, { merge: true })

  if (loading) return <p style={{ color: 'var(--text3)' }}>Loading...</p>
  if (classic) return <><button className="btn btn-sm" style={{ marginBottom: 12 }} onClick={() => setClassic(false)}>← New Learn</button><LearnView {...api} /></>

  const reading = ALL.filter(b => status[b[0]] === 'reading')
  const finished = ALL.filter(b => status[b[0]] === 'done').length
  const book = reading.find(b => b[0] === picked) || reading[0]
  const due = getDueRegular().filter(l => l.date >= START && l.takeaways?.length)
  const recent = learnings.filter(l => l.date >= START && l.type !== 'book_extract').slice(0, 5)

  const save = async () => {
    await addLearning({ type: 'book', title: book[0], author: book[1], duration: minutes / 60, takeaways: note.trim() ? [note.trim()] : [], applied })
    setNote(''); setApplied(false)
  }

  const row = ([title, author, why, starter]) => (
    <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600 }}>{starter ? '⭐ ' : ''}{title}</div>
        <div style={small}>{author}. {why}.</div>
      </div>
      <select value={status[title] || ''} onChange={e => mark(title, e.target.value)} aria-label={`Status of ${title}`} style={{ width: 120 }}>
        <option value="">To read</option>
        <option value="reading">Reading</option>
        <option value="done">Finished</option>
      </select>
    </div>
  )

  return (
    <div className="fade-in" style={{ maxWidth: 720, margin: '0 auto' }}>
      <div className="section-header">
        <div>
          <div className="section-title">📚 Learn</div>
          <div style={small}>{finished} of {ALL.length} books finished</div>
        </div>
        <span style={{ fontWeight: 800 }}>{getWeekScore()}/100</span>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[['now', 'Today'], ['shelf', 'The 50']].map(([id, label]) => <button key={id} className={`btn ${tab === id ? 'btn-primary' : ''}`} onClick={() => setTab(id)}>{label}</button>)}
      </div>

      {tab === 'now' && (
        <>
          <div className="card" style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
            {!book ? (
              <><p>Pick your first book. Mark it “Reading” on the shelf.</p><button className="btn btn-primary" onClick={() => setTab('shelf')}>Open the shelf</button></>
            ) : (
              <>
                {reading.length > 1
                  ? <select value={book[0]} onChange={e => setPicked(e.target.value)} aria-label="Book">{reading.map(b => <option key={b[0]}>{b[0]}</option>)}</select>
                  : <div style={{ fontSize: 18, fontWeight: 700 }}>{book[0]}</div>}
                <div style={{ display: 'flex', gap: 6 }}>
                  {[15, 30, 45, 60].map(m => <button key={m} className={`btn ${minutes === m ? 'btn-primary' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setMinutes(m)}>{m} min</button>)}
                </div>
                <textarea rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="One idea worth keeping" aria-label="One idea worth keeping" />
                <button className={`btn ${applied ? 'btn-primary' : ''}`} onClick={() => setApplied(a => !a)}>{applied ? '✓ ' : ''}I applied something</button>
                <button className="btn btn-primary" onClick={save}>Log reading</button>
                <button className="btn btn-sm" onClick={() => mark(book[0], 'done')}>I finished this book</button>
              </>
            )}
          </div>
          {due.length > 0 && (
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="card-title">Do you remember? ({due.length})</div>
              <div style={small}>{due[0].title}</div>
              <p style={{ margin: '6px 0 10px' }}>{due[0].takeaways.join(' ')}</p>
              <div style={{ display: 'flex', gap: 6 }}>
                {[['Forgot', 1], ['Partly', 3], ['Got it', 4]].map(([l, r]) => <button key={l} className="btn" onClick={() => recordReview(due[0].id, r)}>{l}</button>)}
              </div>
            </div>
          )}
          {recent.map(l => (
            <div key={l.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={small}>{l.date} · {l.title} · {Math.round((l.duration || 0) * 60)} min</div>
              {l.takeaways?.[0]}
            </div>
          ))}
        </>
      )}

      {tab === 'shelf' && (
        <>
          <p style={{ ...small, marginBottom: 8 }}>⭐ marks the suggested starting set.</p>
          {Object.entries(SHELF).map(([theme, books]) => (
            <div key={theme} className="card" style={{ marginBottom: 12 }}>
              <div className="card-title" style={{ marginBottom: 0 }}>{theme}</div>
              {books.map(row)}
            </div>
          ))}
        </>
      )}
      <button className="btn btn-sm" style={{ marginTop: 16 }} onClick={() => setClassic(true)}>Classic view and old entries</button>
    </div>
  )
}
