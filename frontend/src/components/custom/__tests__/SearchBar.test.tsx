import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SearchBar from '@/components/custom/SearchBar'
import { useRestaurants } from '@/context/RestaurantContext'

vi.mock('@/context/RestaurantContext', () => ({
  useRestaurants: vi.fn(),
}))

describe('SearchBar', () => {
  const mockSetSearch = vi.fn()
  const mockSetFilterOpen = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRestaurants).mockReturnValue({
      search: '',
      setSearch: mockSetSearch,
      activeFilterCount: 0,
      setFilterOpen: mockSetFilterOpen,
    } as unknown as ReturnType<typeof useRestaurants>)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('debounces search input updates by 400ms', () => {
    vi.useFakeTimers()
    render(<SearchBar />)

    const input = screen.getByLabelText(/search restaurants/i)
    fireEvent.change(input, { target: { value: 'Karachi' } })

    expect(mockSetSearch).not.toHaveBeenCalledWith('Karachi')

    vi.advanceTimersByTime(400)
    expect(mockSetSearch).toHaveBeenCalledWith('Karachi')
  })

  it('shows clear button when text is entered and clears immediately on click', async () => {
    const user = userEvent.setup()
    render(<SearchBar />)

    expect(
      screen.queryByRole('button', { name: /clear search/i }),
    ).not.toBeInTheDocument()

    const input = screen.getByLabelText(/search restaurants/i)
    await user.type(input, 'Restaurant')

    const clearBtn = screen.getByRole('button', { name: /clear search/i })
    await user.click(clearBtn)

    expect(input).toHaveValue('')
    expect(mockSetSearch).toHaveBeenCalledWith('')
  })

  it('displays active filter badge count and opens filter drawer on button click', async () => {
    const user = userEvent.setup()
    vi.mocked(useRestaurants).mockReturnValue({
      search: '',
      setSearch: mockSetSearch,
      activeFilterCount: 3,
      setFilterOpen: mockSetFilterOpen,
    } as unknown as ReturnType<typeof useRestaurants>)

    render(<SearchBar />)

    expect(screen.getByText('3')).toBeInTheDocument()
    const filterBtn = screen.getByRole('button', { name: /filters, 3 active/i })
    await user.click(filterBtn)

    expect(mockSetFilterOpen).toHaveBeenCalledWith(true)
  })
})
