import { useState, useEffect } from 'react'
import { useApp } from '../contexts/AppContext'
import { Shield, Search, AlertTriangle, Users, TrendingUp, Activity, Loader2 } from 'lucide-react'
import { RISK_COLORS, RISK_LABELS, formatNumber } from '../types'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { getFlagAnalytics } from '../services/api'

function StatCard({ icon: Icon, label, value, subtext, color }: any) {
  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-dark-400 text-sm">{label}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
          {subtext && <p className="text-dark-400 text-xs mt-1">{subtext}</p>}
        </div>
        <div className={`p-3 rounded-lg bg-${color}-900/30`}>
          <Icon className={`w-6 h-6 text-${color}-400`} />
        </div>
      </div>
    </div>
  )
}

function RiskGauge({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 45
  const offset = circumference - (score / 100) * circumference
  const color = score < 30 ? RISK_COLORS.low : score < 60 ? RISK_COLORS.medium : score < 80 ? RISK_COLORS.high : RISK_COLORS.critical

  return (
    <div className="flex flex-col items-center">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="45" fill="none" stroke="#2a2b2e" strokeWidth="10" />
        <circle
          cx="60" cy="60" r="45" fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" transform="rotate(-90 60 60)"
          className="transition-all duration-1000"
        />
        <text x="60" y="55" textAnchor="middle" className="fill-dark-100 text-2xl font-bold">{score.toFixed(0)}</text>
        <text x="60" y="75" textAnchor="middle" className="fill-dark-400 text-xs">/ 100</text>
      </svg>
    </div>
  )
}

export default function Dashboard() {
  const { stats, profiles, loading } = useApp()
  const [searchInput, setSearchInput] = useState('')
  const [flagData, setFlagData] = useState<Array<{ name: string; count: number }>>([])
  const [flagsLoading, setFlagsLoading] = useState(false)
  const { analyzeProfile } = useApp()

  useEffect(() => {
    const fetchFlags = async () => {
      try {
        setFlagsLoading(true)
        const data = await getFlagAnalytics()
        setFlagData(data.flags || [])
      } catch {
        setFlagData([])
      } finally {
        setFlagsLoading(false)
      }
    }
    fetchFlags()
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchInput.trim()) {
      analyzeProfile(searchInput.trim())
    }
  }

  const riskData = stats?.risk_distribution
    ? Object.entries(stats.risk_distribution).map(([level, count]) => ({
        name: RISK_LABELS[level] || level,
        value: count,
        color: RISK_COLORS[level] || '#63656a',
      }))
    : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-100">Dashboard</h1>
          <p className="text-dark-400 mt-1">Real-time scam detection overview</p>
        </div>
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="@username"
              className="input-field pl-10 w-64"
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Analyze'}
          </button>
        </form>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-accent-400" />
          <span className="ml-3 text-dark-400">Loading dashboard...</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Shield}
              label="Total Profiles"
              value={stats?.total_profiles || 0}
              subtext="Analyzed to date"
              color="accent"
            />
            <StatCard
              icon={AlertTriangle}
              label="High Risk"
              value={stats?.risk_distribution?.high || 0}
              subtext={`${stats?.risk_distribution?.critical || 0} critical`}
              color="danger"
            />
            <StatCard
              icon={TrendingUp}
              label="Avg Risk Score"
              value={stats?.average_risk_score?.toFixed(1) || '0'}
              subtext="Out of 100"
              color="warning"
            />
            <StatCard
              icon={Users}
              label="Safe Profiles"
              value={stats?.risk_distribution?.low || 0}
              subtext="Low risk detected"
              color="success"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card lg:col-span-2">
              <h3 className="text-lg font-semibold mb-4">Risk Distribution</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={riskData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f4144" />
                  <XAxis dataKey="name" stroke="#7b7d82" fontSize={12} />
                  <YAxis stroke="#7b7d82" fontSize={12} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1a1b1e', border: '1px solid #3f4144', borderRadius: '8px' }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {riskData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Risk Breakdown</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={riskData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {riskData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1a1b1e', border: '1px solid #3f4144', borderRadius: '8px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-3 mt-2">
                {riskData.map((item, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs text-dark-400">{item.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Top Threat Flags</h3>
              {flagsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-accent-400" />
                </div>
              ) : flagData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={flagData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#3f4144" />
                    <XAxis type="number" stroke="#7b7d82" fontSize={12} />
                    <YAxis dataKey="name" type="category" stroke="#7b7d82" fontSize={11} width={120} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1a1b1e', border: '1px solid #3f4144', borderRadius: '8px' }}
                    />
                    <Bar dataKey="count" fill="#ef4444" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-dark-400 text-sm text-center py-8">No flags detected yet. Analyze profiles to see threat data.</p>
              )}
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Recent Profiles</h3>
              <div className="space-y-3 max-h-[250px] overflow-y-auto">
                {(stats?.recent_profiles || []).map((profile, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-dark-800 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: RISK_COLORS[profile.risk_level] }}
                      />
                      <div>
                        <p className="font-medium text-sm">@{profile.username}</p>
                        <p className="text-xs text-dark-400">{formatNumber(profile.followers)} followers</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`badge badge-${profile.risk_level}`}>
                        {profile.risk_score.toFixed(0)}
                      </span>
                    </div>
                  </div>
                ))}
                {(!stats?.recent_profiles || stats.recent_profiles.length === 0) && (
                  <p className="text-dark-400 text-sm text-center py-8">No profiles analyzed yet</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
