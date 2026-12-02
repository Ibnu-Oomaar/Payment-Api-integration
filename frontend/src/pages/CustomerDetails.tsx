import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CreditCard } from "lucide-react";
import { customersApi, getErrorMessage, paymentsApi } from "../api";
import { Card, EmptyState, Notice, PageHeader, StatusBadge } from "../components/ui";
import { formatDate, formatMoney } from "../components/format";
import type { Customer, Payment } from "../types";

export default function CustomerDetails() {
  const { id = "" } = useParams();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([customersApi.get(id), paymentsApi.list()])
      .then(([customerResponse, paymentResponse]) => {
        if (!active) return;
        if (customerResponse.data.user.role !== "customer") throw new Error("This user is not a customer account.");
        setCustomer(customerResponse.data.user);
        setPayments(paymentResponse.data.payments.filter((payment) => payment.userId === id));
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error && !("isAxiosError" in reason) ? reason.message : getErrorMessage(reason));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const recent = useMemo(() => [...payments].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()), [payments]);

  return <>
    <PageHeader eyebrow="People" title="Customer details" description="Customer profile and payment history." action={<Link to="/admin/customers" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"><ArrowLeft size={16} /> Customers</Link>} />
    {error && <div className="mb-5"><Notice>{error}</Notice></div>}
    {loading ? <div role="status" className="h-64 animate-pulse rounded-2xl bg-slate-200/70" /> : customer && <>
      <Card className="mb-5 p-5 sm:p-7">
        <div className="flex flex-wrap items-start gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-orange-100 text-xl font-bold text-orange-700">{customer.name.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0 flex-1"><h2 className="text-xl font-bold text-slate-900">{customer.name}</h2><p className="mt-1 break-all text-sm text-slate-500">{customer.email}</p><p className="mt-1 break-all font-mono text-xs text-slate-400">{customer.id}</p></div>
          <StatusBadge status={customer.isActive ? "active" : "inactive"} />
        </div>
        <dl className="mt-6 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Account role</dt><dd className="mt-2 text-sm font-semibold text-slate-800">Customer</dd></div>
          <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Joined</dt><dd className="mt-2 text-sm font-semibold text-slate-800">{customer.createdAt ? formatDate(customer.createdAt) : "—"}</dd></div>
          <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Transactions</dt><dd className="mt-2 text-sm font-semibold text-slate-800">{payments.length}</dd></div>
        </dl>
      </Card>
      <Card>
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6"><CreditCard size={18} className="text-orange-600" /><div><h2 className="font-semibold text-slate-900">Payment history</h2><p className="mt-1 text-xs text-slate-500">Transactions associated with this customer account</p></div></div>
        {recent.length === 0 ? <EmptyState title="No payment history" description="This customer has not made any payments." /> : <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm">
          <thead><tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-400"><th className="px-5 py-3.5 font-semibold">Reference</th><th className="px-4 py-3.5 font-semibold">Product</th><th className="px-4 py-3.5 font-semibold">Date</th><th className="px-4 py-3.5 font-semibold">Method</th><th className="px-4 py-3.5 font-semibold">Amount</th><th className="px-4 py-3.5 font-semibold">Status</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{recent.map((payment) => <tr key={payment.id}><td className="px-5 py-4"><Link to={`/admin/payments/${payment.id}`} className="font-semibold text-slate-800 hover:text-orange-600">{payment.reference}</Link></td><td className="px-4 py-4 text-slate-700">{payment.product?.name || "—"}</td><td className="px-4 py-4 text-slate-600">{formatDate(payment.createdAt)}</td><td className="px-4 py-4 capitalize text-slate-600">{payment.paymentMethod.replace("_", " ")}</td><td className="px-4 py-4 font-medium">{formatMoney(payment.amount, payment.currency)}</td><td className="px-4 py-4"><StatusBadge status={payment.status} /></td></tr>)}</tbody>
        </table></div>}
      </Card>
    </>}
    {!loading && !error && !customer && <Card><EmptyState title="Customer not found" description="This customer account is no longer available." /></Card>}
  </>;
}
