const DATA = [
  { map: 'Logistic', min: -9.2106, max: 0.6829,   mean: -7.7756, var: 0.9805 },
  { map: 'Sine',     min:  0.0,    max: 0.6931,   mean:  0.4753, var: 0.1235 },
  { map: 'Tent',     min:  0.0008, max: 0.5005,   mean:  0.0831, var: 0.0008 },
  { map: 'PWLCM',    min:  0.25,   max: 0.6931,   mean:  0.6249, var: 0.0000 },
  { map: 'Henon',    min:  0.0,    max: 0.4200,   mean:  0.5999, var: 0.0795 },
  { map: '2D-RCE',   min:  0.0,    max: 15.0524,  mean:  0.4920, var: 0.0851, highlight: true },
]

const NIST_DATA = [
  { test: 'Frequency',         rce: 0.7663, logistic: 0.1238, ref15: 0.8765 },
  { test: 'Block Frequency',   rce: 0.3805, logistic: 0.2478, ref15: 0.8427 },
  { test: 'Runs',              rce: 0.4591, logistic: 0.1029, ref15: 0.3471 },
  { test: 'Serial (P1)',       rce: 0.8085, logistic: 0.0020, ref15: 0.0082 },
  { test: 'Linear Complexity', rce: 0.1763, logistic: 0.0000, ref15: 0.6896 },
  { test: 'Approx. Entropy',   rce: 0.1395, logistic: 0.0109, ref15: 0.3213 },
]

export default function ComparisonPanel() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* LE Table */}
      <div className="panel">
        <span className="panel-title">Lyapunov Exponent Comparison</span>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {['Map', 'Min LE', 'Max LE', 'Mean LE', 'Variance'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left', padding: '8px 12px',
                    borderBottom: '1px solid var(--border)',
                    color: 'var(--text-dim)', fontWeight: 400, letterSpacing: 1,
                    fontSize: 10, textTransform: 'uppercase',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DATA.map(row => (
                <tr key={row.map} style={{
                  background: row.highlight ? 'var(--cyan-glow)' : 'transparent',
                  borderBottom: '1px solid var(--border)',
                }}>
                  <td style={{ padding: '10px 12px', fontWeight: row.highlight ? 700 : 400,
                    color: row.highlight ? 'var(--cyan)' : 'var(--text)' }}>
                    {row.highlight && '★ '}{row.map}
                  </td>
                  <td style={{ padding: '10px 12px', color: 'var(--text-mid)', fontFamily: 'var(--font-mono)' }}>
                    {row.min.toFixed(4)}
                  </td>
                  <td style={{ padding: '10px 12px',
                    color: row.highlight ? 'var(--green)' : 'var(--text-mid)',
                    fontWeight: row.highlight ? 700 : 400, fontFamily: 'var(--font-mono)' }}>
                    {row.max.toFixed(4)}
                  </td>
                  <td style={{ padding: '10px 12px', color: 'var(--text-mid)', fontFamily: 'var(--font-mono)' }}>
                    {row.mean.toFixed(4)}
                  </td>
                  <td style={{ padding: '10px 12px', color: 'var(--text-mid)', fontFamily: 'var(--font-mono)' }}>
                    {row.var.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 10 }}>
          ★ 2D-RCE achieves max LE of 15.0524 — over 20× higher than all classical maps.
        </p>
      </div>

      {/* NIST Comparison */}
      <div className="panel">
        <span className="panel-title">NIST SP 800-22 Comparison (P-values)</span>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {['Test', '2D-RCE', 'Logistic', 'Ref [15]', 'Threshold'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left', padding: '8px 12px',
                    borderBottom: '1px solid var(--border)',
                    color: 'var(--text-dim)', fontWeight: 400, fontSize: 10,
                    textTransform: 'uppercase', letterSpacing: 1,
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NIST_DATA.map(row => (
                <tr key={row.test} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '10px 12px', color: 'var(--text)' }}>{row.test}</td>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)',
                    color: row.rce > 0.01 ? 'var(--green)' : 'var(--red)', fontWeight: 700 }}>
                    {row.rce.toFixed(4)} ✓
                  </td>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)',
                    color: row.logistic > 0.01 ? 'var(--text-mid)' : 'var(--red)' }}>
                    {row.logistic.toFixed(4)} {row.logistic <= 0.01 ? '✗' : ''}
                  </td>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)',
                    color: row.ref15 > 0.01 ? 'var(--text-mid)' : 'var(--red)' }}>
                    {row.ref15.toFixed(4)} {row.ref15 <= 0.01 ? '✗' : ''}
                  </td>
                  <td style={{ padding: '10px 12px', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                    &gt; 0.01
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
