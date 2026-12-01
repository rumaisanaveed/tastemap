import { emptyFilters, RESTAURANT_PAGE_SIZE, useRestaurants } from '@/context/RestaurantContext'
import { createMockRestaurant, mockRankedRestaurant, mockWishlistRestaurant } from '@/test/test-utils'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RestaurantList from '../RestaurantList/RestaurantList'
import { render, screen } from '@testing-library/react'

// here we are preserving everything from the context and just mocking the actual useRestaurants,
// so we can use the remaining imports from the context too
vi.mock('@/context/RestaurantContext', async () => {
  const actual = await vi.importActual<typeof import('@/context/RestaurantContext')>(
    '@/context/RestaurantContext',
  )
  return {
    ...actual,
    useRestaurants: vi.fn(),
  }
})

describe("RestaurantList and RestaurantListItem", () => {
    const mockSetTab = vi.fn()
    const mockLoadMore = vi.fn()
    const mockSelectRestaurant = vi.fn()

    const baseContext = {
        tab : "ranked" as const,
        setTab : mockSetTab,
        ranked : [mockRankedRestaurant],
        wishlist : [mockWishlistRestaurant],
        rankedPagination: {
            items: [mockRankedRestaurant],
            nextCursor: null,
            hasMore: false,
            loading: false,
            error: null,
            queryKey: '{}',
        },
        wishlistPagination: {
            items: [mockWishlistRestaurant],
            nextCursor: null,
            hasMore: false,
            loading: false,
            error: null,
            queryKey: '{}',
        },
        loadMore: mockLoadMore,
        selectedId: null,
        selectRestaurant: mockSelectRestaurant,
        search: '',
        filters: emptyFilters,
    }

    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(useRestaurants).mockReturnValue(
            baseContext as unknown as ReturnType<typeof useRestaurants>
        )
    })

    it('renders tabs with counts, item details, and selects restaurant on click', async () => {
        const user = userEvent.setup()
        render(<RestaurantList />)

        expect(screen.getByRole('tab', { name: /ranked/i })).toHaveTextContent('1')
        expect(screen.getByRole('tab', { name: /want to try/i })).toHaveTextContent('1')
        expect(screen.getByText('1 restaurant')).toBeInTheDocument()

        const itemButton = screen.getByRole('button', { name: /kolachi/i })
        expect(itemButton).toHaveTextContent('Pakistani · Moderate')

        await user.click(itemButton)
        expect(mockSelectRestaurant).toHaveBeenCalledWith(mockRankedRestaurant)
    })

      it('displays loading, empty, and error states with retry action', async () => {
        const user = userEvent.setup()

        // 1. Loading state
        vi.mocked(useRestaurants).mockReturnValue({
        ...baseContext,
        ranked: [],
        rankedPagination: { ...baseContext.rankedPagination, items: [], loading: true },
        } as unknown as ReturnType<typeof useRestaurants>)

        const { rerender } = render(<RestaurantList />)
        expect(screen.getByText('Loading restaurants...')).toBeInTheDocument()

        // 2. Empty state
        vi.mocked(useRestaurants).mockReturnValue({
        ...baseContext,
        ranked: [],
        rankedPagination: { ...baseContext.rankedPagination, items: [], loading: false },
        } as unknown as ReturnType<typeof useRestaurants>)

        rerender(<RestaurantList />)
        expect(screen.getByText('No restaurants found.')).toBeInTheDocument()

        // 3. Error state with try again
        vi.mocked(useRestaurants).mockReturnValue({
        ...baseContext,
        ranked: [],
        rankedPagination: {
            ...baseContext.rankedPagination,
            items: [],
            error: 'Unable to load restaurants. Please try again.',
        },
        } as unknown as ReturnType<typeof useRestaurants>)

        rerender(<RestaurantList />)
        expect(
        screen.getByText('Unable to load restaurants. Please try again.'),
        ).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: /try again/i }))
        expect(mockLoadMore).toHaveBeenCalledTimes(1)
    })

     it('renders LOAD MORE button when hasMore is true and end message after full page load', async () => {
        const user = userEvent.setup()
        vi.mocked(useRestaurants).mockReturnValue({
            ...baseContext,
            rankedPagination: { ...baseContext.rankedPagination, hasMore: true },
        } as unknown as ReturnType<typeof useRestaurants>)

        const { rerender } = render(<RestaurantList />)
        const loadMoreBtn = screen.getByRole('button', { name: /load more/i })
        await user.click(loadMoreBtn)
        expect(mockLoadMore).toHaveBeenCalledTimes(1)

        // Render more than 20 restaurants with hasMore : false
        const manyItems = Array.from({ length: RESTAURANT_PAGE_SIZE + 1 }, (_, i) =>
            createMockRestaurant({ _id: `r-${i}`, name: `Place ${i}` }),
        )
        vi.mocked(useRestaurants).mockReturnValue({
            ...baseContext,
            ranked: manyItems,
            rankedPagination: { ...baseContext.rankedPagination, items: manyItems, hasMore: false },
        } as unknown as ReturnType<typeof useRestaurants>)

        rerender(<RestaurantList />)
        expect(screen.getByText("You've reached the end.")).toBeInTheDocument()
    })
})