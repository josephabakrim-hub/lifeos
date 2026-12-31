import { formatDate, getWeekStart } from '../lib/utils'

const CYCLES = ['2027-01-04', '2027-04-05', '2027-07-05', '2027-10-04']
const TARGET = 85
const addDays = (date, n) => { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + n); return formatDate(d) }
const nice = date => new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const small = { fontSize: 12, color: 'var(--text2)' }

// Execution score: share of the week's written goals that got done
function execution(plan) {
  const goals = (plan?.goals || []).filter(g => g.text?.trim())
  return goals.length ? Math.round((goals.filter(g => g.done).length / goals.length) * 100) : null
}

export default function CycleMap({ plans, goals }) {
  const week = getWeekStart()
  let index = CYCLES.reduce((found, start, i) => (start <= week ? i : found), -1)
  const before = index === -1
  if (before) index = 0
  const start = CYCLES[index]
  const weeks = Array.from({ length: 13 }, (_, i) => {
    const from = addDays(start, i * 7)
    return { n: i + 1, from, score: from <= week ? execution(plans.find(p => p.weekStart === from)) : null }
  })
  const now = weeks.find(w => w.from === week)
  const scored = weeks.slice(0, 12).filter(w => w.score !== null)
  const average = scored.length ? Math.round(scored.reduce((s, w) => s + w.score, 0) / scored.length) : null
  const thisWeek = execution(plans.find(p => p.weekStart === week))
  const active = goals.filter(g => g.status === 'active').sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).slice(0, 3)
  const day = new Date().getDay()
  const step = now?.n === 13 ? 'Review week: score the cycle and set new 12-week goals.'
    : day === 1 ? 'Monday: write this week’s goals below. They are your tactics.'
    : day === 0 ? 'Sunday: tick what you finished, score the week and reflect.'
    : 'Today: do the next unticked goal below.'
  const color = s => (s >= TARGET ? 'var(--green)' : 'var(--amber)')

  return (
    <div className="card" style={{ marginBottom: 16, display: 'grid', gap: 16 }}>
      <div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>
          {before ? `Cycle 1 starts Monday, ${nice(start)}` : now ? `Cycle ${index + 1} · Week ${now.n} of ${now.n === 13 ? 13 : 12}` : `Cycle ${index + 1} finished`}
        </div>
        <div style={small}>12 weeks is your “year”. Each week counts like a month.</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(48px, 1fr))', gap: 5 }}>
        {weeks.map(w => (
          <div key={w.n} style={{ textAlign: 'center', borderRadius: 8, padding: '6px 2px', background: 'var(--bg3)', border: w.from === week ? '2px solid var(--accent)' : `1px ${w.n === 13 ? 'dashed' : 'solid'} var(--border2)` }}>
            <div style={{ ...small, fontSize: 11 }}>{w.n === 13 ? 'Review' : `W${w.n}`}</div>
            <div style={{ fontWeight: 800, color: w.score === null ? 'var(--text3)' : color(w.score) }}>{w.score === null ? '–' : w.score}</div>
            <div style={{ ...small, fontSize: 9 }}>{nice(w.from)}</div>
          </div>
        ))}
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <strong>This week’s execution</strong>
          <strong style={{ color: thisWeek === null ? 'var(--text3)' : color(thisWeek) }}>{thisWeek === null ? 'No goals saved yet' : `${thisWeek}%`}</strong>
        </div>
        <div style={{ position: 'relative', height: 10, background: 'var(--bg4)', borderRadius: 5, margin: '6px 0' }}>
          <div style={{ width: `${thisWeek || 0}%`, height: '100%', borderRadius: 5, background: color(thisWeek) }} />
          <i style={{ position: 'absolute', left: `${TARGET}%`, top: -3, height: 16, width: 2, background: 'var(--text)' }} />
        </div>
        <div style={small}>Aim for {TARGET}%.{average !== null && ` Cycle average so far: ${average}%.`}</div>
      </div>

      <div>
        <strong>1. Your 12-week goals</strong>
        {active.length ? active.map(g => (
          <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '4px 0' }}>
            <span>{g.title}</span><span style={small}>{g.progress || 0}%</span>
          </div>
        )) : <div style={small}>Add up to three in the Goals tab.</div>}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', ...small }}>
        {['2. Plan the week', '3. Do it daily', '4. Score it', '5. Review and adjust'].map((s, i) => (
          <span key={s} style={{ padding: '5px 10px', borderRadius: 20, border: '1px solid var(--border2)' }}>{s}{i < 3 ? ' →' : ' ↻'}</span>
        ))}
      </div>
      <div style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--accent-glow)', fontWeight: 600 }}>👉 {step}</div>
    </div>
  )
}
