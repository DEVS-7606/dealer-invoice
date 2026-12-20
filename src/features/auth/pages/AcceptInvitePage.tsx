import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiClient } from "@/services/api-client";
import { clearPendingInvite, setActiveBusinessId, setPendingInvite } from "@/services/business";
import { teamApi } from "@/services/team.api";
import { Spinner } from "@/shared/components/atoms/Spinner";

export default function AcceptInvitePage() {
  const token = useSearchParams()[0].get("token");
  const signedIn = apiClient.getToken() !== null;
  const [error, setError] = useState<string | null>(token ? null : "This invite link is incomplete.");

  useEffect(() => {
    if (!token) return;
    if (!signedIn) {
      // Kept so the invite is accepted right after sign-in or sign-up
      setPendingInvite(token);
      return;
    }
    teamApi
      .accept(token)
      .then(({ owner_id }) => {
        clearPendingInvite();
        setActiveBusinessId(owner_id);
        window.location.assign("/dashboard");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not accept the invite"));
  }, [token, signedIn]);

  return (
    <div className="min-h-screen bg-page flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-surface border border-line rounded-xl p-8 text-center">
        <h1 className="text-lg font-medium text-fg mb-3">Join a business</h1>
        {error ? (
          <>
            <p className="text-sm text-negative mb-4">{error}</p>
            <Link to="/dashboard" className="text-sm text-brand hover:underline">Go to the dashboard</Link>
          </>
        ) : signedIn ? (
          <div className="flex justify-center"><Spinner size="lg" /></div>
        ) : (
          <>
            <p className="text-sm text-fg-2 mb-5">
              Sign in, or create an account, with the email address this invite was sent to.
            </p>
            <div className="flex gap-3 justify-center">
              <Link to="/login" className="text-sm text-brand hover:underline">Sign in</Link>
              <Link to="/signup" className="text-sm text-brand hover:underline">Create account</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
