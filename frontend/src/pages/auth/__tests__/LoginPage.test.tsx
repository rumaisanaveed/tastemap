import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AxiosError, AxiosHeaders } from 'axios'
import LoginPage from '@/pages/auth/LoginPage'
import { useAuth } from '@/context/AuthContext'
import { toast } from 'sonner'

const mockNavigate = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>(
    'react-router-dom',
  )
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

vi.mock('@/context/AuthContext', () => ({
  useAuth: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

describe('LoginPage', () => {
  const mockLogin = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      login: mockLogin,
      signup: vi.fn(),
      logout: vi.fn(),
    })
  })

  const renderLogin = () =>
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

  it('renders login form fields, submit button, and sign up link', () => {
    renderLogin()
    expect(
      screen.getByRole('heading', { name: /welcome back to tastemap/i }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /sign up/i })).toHaveAttribute(
      'href',
      '/signup',
    )
  })

  it('validates empty fields and malformed email addresses before calling login', async () => {
    const user = userEvent.setup()
    renderLogin()

    // Submit empty form
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(mockLogin).not.toHaveBeenCalled()

    // Type invalid email -> clears error on change, shows invalid format on submit
    await user.type(screen.getByLabelText(/email/i), 'not-an-email')
    expect(screen.queryByText('Email is required')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(
      screen.getByText('Please enter a valid email address'),
    ).toBeInTheDocument()
    expect(mockLogin).not.toHaveBeenCalled()
  })

  it('trims and lowercases email, shows loading state, and navigates to / on success', async () => {
    const user = userEvent.setup()
    let resolveLogin!: () => void
    mockLogin.mockReturnValueOnce(
      new Promise<void>((res) => {
        resolveLogin = res
      }),
    )

    renderLogin()

    await user.type(screen.getByLabelText(/email/i), '  John.Doe@Example.COM  ')
    await user.type(screen.getByLabelText(/password/i), 'Secret123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    const submitBtn = screen.getByRole('button', { name: /signing in/i })
    expect(submitBtn).toBeDisabled()

    expect(mockLogin).toHaveBeenCalledWith({
      email: 'john.doe@example.com',
      password: 'Secret123',
    })

    resolveLogin()

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Login successfully.')
      expect(mockNavigate).toHaveBeenCalledWith('/')
    })
  })

  it('displays API error toast when login fails', async () => {
    const user = userEvent.setup()
    const error = new AxiosError(
      'Unauthorized',
      '401',
      undefined,
      undefined,
      {
        data: { message: 'Invalid credentials' },
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config: { headers: new AxiosHeaders() },
      },
    )
    mockLogin.mockRejectedValueOnce(error)

    renderLogin()

    await user.type(screen.getByLabelText(/email/i), 'john@example.com')
    await user.type(screen.getByLabelText(/password/i), 'wrongpass')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Invalid credentials')
      expect(mockNavigate).not.toHaveBeenCalled()
    })
  })
})
