import { useMemo } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarDays } from "lucide-react";
import { Card, Field, SelectField } from "./ui";
import type { Payment } from "../types";
import type { ReactNode } from "react";
import { formatMoney } from "./format";
import { revenueByCurrency, type Period } from "./analytics-utils";

export function DateControls({
  period, setPeriod, from, setFrom, to, setTo, compare, setCompare,
}: {
  period: Period;
  setPeriod: (period: Period) => void;
  from: string;
  setFrom: (value: string) => void;
  to: string;
  setTo: (value: string) => void;
  compare: boolean;
  setCompare: (value: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <SelectField label="Date range" name="date-range" value={period} onChange={(event) => { setPeriod(event.target.value as Period); setFrom(""); setTo(""); }} className="min-w-[142px]">
        <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="all">All time</option>
      </SelectField>
      <Field label="From" name="date-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="w-[145px]" />
      <Field label="To" name="date-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} className="w-[145px]" />
      <label className="mb-2 inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" checked={compare} onChange={(event) => setCompare(event.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-orange-500 focus-visible:ring-2 focus-visible:ring-orange-500" />
        Compare previous period
      </label>
    </div>
  );
}

export function RevenueCharts({ payments, period }: { payments: Payment[]; period: Period }) {
  const currencies = revenueByCurrency(payments).map(([currency]) => currency);
  if (!currencies.length) return <div className="px-6 py-10 text-center text-sm text-slate-500">No successful payment revenue in this period.</div>;
  return (
    <div className={`grid gap-5 p-5 sm:p-6 ${currencies.length > 1 ? "lg:grid-cols-2" : ""}`}>
      {currencies.map((currency) => <RevenueChart key={currency} currency={currency} payments={payments} period={period} />)}
    </div>
  );
}

function RevenueChart({ currency, payments, period }: { currency: string; payments: Payment[]; period: Period }) {
  const points = useMemo(() => {
    const daily = new Map<string, number>();
    for (const payment of payments) {
      if (payment.status !== "success" || payment.currency !== currency) continue;
      const date = new Date(payment.createdAt);
      if (Number.isNaN(date.getTime())) continue;
      const key = date.toISOString().slice(0, 10);
      const amount = Number(payment.amount);
      if (Number.isFinite(amount)) daily.set(key, (daily.get(key) || 0) + amount);
    }

    const now = new Date();
    const days = period === "all" ? 30 : Number(period);
    const start = new Date(now.getTime() - (days - 1) * 86400000);
    const keys = period === "all"
      ? Array.from(daily.keys()).sort().slice(-30)
      : Array.from({ length: days }, (_, index) => {
        const date = new Date(start.getTime() + index * 86400000);
        return date.toISOString().slice(0, 10);
      });
    return keys.map((date) => ({ date, amount: daily.get(date) || 0 }));
  }, [currency, payments, period]);

  const max = Math.max(...points.map((point) => point.amount), 1);
  const width = 720;
  const height = 190;
  const padX = 12;
  const padY = 14;
  const coords = points.map((point, index) => ({
    x: points.length <= 1 ? width / 2 : padX + index * (width - 2 * padX) / (points.length - 1),
    y: height - padY - point.amount / max * (height - 2 * padY),
  }));
  const path = coords.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
  const fillPath = `${path} L ${coords[coords.length - 1]?.x ?? width} ${height} L ${coords[0]?.x ?? 0} ${height} Z`;
  const total = points.reduce((sum, point) => sum + point.amount, 0);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div><p className="text-sm font-semibold text-slate-800">{currency} revenue</p><p className="mt-1 text-xl font-bold tracking-tight text-slate-900">{formatMoney(total, currency)}</p></div>
        <span className="inline-flex items-center gap-1 text-xs text-slate-500"><CalendarDays size={14} /> Daily</span>
      </div>
      <div className="overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${currency} successful payment revenue trend`} className="h-44 w-full">
          {[0, 0.5, 1].map((fraction) => <line key={fraction} x1={0} x2={width} y1={height - padY - fraction * (height - 2 * padY)} y2={height - padY - fraction * (height - 2 * padY)} stroke="#e9edf3" strokeDasharray="4 5" />)}
          <path d={fillPath} fill={`url(#revenue-fill-${currency})`} />
          <path d={path} fill="none" stroke="#f07836" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <defs><linearGradient id={`revenue-fill-${currency}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#f07836" stopOpacity=".22" /><stop offset="100%" stopColor="#f07836" stopOpacity="0" /></linearGradient></defs>
        </svg>
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-slate-400">
        <span>{points[0]?.date || "—"}</span><span>{points[Math.floor(points.length / 2)]?.date || "—"}</span><span>{points[points.length - 1]?.date || "—"}</span>
      </div>
    </div>
  );
}

export function PaymentMethodBreakdown({ payments }: { payments: Payment[] }) {
  const methods = ["zaad", "waafi", "premier_wallet", "edahab"] as const;
  const labels: Record<(typeof methods)[number], string> = { zaad: "ZAAD", waafi: "WAAFI", premier_wallet: "Premier Wallet", edahab: "eDahab" };
  const counts = methods.map((method) => ({ method, count: payments.filter((payment) => payment.paymentMethod === method).length }));
  const total = counts.reduce((sum, item) => sum + item.count, 0);
  return (
    <div className="space-y-5 p-5 sm:p-6">
      {counts.map(({ method, count }) => {
        const percentage = total ? Math.round(count / total * 100) : 0;
        return <div key={method}>
          <div className="mb-2 flex items-center justify-between gap-3 text-sm"><span className="font-medium text-slate-700">{labels[method]}</span><span className="text-slate-500">{count} <span className="text-xs">({total ? `${percentage}%` : "—"})</span></span></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-orange-500 transition-[width]" style={{ width: `${percentage}%` }} /></div>
        </div>;
      })}
    </div>
  );
}

export function Comparison({ current, previous, label }: { current: number; previous: number; label: string }) {
  if (!previous) return <span className="mt-2 block text-xs text-slate-400">No prior-period data</span>;
  const change = ((current - previous) / previous) * 100;
  const positive = change >= 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return <span className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${positive ? "text-emerald-700" : "text-red-600"}`}><Icon size={14} />{Math.abs(change).toFixed(1)}% {label}</span>;
}

export function BreakdownCard({ title, children }: { title: string; children: ReactNode }) {
  return <Card><div className="border-b border-slate-100 px-5 py-4 sm:px-6"><h2 className="font-semibold text-slate-900">{title}</h2></div>{children}</Card>;
}
