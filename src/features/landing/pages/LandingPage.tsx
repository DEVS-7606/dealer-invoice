import { useEffect } from "react";
import { Link } from "react-router-dom";
import "../landing.css";

// Loaded here, not globally, so the app's own screens don't pay for them
const FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=IBM+Plex+Mono:wght@400;500&display=swap";

function useLandingFonts() {
  useEffect(() => {
    if (document.getElementById("landing-fonts")) return;
    const link = document.createElement("link");
    link.id = "landing-fonts";
    link.rel = "stylesheet";
    link.href = FONTS_HREF;
    document.head.appendChild(link);
  }, []);
}

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/** Highlighter mark that sweeps in after `ms` */
function Mark({ ms, children }: { ms: number; children: React.ReactNode }) {
  return (
    <span className="lp-mark" style={delay(ms)}>
      {children}
    </span>
  );
}

// Each field is marked on the invoice, then appears in the panel 150ms later
const read = [
  { label: "Vendor", value: "Sharma Auto Parts", at: 300 },
  { label: "GSTIN", value: "27AAPFS1234K1Z5", at: 450 },
  { label: "Invoice", value: "INV-2041", at: 600 },
  { label: "Due", value: "12 Dec 2026", at: 750 },
  { label: "CGST + SGST", value: "₹7,354.80", at: 900 },
  { label: "Total", value: "₹48,214.80", at: 1050 },
];
const at = (label: string) => read.find((r) => r.label === label)!.at;

// Every claim here is something the app does today; check the code before adding one
const steps = [
  {
    title: "Forward the invoice email",
    desc: "Each account gets its own forwarding address. Set up a Gmail filter once and supplier invoices arrive on their own.",
    exhibit: (
      <>
        <span className="lp-sheet-muted">Fwd: Tax invoice INV-2041</span>
        <span>To invoices-3f9a2c1e@dealerinvoice.co.in</span>
        <span className="lp-sheet-muted">INV-2041.pdf attached</span>
      </>
    ),
  },
  {
    title: "Check what was read",
    desc: "Dealers Invoice reads the vendor, GSTIN, invoice number, dates, CGST, SGST, IGST and product rows from the PDF or photo. It marks anything unclear as Needs review.",
    exhibit: (
      <>
        <span>
          GSTIN <span className="lp-mark">27AAPFS1234K1Z5</span>
        </span>
        <span>
          Total <span className="lp-mark">₹48,214.80</span>
        </span>
      </>
    ),
  },
  {
    title: "Track payment",
    desc: "Mark an invoice paid with the payment date and UTR or cheque number. Each day, unpaid invoices past their due date turn overdue.",
    exhibit: (
      <>
        <span className="lp-stamp">PAID</span>
        <span className="lp-sheet-muted">UTR 4198 2213 7765, 10 Dec 2026</span>
      </>
    ),
  },
];

const extras = [
  { title: "Duplicate check", desc: "An invoice that looks like one you already have is flagged, never deleted." },
  { title: "Vendors", desc: "Keep each supplier's GSTIN, contact details and payment terms." },
  { title: "Manual entry", desc: "Add an invoice by hand when it didn't come by email." },
  { title: "Export", desc: "Download any filtered list of invoices as a CSV file." },
];

