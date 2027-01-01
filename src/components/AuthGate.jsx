import { useEffect, useState } from 'react'
import { onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from '../lib/firebase'

// Nothing that reads the database renders until you are signed in
export default function AuthGate({ children }) {
  const [user, setUser] = useState(undefined)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => onAuthStateChanged(auth, setUser), [])

  if (user) return children

  const login = async e => {
    e.preventDefault()
    setBusy(true); setMessage('')
    try { await signInWithEmailAndPassword(auth, email.trim(), password) }
    catch (err) { setMessage(`Sign-in failed: ${err.code || err.message}`) }
    setBusy(false)
  }
  const reset = async () => {
    if (!email.trim()) return setMessage('Type your email first.')
    try { await sendPasswordResetEmail(auth, email.trim()); setMessage('Check your email for a reset link.') }
    catch (err) { setMessage(err.code || err.message) }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeContent: 'center', padding: 24 }}>
      <div style={{ width: 'min(320px, 86vw)', display: 'grid', gap: 12, textAlign: 'center' }}>
        <img src="/favicon.svg" alt="" width="64" height="64" style={{ justifySelf: 'center' }} />
        <h1>LifeOS</h1>
        {user === undefined ? <p>Loading...</p> : (
          <form onSubmit={login} style={{ display: 'grid', gap: 10 }}>
            <input type="email" autoComplete="username" required placeholder="Email" aria-label="Email" value={email} onChange={e => setEmail(e.target.value)} />
            <input type="password" autoComplete="current-password" required placeholder="Password" aria-label="Password" value={password} onChange={e => setPassword(e.target.value)} />
            <button className="btn btn-primary" type="submit" disabled={busy} style={{ justifyContent: 'center', minHeight: 44 }}>{busy ? 'Signing in...' : 'Sign in'}</button>
            <button className="btn btn-sm" type="button" onClick={reset} style={{ justifyContent: 'center' }}>Forgot password</button>
          </form>
        )}
        {message && <p role="alert">{message}</p>}
      </div>
    </div>
  )
}
