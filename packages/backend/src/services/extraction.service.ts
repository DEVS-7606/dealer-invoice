import { extractText } from "unpdf";

export interface ExtractedFields {
  invoice_number?: string;
  invoice_date?: string; // YYYY-MM-DD
  due_date?: string; // YYYY-MM-DD
  total_amount?: number;
  gstins: string[];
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

  const parts = raw.split(/[\/\-. ,]+/).filter(Boolean);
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

function matchTotal(text: string): number | undefined {
  const amount = String.raw`(?:rs\.?|inr|₹)?[ \t]*([\d,]+(?:\.\d{1,2})?)`;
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

  return {
    invoice_number: invoiceNumber?.[1],
    due_date: matchDate(text, "due[ \\t]*date"),
    invoice_date:
      matchDate(text, "(?:invoice|bill)[ \\t]*date|dated") ??
      matchDate(text, "(?<!due[ \\t]?)\\bdate"),
    total_amount: matchTotal(text),
    gstins: [...new Set(text.match(GSTIN) ?? [])],
  };
}
