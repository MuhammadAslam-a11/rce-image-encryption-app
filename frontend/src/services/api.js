import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export const encryptImage = (file, onProgress) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post('/encrypt', fd, {
    onUploadProgress: e => onProgress && onProgress(Math.round(e.loaded * 100 / e.total))
  })
}

export const decryptImage = (file, imageHash) => {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('image_hash', imageHash)
  return api.post('/decrypt', fd)
}

export const analyzeImage = (file) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post('/analyze', fd)
}

export const generateReport = (file) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post('/report', fd)
}

export const getLyapunov = (params = {}) =>
  api.get('/lyapunov', { params })

export const getCorrelationScatter = (file) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post('/correlation-scatter', fd)
}

export default api
