import api from '@/api/axios'
import {
  addRestaurant,
  deleteRestaurantApi,
  getMapRestaurants,
  getNearbyRestaurants,
  getRestaurantFilters,
  getRestaurants,
  searchRestaurantLocations,
  updateRestaurant,
  uploadRestaurantImage,
} from '@/api/restaurantApi'
import { createMockRestaurant } from '@/test/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('Restaurant APIs', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  describe('restaurantApi', () => {
    it('serializes tags and cuisine arrays into comma-separated query params', async () => {
      const mockList = { success: true, count: 1, data: [createMockRestaurant()] }
      const getSpy = vi.spyOn(api, 'get').mockResolvedValue({ data: mockList })

      const res = await getRestaurants({
        view: 'list',
        status: 'been',
        tags: ['bbq', 'sea-view'],
        cuisine: ['Pakistani', 'BBQ'],
        price: 'moderate',
        rating: 4,
      })

      expect(getSpy).toHaveBeenCalledWith('/restaurants', {
        params: expect.objectContaining({
          view: 'list',
          status: 'been',
          tags: 'bbq,sea-view',
          cuisine: 'Pakistani,BBQ',
          price: 'moderate',
          rating: 4,
        }),
      })
      expect(res).toEqual(mockList)
    })

    it('fetches nearby restaurants with map bounds and filters', async () => {
      const mockItem = createMockRestaurant()
      const getSpy = vi.spyOn(api, 'get').mockResolvedValue({
        data: { success: true, count: 1, data: [mockItem] },
      })

      const res = await getNearbyRestaurants({
        north: 25,
        south: 24,
        east: 68,
        west: 67,
        tags: ['cafe'],
      })

      expect(getSpy).toHaveBeenCalledWith('/restaurants/nearby', {
        params: expect.objectContaining({
          north: 25,
          south: 24,
          east: 68,
          west: 67,
          tags: 'cafe',
        }),
      })
      expect(res).toEqual([mockItem])
    })

    it('adds a restaurant with the expected payload', async () => {
      const mockItem = createMockRestaurant()
      const postSpy = vi.spyOn(api, 'post').mockResolvedValue({
        data: { success: true, data: mockItem },
      })

      const created = await addRestaurant({
        name: 'Kolachi',
        cuisine: 'Pakistani',
        address: 'Do Darya',
        location: { coordinates: [67.03, 24.85] },
        price: 'moderate',
        image: '',
        imagePublicId: '',
        status: 'been',
        rating: 5,
        tags: [],
        links: [],
        note: '',
      })

      expect(postSpy).toHaveBeenCalledWith(
        '/restaurants/add',
        expect.objectContaining({
          name: 'Kolachi',
          cuisine: 'Pakistani',
          status: 'been',
          rating: 5,
        }),
      )
      expect(created).toEqual(mockItem)
    })

    it('updates a restaurant with the provided changes', async () => {
      const mockItem = createMockRestaurant()
      const patchSpy = vi.spyOn(api, 'patch').mockResolvedValue({
        data: { success: true, data: mockItem },
      })

      const updated = await updateRestaurant('rest-1', { rating: 4 })

      expect(patchSpy).toHaveBeenCalledWith('/restaurants/rest-1', {
        rating: 4,
      })
      expect(updated).toEqual(mockItem)
    })

    it('deletes a restaurant', async () => {
      const deleteSpy = vi.spyOn(api, 'delete').mockResolvedValue({
        data: { success: true, message: 'Deleted' },
      })

      const deleted = await deleteRestaurantApi('rest-1')

      expect(deleteSpy).toHaveBeenCalledWith('/restaurants/rest-1')
      expect(deleted.success).toBe(true)
    })

    it('searches restaurant locations using the query and coordinates', async () => {
      const getSpy = vi.spyOn(api, 'get').mockResolvedValue({
        data: {
          success: true,
          suggestions: [{ name: 'Clifton', lat: 24.81, lon: 67.03 }],
        },
      })

      const suggestions = await searchRestaurantLocations(
        'Clifton',
        24.85,
        67.03,
      )

      expect(getSpy).toHaveBeenCalledWith('/restaurants/search', {
        params: { q: 'Clifton', lat: 24.85, lon: 67.03 },
      })
      expect(suggestions).toHaveLength(1)
    })

    it('fetches available restaurant filters', async () => {
      vi.spyOn(api, 'get').mockResolvedValue({
        data: {
          success: true,
          data: { tags: ['bbq'], cuisines: ['Pakistani'] },
        },
      })

      const filters = await getRestaurantFilters()

      expect(filters).toEqual({
        tags: ['bbq'],
        cuisines: ['Pakistani'],
      })
    })

    it('fetches restaurants for the map view', async () => {
      const getSpy = vi.spyOn(api, 'get').mockResolvedValue({
        data: { success: true, count: 0, data: [] },
      })

      await getMapRestaurants()

      expect(getSpy).toHaveBeenCalledWith('/restaurants', {
        params: { view: 'map' },
      })
    })

    it('uploads a restaurant image and returns its image information', async () => {
      const file = new File(['dummy'], 'photo.png', {
        type: 'image/png',
      })

      vi.spyOn(api, 'post').mockResolvedValue({
        data: {
          success: true,
          data: { image: 'url', imagePublicId: 'pid' },
        },
      })

      const uploaded = await uploadRestaurantImage(file)

      expect(uploaded).toEqual({
        image: 'url',
        imagePublicId: 'pid',
      })
    })
  })
})