function HeroInvoice() {
  return (
    <div
      className="lp-stage"
      role="img"
      aria-label="A supplier's GST tax invoice with the vendor, GSTIN, invoice number, due date, tax and total highlighted, and the same values read into Dealers Invoice"
    >
      <div className="lp-paper">
      <div className="lp-copy lp-copy--yellow" />
      <div className="lp-copy lp-copy--pink" />
      <div className="lp-sheet">
        <div className="lp-sheet-title">TAX INVOICE</div>

        <div className="lp-sheet-block">
          <div>
            <Mark ms={at("Vendor")}>Sharma Auto Parts</Mark>
          </div>
          <div className="lp-sheet-muted">14 Lamington Road, Mumbai 400007</div>
          <div>
            GSTIN <Mark ms={at("GSTIN")}>27AAPFS1234K1Z5</Mark>
          </div>
        </div>

        <div className="lp-sheet-block">
          <div className="lp-sheet-row">
            <span>
              Invoice <Mark ms={at("Invoice")}>INV-2041</Mark>
            </span>
            <span>Date 12 Nov 2026</span>
          </div>
          <div className="lp-sheet-row">
            <span className="lp-sheet-muted">Bill to Patel Motors, Pune</span>
            <span>
              Due <Mark ms={at("Due")}>12 Dec 2026</Mark>
            </span>
          </div>
        </div>

        <div className="lp-sheet-block">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th className="lp-num">Qty</th>
                <th className="lp-num">Rate</th>
                <th className="lp-num">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Brake pad set</td>
                <td className="lp-num">12</td>
                <td className="lp-num">1,450.00</td>
                <td className="lp-num">17,400.00</td>
              </tr>
              <tr>
                <td>Clutch plate</td>
                <td className="lp-num">6</td>
                <td className="lp-num">2,850.00</td>
                <td className="lp-num">17,100.00</td>
              </tr>
              <tr>
                <td>Air filter</td>
                <td className="lp-num">20</td>
                <td className="lp-num">318.00</td>
                <td className="lp-num">6,360.00</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="lp-sheet-block">
          <div className="lp-sheet-row">
            <span className="lp-sheet-muted">Taxable value</span>
            <span>40,860.00</span>
          </div>
          <div className="lp-sheet-row">
            <span className="lp-sheet-muted">CGST 9% + SGST 9%</span>
            <Mark ms={at("CGST + SGST")}>7,354.80</Mark>
          </div>
        </div>

        <div className="lp-sheet-row lp-sheet-total">
          <span>Total</span>
          <Mark ms={at("Total")}>₹48,214.80</Mark>
        </div>
      </div>
      </div>

      <div className="lp-read">
        <div className="lp-read-title">Read by Dealers Invoice</div>
        <dl>
          {read.map(({ label, value, at: ms }) => (
            <div key={label} className="lp-read-row">
              <dt style={delay(ms + 150)}>{label}</dt>
              <dd style={delay(ms + 150)}>{value}</dd>
            </div>
          ))}
          <div className="lp-read-row">
            <dt style={delay(1350)}>Status</dt>
            <dd style={delay(1350)} className="lp-unpaid">
              Unpaid
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

export default function LandingPage() {
  useLandingFonts();

  return (
    <div className="lp">
      <div className="lp-wrap">
        <header className="lp-header">
          <span className="lp-wordmark">Dealers Invoice</span>
          <nav className="lp-nav">
            <Link to="/login" className="lp-link">
              Sign in
            </Link>
            <Link to="/signup" className="lp-button">
              Create account
            </Link>
          </nav>
        </header>

        <section className="lp-hero">
          <div>
            <h1 className="lp-title">Supplier invoices, read and tracked from your inbox</h1>
            <p className="lp-lede">
              Forward supplier emails to your own Dealers Invoice address. It
              reads each invoice, tracks what you owe and marks what is overdue.
            </p>
            <div className="lp-actions">
              <Link to="/signup" className="lp-button">
                Create account
              </Link>
              <Link to="/login" className="lp-link">
                Sign in
              </Link>
            </div>
          </div>
          <HeroInvoice />
        </section>
      </div>

      <main className="lp-wrap">
        <section className="lp-section">
          <h2 className="lp-h2">How it works</h2>
          <ol className="lp-steps">
            {steps.map((step, i) => (
              <li key={step.title} className="lp-step">
                <span className="lp-step-n">{i + 1}</span>
                <div className="lp-exhibit" aria-hidden="true">
                  {step.exhibit}
                </div>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="lp-section">
          <h2 className="lp-h2">Also included</h2>
          <dl className="lp-extras">
            {extras.map((item) => (
              <div key={item.title}>
                <dt>{item.title}</dt>
                <dd>{item.desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lp-section lp-closing">
          <p className="lp-closing-line">Forward your next supplier invoice and see what it reads.</p>
          <Link to="/signup" className="lp-button">
            Create account
          </Link>
        </section>
      </main>

      <footer className="lp-wrap">
        <p className="lp-footer">© 2026 Dealers Invoice</p>
      </footer>
    </div>
  );
}
