import { useState } from 'react'
import { GROUPS, useVisibility } from '../lib/visibility'

export default function SettingsGear() {
  const [open, setOpen] = useState(false)
  const { show, toggle, theme, setTheme } = useVisibility()
  return (
    <>
      <button className="btn btn-sm" onClick={() => setOpen(true)} aria-label="Display settings">⚙️</button>
      {open && (
        <div className="modal-overlay" onClick={() => setOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ color: 'var(--text)' }}>
            <div className="modal-title">Settings</div>
            <div className="card-title" style={{ marginBottom: 8 }}>Theme</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
              {[['original', 'Original (dark)'], ['modern', 'Modern (light)'], ['gold', 'Gold (navy)'], ['bloom', 'Bloom (colourful)']].map(([id, label]) => (
                <button key={id} className={`btn ${theme === id ? 'btn-primary' : ''}`} aria-pressed={theme === id} onClick={() => setTheme(id)}>{label}</button>
              ))}
            </div>
            {Object.entries(GROUPS).map(([title, items]) => (
              <div key={title} style={{ marginBottom: 16 }}>
                <div className="card-title" style={{ marginBottom: 4 }}>{title}</div>
                {items.map(([id, label]) => (
                  <label key={id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 40, fontSize: 14, color: 'var(--text)', cursor: 'pointer' }}>
                    {label}
                    <input type="checkbox" checked={show(id)} onChange={() => toggle(id)} style={{ width: 20, height: 20 }} />
                  </label>
                ))}
              </div>
            ))}
            <p style={{ fontSize: 12, color: 'var(--text2)' }}>Hiding only changes what you see. Your data and Life Score stay the same.</p>
            <div className="modal-footer"><button className="btn btn-primary" onClick={() => setOpen(false)}>Done</button></div>
          </div>
        </div>
      )}
    </>
  )
}
