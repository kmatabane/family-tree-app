import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const membersApi = {
  list: () => api.get('/members').then((r) => r.data),
  get: (id) => api.get(`/members/${id}`).then((r) => r.data),
  create: (data) => api.post('/members', data).then((r) => r.data),
  update: (id, data) => api.put(`/members/${id}`, data).then((r) => r.data),
  delete: (id) => api.delete(`/members/${id}`),
}

export const relationshipsApi = {
  list: () => api.get('/relationships').then((r) => r.data),
  create: (data) => api.post('/relationships', data).then((r) => r.data),
  delete: (id) => api.delete(`/relationships/${id}`),
}

export const photosApi = {
  presign: (filename, contentType, memberId) =>
    api.post('/photos/presign', { filename, contentType, memberId }).then((r) => r.data),
}

export default api
