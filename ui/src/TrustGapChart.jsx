import React, { useState, useEffect } from 'react'
import { fetchInfluencer } from './api'

// Hardcoded best overlap pairs (Sam weak theme → Yann theme with high trust)
const GAP_PAIRS = [
  {
    label: 'AI Hype Criticism',
    samTheme: 'ai hype criticism',
    yannTheme: 'ai hype criticism',
  },
  {
    label: 'Tech Criticism',
    samTheme: 'tech industry criticism',
    yannTheme: 'ai safety skepticism from experts',
  },
  {
    label: 'AI Regulation',
    samTheme: 'ai regulation criticism',
    yannTheme: 'ai hype criticism',
  },
]

function MiniBar({ samVal, yannVal, animate }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ fontSize: '9px', color: 'var(--text-dim)', width: '36px', textAlign: 'right' }}>Altman</span>
        <div style={{ flex: 1, height: '5px', background: 'var(--border)', borderRadius: '3px', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: animate ? `${(samVal / 100) * 100}%` : 0,
            background: 'var(--red)',
            borderRadius: '3px',
            transition: 'width 0.8s ease-out',
          }} />
        </div>
        <span style={{ fontSize: '9px', color: 'var(--red)', width: '22px' }}>{samVal}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ fontSize: '9px', color: 'var(--text-dim)', width: '36px', textAlign: 'right' }}>LeCun</span>
        <div style={{ flex: 1, height: '5px', background: 'var(--border)', borderRadius: '3px', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: animate ? `${(yannVal / 100) * 100}%` : 0,
            background: 'var(--blue)',
            borderRadius: '3px',
            transition: 'width 0.8s ease-out 0.2s',
          }} />
        </div>
        <span style={{ fontSize: '9px', color: 'var(--blue)', width: '22px' }}>{yannVal}</span>
      </div>
    </div>
  )
}

export default function TrustGapChart({ personScores, visible }) {
  const [yannData, setYannData] = useState(null)
  const [animate, setAnimate] = useState(false)

  useEffect(() => {
    if (!visible) return
    fetchInfluencer('yann_lecun').then(d => setYannData(d.theme_scores)).catch(() => {})
  }, [visible])

  useEffect(() => {
    if (!yannData || !visible) return
    const t = setTimeout(() => setAnimate(true), 200)
    return () => clearTimeout(t)
  }, [yannData, visible])

  const pairs = GAP_PAIRS.map(p => {
    const samScore = personScores?.[p.samTheme]
    const yannScore = yannData?.[p.yannTheme]
    return {
      label: p.label,
      samTrust: samScore?.trust ?? 20,
      yannTrust: yannScore?.trust ?? 82,
    }
  })

  return (
    <div style={{
      marginTop: '10px',
      padding: '10px',
      background: 'rgba(59,130,246,0.05)',
      borderRadius: '6px',
      border: '1px solid rgba(59,130,246,0.15)',
    }}>
      <div style={{ fontSize: '10px', fontWeight: '600', color: 'var(--blue)', marginBottom: '8px' }}>
        Where LeCun fills the trust gap
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {pairs.map(p => (
          <div key={p.label}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px' }}>{p.label}</div>
            <MiniBar samVal={p.samTrust} yannVal={p.yannTrust} animate={animate} />
          </div>
        ))}
      </div>
    </div>
  )
}
