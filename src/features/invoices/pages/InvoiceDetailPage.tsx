import { AddInvoiceModal } from "@/features/invoices/components/AddInvoiceModal";
import { useInvoiceDetail } from "@/hooks/useInvoiceDetail";
import { invoiceApi } from "@/services/invoice.api";
import { Button } from "@/shared/components/atoms/Button";
import { Card, CardContent } from "@/shared/components/atoms/Card";
import { EmptyState } from "@/shared/components/atoms/EmptyState";
import { Input } from "@/shared/components/atoms/Input";
import { Modal } from "@/shared/components/atoms/Modal";
import { Spinner } from "@/shared/components/atoms/Spinner";
import { StatusBadge } from "@/shared/components/molecules/StatusBadge";
import { formatCurrency, formatDate } from "@/utils/formatters";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle,
  Download,
  Edit,
  FileText,
  Mail,
  MapPin,
  Phone,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

const isNumeric = (cell = "") => /^[\s₹$€£%.,()+\-\d]+$/.test(cell) && /\d/.test(cell);

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { invoice, loading, error, refetch } = useInvoiceDetail(id);
  const [showEditModal, setShowEditModal] = useState(false);
  const [payment, setPayment] = useState<{ date: string; reference: string } | null>(null);
  const [isSavingPayment, setIsSavingPayment] = useState(false);

  const handleDelete = async () => {
    if (!id || !confirm("Are you sure you want to delete this invoice?"))
      return;
    try {
      await invoiceApi.remove(id);
      navigate("/invoices");
    } catch (err) {
      console.error("Failed to delete invoice:", err);
    }
  };

  const handleMarkPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !payment) return;
    setIsSavingPayment(true);
    try {
      await invoiceApi.update(id, {
        status: "paid",
        paid_at: new Date(`${payment.date}T00:00:00`).toISOString(),
        ...(payment.reference.trim() && { payment_reference: payment.reference.trim() }),
      });
      setPayment(null);
      refetch();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to mark as paid");
    } finally {
      setIsSavingPayment(false);
    }
  };

  const handleNotDuplicate = async () => {
    if (!id) return;
    try {
      await invoiceApi.update(id, { duplicate_status: "ignored" });
      refetch();
    } catch (err) {
      console.error("Failed to update duplicate status:", err);
    }
  };

  // Show the product table as printed on the invoice (vendor-specific columns, from
  // Gemini) when we have it; otherwise the saved line items.
  const printed = invoice?.extracted_fields?.table as
    | { columns: string[]; rows: string[][] }
    | undefined;
  const products = printed?.columns?.length
    ? printed
    : {
        columns: ["#", "Description", "Qty", "Rate", "Amount"],
        rows: (invoice?.items ?? []).map((item, index) => [
          String(index + 1),
          item.description,
          String(item.quantity),
          formatCurrency(Number(item.unit_price)),
          formatCurrency(Number(item.amount)),
        ]),
      };

  if (loading) {
    return (
      <div className="p-8 max-w-[1400px] mx-auto flex items-center justify-center min-h-[400px]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="p-8 max-w-[1400px] mx-auto">
        <Card className="p-12">
          <EmptyState
            icon={<FileText size={48} />}
            title="Invoice not found"
            description={
              error || "The invoice you're looking for doesn't exist."
            }
          />
          <div className="text-center mt-6">
            <Link to="/invoices">
              <Button icon={<ArrowLeft size={16} />}>Back to Invoices</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      <div className="mb-6">
        <Link
          to="/invoices"
          className="inline-flex items-center gap-2 text-sm text-fg-2 hover:text-fg mb-4"
        >
          <ArrowLeft size={16} />
          Back to Invoices
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-medium text-fg mb-2">
              Invoice {invoice.invoice_number}
            </h1>
            <div className="flex items-center gap-3">
              <StatusBadge status={invoice.status} />
              <span className="text-sm text-fg-3 capitalize">
                Source: {invoice.source}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {invoice.file_url && (
              // Supabase Storage serves the file as an attachment with ?download
              <a href={`${invoice.file_url}?download=`}>
                <Button variant="secondary" icon={<Download size={16} />}>
                  Download
                </Button>
              </a>
            )}
            <Button
              variant="secondary"
              icon={<Edit size={16} />}
              onClick={() => setShowEditModal(true)}
            >
              Edit
            </Button>
            <Button
              variant="danger"
              icon={<Trash2 size={16} />}
              onClick={handleDelete}
            >
              Delete
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent>
              <h2 className="text-lg font-medium text-fg mb-6">
                Invoice details
              </h2>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <div className="text-xs text-fg-3 mb-1">
                    Invoice number
                  </div>
                  <div className="text-sm font-medium text-fg">
                    {invoice.invoice_number}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-fg-3 mb-1">Invoice date</div>
                  <div className="text-sm font-medium text-fg flex items-center gap-2">
                    <Calendar size={14} className="text-fg-3" />
                    {invoice.invoice_date
                      ? formatDate(invoice.invoice_date)
                      : "-"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-fg-3 mb-1">Due date</div>
                  <div className="text-sm font-medium text-fg flex items-center gap-2">
                    <Calendar size={14} className="text-fg-3" />
                    {invoice.due_date ? formatDate(invoice.due_date) : "-"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-fg-3 mb-1">Currency</div>
                  <div className="text-sm font-medium text-fg">
                    {invoice.currency}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h2 className="text-lg font-medium text-fg mb-6 flex items-center gap-2">
                <Building2 size={20} />
                Vendor information
              </h2>
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-fg-3 mb-1">Vendor name</div>
                  <div className="text-sm font-medium text-fg">
                    {invoice.vendor?.name || "Unknown vendor"}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {invoice.vendor?.email && (
                    <div>
                      <div className="text-xs text-fg-3 mb-1 flex items-center gap-1">
                        <Mail size={12} /> Email
                      </div>
                      <div className="text-sm text-fg">
                        {invoice.vendor.email}
                      </div>
                    </div>
                  )}
                  {invoice.vendor?.phone && (
                    <div>
                      <div className="text-xs text-fg-3 mb-1 flex items-center gap-1">
                        <Phone size={12} /> Phone
                      </div>
                      <div className="text-sm text-fg">
                        {invoice.vendor.phone}
                      </div>
                    </div>
                  )}
                </div>
                {invoice.vendor?.address && (
                  <div>
                    <div className="text-xs text-fg-3 mb-1 flex items-center gap-1">
                      <MapPin size={12} /> Address
                    </div>
                    <div className="text-sm text-fg">
                      {invoice.vendor.address}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {products.rows.length > 0 && (
            <Card>
              <CardContent>
                <h2 className="text-lg font-medium text-fg mb-6">Products</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs text-fg-3">
                        {products.columns.map((column, c) => (
                          <th
                            key={c}
                            className={`font-medium py-2 px-3 first:pl-0 last:pr-0 ${isNumeric(products.rows[0][c]) ? "text-right" : "text-left"}`}
                          >
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {products.rows.map((row, r) => (
                        <tr key={r}>
                          {row.map((cell, c) => (
                            <td
                              key={c}
                              className={`py-2.5 px-3 first:pl-0 last:pr-0 text-fg ${isNumeric(cell) ? "text-right tabular-nums" : ""}`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent>
              <h2 className="text-lg font-medium text-fg mb-6">
                Amount breakdown
              </h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-fg-2">Subtotal</span>
                  <span className="text-sm font-medium text-fg">
                    {formatCurrency(invoice.subtotal ?? 0)}
                  </span>
                </div>

                {(invoice.cgst_amount ?? 0) > 0 && (
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-fg-2">CGST</span>
                    <span className="text-sm font-medium text-fg">
                      {formatCurrency(invoice.cgst_amount ?? 0)}
                    </span>
                  </div>
                )}

                {(invoice.sgst_amount ?? 0) > 0 && (
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-fg-2">SGST</span>
                    <span className="text-sm font-medium text-fg">
                      {formatCurrency(invoice.sgst_amount ?? 0)}
                    </span>
                  </div>
                )}

                {(invoice.igst_amount ?? 0) > 0 && (
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-fg-2">IGST</span>
                    <span className="text-sm font-medium text-fg">
                      {formatCurrency(invoice.igst_amount ?? 0)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between py-2 border-t border-line">
                  <span className="text-sm font-medium text-fg-2">
                    Total tax
                  </span>
                  <span className="text-sm font-medium text-fg">
                    {formatCurrency(invoice.tax_total ?? 0)}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3 border-t-2 border-line">
                  <span className="text-base font-medium text-fg">
                    Total amount
                  </span>
                  <span className="text-xl font-medium text-brand">
                    {formatCurrency(invoice.total_amount)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {invoice.status === "paid" && invoice.payment_reference && (
            <div className="bg-st-paid/5 border border-st-paid/20 rounded-xl p-6">
              <h3 className="text-sm font-medium text-st-paid mb-4 flex items-center gap-2">
                <CheckCircle size={16} />
                Paid
              </h3>
              <div className="space-y-3">
                {invoice.paid_at && (
                  <div>
                    <div className="text-xs text-fg-2 mb-1">
                      Payment date
                    </div>
                    <div className="text-sm font-medium text-fg">
                      {formatDate(invoice.paid_at)}
                    </div>
                  </div>
                )}
                <div>
                  <div className="text-xs text-fg-2 mb-1">Reference</div>
                  <div className="text-sm font-mono text-fg">
                    {invoice.payment_reference}
                  </div>
                </div>
              </div>
            </div>
          )}

          <Card>
            <CardContent>
              <h3 className="text-sm font-medium text-fg mb-4">
                Timeline
              </h3>
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-2 h-2 rounded-full bg-brand mt-1.5 shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-fg">
                      Invoice created
                    </div>
                    <div className="text-xs text-fg-3">
                      {formatDate(invoice.created_at)}
                    </div>
                  </div>
                </div>
                {invoice.status === "paid" && invoice.paid_at && (
                  <div className="flex gap-3">
                    <div className="w-2 h-2 rounded-full bg-st-paid mt-1.5 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-fg">
                        Marked as paid
                      </div>
                      <div className="text-xs text-fg-3">
                        {formatDate(invoice.paid_at)}
                      </div>
                    </div>
                  </div>
                )}
                <div className="flex gap-3">
                  <div className="w-2 h-2 rounded-full bg-line-strong mt-1.5 shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-fg">
                      Last updated
                    </div>
                    <div className="text-xs text-fg-3">
                      {formatDate(invoice.updated_at)}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h3 className="text-sm font-medium text-fg mb-4">
                Quick actions
              </h3>
              <div className="space-y-2">
                {invoice.status !== "paid" && (
                  <Button
                    variant="primary"
                    icon={<CheckCircle size={16} />}
                    onClick={() =>
                      setPayment({ date: new Date().toLocaleDateString("en-CA"), reference: "" })
                    }
                    className="w-full justify-center bg-st-paid hover:bg-st-paid/90"
                  >
                    Mark as Paid
                  </Button>
                )}
                {invoice.file_url && (
                  <a
                    href={invoice.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <Button
                      variant="secondary"
                      icon={<FileText size={16} />}
                      className="w-full justify-center"
                    >
                      View PDF
                    </Button>
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          {invoice.duplicate_status === "suspected" &&
            invoice.duplicate_of_invoice_id && (
              <div className="bg-st-unpaid/5 border border-st-unpaid/20 rounded-xl p-6">
                <h3 className="text-sm font-medium text-st-unpaid mb-2 flex items-center gap-2">
                  <AlertTriangle size={16} />
                  Possible duplicate
                </h3>
                <p className="text-xs text-fg-2 mb-3">
                  This invoice looks like{" "}
                  <Link
                    to={`/invoices/${invoice.duplicate_of_invoice_id}`}
                    className="text-brand hover:underline"
                  >
                    an invoice you already have
                  </Link>
                  .
                </p>
                <Button variant="secondary" size="sm" onClick={handleNotDuplicate}>
                  Not a duplicate
                </Button>
              </div>
            )}
        </div>
      </div>

      <Modal isOpen={payment !== null} onClose={() => setPayment(null)} title="Mark as paid" size="sm">
        {payment && (
          <form onSubmit={handleMarkPaid} className="space-y-4">
            <Input
              label="Payment date"
              type="date"
              required
              value={payment.date}
              onChange={(e) => setPayment({ ...payment, date: e.target.value })}
            />
            <Input
              label="Reference (UTR, cheque no.)"
              value={payment.reference}
              onChange={(e) => setPayment({ ...payment, reference: e.target.value })}
              placeholder="Optional"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setPayment(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isSavingPayment}>
                {isSavingPayment ? "Saving…" : "Mark as paid"}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {showEditModal && invoice && (
        <AddInvoiceModal
          invoice={invoice}
          onClose={() => setShowEditModal(false)}
          onSave={() => {
            setShowEditModal(false);
            refetch();
          }}
        />
      )}
    </div>
  );
}
