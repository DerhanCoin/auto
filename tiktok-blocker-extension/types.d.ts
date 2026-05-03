/// <reference types="chrome" />

interface BackendConfig {
  backendUrl: string
  jwtToken: string | null
}

interface RiskData {
  risk_score?: number
  riskScore?: number
  risk_level?: string
  riskLevel?: string
  is_blocked?: boolean
  isBlocked?: boolean
  flags?: string[]
  details?: Record<string, unknown>
}

interface AnalysisResult {
  username: string
  risk_score: number
  risk_level: string
  flags: string[]
  details: Record<string, unknown>
  recommendations: string[]
}

interface BlockedUserSync {
  blocked_users: string[]
}

interface CheckResponse {
  username: string
  is_blocked: boolean
  risk_score: number
  risk_level: string
}

interface SyncResponse {
  success: boolean
  synced_count: number
}

interface StorageData {
  isBlocked: boolean
  blockedUrls: string[]
  blockedUsers: string[]
  blockEnabled: boolean
  autoBlockEnabled: boolean
  autoReportEnabled: boolean
  reportReason: string
  backendUrl: string
  jwtToken: string
}

type MessageAction =
  | 'toggleBlock'
  | 'addBlockedUser'
  | 'removeBlockedUser'
  | 'getBlockedUsers'
  | 'toggleUserBlock'
  | 'analyzeUser'
  | 'checkUserBlocked'
  | 'setBackendUrl'
  | 'setJwtToken'
  | 'getBackendConfig'
  | 'blockUserNow'
  | 'blockAllUsers'
  | 'reportUserNow'

interface ExtensionMessage {
  action: MessageAction
  blocked?: boolean
  username?: string
  enabled?: boolean
  url?: string
  token?: string
  reason?: string
}

interface MessageResponse {
  success?: boolean
  status?: string
  users?: string[]
  data?: unknown
  error?: string
  config?: BackendConfig
  results?: Record<string, boolean>
}
