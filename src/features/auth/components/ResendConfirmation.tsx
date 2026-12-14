import { useState } from "react";
import { authApi } from "@/services/auth.api";

export function ResendConfirmation({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const resend = async () => {
    setState("sending");
    try {
      await authApi.resendConfirmation(email);
      setState("sent");
    } catch {
      setState("failed");
    }
  };

  if (state === "sent") {
    return (
      <p role="status" className="text-sm text-fg-2">
        Sent. It can take a few minutes, so check your spam folder too.
      </p>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={resend}
        disabled={state === "sending"}
        className="text-sm text-brand hover:text-brand-hover transition-colors duration-150 disabled:opacity-50"
      >
        {state === "sending" ? "Sending" : "Resend confirmation email"}
      </button>
      {state === "failed" && (
        <p role="alert" className="mt-1 text-sm text-negative">
          Could not send the email. Try again in a minute.
        </p>
      )}
    </div>
  );
}
