import { useEffect, useState } from "react";
import { vendorApi } from "@/services/vendor.api";
import type { VendorLedgerEntry } from "@/types";

/** Owed per vendor. A failure leaves the list empty so the vendors page still works. */
export function useVendorLedger() {
  const [ledger, setLedger] = useState<VendorLedgerEntry[]>([]);

  useEffect(() => {
    vendorApi.getLedger().then(setLedger).catch((err) => console.error("Error fetching vendor ledger:", err));
  }, []);

  return ledger;
}
