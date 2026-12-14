/** What the product produces: one invoice read from an email (illustration, not real data) */
export function SampleInvoiceCard({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-rail-line bg-rail-raised p-5 ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-rail-fg">Sharma Auto Parts</p>
          <p className="mt-1 font-mono text-xs text-rail-fg-3">
            INV-2041
          </p>
        </div>
        <span className="inline-flex items-center gap-2 text-sm text-rail-fg-2">
          <span className="h-1.5 w-1.5 rounded-full bg-st-unpaid" />
          Unpaid
        </span>
      </div>
      <div className="mt-6 flex items-end justify-between border-t border-rail-line pt-4">
        <div>
          <p className="text-xs text-rail-fg-3">Due 12 Dec 2026</p>
          <p className="mt-1 text-2xl font-medium leading-none text-rail-fg">
            ₹48,214.80
          </p>
        </div>
        <p className="text-xs text-rail-fg-3">Extracted from email</p>
      </div>
    </div>
  );
}
