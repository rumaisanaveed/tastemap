import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import AddEditForm from '@/components/custom/RestaurantForm/AddEditForm'
import { useRestaurants } from '@/context/RestaurantContext'
import * as restaurantApi from '@/api/restaurantApi'
import { mockRankedRestaurant, mockWishlistRestaurant } from '@/test/test-utils'

vi.mock('@/context/RestaurantContext', () => ({
  useRestaurants: vi.fn(),
}))

vi.mock('@/api/restaurantApi')

vi.mock('@/components/custom/LocationPicker', () => ({
  default: ({
    value,
    onChange,
  }: {
    value: [number, number]
    onChange: (v: [number, number]) => void
  }) => (
    <div data-testid="location-picker">
      <span>Coords: {value.join(',')}</span>
      <button type="button" onClick={() => onChange([67.11, 24.91])}>
        Pick Map Pin
      </button>
    </div>
  ),
}))

describe('AddEditForm', () => {
  const mockSaveRestaurant = vi.fn()
  const mockCloseForm = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRestaurants).mockReturnValue({
      saveRestaurant: mockSaveRestaurant,
      closeForm: mockCloseForm,
    } as unknown as ReturnType<typeof useRestaurants>)
  })

  const renderForm = (mode: 'add' | 'edit' | 'rank', restaurant = undefined as typeof mockRankedRestaurant | undefined) =>
    render(
      <Dialog open>
        <DialogContent>
          <AddEditForm mode={mode} restaurant={restaurant} />
        </DialogContent>
      </Dialog>,
    )

  it('validates required fields and requires rating when status is "been" (Ranked)', async () => {
    const user = userEvent.setup()
    renderForm('add')

    // Switch status to Ranked ('been')
    await user.click(screen.getByRole('button', { name: 'Ranked' }))
    await user.click(screen.getByRole('button', { name: /save restaurant/i }))

    expect(screen.getByText('Name is required')).toBeInTheDocument()
    expect(screen.getByText('Cuisine is required')).toBeInTheDocument()
    expect(screen.getByText('Address is required')).toBeInTheDocument()
    expect(screen.getByText('Pick a rating from 1 to 5')).toBeInTheDocument()
    expect(restaurantApi.addRestaurant).not.toHaveBeenCalled()
  })

  it('completes happy flow for adding a ranked restaurant with tags, links, and location autocomplete', async () => {
    const user = userEvent.setup()
    vi.mocked(restaurantApi.searchRestaurantLocations).mockResolvedValueOnce([
      {
        name: 'Burns Road Food Street',
        city: 'Karachi',
        region: 'Sindh',
        country: 'Pakistan',
        lat: 24.856,
        lon: 67.015,
        distance_m: 450,
      },
    ])
    vi.mocked(restaurantApi.addRestaurant).mockResolvedValueOnce(
      mockRankedRestaurant,
    )

    renderForm('add')

    await user.click(screen.getByRole('button', { name: 'Ranked' }))
    await user.click(screen.getByRole('button', { name: '5' }))
    await user.type(screen.getByLabelText(/^name$/i), 'Waheed Kabab')
    await user.type(screen.getByLabelText(/^cuisine$/i), 'BBQ')

    // Search location autocomplete and select suggestion
    const locationInput = screen.getByLabelText(/search for a location/i)
    await user.type(locationInput, 'Burns Road')

    const option = await screen.findByRole('option', {
      name: /burns road food street/i,
    })
    await user.click(option)

    expect(screen.getByLabelText(/^address$/i)).toHaveValue(
      'Karachi, Sindh, Pakistan',
    )
    expect(screen.getByText('Coords: 67.015,24.856')).toBeInTheDocument()

    // Add tag and link via MultiValueInput (including duplicate prevention)
    const tagInput = screen.getByPlaceholderText(/type a tag and press enter/i)
    await user.type(tagInput, 'spicy{Enter}')
    await user.type(tagInput, 'spicy{Enter}')
    expect(screen.getAllByText('spicy')).toHaveLength(1)

    const linkInput = screen.getByPlaceholderText(/paste a link and press enter/i)
    await user.type(linkInput, 'https://example.com{Enter}')

    await user.click(screen.getByRole('button', { name: /save restaurant/i }))

    await waitFor(() => {
      expect(restaurantApi.addRestaurant).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Waheed Kabab',
          cuisine: 'BBQ',
          address: 'Karachi, Sindh, Pakistan',
          location: { coordinates: [67.015, 24.856] },
          status: 'been',
          rating: 5,
          tags: ['spicy'],
          links: ['https://example.com'],
        }),
      )
      expect(mockSaveRestaurant).toHaveBeenCalledWith(mockRankedRestaurant)
    })
  })

  it('rejects unsupported file formats and handles successful image upload', async () => {
    const user = userEvent.setup()
    vi.mocked(restaurantApi.uploadRestaurantImage).mockResolvedValueOnce({
      image: 'https://cdn.example.com/new.webp',
      imagePublicId: 'tastemap/new',
    })

    renderForm('add')

    const fileInput = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement

    // 1. Invalid GIF upload (applyOptions=false bypasses accept attribute to test JS validation)
    const badFile = new File(['gif'], 'anim.gif', { type: 'image/gif' })
    await userEvent.upload(fileInput, badFile, { applyAccept: false })
    expect(
      screen.getByText('Choose a WEBP, JPG, JPEG, or PNG image.'),
    ).toBeInTheDocument()
    expect(restaurantApi.uploadRestaurantImage).not.toHaveBeenCalled()

    // 2. Valid WEBP upload
    const validFile = new File(['webp'], 'dish.webp', { type: 'image/webp' })
    await user.upload(fileInput, validFile)

    await waitFor(() => {
      expect(restaurantApi.uploadRestaurantImage).toHaveBeenCalledWith(validFile)
      expect(screen.getByText(/replace image/i)).toBeInTheDocument()
    })
  })

  it('closes without API call in edit mode when no fields are changed (edge case)', async () => {
    const user = userEvent.setup()
    renderForm('edit', mockRankedRestaurant)

    await user.click(screen.getByRole('button', { name: /save restaurant/i }))

    expect(restaurantApi.updateRestaurant).not.toHaveBeenCalled()
    expect(mockCloseForm).toHaveBeenCalledTimes(1)
  })

  it('submits status "been" and chosen rating in rank mode', async () => {
    const user = userEvent.setup()
    const rankedResult = {
      ...mockWishlistRestaurant,
      status: 'been' as const,
      rating: 4,
    }
    vi.mocked(restaurantApi.updateRestaurant).mockResolvedValueOnce(rankedResult)

    renderForm('rank', mockWishlistRestaurant)

    await user.click(screen.getByRole('button', { name: '4' }))
    await user.click(screen.getByRole('button', { name: /save as ranked/i }))

    await waitFor(() => {
      expect(restaurantApi.updateRestaurant).toHaveBeenCalledWith(
        mockWishlistRestaurant._id,
        { status: 'been', rating: 4 },
      )
      expect(mockSaveRestaurant).toHaveBeenCalledWith(rankedResult)
    })
  })
})