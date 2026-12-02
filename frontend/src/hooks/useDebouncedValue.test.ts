import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDebouncedValue } from "./useDebouncedValue";

describe("useDebouncedValue", () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it("returns the initial value immediately", () => {
        const {result} = renderHook(() => useDebouncedValue("London", 400))
        expect(result.current).toBe("London")
    })

    it('updates the value only after the specified delay has passed', () => {
        const { result, rerender } = renderHook(
            ({ value, delay }) => useDebouncedValue(value, delay),
            { initialProps: { value: 'initial', delay: 400 } },
        )

        rerender({ value: 'updated', delay: 400 })
        expect(result.current).toBe('initial')

        act(() => {
            vi.advanceTimersByTime(399)
        })
        expect(result.current).toBe('initial')

        act(() => {
            vi.advanceTimersByTime(1)
        })
        expect(result.current).toBe('updated')
    })

    it('cancels pending timers on rapid consecutive updates (edge case)', () => {
        const { result, rerender } = renderHook(
            ({ value }) => useDebouncedValue(value, 300),
            { initialProps: { value: 'a' } },
        )

        rerender({ value: 'ab' })
        act(() => {
            vi.advanceTimersByTime(150)
        })

        rerender({ value: 'abc' })
        act(() => {
            vi.advanceTimersByTime(150)
        })

        expect(result.current).toBe('a')

        act(() => {
            vi.advanceTimersByTime(150)
        })
        expect(result.current).toBe('abc')
    })
})