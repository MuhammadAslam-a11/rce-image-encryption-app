import { Download } from 'lucide-react'
import { downloadB64, b64ToDataUrl } from '../utils/formatters'

export default function ImagePreviewCard({ title, b64, tag, tagColor = 'var(--cyan)' }) {
  if (!b64) return null
  const src = b64ToDataUrl(b64)

  return (
    <div className="panel" style={{ padding:0, overflow:'hidden' }}>
      {/* Header */}
      <div style={{
        display:'flex', alignItems:'center', justifyContent:'space-between',
        padding:'12px 16px',
        borderBottom:'1px solid var(--border)',
      }}>
        <span style={{ fontFamily:'var(--font-head)', fontSize:12, fontWeight:700,
          letterSpacing:1.5, textTransform:'uppercase', color:'var(--text-mid)' }}>
          {title}
        </span>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          {tag && (
            <span style={{
              fontSize:10, padding:'2px 8px',
              border:`1px solid ${tagColor}`, borderRadius:4,
              color: tagColor, letterSpacing:1,
            }}>{tag}</span>
          )}
          <button
            onClick={() => downloadB64(b64, `${title.toLowerCase().replace(/\s+/g,'_')}.png`)}
            style={{
              background:'transparent', border:'1px solid var(--border2)',
              borderRadius:6, padding:'4px 8px', color:'var(--text-dim)',
              display:'flex', alignItems:'center', gap:4, fontSize:11,
              transition:'all 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='var(--cyan)'; e.currentTarget.style.color='var(--cyan)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='var(--border2)'; e.currentTarget.style.color='var(--text-dim)' }}
          >
            <Download size={12} /> Save
          </button>
        </div>
      </div>

      {/* Image */}
      <img src={src} alt={title} style={{
        width:'100%', display:'block',
        imageRendering:'pixelated',
      }} />
    </div>
  )
}
