import { useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { Search, AlertTriangle, Shield, ExternalLink, Users, Heart, Video, Flag } from 'lucide-react'
import { RISK_COLORS, RISK_LABELS, formatNumber } from '../types'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer } from 'recharts'

function ScoreBreakdown({ scores }: { scores: Record<string, number> }) {
  const data = Object.entries(scores).map(([key, value]) => ({
    metric: key.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
    value: Math.round(value),
  }))

  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data}>
        <PolarGrid stroke="#3f4144" />
        <PolarAngleAxis dataKey="metric" tick={{ fill: '#9fa1a5', fontSize: 10 }} />
        <Radar name="Risk" dataKey="value" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} />
      </RadarChart>
    </ResponsiveContainer>
  )
}

export default function Analyzer() {
  const { currentProfile, currentAnalysis, loading, error, analyzeProfile, batchAnalyze } = useApp()
  const [input, setInput] = useState('')
  const [batchInput, setBatchInput] = useState('')
  const [mode, setMode] = useState<'single' | 'batch'>('single')

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim()) {
      analyzeProfile(input.trim().replace('@', ''))
    }
  }

  const handleBatchAnalyze = (e: React.FormEvent) => {
    e.preventDefault()
    const usernames = batchInput
      .split(/[\n,]+/)
      .map((u) => u.trim().replace('@', ''))
      .filter(Boolean)
    if (usernames.length > 0) {
      batchAnalyze(usernames)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-dark-100">Profile Analyzer</h1>
        <p className="text-dark-400 mt-1">Analyze TikTok profiles for scam indicators</p>
      </div>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setMode('single')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            mode === 'single' ? 'bg-accent-600 text-white' : 'bg-dark-800 text-dark-300'
          }`}
        >
          Single Profile
        </button>
        <button
          onClick={() => setMode('batch')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            mode === 'batch' ? 'bg-accent-600 text-white' : 'bg-dark-800 text-dark-300'
          }`}
        >
          Batch Analysis
        </button>
      </div>

      {mode === 'single' ? (
        <form onSubmit={handleAnalyze} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter TikTok username (e.g., charlidamelio)"
              className="input-field pl-10 w-full"
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Analyzing...' : 'Analyze'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleBatchAnalyze} className="space-y-3">
          <textarea
            value={batchInput}
            onChange={(e) => setBatchInput(e.target.value)}
            placeholder="Enter usernames (one per line or comma-separated)"
            className="input-field w-full h-32 resize-none"
          />
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Analyzing...' : `Analyze ${batchInput.split(/[\n,]+/).filter(Boolean).length} profiles`}
          </button>
        </form>
      )}

      {error && (
        <div className="p-4 bg-danger-900/30 border border-danger-700 rounded-lg text-danger-300">
          {error}
        </div>
      )}

      {currentProfile && currentAnalysis && (
        <div className="space-y-6">
          <div className="card">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-dark-700 rounded-full flex items-center justify-center">
                  <span className="text-2xl font-bold text-dark-300">
                    {currentProfile.display_name?.[0] || currentProfile.tiktok_username[0]}
                  </span>
                </div>
                <div>
                  <h2 className="text-xl font-bold">@{currentProfile.tiktok_username}</h2>
                  {currentProfile.display_name && (
                    <p className="text-dark-400">{currentProfile.display_name}</p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`badge badge-${currentProfile.risk_level}`}>
                      {RISK_LABELS[currentProfile.risk_level]}
                    </span>
                    {currentProfile.is_verified && (
                      <span className="badge bg-accent-900/50 text-accent-400 border border-accent-700">
                        Verified
                      </span>
                    )}
                    {currentProfile.is_private && (
                      <span className="badge bg-dark-700 text-dark-300 border border-dark-600">
                        Private
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-4xl font-bold" style={{ color: RISK_COLORS[currentProfile.risk_level] }}>
                  {currentProfile.risk_score.toFixed(0)}
                </div>
                <p className="text-dark-400 text-sm">Risk Score</p>
              </div>
            </div>

            {currentProfile.bio && (
              <div className="mt-4 p-3 bg-dark-800 rounded-lg">
                <p className="text-sm text-dark-300">{currentProfile.bio}</p>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-dark-400" />
                <div>
                  <p className="text-lg font-semibold">{formatNumber(currentProfile.followers_count)}</p>
                  <p className="text-xs text-dark-400">Followers</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-dark-400" />
                <div>
                  <p className="text-lg font-semibold">{formatNumber(currentProfile.following_count)}</p>
                  <p className="text-xs text-dark-400">Following</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-dark-400" />
                <div>
                  <p className="text-lg font-semibold">{formatNumber(currentProfile.likes_count)}</p>
                  <p className="text-xs text-dark-400">Likes</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-dark-400" />
                <div>
                  <p className="text-lg font-semibold">{currentProfile.videos_count}</p>
                  <p className="text-xs text-dark-400">Videos</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Risk Breakdown</h3>
              <ScoreBreakdown scores={currentAnalysis.component_scores} />
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Flag className="w-5 h-5 text-danger-400" />
                Detected Flags ({currentAnalysis.flags.length})
              </h3>
              <div className="space-y-2 max-h-[280px] overflow-y-auto">
                {currentAnalysis.flags.map((flag, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 bg-dark-800 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-warning-400 flex-shrink-0" />
                    <span className="text-sm capitalize">{flag.replace(/_/g, ' ')}</span>
                  </div>
                ))}
                {currentAnalysis.flags.length === 0 && (
                  <p className="text-dark-400 text-sm text-center py-4">No flags detected</p>
                )}
              </div>
            </div>
          </div>

          {currentAnalysis.recommendations.length > 0 && (
            <div className="card border-l-4 border-l-accent-500">
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Shield className="w-5 h-5 text-accent-400" />
                Recommendations
              </h3>
              <ul className="space-y-2">
                {currentAnalysis.recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-dark-300">
                    <span className="w-1.5 h-1.5 bg-accent-400 rounded-full mt-1.5 flex-shrink-0" />
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
