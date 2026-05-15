import { useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import AlgorithmSteps from '../components/AlgorithmSteps'
import Footer from '../components/Footer'
import { getLyapunov } from '../services/api'
import { Loader } from 'lucide-react'

const EQUATION = 'xₙ = |985.9 − 1315xₙ₋₁ + 328.6xₙ₋₂ + 36.51xₙ₋₃|^(α−1) / |27 − 18xₙ₋₁ − 3xₙ₋₂ + xₙ₋₃|^α  (mod 1)'

export default function AlgorithmPage() {
  const [leData, setLeData] = useState(null)
  const [leLoading, setLeLoading] = useState(false)

  const fetchLE = async () => {
    setLeLoading(true)
    try {
      const res = await getLyapunov({ alpha_start: 1.5, alpha_end: 14.0, alpha_step: 0.15 })
      const d = res.data
      setLeData(d.alphas.map((a, i) => ({ alpha: a, le: d.les[i] })))
    } catch {}
    setLeLoading(false)
  }

  return (
    <div style={{ paddingTop: 72, minHeight: '100vh' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '40px 32px' }}>

        <div style={{ marginBottom: 40 }}>
          <span className="tag" style={{ marginBottom: 12, display: 'inline-block' }}>Algorithm Details</span>
          <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 32, fontWeight: 800, marginBottom: 8 }}>
            2D Rational Chaotic Equation
          </h1>
          <p style={{ color: 'var(--text-mid)', fontSize: 13, maxWidth: 680 }}>
            A novel rational-fraction chaotic map achieving a peak Lyapunov Exponent of 15.0524,
            continuous chaotic behaviour with no periodic windows, and a dramatically expanded key space.
          </p>
        </div>

        {/* Core equation */}
        <div className="panel" style={{ marginBottom: 32 }}>
          <span className="panel-title">Core Equation</span>
          <div style={{
            background: 'var(--bg3)', border: '1px solid var(--border2)',
            borderRadius: 8, padding: '16px 20px', overflowX: 'auto',
          }}>
            <code style={{ fontSize: 13, color: 'var(--cyan)', whiteSpace: 'nowrap', letterSpacing: 0.5 }}>
              {EQUATION}
            </code>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 16 }}>
            {[
              ['Chaotic Range', '1.9554 < α < 11.42'],
              ['Max Lyapunov Exp.', '15.0524'],
              ['Periodic Windows', 'None'],
            ].map(([k, v]) => (
              <div key={k} style={{
                background: 'var(--bg3)', border: '1px solid var(--border)',
                borderRadius: 8, padding: '12px 16px', textAlign: 'center',
              }}>
                <div style={{ fontSize: 10, color: 'var(--text-dim)', letterSpacing: 1, textTransform: 'uppercase' }}>{k}</div>
                <div style={{ fontFamily: 'var(--font-head)', fontSize: 17, fontWeight: 800, color: 'var(--cyan)', marginTop: 4 }}>{v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* LE chart */}
        <div className="panel" style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <span className="panel-title" style={{ marginBottom: 0 }}>Lyapunov Exponent vs α</span>
            <button onClick={fetchLE} disabled={leLoading} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'var(--cyan-glow)', border: '1px solid var(--border2)',
              borderRadius: 6, padding: '6px 14px', color: 'var(--cyan)',
              fontSize: 11, cursor: 'pointer',
            }}>
              {leLoading ? <Loader size={12} style={{ animation: 'spin 1s linear infinite' }} /> : null}
              {leLoading ? 'Computing…' : 'Compute Live LE'}
            </button>
          </div>

          {leData ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={leData} margin={{ top: 4, right: 8, bottom: 4, left: -10 }}>
                <XAxis dataKey="alpha" tick={{ fontSize: 9, fill: 'var(--text-dim)' }} />
                <YAxis tick={{ fontSize: 9, fill: 'var(--text-dim)' }} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: 6, fontSize: 11 }}
                  formatter={(v) => [v.toFixed(4), 'LE']}
                  labelFormatter={v => `α = ${v}`}
                />
                <ReferenceLine y={0} stroke="var(--border2)" strokeDasharray="4 4" label={{ value: 'LE = 0', fill: 'var(--text-dim)', fontSize: 9 }} />
                <Line type="monotone" dataKey="le" stroke="var(--cyan)" dot={false} strokeWidth={1.5} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{
              height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-dim)', fontSize: 12, flexDirection: 'column', gap: 8,
            }}>
              <p>Click "Compute Live LE" to generate the Lyapunov Exponent plot.</p>
              <p style={{ fontSize: 10 }}>Note: computation takes ~10–30s depending on server speed.</p>
            </div>
          )}
        </div>

        {/* Key features */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 40 }}>
          {[
            { title: 'Rational Fraction Structure', desc: 'The numerator and denominator rational fractions create strong nonlinearity that avoids the narrow chaotic ranges of polynomial maps.', color: 'var(--cyan)' },
            { title: 'Multi-State Memory (Delay)', desc: 'Uses three delayed feedback states (xₙ₋₁, xₙ₋₂, xₙ₋₃), creating pseudo-hyperchaotic dynamics in a low-dimensional system.', color: 'var(--green)' },
            { title: 'No Periodic Windows', desc: 'Unlike Logistic and Sine maps, the 2D-RCE bifurcation diagram shows no white gaps — every parameter value produces chaos.', color: '#ff88cc' },
            { title: 'Finite-Precision Resilience', desc: 'The modulus operation and rational structure prevent dynamical degradation under limited floating-point precision.', color: 'var(--gold)' },
          ].map(f => (
            <div key={f.title} className="panel" style={{ borderLeft: `3px solid ${f.color}` }}>
              <div style={{ fontFamily: 'var(--font-head)', fontSize: 13, fontWeight: 700, color: f.color, marginBottom: 8 }}>
                {f.title}
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-mid)', lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>

        {/* Pipeline steps */}
        <div className="panel" style={{ marginBottom: 40 }}>
          <span className="panel-title">Encryption Pipeline</span>
          <AlgorithmSteps />
        </div>

      </div>
      <Footer />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
