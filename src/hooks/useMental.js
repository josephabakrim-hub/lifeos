import { useState, useEffect } from 'react'
import { collection, addDoc, updateDoc, deleteDoc, deleteField, doc, onSnapshot, query, orderBy } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { formatDate, getWeekStart } from '../lib/utils'

// Priming 40%, evening proof 30%, keeping your process 30%
export function mentalScore(logs, from, to) {
  const week = logs.filter(l => l.date >= from && l.date <= to)
  const primed = week.filter(l => l.morning?.primed).length
  const proofs = week.filter(l => l.evening?.hit).length
  const kept = week.reduce((s, l) => s + (l.evening?.hit === 'yes' ? 1 : l.evening?.hit === 'partly' ? 0.5 : 0), 0)
  return Math.round(((primed * 40 + proofs * 30 + kept * 30) / 7))
}

export function useMental() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'lo_mental_logs'), orderBy('date', 'desc')),
      snap => {
        setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      }
    )
    return unsub
  }, [])

  async function saveMorning(data) {
    const today = formatDate()
    const existing = logs.find(l => l.date === today)
    if (existing) {
      await updateDoc(doc(db, 'lo_mental_logs', existing.id), {
        morning: data,
        updatedAt: new Date().toISOString(),
      })
    } else {
      await addDoc(collection(db, 'lo_mental_logs'), {
        date: today,
        morning: data,
        createdAt: new Date().toISOString(),
      })
    }
  }

  async function saveEvening(data) {
    const today = formatDate()
    const existing = logs.find(l => l.date === today)
    if (existing) {
      await updateDoc(doc(db, 'lo_mental_logs', existing.id), {
        evening: data,
        updatedAt: new Date().toISOString(),
      })
    } else {
      await addDoc(collection(db, 'lo_mental_logs'), {
        date: today,
        evening: data,
        createdAt: new Date().toISOString(),
      })
    }
  }

  async function deleteLog(id, field) {
    if (field === 'morning' || field === 'evening') {
      await updateDoc(doc(db, 'lo_mental_logs', id), {
        [field]: deleteField(),
        updatedAt: new Date().toISOString(),
      })
    } else {
      await deleteDoc(doc(db, 'lo_mental_logs', id))
    }
  }

  function getTodayLog() {
    return logs.find(l => l.date === formatDate()) || null
  }

  function getWeekScore() {
    return mentalScore(logs, getWeekStart(), formatDate())
  }

  function getWeekStats() {
    const weekStart = getWeekStart()
    const today = formatDate()
    const weekLogs = []

    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart + 'T12:00:00')
      d.setDate(d.getDate() + i)
      const dateStr = formatDate(d)
      if (dateStr > today) break
      const log = logs.find(l => l.date === dateStr)
      weekLogs.push({ date: dateStr, log: log || null })
    }

    const withMorning = weekLogs.filter(w => w.log?.morning)
    const withEvening = weekLogs.filter(w => w.log?.evening)

    const avg = values => {
      const v = values.filter(Boolean)
      return v.length ? Math.round((v.reduce((x, y) => x + y, 0) / v.length) * 10) / 10 : null
    }
    const avgMood    = avg(withMorning.map(w => w.log.morning.mood))
    const avgStress  = avg(withEvening.map(w => w.log.evening.stress))
    const avgClarity = avg(withEvening.map(w => w.log.evening.clarity))
    const meditationDays = weekLogs.filter(w => w.log?.evening?.practices?.meditation).length

    const triggerCounts = {}
    weekLogs.forEach(w => {
      ;(w.log?.evening?.triggers || []).forEach(t => {
        if (t.trigger) triggerCounts[t.trigger] = (triggerCounts[t.trigger] || 0) + 1
      })
    })
    const topTrigger = Object.entries(triggerCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null

    return {
      morningDone: withMorning.length,
      eveningDone: withEvening.length,
      avgMood, avgStress, avgClarity,
      meditationDays,
      topTrigger,
      weekScore: getWeekScore(),
    }
  }

  function getLast30DaysData() {
    const result = []
    for (let i = 29; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = formatDate(d)
      const log = logs.find(l => l.date === dateStr)
      result.push({
        date: dateStr,
        day: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        morningMood: log?.morning?.mood || null,
        eveningMood: log?.evening?.mood || null,
        stress:      log?.evening?.stress || null,
        clarity:     log?.evening?.clarity || null,
      })
    }
    return result
  }

  return {
    logs, loading,
    saveMorning, saveEvening, deleteLog,
    getTodayLog, getWeekScore, getWeekStats, getLast30DaysData,
  }
}
