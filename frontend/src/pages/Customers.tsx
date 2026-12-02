import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, UserRound } from "lucide-react";
import { customersApi, getErrorMessage } from "../api";
import { Card, EmptyState, Field, Notice, PageHeader, SelectField, StatusBadge } from "../components/ui";
import { formatDate } from "../components/format";
import type { Customer } from "../types";

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    customersApi.list().then(({ data }) => { if (active) setCustomers(data.users.filter((user) => user.role === "customer")); })
      .catch((reason: unknown) => { if (active) setError(getErrorMessage(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => customers.filter((customer) => {
    const matchesText = `${customer.name} ${customer.email} ${customer.id}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === "all" || (status === "active" ? customer.isActive : !customer.isActive);
    return matchesText && matchesStatus;
  }), [customers, query, status]);

  return <>
    <PageHeader eyebrow="People" title="Customers" description={`${customers.length} customer account${customers.length === 1 ? "" : "s"} in PayTest.`} />
    {error && <div className="mb-5"><Notice>{error}</Notice></div>}
    <Card>
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-end sm:px-5">
        <div className="relative flex-1"><Search size={16} className="pointer-events-none absolute left-3.5 top-[14px] text-slate-400" /><Field id="customer-search" label="Search customers" name="customer-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, or customer ID" className="pl-10" /></div>
        <SelectField label="Account status" name="customer-status" value={status} onChange={(event) => setStatus(event.target.value)} className="w-full sm:w-44"><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></SelectField>
      </div>
      {loading ? <div role="status" className="space-y-4 p-6">{Array.from({ length: 5 }, (_, index) => <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />)}</div> : filtered.length === 0 ? <EmptyState title={query || status !== "all" ? "No matching customers" : "No customers yet"} description={query || status !== "all" ? "Try changing the search or status filter." : "Customer accounts will appear here when registered."} /> : <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead><tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-400"><th className="px-5 py-3.5 font-semibold">Customer</th><th className="px-4 py-3.5 font-semibold">Joined</th><th className="px-4 py-3.5 font-semibold">Status</th><th className="px-4 py-3.5 text-right font-semibold">Profile</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{filtered.map((customer) => <tr key={customer.id} className="hover:bg-slate-50/60">
            <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange-50 text-sm font-bold text-orange-700">{customer.name.slice(0, 1).toUpperCase()}</span><div className="min-w-0"><Link to={`/admin/customers/${customer.id}`} className="block truncate font-semibold text-slate-800 hover:text-orange-600">{customer.name}</Link><span className="block truncate text-xs text-slate-500">{customer.email}</span></div></div></td>
            <td className="px-4 py-4 text-slate-600">{customer.createdAt ? formatDate(customer.createdAt) : "—"}</td><td className="px-4 py-4"><StatusBadge status={customer.isActive ? "active" : "inactive"} /></td>
            <td className="px-4 py-4 text-right"><Link to={`/admin/customers/${customer.id}`} aria-label={`View ${customer.name}`} className="inline-flex rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"><UserRound size={17} /></Link></td>
          </tr>)}</tbody>
        </table>
      </div>}
    </Card>
  </>;
}
