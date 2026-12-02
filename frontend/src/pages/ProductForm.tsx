import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getErrorMessage, productsApi } from "../api";
import { Button, Card, Field, Notice, PageHeader, SelectField } from "../components/ui";
import type { Product } from "../types";

export default function ProductForm() {
  const { id } = useParams();
  const edit = Boolean(id);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [stock, setStock] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    let active = true;
    productsApi.get(id).then(({ data }) => {
      if (!active) return;
      const product: Product = data.product;
      setName(product.name);
      setDescription(product.description || "");
      setImageUrl(product.imageUrl || "");
      setPrice(String(product.price));
      setCurrency(product.currency);
      setStock(String(product.stock));
      setIsActive(product.isActive);
    }).catch((reason: unknown) => { if (active) setError(getErrorMessage(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const numericPrice = Number(price);
    const numericStock = Number(stock);
    if (!name.trim() || !description.trim() || !imageUrl.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0 || !Number.isInteger(numericStock) || numericStock < 0) {
      setError("Enter the product name, description, image URL, a positive price, and a whole-number stock value of zero or more.");
      return;
    }
    try {
      const image = new URL(imageUrl);
      if (!["http:", "https:"].includes(image.protocol)) throw new Error();
    } catch {
      setError("Enter a valid HTTP or HTTPS image URL.");
      return;
    }
    setSaving(true);
    try {
      const { data } = id
        ? await productsApi.update(id, { name: name.trim(), description: description.trim(), imageUrl: imageUrl.trim(), price: numericPrice, currency, stock: numericStock, isActive })
        : await productsApi.create({ name: name.trim(), description: description.trim(), imageUrl: imageUrl.trim(), price: numericPrice, currency, stock: numericStock, isActive });
      navigate("/admin/products", { replace: true, state: { success: data.message } });
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  return <>
    <PageHeader eyebrow="Catalog" title={edit ? "Edit product" : "Add product"} description={edit ? "Update the product details used in the test catalog." : "Create a product for payment testing."} action={<Link to="/admin/products" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"><ArrowLeft size={16} /> Products</Link>} />
    {error && <div className="mb-5"><Notice>{error}</Notice></div>}
    {loading ? <Card className="h-64 animate-pulse bg-slate-100" /> : <Card className="max-w-3xl p-5 sm:p-7">
      <form onSubmit={submit} className="space-y-5">
        <Field label="Product name" name="name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Payment test item" hint="Use a clear name that customers can recognize." />
        <div className="space-y-1.5">
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">Description<span className="ml-1 text-orange-600" aria-hidden="true">*</span></label>
          <textarea id="description" name="description" required maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} rows={4} placeholder="Describe this product for the public catalog." className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100" />
          <p className="text-xs text-slate-500">Displayed on the public product catalog and checkout.</p>
        </div>
        <Field label="Product image URL" name="imageUrl" type="url" required value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://example.com/product-image.jpg" hint="Use an accessible HTTPS image URL." />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Price" name="price" type="number" inputMode="decimal" min="0.01" step="0.01" required value={price} onChange={(event) => setPrice(event.target.value)} placeholder="0.00" />
          <SelectField label="Currency" name="currency" value={currency} onChange={(event) => setCurrency(event.target.value)}><option value="USD">USD</option><option value="SLSH">SLSH</option></SelectField>
          <Field label="Available stock" name="stock" type="number" inputMode="numeric" min="0" step="1" required value={stock} onChange={(event) => setStock(event.target.value)} placeholder="0" />
        </div>
        <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
          <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-orange-500 focus-visible:ring-2 focus-visible:ring-orange-500" />
          <span><span className="block text-sm font-semibold text-slate-800">Publish in public catalog</span><span className="mt-1 block text-xs text-slate-500">Unpublished products remain in admin and cannot be purchased.</span></span>
        </label>
        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
          <Link to="/admin/products" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">Cancel</Link>
          <Button type="submit" loading={saving}>{saving ? "Saving" : edit ? "Save changes" : "Create product"}</Button>
        </div>
      </form>
    </Card>}
  </>;
}
