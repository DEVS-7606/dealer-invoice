// Which business the app is working on. Empty means the person's own.
const ACTIVE = "active_business";
const ROLE = "business_role";
const PENDING_INVITE = "pending_invite_token";

export const getActiveBusinessId = () => localStorage.getItem(ACTIVE);

export function setActiveBusinessId(id: string | null) {
  if (id) localStorage.setItem(ACTIVE, id);
  else localStorage.removeItem(ACTIVE);
}

/** Set from every session check, so pages can hide actions the server would refuse */
export const setRole = (role: string | undefined) => sessionStorage.setItem(ROLE, role ?? "owner");
export const isAccountant = () => sessionStorage.getItem(ROLE) === "accountant";

// An invite link opened while signed out: kept until the person has signed in
export const getPendingInvite = () => localStorage.getItem(PENDING_INVITE);
export const setPendingInvite = (token: string) => localStorage.setItem(PENDING_INVITE, token);
export const clearPendingInvite = () => localStorage.removeItem(PENDING_INVITE);
