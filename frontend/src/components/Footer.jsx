import { ShieldCheck } from 'lucide-react'

export default function Footer() {
  return (
    <footer style={{
      borderTop: '1px solid var(--border)',
      background: 'var(--bg2)',
      padding: '32px',
      marginTop: 80,
    }}>
      <div style={{
        maxWidth: 1100, margin: '0 auto',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldCheck size={18} color="var(--cyan)" />
          <div>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 13 }}>2D-RCE Encryption</div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>
              Novel 2-Dimensional Rational Chaotic Equation · KFUEIT, Rahim Yar Khan
            </div>
          </div>
        </div>
        <div style={{ fontSize: 10, color: 'var(--text-dim)', textAlign: 'right' }}>
          <div>Entropy: 7.9993 · NPCR: 99.61% · UACI: 33.46%</div>
          <div style={{ marginTop: 2 }}>NIST SP 800-22: 15/15 Passed · Key Space: 2²⁵⁶</div>
        </div>
      </div>
    </footer>
  )
}
