import { useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Check, Plus, Building2 } from "lucide-react";
import { format } from "date-fns";
import { Spinner } from "@/shared/components/atoms/Spinner";
import { Button } from "@/shared/components/atoms/Button";
import { Card, CardContent } from "@/shared/components/atoms/Card";
import { StatCard } from "@/shared/components/molecules/StatCard";
import { PageHeader } from "@/shared/components/molecules/PageHeader";
import { RecentInvoicesTable } from "@/features/dashboard/components/RecentInvoicesTable";
import { AddInvoiceModal } from "@/features/invoices/components/AddInvoiceModal";
import { useDashboard } from "@/hooks/useDashboard";
import { useInvoices } from "@/hooks/useInvoices";
import { formatCurrency } from "@/utils/formatters";
import { useAuth } from "@/hooks/useAuth";

const FORWARDING_EMAIL = "invoices@yourdomain.com";

export default function DashboardPage() {
  const [copied, setCopied] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const {
    stats,
    loading: statsLoading,
    error: statsError,
    refetch: refetchStats,
  } = useDashboard();
  const {
    invoices,
    loading: invoicesLoading,
    refetch: refetchInvoices,
  } = useInvoices({ limit: 5 });
  const { user } = useAuth();

  const loading = statsLoading || invoicesLoading;

  const handleCopy = () => {
    const email = user?.forwarding_email || FORWARDING_EMAIL;
    navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveInvoice = async () => {
    setShowAddModal(false);
    refetchInvoices();
    refetchStats();
  };

  if (loading) {
    return (
      <div className="p-8 max-w-[1400px] mx-auto flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" />
          <p className="text-fg-3 text-sm">Loading dashboard</p>
        </div>
      </div>
    );
  }

  if (statsError) {
    return (
      <div className="p-8 max-w-[1400px] mx-auto">
        <div
          role="alert"
          className="rounded-lg border border-negative/30 bg-negative/5 p-4"
        >
          <p className="text-negative text-sm">
            Could not load the dashboard: {statsError}
          </p>
          <button
            onClick={refetchStats}
            className="mt-2 text-sm text-negative underline underline-offset-2 hover:no-underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const forwardingEmail = user?.forwarding_email || FORWARDING_EMAIL;

  // Status counts come from the stats over all invoices, not the 5 on screen.
  const totalInvoices = stats?.total_invoices ?? 0;
  const paidCount = stats?.paid_count ?? 0;
  const unpaidCount = stats?.unpaid_count ?? 0;
  const overdueCount = stats?.overdue_count ?? 0;
  const reviewCount = Math.max(
    totalInvoices - paidCount - unpaidCount - overdueCount,
    0,
  );
  const statusRows = [
    { label: "Paid", count: paidCount, dot: "bg-st-paid" },
    { label: "Unpaid", count: unpaidCount, dot: "bg-st-unpaid" },
    { label: "Overdue", count: overdueCount, dot: "bg-st-overdue" },
    { label: "Needs review", count: reviewCount, dot: "bg-st-review" },
  ];

  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      <PageHeader
        title="Dashboard"
        subtitle={format(new Date(), "MMMM yyyy")}
        action={
          <div className="flex gap-2">
            <Link to="/vendors">
              <Button variant="secondary" icon={<Building2 size={16} strokeWidth={1.5} />}>
                Add vendor
              </Button>
            </Link>
            <Button
              icon={<Plus size={16} strokeWidth={1.5} />}
              onClick={() => setShowAddModal(true)}
            >
              Add invoice
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total invoices"
          value={totalInvoices}
          subtitle="All time"
        />
        <StatCard
          title="Unpaid amount"
          value={formatCurrency(stats?.unpaid_amount ?? 0)}
          subtitle={`${unpaidCount} unpaid invoices`}
        />
        <StatCard
          title="Overdue amount"
          value={formatCurrency(stats?.overdue_amount ?? 0)}
          subtitle={`${overdueCount} overdue invoices`}
        />
        <StatCard
          title="Paid this month"
          value={formatCurrency(stats?.paid_this_month ?? 0)}
          subtitle={`${paidCount} paid in total`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <RecentInvoicesTable invoices={invoices} />
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent>
              <h2 className="text-base font-medium text-fg">Get started</h2>
              <p className="mt-1 text-sm text-fg-3 mb-5">
                Forward invoices to your own address
              </p>

              <div className="flex items-center gap-2 bg-raised border border-line rounded-lg pl-3 pr-1 h-10 mb-6">
                <span className="text-sm text-fg flex-1 truncate font-mono">
                  {forwardingEmail}
                </span>
                <button
                  onClick={handleCopy}
                  aria-label={copied ? "Copied" : "Copy email address"}
                  className="shrink-0 h-8 w-8 flex items-center justify-center rounded-md text-fg-3 hover:text-fg hover:bg-surface transition-colors duration-150"
                >
                  {copied ? (
                    <Check size={14} strokeWidth={1.5} className="text-st-paid" />
                  ) : (
                    <Copy size={14} strokeWidth={1.5} />
                  )}
                </button>
              </div>

              <ol className="space-y-4">
                {[
                  {
                    title: "Forward invoice email",
                    desc: "Forward any supplier invoice email to your address",
                  },
                  {
                    title: "Wait for processing",
                    desc: "The system extracts the data automatically, in under 60 seconds",
                  },
                  {
                    title: "Review in dashboard",
                    desc: "Verify the extracted data and manage payment status",
                  },
                ].map((step, i) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="font-mono text-xs text-fg-3 pt-0.5 w-5 shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-fg">
                        {step.title}
                      </div>
                      <div className="text-sm text-fg-3 mt-0.5">
                        {step.desc}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h2 className="text-base font-medium text-fg mb-4">
                Invoice status
              </h2>
              <ul className="divide-y divide-line">
                {statusRows.map(({ label, count, dot }) => (
                  <li
                    key={label}
                    className="flex items-center justify-between h-10"
                  >
                    <span className="flex items-center gap-2 text-sm text-fg-2">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${dot}`}
                        aria-hidden="true"
                      />
                      {label}
                    </span>
                    <span className="text-sm text-fg">{count}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      {showAddModal && (
        <AddInvoiceModal
          onClose={() => setShowAddModal(false)}
          onSave={handleSaveInvoice}
        />
      )}
    </div>
  );
}
