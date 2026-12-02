import { useEffect, useMemo, useState } from "react";
import { paymentsApi, getErrorMessage } from "../api";
import { BreakdownCard, DateControls, PaymentMethodBreakdown, RevenueCharts } from "../components/analytics";
import { countByStatus, revenueByCurrency, usePaymentRange } from "../components/analytics-utils";
import { Card, EmptyState, Notice, PageHeader, StatusBadge } from "../components/ui";
import { formatMoney } from "../components/format";
import type { Payment } from "../types";

export default function Analytics() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const range = usePaymentRange(payments);
  const stats = countByStatus(range.filtered);
  const previous = countByStatus(range.previous);
  const revenue = revenueByCurrency(range.filtered);
  const averages = useMemo(() => revenue.map(([currency]) => {
    const completed = range.filtered.filter((payment) => payment.status === "success" && payment.currency === currency);
    const sum = completed.reduce((total, payment) => total + Number(payment.amount), 0);
    return { currency, amount: completed.length ? sum / completed.length : null };
  }), [range.filtered, revenue]);

  useEffect(() => {
    let active = true;
    paymentsApi.list()
      .then(({ data }) => { if (active) setPayments(data.payments); })
      .catch((reason: unknown) => { if (active) setError(getErrorMessage(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const retry = () => {
    setError("");
    setLoading(true);
    paymentsApi.list().then(({ data }) => setPayments(data.payments))
      .catch((reason: unknown) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  };

  return (
    <>
      <PageHeader eyebrow="Insights" title="Analytics overview" description="Explore transaction volume, provider mix, and confirmed revenue." />
      {error && <div className="mb-5"><Notice>{error} <button type="button" className="ml-1 font-semibold underline" onClick={retry}>Try again</button></Notice></div>}
      {!error && loading ? <div role="status" className="space-y-5"><div className="h-24 animate-pulse rounded-2xl bg-slate-200/70" /><div className="grid gap-5 lg:grid-cols-2"><div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" /><div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" /></div></div> : !error && <>
        <Card className="mb-6 p-4 sm:p-5"><DateControls {...range} /></Card>
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="Total payments" value={String(stats.total)} detail={range.compare && previous.total ? `${previous.total} in previous period` : "All transaction statuses"} />
          <SummaryCard label="Success rate" value={stats.total ? `${(stats.success / stats.total * 100).toFixed(1)}%` : "—"} detail={stats.total ? `${stats.success} successful of ${stats.total}` : "No transaction data"} />
          <SummaryCard label="Confirmed revenue" value={revenue.length ? revenue.map(([currency, amount]) => formatMoney(amount, currency)).join(" · ") : "—"} detail="Successful payments only" />
          <SummaryCard label="Average successful payment" value={averages.length ? averages.map(({ currency, amount }) => amount === null ? "—" : formatMoney(amount, currency)).join(" · ") : "—"} detail="Calculated separately per currency" />
        </div>
        <div className="mb-6 grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,.8fr)]">
          <BreakdownCard title="Revenue trend"><RevenueCharts payments={range.filtered} period={range.period} /></BreakdownCard>
          <BreakdownCard title="Payment method mix"><PaymentMethodBreakdown payments={range.filtered} /></BreakdownCard>
        </div>
        <div className="grid gap-5 xl:grid-cols-2">
          <BreakdownCard title="Payment status breakdown">
            {stats.total === 0 ? <EmptyState title="No payment data" description="Status distribution will appear when payments are recorded." /> : <div className="space-y-5 p-5 sm:p-6">
              {([
                ["success", "Successful", stats.success, "bg-emerald-500"],
                ["pending", "Pending", stats.pending, "bg-amber-500"],
                ["failed", "Failed", stats.failed, "bg-red-500"],
                ["cancelled", "Cancelled", stats.cancelled, "bg-slate-400"],
              ] as const).map(([status, label, count, color]) => <div key={status}>
                <div className="mb-2 flex items-center justify-between"><div className="flex items-center gap-2"><StatusBadge status={status} /><span className="text-sm text-slate-600">{label}</span></div><span className="text-sm font-semibold text-slate-800">{count} <span className="font-normal text-slate-400">· {Math.round(count / stats.total * 100)}%</span></span></div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${count / stats.total * 100}%` }} /></div>
              </div>)}
            </div>}
          </BreakdownCard>
          <Card className="p-5 sm:p-6">
            <h2 className="font-semibold text-slate-900">How these figures are calculated</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div><dt className="font-medium text-slate-700">Success rate</dt><dd className="mt-1 text-slate-500">Successful payments divided by all payments in the selected date range.</dd></div>
              <div><dt className="font-medium text-slate-700">Revenue</dt><dd className="mt-1 text-slate-500">Amounts from successful payments only, grouped by the payment currency. Different currencies are never combined.</dd></div>
              <div><dt className="font-medium text-slate-700">Source</dt><dd className="mt-1 text-slate-500">Calculated from the authenticated payments API response; no demo data is used.</dd></div>
            </dl>
          </Card>
        </div>
      </>}
    </>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <Card className="p-5"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 break-words text-xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></Card>;
}
