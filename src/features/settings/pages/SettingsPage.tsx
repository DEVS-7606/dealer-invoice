import { useState } from "react";
import { User, Building2, Mail, Save, Copy, Check } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { authApi } from "@/services/auth.api";
import { Button } from "@/shared/components/atoms/Button";
import { Input } from "@/shared/components/atoms/Input";
import { Spinner } from "@/shared/components/atoms/Spinner";
import { PageHeader } from "@/shared/components/molecules/PageHeader";
import type { User as UserType } from "@/types";

type TabType = "profile" | "business" | "email";
type FormStatus = { type: "success" | "error"; text: string } | null;

const TIMEZONES = Intl.supportedValuesOf("timeZone");

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong";
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabType>("profile");
  const { user, loading } = useAuth();

  const tabs = [
    { id: "profile" as TabType, label: "Profile", icon: User },
    { id: "business" as TabType, label: "Business", icon: Building2 },
    { id: "email" as TabType, label: "Email setup", icon: Mail },
  ];

  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      <PageHeader
        title="Settings"
        subtitle="Manage your account and application settings"
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Tabs */}
        <div className="lg:col-span-1">
          <div className="bg-surface border border-line rounded-xl p-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? "bg-brand text-white"
                      : "text-fg-2 hover:bg-raised"
                  }`}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          {loading || !user ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : (
            <>
              {activeTab === "profile" && (
                <div className="space-y-6">
                  <ProfileSettings user={user} />
                  <PasswordSettings />
                </div>
              )}
              {activeTab === "business" && <BusinessSettings user={user} />}
              {activeTab === "email" && <EmailSettings user={user} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusLine({ status }: { status: FormStatus }) {
  if (!status) return null;
  return (
    <p
      role="status"
      className={`text-sm ${status.type === "success" ? "text-st-paid" : "text-negative"}`}
    >
      {status.text}
    </p>
  );
}

function SettingsCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-surface border border-line rounded-xl p-6">
      <h2 className="text-lg font-medium text-fg mb-6">{title}</h2>
      {children}
    </div>
  );
}

function FormActions({
  status,
  isSaving,
  label = "Save changes",
}: {
  status: FormStatus;
  isSaving: boolean;
  label?: string;
}) {
  return (
    <div className="flex items-center justify-end gap-4 pt-4 border-t border-line">
      <StatusLine status={status} />
      <Button type="submit" icon={<Save size={16} />} disabled={isSaving}>
        {isSaving ? "Saving…" : label}
      </Button>
    </div>
  );
}

function ProfileSettings({ user }: { user: UserType }) {
  const [formData, setFormData] = useState({
    username: user.username,
    phone: user.phone_e164 || "",
    timezone: user.timezone || "",
  });
  const [status, setStatus] = useState<FormStatus>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setStatus(null);
    try {
      await authApi.updateProfile({
        username: formData.username,
        phone_e164: formData.phone.replace(/[\s\-()]/g, "") || null,
        timezone: formData.timezone || null,
      });
      setStatus({ type: "success", text: "Profile saved" });
    } catch (err) {
      setStatus({ type: "error", text: errorText(err) });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SettingsCard title="Profile settings">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Username"
            required
            minLength={2}
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
          />
          <Input label="Email" type="email" value={user.email} disabled />
          <Input
            label="Phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+91 98765 43210"
          />
          <Input
            label="Timezone"
            list="timezones"
            value={formData.timezone}
            onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
            placeholder="Asia/Kolkata"
          />
          <datalist id="timezones">
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz} />
            ))}
          </datalist>
        </div>
        <FormActions status={status} isSaving={isSaving} />
      </form>
    </SettingsCard>
  );
}

function PasswordSettings() {
  const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };
  const [formData, setFormData] = useState(empty);
  const [status, setStatus] = useState<FormStatus>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.newPassword !== formData.confirmPassword) {
      setStatus({ type: "error", text: "New passwords don't match" });
      return;
    }
    setIsSaving(true);
    setStatus(null);
    try {
      await authApi.changePassword(formData.currentPassword, formData.newPassword);
      setFormData(empty);
      setStatus({ type: "success", text: "Password updated" });
    } catch (err) {
      setStatus({ type: "error", text: errorText(err) });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SettingsCard title="Change password">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Input
              label="Current password"
              type="password"
              autoComplete="current-password"
              required
              value={formData.currentPassword}
              onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
            />
          </div>
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={formData.newPassword}
            onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            required
            value={formData.confirmPassword}
            onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
          />
        </div>
        <FormActions status={status} isSaving={isSaving} label="Update password" />
      </form>
    </SettingsCard>
  );
}

function BusinessSettings({ user }: { user: UserType }) {
  const [businessName, setBusinessName] = useState(user.business_name);
  const [status, setStatus] = useState<FormStatus>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setStatus(null);
    try {
      await authApi.updateProfile({ business_name: businessName });
      setStatus({ type: "success", text: "Business details saved" });
    } catch (err) {
      setStatus({ type: "error", text: errorText(err) });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SettingsCard title="Business information">
      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          label="Business name"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder="Your Business Pvt Ltd"
        />
        <FormActions status={status} isSaving={isSaving} />
      </form>
    </SettingsCard>
  );
}

function EmailSettings({ user }: { user: UserType }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(user.forwarding_email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-surface border border-line rounded-xl p-6">
      <h2 className="text-lg font-medium text-fg mb-6">
        Email forwarding setup
      </h2>

      <div className="space-y-6">
        {/* Forwarding Email */}
        <div>
          <h3 className="text-sm font-medium text-fg mb-4">
            Your forwarding email
          </h3>
          <div className="flex items-center gap-3 p-4 bg-raised border border-line rounded-lg">
            <Mail size={20} className="text-brand shrink-0" />
            <span className="flex-1 text-sm font-mono text-fg-2">
              {user.forwarding_email}
            </span>
            <button
              onClick={handleCopy}
              className="flex items-center gap-2 px-3 py-2 bg-surface border border-line rounded-lg text-sm font-medium text-fg-2 hover:bg-raised transition-colors"
            >
              {copied ? (
                <>
                  <Check size={16} className="text-st-paid" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy size={16} />
                  Copy
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-fg-3 mt-2">
            Forward your invoice emails to this address for automatic processing
          </p>
        </div>

        {/* Instructions */}
        <div>
          <h3 className="text-sm font-medium text-fg mb-4">
            How to Set Up
          </h3>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="shrink-0 w-8 h-8 bg-brand text-white rounded-full flex items-center justify-center text-sm font-medium">
                1
              </div>
              <div>
                <div className="text-sm font-medium text-fg mb-1">
                  Copy your forwarding email
                </div>
                <div className="text-sm text-fg-2">
                  Click the copy button above to copy your unique forwarding
                  email address
                </div>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="shrink-0 w-8 h-8 bg-brand text-white rounded-full flex items-center justify-center text-sm font-medium">
                2
              </div>
              <div>
                <div className="text-sm font-medium text-fg mb-1">
                  Set up email forwarding
                </div>
                <div className="text-sm text-fg-2">
                  In your email client (Gmail, Outlook, etc.), set up a filter
                  to automatically forward invoice emails to this address
                </div>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="shrink-0 w-8 h-8 bg-brand text-white rounded-full flex items-center justify-center text-sm font-medium">
                3
              </div>
              <div>
                <div className="text-sm font-medium text-fg mb-1">
                  Automatic processing
                </div>
                <div className="text-sm text-fg-2">
                  Invoice PDFs and photos are read automatically. Anything we can't read
                  is marked "Needs review" for you to check.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Gmail Instructions */}
        <div className="bg-raised border border-line rounded-lg p-4">
          <h4 className="text-sm font-medium text-fg mb-2">
            Gmail setup instructions
          </h4>
          <ol className="text-sm text-fg-2 space-y-1 list-decimal list-inside">
            <li>Open Gmail Settings → Forwarding and POP/IMAP → "Add a forwarding address"</li>
            <li>Paste your forwarding email. We'll email you Gmail's confirmation code within a minute; enter it there</li>
            <li>Go to Filters and Blocked Addresses → "Create a new filter"</li>
            <li>In "Has the words" field, enter: invoice OR bill</li>
            <li>Click "Create filter"</li>
            <li>Check "Forward it to" and paste your forwarding email</li>
            <li>Click "Create filter"</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
