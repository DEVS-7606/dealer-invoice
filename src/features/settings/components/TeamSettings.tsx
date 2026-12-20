import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Trash2 } from "lucide-react";
import { teamApi } from "@/services/team.api";
import { Button } from "@/shared/components/atoms/Button";
import { Input } from "@/shared/components/atoms/Input";
import { formatDate } from "@/utils/formatters";
import type { InviteResult, TeamOverview } from "@/types";

export function TeamSettings() {
  const [team, setTeam] = useState<TeamOverview | null>(null);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<InviteResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    teamApi.getTeam().then(setTeam).catch((e) => setError(e instanceof Error ? e.message : "Could not load the team"));
  }, []);
  useEffect(load, [load]);

  const act = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  };

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    setSent(null);
    try {
      setSent(await teamApi.invite(email));
      setEmail("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the invite");
    } finally {
      setSending(false);
    }
  };

  const copy = () => {
    if (!sent) return;
    navigator.clipboard.writeText(sent.link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-surface border border-line rounded-xl p-6 space-y-6">
      <div>
        <h2 className="text-lg font-medium text-fg mb-1">Team</h2>
        <p className="text-sm text-fg-2">
          Accountants can view your invoices, vendors and what you owe, and mark invoices paid. They can't add, edit or delete anything else.
        </p>
      </div>

      <form onSubmit={invite} className="flex gap-3 items-end">
        <div className="flex-1">
          <Input label="Invite an accountant" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="accountant@example.com" />
        </div>
        <Button type="submit" disabled={sending}>{sending ? "Sending…" : "Send invite"}</Button>
      </form>

      {error && <p role="alert" className="text-sm text-negative">{error}</p>}

      {sent && (
        <div className="rounded-lg border border-line bg-raised p-4 text-sm">
          <p className="text-fg mb-2">
            {sent.email_sent ? `Invite sent to ${sent.email}.` : `Email couldn't be sent. Share this link with ${sent.email} yourself.`}
          </p>
          <div className="flex gap-2 items-center">
            <code className="flex-1 truncate text-xs text-fg-2">{sent.link}</code>
            <Button type="button" variant="secondary" size="sm" icon={copied ? <Check size={14} /> : <Copy size={14} />} onClick={copy}>
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      )}

      {team && team.members.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-fg mb-2">Members</h3>
          <ul className="divide-y divide-line">
            {team.members.map((m) => (
              <li key={m.user_id} className="flex items-center justify-between py-2 text-sm">
                <span className="text-fg">{m.email || m.username}<span className="text-fg-3"> · accountant</span></span>
                <button
                  aria-label={`Remove ${m.email}`}
                  className="p-2 text-fg-3 hover:text-st-overdue"
                  onClick={() => confirm(`Remove ${m.email}?`) && act(() => teamApi.removeMember(m.user_id))}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {team && team.invites.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-fg mb-2">Pending invites</h3>
          <ul className="divide-y divide-line">
            {team.invites.map((i) => (
              <li key={i.id} className="flex items-center justify-between py-2 text-sm">
                <span className="text-fg">{i.email}<span className="text-fg-3"> · expires {formatDate(i.expires_at)}</span></span>
                <button aria-label={`Cancel invite for ${i.email}`} className="p-2 text-fg-3 hover:text-st-overdue" onClick={() => act(() => teamApi.revokeInvite(i.id))}>
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
