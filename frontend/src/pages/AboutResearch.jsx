import Footer from '../components/Footer'

const AUTHORS = [
  { name: 'Muntazim Abbas Hashmi', dept: 'Institute of Mathematics', role: 'Lead Author', tag: 'a' },
  { name: 'Saqib Ubaid',          dept: 'Department of Computer Science', role: 'Co-Author', tag: 'b' },
  { name: 'Muhammad Aslam',       dept: 'Department of Cyber Security', role: 'Co-Author', tag: 'c' },
]

const METRICS_TABLE = [
  { metric: 'Information Entropy',  value: '7.9993',   ideal: '8.0000',    status: 'PASS' },
  { metric: 'NPCR',                 value: '99.6105%', ideal: '99.6094%',  status: 'PASS' },
  { metric: 'UACI',                 value: '33.4582%', ideal: '33.4635%',  status: 'PASS' },
  { metric: 'NIST Tests',           value: '15/15',    ideal: '15/15',     status: 'PASS' },
  { metric: 'Max Lyapunov Exp.',    value: '15.0524',  ideal: '> 1.0',     status: 'PASS' },
  { metric: 'Key Space',            value: '2²⁵⁶',     ideal: '> 2¹²⁸',   status: 'PASS' },
]

export default function AboutResearch() {
  return (
    <div style={{ paddingTop: 72, minHeight: '100vh' }}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 32px' }}>

        <div style={{ marginBottom: 40 }}>
          <span className="tag" style={{ marginBottom: 12, display: 'inline-block' }}>Research Paper</span>
          <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 30, fontWeight: 800, marginBottom: 12, lineHeight: 1.2 }}>
            A Novel 2-Dimensional Rational Chaotic Equation for Secure Color Image Encryption
          </h1>
          <p style={{ color: 'var(--text-dim)', fontSize: 12 }}>
            KFUEIT, Rahim Yar Khan, Pakistan
          </p>
        </div>

        {/* Authors */}
        <div className="panel" style={{ marginBottom: 28 }}>
          <span className="panel-title">Authors</span>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 4 }}>
            {AUTHORS.map(a => (
              <div key={a.name} style={{
                background: 'var(--bg3)', border: '1px solid var(--border)',
                borderRadius: 8, padding: '14px 18px', flex: '1 1 220px',
              }}>
                <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 13, color: 'var(--cyan)', marginBottom: 4 }}>
                  {a.name}<sup style={{ fontSize: 9 }}>{a.tag}</sup>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-mid)' }}>{a.dept}</div>
                <div style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 4 }}>{a.role}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Abstract */}
        <div className="panel" style={{ marginBottom: 28 }}>
          <span className="panel-title">Abstract</span>
          <p style={{ fontSize: 13, color: 'var(--text-mid)', lineHeight: 1.8 }}>
            The rapid expansion of 5G networks, the Internet of Things (IoT), and large-scale multimedia
            communication has intensified the need for efficient and highly secure image-encryption mechanisms.
            Traditional cryptographic standards such as AES, DES, and RSA, although reliable for text-based data,
            struggle with the intrinsic characteristics of digital images. This paper proposes a robust Symmetric
            Color Image Encryption Scheme based on a novel <strong style={{ color: 'var(--cyan)' }}>2-Dimensional
            Rational Chaotic Equation (2D-RCE)</strong>. The 2D-RCE introduces a rational-fraction structure that
            exhibits a broader chaotic region, higher ergodicity, and a significantly larger key space compared to
            classical low-dimensional maps. A SHA-256–based dynamic key generation mechanism ensures that the initial
            seeds and control parameters are tightly coupled with the input image, producing a unique one-time
            keystream for every plaintext.
          </p>
        </div>

        {/* Results table */}
        <div className="panel" style={{ marginBottom: 28 }}>
          <span className="panel-title">Key Results</span>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginTop: 8 }}>
            <thead>
              <tr>
                {['Metric', 'Achieved', 'Ideal / Threshold', 'Status'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left', padding: '8px 12px',
                    borderBottom: '1px solid var(--border)',
                    color: 'var(--text-dim)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 400,
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {METRICS_TABLE.map(row => (
                <tr key={row.metric} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '10px 12px', color: 'var(--text)' }}>{row.metric}</td>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', color: 'var(--cyan)', fontWeight: 700 }}>{row.value}</td>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', color: 'var(--text-mid)' }}>{row.ideal}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{
                      fontSize: 10, padding: '2px 8px', borderRadius: 4, fontWeight: 700,
                      background: 'var(--green-dim)', color: 'var(--green)',
                      border: '1px solid var(--green)',
                    }}>✓ {row.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Keywords */}
        <div className="panel" style={{ marginBottom: 28 }}>
          <span className="panel-title">Keywords</span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            {['Chaos Theory', 'Image Encryption', 'Rational Chaotic Equation', 'SHA-256',
              'Bit-Level Permutation', 'Confusion-Diffusion', 'PRNG', 'IoT Security', 'NIST SP 800-22'].map(kw => (
              <span key={kw} className="tag">{kw}</span>
            ))}
          </div>
        </div>

        {/* Institution */}
        <div className="panel">
          <span className="panel-title">Institution</span>
          <p style={{ fontSize: 13, color: 'var(--text-mid)' }}>
            <strong style={{ color: 'var(--text)' }}>Khwaja Fareed University of Engineering &amp; Information Technology (KFUEIT)</strong><br />
            Rahim Yar Khan, Punjab, Pakistan
          </p>
        </div>

      </div>
      <Footer />
    </div>
  )
}
