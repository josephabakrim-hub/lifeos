import { useState } from 'react'
import { formatDate } from '../lib/utils'
import SocialView, { CATEGORIES, getCatInfo } from './SocialView'

const CADENCE = { family: 7, inner: 7, close: 14, good: 30 }
const SIZE = { inner: 5, close: 15, good: 50, acquaintances: 150 } // Dunbar guide sizes
const ago = d => d ? Math.round((new Date(formatDate()) - new Date(d)) / 86400000) : null
const recent = (p, days) => (p.contacts || []).filter(d => ago(d) < days).length
const isDue = p => (ago(p.lastContacted) ?? 999) >= (CADENCE[p.category] || 45)
const FILTERS = [
  ['all', 'Everyone', p => !p.archived],
  ['due', 'Due now', p => !p.archived && isDue(p)],
  ['month', 'Talked in 30 days', p => !p.archived && ago(p.lastContacted) !== null && ago(p.lastContacted) < 30],
  ['quiet', 'Quiet 30+ days', p => !p.archived && ago(p.lastContacted) >= 30],
  ['never', 'Never logged', p => !p.archived && !p.lastContacted],
  ['archived', 'Archived', p => p.archived],
]
const chip = on => ({ minHeight: 40, ...(on && { background: '#ec4899', borderColor: '#ec4899', color: '#fff' }) })

function LayerSelect({ value, onChange }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)} aria-label="Layer">
      {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
    </select>
  )
}

