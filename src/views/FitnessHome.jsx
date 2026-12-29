import { useState } from 'react'
import { formatDate, getWeekStart } from '../lib/utils'
import FitnessView from './FitnessView'

const PLAN = {
  A: ['Barbell or machine squat 3 × 6–10', 'Bench press 3 × 6–10', 'Lat pulldown 3 × 8–12', 'Dumbbell lateral raise 3 × 12–20', 'Romanian deadlift 3 × 8–10', 'Cable crunch 3 × 10–15'],
  B: ['Leg press 3 × 8–12', 'Incline dumbbell press 3 × 8–12', 'Seated cable row 3 × 8–12', 'Dumbbell shoulder press 3 × 8–12', 'Hamstring curl 3 × 10–15', 'Curls and triceps pushdowns 2 × 10–15 each'],
}
const FOOD = [['protein', 'Protein at every meal'], ['plants', 'Vegetables or fruit twice or more'], ['water', 'Mostly water, no sugary drinks'], ['whole', 'No fried or ultra-processed junk'], ['home', 'Cooked at least one meal']]
const CARDIO = [['walk', 'Walk'], ['zone2', 'Swim or cycle'], ['jogging', 'Jog']]
const small = { fontSize: 13, color: 'var(--text2)' }
const wide = { justifyContent: 'center', minHeight: 44 }

export default function FitnessHome(api) {
  const { workouts, metrics, loading, logWorkout, deleteWorkout, logMetrics, getWeekScore } = api
  const [classic, setClassic] = useState(false)
  const [picked, setPicked] = useState(null)
  const [minutes, setMinutes] = useState(30)

  const corner = { position: 'fixed', right: 12, bottom: 12, fontSize: 11, zIndex: 20 }
  if (loading) return <p style={small}>Loading...</p>
  if (classic) return <><FitnessView {...api} /><button className="btn btn-sm" style={corner} onClick={() => setClassic(false)}>← Back</button></>

  const today = formatDate()
  const week = workouts.filter(w => w.date >= getWeekStart() && w.date <= today)
  const strength = week.filter(w => w.type === 'resistance').length
  const last = workouts.find(w => w.plan)?.plan
  const plan = picked || (last === 'A' ? 'B' : 'A')
  const todays = workouts.filter(w => w.date === today)
  const me = metrics.find(m => m.date === today) || {}
  const eat = me.eat || {}
  const latest = key => metrics.find(m => m[key])
  const saveNumber = (key, max) => e => { const v = parseFloat(e.target.value); if (v > 0 && v <= max && v !== me[key]) logMetrics({ [key]: v }) }

  const number = (key, label, max, step) => (
    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48, margin: 0, color: 'var(--text)' }}>
      <span>{label}{latest(key) && !me[key] ? <span style={small}> · last {latest(key)[key]}</span> : ''}</span>
      <input key={`${key}-${me[key]}`} type="number" inputMode="decimal" step={step} defaultValue={me[key] || ''} onBlur={saveNumber(key, max)} style={{ width: 90 }} />
    </label>
  )

  return (
    <div className="fade-in" style={{ maxWidth: 620, margin: '0 auto', paddingBottom: 40 }}>
      <div className="section-header">
        <div className="section-title">Fitness</div>
        <span style={small}>{getWeekScore()}/100 this week</span>
      </div>

      <div className="card" style={{ marginBottom: 14, display: 'grid', gap: 8 }}>
        <div className="card-title" style={{ margin: 0 }}>Train · {strength} of 3 strength sessions</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['A', 'B'].map(p => <button key={p} className={`btn ${plan === p ? 'btn-primary' : ''}`} style={{ ...wide, flex: 1 }} onClick={() => setPicked(p)}>Workout {p}</button>)}
        </div>
        {PLAN[plan].map(x => <div key={x} style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>{x}</div>)}
        <div style={small}>Stop each set 1–2 reps before failure. When every set hits the top number, add a little weight next time.</div>
        <button className="btn btn-primary" style={wide} onClick={() => { logWorkout({ type: 'resistance', plan, duration: 60 }); setPicked(null) }}>Done: log workout {plan}</button>
      </div>

      <div className="card" style={{ marginBottom: 14, display: 'grid', gap: 8 }}>
        <div className="card-title" style={{ margin: 0 }}>Move</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {[15, 30, 45, 60].map(m => <button key={m} className={`btn ${minutes === m ? 'btn-primary' : ''}`} style={{ ...wide, flex: 1 }} onClick={() => setMinutes(m)}>{m} min</button>)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {CARDIO.map(([type, label]) => <button key={type} className="btn" style={{ ...wide, flex: 1 }} onClick={() => logWorkout({ type, duration: minutes })}>+ {label}</button>)}
        </div>
        {todays.map(w => (
          <div key={w.id} style={{ display: 'flex', justifyContent: 'space-between', ...small }}>
            <span>✓ {w.plan ? `Workout ${w.plan}` : CARDIO.find(c => c[0] === w.type)?.[1] || w.type}, {w.duration || 0} min</span>
            <button className="btn btn-sm" onClick={() => deleteWorkout(w.id)}>Remove</button>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-title" style={{ marginBottom: 4 }}>Eat clean today</div>
        {FOOD.map(([key, label]) => (
          <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 44, margin: 0, color: 'var(--text)', cursor: 'pointer' }}>
            <input type="checkbox" checked={!!eat[key]} onChange={() => logMetrics({ eat: { ...eat, [key]: !eat[key] } })} style={{ width: 20, height: 20 }} />
            {label}
          </label>
        ))}
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 4 }}>Recover and track</div>
        {number('sleep', 'Sleep last night (h)', 16, 0.5)}
        {number('weight', 'Weight (kg), weekly', 300, 0.1)}
        {number('waist', 'Waist (cm), weekly', 200, 0.5)}
      </div>
      <button className="btn btn-sm" style={{ ...corner, opacity: 0.6 }} onClick={() => setClassic(true)}>Old data</button>
    </div>
  )
}
