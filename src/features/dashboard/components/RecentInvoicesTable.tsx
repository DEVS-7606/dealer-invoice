import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Card } from '@/shared/components/atoms/Card';
import { StatusBadge } from '@/shared/components/molecules/StatusBadge';
import { formatCurrency, formatDate } from '@/utils/formatters';
import type { InvoiceWithVendor } from '@/types';

interface RecentInvoicesTableProps {
  invoices: InvoiceWithVendor[];
}

const th = 'px-6 h-10 text-xs font-normal text-fg-3';

export function RecentInvoicesTable({ invoices }: RecentInvoicesTableProps) {
  const navigate = useNavigate();

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between px-6 h-14 border-b border-line">
        <h2 className="text-base font-medium text-fg">Recent invoices</h2>
        <Link
          to="/invoices"
          className="flex items-center gap-1 text-sm text-brand hover:text-brand-hover transition-colors duration-150"
        >
          View all <ArrowRight size={14} strokeWidth={1.5} />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-line">
              <th className={`text-left ${th}`}>Invoice</th>
              <th className={`text-left ${th}`}>Vendor</th>
              <th className={`text-left ${th} hidden sm:table-cell`}>Date</th>
              <th className={`text-left ${th} hidden md:table-cell`}>Due date</th>
              <th className={`text-right ${th}`}>Amount</th>
              <th className={`text-left ${th}`}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {invoices.map((invoice) => (
              <tr
                key={invoice.id}
                className="hover:bg-raised transition-colors duration-150 cursor-pointer"
                onClick={() => navigate(`/invoices/${invoice.id}`)}
              >
                <td className="px-6 h-12 font-mono text-sm text-fg">
                  {invoice.invoice_number}
                </td>
                <td className="px-6 h-12 text-sm text-fg max-w-[160px] truncate">
                  {invoice.vendor?.name || 'Unknown vendor'}
                </td>
                <td className="px-6 h-12 text-sm text-fg-3 hidden sm:table-cell">
                  {invoice.invoice_date ? formatDate(invoice.invoice_date) : '—'}
                </td>
                <td className="px-6 h-12 text-sm text-fg-3 hidden md:table-cell">
                  {invoice.due_date ? formatDate(invoice.due_date) : '—'}
                </td>
                <td className="px-6 h-12 text-sm text-fg text-right">
                  {formatCurrency(invoice.total_amount || 0)}
                </td>
                <td className="px-6 h-12">
                  <StatusBadge status={invoice.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
