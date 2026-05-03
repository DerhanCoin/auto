import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from '../services/api'

interface ProfileData {
  id: number
  tiktok_username: string
  display_name?: string
  bio?: string
  followers_count: number
  following_count: number
  likes_count: number
  videos_count: number
  risk_score: number
  risk_level: string
  is_verified: boolean
  is_private: boolean
  last_updated_at?: string
}

interface AnalysisData {
  overall_score: number
  risk_level: string
  flags: string[]
  recommendations: string[]
  component_scores: Record<string, number>
  details: Record<string, any>
}

interface DashboardStats {
  total_profiles: number
  risk_distribution: Record<string, number>
  average_risk_score: number
  recent_profiles: Array<{
    username: string
    risk_score: number
    risk_level: string
    followers: number
  }>
}

interface AppContextType {
  profiles: ProfileData[]
  currentProfile: ProfileData | null
  currentAnalysis: AnalysisData | null
  stats: DashboardStats | null
  loading: boolean
  error: string | null
  fetchProfiles: () => Promise<void>
  analyzeProfile: (username: string) => Promise<void>
  batchAnalyze: (usernames: string[]) => Promise<void>
  fetchStats: () => Promise<void>
  selectProfile: (profile: ProfileData, analysis?: AnalysisData) => void
  clearSelection: () => void
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState<ProfileData[]>([])
  const [currentProfile, setCurrentProfile] = useState<ProfileData | null>(null)
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisData | null>(null)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchProfiles = async () => {
    try {
      setLoading(true)
      const response = await api.get('/api/v1/profiles?limit=100')
      setProfiles(response.data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const analyzeProfile = async (username: string) => {
    try {
      setLoading(true)
      setError(null)
      const response = await api.post(`/api/v1/profiles/analyze/${username}`)
      const { profile, analysis } = response.data
      setCurrentProfile(profile)
      setCurrentAnalysis(analysis)
      await fetchProfiles()
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message)
    } finally {
      setLoading(false)
    }
  }

  const batchAnalyze = async (usernames: string[]) => {
    try {
      setLoading(true)
      setError(null)
      await api.post('/api/v1/profiles/batch/analyze', { usernames })
      await fetchProfiles()
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await api.get('/api/v1/dashboard/overview')
      setStats(response.data)
    } catch (err: any) {
      setError(err.message)
    }
  }

  const selectProfile = (profile: ProfileData, analysis?: AnalysisData) => {
    setCurrentProfile(profile)
    if (analysis) setCurrentAnalysis(analysis)
  }

  const clearSelection = () => {
    setCurrentProfile(null)
    setCurrentAnalysis(null)
  }

  useEffect(() => {
    fetchProfiles()
    fetchStats()
  }, [])

  return (
    <AppContext.Provider
      value={{
        profiles,
        currentProfile,
        currentAnalysis,
        stats,
        loading,
        error,
        fetchProfiles,
        analyzeProfile,
        batchAnalyze,
        fetchStats,
        selectProfile,
        clearSelection,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
