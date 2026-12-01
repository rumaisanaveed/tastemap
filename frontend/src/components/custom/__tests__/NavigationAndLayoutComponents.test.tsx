import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AppHeader from '@/components/custom/AppHeader'
import BottomSheet from '@/components/custom/BottomSheet'
import MapView from '@/components/custom/MapView/MapView'
import { useAuth } from '@/context/AuthContext'
import { useRestaurants } from '@/context/RestaurantContext'
import { toast } from 'sonner'
import { mockRankedRestaurant } from '@/test/test-utils'

const { mockNavigate, mockZoomIn, mockZoomOut, mockFlyTo, mockSetView } =
  vi.hoisted(() => ({
    mockNavigate: vi.fn(),
    mockZoomIn: vi.fn(),
    mockZoomOut: vi.fn(),
    mockFlyTo: vi.fn(),
    mockSetView: vi.fn(),
  }))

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

vi.mock('@/context/RestaurantContext', () => ({
  useRestaurants: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
  },
}))

vi.mock('react-leaflet', () => {
  const mapInstance = {
    getBounds: () => ({
      getNorth: () => 25.0,
      getSouth: () => 24.7,
      getEast: () => 67.2,
      getWest: () => 66.9,
      contains: () => false,
    }),
    getZoom: () => 12,
    flyTo: mockFlyTo,
    setView: mockSetView,
    zoomIn: mockZoomIn,
    zoomOut: mockZoomOut,
    on: vi.fn(),
    off: vi.fn(),
    whenReady: (cb: () => void) => cb(),
  }

  return {
    MapContainer: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="leaflet-map">{children}</div>
    ),
    TileLayer: () => <div data-testid="tile-layer" />,
    Marker: ({
      eventHandlers,
    }: {
      eventHandlers?: { click?: () => void }
    }) => (
      <button
        type="button"
        data-testid="map-marker"
        onClick={() => eventHandlers?.click?.()}
      >
        Pin
      </button>
    ),
    useMap: () => mapInstance,
  }
})

describe('AppHeader, BottomSheet, and MapView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('AppHeader', () => {
    it('logs out user and redirects to /login on success', async () => {
      const user = userEvent.setup()
      const mockLogout = vi.fn().mockResolvedValueOnce(undefined)
      vi.mocked(useAuth).mockReturnValue({
        logout: mockLogout,
      } as unknown as ReturnType<typeof useAuth>)

      render(
        <MemoryRouter>
          <AppHeader />
        </MemoryRouter>,
      )

      await user.click(screen.getByRole('button', { name: /log out/i }))

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalledTimes(1)
        expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true })
      })
    })

    it('shows error toast when logout rejects', async () => {
      const user = userEvent.setup()
      const mockLogout = vi.fn().mockRejectedValueOnce(new Error('Failed'))
      vi.mocked(useAuth).mockReturnValue({
        logout: mockLogout,
      } as unknown as ReturnType<typeof useAuth>)

      render(
        <MemoryRouter>
          <AppHeader />
        </MemoryRouter>,
      )

      await user.click(screen.getByRole('button', { name: /log out/i }))

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          'Logout failed. Please try again.',
        )
      })
    })
  })

  describe('BottomSheet', () => {
    it('renders children, floating button, and snaps height on pointer drag', () => {
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        value: 800,
      })

      render(
        <BottomSheet floating={<button type="button">Quick Add</button>}>
          <div>Sheet Body Content</div>
        </BottomSheet>,
      )

      const sheet = screen.getByRole('region', { name: 'Restaurants' })
      expect(sheet).toHaveStyle({ height: '400px' })

      const handle = sheet.querySelector('[aria-hidden="true"]') as HTMLElement
      fireEvent.pointerDown(handle, { pointerId: 1, clientY: 400 })
      fireEvent.pointerMove(handle, { pointerId: 1, clientY: 120 })
      fireEvent.pointerUp(handle, { pointerId: 1 })

      // mobile bottom sheet styles 
      expect(sheet).toHaveStyle({ height: '704px' })
      expect(screen.getByText('Quick Add')).toBeInTheDocument()
      expect(screen.getByText('Sheet Body Content')).toBeInTheDocument()
    })
  })

  describe('MapView', () => {
    it('fetches nearby restaurants on mount, renders markers, flies to focus, and handles zoom controls', async () => {
      const user = userEvent.setup()
      const mockSelectRestaurant = vi.fn()
      const mockFetchNearby = vi.fn()

      vi.mocked(useRestaurants).mockReturnValue({
        mapRestaurants: [mockRankedRestaurant],
        selectedId: null,
        selectRestaurant: mockSelectRestaurant,
        fetchNearbyRestaurants: mockFetchNearby,
        mapFocus: { id: 'rest-1:1', coordinates: [24.85, 67.03] },
      } as unknown as ReturnType<typeof useRestaurants>)

      render(<MapView />)

      await waitFor(() => {
        expect(mockFetchNearby).toHaveBeenCalledWith({
          north: 25.0,
          south: 24.7,
          east: 67.2,
          west: 66.9,
        })
      })

      expect(mockFlyTo).toHaveBeenCalledWith([24.85, 67.03], 14, {
        duration: 0.6,
      })

      await user.click(screen.getByTestId('map-marker'))
      expect(mockSelectRestaurant).toHaveBeenCalledWith(mockRankedRestaurant)

      await user.click(screen.getByRole('button', { name: 'Zoom in' }))
      expect(mockZoomIn).toHaveBeenCalledTimes(1)

      await user.click(screen.getByRole('button', { name: 'Zoom out' }))
      expect(mockZoomOut).toHaveBeenCalledTimes(1)
    })
  })
})