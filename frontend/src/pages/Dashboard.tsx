import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CircleCheck, CircleX, Clock3, CreditCard, UsersRound, Wallet } from "lucide-react";
import { customersApi, getErrorMessage, paymentsApi } from "../api";
import { BreakdownCard, Comparison, DateControls, PaymentMethodBreakdown, RevenueCharts } from "../components/analytics";
import { countByStatus, revenueByCurrency, usePaymentRange } from "../components/analytics-utils";
import { Card, EmptyState, Notice, PageHeader, StatusBadge } from "../components/ui";
import { formatDate, formatMoney } from "../components/format";
import type { Customer, Payment } from "../types";

type MetricProps = { label: string; value: string; hint: string; icon: typeof CreditCard; tone: string; compare?: { current: number; previous: number } };

function Metric({ label, value, hint, icon: Icon, tone, compare }: MetricProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></div>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={19} /></span>
      </div>
      {compare && <Comparison current={compare.current} previous={compare.previous} label="vs. previous" />}
    </Card>
  );
}

export default function Dashboard() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const range = usePaymentRange(payments);
  const stats = countByStatus(range.filtered);
  const previousStats = countByStatus(range.previous);
  const currencyTotals = revenueByCurrency(range.filtered);
  const revenueText = currencyTotals.length ? currencyTotals.map(([currency, amount]) => formatMoney(amount, currency)).join(" · ") : "—";
  const successRate = stats.total ? `${(stats.success / stats.total * 100).toFixed(1)}%` : "—";
  const previousRate = previousStats.total ? previousStats.success / previousStats.total * 100 : 0;
  const rateValue = stats.total ? stats.success / stats.total * 100 : 0;
  const recentPayments = useMemo(() => [...range.filtered].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6), [range.filtered]);
  const customerActivity = useMemo(() => [...customers].filter((customer) => customer.role === "customer").sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()).slice(0, 5), [customers]);

  useEffect(() => {
    let active = true;
    Promise.all([paymentsApi.list(), customersApi.list()])
      .then(([paymentsResponse, customersResponse]) => {
        if (!active) return;
        setPayments(paymentsResponse.data.payments);
        setCustomers(customersResponse.data.users);
      })
      .catch((reason: unknown) => { if (active) setError(getErrorMessage(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const retry = () => {
    setError("");
    setLoading(true);
    Promise.all([paymentsApi.list(), customersApi.list()])
      .then(([paymentsResponse, customersResponse]) => {
        setPayments(paymentsResponse.data.payments);
        setCustomers(customersResponse.data.users);
      })
      .catch((reason: unknown) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  };

  return (
    <>
      <PageHeader eyebrow="Operations" title="Dashboard overview" description="A clear view of your payment activity and customer operations." />
      {error && <div className="mb-5"><Notice>{error} <button type="button" className="ml-1 font-semibold underline" onClick={retry}>Try again</button></Notice></div>}
      {!error && loading ? <LoadingDashboard /> : !error && (
        <>
          <div className="mb-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <DateControls {...range} />
            {range.compare && (range.from || range.to || range.period === "all") && <p className="mt-3 text-xs text-slate-500">Choose a preset range without custom dates to compare with the previous period.</p>}
          </div>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Metric label="Revenue" value={revenueText} hint="Successful payments · by currency" icon={Wallet} tone="bg-orange-50 text-orange-600" />
            <Metric label="Total payments" value={String(stats.total)} hint="Transactions in selected range" icon={CreditCard} tone="bg-blue-50 text-blue-600" compare={range.compare && range.period !== "all" && !range.from && !range.to ? { current: stats.total, previous: previousStats.total } : undefined} />
            <Metric label="Successful payments" value={String(stats.success)} hint="Confirmed by the payment provider" icon={CircleCheck} tone="bg-emerald-50 text-emerald-600" compare={range.compare && range.period !== "all" && !range.from && !range.to ? { current: stats.success, previous: previousStats.success } : undefined} />
            <Metric label="Failed payments" value={String(stats.failed)} hint="Transactions marked failed" icon={CircleX} tone="bg-red-50 text-red-600" />
            <Metric label="Pending payments" value={String(stats.pending)} hint="Awaiting final provider status" icon={Clock3} tone="bg-amber-50 text-amber-600" />
            <Metric label="Success rate" value={successRate} hint="Successful ÷ all transactions" icon={CircleCheck} tone="bg-violet-50 text-violet-600" compare={range.compare && range.period !== "all" && !range.from && !range.to && previousStats.total ? { current: rateValue, previous: previousRate } : undefined} />
          </div>

          <div className="mb-6 grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.8fr)]">
            <BreakdownCard title="Revenue overview"><RevenueCharts payments={range.filtered} period={range.period} /></BreakdownCard>
            <BreakdownCard title="Payment methods"><PaymentMethodBreakdown payments={range.filtered} /></BreakdownCard>
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,0.8fr)]">
            <Card>
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 className="font-semibold text-slate-900">Recent transactions</h2><p className="mt-1 text-xs text-slate-500">Latest activity in this date range</p></div><Link to="/admin/payments" className="inline-flex items-center gap-1 text-sm font-semibold text-orange-600 hover:text-orange-700">All payments <ArrowRight size={15} /></Link></div>
              {recentPayments.length === 0 ? <EmptyState title="No transactions in this period" description="Payments will appear here when activity is recorded." /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead><tr className="text-xs uppercase tracking-wide text-slate-400"><th className="px-5 py-3 font-semibold sm:px-6">Reference</th><th className="px-4 py-3 font-semibold">Customer</th><th className="px-4 py-3 font-semibold">Amount</th><th className="px-4 py-3 font-semibold">Status</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentPayments.map((payment) => <tr key={payment.id} className="hover:bg-slate-50/70"><td className="px-5 py-3.5 sm:px-6"><Link to={`/admin/payments/${payment.id}`} className="font-semibold text-slate-800 hover:text-orange-600">{payment.reference}</Link><span className="mt-0.5 block text-xs text-slate-400">{formatDate(payment.createdAt)}</span></td><td className="px-4 py-3.5 text-slate-600">{payment.user?.name || "—"}</td><td className="px-4 py-3.5 font-medium text-slate-800">{formatMoney(payment.amount, payment.currency)}</td><td className="px-4 py-3.5"><StatusBadge status={payment.status} /></td></tr>)}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
            <Card>
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 className="font-semibold text-slate-900">Recent customer activity</h2><p className="mt-1 text-xs text-slate-500">Recently created customer accounts</p></div><UsersRound size={18} className="text-slate-400" /></div>
              {customerActivity.length === 0 ? <EmptyState title="No customers yet" description="Customer accounts will show here when created." /> : <ul className="divide-y divide-slate-100">
                {customerActivity.map((customer) => <li key={customer.id} className="flex items-center gap-3 px-5 py-4 sm:px-6">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange-50 text-sm font-bold text-orange-700">{customer.name.slice(0, 1).toUpperCase()}</span>
                  <div className="min-w-0 flex-1"><Link to={`/admin/customers/${customer.id}`} className="block truncate text-sm font-semibold text-slate-800 hover:text-orange-600">{customer.name}</Link><p className="truncate text-xs text-slate-500">{customer.email}</p></div>
                  <span className="hidden text-right text-xs text-slate-400 sm:block">{customer.createdAt ? formatDate(customer.createdAt) : "—"}</span>
                </li>)}
              </ul>}
            </Card>
          </div>
        </>
      )}
    </>
  );
}

function LoadingDashboard() {
  return <div role="status" aria-label="Loading dashboard" className="space-y-5">
    <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />)}</div>
    <div className="grid gap-5 xl:grid-cols-[1.7fr_.8fr]"><div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" /><div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" /></div>
  </div>;
}
