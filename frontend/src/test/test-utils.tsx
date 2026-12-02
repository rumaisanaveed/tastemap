import { User } from "@/context/AuthContext";
import { Restaurant } from "@/types/restaurant";

export const mockUser: User = {
  id: 'user-1',
  name: 'Test User',
  email: 'test@example.com',
  isEmailVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
}

export const createMockRestaurant = (overrides: Partial<Restaurant> = {}): Restaurant => ({
  _id: 'rest-1',
  userId: 'user-1',
  name: 'Kolachi',
  cuisine: 'Pakistani',
  address: 'Do Darya, DHA Phase 8, Karachi',
  location: {
    type: 'Point',
    coordinates: [67.03, 24.85], // [lng, lat]
  },
  price: 'moderate',
  image: 'https://example.com/kolachi.jpg',
  imagePublicId: 'tastemap/kolachi',
  status: 'been',
  rating: 5,
  tags: ['sea-view', 'bbq'],
  links: ['https://kolachi.com.pk'],
  note: 'Best karahi in town',
  createdAt: '2026-05-01T10:00:00.000Z',
  updatedAt: '2026-05-01T10:00:00.000Z',
  ...overrides,
})

export const mockRankedRestaurant = createMockRestaurant()

export const mockWishlistRestaurant = createMockRestaurant({
  _id: 'rest-2',
  name: 'Xanders',
  cuisine: 'Continental',
  address: 'Tipu Sultan Road, Karachi',
  location: {
    type: 'Point',
    coordinates: [67.07, 24.87],
  },
  price: 'expensive',
  image: '',
  imagePublicId: '',
  status: 'want_to_try',
  rating: null,
  tags: ['brunch', 'cafe'],
  links: [],
  note: '',
})