import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { authApi, getErrorMessage } from "../api";
import { Button, Field, Notice } from "../components/ui";

export const CUSTOMER_ID_KEY = "paytest.customer.id";
const SELECTED_PRODUCT_KEY = "selectedProductId";

export default function CustomerAuth({ mode }: { mode: "login" | "register" }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const hasSelection = Boolean(sessionStorage.getItem(SELECTED_PRODUCT_KEY));
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (isRegister && password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const { data: registration } = await authApi.register({ name: name.trim(), email: email.trim(), password });
        if (!registration.isSuccess) throw new Error(registration.message || "Account registration was not accepted.");
      }

      const { data } = await authApi.login(email.trim(), password);
      if (!data.isSuccess || !data.user) throw new Error(data.message || "Sign in was not accepted.");
      if (data.user.role !== "customer") {
        setError("Customer checkout uses customer accounts. Administrators can sign in at /admin/login.");
        return;
      }
      if (!data.user.isActive) {
        setError("This account is inactive. Contact an administrator for help.");
        return;
      }
      sessionStorage.setItem(CUSTOMER_ID_KEY, data.user.id);
      navigate(sessionStorage.getItem(SELECTED_PRODUCT_KEY) ? "/checkout" : "/", { replace: true });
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
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-300"><ShieldCheck size={14} className="text-orange-400" /> Secure customer account</div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">Explore. Test. Confirm.</h1>
          <p className="mt-4 leading-7 text-slate-400">Sign in to continue to your selected product and complete a test payment through a supported provider.</p>
        </div>
        <p className="relative text-xs text-slate-500">PayTest · Payment testing platform</p>
      </section>
      <section className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[410px]">
          <Link to="/" className="mb-10 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"><ArrowLeft size={16} /> Back to catalog</Link>
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-600">{isRegister ? "Create customer account" : "Customer sign in"}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{isRegister ? "Create your account" : "Welcome back"}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{hasSelection ? "Your selected product is saved and waiting after authentication." : "Sign in to continue with the PayTest product catalog."}</p>
          </div>
          {error && <div className="mb-5"><Notice>{error}</Notice></div>}
          <form onSubmit={submit} className="space-y-5">
            {isRegister && <Field label="Full name" name="name" autoComplete="name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" />}
            <Field label="Email address" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            <Field label="Password" name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
            {isRegister && <Field label="Confirm password" name="confirm-password" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" />}
            <Button type="submit" className="mt-2 w-full" loading={loading}>{loading ? (isRegister ? "Creating account" : "Signing in") : (isRegister ? "Create account" : "Sign in and continue")}<ArrowRight size={16} /></Button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">
            {isRegister ? "Already have an account? " : "New to PayTest? "}
            <Link to={isRegister ? "/login" : "/register"} className="font-semibold text-orange-600 hover:text-orange-700">{isRegister ? "Sign in" : "Create account"}</Link>
          </p>
          <p className="mt-8 border-t border-slate-200 pt-5 text-center text-xs text-slate-500">Administrator? <Link to="/admin/login" className="font-semibold text-slate-700 hover:text-orange-600">Go to admin sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
