import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoiceApi } from "@/services/invoice.api";
import type { InvoiceFilters } from "@/types";
import { useInvoices } from "./useInvoices";

const getAll = () => vi.spyOn(invoiceApi, "getAll");
const page = (n: number) => ({ invoices: Array.from({ length: n }, () => ({})), total: n }) as never;

beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => vi.useRealTimers());

describe("useInvoices", () => {
  it("loads invoices and reports the total", async () => {
    getAll().mockResolvedValue(page(3));
    const { result } = renderHook(() => useInvoices());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.invoices).toHaveLength(3);
    expect(result.current.total).toBe(3);
    expect(result.current.error).toBeNull();
  });

  it("surfaces the API error message", async () => {
    getAll().mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useInvoices());
    await waitFor(() => expect(result.current.error).toBe("boom"));
    expect(result.current.loading).toBe(false);
  });

  it("refetches when a filter changes", async () => {
    const spy = getAll().mockResolvedValue(page(1));
    const { result, rerender } = renderHook(({ f }) => useInvoices(f), {
      initialProps: { f: {} as InvoiceFilters },
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender({ f: { status: "paid" } as InvoiceFilters });
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
    expect(spy.mock.lastCall?.[0]).toMatchObject({ status: "paid" });
  });

  describe("search", () => {
    const setup = async () => {
      const spy = getAll().mockResolvedValue(page(1));
      vi.useFakeTimers();
      const hook = renderHook(({ f }) => useInvoices(f), {
        initialProps: { f: {} as InvoiceFilters },
      });
      await act(() => vi.advanceTimersByTimeAsync(0));
      return { spy, ...hook };
    };

    it("waits 400ms before searching", async () => {
      const { spy, result, rerender } = await setup();
      rerender({ f: { search: "acme" } });
      expect(result.current.isSearching).toBe(true);
      await act(() => vi.advanceTimersByTimeAsync(399));
      expect(spy).toHaveBeenCalledTimes(1);
      await act(() => vi.advanceTimersByTimeAsync(1));
      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy.mock.lastCall?.[0]).toMatchObject({ search: "acme" });
      expect(result.current.isSearching).toBe(false);
    });

    it("ignores a single character", async () => {
      const { spy, result, rerender } = await setup();
      rerender({ f: { search: "a" } });
      await act(() => vi.advanceTimersByTimeAsync(1000));
      expect(spy).toHaveBeenCalledTimes(1);
      expect(result.current.isSearching).toBe(false);
    });

    it("searches only for the last thing typed", async () => {
      const { spy, rerender } = await setup();
      rerender({ f: { search: "ac" } });
      await act(() => vi.advanceTimersByTimeAsync(300));
      rerender({ f: { search: "acme" } });
      await act(() => vi.advanceTimersByTimeAsync(400));
      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy.mock.lastCall?.[0]).toMatchObject({ search: "acme" });
    });
  });
});
