import { Link } from 'react-router-dom'
import HeroSection from '../components/HeroSection'
import Footer from '../components/Footer'
import { Lock, BarChart2, FlaskConical, Cpu } from 'lucide-react'

const FEATURES = [
  {
    icon: <Lock size={20} />,
    title: 'SHA-256 Dynamic Keys',
    desc: 'Each encryption instance derives a unique one-time keystream directly from the plain image hash — eliminating static-key vulnerabilities.',
    color: 'var(--cyan)',
    link: '/algorithm',
  },
  {
    icon: <Cpu size={20} />,
    title: 'Rational Chaotic Map',
    desc: 'The 2D-RCE achieves a peak Lyapunov Exponent of 15.0524 with no periodic windows across its entire chaotic range (1.96 < α < 11.42).',
    color: 'var(--green)',
    link: '/algorithm',
  },
  {
    icon: <FlaskConical size={20} />,
    title: 'Bit-Level Confusion–Diffusion',
    desc: 'Global bit permutation + chaotic row rotation at the binary level destroys pixel correlations and produces noise-like cipher images.',
    color: '#ff88cc',
    link: '/encrypt',
  },
  {
    icon: <BarChart2 size={20} />,
    title: 'Comprehensive Security Metrics',
    desc: 'Entropy, NPCR/UACI, correlation analysis, histogram uniformity, and NIST SP 800-22 — all computed in real-time on upload.',
    color: 'var(--gold)',
    link: '/dashboard',
  },
]

export default function Home() {
  return (
    <div>
      <HeroSection />

      {/* Features */}
      <section style={{ padding: '0 32px 80px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
          {FEATURES.map((f, i) => (
            <Link to={f.link} key={i} style={{
              background: 'var(--bg2)', border: '1px solid var(--border)',
              borderRadius: 12, padding: '24px',
              display: 'flex', flexDirection: 'column', gap: 12,
              transition: 'all 0.2s', textDecoration: 'none',
              animation: `fadeUp 0.5s ${0.1 + i * 0.07}s ease both`,
            }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = f.color
                e.currentTarget.style.transform = 'translateY(-3px)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border)'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              <div style={{
                width: 42, height: 42, borderRadius: 10,
                background: `${f.color}18`, border: `1px solid ${f.color}50`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: f.color,
              }}>
                {f.icon}
              </div>
              <h3 style={{ fontFamily: 'var(--font-head)', fontSize: 15, fontWeight: 700, color: f.color }}>
                {f.title}
              </h3>
              <p style={{ fontSize: 12, color: 'var(--text-mid)', lineHeight: 1.6 }}>{f.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  )
}
