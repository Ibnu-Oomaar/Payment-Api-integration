import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Pencil } from "lucide-react";
import { getErrorMessage, productsApi } from "../api";
import { Card, Notice, PageHeader, StatusBadge } from "../components/ui";
import { formatDate, formatMoney } from "../components/format";
import type { Product } from "../types";

export default function ProductDetails() {
  const { id = "" } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    productsApi.get(id).then(({ data }) => { if (active) setProduct(data.product); })
      .catch((reason: unknown) => { if (active) setError(getErrorMessage(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  return <>
    <PageHeader eyebrow="Catalog" title="Product details" description="Product record from the PayTest backend." action={<Link to="/admin/products" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"><ArrowLeft size={16} /> Products</Link>} />
    {error && <Notice>{error}</Notice>}
    {loading ? <Card className="h-64 animate-pulse bg-slate-100" /> : product && <Card className="max-w-3xl p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div><h2 className="text-xl font-bold text-slate-900">{product.name}</h2><p className="mt-1 break-all font-mono text-xs text-slate-400">{product.id}</p></div>
        <Link to={`/admin/products/${product.id}/edit`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"><Pencil size={15} />Edit product</Link>
      </div>
      {product.imageUrl && <img src={product.imageUrl} alt={product.name} className="mt-5 max-h-72 w-full rounded-xl bg-slate-100 object-contain" />}
      <p className="mt-5 whitespace-pre-wrap text-sm leading-6 text-slate-600">{product.description || "No description provided."}</p>
      <dl className="grid gap-x-8 gap-y-6 pt-6 sm:grid-cols-2">
        <Detail label="Price" value={formatMoney(product.price, product.currency)} />
        <Detail label="Currency" value={product.currency} />
        <Detail label="Available stock" value={String(product.stock)} />
        <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Catalog status</dt><dd className="mt-2"><StatusBadge status={product.isActive ? "published" : "unpublished"} /></dd></div>
        <Detail label="Created" value={formatDate(product.createdAt)} />
        <Detail label="Last updated" value={formatDate(product.updatedAt)} />
      </dl>
    </Card>}
    {!loading && !error && !product && <Card><p className="p-8 text-sm text-slate-500">Product not found.</p></Card>}
  </>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</dt><dd className="mt-2 break-words text-sm font-semibold text-slate-800">{value}</dd></div>;
}
