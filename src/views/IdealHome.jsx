import { useState } from 'react'
import { formatDate, getWeekStart } from '../lib/utils'
import { isHabitScheduledOn } from '../hooks/useHabits'
import IdealJosephView from './IdealJosephView'

const WIN_ROWS = 5 // rows that must reach Win for a winning week
const CYCLES = ['2027-01-04', '2027-04-05', '2027-07-05', '2027-10-04']
// key, label, unit, Floor, Win, Ideal
const ROWS = [
  ['habits', 'Habits done', '%', 60, 85, 95],
  ['deep', 'Deep work', 'h', 10, 20, 28],
  ['strength', 'Strength sessions', '', 1, 2, 3],
  ['cardio', 'Cardio', 'min', 60, 150, 180],
  ['sleep', 'Sleep per night', 'h', 6.5, 7, 7.5],
  ['reading', 'Reading', 'h', 1, 3, 6],
  ['meditation', 'Meditation', 'days', 2, 4, 6],
]

const addDays = (date, n) => { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + n); return formatDate(d) }
const round = n => Math.round(n * 10) / 10

function measure(from, { habitsData, weeklyData, fitnessData, mentalData, learnData }) {
  const to = addDays(from, 6)
  const inWeek = x => x.date >= from && x.date <= to
  const today = formatDate()

  let due = 0, done = 0
  for (let i = 0; i < 7; i++) {
    const day = addDays(from, i)
    if (day > today) break
    habitsData.habits
      .filter(h => h.active && (!h.createdAt || formatDate(new Date(h.createdAt)) <= day) && isHabitScheduledOn(h, day))
      .forEach(h => { due++; if (habitsData.logs.some(l => l.habitId === h.id && l.date === day && l.done)) done++ })
  }

  const workouts = fitnessData.workouts.filter(inWeek)
  const sleeps = fitnessData.metrics.filter(m => inWeek(m) && m.sleep).map(m => m.sleep)
  return {
    habits: due ? Math.round((done / due) * 100) : 0,
    deep: round(Number(weeklyData.plans.find(p => p.weekStart === from)?.deepWorkHours) || 0),
    strength: workouts.reduce((s, w) => s + (w.type === 'resistance' ? 1 : ['pullups', 'pushups', 'dips', 'situps'].includes(w.type) ? 0.5 : 0), 0),
    cardio: Math.round(workouts.reduce((s, w) => s + (w.duration || 0) * (['zone2', 'hiit', 'jogging'].includes(w.type) ? 1 : w.type === 'walk' ? 0.5 : 0), 0)),
    sleep: sleeps.length ? round(sleeps.reduce((a, b) => a + b, 0) / sleeps.length) : 0,
    reading: round(learnData.learnings.filter(l => inWeek(l) && l.type !== 'book_extract').reduce((s, l) => s + (l.duration || 0), 0)),
    meditation: mentalData.logs.filter(l => inWeek(l) && l.evening?.practices?.meditation).length,
  }
}

const atLeast = (values, col) => ROWS.filter(r => values[r[0]] >= r[col]).length

export default function IdealHome(props) {
  const [classic, setClassic] = useState(false)
  const corner = { position: 'fixed', right: 12, bottom: 12, fontSize: 11, zIndex: 20 }
  if (classic) return <><IdealJosephView {...props} /><button className="btn btn-sm" style={corner} onClick={() => setClassic(false)}>← Back</button></>

  const thisWeek = getWeekStart()
  const now = measure(thisWeek, props)
  const won = atLeast(now, 4)
  const verdict = won >= WIN_ROWS ? ['Winning week', 'var(--green)']
    : atLeast(now, 3) === ROWS.length ? ['Floor held', 'var(--blue)']
    : ['In progress', 'var(--amber)']

  const cycle = [...CYCLES].reverse().find(c => c <= thisWeek)
  const weeks = cycle ? Array.from({ length: 12 }, (_, i) => {
    const start = addDays(cycle, i * 7)
    return { start, n: i + 1, won: start <= thisWeek && atLeast(measure(start, props), 4) >= WIN_ROWS, future: start > thisWeek }
  }) : []
  const wins = weeks.filter(w => w.won).length

  return (
    <div className="fade-in" style={{ maxWidth: 680, margin: '0 auto', paddingBottom: 40 }}>
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 30, fontWeight: 800, color: verdict[1] }}>{verdict[0]}</div>
        <div style={{ color: 'var(--text2)' }}>{won} of {ROWS.length} at Win. {WIN_ROWS} wins the week.</div>
        {cycle ? (
          <>
            <div style={{ fontWeight: 700, margin: '16px 0 8px' }}>{wins} of 12 weeks won this cycle</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 4 }}>
              {weeks.map(w => <div key={w.n} title={`Week ${w.n}`} style={{ height: 28, borderRadius: 4, background: w.won ? 'var(--green)' : 'var(--bg4)', opacity: w.future ? 0.4 : 1, border: w.start === thisWeek ? '2px solid var(--accent2)' : 'none' }} />)}
            </div>
          </>
        ) : <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 8 }}>Winning weeks start counting on Monday, Jan 4.</p>}
      </div>

      {ROWS.map(([key, label, unit, floor, win, ideal]) => {
        const v = now[key]
        const color = v >= win ? 'var(--green)' : v >= floor ? 'var(--blue)' : 'var(--amber)'
        const next = v < floor ? ['Floor', floor] : v < win ? ['Win', win] : v < ideal ? ['Ideal', ideal] : null
        return (
          <div key={key} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{label}</span><strong style={{ color }}>{v} {unit}</strong>
            </div>
            <div style={{ position: 'relative', height: 8, background: 'var(--bg4)', borderRadius: 4, margin: '6px 0' }}>
              <div style={{ height: '100%', borderRadius: 4, background: color, width: `${Math.min(100, (v / ideal) * 100)}%` }} />
              {[floor, win].map(m => <i key={m} style={{ position: 'absolute', top: -2, height: 12, width: 2, background: 'var(--text2)', left: `${(m / ideal) * 100}%` }} />)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>Floor {floor} · Win {win} · Ideal {ideal}{next ? ` — ${round(next[1] - v)} ${unit} to ${next[0]}` : ' — reached'}</div>
          </div>
        )
      })}
      <button className="btn btn-sm" style={{ ...corner, opacity: 0.6 }} onClick={() => setClassic(true)}>Old view</button>
    </div>
  )
}
