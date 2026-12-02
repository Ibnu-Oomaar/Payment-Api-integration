import { useState, type FormEvent } from "react";
import { CheckCircle2, CircleHelp, CircleX, SearchCheck } from "lucide-react";
import { getErrorMessage, paymentsApi } from "../api";
import { Button, Card, Field, Notice, PageHeader, StatusBadge } from "../components/ui";
import { formatDate, formatMoney } from "../components/format";
import type { Payment } from "../types";

export default function Verify() {
  const [reference, setReference] = useState("");
  const [payment, setPayment] = useState<Payment | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPayment(null);
    if (!reference.trim()) {
      setError("Enter a transaction reference.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await paymentsApi.verify(reference.trim());
      setMessage(data.message);
      if (data.payment) setPayment(data.payment);
      else if (data.isSuccess) setError("The API confirmed success but did not return payment details.");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }

  const Icon = payment?.status === "success" ? CheckCircle2 : payment?.status === "failed" || payment?.status === "cancelled" ? CircleX : CircleHelp;
  const resultTone = payment?.status === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : payment?.status === "failed" || payment?.status === "cancelled" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900";

  return <>
    <PageHeader eyebrow="Tools" title="Transaction verification" description="Check the latest provider status for an exact transaction reference." />
    {error && <div className="mb-5"><Notice>{error}</Notice></div>}
    <Card className="max-w-3xl p-5 sm:p-7">
      <form onSubmit={submit} className="space-y-5">
        <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600"><SearchCheck size={19} /></span><div><h2 className="font-semibold text-slate-900">Verify payment reference</h2><p className="mt-1 text-sm leading-5 text-slate-500">Verification contacts the existing payment verification endpoint. Pending transactions remain pending until the provider confirms a final result.</p></div></div>
        <Field label="Transaction reference" name="reference" required value={reference} onChange={(event) => setReference(event.target.value)} placeholder="e.g. PAY-…" />
        <Button type="submit" loading={loading}>{loading ? "Checking provider" : "Verify transaction"}</Button>
      </form>
    </Card>
    {message && <Card className={`mt-5 max-w-3xl border p-5 ${resultTone || "border-slate-200 bg-white"}`}>
      <div className="flex items-start gap-3"><Icon size={21} className="mt-0.5 shrink-0" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-3"><h2 className="font-semibold">Verification result</h2>{payment && <StatusBadge status={payment.status} />}</div><p className="mt-1 text-sm">{message}</p></div></div>
      {payment && <dl className="mt-5 grid gap-4 border-t border-current/10 pt-5 sm:grid-cols-2">
        <div><dt className="text-xs opacity-70">Reference</dt><dd className="mt-1 break-all font-mono text-sm font-semibold">{payment.reference}</dd></div>
        <div><dt className="text-xs opacity-70">Amount</dt><dd className="mt-1 text-sm font-semibold">{formatMoney(payment.amount, payment.currency)}</dd></div>
        <div><dt className="text-xs opacity-70">Provider reference</dt><dd className="mt-1 break-all text-sm font-semibold">{payment.providerRef || "—"}</dd></div>
        <div><dt className="text-xs opacity-70">Last updated</dt><dd className="mt-1 text-sm font-semibold">{formatDate(payment.updatedAt)}</dd></div>
      </dl>}
    </Card>}
  </>;
}
