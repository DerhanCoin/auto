export interface Profile {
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

export interface Analysis {
  overall_score: number
  risk_level: string
  flags: string[]
  recommendations: string[]
  component_scores: Record<string, number>
  details: Record<string, any>
}

export interface DashboardStats {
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

export const RISK_COLORS: Record<string, string> = {
  low: '#22c55e',
  medium: '#f59e0b',
  high: '#ef4444',
  critical: '#dc2626',
}

export const RISK_LABELS: Record<string, string> = {
  low: 'Low Risk',
  medium: 'Medium Risk',
  high: 'High Risk',
  critical: 'Critical',
}

export const formatNumber = (num: number): string => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}
