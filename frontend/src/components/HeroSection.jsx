import { Link } from 'react-router-dom'
import { ShieldCheck, Zap, ChevronRight } from 'lucide-react'

const STATS = [
  { label: 'Max Lyapunov Exponent', value: '15.0524', sub: '20× higher than classical maps' },
  { label: 'Information Entropy',   value: '7.9993',  sub: 'Ideal: 8.0000' },
  { label: 'NPCR',                  value: '99.61%',  sub: 'Ideal: 99.6094%' },
  { label: 'UACI',                  value: '33.46%',  sub: 'Ideal: 33.4635%' },
  { label: 'NIST Tests Passed',     value: '15/15',   sub: 'SP 800-22 suite' },
  { label: 'Key Space',             value: '2²⁵⁶',    sub: '≈ 1.15 × 10⁷⁷' },
]

export default function HeroSection() {
  return (
    <section style={{ padding: '100px 32px 60px', maxWidth: 1100, margin: '0 auto' }}>
      {/* Badge */}
      <div className="fade-up" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
        <span className="tag">Research Paper</span>
        <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>KFUEIT · Department of Cyber Security </span>
      </div>

      {/* Headline */}
      <h1 className="fade-up-1" style={{
        fontFamily: 'var(--font-head)', fontSize: 'clamp(32px, 5vw, 58px)',
        fontWeight: 800, lineHeight: 1.1, marginBottom: 20,
        letterSpacing: -1,
      }}>
        Secure Color Image<br />
        <span style={{
          background: 'linear-gradient(90deg, var(--cyan), var(--green))',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>
          Encryption via 2D-RCE
        </span>
      </h1>

      <p className="fade-up-2" style={{
        color: 'var(--text-mid)', fontSize: 15, maxWidth: 600, lineHeight: 1.8, marginBottom: 36, fontFamily: 'var(--font-body)', fontWeight: 400,
      }}>
        A novel 2-Dimensional Rational Chaotic Equation with SHA-256 dynamic key generation,
        bit-level confusion–diffusion, and near-ideal security metrics — designed for IoT and
        real-time multimedia environments.
      </p>

      {/* CTAs */}
      <div className="fade-up-3" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 64 }}>
        <Link to="/encrypt" style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: 'var(--cyan)', color: '#040810',
          padding: '11px 24px', borderRadius: 8, fontWeight: 700,
          fontSize: 13, letterSpacing: 0.5,
          transition: 'all 0.2s',
        }}
          onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <ShieldCheck size={16} /> Encrypt Image
        </Link>
        <Link to="/algorithm" style={{
          display: 'flex', alignItems: 'center', gap: 8,
          border: '1px solid var(--border2)', color: 'var(--text)',
          padding: '11px 24px', borderRadius: 8,
          fontSize: 13, letterSpacing: 0.5, transition: 'all 0.2s',
        }}
          onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--cyan)'}
          onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border2)'}
        >
          Algorithm Details <ChevronRight size={14} />
        </Link>
      </div>

      {/* Stats grid */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12,
      }}>
        {STATS.map((s, i) => (
          <div key={i} style={{
            background: 'var(--bg2)', border: '1px solid var(--border)',
            borderRadius: 10, padding: '16px',
            animation: `fadeUp 0.5s ${0.1 + i * 0.05}s ease both`,
          }}>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 800, color: 'var(--cyan)' }}>
              {s.value}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 2 }}>
              {s.label}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 4 }}>{s.sub}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
