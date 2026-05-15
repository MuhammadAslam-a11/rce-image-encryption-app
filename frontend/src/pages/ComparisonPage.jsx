import ComparisonPanel from '../components/ComparisonPanel'
import Footer from '../components/Footer'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Legend, Tooltip } from 'recharts'

const RADAR_DATA = [
  { metric: 'Max LE',        RCE: 100, Logistic: 5,  Sine: 5,  Henon: 3  },
  { metric: 'NIST Pass',     RCE: 100, Logistic: 40, Sine: 75, Henon: 60 },
  { metric: 'No Periodicity',RCE: 100, Logistic: 30, Sine: 50, Henon: 45 },
  { metric: 'Ergodicity',    RCE: 95,  Logistic: 60, Sine: 70, Henon: 65 },
  { metric: 'Key Space',     RCE: 100, Logistic: 50, Sine: 50, Henon: 55 },
  { metric: 'Low Overhead',  RCE: 85,  Logistic: 95, Sine: 95, Henon: 80 },
]

export default function ComparisonPage() {
  return (
    <div style={{ paddingTop: 72, minHeight: '100vh' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 32px' }}>
        <div style={{ marginBottom: 40 }}>
          <span className="tag" style={{ marginBottom: 12, display: 'inline-block' }}>Comparison</span>
          <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 32, fontWeight: 800, marginBottom: 8 }}>
            2D-RCE vs Classical Chaotic Maps
          </h1>
          <p style={{ color: 'var(--text-mid)', fontSize: 13 }}>
            Benchmarking the 2D Rational Chaotic Equation against Logistic, Sine, Tent, PWLCM, and Hénon maps
            across Lyapunov Exponent, NIST randomness, bifurcation, and cryptographic suitability.
          </p>
        </div>

        {/* Radar chart */}
        <div className="panel" style={{ marginBottom: 32 }}>
          <span className="panel-title">Multi-Metric Radar Comparison</span>
          <ResponsiveContainer width="100%" height={320}>
            <RadarChart data={RADAR_DATA} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: 'var(--text-mid)' }} />
              <Tooltip
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border2)', fontSize: 11, borderRadius: 6 }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Radar name="2D-RCE"   dataKey="RCE"     stroke="var(--cyan)"  fill="var(--cyan)"  fillOpacity={0.25} strokeWidth={2} />
              <Radar name="Logistic" dataKey="Logistic" stroke="var(--red)"   fill="var(--red)"   fillOpacity={0.10} strokeWidth={1} />
              <Radar name="Sine"     dataKey="Sine"     stroke="var(--gold)"  fill="var(--gold)"  fillOpacity={0.10} strokeWidth={1} />
              <Radar name="Hénon"    dataKey="Henon"    stroke="var(--green)" fill="var(--green)" fillOpacity={0.10} strokeWidth={1} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Detailed tables */}
        <ComparisonPanel />

        {/* Summary */}
        <div className="panel" style={{ marginTop: 28 }}>
          <span className="panel-title">Summary</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 4 }}>
            {[
              { title: 'Lyapunov Exponent',  rce: '15.0524', others: '< 0.70', win: true },
              { title: 'Periodic Windows',   rce: 'None',    others: 'Present', win: true },
              { title: 'NIST Tests Passed',  rce: '15/15',   others: 'Varies',  win: true },
              { title: 'Computational Cost', rce: 'Low (1D-equivalent)', others: 'Low–High', win: true },
            ].map(r => (
              <div key={r.title} style={{
                display: 'flex', gap: 12, padding: '10px 0',
                borderBottom: '1px solid var(--border)',
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 4 }}>{r.title}</div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <span style={{ fontSize: 12, color: 'var(--green)', fontWeight: 700 }}>2D-RCE: {r.rce}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-mid)' }}>Others: {r.others}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
