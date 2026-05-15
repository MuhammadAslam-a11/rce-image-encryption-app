export const fmtPct   = (v, d=4) => `${Number(v).toFixed(d)}%`
export const fmtFloat = (v, d=4) => Number(v).toFixed(d)
export const fmtMs    = ms => ms < 1000 ? `${ms}ms` : `${(ms/1000).toFixed(2)}s`

export const scoreColor = (val, ideal, tol = 0.05) => {
  const diff = Math.abs(val - ideal) / ideal
  if (diff < tol)      return 'var(--green)'
  if (diff < tol * 3)  return 'var(--gold)'
  return 'var(--red)'
}

export const b64ToDataUrl = (b64, mime='image/png') =>
  `data:${mime};base64,${b64}`

export const downloadB64 = (b64, filename='image.png') => {
  const a = document.createElement('a')
  a.href = b64ToDataUrl(b64)
  a.download = filename
  a.click()
}

export const downloadJson = (obj, filename='report.json') => {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}
