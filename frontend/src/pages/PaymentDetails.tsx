import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { getErrorMessage, paymentsApi } from "../api";
import { Button, Card, Notice, PageHeader, StatusBadge } from "../components/ui";
import { formatDate, formatMoney } from "../components/format";
import type { Payment } from "../types";

const methodLabels: Record<string, string> = { zaad: "ZAAD", waafi: "WAAFI", premier_wallet: "Premier Wallet", edahab: "eDahab" };

export default function PaymentDetails() {
  const { id = "" } = useParams();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackKind, setFeedbackKind] = useState<"success" | "info">("info");

  function load() {
    setLoading(true);
    setError("");
    paymentsApi.list().then(({ data }) => {
      const found = data.payments.find((item) => item.id === id);
      if (!found) throw new Error("Payment not found.");
      setPayment(found);
    }).catch((reason: unknown) => setError(reason instanceof Error && !("isAxiosError" in reason) ? reason.message : getErrorMessage(reason)))
      .finally(() => setLoading(false));
  }
  useEffect(() => {
    let active = true;
    paymentsApi.list().then(({ data }) => {
      if (!active) return;
      const found = data.payments.find((item) => item.id === id);
      if (!found) {
        setError("Payment not found.");
        return;
      }
      setPayment(found);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error && !("isAxiosError" in reason) ? reason.message : getErrorMessage(reason));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function verify() {
    if (!payment) return;
    setVerifying(true);
    setError("");
    setFeedback("");
    try {
      const { data } = await paymentsApi.verify(payment.reference);
      if (data.payment) {
        const verifiedPayment = data.payment;
        setPayment((current) => current ? {
          ...current,
          ...verifiedPayment,
          product: verifiedPayment.product ?? current.product,
          user: verifiedPayment.user ?? current.user,
        } : verifiedPayment);
      }
      setFeedback(data.message);
      setFeedbackKind(data.payment?.status === "success" ? "success" : "info");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setVerifying(false);
    }
  }

  return <>
    <PageHeader eyebrow="Transactions" title="Payment details" description="Transaction details returned by the payment API." action={<Link to="/admin/payments" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"><ArrowLeft size={16} /> Payments</Link>} />
    {error && <div className="mb-5"><Notice>{error} <button type="button" className="ml-1 font-semibold underline" onClick={load}>Reload</button></Notice></div>}
    {feedback && <div className="mb-5"><Notice kind={feedbackKind}>{feedback}</Notice></div>}
    {loading ? <Card className="h-64 animate-pulse bg-slate-100" /> : payment && <>
      <Card className="mb-5 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div><p className="text-xs font-medium uppercase tracking-wide text-slate-400">Payment reference</p><h2 className="mt-1 break-all font-mono text-lg font-bold text-slate-900">{payment.reference}</h2><p className="mt-1 text-xs text-slate-400">Transaction ID: {payment.id}</p></div>
          <div className="flex items-center gap-3"><StatusBadge status={payment.status} />{payment.status === "pending" && <Button variant="secondary" icon={<RefreshCw size={15} />} loading={verifying} onClick={() => void verify()}>{verifying ? "Verifying" : "Verify status"}</Button>}</div>
        </div>
        <dl className="grid gap-x-8 gap-y-6 pt-6 sm:grid-cols-2 lg:grid-cols-3">
          <Detail label="Product" value={payment.product?.name || "No product linked"} />
          <Detail label="Amount" value={formatMoney(payment.amount, payment.currency)} />
          <Detail label="Payment method" value={methodLabels[payment.paymentMethod] || payment.paymentMethod} />
          <Detail label="Customer" value={payment.user?.name || "—"} />
          <Detail label="Customer email" value={payment.user?.email || "—"} />
          <Detail label="Phone number" value={payment.customerPhone || "—"} />
          <Detail label="Created" value={formatDate(payment.createdAt)} />
          <Detail label="Last updated" value={formatDate(payment.updatedAt)} />
          <Detail label="Provider reference" value={payment.providerRef || "—"} />
          <Detail label="Description" value={payment.description || "—"} />
        </dl>
        {payment.product && <Link to={`/admin/products/${payment.product.id}`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-700">View product record <ArrowLeft size={15} className="rotate-180" /></Link>}
      </Card>
      {payment.providerResponse && <Card className="p-5 sm:p-7"><h2 className="font-semibold text-slate-900">Provider response</h2><pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 font-mono text-xs leading-5 text-slate-600">{formatProviderResponse(payment.providerResponse)}</pre></Card>}
      <div className="mt-5 flex flex-wrap gap-3">{payment.user && <Link to={`/admin/customers/${payment.user.id}`} className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">View customer</Link>}<Link to="/admin/verify" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">Verify another transaction</Link></div>
    </>}
    {!loading && !error && !payment && <Card><p className="p-8 text-sm text-slate-500">Payment not found.</p></Card>}
  </>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</dt><dd className="mt-2 break-all text-sm font-semibold text-slate-800">{value}</dd></div>;
}

function formatProviderResponse(response: string) {
  try { return JSON.stringify(JSON.parse(response), null, 2); }
  catch { return response; }
}
