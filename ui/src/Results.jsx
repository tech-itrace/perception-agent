import React, { useState, useEffect } from 'react'
import PerceptionBars from './PerceptionBars'
import InfluencerCard from './InfluencerCard'

export default function Results({ phase, summary }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (summary) {
      const t = setTimeout(() => setVisible(true), 80)
      return () => clearTimeout(t)
    } else {
      setVisible(false)
    }
  }, [summary])

  return (
    <div style={{
      background: 'var(--panel)',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
    }}>
      {!summary && (
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: '8px',
          opacity: 0.3,
        }}>
          <div style={{ fontSize: '32px' }}>◎</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {phase === 'idle' ? 'Results will appear here' : 'Processing…'}
          </div>
        </div>
      )}

      {summary && (
        <div style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.4s ease',
          display: 'grid',
          gridTemplateColumns: '1fr 340px',
          height: '100%',
          overflow: 'hidden',
        }}>
          {/* Section 1 — Perception bars */}
          <div style={{
            padding: '20px',
            overflowY: 'auto',
            borderRight: '1px solid var(--border)',
          }}>
            <PerceptionBars
              personScores={summary.person_scores}
              totalThemes={summary.total_themes}
              visible={visible}
            />
          </div>

          {/* Section 2 — Influencer recommendations */}
          <div style={{
            padding: '20px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}>
            <div style={{ marginBottom: '6px' }}>
              <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text)' }}>
                Recommended voices
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Ranked by fit against Sam Altman's {summary.weak_theme_count} weak themes
              </div>
            </div>

            {summary.influencer_rankings.map((r, i) => (
              <InfluencerCard
                key={r.name}
                ranking={r}
                rank={i + 1}
                personScores={summary.person_scores}
                visible={visible}
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
