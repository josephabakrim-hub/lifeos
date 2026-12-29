import { useState, useEffect } from 'react'
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { formatDate, getWeekStart } from '../lib/utils'

// Strength 35 (3 a week), cardio 25 (150 min), sleep 20 (7h average), clean eating 20 (5 days)
export function weekFitness(workouts, metrics, from, to) {
  const inRange = x => x.date >= from && x.date <= to
  const w = workouts.filter(inRange)
  const m = metrics.filter(inRange)
  const strength = w.reduce((s, x) => s + (x.type === 'resistance' ? 1 : ['pullups', 'pushups', 'dips', 'situps'].includes(x.type) ? 0.5 : 0), 0)
  const cardio = w.reduce((s, x) => s + (x.duration || 0) * (['zone2', 'hiit', 'jogging'].includes(x.type) ? 1 : x.type === 'walk' ? 0.5 : 0), 0)
  const sleeps = m.filter(x => x.sleep).map(x => x.sleep)
  const sleep = sleeps.length ? sleeps.reduce((a, b) => a + b, 0) / sleeps.length : 0
  const clean = m.filter(x => Object.values(x.eat || {}).filter(Boolean).length >= 4).length
  const part = (value, target, points) => Math.min(1, value / target) * points
  return Math.round(part(strength, 3, 35) + part(cardio, 150, 25) + part(sleep, 7, 20) + part(clean, 5, 20))
}

export function useFitness() {
  const [workouts, setWorkouts] = useState([])
  const [metrics,  setMetrics]  = useState([])
  const [foodLogs, setFoodLogs] = useState([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    const unsubW = onSnapshot(
      query(collection(db, 'lo_workouts'), orderBy('date', 'desc')),
      snap => { setWorkouts(snap.docs.map(d => ({ id: d.id, ...d.data() }))); setLoading(false) }
    )
    const unsubM = onSnapshot(
      query(collection(db, 'lo_body_metrics'), orderBy('date', 'desc')),
      snap => setMetrics(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    )
    const unsubF = onSnapshot(
      query(collection(db, 'lo_food_logs'), orderBy('date', 'desc')),
      snap => setFoodLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    )
    return () => { unsubW(); unsubM(); unsubF() }
  }, [])

  async function logWorkout(workout) {
    await addDoc(collection(db, 'lo_workouts'), {
      ...workout,
      date: workout.date || formatDate(),
      createdAt: new Date().toISOString(),
    })
  }

  async function updateWorkout(id, data) {
    await updateDoc(doc(db, 'lo_workouts', id), { ...data, updatedAt: new Date().toISOString() })
  }

  async function deleteWorkout(id) {
    await deleteDoc(doc(db, 'lo_workouts', id))
  }

  async function logMetrics(data) {
    const today    = formatDate()
    const existing = metrics.find(m => m.date === today)
    if (existing) {
      await updateDoc(doc(db, 'lo_body_metrics', existing.id), { ...data, updatedAt: new Date().toISOString() })
    } else {
      await addDoc(collection(db, 'lo_body_metrics'), { ...data, date: today, createdAt: new Date().toISOString() })
    }
  }

  async function logFood(entry) {
    await addDoc(collection(db, 'lo_food_logs'), {
      ...entry,
      date: entry.date || formatDate(),
      createdAt: new Date().toISOString(),
    })
  }

  async function updateFood(id, data) {
    await updateDoc(doc(db, 'lo_food_logs', id), { ...data, updatedAt: new Date().toISOString() })
  }

  async function deleteFood(id) {
    await deleteDoc(doc(db, 'lo_food_logs', id))
  }

  function getWeekWorkouts() {
    const weekStart = getWeekStart()
    return workouts.filter(w => w.date >= weekStart)
  }

  function getWeekScore() {
    return weekFitness(workouts, metrics, getWeekStart(), formatDate())
  }

  // ── Fix 4: Expose week breakdown for the gap report ─────────────────────────
  // Returns the raw components so IdealJosephView can give specific catch-up advice
  function getWeekScoreBreakdown() {
    const ww        = getWeekWorkouts()
    const weekStart = getWeekStart()
    const weekMetrics = metrics.filter(m => m.date >= weekStart)

    const resistanceFull   = ww.filter(w => w.type === 'resistance').length
    const calisthenicsHalf = ww.filter(w => ['pullups','pushups','dips','situps'].includes(w.type)).length * 0.5
    const resistance       = resistanceFull + calisthenicsHalf

    const zone2Mins = ww.reduce((acc, w) => {
      if (['zone2', 'hiit', 'jogging'].includes(w.type)) return acc + (w.duration || 0)
      if (w.type === 'walk')                              return acc + (w.duration || 0) * 0.5
      return acc
    }, 0)

    const sleepEntries = weekMetrics.filter(m => m.sleep)
    const avgSleep     = sleepEntries.length
      ? sleepEntries.reduce((a, m) => a + m.sleep, 0) / sleepEntries.length
      : null

    return {
      resistance,          // effective resistance sessions this week
      resistanceFull,      // pure resistance sessions
      calisthenicsHalf,    // calisthenics contribution
      zone2Mins,           // effective Zone 2 minutes
      avgSleep,            // average sleep hours logged this week (null if none)
      sleepDaysLogged: sleepEntries.length,
    }
  }

  function getLatestWeight() {
    return metrics.find(m => m.weight)?.weight || null
  }

  return {
    workouts, metrics, foodLogs, loading,
    logWorkout, updateWorkout, deleteWorkout,
    logMetrics,
    logFood, updateFood, deleteFood,
    getWeekWorkouts, getWeekScore, getWeekScoreBreakdown, getLatestWeight,
  }
}
