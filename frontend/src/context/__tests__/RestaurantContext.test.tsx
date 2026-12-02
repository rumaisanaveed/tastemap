import { beforeEach, describe, expect, it, vi } from "vitest";
import * as restaurantApi from '@/api/restaurantApi'
import { createMockRestaurant, mockRankedRestaurant, mockWishlistRestaurant } from "@/test/test-utils";
import { RestaurantProvider, useRestaurants } from "../RestaurantContext";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock('@/api/restaurantApi')

function MockRestaurantView() {
  const {
    tab,
    setTab,
    ranked,
    wishlist,
    rankedPagination,
    loadMore,
    setSearch,
    setFilters,
    activeFilterCount,
    selectedId,
    selectRestaurant,
    details,
    closeDetails,
    form,
    openForm,
    closeForm,
    saveRestaurant,
    handleDeleteRestaurant,
    mapFocus,
    fetchNearbyRestaurants,
    mapRestaurants,
  } = useRestaurants()

  return (
    <div>
      <div data-testid="tab">{tab}</div>
      <div data-testid="ranked-count">{ranked.length}</div>
      <div data-testid="wishlist-count">{wishlist.length}</div>
      <div data-testid="filter-count">{activeFilterCount}</div>
      <div data-testid="selected-id">{selectedId ?? 'none'}</div>
      <div data-testid="details-name">{details?.name ?? 'closed'}</div>
      <div data-testid="form-mode">{form?.mode ?? 'closed'}</div>
      <div data-testid="map-focus">
        {mapFocus ? mapFocus.coordinates.join(',') : 'none'}
      </div>
      <div data-testid="map-count">{mapRestaurants.length}</div>
      <div data-testid="ranked-error">{rankedPagination.error ?? 'no-error'}</div>

      <button onClick={() => setTab('want')}>Switch Want</button>
      <button onClick={() => setTab('ranked')}>Switch Ranked</button>
      <button onClick={() => loadMore()}>Load More</button>
      <button onClick={() => setSearch('Xanders')}>Search Xanders</button>
      <button onClick={() => setSearch('NonExistent')}>Search Missing</button>
      <button
        onClick={() =>
          setFilters({
            price: 'expensive',
            rating: 4,
            tags: ['bbq'],
            cuisine: ['Pakistani'],
          })
        }
      >
        Apply Filters
      </button>
      <button onClick={() => selectRestaurant(mockRankedRestaurant)}>
        Select Kolachi
      </button>
      <button onClick={() => closeDetails()}>Close Details</button>
      <button onClick={() => openForm('add')}>Open Add Form</button>
      <button onClick={() => closeForm()}>Close Form</button>
      <button
        onClick={() =>
          saveRestaurant(
            createMockRestaurant({
              _id: 'rest-99',
              name: 'New Spot',
              status: 'want_to_try',
            }),
          )
        }
      >
        Save New Want
      </button>
      <button onClick={() => handleDeleteRestaurant('rest-1')}>
        Delete Kolachi
      </button>
      <button
        onClick={() =>
          fetchNearbyRestaurants({ north: 25, south: 24, east: 68, west: 67 })
        }
      >
        Fetch Nearby
      </button>
    </div>
  )
}

