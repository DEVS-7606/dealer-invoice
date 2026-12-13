import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { authApi } from "@/services/auth.api";
import { apiClient } from "@/services/api-client";

const inputClass =
  "h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-3 transition-colors duration-150 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-raised";
const linkClass = "text-brand hover:text-brand-hover transition-colors duration-150";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [linkFailed, setLinkFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLinkFailed(false);
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword(token, password);
      // Any session on this browser belongs to the old password
      apiClient.clearToken();
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset the password. Try again.");
      setLinkFailed(true);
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

        <h1 className="text-3xl font-medium leading-tight text-fg">Choose a new password</h1>

        {!token ? (
          <p role="alert" className="mt-4 text-sm text-fg-2">
            This reset link is incomplete.{" "}
            <Link to="/forgot-password" className={linkClass}>
              Request a new link
            </Link>
          </p>
        ) : done ? (
          <p role="status" className="mt-4 text-sm text-fg-2">
            Password updated.{" "}
            <Link to="/login" className={linkClass}>
              Sign in
            </Link>
          </p>
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="mt-6 rounded-lg border border-negative/30 bg-negative/5 px-3 py-2.5 text-sm text-negative"
              >
                {error}
                {linkFailed && (
                  <>
                    {" "}
                    <Link to="/forgot-password" className="underline underline-offset-2">
                      Request a new link
                    </Link>
                  </>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="new-password" className="block text-sm font-medium text-fg mb-1.5">
                  New password
                </label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                  minLength={8}
                  required
                  disabled={loading}
                />
                <p className="mt-1.5 text-xs text-fg-3">At least 8 characters</p>
              </div>
              <div>
                <label htmlFor="confirm-password" className="block text-sm font-medium text-fg mb-1.5">
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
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
                {loading ? "Saving" : "Save new password"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
