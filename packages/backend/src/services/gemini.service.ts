import { env } from "../config/env.js";
import { parseDate, type ExtractedFields, type ExtractedItem } from "./extraction.service.js";

const TIMEOUT_MS = 20_000; // stay well inside SendGrid's webhook wait; fall back to regex after this
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const PROMPT = `Extract the data from this Indian GST invoice.
Rules:
- Return null for anything not printed on the invoice. Never guess.
- If the document is not an invoice or bill (a logo, photo, letter), return null for every field and empty arrays.
- Dates as YYYY-MM-DD. Amounts as plain numbers (no commas or currency).
- vendor_gstin is the seller's GSTIN; buyer_gstin is the "Bill To" party's.
- columns: the product table's column headers exactly as printed, left to right.
- items: one entry per product/service row, in order. cells: that row's values as printed,
  one string per column (same order and count as columns; "" for an empty cell).
  Also fill description, quantity, unit_price and amount (the row's final amount) as numbers.`;

const nullable = (type: string) => ({ type, nullable: true });

// Gemini's responseSchema (OpenAPI subset). The product table comes back with its own
// headers (columns + cells) so any vendor layout is kept as printed.
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    invoice_number: nullable("STRING"),
    invoice_date: nullable("STRING"),
    due_date: nullable("STRING"),
    vendor_name: nullable("STRING"),
    vendor_gstin: nullable("STRING"),
    buyer_gstin: nullable("STRING"),
    subtotal: nullable("NUMBER"),
    cgst_amount: nullable("NUMBER"),
    sgst_amount: nullable("NUMBER"),
    igst_amount: nullable("NUMBER"),
    total_amount: nullable("NUMBER"),
    columns: { type: "ARRAY", items: { type: "STRING" } },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          cells: { type: "ARRAY", items: { type: "STRING" } },
          description: { type: "STRING" },
          quantity: nullable("NUMBER"),
          unit_price: nullable("NUMBER"),
          amount: nullable("NUMBER"),
        },
        required: ["cells", "description"],
      },
    },
  },
  required: ["columns", "items"],
};

type Raw = Record<string, unknown>;

const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const near = (a: number, b: number) => Math.abs(a - b) <= 1;

/**
 * Cleans Gemini's JSON and runs the same arithmetic checks as the regex path.
 * Unlike regex, nothing is dropped on a failed check: the data is kept and
 * `verified` is false, so the invoice lands in "needs_review".
 */
export function normalizeGeminiResult(raw: Raw): ExtractedFields {
  const rawItems = (Array.isArray(raw.items) ? (raw.items as Raw[]) : []).filter(
    (i) => str(i.description) || num(i.amount),
  );
  const items: ExtractedItem[] = rawItems.map((i) => ({
    description: str(i.description) ?? "",
    quantity: num(i.quantity) ?? 1,
    unit_price: num(i.unit_price) ?? num(i.amount) ?? 0,
    amount: num(i.amount) ?? 0,
  }));

  const columns = (Array.isArray(raw.columns) ? raw.columns : []).map((c) => String(c ?? "").trim());
  // Pad/trim each row to the header count so the table always lines up
  const rows = rawItems.map((i) => {
    const cells = Array.isArray(i.cells) ? i.cells.map((c) => String(c ?? "").trim()) : [];
    return columns.map((_, index) => cells[index] ?? "");
  });
  const table = columns.length > 0 && rows.length > 0 ? { columns, rows } : undefined;

  const total = num(raw.total_amount);
  const subtotal = num(raw.subtotal);
  const [cgst, sgst, igst] = [raw.cgst_amount, raw.sgst_amount, raw.igst_amount].map(num);
  const hasTax = [cgst, sgst, igst].some((t) => t !== undefined);
  const tax = (cgst ?? 0) + (sgst ?? 0) + (igst ?? 0);
  const itemsSum = items.reduce((sum, i) => sum + i.amount, 0);

  const checks = [
    total !== undefined,
    subtotal === undefined || total === undefined || near(subtotal + tax, total),
    // Row amounts may be before or after GST depending on the layout
    items.length === 0 || near(itemsSum, subtotal ?? total ?? itemsSum) || near(itemsSum, total ?? itemsSum),
  ];

  return {
    invoice_number: str(raw.invoice_number),
    invoice_date: str(raw.invoice_date) && parseDate(str(raw.invoice_date)!),
    due_date: str(raw.due_date) && parseDate(str(raw.due_date)!),
    total_amount: total,
    subtotal,
    cgst_amount: cgst,
    sgst_amount: sgst,
    igst_amount: igst,
    tax_total: hasTax ? Math.round(tax * 100) / 100 : undefined,
    items,
    table,
    gstins: [raw.vendor_gstin, raw.buyer_gstin]
      .map((g) => str(g)?.toUpperCase())
      .filter((g): g is string => !!g && GSTIN.test(g)),
    vendor_name: str(raw.vendor_name),
    vendor_gstin: [str(raw.vendor_gstin)?.toUpperCase()].find((g) => !!g && GSTIN.test(g)),
    verified: checks.every(Boolean),
  };
}

/** Returns null when Gemini isn't configured; throws on API/parse errors. */
export async function extractWithGemini(
  file: Buffer,
  mimeType = "application/pdf",
): Promise<ExtractedFields | null> {
  if (!env.geminiApiKey) return null;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent`,
    {
      method: "POST",
      // Key in a header, not the URL, so it never lands in request logs
      headers: { "x-goog-api-key": env.geminiApiKey, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { inline_data: { mime_type: mimeType, data: file.toString("base64") } },
              { text: PROMPT },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0,
        },
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini error ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }

  const data = await response.json();
  const finish = data?.candidates?.[0]?.finishReason;
  if (finish && finish !== "STOP") {
    // Diagnostics only: no invoice content goes to the logs
    console.warn("[Gemini] Unusual finish:", finish, JSON.stringify(data?.usageMetadata ?? {}));
  }
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== "string") throw new Error("Gemini returned no content");
  return normalizeGeminiResult(JSON.parse(text));
}