describe("RestaurantContext", () => {
    beforeEach(() => {
        vi.clearAllMocks()
        // filters
        vi.mocked(restaurantApi.getRestaurantFilters).mockResolvedValue({
            tags: ['bbq', 'cafe'],
            cuisines: ['Pakistani', 'Continental'],
        })
        // restaurants list
        vi.mocked(restaurantApi.getRestaurants).mockResolvedValue({
            success: true,
            count: 1,
            hasMore: true,
            nextCursor: 'cursor-page-2',
            data: [mockRankedRestaurant],
        })
        // map restaurants
        vi.mocked(restaurantApi.getNearbyRestaurants).mockResolvedValue([
            mockRankedRestaurant,
        ])
    })

    it('throws when useRestaurants is used outside RestaurantProvider', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
        expect(() => render(<MockRestaurantView />)).toThrow(
        'useRestaurants must be used inside RestaurantProvider',
        )
        spy.mockRestore()
    })

    it('loads initial ranked restaurants and filter options on mount', async () => {
        render(
            <RestaurantProvider>
                <MockRestaurantView />
            </RestaurantProvider>,
        )

        await waitFor(() => {
            expect(screen.getByTestId('ranked-count')).toHaveTextContent('1')
        })
        expect(restaurantApi.getRestaurants).toHaveBeenCalledWith(
        expect.objectContaining({ view: 'list', status: 'been', limit: 20 }),
        )
        expect(restaurantApi.getRestaurantFilters).toHaveBeenCalledTimes(1)
    })

    it('loads more items and deduplicates overlapping records by _id', async () => {
        const user = userEvent.setup()
        render(
            <RestaurantProvider>
                <MockRestaurantView />
            </RestaurantProvider>,
        )

        await waitFor(() => {
        expect(screen.getByTestId('ranked-count')).toHaveTextContent('1')
        })

        const secondItem = createMockRestaurant({ _id: 'rest-2', name: 'BBQ Tonight' })
        vi.mocked(restaurantApi.getRestaurants).mockResolvedValueOnce({
            success: true,
            count: 2,
            hasMore: false,
            nextCursor: null,
            data: [mockRankedRestaurant, secondItem],
        })

        await user.click(screen.getByRole('button', { name: 'Load More' }))

        await waitFor(() => {
            expect(screen.getByTestId('ranked-count')).toHaveTextContent('2')
        })
    })

    it('computes activeFilterCount accurately across price, rating, tags, and cuisine', async () => {
        const user = userEvent.setup()
        render(
            <RestaurantProvider>
                <MockRestaurantView />
            </RestaurantProvider>,
        )

        expect(screen.getByTestId('filter-count')).toHaveTextContent('0')
        await user.click(screen.getByRole('button', { name: 'Apply Filters' }))
        expect(screen.getByTestId('filter-count')).toHaveTextContent('4')
    })

  it('switches tab automatically and focuses map when search finds match in the other tab', async () => {
    const user = userEvent.setup()
    render(
      <RestaurantProvider>
        <MockRestaurantView />
      </RestaurantProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('ranked-count')).toHaveTextContent('1')
    })

    vi.mocked(restaurantApi.getRestaurants).mockImplementation(async (params) => {
      if (params.search === 'Xanders' && params.status === 'been') {
        return { success: true, count: 0, hasMore: false, nextCursor: null, data: [] }
      }
      if (params.search === 'Xanders' && params.status === 'want_to_try') {
        return {
          success: true,
          count: 1,
          hasMore: false,
          nextCursor: null,
          data: [mockWishlistRestaurant],
        }
      }
      return { success: true, count: 0, hasMore: false, nextCursor: null, data: [] }
    })

    await user.click(screen.getByRole('button', { name: 'Search Xanders' }))

    await waitFor(
      () => {
        expect(screen.getByTestId('tab')).toHaveTextContent('want')
        expect(screen.getByTestId('selected-id')).toHaveTextContent('rest-2')
        expect(screen.getByTestId('map-focus')).toHaveTextContent('24.87,67.07')
        expect(screen.getByTestId('details-name')).toHaveTextContent('closed')
      },
      { timeout: 1500 },
    )
  })

  it('handles restaurant selection, form modals, saving, and deletion', async () => {
    const user = userEvent.setup()
    vi.mocked(restaurantApi.deleteRestaurantApi).mockResolvedValueOnce({
      success: true,
      message: 'Deleted',
    })

    render(
      <RestaurantProvider>
        <MockRestaurantView />
      </RestaurantProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('ranked-count')).toHaveTextContent('1')
    })

    // Select restaurant -> opens details & focuses map
    await user.click(screen.getByRole('button', { name: 'Select Kolachi' }))
    expect(screen.getByTestId('details-name')).toHaveTextContent('Kolachi')
    expect(screen.getByTestId('map-focus')).toHaveTextContent('24.85,67.03')

    // Opening form closes details modal
    await user.click(screen.getByRole('button', { name: 'Open Add Form' }))
    expect(screen.getByTestId('form-mode')).toHaveTextContent('add')
    expect(screen.getByTestId('details-name')).toHaveTextContent('closed')

    // Save restaurant switches to target tab and closes form
    await user.click(screen.getByRole('button', { name: 'Save New Want' }))
    expect(screen.getByTestId('form-mode')).toHaveTextContent('closed')
    expect(screen.getByTestId('tab')).toHaveTextContent('want')
    expect(screen.getByTestId('selected-id')).toHaveTextContent('rest-99')

    // Delete restaurant removes it from state
    await user.click(screen.getByRole('button', { name: 'Delete Kolachi' }))
    await waitFor(() => {
      expect(restaurantApi.deleteRestaurantApi).toHaveBeenCalledWith('rest-1')
    })
  })

  it('records friendly error state when list fetch fails', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(restaurantApi.getRestaurants).mockRejectedValueOnce(
      new Error('Network down'),
    )

    render(
      <RestaurantProvider>
        <MockRestaurantView />
      </RestaurantProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('ranked-error')).toHaveTextContent(
        'Unable to load restaurants. Please try again.',
      )
    })
    consoleSpy.mockRestore()
  })
})
