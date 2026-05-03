import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  User,
  Mail,
  Lock,
  Shield,
  Bell,
  Settings as SettingsIcon,
  Database,
  Key,
  Info,
  LogOut,
  Monitor,
  Smartphone,
  Globe,
  Download,
  Trash2,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  Copy,
  Check,
  AlertTriangle,
  ExternalLink,
  Webhook,
} from 'lucide-react'

function SectionCard({ icon: Icon, title, description, children }: { icon: any; title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="card">
      <div className="flex items-start gap-3 mb-6">
        <div className="p-2 rounded-lg bg-accent-900/30">
          <Icon className="w-5 h-5 text-accent-400" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-dark-100">{title}</h2>
          <p className="text-sm text-dark-400">{description}</p>
        </div>
      </div>
      {children}
    </div>
  )
}

function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description: string }) {
  return (
    <div className="flex items-center justify-between py-3">
      <div>
        <p className="font-medium text-dark-200">{label}</p>
        <p className="text-sm text-dark-400">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors ${
          checked ? 'bg-accent-600' : 'bg-dark-600'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}

export default function Settings() {
  const { user, logout } = useAuth()

  const [email, setEmail] = useState(user?.email || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [emailNotifications, setEmailNotifications] = useState(true)
  const [inAppNotifications, setInAppNotifications] = useState(true)
  const [webhookUrl, setWebhookUrl] = useState('')

  const [riskThresholdLow, setRiskThresholdLow] = useState(25)
  const [riskThresholdMedium, setRiskThresholdMedium] = useState(50)
  const [riskThresholdHigh, setRiskThresholdHigh] = useState(75)
  const [riskThresholdCritical, setRiskThresholdCritical] = useState(90)
  const [maxBatchSize, setMaxBatchSize] = useState('50')

  const [apiKey] = useState('sk-tiktok-scam-shield-' + Math.random().toString(36).substring(2, 10) + '••••••••')
  const [showApiKey, setShowApiKey] = useState(false)
  const [copied, setCopied] = useState(false)

  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const [saving, setSaving] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleSave = async (section: string) => {
    setSaving(section)
    await new Promise((r) => setTimeout(r, 800))
    setSaving(null)
    setMessage({ type: 'success', text: `${section} settings saved successfully` })
    setTimeout(() => setMessage(null), 3000)
  }

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(apiKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleRegenerateKey = async () => {
    setSaving('api')
    await new Promise((r) => setTimeout(r, 1000))
    setSaving(null)
    setMessage({ type: 'success', text: 'API key regenerated successfully' })
    setTimeout(() => setMessage(null), 3000)
  }

  const handleDeleteAccount = () => {
    if (deleteConfirm === 'DELETE') {
      logout()
    }
  }

  const activeSessions = [
    { id: 1, device: 'Chrome on Windows', location: 'New York, US', ip: '192.168.1.1', lastActive: 'Now', current: true, icon: Monitor },
    { id: 2, device: 'Safari on iPhone', location: 'New York, US', ip: '192.168.1.2', lastActive: '2 hours ago', current: false, icon: Smartphone },
    { id: 3, device: 'Firefox on macOS', location: 'London, UK', ip: '10.0.0.1', lastActive: '3 days ago', current: false, icon: Globe },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-100">Settings</h1>
          <p className="text-dark-400 mt-1">Manage your account and application preferences</p>
        </div>
        {message && (
          <div className={`px-4 py-2 rounded-lg text-sm font-medium ${
            message.type === 'success'
              ? 'bg-success-900/50 text-success-400 border border-success-700'
              : 'bg-danger-900/50 text-danger-400 border border-danger-700'
          }`}>
            {message.text}
          </div>
        )}
      </div>

      {message && (
        <div className={`px-4 py-2 rounded-lg text-sm font-medium ${
          message.type === 'success'
            ? 'bg-success-900/50 text-success-400 border border-success-700'
            : 'bg-danger-900/50 text-danger-400 border border-danger-700'
        }`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Settings */}
        <SectionCard icon={User} title="Profile" description="Update your personal information">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">Username</label>
              <input
                type="text"
                value={user?.username || ''}
                disabled
                className="input-field w-full opacity-60 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field w-full pl-10"
                  placeholder="your@email.com"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                className="btn-primary flex items-center gap-2"
                onClick={() => handleSave('Profile')}
                disabled={saving === 'profile'}
              >
                {saving === 'profile' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Changes
              </button>
            </div>
          </div>
        </SectionCard>

        {/* Security Settings */}
        <SectionCard icon={Shield} title="Security" description="Manage your password and active sessions">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">Current Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="input-field w-full pl-10 pr-10"
                  placeholder="Enter current password"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-200"
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-field w-full pl-10 pr-10"
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-200"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-field w-full pl-10 pr-10"
                  placeholder="Confirm new password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-200"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                className="btn-primary flex items-center gap-2"
                onClick={() => handleSave('Security')}
                disabled={saving === 'security'}
              >
                {saving === 'security' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                Update Password
              </button>
            </div>

            <div className="border-t border-dark-700 pt-4 mt-6">
              <h3 className="text-sm font-semibold text-dark-200 mb-3">Active Sessions</h3>
              <div className="space-y-2">
                {activeSessions.map((session) => (
                  <div
                    key={session.id}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      session.current
                        ? 'bg-accent-900/20 border border-accent-700'
                        : 'bg-dark-800 border border-dark-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <session.icon className="w-4 h-4 text-dark-400" />
                      <div>
                        <p className="text-sm font-medium text-dark-200">
                          {session.device}
                          {session.current && (
                            <span className="ml-2 text-xs text-accent-400">(Current)</span>
                          )}
                        </p>
                        <p className="text-xs text-dark-500">
                          {session.location} • {session.ip}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-dark-400">{session.lastActive}</span>
                      {!session.current && (
                        <button className="text-xs text-danger-400 hover:text-danger-300">
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Notification Preferences */}
        <SectionCard icon={Bell} title="Notifications" description="Configure how you receive alerts">
          <div className="divide-y divide-dark-700">
            <Toggle
              checked={emailNotifications}
              onChange={setEmailNotifications}
              label="Email Notifications"
              description="Receive scam detection alerts via email"
            />
            <Toggle
              checked={inAppNotifications}
              onChange={setInAppNotifications}
              label="In-App Notifications"
              description="Show notifications within the application"
            />
          </div>
          <div className="mt-4 pt-4 border-t border-dark-700">
            <label className="block text-sm font-medium text-dark-300 mb-1.5">Webhook URL</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Webhook className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  className="input-field w-full pl-10"
                  placeholder="https://hooks.example.com/webhook"
                />
              </div>
              <button
                className="btn-secondary"
                onClick={() => handleSave('Notifications')}
                disabled={saving === 'notifications'}
              >
                {saving === 'notifications' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </SectionCard>

        {/* Detection Settings */}
        <SectionCard icon={SettingsIcon} title="Detection" description="Configure scam detection parameters">
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">Risk Thresholds</label>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="w-20 text-xs font-medium text-success-400">Low</span>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    value={riskThresholdLow}
                    onChange={(e) => setRiskThresholdLow(Number(e.target.value))}
                    className="flex-1 accent-accent-600"
                  />
                  <span className="w-8 text-xs text-dark-400 text-right">{riskThresholdLow}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-20 text-xs font-medium text-warning-400">Medium</span>
                  <input
                    type="range"
                    min="30"
                    max="60"
                    value={riskThresholdMedium}
                    onChange={(e) => setRiskThresholdMedium(Number(e.target.value))}
                    className="flex-1 accent-accent-600"
                  />
                  <span className="w-8 text-xs text-dark-400 text-right">{riskThresholdMedium}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-20 text-xs font-medium text-danger-400">High</span>
                  <input
                    type="range"
                    min="50"
                    max="80"
                    value={riskThresholdHigh}
                    onChange={(e) => setRiskThresholdHigh(Number(e.target.value))}
                    className="flex-1 accent-accent-600"
                  />
                  <span className="w-8 text-xs text-dark-400 text-right">{riskThresholdHigh}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-20 text-xs font-medium text-danger-200">Critical</span>
                  <input
                    type="range"
                    min="70"
                    max="100"
                    value={riskThresholdCritical}
                    onChange={(e) => setRiskThresholdCritical(Number(e.target.value))}
                    className="flex-1 accent-accent-600"
                  />
                  <span className="w-8 text-xs text-dark-400 text-right">{riskThresholdCritical}</span>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">Max Batch Size</label>
              <input
                type="number"
                value={maxBatchSize}
                onChange={(e) => setMaxBatchSize(e.target.value)}
                className="input-field w-full"
                min="1"
                max="500"
                placeholder="50"
              />
              <p className="text-xs text-dark-500 mt-1">Maximum number of profiles to analyze in a single batch (1-500)</p>
            </div>
            <div className="flex justify-end pt-2">
              <button
                className="btn-primary flex items-center gap-2"
                onClick={() => handleSave('Detection')}
                disabled={saving === 'detection'}
              >
                {saving === 'detection' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Detection Settings
              </button>
            </div>
          </div>
        </SectionCard>

        {/* API Settings */}
        <SectionCard icon={Key} title="API Access" description="Manage your API key for programmatic access">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">API Key</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={apiKey}
                    readOnly
                    className="input-field w-full pl-10 pr-10 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-200"
                  >
                    {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  className="btn-secondary flex items-center gap-2"
                  onClick={handleCopyApiKey}
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-success-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-dark-800 rounded-lg border border-dark-700">
              <div>
                <p className="text-sm font-medium text-dark-200">Regenerate API Key</p>
                <p className="text-xs text-dark-400">This will invalidate your current key</p>
              </div>
              <button
                className="btn-secondary flex items-center gap-2"
                onClick={handleRegenerateKey}
                disabled={saving === 'api'}
              >
                {saving === 'api' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                Regenerate
              </button>
            </div>
          </div>
        </SectionCard>

        {/* Data Management */}
        <SectionCard icon={Database} title="Data Management" description="Export your data or delete your account">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-dark-800 rounded-lg border border-dark-700">
              <div className="flex items-center gap-3">
                <Download className="w-5 h-5 text-accent-400" />
                <div>
                  <p className="font-medium text-dark-200">Export All Data</p>
                  <p className="text-sm text-dark-400">Download a copy of all your data</p>
                </div>
              </div>
              <button className="btn-secondary flex items-center gap-2">
                <Download className="w-4 h-4" />
                Export
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-danger-900/20 rounded-lg border border-danger-800">
              <div className="flex items-center gap-3">
                <Trash2 className="w-5 h-5 text-danger-400" />
                <div>
                  <p className="font-medium text-danger-300">Delete Account</p>
                  <p className="text-sm text-dark-400">Permanently delete your account and all data</p>
                </div>
              </div>
              <button
                className="btn-danger flex items-center gap-2"
                onClick={() => setShowDeleteModal(true)}
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* About Section */}
      <SectionCard icon={Info} title="About" description="Application information and resources">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-dark-400">Version</span>
              <span className="text-sm font-mono text-dark-200">v1.0.0</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-dark-400">Edition</span>
              <span className="text-sm font-medium text-accent-400">Enterprise</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-dark-400">Build</span>
              <span className="text-sm font-mono text-dark-200">2026.04.05</span>
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-dark-300 mb-3">Resources</h3>
            <a
              href="#"
              className="flex items-center gap-2 text-sm text-dark-400 hover:text-accent-400 transition-colors py-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Documentation
            </a>
            <a
              href="#"
              className="flex items-center gap-2 text-sm text-dark-400 hover:text-accent-400 transition-colors py-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              API Reference
            </a>
            <a
              href="#"
              className="flex items-center gap-2 text-sm text-dark-400 hover:text-accent-400 transition-colors py-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Support
            </a>
            <a
              href="#"
              className="flex items-center gap-2 text-sm text-dark-400 hover:text-accent-400 transition-colors py-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Privacy Policy
            </a>
          </div>
        </div>
      </SectionCard>

      {/* Logout */}
      <div className="flex justify-end">
        <button
          className="btn-danger flex items-center gap-2"
          onClick={logout}
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card max-w-md w-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-danger-900/50">
                <AlertTriangle className="w-6 h-6 text-danger-400" />
              </div>
              <h3 className="text-lg font-semibold text-danger-300">Delete Account</h3>
            </div>
            <p className="text-sm text-dark-400 mb-4">
              This action is irreversible. All your data, including analyzed profiles, reports, and settings will be permanently deleted.
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-dark-300 mb-1.5">
                Type <span className="text-danger-400 font-mono">DELETE</span> to confirm
              </label>
              <input
                type="text"
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                className="input-field w-full"
                placeholder="DELETE"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                className="btn-secondary"
                onClick={() => {
                  setShowDeleteModal(false)
                  setDeleteConfirm('')
                }}
              >
                Cancel
              </button>
              <button
                className="btn-danger flex items-center gap-2"
                onClick={handleDeleteAccount}
                disabled={deleteConfirm !== 'DELETE'}
              >
                <Trash2 className="w-4 h-4" />
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
