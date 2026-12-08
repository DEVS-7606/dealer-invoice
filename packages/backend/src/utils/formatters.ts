/**
 * Generates the forwarding email address for a user.
 * Centralised here so the format is defined in one place.
 */
export function buildForwardingEmail(userId: string): string {
  return `invoices-${userId.slice(0, 8)}@dealerinvoice.co.in`;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);
}
