import { useVendors } from "@/hooks/useVendors";
import { invoiceApi } from "@/services/invoice.api";
import { Button } from "@/shared/components/atoms/Button";
import { Modal } from "@/shared/components/atoms/Modal";
import type { CreateInvoiceRequest, InvoiceWithVendor } from "@/types";
import { formatCurrency } from "@/utils/formatters";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

interface AddInvoiceModalProps {
  onClose: () => void;
  onSave: () => void;
  invoice?: InvoiceWithVendor; // when provided, modal is in edit mode
}

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export function AddInvoiceModal({
  onClose,
  onSave,
  invoice,
}: AddInvoiceModalProps) {
  const { vendors } = useVendors();
  const isEdit = !!invoice;
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    invoiceNumber: invoice?.invoice_number ?? "",
    vendorId: invoice?.vendor_id ?? "",
    invoiceDate:
      invoice?.invoice_date ?? new Date().toISOString().split("T")[0],
    dueDate: invoice?.due_date ?? "",
    currency: invoice?.currency ?? "INR",
    taxType: (invoice?.igst_amount ?? 0) > 0 ? "igst" : "cgst_sgst",
    notes: invoice?.notes ?? "",
  });

  const [items, setItems] = useState<InvoiceItem[]>(() => {
    if (invoice?.items && invoice.items.length > 0) {
      return invoice.items.map((item) => ({
        id: item.id,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        amount: item.amount,
      }));
    }
    return [{ id: "1", description: "", quantity: 1, unitPrice: 0, amount: 0 }];
  });

  const addItem = () => {
    setItems([
      ...items,
      {
        id: Date.now().toString(),
        description: "",
        quantity: 1,
        unitPrice: 0,
        amount: 0,
      },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter((item) => item.id !== id));
    }
  };

  const updateItem = (
    id: string,
    field: keyof InvoiceItem,
    value: string | number,
  ) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          if (field === "quantity" || field === "unitPrice") {
            updated.amount = updated.quantity * updated.unitPrice;
          }
          return updated;
        }
        return item;
      }),
    );
  };

  // Calculate totals
  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const taxRate = 0.18; // 18% total (9% CGST + 9% SGST or 18% IGST)
  const taxAmount = subtotal * taxRate;
  const total = subtotal + taxAmount;

  const cgst = formData.taxType === "cgst_sgst" ? taxAmount / 2 : 0;
  const sgst = formData.taxType === "cgst_sgst" ? taxAmount / 2 : 0;
  const igst = formData.taxType === "igst" ? taxAmount : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload: CreateInvoiceRequest = {
        invoice_number: formData.invoiceNumber,
        vendor_id: formData.vendorId || undefined,
        invoice_date: formData.invoiceDate,
        due_date: formData.dueDate || undefined,
        total_amount: total,
        subtotal: subtotal,
        tax_total: taxAmount,
        cgst_amount: cgst || undefined,
        sgst_amount: sgst || undefined,
        igst_amount: igst || undefined,
        currency: formData.currency,
        status: "unpaid",
        source: "manual",
        notes: formData.notes || undefined,
        items: items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          amount: item.amount,
        })),
      };

      if (isEdit && invoice) {
        await invoiceApi.update(invoice.id, payload);
      } else {
        await invoiceApi.create(payload);
      }
      onSave();
    } catch (err) {
      console.error("Failed to save invoice:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={isEdit ? "Edit invoice" : "Add invoice"}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div>
          <h3 className="text-sm font-medium text-fg mb-4">
            Invoice information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="inv-number" className="block text-sm font-medium text-fg-2 mb-1.5">
                Invoice number *
              </label>
              <input
                type="text"
                value={formData.invoiceNumber}
                id="inv-number"
                onChange={(e) =>
                  setFormData({ ...formData, invoiceNumber: e.target.value })
                }
                placeholder="INV-001"
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                required
              />
            </div>
            <div>
              <label htmlFor="inv-vendor" className="block text-sm font-medium text-fg-2 mb-1.5">
                Vendor *
              </label>
              <select
                value={formData.vendorId}
                id="inv-vendor"
                onChange={(e) =>
                  setFormData({ ...formData, vendorId: e.target.value })
                }
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                required
              >
                <option value="">Select vendor</option>
                {vendors
                  .filter((v) => v.is_active)
                  .map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label htmlFor="inv-date" className="block text-sm font-medium text-fg-2 mb-1.5">
                Invoice date *
              </label>
              <input
                type="date"
                value={formData.invoiceDate}
                id="inv-date"
                onChange={(e) =>
                  setFormData({ ...formData, invoiceDate: e.target.value })
                }
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                required
              />
            </div>
            <div>
              <label htmlFor="inv-due" className="block text-sm font-medium text-fg-2 mb-1.5">
                Due date *
              </label>
              <input
                type="date"
                value={formData.dueDate}
                id="inv-due"
                onChange={(e) =>
                  setFormData({ ...formData, dueDate: e.target.value })
                }
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                required
              />
            </div>
            <div>
              <label htmlFor="inv-currency" className="block text-sm font-medium text-fg-2 mb-1.5">
                Currency
              </label>
              <select
                value={formData.currency}
                id="inv-currency"
                onChange={(e) =>
                  setFormData({ ...formData, currency: e.target.value })
                }
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
            <div>
              <label htmlFor="inv-tax" className="block text-sm font-medium text-fg-2 mb-1.5">
                Tax type
              </label>
              <select
                value={formData.taxType}
                id="inv-tax"
                onChange={(e) =>
                  setFormData({ ...formData, taxType: e.target.value })
                }
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              >
                <option value="cgst_sgst">CGST + SGST (9% + 9%)</option>
                <option value="igst">IGST (18%)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-fg">Line items</h3>
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-brand hover:bg-brand/5 rounded-lg transition-colors"
            >
              <Plus size={16} />
              Add item
            </button>
          </div>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex gap-3 items-start">
                <div className="flex-1 grid grid-cols-12 gap-3">
                  <div className="col-span-5">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) =>
                        updateItem(item.id, "description", e.target.value)
                      }
                      placeholder="Item description"
                      aria-label="Description"
                      className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(
                          item.id,
                          "quantity",
                          parseFloat(e.target.value),
                        )
                      }
                      placeholder="Qty"
                      aria-label="Quantity"
                      min="1"
                      step="1"
                      className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateItem(
                          item.id,
                          "unitPrice",
                          parseFloat(e.target.value),
                        )
                      }
                      placeholder="Price"
                      aria-label="Unit price"
                      min="0"
                      step="0.01"
                      className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                      required
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="text"
                      value={formatCurrency(item.amount, formData.currency)}
                      readOnly
                      aria-label="Amount"
                      className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm bg-raised text-fg-2"
                    />
                  </div>
                </div>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Remove item"
                    className="p-2.5 text-fg-3 hover:text-st-overdue hover:bg-st-overdue/5 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="bg-raised border border-line rounded-lg p-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-fg-2">Subtotal</span>
              <span className="font-medium text-fg">
                {formatCurrency(subtotal, formData.currency)}
              </span>
            </div>
            {formData.taxType === "cgst_sgst" ? (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-fg-2">CGST (9%)</span>
                  <span className="font-medium text-fg">
                    {formatCurrency(cgst, formData.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-fg-2">SGST (9%)</span>
                  <span className="font-medium text-fg">
                    {formatCurrency(sgst, formData.currency)}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between text-sm">
                <span className="text-fg-2">IGST (18%)</span>
                <span className="font-medium text-fg">
                  {formatCurrency(igst, formData.currency)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm pt-2 border-t border-line">
              <span className="text-fg-2">Total tax</span>
              <span className="font-medium text-fg">
                {formatCurrency(taxAmount, formData.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t-2 border-line">
              <span className="text-base font-medium text-fg">
                Total amount
              </span>
              <span className="text-xl font-medium text-brand">
                {formatCurrency(total, formData.currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="inv-notes" className="block text-sm font-medium text-fg-2 mb-1.5">
            Notes
          </label>
          <textarea
            value={formData.notes}
            id="inv-notes"
            onChange={(e) =>
              setFormData({ ...formData, notes: e.target.value })
            }
            rows={3}
            className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting
              ? isEdit
                ? "Saving"
                : "Creating"
              : isEdit
                ? "Save changes"
                : "Create invoice"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
