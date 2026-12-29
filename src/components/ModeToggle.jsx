import { useVisibility } from '../lib/visibility'

export default function ModeToggle() {
  const { mode, setMode } = useVisibility()
  const next = mode === 'dark' ? 'light' : 'dark'
  return (
    <button className="btn btn-sm" onClick={() => setMode(next)} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      {mode === 'dark' ? '☀️' : '🌙'}
    </button>
  )
}
