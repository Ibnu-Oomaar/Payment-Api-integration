import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { getErrorMessage, paymentsApi } from "../api";
import { Card, EmptyState, Field, Notice, PageHeader, SelectField, StatusBadge } from "../components/ui";
import { formatDate, formatMoney } from "../components/format";
import type { Payment } from "../types";

const methodLabels: Record<string, string> = { zaad: "ZAAD", waafi: "WAAFI", premier_wallet: "Premier Wallet", edahab: "eDahab" };

export default function Payments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [method, setMethod] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    paymentsApi.list().then(({ data }) => { if (active) setPayments(data.payments); })
      .catch((reason: unknown) => { if (active) setError(getErrorMessage(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => [...payments].filter((payment) => {
    const text = `${payment.reference} ${payment.user?.name || ""} ${payment.user?.email || ""} ${payment.product?.name || ""} ${payment.customerPhone}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (status === "all" || payment.status === status) && (method === "all" || payment.paymentMethod === method);
  }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()), [payments, query, status, method]);

  return <>
    <PageHeader eyebrow="Transactions" title="Payments" description={`${payments.length} transaction${payments.length === 1 ? "" : "s"} returned by the payment API.`} />
    {error && <div className="mb-5"><Notice>{error}</Notice></div>}
    <Card>
      <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 sm:px-5 xl:grid-cols-[minmax(240px,1fr)_180px_200px]">
        <div className="relative"><Search size={16} className="pointer-events-none absolute left-3.5 top-[14px] text-slate-400" /><Field id="payment-search" label="Search payments" name="payment-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Reference, customer, or phone" className="pl-10" /></div>
        <SelectField label="Payment status" name="payment-status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="success">Successful</option><option value="pending">Pending</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option></SelectField>
        <SelectField label="Payment method" name="payment-method" value={method} onChange={(event) => setMethod(event.target.value)}><option value="all">All methods</option><option value="zaad">ZAAD</option><option value="waafi">WAAFI</option><option value="premier_wallet">Premier Wallet</option><option value="edahab">eDahab</option></SelectField>
      </div>
      {loading ? <div role="status" className="space-y-4 p-6">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />)}</div> : filtered.length === 0 ? <EmptyState title={query || status !== "all" || method !== "all" ? "No matching payments" : "No payments yet"} description={query || status !== "all" || method !== "all" ? "Try changing the search or filters." : "Transactions will appear here when the backend records them."} /> : <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead><tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-400"><th className="px-5 py-3.5 font-semibold">Reference</th><th className="px-4 py-3.5 font-semibold">Product</th><th className="px-4 py-3.5 font-semibold">Customer</th><th className="px-4 py-3.5 font-semibold">Method</th><th className="px-4 py-3.5 font-semibold">Amount</th><th className="px-4 py-3.5 font-semibold">Status</th><th className="px-4 py-3.5 font-semibold">Date</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{filtered.map((payment) => <tr key={payment.id} className="hover:bg-slate-50/60">
            <td className="px-5 py-4"><Link to={`/admin/payments/${payment.id}`} className="font-semibold text-slate-800 hover:text-orange-600">{payment.reference}</Link><span className="mt-1 block font-mono text-[11px] text-slate-400">{payment.id}</span></td>
            <td className="px-4 py-4">{payment.product ? <Link to={`/admin/products/${payment.product.id}`} className="font-medium text-slate-700 hover:text-orange-600">{payment.product.name}</Link> : <span className="text-slate-400">—</span>}</td>
            <td className="px-4 py-4"><span className="block font-medium text-slate-700">{payment.user?.name || "—"}</span><span className="mt-1 block text-xs text-slate-500">{payment.user?.email || payment.customerPhone}</span></td>
            <td className="px-4 py-4 text-slate-600">{methodLabels[payment.paymentMethod] || payment.paymentMethod}</td><td className="px-4 py-4 font-medium text-slate-800">{formatMoney(payment.amount, payment.currency)}</td><td className="px-4 py-4"><StatusBadge status={payment.status} /></td><td className="px-4 py-4 whitespace-nowrap text-slate-500">{formatDate(payment.createdAt)}</td>
          </tr>)}</tbody>
        </table>
      </div>}
      {!loading && !error && filtered.length > 0 && <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">Showing {filtered.length} of {payments.length} payments</div>}
    </Card>
  </>;
}
