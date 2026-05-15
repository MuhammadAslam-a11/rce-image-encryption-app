export default function MetricCard({ label, value, ideal, unit = '', pass: passProp, decimals = 4 }) {
  const num = parseFloat(value)
  const isPass = passProp !== undefined ? passProp : (ideal !== undefined ? Math.abs(num - ideal) / ideal < 0.02 : null)
  const color = isPass === true ? 'var(--green)' : isPass === false ? 'var(--red)' : 'var(--gold)'

  return (
    <div style={{
      background: 'var(--bg2)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: '16px 20px',
      display: 'flex', flexDirection: 'column', gap: 6,
      position: 'relative', overflow: 'hidden',
    }}>
      {/* accent line */}
      <div style={{ position:'absolute', left:0, top:0, bottom:0, width:3, background: color, borderRadius:'10px 0 0 10px' }} />

      <span style={{ fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: 'var(--text-dim)' }}>
        {label}
      </span>
      <span style={{ fontFamily: 'var(--font-head)', fontSize: 26, fontWeight: 800, color, lineHeight: 1 }}>
        {isNaN(num) ? '—' : `${num.toFixed(decimals)}${unit}`}
      </span>
      {ideal !== undefined && (
        <span style={{ fontSize: 10, color: 'var(--text-dim)' }}>
          Ideal: <span style={{ color: 'var(--text-mid)' }}>{ideal}{unit}</span>
        </span>
      )}
      {isPass !== null && (
        <span style={{ fontSize: 10, color, fontWeight: 700, letterSpacing: 1 }}>
          {isPass ? '✓ PASS' : '✗ FAIL'}
        </span>
      )}
    </div>
  )
}
