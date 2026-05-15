import { Hash, Shuffle, RotateCcw, Image, Key } from 'lucide-react'

const STEPS = [
  {
    icon: <Image size={18} />,
    title: 'Plain Image Input',
    desc: 'RGB image loaded and resized. Each channel split for independent processing.',
    color: 'var(--text-mid)',
  },
  {
    icon: <Hash size={18} />,
    title: 'SHA-256 Key Generation',
    desc: 'Hash of plain image → unique seeds (x₀, α) for one-time keystream per image.',
    color: 'var(--gold)',
    code: 'H = SHA-256(P)',
  },
  {
    icon: <Key size={18} />,
    title: '2D-RCE Chaotic Sequence',
    desc: 'Rational chaotic map generates pseudo-random sequence with max LE = 15.0524.',
    color: 'var(--cyan)',
    code: 'xₙ = |985.9−1315xₙ₋₁+…|^(α−1) / |27−18xₙ₋₁−…|^α (mod 1)',
  },
  {
    icon: <Image size={18} />,
    title: 'Bit-Matrix Expansion',
    desc: 'Image converted to (H×3) × (W×8) binary matrix. Each pixel → 8-bit row.',
    color: 'var(--text-mid)',
    code: 'B ∈ {0,1}^(M × 8N)',
  },
  {
    icon: <Shuffle size={18} />,
    title: 'Global Bit Permutation (Confusion)',
    desc: 'All bits reordered using chaotic sort indices. Destroys spatial structure.',
    color: '#ff88cc',
    code: 'B′ = B[sort_indices]',
  },
  {
    icon: <RotateCcw size={18} />,
    title: 'Chaotic Row Rotation (Diffusion)',
    desc: 'Each bit-row rotated by chaotic angle θᵢ. Spreads each bit across entire row.',
    color: 'var(--green)',
    code: 'B″[i] = circshift(B′[i], θᵢ)',
  },
  {
    icon: <Image size={18} />,
    title: 'Cipher Image Output',
    desc: 'Bit-matrix converted back to uint8 image. Near-perfect entropy: H = 7.9993.',
    color: 'var(--cyan)',
  },
]

export default function AlgorithmSteps() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {STEPS.map((step, i) => (
        <div key={i} style={{ display: 'flex', gap: 0 }}>
          {/* connector column */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 48, flexShrink: 0 }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'var(--bg3)', border: `2px solid ${step.color}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: step.color, flexShrink: 0, position: 'relative', zIndex: 1,
              boxShadow: `0 0 12px ${step.color}40`,
            }}>
              {step.icon}
            </div>
            {i < STEPS.length - 1 && (
              <div style={{ width: 2, flex: 1, minHeight: 20, background: 'var(--border)', margin: '4px 0' }} />
            )}
          </div>

          {/* content */}
          <div style={{ padding: '0 0 28px 16px', flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{
                fontFamily: 'var(--font-head)', fontSize: 13, fontWeight: 700,
                color: step.color,
              }}>
                Step {i + 1} — {step.title}
              </span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-mid)', lineHeight: 1.75, fontFamily: 'var(--font-body)', marginBottom: step.code ? 8 : 0 }}>
              {step.desc}
            </p>
            {step.code && (
              <code style={{
                display: 'block', fontSize: 11,
                background: 'var(--bg3)', border: '1px solid var(--border)',
                borderRadius: 6, padding: '6px 12px',
                color: step.color, overflowX: 'auto', whiteSpace: 'nowrap',
              }}>
                {step.code}
              </code>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
