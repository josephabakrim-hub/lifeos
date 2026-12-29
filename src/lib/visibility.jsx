import { createContext, useContext, useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import '../styles/modern.css'
import '../styles/gold.css'
import '../styles/bloom.css'
import '../styles/modes.css'

export const GROUPS = {
  Sections: [['weekly', 'Weekly'], ['habits', 'Habits'], ['fitness', 'Fitness'], ['mental', 'Mental'], ['social', 'Social'], ['learning', 'Learning'], ['goals', 'Goals'], ['ideal', 'Ideal Joseph']],
  'Extra blocks': [['banners', 'Reminder banners'], ['snapshot', 'Dashboard: today snapshot'], ['checklist', 'Dashboard: daily checklist'], ['activeGoals', 'Dashboard: active goals'], ['calendars', 'Calendars'], ['food', 'Food and nutrition']],
  'Weekly page': [['wk_urgency', 'Mid-week urgency panel'], ['wk_score', 'Execution score card and tips'], ['wk_allQuestions', 'All 7 reflection questions']],
  'Goals page': [['gl_onething', 'ONE Thing button and log'], ['gl_weekly', 'Weekly commit'], ['gl_extras', 'Stats strip, category filter, timeline']],
  'Mental page': [['mn_morningExtras', 'Energy, gratitude, breathing'], ['mn_eveningExtras', 'End-of-day mood, one word, extra practices'], ['mn_practices', 'Daily practices card'], ['mn_ideal', 'Ideal Joseph sub-tab'], ['mn_charts', 'Stress and clarity charts']],
}

// Hidden unless switched back on in the gear
const LEAN = ['banners', 'snapshot', 'checklist', 'activeGoals', 'calendars', 'food']

const WEEK_CUTS = ['wk_urgency', 'wk_score', 'wk_allQuestions']

const MENTAL_CUTS = ['mn_morningExtras', 'mn_eveningExtras', 'mn_practices', 'mn_ideal', 'mn_charts']

const GOAL_CUTS = ['gl_onething', 'gl_weekly', 'gl_extras']

// The look each theme has until light or dark is chosen
const NATIVE = { original: 'dark', modern: 'light', gold: 'dark', bloom: 'light' }

const Ctx = createContext({ show: () => true, toggle: () => {} })
export const useVisibility = () => useContext(Ctx)

// Saved in Firestore so phone and laptop match
export function VisibilityProvider({ children }) {
  const [hidden, setHidden] = useState([...LEAN, ...WEEK_CUTS, ...MENTAL_CUTS, ...GOAL_CUTS])
  useEffect(() => onSnapshot(doc(db, 'lo_settings', 'ui'), snap => {
    const d = snap.data()
    setThemeState(d?.theme || 'original')
    setSavedMode(d?.mode || null)
    // Settings saved before the lean layout keep their choices and gain the new cuts
    setHidden([...new Set([...(d?.hidden || []), ...(d?.lean ? [] : LEAN), ...(d?.v >= 2 ? [] : WEEK_CUTS), ...(d?.v >= 3 ? [] : MENTAL_CUTS), ...(d?.v >= 4 ? [] : GOAL_CUTS)])])
  }), [])
  const [theme, setThemeState] = useState('original')
  const [savedMode, setSavedMode] = useState(null)
  const mode = savedMode || NATIVE[theme] || 'dark'
  useEffect(() => { Object.assign(document.documentElement.dataset, { theme, mode }) }, [theme, mode])
  const setMode = value => {
    setSavedMode(value)
    setDoc(doc(db, 'lo_settings', 'ui'), { mode: value }, { merge: true })
  }
  const setTheme = value => {
    setThemeState(value)
    setDoc(doc(db, 'lo_settings', 'ui'), { theme: value }, { merge: true })
  }
  const show = id => !hidden.includes(id)
  const toggle = id => {
    const next = show(id) ? [...hidden, id] : hidden.filter(x => x !== id)
    setHidden(next)
    setDoc(doc(db, 'lo_settings', 'ui'), { hidden: next, lean: true, v: 4 }, { merge: true })
  }
  return <Ctx.Provider value={{ show, toggle, theme, setTheme, mode, setMode }}>{children}</Ctx.Provider>
}

export function Hideable({ id, children }) {
  return useVisibility().show(id) ? children : null
}
