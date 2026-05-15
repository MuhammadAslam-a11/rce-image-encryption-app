import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

const CH_COLORS = { R: '#ff4466', G: '#00ff88', B: '#00c8ff' }

export default function HistogramChart({ plain, cipher, title = 'Histogram Analysis' }) {
  const [channel, setChannel] = useState('R')
  const [view, setView]       = useState('cipher') // 'plain' | 'cipher'

  const src = view === 'plain' ? plain : cipher
  if (!src || !src[channel]) return null

  const { counts, bins } = src[channel]
  // Sample every 4 bins for performance
  const data = bins
    .filter((_, i) => i % 4 === 0)
    .map((b, i) => ({ bin: b, count: counts[i * 4] || 0 }))

  return (
    <div className="panel">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <span className="panel-title">{title}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {/* view toggle */}
          {['plain', 'cipher'].map(v => (
            <button key={v} onClick={() => setView(v)} style={{
              padding: '3px 10px', borderRadius: 5, fontSize: 10,
              border: `1px solid ${view === v ? 'var(--cyan)' : 'var(--border)'}`,
              background: view === v ? 'var(--cyan-glow)' : 'transparent',
              color: view === v ? 'var(--cyan)' : 'var(--text-dim)',
              textTransform: 'uppercase', letterSpacing: 1,
            }}>{v}</button>
          ))}
          {/* channel toggle */}
          {['R', 'G', 'B'].map(c => (
            <button key={c} onClick={() => setChannel(c)} style={{
              padding: '3px 10px', borderRadius: 5, fontSize: 11, fontWeight: 700,
              border: `1px solid ${channel === c ? CH_COLORS[c] : 'var(--border)'}`,
              background: channel === c ? `${CH_COLORS[c]}20` : 'transparent',
              color: channel === c ? CH_COLORS[c] : 'var(--text-dim)',
            }}>{c}</button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
          <XAxis dataKey="bin" tick={{ fontSize: 9, fill: 'var(--text-dim)' }} interval={15} />
          <YAxis tick={{ fontSize: 9, fill: 'var(--text-dim)' }} />
          <Tooltip
            contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: 6, fontSize: 11 }}
            labelStyle={{ color: 'var(--text-mid)' }}
            itemStyle={{ color: CH_COLORS[channel] }}
          />
          <Bar dataKey="count" fill={CH_COLORS[channel]} radius={[1, 1, 0, 0]} maxBarSize={6} />
        </BarChart>
      </ResponsiveContainer>

      <p style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 8, textAlign: 'center' }}>
        {view === 'cipher'
          ? 'Cipher histogram should be uniform (flat) — ideal for security'
          : 'Plain image has natural pixel clustering — high redundancy'}
      </p>
    </div>
  )
}
