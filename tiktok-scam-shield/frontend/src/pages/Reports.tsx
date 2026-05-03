import { useState, useEffect } from 'react'
import { useApp } from '../contexts/AppContext'
import { FileText, Download, Plus, Trash2, AlertTriangle, Loader2 } from 'lucide-react'
import { RISK_COLORS, RISK_LABELS } from '../types'
import { generateReport, getReports, exportReport } from '../services/api'

export default function Reports() {
  const { profiles, loading } = useApp()
  const [selectedProfiles, setSelectedProfiles] = useState<number[]>([])
  const [reportTitle, setReportTitle] = useState('')
  const [generatedReports, setGeneratedReports] = useState<any[]>([])
  const [generating, setGenerating] = useState(false)
  const [exportingId, setExportingId] = useState<number | null>(null)

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const data = await getReports()
        setGeneratedReports(data)
      } catch {
        setGeneratedReports([])
      }
    }
    fetchReports()
  }, [])

  const toggleProfile = (id: number) => {
    setSelectedProfiles((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    )
  }

  const selectAll = () => {
    if (selectedProfiles.length === profiles.length) {
      setSelectedProfiles([])
    } else {
      setSelectedProfiles(profiles.map((p) => p.id))
    }
  }

  const handleGenerateReport = async () => {
    if (selectedProfiles.length === 0 || !reportTitle.trim()) return

    try {
      setGenerating(true)
      const report = await generateReport({
        title: reportTitle,
        report_type: 'summary',
        profile_ids: selectedProfiles,
      })
      setGeneratedReports((prev) => [report, ...prev])
      setReportTitle('')
      setSelectedProfiles([])
    } catch (err: any) {
      console.error('Failed to generate report:', err)
    } finally {
      setGenerating(false)
    }
  }

  const handleExport = async (report: any, format: string) => {
    try {
      setExportingId(report.id)
      const data = await exportReport(report.id, format)

      if (format === 'pdf') {
        const blob = new Blob([data], { type: 'application/pdf' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${report.title.replace(/\s+/g, '_')}.pdf`
        a.click()
        URL.revokeObjectURL(url)
      } else if (format === 'json') {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${report.title.replace(/\s+/g, '_')}.json`
        a.click()
        URL.revokeObjectURL(url)
      } else if (format === 'csv') {
        const csvContent = data.content || ''
        const blob = new Blob([csvContent], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${report.title.replace(/\s+/g, '_')}.csv`
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch (err: any) {
      console.error('Failed to export report:', err)
    } finally {
      setExportingId(null)
    }
  }

  const handleDeleteReport = async (reportId: number) => {
    setGeneratedReports((prev) => prev.filter((r) => r.id !== reportId))
  }

  const highRiskProfiles = profiles.filter((p) => ['high', 'critical'].includes(p.risk_level))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-dark-100">Reports</h1>
        <p className="text-dark-400 mt-1">Generate and export analysis reports</p>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-accent-400" />
          Generate New Report
        </h3>

        <div className="space-y-4">
          <input
            type="text"
            value={reportTitle}
            onChange={(e) => setReportTitle(e.target.value)}
            placeholder="Report title"
            className="input-field w-full"
          />

          <div className="flex items-center justify-between">
            <span className="text-sm text-dark-400">
              {selectedProfiles.length} profiles selected
            </span>
            <button onClick={selectAll} className="text-sm text-accent-400 hover:text-accent-300">
              Select All
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto space-y-2">
            {profiles.map((profile) => (
              <label
                key={profile.id}
                className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                  selectedProfiles.includes(profile.id)
                    ? 'bg-accent-900/30 border border-accent-700'
                    : 'bg-dark-800 hover:bg-dark-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedProfiles.includes(profile.id)}
                    onChange={() => toggleProfile(profile.id)}
                    className="w-4 h-4 rounded border-dark-600 bg-dark-700 text-accent-500 focus:ring-accent-500"
                  />
                  <span className="font-medium">@{profile.tiktok_username}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`badge badge-${profile.risk_level}`}
                  >
                    {profile.risk_score.toFixed(0)}
                  </span>
                </div>
              </label>
            ))}
            {profiles.length === 0 && (
              <p className="text-dark-400 text-sm text-center py-4">No profiles available</p>
            )}
          </div>

          <button
            onClick={handleGenerateReport}
            className="btn-primary w-full"
            disabled={generating || selectedProfiles.length === 0 || !reportTitle.trim()}
          >
            {generating ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </span>
            ) : (
              'Generate Report'
            )}
          </button>
        </div>
      </div>

      {highRiskProfiles.length > 0 && (
        <div className="card border-l-4 border-l-danger-500">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-danger-400" />
            Quick Export: High Risk Profiles
          </h3>
          <p className="text-dark-400 text-sm mb-4">
            {highRiskProfiles.length} profiles flagged as high or critical risk
          </p>
          <div className="flex gap-2">
            <button
              onClick={async () => {
                try {
                  const report = await generateReport({
                    title: 'High Risk Profiles Report',
                    report_type: 'high_risk',
                    profile_ids: highRiskProfiles.map((p) => p.id),
                  })
                  await handleExport(report, 'csv')
                } catch (err) {
                  console.error('Failed to export high risk profiles:', err)
                }
              }}
              className="btn-secondary flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              onClick={async () => {
                try {
                  const report = await generateReport({
                    title: 'High Risk Profiles Report',
                    report_type: 'high_risk',
                    profile_ids: highRiskProfiles.map((p) => p.id),
                  })
                  await handleExport(report, 'json')
                } catch (err) {
                  console.error('Failed to export high risk profiles:', err)
                }
              }}
              className="btn-secondary flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export JSON
            </button>
          </div>
        </div>
      )}

      {generatedReports.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Generated Reports</h3>
          {generatedReports.map((report) => (
            <div key={report.id} className="card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-accent-400" />
                  <div>
                    <p className="font-medium">{report.title}</p>
                    <p className="text-xs text-dark-400">
                      {report.report_type} | {new Date(report.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleExport(report, 'csv')}
                    className="btn-secondary text-sm px-3 py-1.5"
                    disabled={exportingId === report.id}
                  >
                    {exportingId === report.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'CSV'}
                  </button>
                  <button
                    onClick={() => handleExport(report, 'json')}
                    className="btn-secondary text-sm px-3 py-1.5"
                    disabled={exportingId === report.id}
                  >
                    {exportingId === report.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'JSON'}
                  </button>
                  <button
                    onClick={() => handleExport(report, 'pdf')}
                    className="btn-secondary text-sm px-3 py-1.5"
                    disabled={exportingId === report.id}
                  >
                    {exportingId === report.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'PDF'}
                  </button>
                  <button
                    onClick={() => handleDeleteReport(report.id)}
                    className="p-2 text-dark-400 hover:text-danger-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
