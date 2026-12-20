import { getActiveBusinessId, setActiveBusinessId } from "@/services/business";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3002/api";

export class ApiError extends Error {
  readonly status: number;
  /** Server's error code, e.g. EMAIL_NOT_CONFIRMED */
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
  get isNotFound() {
    return this.status === 404;
  }
  get isValidationError() {
    return this.status === 422;
  }
  get isServerError() {
    return this.status >= 500;
  }
}

const TOKEN = "auth_token";
const REFRESH = "refresh_token";
// A 401 from these means wrong input, not an expired session
const NO_REFRESH = ["/auth/login", "/auth/signup", "/auth/refresh", "/auth/forgot-password", "/auth/reset-password", "/auth/resend-confirmation"];

class ApiClient {
  private baseUrl: string;
  private refreshing: Promise<boolean> | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN) ?? sessionStorage.getItem(TOKEN);
  }

  /** remember: keep the session after the browser closes (localStorage) or not (sessionStorage) */
  setSession(token: string, refreshToken: string, remember = true): void {
    this.clearToken();
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(TOKEN, token);
    if (refreshToken) storage.setItem(REFRESH, refreshToken);
  }

  clearToken(): void {
    setActiveBusinessId(null);
    for (const storage of [localStorage, sessionStorage]) {
      storage.removeItem(TOKEN);
      storage.removeItem(REFRESH);
    }
  }

  /** Swaps the refresh token for a new session; parallel 401s share one call */
  private refresh(): Promise<boolean> {
    const storage = localStorage.getItem(REFRESH) ? localStorage : sessionStorage;
    const refreshToken = storage.getItem(REFRESH);
    if (!refreshToken) return Promise.resolve(false);

    this.refreshing ??= fetch(`${this.baseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
      .then(async (response) => {
        if (!response.ok) {
          this.clearToken();
          return false;
        }
        const { data } = await response.json();
        storage.setItem(TOKEN, data.token);
        storage.setItem(REFRESH, data.refresh_token);
        return true;
      })
      .catch(() => false)
      .finally(() => {
        this.refreshing = null;
      });
    return this.refreshing;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retried = false,
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    const business = getActiveBusinessId();
    if (business) headers["X-Business-Id"] = business;

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (
      response.status === 401 &&
      !retried &&
      !NO_REFRESH.some((path) => endpoint.startsWith(path)) &&
      (await this.refresh())
    ) {
      return this.request<T>(endpoint, options, true);
    }

    if (!response.ok) {
      const errorBody = await response
        .json()
        .catch(() => ({ message: response.statusText }));
      if (errorBody.error === "BUSINESS_ACCESS_REVOKED") {
        // The owner removed this person: fall back to their own business
        setActiveBusinessId(null);
        window.location.assign("/dashboard");
      }
      throw new ApiError(
        response.status,
        errorBody.message || `Request failed with status ${response.status}`,
        errorBody.error,
      );
    }

    const json = await response.json();
    return json.data as T;
  }

  async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    const url = params
      ? `${endpoint}?${new URLSearchParams(params).toString()}`
      : endpoint;

    return this.request<T>(url, { method: "GET" });
  }

  async post<T>(endpoint: string, body: Record<string, unknown>): Promise<T> {
    return this.request<T>(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  async patch<T>(endpoint: string, body: Record<string, unknown>): Promise<T> {
    return this.request<T>(endpoint, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: "DELETE" });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
