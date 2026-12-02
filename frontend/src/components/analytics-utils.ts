import { useMemo, useState } from "react";
import type { Payment } from "../types";

export type Period = "7" | "30" | "90" | "all";

export function usePaymentRange(payments: Payment[]) {
  const [period, setPeriod] = useState<Period>("30");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [compare, setCompare] = useState(false);

  const filtered = useMemo(() => {
    const now = new Date();
    let start: Date | null = null;
    if (from) start = new Date(`${from}T00:00:00`);
    else if (period !== "all") {
      start = new Date(now);
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - (Number(period) - 1));
    }
    const end = to ? new Date(`${to}T23:59:59.999`) : now;
    return payments.filter((payment) => {
      const date = new Date(payment.createdAt);
      return !Number.isNaN(date.getTime()) && (!start || date >= start) && date <= end;
    });
  }, [payments, period, from, to]);

  const previous = useMemo(() => {
    if (!compare || period === "all" || from || to) return [];
    const days = Number(period);
    const currentStart = new Date();
    currentStart.setHours(0, 0, 0, 0);
    currentStart.setDate(currentStart.getDate() - days);
    const end = new Date(currentStart.getTime() - 1);
    const start = new Date(end);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));
    return payments.filter((payment) => {
      const date = new Date(payment.createdAt);
      return !Number.isNaN(date.getTime()) && date >= start && date <= end;
    });
  }, [payments, compare, period, from, to]);

  return { filtered, previous, period, setPeriod, from, setFrom, to, setTo, compare, setCompare };
}

export function countByStatus(payments: Payment[]) {
  return {
    total: payments.length,
    success: payments.filter((payment) => payment.status === "success").length,
    failed: payments.filter((payment) => payment.status === "failed").length,
    pending: payments.filter((payment) => payment.status === "pending").length,
    cancelled: payments.filter((payment) => payment.status === "cancelled").length,
  };
}

export function revenueByCurrency(payments: Payment[]) {
  const totals = new Map<string, number>();
  for (const payment of payments) {
    if (payment.status !== "success") continue;
    const amount = Number(payment.amount);
    if (Number.isFinite(amount)) totals.set(payment.currency, (totals.get(payment.currency) || 0) + amount);
  }
  return Array.from(totals.entries()).sort(([a], [b]) => a.localeCompare(b));
}
