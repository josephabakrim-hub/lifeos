import { createContext, useContext, useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from './firebase'

export const GROUPS = {
  Sections: [['habits', 'Habits'], ['weekly', 'Weekly'], ['fitness', 'Fitness'], ['mental', 'Mental'], ['social', 'Social'], ['learning', 'Learning'], ['goals', 'Goals'], ['ideal', 'Ideal Joseph']],
  'Extra blocks': [['banners', 'Reminder banners'], ['snapshot', 'Dashboard: today snapshot'], ['checklist', 'Dashboard: daily checklist'], ['activeGoals', 'Dashboard: active goals'], ['calendars', 'Calendars'], ['food', 'Food and nutrition']],
}

const Ctx = createContext({ show: () => true, toggle: () => {} })
export const useVisibility = () => useContext(Ctx)

// Saved in Firestore so phone and laptop match
export function VisibilityProvider({ children }) {
  const [hidden, setHidden] = useState([])
  useEffect(() => onSnapshot(doc(db, 'lo_settings', 'ui'), s => setHidden(s.data()?.hidden || [])), [])
  const show = id => !hidden.includes(id)
  const toggle = id => {
    const next = show(id) ? [...hidden, id] : hidden.filter(x => x !== id)
    setHidden(next)
    setDoc(doc(db, 'lo_settings', 'ui'), { hidden: next })
  }
  return <Ctx.Provider value={{ show, toggle }}>{children}</Ctx.Provider>
}

export function Hideable({ id, children }) {
  return useVisibility().show(id) ? children : null
}
