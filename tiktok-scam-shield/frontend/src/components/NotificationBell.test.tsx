import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../services/api', () => ({
  getNotifications: vi.fn(() => Promise.resolve([])),
  markNotificationRead: vi.fn(() => Promise.resolve()),
  markAllNotificationsRead: vi.fn(() => Promise.resolve()),
  getUnreadNotificationCount: vi.fn(() => Promise.resolve({ count: 0 })),
  deleteNotification: vi.fn(() => Promise.resolve()),
}))

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import * as api from '../services/api'
import NotificationBell from '../components/NotificationBell'

describe('NotificationBell', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the bell icon', () => {
    render(<NotificationBell />)
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('shows unread count badge when there are unread notifications', async () => {
    vi.mocked(api.getUnreadNotificationCount).mockResolvedValue({ count: 3 })

    render(<NotificationBell />)

    await waitFor(() => {
      expect(screen.getByText('3')).toBeInTheDocument()
    })
  })

  it('does not show badge when no unread notifications', async () => {
    vi.mocked(api.getUnreadNotificationCount).mockResolvedValue({ count: 0 })

    render(<NotificationBell />)

    await waitFor(() => {
      expect(screen.queryByText('0')).not.toBeInTheDocument()
    })
  })

  it('opens dropdown when clicked', async () => {
    vi.mocked(api.getUnreadNotificationCount).mockResolvedValue({ count: 0 })
    vi.mocked(api.getNotifications).mockResolvedValue([
      { id: 1, title: 'Test notification', message: 'Test message', type: 'info', is_read: false, created_at: new Date().toISOString() },
    ])

    render(<NotificationBell />)

    fireEvent.click(screen.getByRole('button'))

    await waitFor(() => {
      expect(screen.getByText('Notifications')).toBeInTheDocument()
    })
  })

  it('shows loading state when fetching notifications', async () => {
    vi.mocked(api.getUnreadNotificationCount).mockResolvedValue({ count: 0 })
    vi.mocked(api.getNotifications).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve([]), 100)),
    )

    render(<NotificationBell />)

    fireEvent.click(screen.getByRole('button'))

    await waitFor(() => {
      expect(screen.getByText('Loading...')).toBeInTheDocument()
    })
  })

  it('shows empty state when no notifications', async () => {
    vi.mocked(api.getUnreadNotificationCount).mockResolvedValue({ count: 0 })
    vi.mocked(api.getNotifications).mockResolvedValue([])

    render(<NotificationBell />)

    fireEvent.click(screen.getByRole('button'))

    await waitFor(() => {
      expect(screen.getByText('No notifications')).toBeInTheDocument()
    })
  })
})
