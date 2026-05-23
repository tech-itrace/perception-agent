import React, { useEffect, useState } from 'react'

function truncate(str, n) {
  return str.length > n ? str.slice(0, n - 1) + '…' : str
}

function toTitleCase(str) {
  return str.replace(/\b\w/g, c => c.toUpperCase())
}

function CenterBar({ value, animate }) {
  const pct = Math.abs(value) / 100
  const isNeg = value < 0
  const color = isNeg ? 'var(--red)' : 'var(--green)'
  const width = `${pct * 50}%`

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      height: '6px',
      width: '100%',
      position: 'relative',
    }}>
      {/* left half */}
      <div style={{ flex: 1, height: '100%', display: 'flex', justifyContent: 'flex-end' }}>
        {isNeg && (
          <div style={{
            height: '100%',
            width: animate ? width : 0,
            background: color,
            borderRadius: '2px 0 0 2px',
            transition: animate ? 'width 0.8s ease-out' : 'none',
            transformOrigin: 'right',
          }} />
        )}
      </div>
      {/* center line */}
      <div style={{ width: '1px', height: '10px', background: 'var(--border)', flexShrink: 0 }} />
      {/* right half */}
      <div style={{ flex: 1, height: '100%' }}>
        {!isNeg && (
          <div style={{
            height: '100%',
            width: animate ? width : 0,
            background: color,
            borderRadius: '0 2px 2px 0',
            transition: animate ? 'width 0.8s ease-out' : 'none',
          }} />
        )}
      </div>
    </div>
  )
}

function SimpleBar({ value, color, animate }) {
  const pct = Math.max(0, Math.min(100, value)) / 100
  return (
    <div style={{
      height: '5px',
      width: '100%',
      background: 'var(--border)',
      borderRadius: '3px',
      overflow: 'hidden',
    }}>
      <div style={{
        height: '100%',
        width: animate ? `${pct * 100}%` : 0,
        background: color,
        borderRadius: '3px',
        transition: animate ? 'width 0.8s ease-out' : 'none',
      }} />
    </div>
  )
}

function ThemeRow({ theme, scores, idx, visible }) {
  const [animate, setAnimate] = useState(false)
  const isWeak = scores.trust < 40 || scores.reputation < -20

  useEffect(() => {
    if (!visible) return
    const t = setTimeout(() => setAnimate(true), idx * 60)
    return () => clearTimeout(t)
  }, [visible, idx])

  return (
    <div style={{
      padding: '7px 10px',
      borderRadius: '5px',
      borderLeft: isWeak ? '2px solid var(--amber)' : '2px solid transparent',
      background: 'var(--card)',
      marginBottom: '3px',
      opacity: visible ? 1 : 0,
      transition: 'opacity 0.4s ease',
      transitionDelay: `${idx * 60}ms`,
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '5px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', fontWeight: '500', color: 'var(--text)' }}>
            {truncate(toTitleCase(theme), 32)}
          </span>
          {isWeak && (
            <span style={{
              fontSize: '9px',
              fontWeight: '600',
              padding: '1px 5px',
              borderRadius: '3px',
              background: 'rgba(245,158,11,0.15)',
              color: 'var(--amber)',
              border: '1px solid rgba(245,158,11,0.3)',
            }}>weak</span>
          )}
        </div>
        <span style={{ fontSize: '10px', color: 'var(--text-dim)' }}>
          {scores.comment_count}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '26px 1fr', gap: '3px 6px', alignItems: 'center' }}>
        <span style={{ fontSize: '9px', color: 'var(--text-dim)', textAlign: 'right' }}>REP</span>
        <CenterBar value={scores.reputation} animate={animate} />

        <span style={{ fontSize: '9px', color: 'var(--text-dim)', textAlign: 'right' }}>TRU</span>
        <SimpleBar value={scores.trust} color="var(--blue)" animate={animate} />

        <span style={{ fontSize: '9px', color: 'var(--text-dim)', textAlign: 'right' }}>INF</span>
        <SimpleBar value={scores.influence} color="var(--purple)" animate={animate} />
      </div>
    </div>
  )
}

export default function PerceptionBars({ personScores, totalThemes, visible }) {
  const [showAll, setShowAll] = useState(false)

  const sorted = Object.entries(personScores || {})
    .sort((a, b) => b[1].comment_count - a[1].comment_count)

  const displayed = showAll ? sorted : sorted.slice(0, 10)

  return (
    <div>
      <div style={{ marginBottom: '10px' }}>
        <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text)' }}>
          Sam Altman — perception snapshot
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
          {totalThemes} themes identified from 200 Hacker News comments
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '26px 1fr',
        gap: '0 6px',
        padding: '0 10px 4px',
        marginBottom: '3px',
      }}>
        <span />
        <div style={{ display: 'flex', gap: '16px' }}>
          {['REP (-100→+100)', 'TRUST (0→100)', 'INF (0→100)'].map(l => (
            <span key={l} style={{ fontSize: '9px', color: 'var(--text-dim)', flex: 1 }}>{l}</span>
          ))}
        </div>
      </div>

      {displayed.map(([theme, scores], i) => (
        <ThemeRow key={theme} theme={theme} scores={scores} idx={i} visible={visible} />
      ))}

      {!showAll && sorted.length > 10 && (
        <button
          onClick={() => setShowAll(true)}
          style={{
            background: 'none',
            border: '1px solid var(--border)',
            borderRadius: '5px',
            color: 'var(--text-muted)',
            fontSize: '11px',
            padding: '6px 12px',
            cursor: 'pointer',
            marginTop: '4px',
            width: '100%',
          }}
        >
          Show all {totalThemes} themes
        </button>
      )}
    </div>
  )
}
