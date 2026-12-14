import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/services/api-client";
import { ResendConfirmation } from "@/features/auth/components/ResendConfirmation";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { signIn } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setUnconfirmed(false);
    setLoading(true);

    try {
      await signIn(email, password, rememberMe);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in");
      setUnconfirmed(err instanceof ApiError && err.code === "EMAIL_NOT_CONFIRMED");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-3 transition-colors duration-150 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-raised";

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-page">
      {/* Product panel */}
      <div className="hidden md:flex flex-col justify-between bg-rail px-12 py-10">
        <span className="text-rail-fg font-medium text-lg leading-none">
          Dealers Invoice
        </span>

        <div className="max-w-md">
          <h2 className="text-rail-fg text-4xl font-medium leading-tight tracking-[-0.02em]">
            Supplier invoices, read and tracked from your inbox
          </h2>
          <p className="mt-4 text-rail-fg-2 text-base leading-relaxed">
            Forward supplier emails to your own address. Dealers Invoice
            extracts the invoice data, tracks payments and flags what is
            overdue.
          </p>

          {/* What the product produces: one extracted invoice */}
          <div
            className="mt-10 rounded-2xl border border-rail-line bg-rail-raised p-5"
            aria-hidden="true"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-rail-fg">Sharma Auto Parts</p>
                <p className="mt-1 font-mono text-xs text-rail-fg-3">
                  INV-2041
                </p>
              </div>
              <span className="inline-flex items-center gap-2 text-sm text-rail-fg-2">
                <span className="h-1.5 w-1.5 rounded-full bg-st-unpaid" />
                Unpaid
              </span>
            </div>
            <div className="mt-6 flex items-end justify-between border-t border-rail-line pt-4">
              <div>
                <p className="text-xs text-rail-fg-3">Due 12 Dec 2026</p>
                <p className="mt-1 text-2xl font-medium leading-none text-rail-fg">
                  ₹48,210.00
                </p>
              </div>
              <p className="text-xs text-rail-fg-3">Extracted from email</p>
            </div>
          </div>
        </div>

        <p className="text-rail-fg-3 text-xs">© 2026 Dealers Invoice</p>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <span className="md:hidden block text-fg font-medium text-lg leading-none mb-10">
            Dealers Invoice
          </span>

          <h1 className="text-3xl font-medium leading-tight text-fg">
            Sign in
          </h1>

          {searchParams.has("confirmed") && !error && (
            <p
              role="status"
              className="mt-6 rounded-lg border border-line bg-raised px-3 py-2.5 text-sm text-fg-2"
            >
              Email confirmed. Sign in to continue.
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-negative/30 bg-negative/5 px-3 py-2.5 text-sm text-negative"
            >
              {error}
              {unconfirmed && (
                <div className="mt-2">
                  <ResendConfirmation email={email} />
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-fg mb-1.5"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@business.com"
                className={inputClass}
                required
                disabled={loading}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-fg mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-10`}
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-3 hover:text-fg transition-colors duration-150"
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff size={16} strokeWidth={1.5} />
                  ) : (
                    <Eye size={16} strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-line-strong accent-brand"
                  disabled={loading}
                />
                <span className="text-sm text-fg-2 font-normal">
                  Remember me
                </span>
              </label>
              <Link
                to="/forgot-password"
                className="text-sm text-brand hover:text-brand-hover transition-colors duration-150"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-lg bg-brand text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-soft hover:bg-brand-hover active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              {loading ? "Signing in" : "Sign in"}
            </button>
          </form>

          <p className="mt-8 text-sm text-fg-3">
            No account yet?{" "}
            <Link
              to="/signup"
              className="text-brand hover:text-brand-hover transition-colors duration-150"
            >
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
