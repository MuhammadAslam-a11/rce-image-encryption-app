import { useState, useCallback } from 'react'

export function useImageUpload() {
  const [file, setFile]         = useState(null)
  const [preview, setPreview]   = useState(null)
  const [dragging, setDragging] = useState(false)

  const handleFile = useCallback((f) => {
    if (!f) return
    setFile(f)
    const reader = new FileReader()
    reader.onload = e => setPreview(e.target.result)
    reader.readAsDataURL(f)
  }, [])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f && f.type.startsWith('image/')) handleFile(f)
  }, [handleFile])

  const onDragOver  = useCallback(e => { e.preventDefault(); setDragging(true)  }, [])
  const onDragLeave = useCallback(()  => setDragging(false), [])
  const onChange    = useCallback(e   => handleFile(e.target.files[0]), [handleFile])

  const reset = useCallback(() => {
    setFile(null)
    setPreview(null)
  }, [])

  return { file, preview, dragging, handleFile, onDrop, onDragOver, onDragLeave, onChange, reset }
}
