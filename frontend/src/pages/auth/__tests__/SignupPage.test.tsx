import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import SignupPage from '@/pages/auth/SignupPage'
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

describe('SignupPage', () => {
  const mockSignup = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      signup: mockSignup,
      logout: vi.fn(),
    })
  })

  const renderSignup = () =>
    render(
      <MemoryRouter>
        <SignupPage />
      </MemoryRouter>,
    )

  it('validates required username, email format, and password', async () => {
    const user = userEvent.setup()
    renderSignup()

    await user.click(screen.getByRole('button', { name: /sign up/i }))

    expect(screen.getByText('Username is required')).toBeInTheDocument()
    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(mockSignup).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/username/i), 'Test')
    await user.type(screen.getByLabelText(/email/i), 'bad-email')
    await user.type(screen.getByLabelText(/password/i), 'Pass1234')
    await user.click(screen.getByRole('button', { name: /sign up/i }))

    expect(
      screen.getByText('Please enter a valid email address'),
    ).toBeInTheDocument()
    expect(mockSignup).not.toHaveBeenCalled()
  })

  it('submits trimmed name and normalized email, shows toast, and navigates to /login', async () => {
    const user = userEvent.setup()
    mockSignup.mockResolvedValueOnce({ success: true })

    renderSignup()

    await user.type(screen.getByLabelText(/username/i), '  Test User  ')
    await user.type(screen.getByLabelText(/email/i), '  TEST@Test.com ')
    await user.type(screen.getByLabelText(/password/i), 'StrongPass1!')
    await user.click(screen.getByRole('button', { name: /sign up/i }))

    await waitFor(() => {
      expect(mockSignup).toHaveBeenCalledWith({
        name: 'Test User',
        email: 'test@test.com',
        password: 'StrongPass1!',
      })
      expect(toast.success).toHaveBeenCalledWith(
        'Account created successfully.',
      )
      expect(mockNavigate).toHaveBeenCalledWith('/login')
    })
  })

  it('displays error toast when signup fails', async () => {
    const user = userEvent.setup()
    mockSignup.mockRejectedValueOnce(new Error('Network failure'))

    renderSignup()

    await user.type(screen.getByLabelText(/username/i), 'Test User')
    await user.type(screen.getByLabelText(/email/i), 'test@gmail.com')
    await user.type(screen.getByLabelText(/password/i), 'StrongPass1!')
    await user.click(screen.getByRole('button', { name: /sign up/i }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Unable to create account. Please try again.',
      )
      expect(mockNavigate).not.toHaveBeenCalled()
    })
  })
})