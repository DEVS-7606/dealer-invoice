import { useState } from "react";
import { Link } from "react-router-dom";
import { authApi } from "@/services/auth.api";

const inputClass =
  "h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-3 transition-colors duration-150 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-raised";
const linkClass = "text-brand hover:text-brand-hover transition-colors duration-150";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the reset link. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-page px-6 py-10">
      <div className="w-full max-w-sm">
        <span className="block text-fg font-medium text-lg leading-none mb-10">
          Dealers Invoice
        </span>

        <h1 className="text-3xl font-medium leading-tight text-fg">Reset your password</h1>

        {sent ? (
          <p role="status" className="mt-4 text-sm text-fg-2">
            If an account uses {email}, a reset link is on its way. The link works once.
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-fg-3">
              We'll email you a link to choose a new password.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-lg border border-negative/30 bg-negative/5 px-3 py-2.5 text-sm text-negative"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-fg mb-1.5">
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
              <button
                type="submit"
                disabled={loading}
                className="h-10 w-full rounded-lg bg-brand text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-soft hover:bg-brand-hover active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
              >
                {loading ? "Sending" : "Send reset link"}
              </button>
            </form>
          </>
        )}

        <p className="mt-8 text-sm text-fg-3">
          <Link to="/login" className={linkClass}>
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
