import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FilterDrawer from '@/components/custom/FilterDrawer'
import { emptyFilters, useRestaurants } from '@/context/RestaurantContext'

vi.mock('@/context/RestaurantContext', async () => {
  const actual = await vi.importActual<typeof import('@/context/RestaurantContext')>(
    '@/context/RestaurantContext',
  )
  return {
    ...actual,
    useRestaurants: vi.fn(),
  }
})

describe('FilterDrawer', () => {
  const mockSetFilterOpen = vi.fn()
  const mockSetFilters = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRestaurants).mockReturnValue({
      filterOpen: true,
      setFilterOpen: mockSetFilterOpen,
      filters: emptyFilters,
      setFilters: mockSetFilters,
      availableTags: ['sea-view', 'family-friendly'],
      availableCuisines: ['Pakistani', 'Italian'],
    } as unknown as ReturnType<typeof useRestaurants>)
  })

  it('renders price, rating, tags, and cuisine options and applies selected filters', async () => {
    const user = userEvent.setup()
    render(<FilterDrawer />)

    expect(screen.getByRole('heading', { name: 'Filters' })).toBeInTheDocument()

    // Select moderate price
    await user.click(screen.getByRole('button', { name: 'Moderate' }))
    // Select rating 4
    await user.click(screen.getByRole('button', { name: '4' }))
    // Select tag sea-view
    await user.click(screen.getByRole('button', { name: 'sea-view' }))
    // Select 'italian' cuisine
    await user.click(screen.getByRole('button', { name: 'Italian' }))

    await user.click(screen.getByRole('button', { name: /apply filters/i }))

    expect(mockSetFilters).toHaveBeenCalledWith({
      price: 'moderate',
      rating: 4,
      tags: ['sea-view'],
      cuisine: ['Italian'],
    })
    expect(mockSetFilterOpen).toHaveBeenCalledWith(false)
  })

  it('allows toggling off single-select options (allowEmpty) and clears all filters', async () => {
    const user = userEvent.setup()
    vi.mocked(useRestaurants).mockReturnValue({
      filterOpen: true,
      setFilterOpen: mockSetFilterOpen,
      filters: {
        price: 'budget',
        rating: 5,
        tags: ['sea-view'],
        cuisine: ['Pakistani'],
      },
      setFilters: mockSetFilters,
      availableTags: ['sea-view'],
      availableCuisines: ['Pakistani'],
    } as unknown as ReturnType<typeof useRestaurants>)

    render(<FilterDrawer />)

    // clicking active 'Budget' button toggles it off
    const budgetBtn = screen.getByRole('button', { name: 'Budget' })
    expect(budgetBtn).toHaveAttribute('aria-pressed', 'true')
    await user.click(budgetBtn)
    expect(budgetBtn).toHaveAttribute('aria-pressed', 'false')

    // click clear all btn
    await user.click(screen.getByRole('button', { name: /clear all/i }))
    expect(mockSetFilters).toHaveBeenCalledWith(emptyFilters)
    expect(mockSetFilterOpen).toHaveBeenCalledWith(false)
  })
})