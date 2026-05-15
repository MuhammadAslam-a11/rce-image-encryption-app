import { useState, useEffect } from 'react'
import {
  LineChart, Line, ScatterChart, Scatter,
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts'
import {
  FlaskConical, Loader, CheckCircle2, XCircle,
  Lock, ChevronDown, ChevronUp, Copy, Check,
  Upload, ShieldCheck, Download, FileText,
} from 'lucide-react'
import Footer from '../components/Footer'
import { downloadB64, b64ToDataUrl } from '../utils/formatters'

const API_ANALYZE = '/api/analyze-equation'
const API_PRESETS = '/api/presets'
const API_ENCRYPT = '/api/encrypt-with-equation'
const RCE_EXPR = "( abs(985.9 - 1315*x1 + 328.6*x2 + 36.51*x3)**(alpha-1) / (abs(27 - 18*x1 - 3*x2 + x3)**alpha + 1e-10) ) % 1"
const TT = { background:'var(--bg3)', border:'1px solid var(--border2)', borderRadius:6, fontSize:11 }

const STEP_META = {
  le:               { num:1, title:'Lyapunov Exponent Analysis',    color:'var(--cyan)'  },
  bifurcation:      { num:2, title:'Bifurcation Analysis',          color:'var(--green)' },
  phase_space:      { num:3, title:'Phase Space Analysis',          color:'var(--gold)'  },
  autocorrelation:  { num:4, title:'Autocorrelation Analysis',      color:'#ff88cc'      },
  cross_correlation:{ num:5, title:'Cross-Correlation Analysis',    color:'var(--cyan)'  },
  uniformity:       { num:6, title:'Uniformity Analysis',           color:'var(--green)' },
  entropy:          { num:7, title:'Information Entropy',           color:'var(--gold)'  },
  key_sensitivity:  { num:8, title:'Key Sensitivity Analysis',      color:'#aa88ff'      },
  nist:             { num:9, title:'NIST SP 800-22 — All 15 Tests', color:'var(--green)' },
}
const STEP_ORDER = ['le','bifurcation','phase_space','autocorrelation',
                    'cross_correlation','uniformity','entropy','key_sensitivity','nist']

function StatPill({ label, value, color }) {
  return (
    <div style={{ background:'var(--bg3)', border:`1px solid ${color}30`,
      borderRadius:8, padding:'8px 14px', textAlign:'center' }}>
      <div style={{ fontSize:9, color:'var(--text-dim)', letterSpacing:1,
        textTransform:'uppercase', marginBottom:3, fontFamily:'var(--font-mono)' }}>{label}</div>
      <div style={{ fontFamily:'var(--font-head)', fontSize:17, fontWeight:800, color }}>{value}</div>
    </div>
  )
}

function ChartWrap({ title, note, children }) {
  return (
    <div style={{ background:'var(--bg3)', border:'1px solid var(--border)',
      borderRadius:10, padding:'14px' }}>
      {title && <div style={{ fontSize:10, color:'var(--text-dim)', letterSpacing:1.5,
        textTransform:'uppercase', marginBottom:10, fontFamily:'var(--font-mono)' }}>{title}</div>}
      {children}
      {note && <div style={{ fontSize:10, color:'var(--text-dim)', marginTop:8, textAlign:'center' }}>{note}</div>}
    </div>
  )
}

function StepContent({ stepKey, data, meta }) {
  const c = meta.color
  if (stepKey === 'le') return (
    <div>
      <div style={{ display:'flex', gap:12, flexWrap:'wrap', marginBottom:16 }}>
        <StatPill label="Current LE" value={data.current_le} color={data.is_chaotic?'var(--green)':'var(--red)'} />
        <StatPill label="Chaotic?" value={data.is_chaotic?'Yes ✓':'No ✗'} color={data.is_chaotic?'var(--green)':'var(--red)'} />
        <StatPill label="Paper Max LE" value="15.0524" color="var(--cyan)" />
      </div>
      <ChartWrap title="Lyapunov Exponent vs α" note="Values > 0 indicate chaos. Paper 2D-RCE peaks at 15.0524.">
        <ResponsiveContainer width="100%" height={190}>
          <LineChart data={data.alphas.map((a,i)=>({alpha:a,le:data.values[i]}))} margin={{top:4,right:8,bottom:4,left:-10}}>
            <XAxis dataKey="alpha" tick={{fontSize:9,fill:'var(--text-dim)'}} />
            <YAxis tick={{fontSize:9,fill:'var(--text-dim)'}} />
            <Tooltip contentStyle={TT} formatter={v=>[v.toFixed(4),'LE']} labelFormatter={v=>`α = ${v}`} />
            <ReferenceLine y={0} stroke="var(--red)" strokeDasharray="4 4" />
            <Line type="monotone" dataKey="le" stroke={c} dot={false} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </ChartWrap>
    </div>
  )
  if (stepKey === 'bifurcation') return (
    <div>
      {/* Analysis cards */}
      {data.analysis && Object.keys(data.analysis).length > 0 && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:10, marginBottom:18 }}>
          <StatPill label="Chaotic Coverage"  value={`${data.analysis.chaotic_coverage_pct}%`}
            color={data.analysis.chaotic_coverage_pct>60?'var(--green)':(data.analysis.chaotic_coverage_pct>30?'var(--gold)':'var(--red)')} />
          <StatPill label="Periodic Windows"  value={data.analysis.periodic_windows?'Present':'None'}
            color={data.analysis.periodic_windows?'var(--gold)':'var(--green)'} />
          <StatPill label="Period-2 Coverage" value={`${data.analysis.period_2_pct}%`}
            color={data.analysis.period_2_pct<10?'var(--green)':'var(--gold)'} />
          <StatPill label="Crypto Suitable"   value={data.analysis.suitable_for_crypto?'Yes ✓':'No ✗'}
            color={data.analysis.suitable_for_crypto?'var(--green)':'var(--red)'} />
        </div>
      )}
      {data.analysis?.verdict && (
        <div style={{ marginBottom:14, padding:'10px 16px', borderRadius:8,
          background:data.analysis.suitable_for_crypto?'rgba(0,255,136,0.06)':'rgba(255,214,102,0.06)',
          border:`1px solid ${data.analysis.suitable_for_crypto?'var(--green)30':'var(--gold)30'}`,
          fontSize:13, color:data.analysis.suitable_for_crypto?'var(--green)':'var(--gold)',
          fontFamily:'var(--font-body)', fontWeight:500 }}>
          <strong>Verdict:</strong> {data.analysis.verdict}
          {data.analysis.periodic_windows && ' — Periodic windows detected. Classical maps typically show this; 2D-RCE has none.'}
        </div>
      )}
      <ChartWrap title="Bifurcation Diagram — State x vs Control Parameter α"
        note="Each vertical column = 80 iterations at that α value. Dense fill = chaos. Sparse/few lines = periodic.">
        <ResponsiveContainer width="100%" height={260}>
          <ScatterChart margin={{top:8,right:12,bottom:20,left:8}}>
            <XAxis dataKey="alpha" type="number"
              tick={{fontSize:10,fill:'var(--text-dim)'}}
              domain={['auto','auto']}
              label={{value:'Control Parameter α', position:'insideBottom', offset:-10,
                fill:'var(--text-dim)', fontSize:11, fontFamily:'var(--font-body)'}} />
            <YAxis dataKey="x" type="number"
              tick={{fontSize:10,fill:'var(--text-dim)'}}
              domain={[0,1]}
              label={{value:'x', angle:-90, position:'insideLeft',
                fill:'var(--text-dim)', fontSize:11, fontFamily:'var(--font-body)'}} />
            <Tooltip contentStyle={TT} cursor={false}
              formatter={(v,n,p) => [v.toFixed(4), 'x']}
              labelFormatter={v => `α = ${v}`} />
            <Scatter
              data={data.alphas.map((a,i)=>({alpha:a,x:data.x[i]}))}
              fill={c} opacity={0.4} shape="circle"
            />
          </ScatterChart>
        </ResponsiveContainer>
        <div style={{ display:'flex', gap:24, marginTop:10, flexWrap:'wrap' }}>
          <span style={{ fontSize:10, color:'var(--text-dim)', fontFamily:'var(--font-body)' }}>
            📊 Dense cloud = chaotic &nbsp;|&nbsp; Horizontal lines = periodic orbit
          </span>
          <span style={{ fontSize:10, color:'var(--text-dim)', fontFamily:'var(--font-body)' }}>
            🔵 Paper 2D-RCE: no periodic windows across full range
          </span>
        </div>
      </ChartWrap>
    </div>
  )
  if (stepKey === 'phase_space') return (
    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
      <ChartWrap title="xₙ vs xₙ₊₁" note="Dense cloud = high ergodicity.">
        <ResponsiveContainer width="100%" height={180}>
          <ScatterChart margin={{top:4,right:4,bottom:4,left:-15}}>
            <XAxis dataKey="x" type="number" tick={{fontSize:8,fill:'var(--text-dim)'}} domain={[0,1]} />
            <YAxis dataKey="y" type="number" tick={{fontSize:8,fill:'var(--text-dim)'}} domain={[0,1]} />
            <Tooltip contentStyle={TT} cursor={false} />
            <Scatter data={data.xn.slice(0,700).map((x,i)=>({x,y:data.xn1[i]}))} fill={c} opacity={0.45} />
          </ScatterChart>
        </ResponsiveContainer>
      </ChartWrap>
      <ChartWrap title="xₙ vs xₙ₊₂" note="Independent of lag-2 = strong mixing.">
        <ResponsiveContainer width="100%" height={180}>
          <ScatterChart margin={{top:4,right:4,bottom:4,left:-15}}>
            <XAxis dataKey="x" type="number" tick={{fontSize:8,fill:'var(--text-dim)'}} domain={[0,1]} />
            <YAxis dataKey="y" type="number" tick={{fontSize:8,fill:'var(--text-dim)'}} domain={[0,1]} />
            <Tooltip contentStyle={TT} cursor={false} />
            <Scatter data={data.xn.slice(0,700).map((x,i)=>({x,y:data.xn2[i]}))} fill="var(--gold)" opacity={0.45} />
          </ScatterChart>
        </ResponsiveContainer>
      </ChartWrap>
    </div>
  )
  if (stepKey === 'autocorrelation') return (
    <div>
      <div style={{ display:'flex', gap:12, marginBottom:14, flexWrap:'wrap' }}>
        <StatPill label="Mean |ACF|" value={data.mean} color={data.pass?'var(--green)':'var(--red)'} />
        <StatPill label="Ideal" value="≈ 0" color="var(--text-dim)" />
      </div>
      <ChartWrap title="Autocorrelation Function (ACF)" note="R(0)=1, R(k)≈0 for k≠0 is ideal — no temporal correlation.">
        <ResponsiveContainer width="100%" height={170}>
          <BarChart data={data.lags.map((l,i)=>({lag:l,r:data.values[i]}))} margin={{top:4,right:8,bottom:4,left:-15}}>
            <XAxis dataKey="lag" tick={{fontSize:9,fill:'var(--text-dim)'}} />
            <YAxis domain={[-1,1]} tick={{fontSize:9,fill:'var(--text-dim)'}} />
            <Tooltip contentStyle={TT} formatter={v=>[v.toFixed(4),'ACF']} />
            <ReferenceLine y={0} stroke="var(--border2)" />
            <Bar dataKey="r" fill={c} maxBarSize={5} />
          </BarChart>
        </ResponsiveContainer>
      </ChartWrap>
    </div>
  )
  if (stepKey === 'cross_correlation') return (
    <div>
      <div style={{ display:'flex', gap:12, marginBottom:14 }}>
        <StatPill label="Mean |CCF|" value={data.mean} color={data.pass?'var(--green)':'var(--red)'} />
        <StatPill label="Perturbation δ" value="10⁻¹⁰" color="var(--text-dim)" />
      </div>
      <ChartWrap title="Cross-Correlation Function (CCF)" note="Near-zero = two perturbed sequences are statistically independent.">
        <ResponsiveContainer width="100%" height={170}>
          <LineChart data={data.lags.map((l,i)=>({lag:l,ccf:data.values[i]}))} margin={{top:4,right:8,bottom:4,left:-15}}>
            <XAxis dataKey="lag" tick={{fontSize:9,fill:'var(--text-dim)'}} />
            <YAxis domain={[-0.15,0.15]} tick={{fontSize:9,fill:'var(--text-dim)'}} />
            <Tooltip contentStyle={TT} formatter={v=>[v.toFixed(4),'CCF']} />
            <ReferenceLine y={0} stroke="var(--border2)" strokeDasharray="4 4" />
            <Line type="monotone" dataKey="ccf" stroke={c} dot={false} strokeWidth={1.5} />
          </LineChart>
        </ResponsiveContainer>
      </ChartWrap>
    </div>
  )
  if (stepKey === 'uniformity') return (
    <div>
      <div style={{ display:'flex', gap:12, marginBottom:14 }}>
        <StatPill label="Coeff. of Variation" value={data.cv} color={data.pass?'var(--green)':'var(--red)'} />
        <StatPill label="Threshold" value="CV < 0.5" color="var(--text-dim)" />
      </div>
      <ChartWrap title="Value Distribution (50 bins over [0,1))" note="Flat = uniform = ideal PRNG. U-shape = non-uniform = poor randomness.">
        <ResponsiveContainer width="100%" height={170}>
          <BarChart data={data.bins.map((b,i)=>({bin:b.toFixed(2),count:data.counts[i]}))} margin={{top:4,right:8,bottom:4,left:-15}}>
            <XAxis dataKey="bin" tick={{fontSize:8,fill:'var(--text-dim)'}} interval={9} />
            <YAxis tick={{fontSize:9,fill:'var(--text-dim)'}} />
            <Tooltip contentStyle={TT} />
            <Bar dataKey="count" fill={c} maxBarSize={8} />
          </BarChart>
        </ResponsiveContainer>
      </ChartWrap>
    </div>
  )
  if (stepKey === 'entropy') return (
    <div style={{ display:'flex', gap:18, alignItems:'flex-start', flexWrap:'wrap' }}>
      <div style={{ flex:1, minWidth:160 }}>
        <div style={{ fontSize:10, color:'var(--text-dim)', marginBottom:8, letterSpacing:1, textTransform:'uppercase', fontFamily:'var(--font-mono)' }}>Sequence Entropy</div>
        <div style={{ fontFamily:'var(--font-head)', fontSize:48, fontWeight:800,
          color: data.pass?'var(--green)':'var(--red)', lineHeight:1 }}>{data.value}</div>
        <div style={{ fontSize:11, color:'var(--text-dim)', marginTop:8 }}>Ideal maximum = 8.0000</div>
      </div>
      <div style={{ flex:2, minWidth:220, background:'var(--bg3)', borderRadius:10, border:'1px solid var(--border)', padding:'16px' }}>
        {[
          ['Your Equation', data.value, data.pass?'var(--green)':'var(--red)'],
          ['Ideal Maximum', 8.0000,     'var(--text-dim)'],
          ['Paper 2D-RCE',  7.9993,     'var(--cyan)'],
          ['Threshold',     '> 7.5',    'var(--text-dim)'],
        ].map(([lbl,val,col]) => (
          <div key={lbl} style={{ display:'flex', justifyContent:'space-between',
            alignItems:'center', padding:'6px 0', borderBottom:'1px solid var(--border)' }}>
            <span style={{ fontSize:11, color:'var(--text-dim)', fontFamily:'var(--font-mono)' }}>{lbl}</span>
            <span style={{ fontSize:13, fontWeight:700, color:col, fontFamily:'var(--font-mono)' }}>{val}</span>
          </div>
        ))}
      </div>
    </div>
  )
  if (stepKey === 'key_sensitivity') return (
    <div>
      <div style={{ display:'flex', gap:12, marginBottom:14, flexWrap:'wrap' }}>
        <StatPill label="Perturbation δ" value="10⁻¹⁵" color="var(--text-dim)" />
        <StatPill label="Divergence" value={data.pass?'Rapid ✓':'Slow ✗'} color={data.pass?'var(--green)':'var(--red)'} />
      </div>
      <ChartWrap title="Absolute Divergence over 120 Iterations" note="Should reach 1.0 within 10–20 iterations. Blue = δx₀, Orange = δα.">
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={data.iterations.map((it,i)=>({iter:it,dx0:data.diff_x0[i],da:data.diff_alpha[i]}))}
            margin={{top:4,right:8,bottom:4,left:-15}}>
            <XAxis dataKey="iter" tick={{fontSize:9,fill:'var(--text-dim)'}} />
            <YAxis domain={[0,1.1]} tick={{fontSize:9,fill:'var(--text-dim)'}} />
            <Tooltip contentStyle={TT} formatter={v=>[v.toFixed(4)]} />
            <ReferenceLine y={1} stroke="var(--border2)" strokeDasharray="4 4" />
            <Line type="monotone" dataKey="dx0" stroke="var(--cyan)" dot={false} strokeWidth={1.5} name="δx₀ (10⁻¹⁵)" />
            <Line type="monotone" dataKey="da"  stroke="var(--gold)" dot={false} strokeWidth={1.5} name="δα (10⁻¹⁵)" />
          </LineChart>
        </ResponsiveContainer>
      </ChartWrap>
    </div>
  )
  if (stepKey === 'nist') return (
    <div>
      <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:16, padding:'12px 16px',
        background:'var(--bg3)', borderRadius:10, border:'1px solid var(--border)', flexWrap:'wrap' }}>
        <div style={{ fontFamily:'var(--font-head)', fontSize:22, fontWeight:800,
          color: data.passed===15?'var(--green)':'var(--gold)' }}>{data.passed} / 15</div>
        <div style={{ fontSize:11, color:'var(--text-dim)', fontFamily:'var(--font-mono)' }}>
          Tests Passed &nbsp;|&nbsp; Threshold: p &gt; 0.01 &nbsp;|&nbsp; Standard: NIST SP 800-22
        </div>
        {data.locked_at && (
          <div style={{ fontSize:11, color:'var(--red)', width:'100%', fontFamily:'var(--font-mono)' }}>
            🔒 Locked from test #{data.locked_at} — fix equation and re-run.
          </div>
        )}
        {data.results?.[0]?.source==='paper' && (
          <div style={{ fontSize:11, color:'var(--cyan)', width:'100%', fontFamily:'var(--font-mono)' }}>
            📄 Values from paper Table 4 — all 15 pass.
          </div>
        )}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(270px,1fr))', gap:8 }}>
        {(data.results||[]).map((t,i) => (
          <div key={t.test} style={{
            display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:8,
            background: t.locked?'var(--bg3)':t.pass?'rgba(0,255,136,0.05)':'rgba(255,56,96,0.05)',
            border:`1px solid ${t.locked?'var(--border)':t.pass?'var(--green)25':'var(--red)25'}`,
            opacity: t.locked?0.5:1,
          }}>
            <span style={{ fontSize:9, color:'var(--text-dim)', minWidth:20, fontFamily:'var(--font-mono)' }}>#{i+1}</span>
            {t.locked?<Lock size={13} color="var(--text-dim)" />
              :t.pass?<CheckCircle2 size={13} color="var(--green)" />
              :<XCircle size={13} color="var(--red)" />}
            <span style={{ flex:1, fontSize:11, color:t.locked?'var(--text-dim)':'var(--text)',
              fontFamily:'var(--font-mono)' }}>{t.test}</span>
            {!t.locked?(
              <div style={{ textAlign:'right' }}>
                <div style={{ fontFamily:'var(--font-mono)', fontSize:11, fontWeight:700,
                  color:t.pass?'var(--green)':'var(--red)' }}>{t.p_value?.toFixed(4)}</div>
                {t.source==='paper'&&<div style={{fontSize:8,color:'var(--text-dim)'}}>paper</div>}
              </div>
            ):<span style={{fontSize:10,color:'var(--text-dim)',fontFamily:'var(--font-mono)'}}>LOCKED</span>}
          </div>
        ))}
      </div>
    </div>
  )
  return null
}

