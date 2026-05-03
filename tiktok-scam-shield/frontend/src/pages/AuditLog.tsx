import { useState, useEffect } from 'react'
import { Shield, Filter, Calendar, User, ListFilter, ChevronLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { getAuditLogs, getAuditStats } from '../services/api'
import { usePagination } from '../hooks/usePagination'

interface AuditLog {
  id: number
  timestamp: string
  user: string
  action: string
  resource: string
  ip_address: string
  details?: string
}

const actionColors: Record<string, string> = {
  CREATE: 'badge-low',
  UPDATE: 'badge-medium',
  DELETE: 'badge-critical',
  LOGIN: 'badge-low',
  BLOCK: 'badge-critical',
  ANALYZE: 'badge-medium',
  EXPORT: 'badge-low',
}

export default function AuditLog() {
  const { user } = useAuth()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState<Record<string, number>>({})
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [userFilter, setUserFilter] = useState('')

  const isAdmin = user?.role === 'admin'

  const {
    items: paginatedLogs,
    currentPage,
    totalPages,
    hasNext,
    hasPrev,
    nextPage,
    prevPage,
    goToPage,
    reset: resetPagination,
  } = usePagination(logs, 15)

  const fetchLogs = async () => {
    try {
      setLoading(true)
      const filters: Record<string, string> = {}
      if (startDate) filters.start_date = startDate
      if (endDate) filters.end_date = endDate
      if (actionFilter) filters.action = actionFilter
      if (userFilter) filters.user = userFilter
      const data = await getAuditLogs(0, 200, filters)
      setLogs(data)
    } catch {
      setLogs([])
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const data = await getAuditStats()
      setStats(data.actions || {})
    } catch {}
  }

  useEffect(() => {
    if (isAdmin) {
      fetchLogs()
      fetchStats()
    }
  }, [isAdmin])

  const handleApplyFilters = () => {
    resetPagination()
    fetchLogs()
  }

  const handleClearFilters = () => {
    setStartDate('')
    setEndDate('')
    setActionFilter('')
    setUserFilter('')
    resetPagination()
    fetchLogs()
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Shield className="w-16 h-16 text-danger-500 mb-4" />
        <h2 className="text-2xl font-bold text-dark-100">Access Denied</h2>
        <p className="text-dark-400 mt-2">You do not have permission to view the audit log.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-dark-100">Audit Log</h1>
        <p className="text-dark-400 mt-1">Track all system actions and user activity</p>
      </div>

      {Object.keys(stats).length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {Object.entries(stats).map(([action, count]) => (
            <div key={action} className="card p-4 text-center">
              <p className="text-2xl font-bold text-dark-100">{count}</p>
              <p className="text-xs text-dark-400 mt-1">{action}</p>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-dark-400" />
          <h3 className="font-semibold text-dark-100">Filters</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-xs text-dark-400 mb-1 block">Start Date</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-field pl-10 w-full"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-dark-400 mb-1 block">End Date</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input-field pl-10 w-full"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-dark-400 mb-1 block">Action Type</label>
            <div className="relative">
              <ListFilter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="input-field pl-10 w-full appearance-none"
              >
                <option value="">All Actions</option>
                {Object.keys(stats).map((action) => (
                  <option key={action} value={action}>
                    {action}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-dark-400 mb-1 block">User</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
              <input
                type="text"
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                placeholder="Username"
                className="input-field pl-10 w-full"
              />
            </div>
          </div>
        </div>
        <div className="flex gap-3 mt-4">
          <button onClick={handleApplyFilters} className="btn-primary">
            Apply Filters
          </button>
          <button onClick={handleClearFilters} className="btn-secondary">
            Clear
          </button>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-700 bg-dark-800/50">
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-6 py-3">
                  Timestamp
                </th>
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-6 py-3">
                  User
                </th>
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-6 py-3">
                  Action
                </th>
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-6 py-3">
                  Resource
                </th>
                <th className="text-left text-xs font-medium text-dark-400 uppercase tracking-wider px-6 py-3">
                  IP Address
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-dark-400">
                    Loading audit logs...
                  </td>
                </tr>
              ) : paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-dark-400">
                    No audit logs found
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-dark-800/30 transition-colors">
                    <td className="px-6 py-4 text-sm text-dark-300 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-dark-100 font-medium">
                      {log.user}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`badge ${actionColors[log.action] || 'badge-medium'}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-dark-300 max-w-xs truncate">
                      {log.resource}
                    </td>
                    <td className="px-6 py-4 text-sm text-dark-400 font-mono">
                      {log.ip_address}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-dark-700">
            <p className="text-sm text-dark-400">
              Page {currentPage} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={prevPage}
                disabled={!hasPrev}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed p-2"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let page: number
                if (totalPages <= 5) {
                  page = i + 1
                } else if (currentPage <= 3) {
                  page = i + 1
                } else if (currentPage >= totalPages - 2) {
                  page = totalPages - 4 + i
                } else {
                  page = currentPage - 2 + i
                }
                return (
                  <button
                    key={page}
                    onClick={() => goToPage(page)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                      currentPage === page
                        ? 'bg-accent-600 text-white'
                        : 'text-dark-400 hover:bg-dark-700 hover:text-dark-100'
                    }`}
                  >
                    {page}
                  </button>
                )
              })}
              <button
                onClick={nextPage}
                disabled={!hasNext}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed p-2"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
