import React from 'react'

const INFLUENCERS = ['Yann LeCun', 'Demis Hassabis', 'Andrej Karpathy', 'Jensen Huang']

const s = {
  panel: {
    background: 'var(--panel)',
    padding: '24px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    overflowY: 'auto',
  },
  logo: {
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--text)',
    letterSpacing: '-0.3px',
  },
  subtitle: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    marginTop: '2px',
  },
  label: {
    fontSize: '10px',
    fontWeight: '600',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    marginBottom: '6px',
  },
  inputWrap: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  input: {
    background: 'var(--card)',
    border: '1px solid var(--border)',
    borderRadius: '6px',
    padding: '8px 10px',
    color: 'var(--text-muted)',
    fontSize: '13px',
    width: '100%',
    cursor: 'default',
    outline: 'none',
  },
  demoPill: {
    background: 'rgba(59,130,246,0.15)',
    color: 'var(--blue)',
    border: '1px solid rgba(59,130,246,0.3)',
    borderRadius: '4px',
    fontSize: '9px',
    fontWeight: '600',
    padding: '2px 6px',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    whiteSpace: 'nowrap',
  },
  pills: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  pill: {
    background: 'var(--card)',
    border: '1px solid var(--border)',
    borderRadius: '20px',
    padding: '4px 10px',
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  badge: {
    background: 'var(--card)',
    border: '1px solid var(--border)',
    borderRadius: '6px',
    padding: '8px 10px',
    fontSize: '12px',
    color: 'var(--text-muted)',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  dot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: 'var(--green)',
    flexShrink: 0,
  },
  btn: (phase) => ({
    background: phase === 'running'
      ? 'rgba(59,130,246,0.3)'
      : 'var(--blue)',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    padding: '11px 16px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: phase === 'running' ? 'not-allowed' : 'pointer',
    transition: 'background 0.2s',
    width: '100%',
    letterSpacing: '0.01em',
  }),
  statusLines: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    marginTop: '2px',
  },
  statusLine: {
    fontSize: '10px',
    color: 'var(--text-dim)',
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
  },
  divider: {
    height: '1px',
    background: 'var(--border)',
  },
}

export default function ControlPanel({ phase, onRun }) {
  return (
    <div style={s.panel}>
      <div>
        <div style={s.logo}>Perception Engine</div>
        <div style={s.subtitle}>Hacker News · Claude AI</div>
      </div>

      <div style={s.divider} />

      <div>
        <div style={s.label}>Target person</div>
        <div style={s.inputWrap}>
          <input
            style={s.input}
            value="Sam Altman"
            readOnly
          />
          <span style={s.demoPill}>Demo</span>
        </div>
      </div>

      <div>
        <div style={s.label}>Influencer candidates</div>
        <div style={s.pills}>
          {INFLUENCERS.map(name => (
            <span key={name} style={s.pill}>{name}</span>
          ))}
        </div>
      </div>

      <div>
        <div style={s.label}>Comment volume</div>
        <div style={s.badge}>
          <div style={s.dot} />
          <span>200 comments (cached)</span>
        </div>
      </div>

      <div style={s.divider} />

      <div>
        <button
          style={s.btn(phase)}
          onClick={onRun}
          disabled={phase === 'running'}
        >
          {phase === 'running' ? 'Running analysis…' : phase === 'done' ? 'Run Again' : 'Run Demo Analysis'}
        </button>
        <div style={s.statusLines}>
          <div style={s.statusLine}>
            <span>Data source: Hacker News (cached · 23 May 2026)</span>
          </div>
          <div style={s.statusLine}>
            <span>Powered by Claude claude-sonnet-4-20250514</span>
          </div>
        </div>
      </div>
    </div>
  )
}
