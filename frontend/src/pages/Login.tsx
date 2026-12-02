import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import { authApi, getErrorMessage } from "../api";
import { Button, Field, Notice } from "../components/ui";
import type { AdminUser } from "../types";

export default function Login({ onLogin }: { onLogin: (user: AdminUser) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await authApi.login(email.trim(), password);
      if (!data.isSuccess || !data.user) throw new Error(data.message || "Sign in was not accepted.");
      if (data.user.role !== "admin") {
        setError("This account does not have administrator access.");
        return;
      }
      onLogin(data.user);
    } catch (reason) {
      setError(reason instanceof Error && !("isAxiosError" in reason) ? reason.message : getErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-[#f5f7fa]">
      <section className="relative hidden w-[43%] flex-col justify-between overflow-hidden bg-[#101c2d] p-12 text-white lg:flex">
        <div className="absolute -right-36 top-1/4 h-96 w-96 rounded-full bg-orange-500/15 blur-[100px]" />
        <Link to="/" className="relative flex w-fit items-center gap-3 text-lg font-bold"><span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-500">P</span>PayTest</Link>
        <div className="relative max-w-md">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-300"><ShieldCheck size={14} className="text-orange-400" /> Secure administrator access</div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">Payment operations, with clarity.</h1>
          <p className="mt-4 leading-7 text-slate-400">Monitor transactions, verify payment status, and manage the PayTest environment from one place.</p>
        </div>
        <p className="relative text-xs text-slate-500">PayTest Admin · Payment testing platform</p>
      </section>

      <section className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[410px]">
          <Link to="/" className="mb-10 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"><ArrowLeft size={16} /> Back to PayTest</Link>
          <div className="mb-8">
            <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-orange-100 text-orange-700 lg:hidden"><KeyRound size={22} /></div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-600">Administrator sign in</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Use your admin account to access the operations workspace.</p>
          </div>
          {error && <div className="mb-5"><Notice>{error}</Notice></div>}
          <form onSubmit={submit} className="space-y-5">
            <Field label="Email address" name="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@example.com" />
            <Field label="Password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
            <Button type="submit" className="mt-2 w-full" loading={loading}>{loading ? "Signing in" : "Sign in to dashboard"}</Button>
          </form>
          <p className="mt-8 border-t border-slate-200 pt-5 text-xs leading-5 text-slate-500">Access is restricted to active administrator accounts. Customer accounts cannot open this workspace.</p>
        </div>
      </section>
    </main>
  );
}
