import { useEffect, useState, type FormEvent } from "react";
import { BellRing, ShieldCheck, UserRound } from "lucide-react";
import { customersApi, getErrorMessage } from "../api";
import { Button, Card, Field, Notice, PageHeader, StatusBadge } from "../components/ui";
import { formatDate } from "../components/format";
import type { AdminUser } from "../types";

const MOTION_KEY = "paytest.reduce-motion";

export default function Settings({ user, onUserUpdate }: { user: AdminUser; onUserUpdate: (user: AdminUser) => void }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [reduceMotion, setReduceMotion] = useState(() => localStorage.getItem(MOTION_KEY) === "true");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reduceMotion);
    localStorage.setItem(MOTION_KEY, String(reduceMotion));
  }, [reduceMotion]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!name.trim() || !email.trim()) {
      setError("Enter both a name and a valid email address.");
      return;
    }
    setSaving(true);
    try {
      const { data } = await customersApi.update(user.id, { name: name.trim(), email: email.trim() });
      onUserUpdate({ ...user, ...data.user });
      setSuccess("Profile updated.");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  return <>
    <PageHeader eyebrow="Workspace" title="Settings" description="Manage your administrator profile and local interface preferences." />
    {error && <div className="mb-5"><Notice>{error}</Notice></div>}
    {success && <div className="mb-5"><Notice kind="success">{success}</Notice></div>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,.8fr)]">
      <Card className="p-5 sm:p-7">
        <div className="mb-6 flex items-start gap-3 border-b border-slate-100 pb-5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-orange-600"><UserRound size={19} /></span><div><h2 className="font-semibold text-slate-900">Admin profile</h2><p className="mt-1 text-sm text-slate-500">Changes are saved to your PayTest account.</p></div></div>
        <form onSubmit={submit} className="space-y-5">
          <Field label="Full name" name="admin-name" required value={name} onChange={(event) => setName(event.target.value)} />
          <Field label="Email address" name="admin-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <div className="flex justify-end border-t border-slate-100 pt-5"><Button type="submit" loading={saving}>{saving ? "Saving profile" : "Save profile"}</Button></div>
        </form>
      </Card>
      <div className="space-y-5">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600"><ShieldCheck size={19} /></span><div><h2 className="font-semibold text-slate-900">Account security</h2><p className="mt-1 text-sm leading-5 text-slate-500">Authenticated using the existing secure, HTTP-only access cookie.</p></div></div>
          <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
            <div className="flex items-center justify-between gap-4"><dt className="text-slate-500">Role</dt><dd className="font-medium text-slate-800">Administrator</dd></div>
            <div className="flex items-center justify-between gap-4"><dt className="text-slate-500">Account status</dt><dd><StatusBadge status={user.isActive ? "active" : "inactive"} /></dd></div>
            {user.createdAt && <div className="flex items-center justify-between gap-4"><dt className="text-slate-500">Member since</dt><dd className="text-right font-medium text-slate-800">{formatDate(user.createdAt)}</dd></div>}
          </dl>
        </Card>
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600"><BellRing size={18} /></span><div className="flex-1"><h2 className="font-semibold text-slate-900">Interface preferences</h2><p className="mt-1 text-sm leading-5 text-slate-500">Saved only in this browser. No notification or preference fields are available in the account API.</p></div></div>
          <label className="mt-5 flex cursor-pointer items-start gap-3 border-t border-slate-100 pt-4">
            <input type="checkbox" checked={reduceMotion} onChange={(event) => setReduceMotion(event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-orange-500 focus-visible:ring-2 focus-visible:ring-orange-500" />
            <span><span className="block text-sm font-medium text-slate-800">Reduce interface motion</span><span className="mt-1 block text-xs leading-5 text-slate-500">Reduce animations and transitions throughout the dashboard.</span></span>
          </label>
        </Card>
      </div>
    </div>
  </>;
}
