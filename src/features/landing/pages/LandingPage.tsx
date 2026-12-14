import { useEffect, useState } from "react";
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

/** True once the page has scrolled, so the sticky header can show its border */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return scrolled;
}

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

type Field = "Vendor" | "GSTIN" | "Invoice" | "Due" | "CGST + SGST" | "Total";
type Format = "pdf" | "photo";

// When each field is marked on the invoice; its panel row appears 150ms later
const MARK_AT: Record<Field, number> = {
  Vendor: 300,
  GSTIN: 450,
  Invoice: 600,
  Due: 750,
  "CGST + SGST": 900,
  Total: 1050,
};

// The app needs number, total and vendor; a photo with an unreadable total
// lands in Needs review (webhook.service createInvoice). Keep this demo true to that.
function readValues(format: Format): { field: Field; value: string; unread?: boolean }[] {
  return [
    { field: "Vendor", value: "Sharma Auto Parts" },
    { field: "GSTIN", value: "27AAPFS1234K1Z5" },
    { field: "Invoice", value: "INV-2041" },
    { field: "Due", value: "12 Dec 2026" },
    { field: "CGST + SGST", value: "₹7,354.80" },
    format === "photo"
      ? { field: "Total", value: "Not readable", unread: true }
      : { field: "Total", value: "₹48,214.80" },
  ];
}

