import { NavLink } from 'react-router-dom'
import { NAV_LINKS } from '../utils/constants'
import { ShieldCheck } from 'lucide-react'

export default function Navbar() {
  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      background: 'rgba(4,8,16,0.92)',
      borderBottom: '1px solid var(--border)',
      backdropFilter: 'blur(12px)',
      display: 'flex', alignItems: 'center',
      padding: '0 32px', height: 56,
      gap: 4,
    }}>
      {/* Logo */}
      <NavLink to="/" style={{ display:'flex', alignItems:'center', gap:8, marginRight:24, color:'var(--cyan)' }}>
        <ShieldCheck size={20} />
        <span style={{ fontFamily:'var(--font-head)', fontWeight:800, fontSize:15, letterSpacing:1 }}>
          2D-RCE
        </span>
      </NavLink>

      {/* Links */}
      <div style={{ display:'flex', gap:2, flex:1 }}>
        {NAV_LINKS.map(({ to, label }) => (
          <NavLink key={to} to={to} end={to==='/'} style={({ isActive }) => ({
            padding: '6px 14px',
            borderRadius: 6,
            fontSize: 12,
            fontFamily: 'var(--font-body)',
            color: isActive ? 'var(--cyan)' : 'var(--text-mid)',
            background: isActive ? 'var(--cyan-glow)' : 'transparent',
            border: isActive ? '1px solid var(--border2)' : '1px solid transparent',
            transition: 'all 0.2s',
          })}>
            {label}
          </NavLink>
        ))}
      </div>

      {/* Status pill */}
      <div style={{
        display:'flex', alignItems:'center', gap:6,
        fontSize: 11, color: 'var(--text-dim)',
        border: '1px solid var(--border)', borderRadius: 20, padding: '3px 12px',
      }}>
        <span style={{
          width:6, height:6, borderRadius:'50%',
          background:'var(--green)',
          boxShadow:'0 0 6px var(--green)',
          animation:'pulse-border 2s infinite',
        }}/>
        SYSTEM ONLINE
      </div>
    </nav>
  )
}
