import { Link } from "react-router-dom";
import { SampleInvoiceCard } from "@/features/auth/components/SampleInvoiceCard";

const primaryButton =
  "inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-hover";

// Every claim here is something the app does today; check the code before adding one
const steps = [
  {
    title: "Forward the invoice email",
    desc: "Each account gets its own forwarding address. Set up a Gmail filter once and supplier invoices arrive on their own.",
  },
  {
    title: "Check what was read",
    desc: "Dealers Invoice reads the vendor, GSTIN, invoice number, dates, CGST, SGST, IGST and product rows from the PDF or photo. It marks anything unclear as Needs review.",
  },
  {
    title: "Track payment",
    desc: "Mark an invoice paid with the payment date and UTR or cheque number. Each day, unpaid invoices past their due date turn overdue.",
  },
];

const extras = [
  { title: "Duplicate check", desc: "An invoice that looks like one you already have is flagged, never deleted." },
  { title: "Vendors", desc: "Keep each supplier's GSTIN, contact details and payment terms." },
  { title: "Manual entry", desc: "Add an invoice by hand when it didn't come by email." },
  { title: "Export", desc: "Download any filtered list of invoices as a CSV file." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-page">
      <div className="bg-rail">
        <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <span className="text-lg font-medium leading-none text-rail-fg">Dealers Invoice</span>
          <nav className="flex items-center gap-6">
            <Link
              to="/login"
              className="text-sm text-rail-fg-2 transition-colors duration-150 hover:text-rail-fg"
            >
              Sign in
            </Link>
            {/* Phones get this button in the hero instead: the header is too narrow for both */}
            <Link to="/signup" className={`${primaryButton} max-sm:hidden`}>
              Create account
            </Link>
          </nav>
        </header>

        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-12 md:grid-cols-2 md:pt-20">
          <div>
            <h1 className="text-4xl font-medium leading-tight tracking-[-0.02em] text-rail-fg md:text-5xl">
              Supplier invoices, read and tracked from your inbox
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-rail-fg-2">
              Forward supplier emails to your own Dealers Invoice address. It
              reads each invoice, tracks what you owe and marks what is overdue.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/signup" className={primaryButton}>
                Create account
              </Link>
              <Link
                to="/login"
                className="inline-flex h-10 items-center rounded-lg border border-rail-line px-4 text-sm text-rail-fg transition-colors duration-150 hover:bg-rail-raised"
              >
                Sign in
              </Link>
            </div>
          </div>
          <SampleInvoiceCard className="w-full max-w-md md:justify-self-end" />
        </section>
      </div>

      <main className="mx-auto max-w-6xl px-6">
        <section className="py-20">
          <h2 className="text-2xl font-medium text-fg">How it works</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title}>
                <span className="text-sm text-fg-3">{i + 1}</span>
                <h3 className="mt-2 text-base font-medium text-fg">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-2">{step.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-line py-20">
          <h2 className="text-2xl font-medium text-fg">Also included</h2>
          <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {extras.map((item) => (
              <div key={item.title}>
                <dt className="text-base font-medium text-fg">{item.title}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-fg-2">{item.desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="flex flex-col items-start justify-between gap-6 border-t border-line py-16 md:flex-row md:items-center">
          <p className="text-lg text-fg">Forward your next supplier invoice and see what it reads.</p>
          <Link to="/signup" className={`${primaryButton} shrink-0`}>
            Create account
          </Link>
        </section>
      </main>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-6xl px-6 py-8 text-xs text-fg-3">© 2026 Dealers Invoice</p>
      </footer>
    </div>
  );
}
