import { useEffect, useState } from 'react'
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { auth } from '../lib/firebase'

// Nothing that reads the database renders until you are signed in
export default function AuthGate({ children }) {
  const [user, setUser] = useState(undefined)
  const [error, setError] = useState('')
  useEffect(() => onAuthStateChanged(auth, setUser), [])

  if (user) return children
  const login = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(e => setError(e.code || e.message))

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 16, textAlign: 'center', padding: 24 }}>
      <img src="/favicon.svg" alt="" width="64" height="64" />
      <h1>LifeOS</h1>
      {user === undefined ? <p>Loading...</p> : <button className="btn btn-primary" onClick={login}>Sign in with Google</button>}
      {error && <p role="alert">Sign-in failed: {error}</p>}
    </div>
  )
}

export const logOut = () => signOut(auth)
