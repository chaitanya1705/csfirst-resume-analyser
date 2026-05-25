import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 120_000, // AI extraction can take up to ~60s
})

// Attach response error detail as a clean message
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err?.response?.data?.detail ||
      err?.message ||
      'An unexpected error occurred.'
    err.userMessage = message
    return Promise.reject(err)
  }
)

export const uploadResume = (file, onUploadProgress) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/upload-resume', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  })
}

export const listResumes = (params = {}) => api.get('/resumes', { params })

export const getResume = (id) => api.get(`/resumes/${id}`)

export const deleteResume = (id) => api.delete(`/resumes/${id}`)

export const getAnalytics = () => api.get('/analytics')
