import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { auditApi } from "@/services/audit.api";
import { Card } from "@/shared/components/atoms/Card";
import { EmptyState } from "@/shared/components/atoms/EmptyState";
import { Spinner } from "@/shared/components/atoms/Spinner";
import { PageHeader } from "@/shared/components/molecules/PageHeader";
import type { AuditItem } from "@/types";
import { History } from "lucide-react";

const VERBS: Record<string, string> = {
  "invoice.created": "added invoice",
  "invoice.updated": "edited invoice",
  "invoice.marked_paid": "marked paid invoice",
  "invoice.deleted": "deleted invoice",
  "vendor.created": "added vendor",
  "vendor.updated": "edited vendor",
  "vendor.deleted": "deleted vendor",
  "team.invited": "invited",
  "team.invite_cancelled": "cancelled an invite",
  "team.member_removed": "removed a team member",
  "team.member_joined": "joined as an accountant:",
};

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function ActivityPage() {
  const [items, setItems] = useState<AuditItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    auditApi.list().then(setItems).catch((e) => setError(e instanceof Error ? e.message : "Could not load activity"));
  }, []);

  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      <PageHeader title="Activity" />
      <Card className="p-6">
        {error ? (
          <p role="alert" className="text-sm text-negative">{error}</p>
        ) : !items ? (
          <div className="flex justify-center py-8"><Spinner size="lg" /></div>
        ) : items.length === 0 ? (
          <EmptyState icon={<History size={48} />} title="No activity yet" description="Changes to invoices, vendors and your team show up here." />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i.id} className="flex items-baseline justify-between gap-4 py-3 text-sm">
                <span className="text-fg">
                  <span className="font-medium">{i.actor}</span> {VERBS[i.action] ?? i.action}{" "}
                  {i.entity === "invoice" && i.action !== "invoice.deleted" && i.entity_id ? (
                    <Link to={`/invoices/${i.entity_id}`} className="text-brand hover:underline">{i.label}</Link>
                  ) : (
                    <span className="text-fg-2">{i.label}</span>
                  )}
                </span>
                <time dateTime={i.created_at} className="text-xs text-fg-3 shrink-0">{when(i.created_at)}</time>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