function Person({ p, api }) {
  const [open, setOpen] = useState(false)
  const [sure, setSure] = useState(false)
  const [before, setBefore] = useState(null)
  const days = ago(p.lastContacted)
  const cat = getCatInfo(p.category)

  return (
    <div style={{ borderBottom: '1px solid var(--border)', padding: '10px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button onClick={() => setOpen(o => !o)} aria-expanded={open} style={{ flex: 1, textAlign: 'left', background: 'none', border: 0, color: 'inherit', font: 'inherit', cursor: 'pointer' }}>
          <div style={{ fontWeight: 600 }}>{p.name} <span style={{ color: 'var(--text3)' }}>{open ? '▴' : '▾'}</span></div>
          <div style={{ fontSize: 12, color: 'var(--text2)' }}>
            <span style={{ color: cat?.color }}>{cat?.label}</span> · {days === null ? 'never logged' : days === 0 ? 'talked today' : `${days} days ago`}
          </div>
        </button>
        {days !== 0
          ? <button className="btn" style={chip(false)} onClick={() => { setBefore({ lastContacted: p.lastContacted || null, contacts: p.contacts || [] }); api.markContacted(p.id) }}>✓ Talked</button>
          : before ? <button className="btn" onClick={() => api.updatePerson(p.id, before)}>Undo</button> : <span style={{ color: 'var(--green)' }}>✓</span>}
      </div>
      {open && (
        <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
          <input defaultValue={p.name} aria-label="Name" onBlur={e => { const name = e.target.value.trim(); if (name && name !== p.name) api.updatePerson(p.id, { name }) }} />
          <LayerSelect value={cat?.id || p.category} onChange={category => api.updatePerson(p.id, { category })} />
          <input defaultValue={p.note || ''} placeholder="Note: what to ask next time, birthday…" aria-label="Note" onBlur={e => { if (e.target.value !== (p.note || '')) api.updatePerson(p.id, { note: e.target.value }) }} />
          <label>Last talked
            <input type="date" max={formatDate()} value={p.lastContacted || ''} onChange={e => api.updatePerson(p.id, { lastContacted: e.target.value || null })} />
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-sm" onClick={() => p.archived ? api.unarchivePerson(p.id) : api.archivePerson(p.id)}>{p.archived ? 'Restore' : 'Archive'}</button>
            <button className="btn btn-sm btn-danger" onClick={() => sure ? api.deletePerson(p.id) : setSure(true)}>{sure ? 'Tap again to delete' : 'Delete'}</button>
          </div>
        </div>
      )}
    </div>
  )
}

function AddPeople({ people, addPerson }) {
  const [text, setText] = useState('')
  const [layer, setLayer] = useState('close')
  const have = new Set(people.map(p => p.name.trim().toLowerCase()))
  const names = [...new Map(text.split(/[\n,،]/).map(n => n.trim()).filter(n => n && !have.has(n.toLowerCase())).map(n => [n.toLowerCase(), n])).values()]
  return (
    <div className="card" style={{ marginBottom: 16, display: 'grid', gap: 8 }}>
      <textarea rows={4} value={text} onChange={e => setText(e.target.value)} placeholder="One name per line, or separated by commas" aria-label="Names to add" />
      <LayerSelect value={layer} onChange={setLayer} />
      <button className="btn btn-primary" disabled={!names.length} onClick={() => { names.forEach(name => addPerson({ name, category: layer, note: '' })); setText('') }}>
        Add {names.length || ''} {names.length === 1 ? 'person' : 'people'}
      </button>
    </div>
  )
}

export default function SocialHome(api) {
  const { people, loading, getWeekStart, getWeekScore, getCurrentLog, saveLog, addPerson } = api
  const [filter, setFilter] = useState('all')
  const [layer, setLayer] = useState(null)
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [classic, setClassic] = useState(false)
  const [draft, setDraft] = useState({})

  if (loading) return <p style={{ color: 'var(--text3)' }}>Loading...</p>
  if (classic) return <><SocialView {...api} /><button className="btn btn-sm" style={{ position: 'fixed', right: 12, bottom: 12, zIndex: 20 }} onClick={() => setClassic(false)}>← Back</button></>

  const active = people.filter(p => !p.archived)
  const week = active.filter(p => p.lastContacted >= getWeekStart()).length
  const count = id => FILTERS.find(f => f[0] === id)[2]
  const regulars = active.filter(p => recent(p, 90) >= 2).sort((a, b) => recent(b, 90) - recent(a, 90)).slice(0, 5)
  const q = search.trim().toLowerCase()
  const list = people
    .filter(count(filter))
    .filter(p => !layer || getCatInfo(p.category)?.id === layer)
    .filter(p => !q || p.name.toLowerCase().includes(q))
    .sort((a, b) => (a.lastContacted || '').localeCompare(b.lastContacted || ''))

  const log = { ...getCurrentLog(), ...draft }
  const set = patch => setDraft(d => ({ ...d, ...patch }))

  return (
    <div className="fade-in" style={{ maxWidth: 760, margin: '0 auto' }}>
      <div className="section-header">
        <div className="section-title">❤️ Social</div>
        <span style={{ fontWeight: 800 }}>{getWeekScore()}/100</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
        {[[active.length, 'people in your list'], [active.filter(count('month')).length, 'talked in 30 days'], [week, 'talked this week']].map(([n, l]) => (
          <div className="card" key={l} style={{ padding: 14 }}><div style={{ fontSize: 34, fontWeight: 800, lineHeight: 1 }}>{n}</div><div style={{ fontSize: 12, color: 'var(--text2)' }}>{l}</div></div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">Your circles (tap to filter)</div>
        {CATEGORIES.map(c => {
          const n = active.filter(p => getCatInfo(p.category)?.id === c.id).length
          return (
            <button key={c.id} onClick={() => setLayer(layer === c.id ? null : c.id)} aria-pressed={layer === c.id}
              style={{ display: 'grid', gridTemplateColumns: '120px 1fr 60px', alignItems: 'center', gap: 10, width: '100%', minHeight: 32, border: 0, borderRadius: 6, background: layer === c.id ? 'var(--bg4)' : 'none', color: 'inherit', font: 'inherit', fontSize: 13, textAlign: 'left', cursor: 'pointer' }}>
              <span>{c.label}</span>
              <span style={{ height: 8, borderRadius: 4, background: c.color, width: `${active.length ? (n / active.length) * 100 : 0}%` }} />
              <span style={{ textAlign: 'right' }}>{n}{SIZE[c.id] ? ` / ${SIZE[c.id]}` : ''}</span>
            </button>
          )
        })}
        <p style={{ fontSize: 13, color: 'var(--text2)', marginTop: 8 }}>
          {regulars.length ? `You talk to most (90 days): ${regulars.map(p => `${p.name} ${recent(p, 90)}×`).join(', ')}` : 'Who you talk to most will show here after a few weeks of tapping “Talked”.'}
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
        {FILTERS.map(([id, label, test]) => <button key={id} className="btn" style={chip(filter === id)} onClick={() => setFilter(id)}>{label} {people.filter(test).length}</button>)}
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search names" aria-label="Search names" />
        <button className="btn btn-primary" style={{ whiteSpace: 'nowrap' }} onClick={() => setAdding(a => !a)}>{adding ? 'Close' : '+ Add people'}</button>
      </div>
      {adding && <AddPeople people={people} addPerson={addPerson} />}

      <div className="card" style={{ marginBottom: 16, paddingTop: 4, paddingBottom: 4 }}>
        {list.map(p => <Person key={p.id} p={p} api={api} />)}
        {!list.length && <p style={{ padding: '14px 0', color: 'var(--text2)' }}>No one matches.{layer && ' Tap the circle again to clear it.'}</p>}
      </div>

      <div className="card" style={{ display: 'grid', gap: 10 }}>
        <div className="card-title" style={{ margin: 0 }}>This week</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {[1, 2, 3, 4, 5].map(n => <button key={n} className="btn" style={{ flex: 1, justifyContent: 'center', ...chip(log.quality === n) }} onClick={() => set({ quality: n })} aria-label={`Social quality ${n} of 5`}>{n}</button>)}
        </div>
        <button className="btn" style={chip(!!log.metNew)} onClick={() => set({ metNew: !log.metNew })}>I met someone new</button>
        <input value={log.doNext || ''} onChange={e => set({ doNext: e.target.value })} placeholder="One thing to do next week" aria-label="One thing to do next week" />
        <button className="btn btn-primary" disabled={!Object.keys(draft).length || !log.quality} onClick={async () => { await saveLog(draft); setDraft({}) }}>Save week</button>
      </div>
      <button className="btn btn-sm" style={{ position: 'fixed', right: 12, bottom: 12, fontSize: 11, opacity: 0.6, zIndex: 20 }} onClick={() => setClassic(true)}>Old view</button>
    </div>
  )
}