function HeroDemo() {
  const [format, setFormat] = useState<Format>("pdf");
  const [active, setActive] = useState<Field | null>(null);
  const read = readValues(format);
  const photo = format === "photo";

  // A plain function, not a component: a component defined in here would remount
  // on every hover and replay the reading animation
  /** A field on the printed invoice: marked in turn, linked to its panel row */
  const mark = (field: Field, children: React.ReactNode) => {
    if (photo && field === "Total") {
      return <span className="lp-smudge">{children}</span>;
    }
    return (
      <span
        className={`lp-mark${active === field ? " is-active" : ""}`}
        style={delay(MARK_AT[field])}
        onMouseEnter={() => setActive(field)}
        onMouseLeave={() => setActive(null)}
      >
        {children}
      </span>
    );
  };

  return (
    <div className="lp-demo">
      <div className="lp-switch" role="group" aria-label="Invoice sent as">
        {(["pdf", "photo"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={format === f}
            onClick={() => setFormat(f)}
            className="lp-switch-option"
          >
            {f === "pdf" ? "PDF" : "Phone photo"}
          </button>
        ))}
      </div>

      {/* key: switching format remounts the stage, which replays the reading */}
      <div key={format} className="lp-stage">
        <div className="lp-paper">
          <div className="lp-copy lp-copy--yellow" />
          <div className="lp-copy lp-copy--pink" />
          <div className={`lp-sheet${photo ? " is-photo" : ""}`} aria-hidden="true">
            <div className="lp-sheet-title">TAX INVOICE</div>

            <div className="lp-sheet-block">
              <div>
                {mark("Vendor", "Sharma Auto Parts")}
              </div>
              <div className="lp-sheet-muted">14 Lamington Road, Mumbai 400007</div>
              <div>
                GSTIN {mark("GSTIN", "27AAPFS1234K1Z5")}
              </div>
            </div>

            <div className="lp-sheet-block">
              <div className="lp-sheet-row">
                <span>
                  Invoice {mark("Invoice", "INV-2041")}
                </span>
                <span>Date 12 Nov 2026</span>
              </div>
              <div className="lp-sheet-row">
                <span className="lp-sheet-muted">Bill to Patel Motors, Pune</span>
                <span>
                  Due {mark("Due", "12 Dec 2026")}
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
                {mark("CGST + SGST", "7,354.80")}
              </div>
            </div>

            <div className="lp-sheet-row lp-sheet-total">
              <span>Total</span>
              {mark("Total", "₹48,214.80")}
            </div>
          </div>
        </div>

        <div className="lp-read">
          <div className="lp-read-title">Read by Dealers Invoice</div>
          <dl>
            {read.map(({ field, value, unread }) => (
              <div
                key={field}
                tabIndex={unread ? undefined : 0}
                className={`lp-read-row${active === field ? " is-active" : ""}`}
                style={delay(MARK_AT[field] + 150)}
                onMouseEnter={() => !unread && setActive(field)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => !unread && setActive(field)}
                onBlur={() => setActive(null)}
              >
                <dt>{field}</dt>
                <dd className={unread ? "lp-flag" : undefined}>{value}</dd>
              </div>
            ))}
            <div className="lp-read-row" style={delay(1350)}>
              <dt>Status</dt>
              <dd className="lp-flag">{photo ? "Needs review" : "Unpaid"}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

/** Step 3's sample: the visitor marks the invoice paid and the stamp comes down */
function PayExhibit() {
  const [paid, setPaid] = useState(false);
  return (
    <div className="lp-exhibit">
      {paid ? (
        <>
          <span className="lp-stamp" role="status">
            PAID
          </span>
          <span className="lp-sheet-muted">UTR 4198 2213 7765, 10 Dec 2026</span>
          <button type="button" className="lp-text-button" onClick={() => setPaid(false)}>
            Undo
          </button>
        </>
      ) : (
        <>
          <span>INV-2041</span>
          <span className="lp-sheet-muted">₹48,214.80, due 12 Dec 2026</span>
          <button type="button" className="lp-small-button" onClick={() => setPaid(true)}>
            Mark as paid
          </button>
        </>
      )}
    </div>
  );
}

// Every claim here is something the app does today; check the code before adding one
const steps = [
  {
    title: "Forward the invoice email",
    desc: "Each account gets its own forwarding address. Set up a Gmail filter once and supplier invoices arrive on their own.",
    exhibit: (
      <div className="lp-exhibit" aria-hidden="true">
        <span className="lp-sheet-muted">Fwd: Tax invoice INV-2041</span>
        <span>To invoices-3f9a2c1e@dealerinvoice.co.in</span>
        <span className="lp-sheet-muted">INV-2041.pdf attached</span>
      </div>
    ),
  },
  {
    title: "Check what was read",
    desc: "Dealers Invoice reads the vendor, GSTIN, invoice number, dates, CGST, SGST, IGST and product rows from the PDF or photo. It marks anything unclear as Needs review.",
    exhibit: (
      <div className="lp-exhibit" aria-hidden="true">
        <span>
          GSTIN <span className="lp-mark">27AAPFS1234K1Z5</span>
        </span>
        <span>
          Total <span className="lp-mark">₹48,214.80</span>
        </span>
      </div>
    ),
  },
  {
    title: "Track payment",
    desc: "Mark an invoice paid with the payment date and UTR or cheque number. Each day, unpaid invoices past their due date turn overdue.",
    exhibit: <PayExhibit />,
  },
];

const extras = [
  { title: "Duplicate check", desc: "An invoice that looks like one you already have is flagged, never deleted." },
  { title: "Vendors", desc: "Keep each supplier's GSTIN, contact details and payment terms." },
  { title: "Manual entry", desc: "Add an invoice by hand when it didn't come by email." },
  { title: "Export", desc: "Download any filtered list of invoices as a CSV file." },
];

export default function LandingPage() {
  useLandingFonts();
  const scrolled = useScrolled();

  return (
    <div className="lp">
      <div className={`lp-topbar${scrolled ? " is-scrolled" : ""}`}>
        <header className="lp-wrap lp-header">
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
      </div>

      <div className="lp-wrap">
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
          <HeroDemo />
        </section>
      </div>

      <main className="lp-wrap">
        <section className="lp-section">
          <h2 className="lp-h2">How it works</h2>
          <ol className="lp-steps">
            {steps.map((step, i) => (
              <li key={step.title} className="lp-step">
                <span className="lp-step-n">{i + 1}</span>
                {step.exhibit}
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
