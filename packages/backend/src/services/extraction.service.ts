import { extractText } from "unpdf";

export interface ExtractedFields {
  invoice_number?: string;
  invoice_date?: string; // YYYY-MM-DD
  due_date?: string; // YYYY-MM-DD
  total_amount?: number;
  subtotal?: number;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  tax_total?: number;
  items: ExtractedItem[];
  gstins: string[];
  vendor_name?: string;
  /** Seller's GSTIN (gstins may also hold the buyer's); Gemini only */
  vendor_gstin?: string;
  /** Product table exactly as printed (vendor-specific headers); Gemini only */
  table?: { columns: string[]; rows: string[][] };
  /** false when the numbers don't add up; the invoice then needs review */
  verified?: boolean;
}

export interface ExtractedItem {
  description: string;
  hsn?: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

// "[sr] description [HSN] qty [unit] rate amount" on one line
const ITEM_ROW =
  /^[ \t]*(?:\d{1,3}[.)]?[ \t]+)?(.+?)[ \t]+(?:(\d{4,8})[ \t]+)?(\d+(?:\.\d+)?)(?:[ \t]*(?:nos|pcs|units?|kgs?|ltrs?|box(?:es)?|sets?)\.?)?[ \t]+([\d,]+\.\d{2})[ \t]+([\d,]+\.\d{2})[ \t]*$/gim;

/** Product rows, kept only when qty × rate = amount (±1), so totals or bank lines never sneak in. */
function matchItems(text: string): ExtractedItem[] {
  return [...text.matchAll(ITEM_ROW)]
    .map((m) => ({
      description: m[1].trim(),
      hsn: m[2],
      quantity: Number(m[3]),
      unit_price: toAmount(m[4]),
      amount: toAmount(m[5]),
    }))
    .filter((i) => Math.abs(i.quantity * i.unit_price - i.amount) <= 1);
}

// shortcut: reads the PDF's embedded text layer only; scanned/photo PDFs yield
// no text and stay "needs_review". Add Google Vision as a fallback if those are common.
export async function extractPdfText(buffer: Buffer): Promise<string> {
  const { text } = await extractText(new Uint8Array(buffer), { mergePages: true });
  return text.trim();
}

const GSTIN = /\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g;
// Label, then separators, optionally one line break (table layouts put the value below)
const SEP = String.raw`[ \t:.#\-]*\n?[ \t:\-]*`;
const DATE = String.raw`(\d{1,2}[\/\-. ](?:\d{1,2}|[A-Za-z]{3,9})[\/\-. ,]+\d{2,4}|\d{4}-\d{2}-\d{2})`;
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");

/** Parses Indian-style dates (day first) into YYYY-MM-DD. */
export function parseDate(raw: string): string | undefined {
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return raw;

  const parts = raw.split(/[/\-. ,]+/).filter(Boolean);
  if (parts.length !== 3) return undefined;

  const day = Number(parts[0]);
  const month = /^\d+$/.test(parts[1])
    ? Number(parts[1])
    : MONTHS.indexOf(parts[1].slice(0, 3).toLowerCase()) + 1;
  let year = Number(parts[2]);
  if (year < 100) year += 2000;

  const date = new Date(Date.UTC(year, month - 1, day));
  const valid =
    month >= 1 && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid ? date.toISOString().slice(0, 10) : undefined;
}

function matchDate(text: string, label: string): string | undefined {
  const m = text.match(new RegExp(`(?:${label})${SEP}${DATE}`, "i"));
  return m ? parseDate(m[1].trim()) : undefined;
}

function toAmount(raw: string): number {
  return Number(raw.replace(/,/g, ""));
}

const AMOUNT = String.raw`(?:rs\.?|inr|₹)?[ \t]*([\d,]+(?:\.\d{1,2})?)`;

function matchAmount(text: string, label: string): number | undefined {
  // Same-line only; an optional rate like "@ 9%" or "(9%)" may sit between label and amount
  const m = text.match(
    new RegExp(`(?:${label})[^\\n\\d]*(?:\\d+(?:\\.\\d+)?[ \\t]*%)?[^\\n\\d]*?${AMOUNT}`, "i"),
  );
  return m ? toAmount(m[1]) : undefined;
}

/**
 * Subtotal + GST split. Kept only when it adds up to the total (±1 for
 * round-off), so a misread never shows wrong numbers.
 */
function matchBreakdown(text: string, total: number | undefined) {
  const subtotal = matchAmount(text, "sub[ \\t]*total|taxable[ \\t]*(?:value|amount)");
  const cgst = matchAmount(text, "\\bcgst\\b");
  const sgst = matchAmount(text, "\\b(?:s|ut)gst\\b");
  const igst = matchAmount(text, "\\bigst\\b");
  const tax = (cgst ?? 0) + (sgst ?? 0) + (igst ?? 0);

  if (subtotal === undefined || total === undefined) return {};
  if (Math.abs(subtotal + tax - total) > 1) return {};
  return {
    subtotal,
    cgst_amount: cgst,
    sgst_amount: sgst,
    igst_amount: igst,
    tax_total: Math.round(tax * 100) / 100,
  };
}

function matchTotal(text: string): number | undefined {
  const amount = AMOUNT;
  const grand = text.match(
    new RegExp(`(?:grand[ \\t]*total|amount[ \\t]*payable|net[ \\t]*payable|total[ \\t]*amount)${SEP}${amount}`, "i"),
  );
  if (grand) return toAmount(grand[1]);

  // Plain "Total" lines also cover "Total Tax"; the invoice total is the largest
  const totals = [
    ...text.matchAll(new RegExp(`(?<!sub[ \\t]?)\\btotal\\b[^\\n\\d]*?${amount}`, "gi")),
  ].map((m) => toAmount(m[1]));
  return totals.length ? Math.max(...totals) : undefined;
}

export function extractFields(text: string): ExtractedFields {
  const invoiceNumber = text.match(
    new RegExp(`(?:invoice|inv|bill)[ \\t]*(?:no|number|num|#)${SEP}([A-Z0-9][A-Z0-9\\/\\-]*)`, "i"),
  );

  const total = matchTotal(text);

  return {
    invoice_number: invoiceNumber?.[1],
    due_date: matchDate(text, "due[ \\t]*date"),
    invoice_date:
      matchDate(text, "(?:invoice|bill)[ \\t]*date|dated") ??
      matchDate(text, "(?<!due[ \\t]?)\\bdate"),
    total_amount: total,
    ...matchBreakdown(text, total),
    items: matchItems(text),
    gstins: [...new Set(text.match(GSTIN) ?? [])],
  };
}
