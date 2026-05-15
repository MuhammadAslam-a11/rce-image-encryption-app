import { useRef } from 'react'
import { Upload, ImageIcon } from 'lucide-react'

export default function UploadCard({ onFile, preview, dragging, onDrop, onDragOver, onDragLeave, label = 'Drop image here or click to browse' }) {
  const inputRef = useRef()

  return (
    <div
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onClick={() => !preview && inputRef.current.click()}
      style={{
        border: `2px dashed ${dragging ? 'var(--cyan)' : 'var(--border2)'}`,
        borderRadius: 'var(--radius-lg)',
        background: dragging ? 'var(--cyan-glow)' : 'var(--bg2)',
        minHeight: 220,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        cursor: preview ? 'default' : 'pointer',
        transition: 'all 0.2s',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {preview ? (
        <>
          <img
            src={preview}
            alt="preview"
            style={{ width:'100%', height:'100%', objectFit:'cover', position:'absolute', inset:0 }}
          />
          {/* overlay click to replace */}
          <div
            onClick={() => inputRef.current.click()}
            style={{
              position:'absolute', inset:0,
              background:'rgba(4,8,16,0.5)',
              display:'flex', alignItems:'center', justifyContent:'center',
              opacity:0, transition:'opacity 0.2s', cursor:'pointer',
            }}
            onMouseEnter={e => e.currentTarget.style.opacity = 1}
            onMouseLeave={e => e.currentTarget.style.opacity = 0}
          >
            <span style={{ color:'#fff', fontSize:12 }}>Click to change</span>
          </div>
        </>
      ) : (
        <>
          <div style={{
            width:52, height:52, borderRadius:'50%',
            background:'var(--cyan-glow)', border:'1px solid var(--border2)',
            display:'flex', alignItems:'center', justifyContent:'center',
            marginBottom:16, color:'var(--cyan)',
          }}>
            <Upload size={22} />
          </div>
          <p style={{ color:'var(--text-mid)', fontSize:13 }}>{label}</p>
          <p style={{ color:'var(--text-dim)', fontSize:11, marginTop:4 }}>PNG, JPG, BMP, TIFF</p>
        </>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display:'none' }}
        onChange={e => onFile && onFile(e.target.files[0])}
      />
    </div>
  )
}
