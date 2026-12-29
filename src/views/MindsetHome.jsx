import { useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { formatDate, getWeekStart } from '../lib/utils'
import MentalView from './MentalView'

const STEPS = [
  { title: 'Move', secs: 60, help: 'Stand up. Move your whole body and take strong breaths.' },
  { title: 'Grateful', secs: 30, help: 'One thing. Feel it for a moment.', fields: [['grateful', 'I’m grateful for…']] },
  { title: 'Result and why', secs: 60, help: 'What do you want today, and why does it matter?', fields: [['result', 'The result I want'], ['why', 'Because…']] },
  { title: 'I control', secs: 30, help: 'The actions that get you there, judged by you alone.', fields: [['control', 'Today I win if I…']] },
  { title: 'Coach yourself', secs: 30, help: 'Use your name. Say it out loud if it feels natural.', fields: [['coach', 'Youssef, you must…']] },
  { title: 'See it done', secs: 90, help: 'Close your eyes. Watch yourself doing those actions well, one step at a time.' },
]
const small = { fontSize: 13, color: 'var(--text2)' }
const wide = { width: '100%', justifyContent: 'center', minHeight: 44 }

function Prime({ saved, onDone }) {
  const [step, setStep] = useState(null)
  const [left, setLeft] = useState(0)
  const [form, setForm] = useState({})
  const s = STEPS[step]
  const go = i => { setStep(i); setLeft(STEPS[i].secs) }
  const next = async () => {
    if (step < STEPS.length - 1) return go(step + 1)
    await onDone({ ...saved, ...form, primed: true })
    setStep(null); setForm({})
  }

  useEffect(() => {
    if (step === null || left <= 0) return
    const t = setTimeout(() => {
      // Steps with nothing to type move on by themselves
      if (left === 1 && !s.fields && step < STEPS.length - 1) go(step + 1)
      else setLeft(left - 1)
    }, 1000)
    return () => clearTimeout(t)
  }, [step, left])

  if (step === null) return (
    <>
      {saved?.primed && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{saved.control || 'Primed for today'}</div>
          {saved.coach && <div style={small}>{saved.coach}</div>}
          {saved.result && <div style={small}>Result: {saved.result}{saved.why ? `, because ${saved.why}` : ''}</div>}
        </div>
      )}
      <button className={`btn ${saved?.primed ? '' : 'btn-primary'}`} style={wide} onClick={() => go(0)}>{saved?.primed ? 'Prime again' : 'Start priming (5 min)'}</button>
    </>
  )

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <strong style={{ fontSize: 20 }}>{s.title}</strong>
        <span style={small}>{step + 1}/{STEPS.length} · {left}s</span>
      </div>
      <div style={small}>{s.help}</div>
      {s.fields?.map(([key, hint]) => (
        <input key={key} value={form[key] ?? saved?.[key] ?? ''} placeholder={hint} aria-label={hint} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
      ))}
      <button className="btn btn-primary" style={wide} onClick={next}>{step === STEPS.length - 1 ? 'Done' : 'Next'}</button>
      <button className="btn btn-sm" onClick={() => setStep(null)}>Stop</button>
    </div>
  )
}

export default function MindsetHome(api) {
  const { logs, loading, getTodayLog, saveMorning, saveEvening, getWeekScore } = api
  const [classic, setClassic] = useState(false)
  const [draft, setDraft] = useState({})
  const [best, setBest] = useState({})
  const [text, setText] = useState(null)

  useEffect(() => onSnapshot(doc(db, 'lo_settings', 'mindset'), s => setBest(s.data() || {})), [])

  const corner = { position: 'fixed', right: 12, bottom: 12, fontSize: 11, zIndex: 20 }
  if (loading) return <p style={small}>Loading...</p>
  if (classic) return <><MentalView {...api} /><button className="btn btn-sm" style={corner} onClick={() => setClassic(false)}>← Back</button></>

  const log = getTodayLog()
  const proof = { ...log?.evening, ...draft }
  const week = getWeekStart()
  const bestText = text ?? best[week] ?? ''
  const reel = logs.filter(l => l.evening?.didWell).slice(0, 10)

  return (
    <div className="fade-in" style={{ maxWidth: 620, margin: '0 auto', paddingBottom: 40 }}>
      <div className="section-header">
        <div className="section-title">Mindset</div>
        <span style={small}>{getWeekScore()}/100 this week</span>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-title">Prime</div>
        <Prime saved={log?.morning} onDone={saveMorning} />
      </div>

      <div className="card" style={{ marginBottom: 14, display: 'grid', gap: 10 }}>
        <div className="card-title" style={{ margin: 0 }}>Proof</div>
        <div style={small}>{log?.morning?.control ? `Did you do it: “${log.morning.control}”?` : 'Did you keep your process today?'}</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['yes', 'partly', 'no'].map(v => <button key={v} className={`btn ${proof.hit === v ? 'btn-primary' : ''}`} style={{ ...wide, textTransform: 'capitalize' }} onClick={() => setDraft(d => ({ ...d, hit: v }))}>{v}</button>)}
        </div>
        <input value={proof.didWell || ''} placeholder="One thing I did well" aria-label="One thing I did well" onChange={e => setDraft(d => ({ ...d, didWell: e.target.value }))} />
        <button className="btn btn-primary" style={wide} disabled={!proof.hit || !Object.keys(draft).length} onClick={async () => { await saveEvening(proof); setDraft({}) }}>
          {log?.evening?.hit && !Object.keys(draft).length ? 'Saved' : 'Save'}
        </button>
      </div>

      <details className="card" style={{ marginBottom: 14 }}>
        <summary style={{ cursor: 'pointer' }}>Weekly: my best self a year from now {best[week] ? '✓' : ''}</summary>
        <textarea rows={6} style={{ margin: '10px 0' }} value={bestText} onChange={e => setText(e.target.value)} placeholder="It’s a year from now and things went as well as they realistically could. What do you do each day?" aria-label="Best possible self" />
        <button className="btn btn-primary" disabled={text === null || !text.trim()} onClick={async () => { await setDoc(doc(db, 'lo_settings', 'mindset'), { [week]: text }, { merge: true }); setText(null) }}>Save</button>
      </details>

      {reel.length > 0 && (
        <details className="card">
          <summary style={{ cursor: 'pointer' }}>Win reel ({reel.length} recent)</summary>
          {reel.map(l => <div key={l.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>{l.evening.didWell}<div style={small}>{l.date}</div></div>)}
        </details>
      )}
      <button className="btn btn-sm" style={{ ...corner, opacity: 0.6 }} onClick={() => setClassic(true)}>Old data</button>
    </div>
  )
}
