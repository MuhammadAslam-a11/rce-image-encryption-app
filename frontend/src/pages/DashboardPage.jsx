import { useState } from 'react'
import { BarChart2, Loader, CheckCircle2, XCircle } from 'lucide-react'
import { useImageUpload } from '../hooks/useImageUpload'
import { analyzeImage, generateReport } from '../services/api'
import UploadCard from '../components/UploadCard'
import MetricCard from '../components/MetricCard'
import HistogramChart from '../components/HistogramChart'
import Footer from '../components/Footer'
import { downloadJson } from '../utils/formatters'

export default function DashboardPage() {
  const upload = useImageUpload()
  const [loading, setLoading] = useState(false)
  const [result, setResult]   = useState(null)
  const [error, setError]     = useState(null)

  const handle = async () => {
    if (!upload.file) return
    setLoading(true); setError(null)
    try {
      const res = await analyzeImage(upload.file)
      setResult(res.data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Analysis failed.')
    } finally { setLoading(false) }
  }

  const handleReport = async () => {
    if (!upload.file) return
    try {
      const res = await generateReport(upload.file)
      downloadJson(res.data, 'rce_security_report.json')
    } catch {}
  }

  return (
    <div style={{ paddingTop: 72, minHeight: '100vh' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 32px' }}>
        <div style={{ marginBottom: 36 }}>
          <span className="tag" style={{ marginBottom: 12, display: 'inline-block' }}>Analysis Dashboard</span>
          <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 32, fontWeight: 800, marginBottom: 8 }}>
            Security Analysis
          </h1>
          <p style={{ color: 'var(--text-mid)', fontSize: 13 }}>
            Upload any image (plain or cipher) for a full statistical security analysis.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 24, marginBottom: 32 }}>
          <div>
            <p className="panel-title" style={{ marginBottom: 10 }}>Image</p>
            <UploadCard
              onFile={upload.handleFile}
              preview={upload.preview}
              dragging={upload.dragging}
              onDrop={upload.onDrop}
              onDragOver={upload.onDragOver}
              onDragLeave={upload.onDragLeave}
            />
            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <button onClick={handle} disabled={!upload.file || loading} style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                background: upload.file && !loading ? 'var(--cyan)' : 'var(--bg3)',
                color: upload.file && !loading ? '#040810' : 'var(--text-dim)',
                border: 'none', borderRadius: 8, padding: '11px',
                fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 13,
                cursor: upload.file && !loading ? 'pointer' : 'not-allowed',
              }}>
                {loading ? <Loader size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <BarChart2 size={15} />}
                {loading ? 'Analysing…' : 'Analyse'}
              </button>
              <button onClick={handleReport} disabled={!upload.file} style={{
                padding: '11px 16px', background: 'transparent',
                border: '1px solid var(--border2)', borderRadius: 8,
                color: 'var(--text-dim)', cursor: upload.file ? 'pointer' : 'not-allowed',
                fontSize: 11,
              }}>Export JSON</button>
            </div>
          </div>

          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="panel-title">What This Analyses</span>
            {[
              ['Shannon Entropy', 'Measures randomness per channel. Ideal cipher: H → 8.0'],
              ['Histogram Uniformity', 'Flat histogram = good cipher. Clustered = structured data.'],
              ['Pixel Correlation', 'Adjacent pixel correlation in H/V/D directions. Ideal: ≈ 0.'],
              ['NIST SP 800-22', 'Full 15-test randomness suite on the chaotic sequence.'],
            ].map(([t, d]) => (
              <div key={t} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--cyan)', fontSize: 12, minWidth: 160, fontWeight: 600 }}>{t}</span>
                <span style={{ color: 'var(--text-mid)', fontSize: 12 }}>{d}</span>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div style={{
            background: 'rgba(255,56,96,0.1)', border: '1px solid var(--red)',
            borderRadius: 8, padding: '12px 16px', marginBottom: 24, color: 'var(--red)', fontSize: 13,
          }}>⚠ {error}</div>
        )}

        {result && (
          <div style={{ animation: 'fadeUp 0.4s ease' }}>
            {/* Entropy cards */}
            <p className="panel-title" style={{ marginBottom: 12 }}>Information Entropy</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
              {['R', 'G', 'B', 'gray'].map(ch => (
                <MetricCard key={ch} label={`Entropy — ${ch.toUpperCase()}`}
                  value={result.entropy?.[ch]} ideal={8.0} />
              ))}
            </div>

            {/* Histogram */}
            <div style={{ marginBottom: 24 }}>
              <HistogramChart cipher={{ ...result.histogram }} title="Histogram Distribution" />
            </div>

            {/* Correlation table */}
            <div className="panel" style={{ marginBottom: 24 }}>
              <span className="panel-title">Pixel Correlation Coefficients</span>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginTop: 8 }}>
                <thead>
                  <tr>
                    {['Channel', 'Horizontal', 'Vertical', 'Diagonal'].map(h => (
                      <th key={h} style={{
                        textAlign: 'left', padding: '6px 12px',
                        borderBottom: '1px solid var(--border)',
                        color: 'var(--text-dim)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 400,
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(result.correlation || {}).map(([ch, vals]) => (
                    <tr key={ch} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 12px', color: 'var(--cyan)', fontWeight: 700 }}>{ch}</td>
                      {['horizontal', 'vertical', 'diagonal'].map(d => (
                        <td key={d} style={{
                          padding: '8px 12px', fontFamily: 'var(--font-mono)',
                          color: Math.abs(vals[d]) < 0.05 ? 'var(--green)' : 'var(--gold)',
                        }}>
                          {vals[d]?.toFixed(4)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Uniformity */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
              <MetricCard label="Histogram Uniformity Score" value={result.uniformity_score} decimals={4} />
            </div>

            {/* NIST */}
            {result.nist_results && (
              <div className="panel">
                <span className="panel-title">NIST SP 800-22 Test Results</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 8, marginTop: 12 }}>
                  {result.nist_results.map(t => (
                    <div key={t.test} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      background: 'var(--bg3)', borderRadius: 6, padding: '8px 12px',
                      border: `1px solid ${t.pass ? 'var(--green)' : 'var(--red)'}20`,
                    }}>
                      {t.pass
                        ? <CheckCircle2 size={14} color="var(--green)" />
                        : <XCircle     size={14} color="var(--red)" />}
                      <span style={{ flex: 1, fontSize: 11, color: 'var(--text-mid)' }}>{t.test}</span>
                      <span style={{
                        fontFamily: 'var(--font-mono)', fontSize: 11,
                        color: t.pass ? 'var(--green)' : 'var(--red)', fontWeight: 700,
                      }}>
                        {t.p_value.toFixed(4)}
                      </span>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 12 }}>
                  Threshold α = 0.01 — all P-values must exceed this to pass.
                </p>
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
