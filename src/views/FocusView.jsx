import SettingsGear from '../components/SettingsGear'
import { useVisibility } from '../lib/visibility'
import { useState } from 'react'
import { formatDate, getWeekStart } from '../lib/utils'
import { isHabitScheduledOn } from '../hooks/useHabits'
import '../styles/focus.css'

const WORKOUTS = [['resistance', 'Lift'], ['zone2', 'Zone 2'], ['jogging', 'Jog'], ['walk', 'Walk']]
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

function Check({ done, onClick, children }) {
  return (
    <button className={`fx-check ${done ? 'is-done' : ''}`} onClick={onClick} aria-pressed={done}>
      <span className="fx-box">{done ? '✓' : ''}</span>
      <span>{children}</span>
    </button>
  )
}

function Scale({ label, value, onPick }) {
  return (
    <div className="fx-row">
      <span>{label}</span>
      <div className="fx-scale">
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} className={value === n ? 'on' : ''} onClick={() => onPick(n)} aria-label={`${label} ${n} of 5`}>{n}</button>
        ))}
      </div>
    </div>
  )
}

function Today({ habitsData, fitnessData, mentalData, socialData, goalsData, onOpen }) {
  const { show } = useVisibility()
  const today = formatDate()
  const [minutes, setMinutes] = useState(45)
  const [draft, setDraft] = useState({})

  const habits = habitsData.habits.filter(h => h.active && isHabitScheduledOn(h, today))
  const isDone = h => habitsData.logs.some(l => l.habitId === h.id && l.date === today && l.done)
  const log = mentalData.getTodayLog()
  const morning = log?.morning
  const evening = log?.evening
  const sleep = fitnessData.metrics.find(m => m.date === today)?.sleep
  const workouts = fitnessData.workouts.filter(w => w.date === today)
  const actions = goalsData.getNextActions()
  const people = socialData.people
    .filter(p => !p.archived && p.lastContacted !== today)
    .sort((a, b) => (a.lastContacted || '').localeCompare(b.lastContacted || ''))
    .slice(0, 3)

  const checks = [...(show('habits') ? habits.map(isDone) : []), ...(show('fitness') ? [!!sleep] : []), ...(show('mental') ? [!!morning, !!evening] : [])]
  const left = checks.filter(x => !x).length

  // Evening is saved only on request, so a half-filled one never counts
  const ev = { stress: evening?.stress, clarity: evening?.clarity, meditation: evening?.practices?.meditation, ...draft }
  const saveEvening = async () => {
    await mentalData.saveEvening({
      ...evening,
      stress: ev.stress,
      clarity: ev.clarity,
      practices: { ...evening?.practices, meditation: !!ev.meditation },
    })
    setDraft({})
  }

  return (
    <>
      <h1 className="fx-title">{left ? `${left} left today` : 'Today is complete'}</h1>
      <div className="fx-rail">{checks.map((c, i) => <i key={i} className={c ? 'on' : ''} />)}</div>

      {show('goals') && actions.length > 0 && (
        <section>
          <h2>Do first</h2>
          {actions.map(a => (
            <Check key={a.goalId + a.id} done={false} onClick={() => goalsData.toggleTask(a.goalId, a.milestoneIndex, a.id)}>
              {a.text}<small>{a.goalTitle}</small>
            </Check>
          ))}
        </section>
      )}

      {show('habits') && (
      <section>
        <h2>Habits</h2>
        {habits.map(h => (
          <Check key={h.id} done={isDone(h)} onClick={() => habitsData.toggleHabitLog(h.id, today)}>
            {h.icon} {h.name || h.title}
          </Check>
        ))}
        {!habits.length && <button className="fx-link" onClick={() => onOpen('habits')}>Add a habit in the full app</button>}
      </section>
      )}

      {show('fitness') && (
      <section>
        <h2>Body</h2>
        <label className="fx-row">
          <span>Sleep (hours)</span>
          <input key={sleep || 'none'} type="number" inputMode="decimal" step="0.5" min="0" max="16" defaultValue={sleep || ''}
            onBlur={e => { const v = parseFloat(e.target.value); if (v > 0 && v <= 16 && v !== sleep) fitnessData.logMetrics({ sleep: v }) }} />
        </label>
        <label className="fx-row">
          <span>Workout minutes</span>
          <input type="number" inputMode="numeric" min="1" value={minutes} onChange={e => setMinutes(e.target.value)} />
        </label>
        <div className="fx-chips">
          {WORKOUTS.map(([type, label]) => (
            <button key={type} onClick={() => { const d = parseInt(minutes); if (d > 0) fitnessData.logWorkout({ type, duration: d, notes: '' }) }}>+ {label}</button>
          ))}
        </div>
        {workouts.map(w => (
          <div className="fx-row fx-muted" key={w.id}>
            <span>{WORKOUTS.find(x => x[0] === w.type)?.[1] || w.type}, {w.duration || 0} min</span>
            <button className="fx-link" onClick={() => fitnessData.deleteWorkout(w.id)}>Remove</button>
          </div>
        ))}
      </section>
      )}

      {show('mental') && (
      <section>
        <h2>Morning</h2>
        <Scale label="Mood" value={morning?.mood} onPick={mood => mentalData.saveMorning({ ...morning, mood })} />
        <input key={log?.id || 'new'} placeholder="Today’s intention" aria-label="Today’s intention" defaultValue={morning?.intention || ''}
          onBlur={e => { const intention = e.target.value.trim(); if (intention !== (morning?.intention || '')) mentalData.saveMorning({ ...morning, intention }) }} />
      </section>
      )}

      {show('mental') && (
      <section>
        <h2>Evening</h2>
        <Scale label="Stress" value={ev.stress} onPick={stress => setDraft(d => ({ ...d, stress }))} />
        <Scale label="Clarity" value={ev.clarity} onPick={clarity => setDraft(d => ({ ...d, clarity }))} />
        <Check done={!!ev.meditation} onClick={() => setDraft(d => ({ ...d, meditation: !ev.meditation }))}>Meditated</Check>
        <button className="fx-save" disabled={!ev.stress || !ev.clarity || !Object.keys(draft).length} onClick={saveEvening}>
          {evening && !Object.keys(draft).length ? 'Evening saved' : 'Save evening'}
        </button>
      </section>
      )}

      {show('social') && people.length > 0 && (
        <section>
          <h2>Reach out to someone</h2>
          {people.map(p => (
            <div className="fx-row" key={p.id}>
              <span>{p.name}</span>
              <button className="fx-link" onClick={() => socialData.markContacted(p.id)}>Mark contacted</button>
            </div>
          ))}
        </section>
      )}

      {show('learning') && <section className="fx-chips">
        <button onClick={() => onOpen('learn')}>Log learning</button>
      </section>}
    </>
  )
}

