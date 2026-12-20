import { isAccountant } from "@/services/business";
import { AddInvoiceModal } from "@/features/invoices/components/AddInvoiceModal";
import { useInvoices } from "@/hooks/useInvoices";
import { useVendors } from "@/hooks/useVendors";
import { invoiceApi } from "@/services/invoice.api";
import { Button } from "@/shared/components/atoms/Button";
import { Card } from "@/shared/components/atoms/Card";
import { EmptyState } from "@/shared/components/atoms/EmptyState";
import { Spinner } from "@/shared/components/atoms/Spinner";
import { PageHeader } from "@/shared/components/molecules/PageHeader";
import { SearchInput } from "@/shared/components/molecules/SearchInput";
import { StatusBadge } from "@/shared/components/molecules/StatusBadge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import type { InvoiceSource, InvoiceStatus } from "@/types";
import { downloadFile, formatCurrency, formatDate, toCsv } from "@/utils/formatters";
import { ChevronLeft, ChevronRight, Download, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

const ITEMS_PER_PAGE = 10;

export default function InvoicesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "all">(
    "all",
  );
  const [sourceFilter, setSourceFilter] = useState<InvoiceSource | "all">(
    "all",
  );
  const [vendorFilter, setVendorFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  const [isExporting, setIsExporting] = useState(false);

  const filters = {
    search: searchQuery || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    source: sourceFilter === "all" ? undefined : sourceFilter,
    vendor_id: vendorFilter === "all" ? undefined : vendorFilter,
  };

  const { invoices, total, loading, isSearching, refetch } = useInvoices({
    ...filters,
    page: currentPage,
    limit: ITEMS_PER_PAGE,
  });

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const rows = await invoiceApi.getAllPages(filters);
      const csv = toCsv([
        ["Invoice #", "Vendor", "GSTIN", "Invoice date", "Due date", "Subtotal", "Tax", "Total", "Currency", "Status", "Paid at", "Payment reference", "Source"],
        ...rows.map((inv) => [
          inv.invoice_number, inv.vendor?.name, inv.vendor?.gstin, inv.invoice_date, inv.due_date,
          inv.subtotal, inv.tax_total, inv.total_amount, inv.currency, inv.status,
          inv.paid_at, inv.payment_reference, inv.source,
        ]),
      ]);
      downloadFile(csv, `invoices-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv;charset=utf-8");
    } catch (err) {
      console.error("Export failed:", err);
      alert("Export failed. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const { vendors } = useVendors();

  if (!loading && !hasLoaded) setHasLoaded(true);

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const handleSaveInvoice = async () => {
    setShowAddModal(false);
    refetch();
  };

  if (!hasLoaded && loading) {
    return (
      <div className="p-8 max-w-[1400px] mx-auto flex items-center justify-center min-h-[400px]">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      <PageHeader
        title="Invoices"
        action={
          isAccountant() ? undefined : (
            <Button
              icon={<Plus size={16} />}
              onClick={() => setShowAddModal(true)}
            >
              Add invoice
            </Button>
          )
        }
      />

      <Card className="p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <SearchInput
              value={searchQuery}
              onChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
              placeholder="Search by invoice number or vendor"
              isSearching={isSearching}
            />
          </div>

          <div className="w-full md:w-48">
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val as InvoiceStatus | "all");
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All status</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="unpaid">Unpaid</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="needs_review">Needs review</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-full md:w-48">
            <Select
              value={sourceFilter}
              onValueChange={(val) => {
                setSourceFilter(val as InvoiceSource | "all");
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All sources" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All sources</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="manual">Manual</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-full md:w-48">
            <Select
              value={vendorFilter}
              onValueChange={(val) => {
                setVendorFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All vendors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All vendors</SelectItem>
                {vendors.map((vendor) => (
                  <SelectItem key={vendor.id} value={vendor.id}>
                    {vendor.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            variant="secondary"
            icon={<Download size={16} />}
            onClick={handleExport}
            disabled={isExporting || total === 0}
          >
            {isExporting ? "Exporting…" : "Export"}
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="relative">
          {loading && (
            <div className="absolute inset-0 bg-surface/60 flex items-center justify-center z-10">
              <Spinner size="md" />
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-raised border-b border-line">
                  <th className="text-left px-6 py-3 text-xs font-medium text-fg-3">
                    Invoice #
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-fg-3">
                    Vendor
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-fg-3 hidden md:table-cell">
                    Date
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-fg-3 hidden lg:table-cell">
                    Due date
                  </th>
                  <th className="text-right px-6 py-3 text-xs font-medium text-fg-3">
                    Amount
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-fg-3">
                    Status
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-fg-3 hidden sm:table-cell">
                    Source
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12">
                      <EmptyState
                        title="No invoices found"
                        description="Try adjusting your filters or add a new invoice."
                      />
                    </td>
                  </tr>
                ) : (
                  invoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="hover:bg-raised transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-4">
                        <Link
                          to={`/invoices/${invoice.id}`}
                          className="text-sm font-medium text-brand hover:text-brand-hover"
                        >
                          {invoice.invoice_number}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-sm text-fg max-w-[200px] truncate">
                        {invoice.vendor?.name || "Unknown vendor"}
                      </td>
                      <td className="px-6 py-4 text-sm text-fg-3 hidden md:table-cell">
                        {invoice.invoice_date
                          ? formatDate(invoice.invoice_date)
                          : "-"}
                      </td>
                      <td className="px-6 py-4 text-sm text-fg-3 hidden lg:table-cell">
                        {invoice.due_date ? formatDate(invoice.due_date) : "-"}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-fg text-right">
                        {formatCurrency(invoice.total_amount, invoice.currency)}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={invoice.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-fg-3 capitalize hidden sm:table-cell">
                        {invoice.source}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-line">
            <div className="text-sm text-fg-3">
              Showing {startIndex + 1} to{" "}
              {Math.min(startIndex + ITEMS_PER_PAGE, total)} of {total} invoices
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                disabled={currentPage === 1}
                className="p-2 border border-line rounded-lg text-fg-2 hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        currentPage === page
                          ? "bg-brand text-white"
                          : "text-fg-2 hover:bg-raised"
                      }`}
                    >
                      {page}
                    </button>
                  ),
                )}
              </div>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                aria-label="Next page"
                className="p-2 border border-line rounded-lg text-fg-2 hover:bg-raised disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </Card>

      {showAddModal && (
        <AddInvoiceModal
          onClose={() => setShowAddModal(false)}
          onSave={handleSaveInvoice}
        />
      )}
    </div>
  );
}
