import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts'

export default function CorrelationChart({ plain, cipher }) {
  if (!plain || !cipher) return null

  const channels = ['R', 'G', 'B']
  const directions = ['horizontal', 'vertical', 'diagonal']

  const data = directions.map(dir => {
    const row = { dir: dir.slice(0, 4).toUpperCase() }
    channels.forEach(ch => {
      row[`plain_${ch}`]  = plain[ch]?.[dir]  ?? 0
      row[`cipher_${ch}`] = cipher[ch]?.[dir] ?? 0
    })
    return row
  })

  return (
    <div className="panel">
      <span className="panel-title">Pixel Correlation Coefficients</span>
      <p style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 14 }}>
        Plain ≈ 0.95–0.98 &nbsp;|&nbsp; Cipher ≈ 0.00 (ideal)
      </p>

      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
          <XAxis dataKey="dir" tick={{ fontSize: 10, fill: 'var(--text-dim)' }} />
          <YAxis domain={[-0.2, 1.1]} tick={{ fontSize: 9, fill: 'var(--text-dim)' }} />
          <Tooltip
            contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: 6, fontSize: 11 }}
          />
          <Legend wrapperStyle={{ fontSize: 10, color: 'var(--text-dim)' }} />
          <ReferenceLine y={0} stroke="var(--border2)" strokeDasharray="4 4" />
          <Bar dataKey="plain_R"  name="Plain R"  fill="#ff446680" radius={[2,2,0,0]} />
          <Bar dataKey="cipher_R" name="Cipher R" fill="#ff4466"   radius={[2,2,0,0]} />
          <Bar dataKey="plain_G"  name="Plain G"  fill="#00ff8880" radius={[2,2,0,0]} />
          <Bar dataKey="cipher_G" name="Cipher G" fill="#00ff88"   radius={[2,2,0,0]} />
          <Bar dataKey="plain_B"  name="Plain B"  fill="#00c8ff80" radius={[2,2,0,0]} />
          <Bar dataKey="cipher_B" name="Cipher B" fill="#00c8ff"   radius={[2,2,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