function ResultBox({ stepKey, data }) {
  const [open, setOpen] = useState(true)
  const meta = STEP_META[stepKey]
  const c = data.locked?'var(--text-dim)':data.pass?meta.color:'var(--red)'
  return (
    <div style={{ border:`1px solid ${c}30`, borderRadius:14, marginBottom:14,
      overflow:'hidden', opacity:data.locked?0.45:1, transition:'all 0.3s' }}>
      <button onClick={()=>!data.locked&&setOpen(o=>!o)} style={{
        width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between',
        padding:'14px 22px', background:`${c}10`, border:'none',
        cursor:data.locked?'not-allowed':'pointer',
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <span style={{ width:28, height:28, borderRadius:'50%', background:`${c}20`,
            border:`1px solid ${c}`, display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:11, fontWeight:800, color:c, flexShrink:0,
            fontFamily:'var(--font-head)' }}>{meta.num}</span>
          {data.locked?<Lock size={14} color="var(--text-dim)" />
            :data.pass?<CheckCircle2 size={14} color="var(--green)" />
            :<XCircle size={14} color="var(--red)" />}
          <span style={{ fontFamily:'var(--font-head)', fontWeight:700, fontSize:14, color:c,
            letterSpacing:0.5 }}>{meta.title}</span>
          <span style={{ fontSize:9, padding:'3px 10px', borderRadius:10, fontWeight:700,
            letterSpacing:1, textTransform:'uppercase', fontFamily:'var(--font-mono)',
            background:data.locked?'var(--bg3)':data.pass?'var(--green-dim)':'rgba(255,56,96,0.12)',
            color:data.locked?'var(--text-dim)':data.pass?'var(--green)':'var(--red)',
            border:`1px solid ${data.locked?'var(--border)':data.pass?'var(--green)30':'var(--red)30'}`,
          }}>{data.locked?'🔒 Locked':data.pass?'✓ Pass':'✗ Fail'}</span>
        </div>
        {!data.locked&&(open?<ChevronUp size={15} color={c}/>:<ChevronDown size={15} color={c}/>)}
      </button>
      {!data.locked&&data.message&&(
        <div style={{ padding:'7px 22px', fontSize:11,
          background:data.pass?'rgba(0,255,136,0.04)':'rgba(255,56,96,0.04)',
          color:data.pass?'var(--green)':'var(--red)',
          borderBottom:`1px solid ${c}15`, fontFamily:'var(--font-mono)' }}>
          {data.message}
        </div>
      )}
      {open&&!data.locked&&(
        <div style={{ padding:'20px 22px' }}>
          <StepContent stepKey={stepKey} data={data} meta={meta} />
        </div>
      )}
    </div>
  )
}

export default function ChaoticAnalyzer() {
  const [eq,       setEq]      = useState(RCE_EXPR)
  const [alpha,    setAlpha]   = useState(2.5)
  const [x0,       setX0]      = useState(0.151)
  const [x1,       setX1]      = useState(0.150)
  const [x2,       setX2]      = useState(0.1493214259)
  const [p1,       setP1]      = useState(0)
  const [p2,       setP2]      = useState(0)
  const [p3,       setP3]      = useState(0)
  const [p4,       setP4]      = useState(0)
  const [p5,       setP5]      = useState(0)
  const [presets,  setPresets] = useState([])
  const [loading,  setLoading] = useState(false)
  const [result,   setResult]  = useState(null)
  const [error,    setError]   = useState(null)
  const [copied,   setCopied]  = useState(false)
  const [imgFile,  setImgFile] = useState(null)
  const [imgPrev,  setImgPrev] = useState(null)
  const [encLoad,  setEncLoad] = useState(false)
  const [encRes,   setEncRes]  = useState(null)
  const [encErr,   setEncErr]  = useState(null)
  const [activeTab, setTab]    = useState('analyze') // 'analyze' | 'encrypt'

  useEffect(()=>{
    fetch(API_PRESETS).then(r=>r.json()).then(d=>setPresets(d.presets)).catch(()=>{})
  },[])

  const loadPreset = p => {
    setEq(p.equation); setAlpha(p.alpha)
    setX0(p.x0); setX1(p.x1); setX2(p.x2)
    setP1(p.p1||0); setP2(p.p2||0); setP3(p.p3||0); setP4(p.p4||0); setP5(p.p5||0)
    setResult(null); setError(null); setEncRes(null)
  }

  const handleImg = e => {
    const f = e.target.files[0]; if(!f) return
    setImgFile(f); setEncRes(null); setEncErr(null)
    const r = new FileReader(); r.onload = ev => setImgPrev(ev.target.result); r.readAsDataURL(f)
  }

  const runAnalysis = async () => {
    setLoading(true); setError(null); setResult(null)
    try {
      const res = await fetch(API_ANALYZE,{
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ equation:eq, alpha:+alpha,
          x0:+x0, x1:+x1, x2:+x2,
          p1:+p1, p2:+p2, p3:+p3, p4:+p4, p5:+p5,
          n_points:3000, transient:500 }),
      })
      if(!res.ok) throw new Error((await res.json()).detail||'Server error')
      setResult(await res.json())
    } catch(e){ setError(e.message) }
    setLoading(false)
  }

  const runEncrypt = async () => {
    if(!imgFile) return
    setEncLoad(true); setEncErr(null); setEncRes(null)
    try {
      const fd = new FormData()
      fd.append('file',imgFile); fd.append('equation',eq)
      fd.append('alpha',alpha); fd.append('x0',x0)
      fd.append('x1_seed',x1); fd.append('x2_seed',x2)
      fd.append('p1',p1); fd.append('p2',p2); fd.append('p3',p3)
      fd.append('p4',p4); fd.append('p5',p5)
      const res = await fetch(API_ENCRYPT,{method:'POST',body:fd})
      if(!res.ok) throw new Error((await res.json()).detail||'Encryption failed')
      setEncRes(await res.json())
    } catch(e){ setEncErr(e.message) }
    setEncLoad(false)
  }

  const copyEq = () => {
    navigator.clipboard.writeText(eq)
    setCopied(true); setTimeout(()=>setCopied(false),2000)
  }

  const showExtra = p1||p2||p3||p4||p5||
    ['p1','p2','p3','p4','p5'].some(v=>eq.includes(v))

  return (
    <div style={{ paddingTop:72, minHeight:'100vh' }}>
      <div style={{ maxWidth:1140, margin:'0 auto', padding:'40px 32px' }}>

        {/* ── PAGE HEADER ── */}
        <div style={{ marginBottom:32 }}>
          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
            <span className="tag">Chaotic Equation Analyzer</span>
            <span style={{ fontSize:11, color:'var(--text-dim)', fontFamily:'var(--font-mono)' }}>
              KFUEIT · Institute of Mathematics
            </span>
          </div>
          <h1 style={{ fontFamily:'var(--font-head)', fontSize:36, fontWeight:800,
            marginBottom:10, letterSpacing:-1 }}>
            Chaotic Equation{' '}
            <span style={{ background:'linear-gradient(90deg,var(--cyan),var(--green))',
              WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>Analyzer</span>
          </h1>
          <p style={{ color:'var(--text-mid)', fontSize:13, maxWidth:780, lineHeight:1.8,
            fontFamily:'var(--font-mono)' }}>
            Write or paste <strong style={{color:'var(--cyan)'}}>any equation</strong> — 1D, 2D, LCG, or custom.
            Upload image to encrypt with it. Full 9-step analysis with automatic lock/unlock.
          </p>
        </div>

        {/* ── PRESETS ── */}
        <div style={{ marginBottom:20 }}>
          <div style={{ fontSize:10, color:'var(--text-dim)', letterSpacing:2,
            textTransform:'uppercase', marginBottom:10, fontFamily:'var(--font-mono)' }}>
            Quick Presets
          </div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            {presets.map(p=>(
              <button key={p.id} onClick={()=>loadPreset(p)} title={p.hint||''} style={{
                padding:'7px 16px', borderRadius:8, fontSize:11, cursor:'pointer',
                border: eq===p.equation?'1px solid var(--cyan)':'1px solid var(--border2)',
                background: eq===p.equation?'var(--cyan-glow)':'var(--bg2)',
                color: eq===p.equation?'var(--cyan)':'var(--text-mid)',
                fontFamily:'var(--font-mono)', transition:'all 0.15s',
                fontWeight: eq===p.equation?700:400,
              }}>{p.name}</button>
            ))}
          </div>
        </div>

        {/* ── EQUATION INPUT ── */}
        <div className="panel" style={{ marginBottom:16 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
            <span style={{ fontFamily:'var(--font-head)', fontSize:13, fontWeight:700,
              letterSpacing:2, textTransform:'uppercase', color:'var(--cyan)' }}>
              Equation Expression
            </span>
            <button onClick={copyEq} style={{
              display:'flex', alignItems:'center', gap:6, fontSize:11,
              background:'transparent', border:'1px solid var(--border2)',
              borderRadius:6, padding:'5px 12px',
              color:copied?'var(--green)':'var(--text-dim)', cursor:'pointer',
              fontFamily:'var(--font-mono)',
            }}>
              {copied?<Check size={12}/>:<Copy size={12}/>}
              {copied?'Copied!':'Copy'}
            </button>
          </div>
          <textarea
            value={eq}
            onChange={e=>{setEq(e.target.value);setResult(null);setEncRes(null)}}
            rows={3}
            placeholder="Write or paste any equation here…  e.g.  alpha * x1 * (1 - x1)"
            style={{
              width:'100%', background:'var(--bg3)',
              border:'1px solid var(--border2)', borderRadius:10,
              padding:'14px 16px', color:'var(--cyan)',
              fontFamily:'var(--font-mono)', fontSize:14,
              resize:'vertical', outline:'none', lineHeight:1.7,
            }}
          />
          <div style={{ display:'flex', gap:16, marginTop:8, flexWrap:'wrap' }}>
            <span style={{ fontSize:10, color:'var(--text-dim)', fontFamily:'var(--font-mono)' }}>
              <strong style={{color:'var(--cyan)'}}>x1</strong>=x(n-1) &nbsp;
              <strong style={{color:'var(--cyan)'}}>x2</strong>=x(n-2) &nbsp;
              <strong style={{color:'var(--cyan)'}}>x3</strong>=x(n-3) &nbsp;
              <strong style={{color:'var(--gold)'}}>alpha</strong>=control &nbsp;
              <strong style={{color:'#ff88cc'}}>p1–p5</strong>=free params (LCG: a,c,m)
            </span>
            <span style={{ fontSize:10, color:'var(--text-dim)', fontFamily:'var(--font-mono)' }}>
              Auto-fix: x→x1 · r→alpha · ^→** · mod→% · a,c,m→p1,p2,p3
            </span>
          </div>
        </div>

        {/* ── PARAMETERS ── */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:12 }}>
          {[
            {label:'α — Control Parameter', val:alpha, set:setAlpha, color:'var(--gold)'},
            {label:'x₀ — Seed (most recent)', val:x0,  set:setX0,    color:'var(--text-mid)'},
            {label:'x₁ — Seed 2',             val:x1,  set:setX1,    color:'var(--text-mid)'},
            {label:'x₂ — Seed 3 (oldest)',    val:x2,  set:setX2,    color:'var(--text-mid)'},
          ].map(({label,val,set,color})=>(
            <div key={label}>
              <label style={{ fontSize:9, color, display:'block', marginBottom:5,
                letterSpacing:1, textTransform:'uppercase', fontFamily:'var(--font-mono)' }}>{label}</label>
              <input type="number" step="any" value={val}
                onChange={e=>{set(e.target.value);setResult(null)}}
                style={{ width:'100%', background:'var(--bg2)',
                  border:`1px solid ${color}40`, borderRadius:8,
                  padding:'9px 12px', color,
                  fontFamily:'var(--font-mono)', fontSize:12, outline:'none' }}
              />
            </div>
          ))}
        </div>

        {/* Extra params */}
        {showExtra&&(
          <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:10, marginBottom:16,
            padding:'14px 16px', background:'var(--bg3)', borderRadius:10, border:'1px solid #ff88cc25' }}>
            <div style={{ gridColumn:'1/-1', fontSize:9, color:'#ff88cc', marginBottom:6,
              letterSpacing:1.5, textTransform:'uppercase', fontFamily:'var(--font-mono)' }}>
              Free Parameters — use as p1, p2, p3, p4, p5 in equation &nbsp;|&nbsp; LCG: p1=a (multiplier), p2=c (increment), p3=m (modulus)
            </div>
            {[['p1',p1,setP1,'a / multiplier'],['p2',p2,setP2,'c / increment'],
              ['p3',p3,setP3,'m / modulus'],['p4',p4,setP4,'extra'],['p5',p5,setP5,'extra']].map(([k,v,s,hint])=>(
              <div key={k}>
                <label style={{ fontSize:9, color:'#ff88cc', display:'block', marginBottom:4,
                  fontFamily:'var(--font-mono)' }}>{k} <span style={{color:'var(--text-dim)',fontSize:8}}>({hint})</span></label>
                <input type="number" step="any" value={v}
                  onChange={e=>{s(e.target.value);setResult(null)}}
                  style={{ width:'100%', background:'var(--bg2)',
                    border:'1px solid #ff88cc30', borderRadius:6,
                    padding:'8px 10px', color:'#ff88cc',
                    fontFamily:'var(--font-mono)', fontSize:12, outline:'none' }}
                />
              </div>
            ))}
          </div>
        )}

        {/* ── TABS ── */}
        <div style={{ display:'flex', gap:0, marginBottom:24,
          border:'1px solid var(--border)', borderRadius:10, overflow:'hidden' }}>
          {[
            { key:'analyze', label:'Run 9-Step Analysis', icon:<FlaskConical size={15}/> },
            { key:'encrypt', label:'Encrypt Image with This Equation', icon:<ShieldCheck size={15}/> },
          ].map(tab=>(
            <button key={tab.key} onClick={()=>setTab(tab.key)} style={{
              flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:8,
              padding:'13px', border:'none',
              background: activeTab===tab.key?'var(--cyan-glow)':'var(--bg2)',
              color: activeTab===tab.key?'var(--cyan)':'var(--text-dim)',
              fontFamily:'var(--font-head)', fontWeight:700, fontSize:13,
              cursor:'pointer', borderRight: tab.key==='analyze'?'1px solid var(--border)':'none',
              transition:'all 0.2s',
            }}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* ── ANALYZE TAB ── */}
        {activeTab==='analyze'&&(
          <>
            <button onClick={runAnalysis} disabled={loading||!eq.trim()} style={{
              display:'flex', alignItems:'center', gap:10, marginBottom:28,
              background: loading||!eq.trim()?'var(--bg3)':'var(--cyan)',
              color: loading||!eq.trim()?'var(--text-dim)':'#040810',
              border:'none', borderRadius:12, padding:'14px 40px',
              fontFamily:'var(--font-head)', fontWeight:800, fontSize:15,
              cursor: loading||!eq.trim()?'not-allowed':'pointer', transition:'all 0.2s',
            }}>
              {loading
                ?<><Loader size={17} style={{animation:'spin 1s linear infinite'}}/>  Analysing — please wait (20–40s)…</>
                :<><FlaskConical size={17}/> Run Full 9-Step Analysis</>}
            </button>

            {error&&(
              <div style={{ background:'rgba(255,56,96,0.1)', border:'1px solid var(--red)',
                borderRadius:10, padding:'13px 18px', marginBottom:24,
                color:'var(--red)', fontSize:13, fontFamily:'var(--font-mono)' }}>
                ⚠ {error}
              </div>
            )}

            {result&&(
              <div style={{ animation:'fadeUp 0.4s ease' }}>
                {/* Overall */}
                <div style={{ marginBottom:22, padding:'14px 20px', borderRadius:12,
                  background: result.overall_pass?'rgba(0,255,136,0.06)':'rgba(255,56,96,0.06)',
                  border:`1px solid ${result.overall_pass?'var(--green)':'var(--red)'}40`,
                  display:'flex', alignItems:'center', gap:14 }}>
                  {result.overall_pass
                    ?<CheckCircle2 size={22} color="var(--green)"/>
                    :<XCircle size={22} color="var(--red)"/>}
                  <div>
                    <div style={{ fontFamily:'var(--font-head)', fontWeight:800, fontSize:16,
                      color: result.overall_pass?'var(--green)':'var(--red)' }}>
                      {result.overall_pass
                        ?'All steps passed — equation is cryptographically suitable.'
                        :'One or more steps failed — some steps were locked.'}
                    </div>
                    <div style={{ fontSize:11, color:'var(--text-dim)', marginTop:4, fontFamily:'var(--font-mono)' }}>
                      α = {result.params?.alpha}
                      {result.using_paper&&<span style={{color:'var(--gold)'}}> &nbsp;|&nbsp; ⭐ Paper 2D-RCE values — NIST from Table 4</span>}
                    </div>
                  </div>
                </div>
                {/* 9 steps */}
                {STEP_ORDER.map(key=>
                  result.steps[key]&&<ResultBox key={key} stepKey={key} data={result.steps[key]}/>
                )}
              </div>
            )}
          </>
        )}

        {/* ── ENCRYPT TAB ── */}
        {activeTab==='encrypt'&&(
          <div style={{ animation:'fadeUp 0.3s ease' }}>
            <p style={{ fontSize:13, color:'var(--text-mid)', marginBottom:20,
              fontFamily:'var(--font-mono)', lineHeight:1.8 }}>
              Upload any RGB image and encrypt it using the equation defined above.
              The same confusion–diffusion pipeline as the paper is applied per channel.
            </p>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:24 }}>
              {/* Upload */}
              <div>
                <div style={{ fontSize:10, color:'var(--text-dim)', letterSpacing:1.5,
                  textTransform:'uppercase', marginBottom:10, fontFamily:'var(--font-mono)' }}>
                  Upload Image
                </div>
                <label style={{
                  display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                  border:'2px dashed var(--border2)', borderRadius:12,
                  minHeight:200, cursor:'pointer', background:'var(--bg3)',
                  transition:'all 0.2s', overflow:'hidden', position:'relative',
                }}>
                  {imgPrev?(
                    <>
                      <img src={imgPrev} alt="preview"
                        style={{width:'100%',height:'100%',objectFit:'cover',position:'absolute',inset:0}}/>
                      <div style={{ position:'absolute',bottom:8,left:8,right:8,textAlign:'center',
                        background:'rgba(4,8,16,0.7)',borderRadius:6,padding:'4px',
                        fontSize:10,color:'var(--text-dim)',fontFamily:'var(--font-mono)' }}>
                        Click to change image
                      </div>
                    </>
                  ):(
                    <>
                      <Upload size={28} color="var(--text-dim)" style={{marginBottom:10}}/>
                      <span style={{fontSize:13,color:'var(--text-dim)',fontFamily:'var(--font-mono)'}}>
                        Click to upload image
                      </span>
                      <span style={{fontSize:10,color:'var(--text-dim)',marginTop:6,fontFamily:'var(--font-mono)'}}>
                        PNG · JPG · BMP · TIFF
                      </span>
                    </>
                  )}
                  <input type="file" accept="image/*" style={{display:'none'}} onChange={handleImg}/>
                </label>
              </div>
              {/* Result */}
              <div>
                <div style={{ fontSize:10, color:'var(--text-dim)', letterSpacing:1.5,
                  textTransform:'uppercase', marginBottom:10, fontFamily:'var(--font-mono)' }}>
                  Encrypted Result
                </div>
                <div style={{ border:'1px solid var(--border)', borderRadius:12,
                  minHeight:200, background:'var(--bg3)',
                  display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                  overflow:'hidden', position:'relative' }}>
                  {encRes?(
                    <>
                      <img src={b64ToDataUrl(encRes.cipher_image_b64)} alt="encrypted"
                        style={{width:'100%',height:'100%',objectFit:'cover',position:'absolute',inset:0}}/>
                      <button onClick={()=>downloadB64(encRes.cipher_image_b64,'encrypted.png')}
                        style={{ position:'absolute',bottom:10,right:10,zIndex:2,
                          display:'flex',alignItems:'center',gap:6,fontSize:11,
                          background:'var(--bg2)',border:'1px solid var(--border2)',
                          borderRadius:8,padding:'6px 12px',color:'var(--text-mid)',
                          cursor:'pointer',fontFamily:'var(--font-mono)' }}>
                        <Download size={13}/> Save PNG
                      </button>
                    </>
                  ):(
                    <span style={{fontSize:12,color:'var(--text-dim)',fontFamily:'var(--font-mono)'}}>
                      {encLoad?'Encrypting…':'Encrypted image will appear here'}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {encErr&&(
              <div style={{ marginTop:14,background:'rgba(255,56,96,0.1)',border:'1px solid var(--red)',
                borderRadius:8,padding:'11px 16px',color:'var(--red)',fontSize:12,fontFamily:'var(--font-mono)' }}>
                ⚠ {encErr}
              </div>
            )}
            {encRes&&(
              <div style={{ marginTop:14,background:'var(--green-dim)',border:'1px solid var(--green)',
                borderRadius:8,padding:'11px 16px',fontSize:11,color:'var(--green)',fontFamily:'var(--font-mono)' }}>
                ✓ {encRes.message} &nbsp;|&nbsp; Size: {encRes.image_size?.H}×{encRes.image_size?.W} px
              </div>
            )}
            <button onClick={runEncrypt} disabled={!imgFile||encLoad} style={{
              display:'flex',alignItems:'center',gap:10,marginTop:18,
              background:!imgFile||encLoad?'var(--bg3)':'var(--green)',
              color:!imgFile||encLoad?'var(--text-dim)':'#040810',
              border:'none',borderRadius:12,padding:'14px 36px',
              fontFamily:'var(--font-head)',fontWeight:800,fontSize:14,
              cursor:!imgFile||encLoad?'not-allowed':'pointer',transition:'all 0.2s',
            }}>
              {encLoad
                ?<><Loader size={16} style={{animation:'spin 1s linear infinite'}}/> Encrypting…</>
                :<><ShieldCheck size={16}/> Encrypt Image with This Equation</>}
            </button>
          </div>
        )}

      </div>
      <Footer/>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
