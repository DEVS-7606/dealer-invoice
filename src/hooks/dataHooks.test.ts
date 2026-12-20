import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "@/services/api-client";
import { authApi } from "@/services/auth.api";
import { invoiceApi } from "@/services/invoice.api";
import { vendorApi } from "@/services/vendor.api";
import { useAuth } from "./useAuth";
import { useDashboard } from "./useDashboard";
import { useInvoiceDetail } from "./useInvoiceDetail";
import { useVendors } from "./useVendors";

beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));

describe("useVendors", () => {
  it("loads vendors", async () => {
    vi.spyOn(vendorApi, "getAll").mockResolvedValue([{ id: "v1" }] as never);
    const { result } = renderHook(() => useVendors());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.vendors).toHaveLength(1);
  });

  it("reports a failure", async () => {
    vi.spyOn(vendorApi, "getAll").mockRejectedValue(new Error("nope"));
    const { result } = renderHook(() => useVendors());
    await waitFor(() => expect(result.current.error).toBe("nope"));
  });
});

describe("useDashboard", () => {
  it("loads stats", async () => {
    vi.spyOn(invoiceApi, "getStats").mockResolvedValue({ total: 5 } as never);
    const { result } = renderHook(() => useDashboard());
    await waitFor(() => expect(result.current.stats).toEqual({ total: 5 }));
  });

  it("reports a failure", async () => {
    vi.spyOn(invoiceApi, "getStats").mockRejectedValue(new Error("down"));
    const { result } = renderHook(() => useDashboard());
    await waitFor(() => expect(result.current.error).toBe("down"));
    expect(result.current.stats).toBeNull();
  });
});

describe("useInvoiceDetail", () => {
  it("does not call the API without an id", async () => {
    const spy = vi.spyOn(invoiceApi, "getById");
    const { result } = renderHook(() => useInvoiceDetail(undefined));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(spy).not.toHaveBeenCalled();
  });

  it("loads the invoice for an id", async () => {
    vi.spyOn(invoiceApi, "getById").mockResolvedValue({ id: "i1" } as never);
    const { result } = renderHook(() => useInvoiceDetail("i1"));
    await waitFor(() => expect(result.current.invoice).toEqual({ id: "i1" }));
  });
});

describe("useAuth", () => {
  it("is signed out without a stored token", async () => {
    vi.spyOn(apiClient, "getToken").mockReturnValue(null);
    const spy = vi.spyOn(authApi, "getSession");
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it("restores the user from a valid session", async () => {
    vi.spyOn(apiClient, "getToken").mockReturnValue("t");
    vi.spyOn(authApi, "getSession").mockResolvedValue({ user: { id: "u1" } } as never);
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.user).toEqual({ id: "u1" }));
  });

  it("falls back to signed out when the session is rejected", async () => {
    vi.spyOn(apiClient, "getToken").mockReturnValue("t");
    vi.spyOn(authApi, "getSession").mockRejectedValue(new Error("expired"));
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
  });
});
