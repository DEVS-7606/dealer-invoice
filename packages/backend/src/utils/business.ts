export type Role = "owner" | "accountant";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Which business a request works on. No header (or your own id) means your own business.
 * Another id needs a membership row; null means the caller has no access to it.
 */
export async function resolveBusiness(
  actorId: string,
  requested: string | undefined,
  findMembership: (ownerId: string, memberId: string) => Promise<boolean>,
): Promise<{ ownerId: string; role: Role } | null> {
  if (!requested || requested === actorId) return { ownerId: actorId, role: "owner" };
  if (!UUID.test(requested)) return null;
  return (await findMembership(requested, actorId)) ? { ownerId: requested, role: "accountant" } : null;
}

const PAID_FIELDS = new Set(["status", "paid_at", "payment_reference"]);

/** An accountant's only allowed invoice edit: mark it paid, optionally with a date and reference. */
export function isMarkPaidOnly(body: Record<string, unknown> | undefined): boolean {
  const keys = Object.keys(body ?? {});
  return body?.status === "paid" && keys.every((k) => PAID_FIELDS.has(k));
}
