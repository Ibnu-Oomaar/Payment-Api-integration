import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { getErrorMessage, productsApi } from "../api";
import { Card, ConfirmDialog, EmptyState, Field, Notice, PageHeader, SelectField, StatusBadge } from "../components/ui";
import { formatMoney } from "../components/format";
import type { Product } from "../types";

export default function Products() {
  const location = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [target, setTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [success, setSuccess] = useState(() => {
    const state = location.state;
    return state && typeof state === "object" && "success" in state && typeof state.success === "string" ? state.success : "";
  });

  function load() {
    setLoading(true);
    setError("");
    productsApi.list().then(({ data }) => setProducts(data.products))
      .catch((reason: unknown) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  }
  useEffect(() => {
    let active = true;
    productsApi.list().then(({ data }) => { if (active) setProducts(data.products); })
      .catch((reason: unknown) => { if (active) setError(getErrorMessage(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => products.filter((product) => {
    const matchesQuery = product.name.toLowerCase().includes(query.toLowerCase()) || product.id.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === "all" || (status === "active" ? product.isActive : !product.isActive);
    return matchesQuery && matchesStatus;
  }), [products, query, status]);

  async function deleteProduct() {
    if (!target) return;
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await productsApi.delete(target.id);
      setProducts((current) => current.filter((product) => product.id !== target.id));
      setTarget(null);
      setSuccess("Product deleted.");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setDeleting(false);
    }
  }

  return <>
    <PageHeader eyebrow="Catalog" title="Products" description={`${products.length} product${products.length === 1 ? "" : "s"} in your test catalog.`} action={<Link to="/admin/products/new" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-orange-500/20 transition-colors hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"><Plus size={17} />Add product</Link>} />
    {error && !target && <div className="mb-5"><Notice>{error} <button type="button" onClick={load} className="ml-1 font-semibold underline">Reload</button></Notice></div>}
    {success && <div className="mb-5"><Notice kind="success">{success}</Notice></div>}
    <Card>
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-end sm:px-5">
        <div className="relative flex-1"><Search size={16} className="pointer-events-none absolute left-3.5 top-[14px] text-slate-400" /><Field id="product-search" label="Search products" name="product-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or product ID" className="pl-10" /></div>
        <SelectField label="Publication" name="product-status" value={status} onChange={(event) => setStatus(event.target.value)} className="w-full sm:w-44"><option value="all">All products</option><option value="active">Published</option><option value="inactive">Unpublished</option></SelectField>
      </div>
      {loading ? <TableLoading /> : filtered.length === 0 ? <EmptyState title={query || status !== "all" ? "No matching products" : "No products yet"} description={query || status !== "all" ? "Try changing the search or status filter." : "Create a product to make it available in the test catalog."} /> : <div className="overflow-x-auto">
        <table className="w-full min-w-[690px] text-left text-sm">
          <thead><tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-400"><th className="px-5 py-3.5 font-semibold">Product</th><th className="px-4 py-3.5 font-semibold">Price</th><th className="px-4 py-3.5 font-semibold">Stock</th><th className="px-4 py-3.5 font-semibold">Status</th><th className="px-4 py-3.5 text-right font-semibold">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{filtered.map((product) => <tr key={product.id} className="hover:bg-slate-50/60">
            <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100">{product.imageUrl && <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />}</span><div className="min-w-0"><Link to={`/admin/products/${product.id}`} className="block truncate font-semibold text-slate-800 hover:text-orange-600">{product.name}</Link><span className="mt-1 block max-w-56 truncate font-mono text-[11px] text-slate-400">{product.id}</span></div></div></td>
            <td className="px-4 py-4 font-medium text-slate-700">{formatMoney(product.price, product.currency)}</td>
            <td className="px-4 py-4 text-slate-600">{product.stock}</td><td className="px-4 py-4"><StatusBadge status={product.isActive ? "published" : "unpublished"} /></td>
            <td className="px-4 py-4"><div className="flex justify-end gap-1">
              <Link to={`/admin/products/${product.id}`} aria-label={`View ${product.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"><Eye size={16} /></Link>
              <Link to={`/admin/products/${product.id}/edit`} aria-label={`Edit ${product.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"><Pencil size={16} /></Link>
              <button type="button" aria-label={`Delete ${product.name}`} onClick={() => setTarget(product)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"><Trash2 size={16} /></button>
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>}
    </Card>
    <ConfirmDialog open={Boolean(target)} title="Delete product?" description={`“${target?.name || "This product"}” will be permanently removed from the catalog. This action cannot be undone.`} confirmLabel="Delete product" loading={deleting} error={target ? error : undefined} onCancel={() => { setTarget(null); setError(""); }} onConfirm={() => void deleteProduct()} />
  </>;
}

function TableLoading() {
  return <div role="status" className="space-y-4 p-6">{Array.from({ length: 5 }, (_, index) => <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />)}</div>;
}
