import { buildUpdatePayload } from '@/components/custom/RestaurantForm/helpers'
import { DEFAULT_CENTER, pinIcon } from '@/lib/map'
import { createMockRestaurant } from '@/test/test-utils'
import { getErrorMessage } from '@/utils/errorHelper'
import { toLatLng } from '@/utils/restaurant'
import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'

describe('Utility & Helper Functions', () => {
  describe('getErrorMessage', () => {
    it('extracts backend error message from AxiosError response', () => {
      const error = new AxiosError(
        'Request failed',
        '400',
        undefined,
        undefined,
        {
          data: { message: 'Invalid email or password' },
          status: 400,
          statusText: 'Bad Request',
          headers: {},
          config: { headers: new AxiosHeaders() },
        },
      )

      expect(getErrorMessage(error)).toBe('Invalid email or password')
    })

    it('returns fallback message when AxiosError has no response message', () => {
      const error = new AxiosError('Network Error')
      expect(getErrorMessage(error, 'Custom fallback')).toBe('Custom fallback')
    })

    it('returns default fallback message for non-Axios unknown errors', () => {
      expect(getErrorMessage(new Error('Unexpected crash'))).toBe(
        'Something went wrong. Please try again.',
      )
      expect(getErrorMessage('string error')).toBe(
        'Something went wrong. Please try again.',
      )
      expect(getErrorMessage(null)).toBe(
        'Something went wrong. Please try again.',
      )
    })
  })

  describe('toLatLng', () => {
    it('converts GeoJSON [longitude, latitude] to Leaflet [latitude, longitude]', () => {
      const restaurant = createMockRestaurant({
        location: { type: 'Point', coordinates: [67.035, 24.812] },
      })
      expect(toLatLng(restaurant)).toEqual([24.812, 67.035])
    })
  })

  describe('pinIcon & map constants', () => {
    it('exports Karachi default center coordinates', () => {
      expect(DEFAULT_CENTER).toEqual([67.03, 24.85])
    })

    it('creates ranked unselected marker with size 34', () => {
      const icon = pinIcon('5', 'ranked', false)
      expect(icon.options.iconSize).toEqual([34, 34])
      expect(icon.options.iconAnchor).toEqual([17, 17])
      expect(icon.options.html).toContain('tm-ranked')
      expect(icon.options.html).toContain('>5<')
    })

    it('creates want-to-try unselected marker with size 24', () => {
      const icon = pinIcon('', 'want', false)
      expect(icon.options.iconSize).toEqual([24, 24])
      expect(icon.options.html).toContain('tm-want')
      expect(icon.options.html).not.toContain('tm-sel')
    })

    it('creates selected marker with size 52 and selected class', () => {
      const icon = pinIcon('4', 'ranked', true)
      expect(icon.options.iconSize).toEqual([52, 52])
      expect(icon.options.html).toContain('tm-sel')
    })
  })

  describe('buildUpdatePayload', () => {
    const baseRestaurant = createMockRestaurant()

    it('returns an empty object when no fields were modified in edit mode', () => {
      const payload = buildUpdatePayload(baseRestaurant, {
        name: baseRestaurant.name,
        cuisine: baseRestaurant.cuisine,
        address: baseRestaurant.address,
        coords: [...baseRestaurant.location.coordinates],
        price: baseRestaurant.price,
        image: baseRestaurant.image,
        imagePublicId: baseRestaurant.imagePublicId,
        tags: [...baseRestaurant.tags],
        links: [...baseRestaurant.links],
        note: baseRestaurant.note,
        rating: baseRestaurant.rating ?? null,
        status: baseRestaurant.status,
        mode: 'edit',
      })

      expect(payload).toEqual({})
    })

    it('includes only changed fields and trims whitespace', () => {
      const payload = buildUpdatePayload(baseRestaurant, {
        name: '  Kolachi Spirit  ',
        cuisine: baseRestaurant.cuisine,
        address: baseRestaurant.address,
        coords: [...baseRestaurant.location.coordinates],
        price: 'expensive',
        image: baseRestaurant.image,
        imagePublicId: baseRestaurant.imagePublicId,
        tags: ['sea-view', 'bbq', 'family'],
        links: [...baseRestaurant.links],
        note: '  Updated note  ',
        rating: 4,
        status: 'been',
        mode: 'edit',
      })

      expect(payload).toEqual({
        name: 'Kolachi Spirit',
        price: 'expensive',
        tags: ['sea-view', 'bbq', 'family'],
        note: 'Updated note',
        rating: 4,
      })
    })

    it('updates location coordinates when address changes or coordinates change', () => {
      const payload = buildUpdatePayload(baseRestaurant, {
        name: baseRestaurant.name,
        cuisine: baseRestaurant.cuisine,
        address: baseRestaurant.address,
        coords: [67.08, 24.89],
        price: baseRestaurant.price,
        image: baseRestaurant.image,
        imagePublicId: baseRestaurant.imagePublicId,
        tags: [...baseRestaurant.tags],
        links: [...baseRestaurant.links],
        note: baseRestaurant.note,
        rating: baseRestaurant.rating ?? null,
        status: baseRestaurant.status,
        mode: 'edit',
      })

      expect(payload).toEqual({
        location: { coordinates: [67.08, 24.89] },
      })
    })

    it('sets status to "been" and includes rating when mode is "rank"', () => {
      const wishlistItem = createMockRestaurant({
        status: 'want_to_try',
        rating: null,
      })

      const payload = buildUpdatePayload(wishlistItem, {
        name: wishlistItem.name,
        cuisine: wishlistItem.cuisine,
        address: wishlistItem.address,
        coords: [...wishlistItem.location.coordinates],
        price: wishlistItem.price,
        image: wishlistItem.image,
        imagePublicId: wishlistItem.imagePublicId,
        tags: [...wishlistItem.tags],
        links: [...wishlistItem.links],
        note: wishlistItem.note,
        rating: 5,
        status: 'been',
        mode: 'rank',
      })

      expect(payload).toEqual({
        status: 'been',
        rating: 5,
      })
    })
  })
})
