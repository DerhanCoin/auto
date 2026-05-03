import { useState, useEffect } from 'react'
import { useApp } from '../contexts/AppContext'
import { Shield, AlertTriangle, Users, Video, Flag, Trash2, Key, CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { blockUser, blockUsersBatch, reportLiveStream, massReportLiveStreams, loginTikTok, checkTikTokStatus } from '../services/api'

export default function Blocker() {
  const { currentProfile, analyzeProfile } = useApp()
  const [username, setUsername] = useState('')
  const [blockedUsers, setBlockedUsers] = useState<string[]>([])
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [reason, setReason] = useState('misinformation')
  const [batchUsernames, setBatchUsernames] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [showLogin, setShowLogin] = useState(false)

  useEffect(() => {
    checkStatus()
  }, [])

  const checkStatus = async () => {
    try {
      const status = await checkTikTokStatus()
      setIsLoggedIn(status.logged_in)
    } catch {
      setIsLoggedIn(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sessionId.trim()) return
    
    setLoading(true)
    try {
      const result = await loginTikTok(sessionId.trim())
      if (result.success) {
        setIsLoggedIn(true)
        setShowLogin(false)
        setSessionId('')
      }
    } catch (error) {
      console.error('Login error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleBlock = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim()) return
    
    setLoading(true)
    try {
      const result = await blockUser(username.trim().replace('@', ''))
      setResults([result, ...results])
      if (result.success) {
        setBlockedUsers([...blockedUsers, username])
      }
      setUsername('')
    } catch (error) {
      console.error('Block error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleReportLive = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim()) return
    
    setLoading(true)
    try {
      const result = await reportLiveStream(username.trim().replace('@', ''), reason)
      setResults([result, ...results])
      setUsername('')
    } catch (error) {
      console.error('Report error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleBatchBlock = async (e: React.FormEvent) => {
    e.preventDefault()
    const usernames = batchUsernames
      .split(/[\n,]+/)
      .map((u) => u.trim().replace('@', ''))
      .filter(Boolean)
    
    if (usernames.length === 0) return
    
    setLoading(true)
    try {
      const response = await blockUsersBatch(usernames)
      setResults([...response.results, ...results])
      setBatchUsernames('')
    } catch (error) {
      console.error('Batch block error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleMassReport = async (e: React.FormEvent) => {
    e.preventDefault()
    const usernames = batchUsernames
      .split(/[\n,]+/)
      .map((u) => u.trim().replace('@', ''))
      .filter(Boolean)
    
    if (usernames.length === 0) return
    
    setLoading(true)
    try {
      const response = await massReportLiveStreams(usernames, reason)
      setResults([...response.results, ...results])
      setBatchUsernames('')
    } catch (error) {
      console.error('Mass report error:', error)
    } finally {
      setLoading(false)
    }
  }

  const removeUser = (username: string) => {
    setBlockedUsers(blockedUsers.filter(u => u !== username))
  }

  if (!isLoggedIn && !showLogin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-dark-100">User Blocker</h1>
          <p className="text-dark-400 mt-1">Block users and report live streams on TikTok</p>
        </div>

        <div className="card text-center py-12">
          <Key className="w-16 h-16 text-accent-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-dark-100 mb-2">TikTok Login Required</h2>
          <p className="text-dark-400 mb-6 max-w-md mx-auto">
            To block users and report live streams, you need to authenticate with your TikTok account.
            Enter your session ID to get started.
          </p>
          <button
            onClick={() => setShowLogin(true)}
            className="btn-primary px-8"
          >
            Connect TikTok Account
          </button>

          <div className="mt-8 p-4 bg-dark-800 rounded-lg text-left max-w-md mx-auto">
            <h4 className="font-semibold text-dark-200 mb-2">How to get your Session ID:</h4>
            <ol className="text-sm text-dark-400 space-y-1 list-decimal list-inside">
              <li>Open TikTok in your browser and log in</li>
              <li>Open Developer Tools (F12)</li>
              <li>Go to Application → Cookies → tiktok.com</li>
              <li>Copy the value of <code className="text-accent-400">sessionid</code></li>
            </ol>
          </div>
        </div>
      </div>
    )
  }

  if (showLogin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-dark-100">User Blocker</h1>
          <p className="text-dark-400 mt-1">Connect your TikTok account</p>
        </div>

        <div className="card max-w-lg">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">
                TikTok Session ID
              </label>
              <input
                type="text"
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                placeholder="Enter your sessionid cookie value"
                className="input-field"
              />
            </div>
            <div className="flex gap-3">
              <button type="submit" className="btn-primary flex-1" disabled={loading}>
                {loading ? <span className="flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Connecting...</span> : 'Connect'}
              </button>
              <button
                type="button"
                onClick={() => setShowLogin(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-100">User Blocker</h1>
          <p className="text-dark-400 mt-1">Block users and report live streams</p>
        </div>
        <div className="flex items-center gap-2">
          {isLoggedIn ? (
            <span className="badge bg-success-900/50 text-success-400 border border-success-700">
              <CheckCircle className="w-3 h-3 mr-1" />
              Connected
            </span>
          ) : (
            <span className="badge bg-danger-900/50 text-danger-400 border border-danger-700">
              <XCircle className="w-3 h-3 mr-1" />
              Not Connected
            </span>
          )}
          <button
            onClick={() => setShowLogin(true)}
            className="p-2 hover:bg-dark-700 rounded-lg transition-colors"
          >
            <Key className="w-4 h-4 text-dark-400" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-accent-400" />
            Block Single User
          </h3>
          <form onSubmit={handleBlock} className="space-y-3">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="@username"
              className="input-field"
            />
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Blocking...' : 'Block User'}
            </button>
          </form>

          <form onSubmit={handleReportLive} className="space-y-3 mt-4 pt-4 border-t border-dark-700">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Video className="w-5 h-5 text-danger-400" />
              Report Live Stream
            </h3>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input-field"
            >
              <option value="misinformation">Misinformation</option>
              <option value="harassment">Harassment</option>
              <option value="spam">Spam</option>
              <option value="dangerous">Dangerous Acts</option>
            </select>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Reporting...' : 'Report Live Stream'}
            </button>
          </form>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-accent-400" />
            Batch Operations
          </h3>
          <textarea
            value={batchUsernames}
            onChange={(e) => setBatchUsernames(e.target.value)}
            placeholder="Enter usernames (one per line or comma-separated)"
            className="input-field w-full h-24 resize-none mb-3"
          />
          <div className="grid grid-cols-2 gap-2">
            <button onClick={handleBatchBlock} className="btn-primary" disabled={loading}>
              <Shield className="w-4 h-4 inline mr-2" />
              Block All
            </button>
            <button onClick={handleMassReport} className="btn-danger" disabled={loading}>
              <Flag className="w-4 h-4 inline mr-2" />
              Report All
            </button>
          </div>
        </div>
      </div>

      {blockedUsers.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-success-400" />
            Blocked Users ({blockedUsers.length})
          </h3>
          <div className="space-y-2">
            {blockedUsers.map((user) => (
              <div key={user} className="flex items-center justify-between p-3 bg-dark-800 rounded-lg">
                <span className="text-dark-200">@{user}</span>
                <button
                  onClick={() => removeUser(user)}
                  className="p-2 hover:bg-dark-700 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-danger-400" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {results.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Recent Actions</h3>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {results.map((result, i) => (
              <div
                key={i}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  result.success ? 'bg-success-900/30 border border-success-700' : 'bg-danger-900/30 border border-danger-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  {result.success ? (
                    <Shield className="w-4 h-4 text-success-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-danger-400" />
                  )}
                  <span className="text-sm">@{result.username}</span>
                </div>
                <span className={`text-sm ${result.success ? 'text-success-300' : 'text-danger-300'}`}>
                  {result.message}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
