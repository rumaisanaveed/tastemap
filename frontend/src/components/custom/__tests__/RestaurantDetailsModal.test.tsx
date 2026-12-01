import { useRestaurants } from "@/context/RestaurantContext";
import { mockRankedRestaurant, mockWishlistRestaurant } from "@/test/test-utils";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RestaurantDetailsModal from "../RestaurantDetailsModal";

vi.mock("@/context/RestaurantContext", () => ({
    useRestaurants : vi.fn()
}))

describe("RestaurantDetailsModal", () => {
    const mockCloseDetails = vi.fn()
    const mockOpenForm = vi.fn()
    const mockHandleDeleteRestaurant = vi.fn()

    beforeEach(() => {
        vi.clearAllMocks()
    })

    it("renders details of ranked restaurant without showing 'Mark as ranked' button", async() => {
        const user = userEvent.setup()

        vi.mocked(useRestaurants).mockReturnValue({
            details: mockRankedRestaurant,
            closeDetails: mockCloseDetails,
            openForm: mockOpenForm,
            handleDeleteRestaurant: mockHandleDeleteRestaurant,
        } as unknown as ReturnType<typeof useRestaurants>)

        render(<RestaurantDetailsModal />)
        expect(screen.getByText('Ranked')).toBeInTheDocument()
        expect(
        screen.getByRole('heading', { name: 'Kolachi' }),
        ).toBeInTheDocument()
        expect(screen.getByLabelText('Rating 5 out of 5')).toBeInTheDocument()
        expect(screen.getByText('Pakistani')).toBeInTheDocument()
        expect(screen.getByText('Moderate')).toBeInTheDocument()
        expect(screen.getByText('Do Darya, DHA Phase 8, Karachi')).toBeInTheDocument()
        expect(screen.getByText('Best karahi in town')).toBeInTheDocument()
        expect(screen.getByText('sea-view')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /kolachi.com.pk/i })).toHaveAttribute(
        'href',
        'https://kolachi.com.pk',
        )

        // mark as ranked, edit & del btns
        expect(
        screen.queryByRole('button', { name: /mark as ranked/i }),
        ).not.toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: /edit/i }))
        expect(mockOpenForm).toHaveBeenCalledWith('edit', mockRankedRestaurant)

        await user.click(screen.getByRole('button', { name: /delete/i }))
        expect(mockHandleDeleteRestaurant).toHaveBeenCalledWith('rest-1')
    })

    it('shows "Mark as ranked" btn and fallback placeholder image for want to try restaurant', async () => {
        const user = userEvent.setup()
        vi.mocked(useRestaurants).mockReturnValue({
            details: mockWishlistRestaurant,
            closeDetails: mockCloseDetails,
            openForm: mockOpenForm,
            handleDeleteRestaurant: mockHandleDeleteRestaurant,
        } as unknown as ReturnType<typeof useRestaurants>)

        render(<RestaurantDetailsModal />)

        expect(screen.getByText('Want to try')).toBeInTheDocument()
        expect(
            screen.getByRole('img', { name: 'Xanders, no image yet' }),
        ).toBeInTheDocument()

        const rankBtn = screen.getByRole('button', { name: /mark as ranked/i })
        await user.click(rankBtn)
        expect(mockOpenForm).toHaveBeenCalledWith('rank', mockWishlistRestaurant)
    })
})