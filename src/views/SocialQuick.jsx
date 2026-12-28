import { useState } from 'react'
import { formatDate } from '../lib/utils'

// Days before someone counts as due, by layer
const CADENCE = { family: 7, inner: 7, close: 14, good: 30 }
const daysSince = d => d ? Math.round((new Date(formatDate()) - new Date(d)) / 86400000) : null
const tap = on => ({ minHeight: 44, justifyContent: 'center', ...(on && { background: '#ec4899', borderColor: '#ec4899', color: '#fff' }) })

export default function SocialQuick({ people, categories, currentLog, saveLog, markContacted, updatePerson, addPerson, weekStart }) {
  const [search, setSearch] = useState('')
  const [layer, setLayer] = useState('close')
  const [all, setAll] = useState(false)
  const [undo, setUndo] = useState({})
  const [draft, setDraft] = useState({})

  const active = people.filter(p => !p.archived)
  const info = id => categories.find(c => c.id === id)
  const overdue = p => (daysSince(p.lastContacted) ?? 999) - (CADENCE[p.category] || 45)
  const today = formatDate()
  const done = active.filter(p => p.lastContacted >= weekStart)
  const due = active.filter(p => overdue(p) >= 0 && !(p.lastContacted >= weekStart)).sort((a, b) => overdue(b) - overdue(a))
  const q = search.trim().toLowerCase()
  const list = q ? active.filter(p => p.name.toLowerCase().includes(q)) : all ? due : due.slice(0, 5)

  const talked = p => { setUndo(u => ({ ...u, [p.id]: p.lastContacted || null })); markContacted(p.id) }
  const revert = p => updatePerson(p.id, { lastContacted: undo[p.id] })

  const form = { ...currentLog, ...draft }
  const set = patch => setDraft(d => ({ ...d, ...patch }))
  const changed = Object.keys(draft).length > 0
  const save = async () => {
    const data = { quality: form.quality, connected: form.connected || '', metNew: !!form.metNew, metNewNote: form.metNewNote || '', doNext: form.doNext || '' }
    await saveLog(data)
    setDraft({})
  }

  const row = p => (
    <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600 }}>{p.name}</div>
        <div style={{ fontSize: 12, color: 'var(--text2)' }}>
          {info(p.category)?.label}, {p.lastContacted ? (daysSince(p.lastContacted) ? `${daysSince(p.lastContacted)} days ago` : 'today') : 'not logged yet'}
        </div>
      </div>
      {p.lastContacted === today
        ? (p.id in undo ? <button className="btn" style={tap()} onClick={() => revert(p)}>Undo</button> : <span style={{ color: 'var(--green)' }}>✓ Today</span>)
        : <button className="btn" style={tap()} onClick={() => talked(p)}>✓ Talked</button>}
    </div>
  )

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">Who did you talk to?</div>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search or add a name" aria-label="Search or add a name" />
        {list.map(row)}
        {!q && !due.length && <p style={{ padding: '12px 0', color: 'var(--text2)' }}>Nobody is due right now.</p>}
        {!q && due.length > 5 && <button className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => setAll(a => !a)}>{all ? 'Show fewer' : `Show all ${due.length} due`}</button>}
        {q && !active.some(p => p.name.toLowerCase() === q) && (
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <select value={layer} onChange={e => setLayer(e.target.value)} aria-label="Layer">
              {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <button className="btn btn-primary" style={{ whiteSpace: 'nowrap' }} onClick={() => { addPerson({ name: search.trim(), category: layer, note: '' }); setSearch('') }}>Add person</button>
          </div>
        )}
        {!q && done.length > 0 && <p style={{ marginTop: 12, fontSize: 13, color: 'var(--green)' }}>This week: {done.map(p => p.name).join(', ')}</p>}
      </div>

      <div className="card">
        <div className="card-title">Your week in 20 seconds</div>
        <label>How was your social life?</label>
        <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
          {[1, 2, 3, 4, 5].map(n => <button key={n} className="btn" style={{ flex: 1, ...tap(form.quality === n) }} onClick={() => set({ quality: n })}>{n}</button>)}
        </div>
        <label>You felt</label>
        <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
          {['Connected', 'Somewhat', 'Isolated'].map(v => <button key={v} className="btn" style={{ flex: 1, ...tap(form.connected === v) }} onClick={() => set({ connected: v })}>{v}</button>)}
        </div>
        <button className="btn" style={{ marginBottom: 14, ...tap(!!form.metNew) }} onClick={() => set({ metNew: !form.metNew })}>I met someone new</button>
        {form.metNew && <input style={{ marginBottom: 14 }} value={form.metNewNote || ''} onChange={e => set({ metNewNote: e.target.value })} placeholder="Who, and where?" aria-label="Who did you meet" />}
        <input value={form.doNext || ''} onChange={e => set({ doNext: e.target.value })} placeholder="One thing to do next week" aria-label="One thing to do next week" />
        <button className="btn btn-primary" style={{ width: '100%', minHeight: 44, justifyContent: 'center', marginTop: 14 }} disabled={!form.quality || (!changed && !!currentLog)} onClick={save}>
          {currentLog && !changed ? 'Saved' : 'Save week'}
        </button>
      </div>
    </div>
  )
}
