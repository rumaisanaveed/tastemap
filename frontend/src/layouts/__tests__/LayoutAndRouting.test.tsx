import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '@/App'
import { useAuth } from '@/context/AuthContext'
import { mockUser } from '@/test/test-utils'

vi.mock('@/context/AuthContext', () => ({
  useAuth: vi.fn(),
}))

vi.mock('@/pages/home/HomePage', () => ({
  default: () => <div>HomePage Dashboard</div>,
}))

vi.mock('@/pages/auth/LoginPage', () => ({
  default: () => <div>LoginPage View</div>,
}))

vi.mock('@/pages/auth/SignupPage', () => ({
  default: () => <div>SignupPage View</div>,
}))

describe('App Routing & Route Guards (AuthLayout & MainLayout)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows loading spinner while auth session is resolving', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      login: vi.fn(),
      signup: vi.fn(),
      logout: vi.fn(),
    })

    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(container.querySelector('.animate-spin')).toBeInTheDocument()
  })

  it('redirects unauthenticated users from protected / route to /login', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      signup: vi.fn(),
      logout: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByText('LoginPage View')).toBeInTheDocument()
  })

  it('redirects authenticated users away from /login and /signup to /', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      signup: vi.fn(),
      logout: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByText('HomePage Dashboard')).toBeInTheDocument()
  })

  it('redirects unknown wildcard paths (*) to / (and then /login if unauthenticated)', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      signup: vi.fn(),
      logout: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={['/some-non-existent-route']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByText('LoginPage View')).toBeInTheDocument()
  })
})