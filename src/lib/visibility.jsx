import { createContext, useContext, useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from './firebase'

export const GROUPS = {
  Sections: [['habits', 'Habits'], ['weekly', 'Weekly'], ['fitness', 'Fitness'], ['mental', 'Mental'], ['social', 'Social'], ['learning', 'Learning'], ['goals', 'Goals'], ['ideal', 'Ideal Joseph']],
  'Extra blocks': [['banners', 'Reminder banners'], ['snapshot', 'Dashboard: today snapshot'], ['checklist', 'Dashboard: daily checklist'], ['activeGoals', 'Dashboard: active goals'], ['calendars', 'Calendars'], ['food', 'Food and nutrition']],
  'Weekly page': [['wk_urgency', 'Mid-week urgency panel'], ['wk_score', 'Execution score card and tips'], ['wk_allQuestions', 'All 7 reflection questions']],
}

// Hidden unless switched back on in the gear
const LEAN = ['banners', 'snapshot', 'checklist', 'activeGoals', 'calendars', 'food']

const WEEK_CUTS = ['wk_urgency', 'wk_score', 'wk_allQuestions']

const Ctx = createContext({ show: () => true, toggle: () => {} })
export const useVisibility = () => useContext(Ctx)

// Saved in Firestore so phone and laptop match
export function VisibilityProvider({ children }) {
  const [hidden, setHidden] = useState([...LEAN, ...WEEK_CUTS])
  useEffect(() => onSnapshot(doc(db, 'lo_settings', 'ui'), snap => {
    const d = snap.data()
    // Settings saved before the lean layout keep their choices and gain the new cuts
    setHidden([...new Set([...(d?.hidden || []), ...(d?.lean ? [] : LEAN), ...(d?.v >= 2 ? [] : WEEK_CUTS)])])
  }), [])
  const show = id => !hidden.includes(id)
  const toggle = id => {
    const next = show(id) ? [...hidden, id] : hidden.filter(x => x !== id)
    setHidden(next)
    setDoc(doc(db, 'lo_settings', 'ui'), { hidden: next, lean: true, v: 2 })
  }
  return <Ctx.Provider value={{ show, toggle }}>{children}</Ctx.Provider>
}

export function Hideable({ id, children }) {
  return useVisibility().show(id) ? children : null
}
