import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ResendConfirmation } from "@/features/auth/components/ResendConfirmation";

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [terms, setTerms] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const navigate = useNavigate();
  const { signUp } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);

    try {
      const result = await signUp(email, password, {
        business_name: businessName,
        username: email.split("@")[0],
      });
      // No session yet when the account must confirm its email first
      if (result.token) navigate("/dashboard");
      else setCheckEmail(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create account");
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
            Keep supplier invoices and payments in one place
          </h2>

          <ol className="mt-10 space-y-4">
            {[
              {
                title: "Forward the invoice email",
                desc: "Each account gets its own forwarding address",
              },
              {
                title: "Let it extract the data",
                desc: "Vendor, amounts and due dates are read from the email",
              },
              {
                title: "Review and track payment",
                desc: "Check the result, then mark invoices as paid",
              },
            ].map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="text-sm text-rail-fg-3">{i + 1}</span>
                <div>
                  <p className="text-sm text-rail-fg">{step.title}</p>
                  <p className="mt-0.5 text-sm text-rail-fg-3">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <p className="text-rail-fg-3 text-xs">© 2026 Dealers Invoice</p>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <span className="md:hidden block text-fg font-medium text-lg leading-none mb-10">
            Dealers Invoice
          </span>

          {checkEmail ? (
            <>
              <h1 className="text-3xl font-medium leading-tight text-fg">
                Check your email
              </h1>
              <p role="status" className="mt-4 text-sm text-fg-2">
                We sent a confirmation link to {email}. Open it to finish
                creating your account, then sign in.
              </p>
              <div className="mt-6">
                <ResendConfirmation email={email} />
              </div>
              <p className="mt-8 text-sm text-fg-3">
                <Link
                  to="/login"
                  className="text-brand hover:text-brand-hover transition-colors duration-150"
                >
                  Go to sign in
                </Link>
              </p>
            </>
          ) : (
            <>
            <h1 className="text-3xl font-medium leading-tight text-fg">
              Create your account
            </h1>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-lg border border-negative/30 bg-negative/5 px-3 py-2.5 text-sm text-negative"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div>
                <label htmlFor="business-name" className="block text-sm font-medium text-fg mb-1.5">
                  Business name
                </label>
                <input
                  id="business-name"
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Acme Pvt Ltd"
                  className={inputClass}
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-fg mb-1.5">
                  Work email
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
                <label htmlFor="password" className="block text-sm font-medium text-fg mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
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
                    {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirm-password" className="block text-sm font-medium text-fg mb-1.5">
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    id="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`${inputClass} pr-10`}
                    required
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-3 hover:text-fg transition-colors duration-150"
                    disabled={loading}
                  >
                    {showConfirm ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={terms}
                  onChange={(e) => setTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-line-strong accent-brand"
                  required
                  disabled={loading}
                />
                <span className="text-sm text-fg-2 font-normal">
                  I agree to the{" "}
                  <a href="#" className="text-brand hover:text-brand-hover transition-colors duration-150">
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a href="#" className="text-brand hover:text-brand-hover transition-colors duration-150">
                    Privacy policy
                  </a>
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 h-10 w-full rounded-lg bg-brand text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-soft hover:bg-brand-hover active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
              >
                {loading ? "Creating account" : "Create account"}
              </button>
            </form>

            <p className="mt-8 text-sm text-fg-3">
              Already have an account?{" "}
              <Link
                to="/login"
                className="text-brand hover:text-brand-hover transition-colors duration-150"
              >
                Sign in
              </Link>
            </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
