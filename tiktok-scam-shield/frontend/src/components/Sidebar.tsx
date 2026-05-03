import { Shield, LayoutDashboard, Search, FileText, Settings, UserX, ClipboardList, GitCompare, Sun, Moon } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: Search, label: 'Analyzer', path: '/analyzer' },
  { icon: GitCompare, label: 'Compare', path: '/compare' },
  { icon: UserX, label: 'Blocker', path: '/blocker' },
  { icon: FileText, label: 'Reports', path: '/reports' },
  { icon: Settings, label: 'Settings', path: '/settings' },
]

export default function Sidebar() {
  const location = useLocation()
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const isAdmin = user?.role === 'admin'

  return (
    <aside className="w-64 bg-dark-900 border-r border-dark-700 min-h-screen flex flex-col">
      <div className="p-6 border-b border-dark-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-accent-600 rounded-lg flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-dark-100">Scam Shield</h1>
            <p className="text-xs text-dark-400">Enterprise Edition</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                isActive
                  ? 'bg-accent-600/20 text-accent-400 border border-accent-700'
                  : 'text-dark-300 hover:bg-dark-800 hover:text-dark-100'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          )
        })}

        {isAdmin && (
          <Link
            to="/audit"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
              location.pathname === '/audit'
                ? 'bg-accent-600/20 text-accent-400 border border-accent-700'
                : 'text-dark-300 hover:bg-dark-800 hover:text-dark-100'
            }`}
          >
            <ClipboardList className="w-5 h-5" />
            <span className="font-medium">Audit Log</span>
          </Link>
        )}
      </nav>

      <div className="p-4 border-t border-dark-700 space-y-3">
        <button
          onClick={toggleTheme}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-dark-300 hover:bg-dark-800 hover:text-dark-100 w-full"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          <span className="font-medium">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <p className="text-xs text-dark-500 px-3">v1.0.0 - Enterprise</p>
      </div>
    </aside>
  )
}
