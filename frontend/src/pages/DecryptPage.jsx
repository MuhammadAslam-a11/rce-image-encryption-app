import { useState } from 'react'
import { Unlock, Loader } from 'lucide-react'
import { useImageUpload } from '../hooks/useImageUpload'
import { decryptImage } from '../services/api'
import UploadCard from '../components/UploadCard'
import ImagePreviewCard from '../components/ImagePreviewCard'
import Footer from '../components/Footer'

export default function DecryptPage() {
  const upload   = useImageUpload()
  const [hash, setHash]     = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult]   = useState(null)
  const [error, setError]     = useState(null)

  const handleDecrypt = async () => {
    if (!upload.file || !hash.trim()) return
    setLoading(true); setError(null); setResult(null)
    try {
      const res = await decryptImage(upload.file, hash.trim())
      setResult(res.data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Decryption failed. Check your hash.')
    } finally {
      setLoading(false)
    }
  }

  const hashOk = hash.trim().length === 64

  return (
    <div style={{ paddingTop: 72, minHeight: '100vh' }}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 32px' }}>

        <div style={{ marginBottom: 36 }}>
          <span className="tag" style={{ marginBottom: 12, display: 'inline-block' }}>Decryption</span>
          <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 32, fontWeight: 800, marginBottom: 8 }}>
            Decrypt Image
          </h1>
          <p style={{ color: 'var(--text-mid)', fontSize: 13 }}>
            Upload a cipher image and paste the SHA-256 hash of the original plain image to decrypt.
          </p>
        </div>

        {/* Upload */}
        <div style={{ marginBottom: 24 }}>
          <p className="panel-title" style={{ marginBottom: 10 }}>Cipher Image</p>
          <UploadCard
            onFile={upload.handleFile}
            preview={upload.preview}
            dragging={upload.dragging}
            onDrop={upload.onDrop}
            onDragOver={upload.onDragOver}
            onDragLeave={upload.onDragLeave}
            label="Drop encrypted image here"
          />
        </div>

        {/* Hash input */}
        <div className="panel" style={{ marginBottom: 24 }}>
          <p className="panel-title">SHA-256 Image Hash</p>
          <textarea
            value={hash}
            onChange={e => setHash(e.target.value)}
            placeholder="Paste the 64-character SHA-256 hash returned during encryption…"
            style={{
              width: '100%', background: 'var(--bg3)',
              border: `1px solid ${hash ? (hashOk ? 'var(--green)' : 'var(--red)') : 'var(--border)'}`,
              borderRadius: 6, padding: '10px 12px',
              color: 'var(--text)', fontFamily: 'var(--font-mono)', fontSize: 12,
              resize: 'vertical', minHeight: 72, outline: 'none',
            }}
          />
          <p style={{ fontSize: 10, color: hash ? (hashOk ? 'var(--green)' : 'var(--red)') : 'var(--text-dim)', marginTop: 6 }}>
            {hash ? (hashOk ? `✓ Valid hash (${hash.trim().length} chars)` : `✗ Invalid — need 64 chars, got ${hash.trim().length}`) : 'Hash required for decryption'}
          </p>
        </div>

        <button
          onClick={handleDecrypt}
          disabled={!upload.file || !hashOk || loading}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            background: upload.file && hashOk && !loading ? 'var(--green)' : 'var(--bg3)',
            color: upload.file && hashOk && !loading ? '#040810' : 'var(--text-dim)',
            border: 'none', borderRadius: 10, padding: '13px 32px',
            fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 15,
            cursor: upload.file && hashOk && !loading ? 'pointer' : 'not-allowed',
            marginBottom: 32, transition: 'all 0.2s',
          }}
        >
          {loading
            ? <><Loader size={18} style={{ animation: 'spin 1s linear infinite' }} /> Decrypting…</>
            : <><Unlock size={18} /> Decrypt</>}
        </button>

        {error && (
          <div style={{
            background: 'rgba(255,56,96,0.1)', border: '1px solid var(--red)',
            borderRadius: 8, padding: '12px 16px', marginBottom: 24,
            color: 'var(--red)', fontSize: 13,
          }}>⚠ {error}</div>
        )}

        {result && (
          <div style={{ animation: 'fadeUp 0.4s ease' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <p className="panel-title" style={{ marginBottom: 10 }}>Cipher Image</p>
                <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
                  <img src={upload.preview} alt="cipher" style={{ width: '100%', display: 'block' }} />
                </div>
              </div>
              <div>
                <p className="panel-title" style={{ marginBottom: 10 }}>Decrypted Image</p>
                <ImagePreviewCard
                  title=""
                  b64={result.plain_image_b64}
                  tag="DECRYPTED"
                  tagColor="var(--green)"
                />
              </div>
            </div>
            <div style={{
              marginTop: 20, background: 'var(--green-dim)',
              border: '1px solid var(--green)', borderRadius: 8,
              padding: '12px 16px', color: 'var(--green)', fontSize: 13,
            }}>
              ✓ {result.message}
            </div>
          </div>
        )}
      </div>
      <Footer />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
