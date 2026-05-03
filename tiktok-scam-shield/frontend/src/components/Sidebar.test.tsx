import { describe, it, expect, vi } from 'vitest'

const mockAuthContext = {
  user: { id: 1, username: 'test', email: 'test@test.com', role: 'analyst' },
  loading: false,
}

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockAuthContext,
}))

vi.mock('../contexts/ThemeContext', () => ({
  useTheme: () => ({
    theme: 'dark',
    toggleTheme: vi.fn(),
  }),
}))

vi.mock('react-router-dom', () => ({
  Link: ({ children, to, className }: { children: React.ReactNode; to: string; className?: string }) => (
    <a href={to} className={className} data-testid={`nav-${to}`}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: '/' }),
}))

import { render, screen } from '@testing-library/react'
import Sidebar from '../components/Sidebar'

describe('Sidebar', () => {
  it('renders the sidebar with branding', () => {
    render(<Sidebar />)
    expect(screen.getByText('Scam Shield')).toBeInTheDocument()
    expect(screen.getByText('Enterprise Edition')).toBeInTheDocument()
  })

  it('renders all navigation items', () => {
    render(<Sidebar />)
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Analyzer')).toBeInTheDocument()
    expect(screen.getByText('Compare')).toBeInTheDocument()
    expect(screen.getByText('Blocker')).toBeInTheDocument()
    expect(screen.getByText('Reports')).toBeInTheDocument()
    expect(screen.getByText('Settings')).toBeInTheDocument()
  })

  it('shows audit log for admin users', () => {
    vi.doMock('../contexts/AuthContext', () => ({
      useAuth: () => ({
        user: { id: 1, username: 'admin', email: 'admin@test.com', role: 'admin' },
        loading: false,
      }),
    }))

    render(<Sidebar />)
    expect(screen.getByText('Audit Log')).toBeInTheDocument()
  })

  it('has correct navigation links', () => {
    render(<Sidebar />)
    expect(screen.getByTestId('nav-/')).toBeInTheDocument()
    expect(screen.getByTestId('nav-/analyzer')).toBeInTheDocument()
    expect(screen.getByTestId('nav-/blocker')).toBeInTheDocument()
    expect(screen.getByTestId('nav-/reports')).toBeInTheDocument()
    expect(screen.getByTestId('nav-/settings')).toBeInTheDocument()
  })
})
