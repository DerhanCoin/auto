import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      try {
        const refreshToken = localStorage.getItem('refresh_token')
        if (refreshToken) {
          const response = await axios.post(`${api.defaults.baseURL}/api/v1/auth/refresh`, {
            refresh_token: refreshToken,
          })
          const { access_token, refresh_token } = response.data
          localStorage.setItem('access_token', access_token)
          localStorage.setItem('refresh_token', refresh_token)
          originalRequest.headers.Authorization = `Bearer ${access_token}`
          return api(originalRequest)
        }
      } catch {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

export const login = async (username: string, password: string) => {
  const response = await api.post('/api/v1/auth/login', { username, password })
  return response.data
}

export const register = async (username: string, email: string, password: string) => {
  const response = await api.post('/api/v1/auth/register', { username, email, password })
  return response.data
}

export const getMe = async () => {
  const response = await api.get('/api/v1/auth/me')
  return response.data
}

export const updateMe = async (data: { email?: string; password?: string }) => {
  const response = await api.put('/api/v1/auth/me', data)
  return response.data
}

export const analyzeProfile = async (username: string) => {
  const response = await api.post(`/api/v1/profiles/analyze/${username}`)
  return response.data
}

export const batchAnalyze = async (usernames: string[]) => {
  const response = await api.post('/api/v1/profiles/batch/analyze', { usernames })
  return response.data
}

export const getProfiles = async (skip = 0, limit = 50) => {
  const response = await api.get(`/api/v1/profiles?skip=${skip}&limit=${limit}`)
  return response.data
}

export const getProfile = async (username: string) => {
  const response = await api.get(`/api/v1/profiles/${username}`)
  return response.data
}

export const getStats = async () => {
  const response = await api.get('/api/v1/profiles/stats/summary')
  return response.data
}

export const blockUser = async (username: string) => {
  const response = await api.post('/api/v1/blocker/block', { username })
  return response.data
}

export const blockUsersBatch = async (usernames: string[]) => {
  const response = await api.post('/api/v1/blocker/block/batch', { usernames })
  return response.data
}

export const reportLiveStream = async (username: string, reason = 'misinformation') => {
  const response = await api.post('/api/v1/blocker/report-live', { username, reason })
  return response.data
}

export const massReportLiveStreams = async (usernames: string[], reason = 'misinformation') => {
  const response = await api.post('/api/v1/blocker/report-live/batch', { usernames, reason })
  return response.data
}

export const loginTikTok = async (session_id: string) => {
  const response = await api.post('/api/v1/blocker/login', { session_id })
  return response.data
}

export const checkTikTokStatus = async () => {
  const response = await api.get('/api/v1/blocker/status')
  return response.data
}

export const getDashboardOverview = async () => {
  const response = await api.get('/api/v1/dashboard/overview')
  return response.data
}

export const getRiskBreakdown = async () => {
  const response = await api.get('/api/v1/dashboard/risk-breakdown')
  return response.data
}

export const getTopThreats = async () => {
  const response = await api.get('/api/v1/dashboard/top-threats')
  return response.data
}

export const getFlagAnalytics = async () => {
  const response = await api.get('/api/v1/dashboard/flag-analytics')
  return response.data
}

export const generateReport = async (data: { title: string; report_type?: string; profile_ids?: number[] }) => {
  const response = await api.post('/api/v1/reports/generate', data)
  return response.data
}

export const getReports = async () => {
  const response = await api.get('/api/v1/reports')
  return response.data
}

export const exportReport = async (reportId: number, format: string) => {
  const response = await api.get(`/api/v1/reports/${reportId}/export`, {
    params: { format },
    responseType: format === 'pdf' ? 'blob' : 'json',
  })
  return response.data
}

export const getAnalyses = async (skip = 0, limit = 50) => {
  const response = await api.get(`/api/v1/analysis?skip=${skip}&limit=${limit}`)
  return response.data
}

export const getAnalysis = async (analysisId: number) => {
  const response = await api.get(`/api/v1/analysis/${analysisId}`)
  return response.data
}

export const getNotifications = async (skip = 0, limit = 20, is_read?: boolean) => {
  const params = new URLSearchParams({ skip: String(skip), limit: String(limit) })
  if (is_read !== undefined) params.set('is_read', String(is_read))
  const response = await api.get(`/api/v1/notifications?${params}`)
  return response.data
}

export const markNotificationRead = async (id: number) => {
  const response = await api.put(`/api/v1/notifications/${id}/read`)
  return response.data
}

export const markAllNotificationsRead = async () => {
  const response = await api.put('/api/v1/notifications/read-all')
  return response.data
}

export const getUnreadNotificationCount = async () => {
  const response = await api.get('/api/v1/notifications/unread-count')
  return response.data
}

export const deleteNotification = async (id: number) => {
  const response = await api.delete(`/api/v1/notifications/${id}`)
  return response.data
}

export const getAuditLogs = async (skip = 0, limit = 20, filters?: { start_date?: string; end_date?: string; action?: string; user?: string }) => {
  const params = new URLSearchParams({ skip: String(skip), limit: String(limit) })
  if (filters?.start_date) params.set('start_date', filters.start_date)
  if (filters?.end_date) params.set('end_date', filters.end_date)
  if (filters?.action) params.set('action', filters.action)
  if (filters?.user) params.set('user', filters.user)
  const response = await api.get(`/api/v1/audit-logs?${params}`)
  return response.data
}

export const getAuditStats = async () => {
  const response = await api.get('/api/v1/audit-logs/stats')
  return response.data
}

export default api
