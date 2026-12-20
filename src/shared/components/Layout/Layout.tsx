import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Building2,
  History,
  Settings,
  ChevronDown,
  LogOut,
  User,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  clearPendingInvite,
  getActiveBusinessId,
  getPendingInvite,
  setActiveBusinessId,
} from "@/services/business";
import { teamApi } from "@/services/team.api";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/invoices", icon: FileText, label: "Invoices" },
  { to: "/vendors", icon: Building2, label: "Vendors" },
  { to: "/activity", icon: History, label: "Activity" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export function Layout() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { user, businesses, signOut } = useAuth();
  const [inviteError, setInviteError] = useState<string | null>(null);

  // An invite link opened while signed out is accepted once the person is in
  useEffect(() => {
    const token = getPendingInvite();
    if (!token) return;
    clearPendingInvite();
    teamApi
      .accept(token)
      .then(({ owner_id }) => {
        setActiveBusinessId(owner_id);
        window.location.assign("/dashboard");
      })
      .catch((err) => setInviteError(err instanceof Error ? err.message : "Could not accept the invite"));
  }, []);

  // Another tab switched business: reload so this one's header and role match
  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === "active_business" && window.location.reload();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const activeBusinessId = getActiveBusinessId() ?? user?.id ?? "";
  const switchBusiness = (id: string) => {
    setActiveBusinessId(id === user?.id ? null : id);
    window.location.assign("/dashboard");
  };

  const handleLogout = async () => {
    try {
      await signOut();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const userInitial = user?.email?.charAt(0).toUpperCase() || "U";
  const userName = user?.username || user?.email?.split("@")[0] || "User";
  const userEmail = user?.email || "user@example.com";

  return (
    <div className="flex h-screen bg-page overflow-hidden">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-20 bg-fg/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 w-60 flex flex-col bg-rail transition-transform duration-300 ease-soft ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center px-6 h-16 border-b border-rail-line">
          <span className="text-rail-fg font-medium text-lg leading-none">
            Dealers Invoice
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 h-9 px-3 rounded-lg text-sm transition-colors duration-150 ${
                  isActive
                    ? "bg-rail-raised text-rail-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]"
                    : "text-rail-fg-2 hover:bg-rail-raised/60 hover:text-rail-fg"
                }`
              }
            >
              <Icon size={16} strokeWidth={1.5} className="shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Business switcher: only for people invited into another business */}
        {user && businesses.length > 0 && (
          <div className="px-3 pb-3">
            <label htmlFor="business" className="block text-xs text-rail-fg-3 px-3 mb-1">Business</label>
            <select
              id="business"
              value={activeBusinessId}
              onChange={(e) => switchBusiness(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-rail-raised text-sm text-rail-fg border border-rail-line"
            >
              <option value={user.id}>{user.business_name || "My business"}</option>
              {businesses.map((b) => (
                <option key={b.owner_id} value={b.owner_id}>{b.business_name} (accountant)</option>
              ))}
            </select>
          </div>
        )}

        {/* User section */}
        <div className="px-3 py-4 border-t border-rail-line">
          <div className="relative">
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-rail-fg-2 hover:bg-rail-raised/60 hover:text-rail-fg transition-colors duration-150"
            >
              <div className="w-8 h-8 bg-rail-raised text-rail-fg-2 rounded-full flex items-center justify-center text-sm font-medium shrink-0">
                {userInitial}
              </div>
              <div className="flex-1 text-left min-w-0">
                <div className="text-sm text-rail-fg truncate">{userName}</div>
                <div className="text-xs text-rail-fg-3 truncate">
                  {userEmail}
                </div>
              </div>
              <ChevronDown
                size={14}
                strokeWidth={1.5}
                className={`shrink-0 transition-transform duration-150 ${profileOpen ? "rotate-180" : ""}`}
              />
            </button>

            {profileOpen && (
              <div className="absolute bottom-full left-0 right-0 mb-1 bg-rail-raised rounded-lg border border-rail-line overflow-hidden">
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/settings");
                  }}
                  className="w-full flex items-center gap-2.5 h-9 px-3 text-sm text-rail-fg-2 hover:bg-white/5 hover:text-rail-fg transition-colors duration-150"
                >
                  <User size={14} strokeWidth={1.5} />
                  Profile
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 h-9 px-3 text-sm text-rail-fg-2 hover:bg-white/5 hover:text-rail-fg transition-colors duration-150"
                >
                  <LogOut size={14} strokeWidth={1.5} />
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header: the sidebar holds identity on desktop */}
        <header className="lg:hidden h-14 bg-surface border-b border-line flex items-center gap-3 px-4 shrink-0">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="p-1.5 rounded-lg text-fg-2 hover:bg-raised transition-colors duration-150"
          >
            {mobileOpen ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
          </button>
          <span className="text-base font-medium text-fg">Dealers Invoice</span>
        </header>

        {inviteError && (
          <div role="alert" className="bg-negative/10 text-negative text-sm px-6 py-2">{inviteError}</div>
        )}

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
