import React from 'react'
import TrustGapChart from './TrustGapChart'

function toTitleCase(str) {
  return (str || '').replace(/\b\w/g, c => c.toUpperCase())
}

const RANK_LABELS = { 1: '#1 Best fit', 2: '#2', 3: '#3', 4: '#4' }

export default function InfluencerCard({ ranking, rank, personScores, visible, style }) {
  const isTop = rank === 1
  const isZero = ranking.overall_fit_score === 0
  const scoreColor = isZero ? 'var(--red)' : rank === 2 ? 'var(--amber)' : 'var(--blue)'

  const cardStyle = {
    borderRadius: '8px',
    border: isTop
      ? '2px solid var(--blue)'
      : isZero
        ? '1px solid var(--border)'
        : '1px solid var(--border)',
    background: 'var(--card)',
    padding: isTop ? '14px' : '11px 13px',
    position: 'relative',
    opacity: isZero ? 0.5 : 1,
    boxShadow: isTop ? '0 0 24px rgba(59,130,246,0.15)' : 'none',
    animation: visible ? 'fadeIn 0.4s ease both' : 'none',
    ...style,
  }

  return (
    <div style={cardStyle}>
      {isZero && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          background: 'rgba(239,68,68,0.08)',
          borderBottom: '1px solid rgba(239,68,68,0.2)',
          borderRadius: '7px 7px 0 0',
          padding: '3px 10px',
          fontSize: '9px',
          fontWeight: '600',
          color: 'var(--red)',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
        }}>
          Insufficient theme overlap
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: isZero ? '18px' : 0 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <span style={{
              fontSize: '9px',
              fontWeight: '700',
              padding: '2px 7px',
              borderRadius: '4px',
              background: isTop ? 'rgba(59,130,246,0.2)' : 'rgba(148,163,184,0.1)',
              color: isTop ? 'var(--blue)' : 'var(--text-muted)',
              border: isTop ? '1px solid rgba(59,130,246,0.3)' : '1px solid var(--border)',
              letterSpacing: '0.04em',
            }}>
              {RANK_LABELS[rank] || `#${rank}`}
            </span>
            <span style={{
              fontSize: isTop ? '14px' : '13px',
              fontWeight: isTop ? '700' : '600',
              color: 'var(--text)',
            }}>
              {ranking.name}
            </span>
          </div>
          {ranking.strongest_theme !== 'n/a' && (
            <div style={{
              display: 'inline-flex',
              marginTop: '5px',
              padding: '2px 8px',
              background: 'rgba(139,92,246,0.12)',
              border: '1px solid rgba(139,92,246,0.25)',
              borderRadius: '20px',
              fontSize: '10px',
              color: 'var(--purple)',
            }}>
              {toTitleCase(ranking.strongest_theme)}
            </div>
          )}
        </div>

        <div style={{
          fontSize: isTop ? '22px' : '18px',
          fontWeight: '800',
          color: scoreColor,
          lineHeight: 1,
          letterSpacing: '-0.5px',
        }}>
          {ranking.overall_fit_score.toFixed(1)}
        </div>
      </div>

      <div style={{
        marginTop: '8px',
        fontSize: '11px',
        color: 'var(--text-muted)',
        lineHeight: '1.55',
      }}>
        {ranking.recommendation_brief}
      </div>

      {isTop && (
        <TrustGapChart personScores={personScores} visible={visible} />
      )}

      {ranking.risk_flag && (
        <div style={{
          marginTop: '8px',
          fontSize: '10px',
          color: 'var(--amber)',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
        }}>
          ⚑ Risk flag: possible affiliation signal
        </div>
      )}
    </div>
  )
}
