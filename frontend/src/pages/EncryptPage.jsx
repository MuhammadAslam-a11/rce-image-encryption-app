import { useState } from 'react'
import { ShieldCheck, Loader, Copy, CheckCheck } from 'lucide-react'
import { useImageUpload } from '../hooks/useImageUpload'

import { encryptImage } from '../services/api'
import UploadCard from '../components/UploadCard'
import ImagePreviewCard from '../components/ImagePreviewCard'
import MetricCard from '../components/MetricCard'
import HistogramChart from '../components/HistogramChart'
import CorrelationChart from '../components/CorrelationChart'
import Footer from '../components/Footer'
import { IDEAL_ENTROPY, IDEAL_NPCR, IDEAL_UACI } from '../utils/constants'
import { fmtMs, downloadB64 } from '../utils/formatters'

export default function EncryptPage() {
  const upload = useImageUpload()
  const [loading, setLoading]   = useState(false)
  const [result, setResult]     = useState(null)
  const [error, setError]       = useState(null)
  const [progress, setProgress] = useState(0)
  const [copied, setCopied]     = useState(false)

  const handleEncrypt = async () => {
    if (!upload.file) return
    setLoading(true); setError(null); setResult(null)
    try {
      const res = await encryptImage(upload.file, setProgress)
      setResult(res.data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Encryption failed. Is the backend running?')
    } finally {
      setLoading(false); setProgress(0)
    }
  }

  const copyHash = () => {
    navigator.clipboard.writeText(result.image_hash)
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div style={{ paddingTop: 72, minHeight: '100vh' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 32px' }}>

        {/* Header */}
        <div style={{ marginBottom: 36 }}>
          <span className="tag" style={{ marginBottom: 12, display: 'inline-block' }}>2D-RCE Encryption</span>
          <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 32, fontWeight: 800, marginBottom: 8 }}>
            Encrypt Image
          </h1>
          <p style={{ color: 'var(--text-mid)', fontSize: 13 }}>
            Upload a colour image to encrypt using the 2D Rational Chaotic Equation scheme.
            All security metrics are computed automatically.
          </p>
        </div>

        {/* Upload + action */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 32 }}>
          <div>
            <p className="panel-title" style={{ marginBottom: 10 }}>Plain Image</p>
            <UploadCard
              onFile={upload.handleFile}
              preview={upload.preview}
              dragging={upload.dragging}
              onDrop={upload.onDrop}
              onDragOver={upload.onDragOver}
              onDragLeave={upload.onDragLeave}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16 }}>
            <div className="panel" style={{ flex: 1 }}>
              <p className="panel-title">Algorithm Info</p>
              {[
                ['Map', '2D Rational Chaotic Equation'],
                ['Key Gen', 'SHA-256 dynamic (image-bound)'],
                ['Confusion', 'Global bit permutation'],
                ['Diffusion', 'Chaotic row rotation'],
                ['Key Space', '2²⁵⁶ ≈ 1.15 × 10⁷⁷'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12 }}>
                  <span style={{ color: 'var(--text-dim)' }}>{k}</span>
                  <span style={{ color: 'var(--text-mid)', textAlign: 'right', maxWidth: '60%' }}>{v}</span>
                </div>
              ))}
            </div>
            <button
              onClick={handleEncrypt}
              disabled={!upload.file || loading}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                background: upload.file && !loading ? 'var(--cyan)' : 'var(--bg3)',
                color: upload.file && !loading ? '#040810' : 'var(--text-dim)',
                border: 'none', borderRadius: 10, padding: '14px 32px',
                fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 15,
                letterSpacing: 0.5, cursor: upload.file && !loading ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s',
              }}
            >
              {loading
                ? <><Loader size={18} style={{ animation: 'spin 1s linear infinite' }} /> Encrypting… {progress > 0 && `${progress}%`}</>
                : <><ShieldCheck size={18} /> Encrypt</>}
            </button>
          </div>
        </div>

        {error && (
          <div style={{
            background: 'rgba(255,56,96,0.1)', border: '1px solid var(--red)',
            borderRadius: 8, padding: '12px 16px', marginBottom: 24,
            color: 'var(--red)', fontSize: 13,
          }}>⚠ {error}</div>
        )}

        {/* Results */}
        {result && (
          <div style={{ animation: 'fadeUp 0.4s ease' }}>
            {/* Image comparison */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 28 }}>
              <div>
                <p className="panel-title" style={{ marginBottom: 10 }}>Plain Image</p>
                {upload.preview && (
                  <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
                    <img src={upload.preview} alt="plain"
                      style={{ width: '100%', display: 'block' }} />
                  </div>
                )}
              </div>
              <div>
                <p className="panel-title" style={{ marginBottom: 10 }}>Cipher Image</p>
                <ImagePreviewCard
                  title=""
                  b64={result.cipher_image_b64}
                  tag="ENCRYPTED"
                  tagColor="var(--green)"
                />
              </div>
            </div>

            {/* Hash key */}
            <div className="panel" style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="panel-title" style={{ marginBottom: 0 }}>Image Hash (Save this to decrypt!)</span>
                <button onClick={copyHash} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: 'transparent', border: '1px solid var(--border2)',
                  borderRadius: 6, padding: '4px 10px', color: copied ? 'var(--green)' : 'var(--text-dim)',
                  fontSize: 11, cursor: 'pointer', transition: 'all 0.2s',
                }}>
                  {copied ? <CheckCheck size={12} /> : <Copy size={12} />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <code style={{
                display: 'block', background: 'var(--bg3)',
                border: '1px solid var(--border)', borderRadius: 6,
                padding: '10px 14px', fontSize: 11, color: 'var(--cyan)',
                overflowX: 'auto', whiteSpace: 'nowrap', letterSpacing: 0.5,
              }}>
                {result.image_hash}
              </code>
              <p style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 8 }}>
                ⚠ This SHA-256 hash is required to decrypt. Store it safely.
                Alpha: {result.alpha}
              </p>
            </div>

            {/* Metric cards */}
            <p className="panel-title" style={{ marginBottom: 12 }}>Security Metrics</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
              <MetricCard label="Entropy (Cipher)"   value={result.entropy_cipher?.mean}  ideal={IDEAL_ENTROPY} />
              <MetricCard label="NPCR"               value={result.npcr_uaci?.npcr}       ideal={IDEAL_NPCR} unit="%" />
              <MetricCard label="UACI"               value={result.npcr_uaci?.uaci}       ideal={IDEAL_UACI}  unit="%" />
              <MetricCard label="Uniformity Score"   value={result.uniformity_score}      decimals={4} />
              <MetricCard label="Alpha (control)"    value={result.alpha}                 decimals={4} />
              <MetricCard label="Processing Time"    value={result.processing_time_ms}    decimals={0} unit="ms" />
            </div>

            {/* Charts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
              <HistogramChart plain={result.histogram_plain} cipher={result.histogram_cipher} />
              <CorrelationChart plain={result.correlation_plain} cipher={result.correlation_cipher} />
            </div>

            {/* Entropy per channel */}
            {result.entropy_cipher && (
              <div className="panel" style={{ marginBottom: 20 }}>
                <span className="panel-title">Per-Channel Entropy</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 4 }}>
                  {['R', 'G', 'B', 'gray'].map(ch => (
                    <div key={ch} style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-dim)', letterSpacing: 1, marginBottom: 4 }}>
                        CHANNEL {ch.toUpperCase()}
                      </div>
                      <div style={{
                        fontFamily: 'var(--font-head)', fontSize: 20, fontWeight: 800,
                        color: result.entropy_cipher[ch] > 7.9 ? 'var(--green)' : 'var(--gold)',
                      }}>
                        {result.entropy_cipher[ch]?.toFixed(4)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <Footer />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