function Week({ weeklyData, onOpen }) {
  const plan = weeklyData.getCurrentPlan()
  const goals = plan?.goals?.length ? plan.goals : [0, 1, 2].map(() => ({ text: '', done: false }))
  const days = plan?.deepWorkDays || (plan?.deepWorkHours ? { mon: String(plan.deepWorkHours) } : {})
  const todayKey = DAYS[(new Date().getDay() + 6) % 7]
  const total = Object.values(days).reduce((s, v) => s + (parseFloat(v) || 0), 0)

  const saveGoal = (i, patch) => weeklyData.savePlan({ goals: goals.map((g, j) => j === i ? { ...g, ...patch } : g) })
  const saveHours = value => {
    const next = { ...days, [todayKey]: value }
    weeklyData.savePlan({ goals, deepWorkDays: next, deepWorkHours: Object.values(next).reduce((s, v) => s + (parseFloat(v) || 0), 0) })
  }

  return (
    <>
      <h1 className="fx-title">This week</h1>
      <section>
        <h2>Goals</h2>
        {goals.map((g, i) => (
          <div className="fx-goal" key={`${plan?.id}-${i}`}>
            <input type="checkbox" checked={!!g.done} disabled={!g.text} onChange={() => saveGoal(i, { done: !g.done })} aria-label={`Goal ${i + 1} done`} />
            <input defaultValue={g.text} placeholder={`Goal ${i + 1}`} onBlur={e => { if (e.target.value !== g.text) saveGoal(i, { text: e.target.value }) }} />
          </div>
        ))}
      </section>
      <section>
        <h2>Deep work, {total} of 28 hours</h2>
        <label className="fx-row">
          <span>Hours today</span>
          <input key={`${plan?.id}-${days[todayKey]}`} type="number" inputMode="decimal" step="0.5" min="0" max="16" defaultValue={days[todayKey] || ''}
            onBlur={e => { if (e.target.value !== String(days[todayKey] || '')) saveHours(e.target.value) }} />
        </label>
      </section>
      <section className="fx-chips"><button onClick={() => onOpen('weekly')}>Open weekly review</button></section>
    </>
  )
}

function Goals({ goalsData, onOpen }) {
  const active = goalsData.goals.filter(g => g.status === 'active')
  return (
    <>
      <h1 className="fx-title">{active.length} active {active.length === 1 ? 'goal' : 'goals'}</h1>
      <section>
        {active.map(g => {
          const next = goalsData.getNextActions().find(a => a.goalId === g.id)
          return (
            <div className="fx-item" key={g.id}>
              <div className="fx-row"><strong>{g.title}</strong><span>{g.progress || 0}%</span></div>
              <progress max="100" value={g.progress || 0} />
              <div className="fx-muted">{next ? `Next: ${next.text}` : 'No next action set'}</div>
            </div>
          )
        })}
      </section>
      <section className="fx-chips"><button onClick={() => onOpen('goals')}>Edit goals</button></section>
    </>
  )
}

export default function FocusView({ lifeScore, onExit, onOpen, ...data }) {
  const [tab, setTab] = useState('Today')
  const loading = ['habitsData', 'weeklyData', 'fitnessData', 'mentalData', 'socialData', 'goalsData'].some(k => data[k].loading)
  const { show } = useVisibility()
  const screens = ['Today', 'Week', 'Goals'].filter(t => t === 'Today' || show(t === 'Week' ? 'weekly' : 'goals'))
  const Screen = { Today, Week, Goals }[screens.includes(tab) ? tab : 'Today']

  return (
    <div className="fx">
      <div className="fx-page">
        <header className="fx-top">
          <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}<small>Life score {lifeScore}</small></span>
          <div style={{ display: 'flex', gap: 8 }}><SettingsGear /><button className="btn btn-sm" onClick={onExit}>Full app</button></div>
        </header>
        {loading ? <p className="fx-muted">Loading your data…</p> : <Screen {...data} onOpen={onOpen} />}
      </div>
      <nav className="fx-nav">
        {screens.map(t => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
      </nav>
    </div>
  )
}
