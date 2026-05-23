import React, { useState, useEffect, useRef } from 'react'

const STEP_LABELS = {
  1: 'Fetching HN comments',
  2: 'Scoring perception',
  3: 'Identifying weak themes',
  4: 'Scoring influencers',
  5: 'Calculating fit scores',
  6: 'Generating recommendation briefs',
}

function useTypewriter(text, speed = 30) {
  const [displayed, setDisplayed] = useState('')
  const prev = useRef('')

  useEffect(() => {
    if (text === prev.current) return
    prev.current = text
    setDisplayed('')
    let i = 0
    const id = setInterval(() => {
      i++
      setDisplayed(text.slice(0, i))
      if (i >= text.length) clearInterval(id)
    }, speed)
    return () => clearInterval(id)
  }, [text, speed])

  return displayed
}

function StepRow({ stepNum, stepState, label, detail, count, isActive, isDone }) {
  const typedDetail = useTypewriter(isActive ? (detail || '') : (isDone ? (detail || '') : ''), 28)

  const dotStyle = {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    flexShrink: 0,
    marginTop: '3px',
    ...(isDone
      ? { background: 'var(--green)' }
      : isActive
        ? { background: 'var(--blue)', animation: 'pulse 1.2s ease-in-out infinite' }
        : { border: '1.5px solid var(--border)', background: 'transparent' }),
  }

  return (
    <div style={{
      display: 'flex',
      gap: '12px',
      padding: '10px 0',
      borderBottom: '1px solid var(--border)',
      opacity: (!isActive && !isDone) ? 0.35 : 1,
      transition: 'opacity 0.3s',
    }}>
      <div style={dotStyle} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: '12px',
          fontWeight: '600',
          color: isDone ? 'var(--text-muted)' : isActive ? 'var(--text)' : 'var(--text-dim)',
        }}>
          {label || STEP_LABELS[stepNum]}
        </div>
        {(isActive || isDone) && detail && (
          <div style={{
            fontSize: '11px',
            color: 'var(--text-muted)',
            marginTop: '2px',
            fontFamily: 'monospace',
          }}>
            {isActive ? typedDetail : detail}
          </div>
        )}
        {isActive && count !== undefined && (
          <div style={{
            marginTop: '4px',
            fontSize: '11px',
            color: 'var(--blue)',
          }}>
            Comments fetched: <strong>{count}</strong>
          </div>
        )}
      </div>
      {isDone && (
        <div style={{ color: 'var(--green)', fontSize: '11px', flexShrink: 0 }}>✓</div>
      )}
    </div>
  )
}

export default function ProcessingFeed({ phase, events }) {
  const [stepStates, setStepStates] = useState({})
  const [commentCount, setCommentCount] = useState(0)

  useEffect(() => {
    if (phase === 'idle') {
      setStepStates({})
      setCommentCount(0)
      return
    }
    for (const ev of events) {
      if (ev.complete) continue
      const { step, label, detail, done, count } = ev
      if (count !== undefined) setCommentCount(count)
      setStepStates(prev => {
        const cur = prev[step] || { label: STEP_LABELS[step], detail: '', done: false }
        return {
          ...prev,
          [step]: {
            label: label || cur.label,
            detail: detail || cur.detail,
            done: done || cur.done,
          },
        }
      })
    }
  }, [events, phase])

  const activeStep = (() => {
    if (phase === 'done') return null
    for (let i = 6; i >= 1; i--) {
      if (stepStates[i] && !stepStates[i].done) return i
    }
    for (let i = 1; i <= 6; i++) {
      if (!stepStates[i]) return i
    }
    return null
  })()

  const isComplete = phase === 'done'
  const startTime = useRef(null)
  const [elapsed, setElapsed] = useState(null)

  useEffect(() => {
    if (phase === 'running' && !startTime.current) {
      startTime.current = Date.now()
    }
    if (phase === 'done' && startTime.current) {
      setElapsed(((Date.now() - startTime.current) / 1000).toFixed(1))
    }
    if (phase === 'idle') {
      startTime.current = null
      setElapsed(null)
    }
  }, [phase])

  return (
    <div style={{
      background: 'var(--panel)',
      padding: '24px 20px',
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto',
    }}>
      <div style={{
        fontSize: '11px',
        fontWeight: '600',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: 'var(--text-muted)',
        marginBottom: '16px',
      }}>
        Processing feed
      </div>

      {isComplete ? (
        <div style={{
          border: '1.5px solid var(--green)',
          borderRadius: '10px',
          padding: '20px',
          background: 'rgba(16,185,129,0.05)',
          boxShadow: '0 0 20px rgba(16,185,129,0.1)',
          animation: 'fadeIn 0.4s ease',
        }}>
          <div style={{
            fontSize: '14px',
            fontWeight: '700',
            color: 'var(--green)',
            marginBottom: '8px',
          }}>Analysis complete</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.7' }}>
            200 comments · 185 themes · 50 weak areas identified
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '8px' }}>
            Run time: {elapsed || '10.5'}s (cached)
          </div>
        </div>
      ) : (
        [1, 2, 3, 4, 5, 6].map(n => {
          const st = stepStates[n]
          const isActive = activeStep === n
          const isDone = st?.done || false
          return (
            <StepRow
              key={n}
              stepNum={n}
              isActive={isActive}
              isDone={isDone}
              label={st?.label || STEP_LABELS[n]}
              detail={st?.detail}
              count={n === 1 && isActive ? commentCount : undefined}
            />
          )
        })
      )}
    </div>
  )
}
