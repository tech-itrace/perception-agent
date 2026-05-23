import React, { useState, useCallback } from 'react'
import ControlPanel from './ControlPanel'
import ProcessingFeed from './ProcessingFeed'
import Results from './Results'
import { openStatusStream, fetchSummary } from './api'

export default function App() {
  const [phase, setPhase] = useState('idle')        // idle | running | done
  const [events, setEvents] = useState([])
  const [summary, setSummary] = useState(null)

  const handleRun = useCallback(() => {
    if (phase === 'running') return
    setPhase('running')
    setEvents([])
    setSummary(null)

    const close = openStatusStream((ev) => {
      setEvents(prev => [...prev, ev])
      if (ev.complete) {
        setPhase('done')
        fetchSummary().then(setSummary).catch(() => {})
        close()
      }
    })
  }, [phase])

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '280px 320px 1fr',
      height: '100vh',
      gap: '1px',
      background: 'var(--border)',
      overflow: 'hidden',
    }}>
      <ControlPanel phase={phase} onRun={handleRun} />
      <ProcessingFeed phase={phase} events={events} />
      <Results phase={phase} summary={summary} />
    </div>
  )
}
