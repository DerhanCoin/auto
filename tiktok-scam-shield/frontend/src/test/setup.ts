import '@testing-library/jest-dom'
import { vi } from 'vitest'

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
})

vi.mock('./services/api', () => ({
  login: vi.fn(),
  register: vi.fn(),
  getMe: vi.fn(),
  analyzeProfile: vi.fn(),
  getProfiles: vi.fn(),
  getDashboardOverview: vi.fn(),
}))
