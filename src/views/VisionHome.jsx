import { useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'

const serif = { fontFamily: 'Georgia, serif' }
const soft = { fontSize: 13, color: 'var(--text2)' }

export default function VisionHome() {
  const [saved, setSaved] = useState(null)
  const [draft, setDraft] = useState({})
  const [left, setLeft] = useState(0)

  useEffect(() => onSnapshot(doc(db, 'lo_settings', 'vision'), s => setSaved(s.data() || {})), [])
  useEffect(() => {
    if (!left) return
    const t = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(t)
  }, [left])

  if (!saved) return <p style={soft}>Loading...</p>

  const value = key => draft[key] ?? saved[key] ?? ''
  const changed = Object.keys(draft).length > 0
  const save = async () => { await setDoc(doc(db, 'lo_settings', 'vision'), draft, { merge: true }); setDraft({}) }
  const field = (key, hint, rows = 2) => (
    <textarea rows={rows} value={value(key)} placeholder={hint} aria-label={hint}
      onChange={e => setDraft(d => ({ ...d, [key]: e.target.value }))}
      style={{ ...serif, fontSize: 18, textAlign: 'center', resize: 'vertical' }} />
  )
  const part = (title, line, children) => (
    <section style={{ padding: '30px 0', borderBottom: '1px solid var(--border)', display: 'grid', gap: 12 }}>
      <div>
        <h2 style={{ ...serif, fontSize: 24, fontWeight: 400, color: 'var(--accent2)' }}>{title}</h2>
        <div style={soft}>{line}</div>
      </div>
      {children}
    </section>
  )

  return (
    <div className="fade-in" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center', paddingBottom: 40 }}>
      {part('My Aim', 'Nightingale: one definite aim. Read it until it feels like yours.',
        field('aim', 'My definite aim is…', 3))}

      {part('Who I’m Becoming', 'Proctor: replace the old picture with the one you act from.', <>
        {field('oldBelief', 'The old belief I’m done with')}
        {field('newBelief', 'I am…')}
      </>)}

      {part('The Sitting', 'After Dispenza: close your eyes, picture being that person, and feel it now.', <>
        <div style={{ ...serif, fontSize: 44 }} aria-live="off">
          {left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '10:00'}
        </div>
        <button className="btn" style={{ justifyContent: 'center' }} onClick={() => setLeft(left ? 0 : 600)}>{left ? 'Stop' : 'Begin'}</button>
      </>)}

      {part('Tonight’s Scene', 'Goddard: a short moment that would happen after your wish came true. Replay it as you fall asleep.',
        field('scene', 'I am… I see… someone says…', 4))}

      {part('Let It Be Light', 'Zeland: lower the importance. Want it, without gripping it.',
        <p style={{ ...serif, fontSize: 18, fontStyle: 'italic' }}>I choose it, I act, and I don’t need to force it.</p>)}

      <button className="btn btn-primary" style={{ marginTop: 20, width: '100%', justifyContent: 'center', minHeight: 44 }} disabled={!changed} onClick={save}>
        {changed ? 'Save' : 'Saved'}
      </button>
    </div>
  )
}
