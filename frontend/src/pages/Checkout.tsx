import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, CircleX, Clock3, CreditCard, ShieldCheck } from "lucide-react";
import { getErrorMessage, isUnauthorizedError, paymentsApi, productsApi } from "../api";
import { Button, Card, Field, Notice, SelectField, StatusBadge } from "../components/ui";
import { formatMoney } from "../components/format";
import { CUSTOMER_ID_KEY } from "./CustomerAuth";
import type { PaymentMethod, PaymentStatus, Product } from "../types";

const SELECTED_PRODUCT_KEY = "selectedProductId";
const providers: { id: PaymentMethod; name: string }[] = [
  { id: "zaad", name: "ZAAD" },
  { id: "waafi", name: "WAAFI" },
  { id: "premier_wallet", name: "Premier Wallet" },
  { id: "edahab", name: "eDahab" },
];

export default function Checkout() {
  const navigate = useNavigate();
  const [productId] = useState(() => sessionStorage.getItem(SELECTED_PRODUCT_KEY));
  const [product, setProduct] = useState<Product | null>(null);
  const [loadingProduct, setLoadingProduct] = useState(() => Boolean(sessionStorage.getItem(SELECTED_PRODUCT_KEY)));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  const [status, setStatus] = useState<PaymentStatus | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("zaad");
  const [customerPhone, setCustomerPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!sessionStorage.getItem(CUSTOMER_ID_KEY)) {
      navigate("/login", { replace: true });
      return;
    }
    if (!productId) return;
    let active = true;
    productsApi.get(productId).then(({ data }) => {
      if (active) setProduct(data.product);
    }).catch((reason: unknown) => {
      if (!active) return;
      if (isUnauthorizedError(reason)) {
        sessionStorage.removeItem(CUSTOMER_ID_KEY);
        navigate("/login", { replace: true });
        return;
      }
      setError(getErrorMessage(reason));
    }).finally(() => {
      if (active) setLoadingProduct(false);
    });
    return () => { active = false; };
  }, [navigate, productId]);

  async function createPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!product || !customerPhone.trim()) {
      setError("Enter the phone number for your selected payment provider.");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await paymentsApi.create({
        productId: product.id,
        paymentMethod,
        customerPhone: customerPhone.trim(),
      });
      setMessage(data.message);
      if (data.payment) {
        setReference(data.payment.reference);
        setStatus(data.payment.status);
        if (data.payment.status !== "failed") {
          setProduct((current) => current ? { ...current, stock: Math.max(0, current.stock - 1) } : current);
        }
        if (data.payment.status === "success") sessionStorage.removeItem(SELECTED_PRODUCT_KEY);
      } else if (data.reference) {
        setReference(data.reference);
        setStatus("pending");
        setProduct((current) => current ? { ...current, stock: Math.max(0, current.stock - 1) } : current);
      } else {
        throw new Error(data.message || "The payment provider did not return a transaction.");
      }
    } catch (reason) {
      if (isUnauthorizedError(reason)) {
        sessionStorage.removeItem(CUSTOMER_ID_KEY);
        navigate("/login", { replace: true });
        return;
      }
      setError(reason instanceof Error && !("isAxiosError" in reason) ? reason.message : getErrorMessage(reason));
    } finally {
      setSubmitting(false);
    }
  }

  async function verifyPayment() {
    if (!reference) return;
    setError("");
    setVerifying(true);
    try {
      const { data } = await paymentsApi.verify(reference);
      if (data.payment) {
        setStatus(data.payment.status);
        if (data.payment.status === "success") sessionStorage.removeItem(SELECTED_PRODUCT_KEY);
      }
      setMessage(data.message);
      if (!data.payment && data.isSuccess) {
        setError("The API confirmed the transaction but returned no payment details.");
      }
    } catch (reason) {
      if (isUnauthorizedError(reason)) {
        sessionStorage.removeItem(CUSTOMER_ID_KEY);
        navigate("/login", { replace: true });
        return;
      }
      setError(getErrorMessage(reason));
    } finally {
      setVerifying(false);
    }
  }

  const currencyMethods = providers.filter((provider) => product?.currency !== "SLSH" || provider.id !== "premier_wallet");
  const canPurchase = Boolean(product?.isActive && product.stock > 0);
  const isPending = status === "pending";
  const StatusIcon = status === "success" ? CheckCircle2 : status === "failed" || status === "cancelled" ? CircleX : Clock3;
  const checkoutError = error || (!productId ? "Choose a product from the catalog before checkout." : "");

  return (
    <main className="min-h-screen bg-[#f5f7fa] px-4 py-8 sm:px-7 lg:py-12">
      <div className="mx-auto max-w-5xl">
        <div className="mb-7 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"><ArrowLeft size={16} /> Product catalog</Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500"><ShieldCheck size={15} className="text-emerald-600" /> Secure checkout</span>
        </div>
        <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-600">PayTest checkout</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Complete your test payment</h1><p className="mt-2 text-sm text-slate-500">The final amount is checked against the selected product by the backend.</p></div>
        {checkoutError && <div className="mb-5"><Notice>{checkoutError} {!productId && <Link to="/" className="ml-1 font-semibold underline">Browse products</Link>}</Notice></div>}
        {loadingProduct ? <div role="status" className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]"><div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" /><div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" /></div> : product && <>
          <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_.9fr]">
            <Card className="overflow-hidden">
              <div className="flex aspect-[16/9] items-center justify-center bg-slate-100">
                {product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" /> : <div className="text-sm text-slate-400">Product image unavailable</div>}
              </div>
              <div className="p-5 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-orange-600">Selected product</p>
                <h2 className="mt-2 text-xl font-bold text-slate-900">{product.name}</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{product.description || "No product description provided."}</p>
                <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-4">
                  <div><p className="text-xs text-slate-500">Price from product record</p><p className="mt-1 text-2xl font-bold text-slate-900">{formatMoney(product.price, product.currency)}</p></div>
                  <p className={`text-sm font-semibold ${canPurchase ? "text-emerald-700" : "text-red-600"}`}>{canPurchase ? `${product.stock} available` : product.isActive ? "Out of stock" : "Not published"}</p>
                </div>
              </div>
            </Card>

            <div className="space-y-5">
              {status ? <Card className="p-5 sm:p-6">
                <div className="flex items-start gap-3"><StatusIcon size={22} className={status === "success" ? "text-emerald-600" : status === "failed" || status === "cancelled" ? "text-red-600" : "text-amber-600"} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold text-slate-900">Payment status</h2><StatusBadge status={status} /></div><p className="mt-2 text-sm leading-6 text-slate-600">{message}</p>{reference && <p className="mt-3 break-all font-mono text-xs text-slate-500">Reference: {reference}</p>}</div></div>
                {isPending && <Button type="button" className="mt-5 w-full" variant="secondary" loading={verifying} onClick={() => void verifyPayment()}>{verifying ? "Checking provider" : "Check payment status"}</Button>}
                {status === "success" && <div className="mt-5"><Notice kind="success">Payment success was confirmed by the backend.</Notice></div>}
                {(status === "failed" || status === "cancelled") && <p className="mt-4 text-xs text-slate-500">This transaction is final. You can start a new attempt from the product catalog.</p>}
              </Card> : <Card className="p-5 sm:p-6">
                <div className="mb-5 flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-orange-600"><CreditCard size={19} /></span><div><h2 className="font-semibold text-slate-900">Payment method</h2><p className="mt-1 text-sm text-slate-500">Choose a provider and enter the phone number to approve the test payment.</p></div></div>
                {!canPurchase ? <Notice kind="info">This product is not currently available for purchase.</Notice> : <form onSubmit={createPayment} className="space-y-5">
                  <SelectField label="Provider" name="payment-method" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}>
                    {currencyMethods.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}
                  </SelectField>
                  <Field label="Provider phone number" name="customer-phone" type="tel" autoComplete="tel" required value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="Enter your wallet phone number" hint="Use the phone number registered with the selected provider." />
                  <Button type="submit" className="w-full" loading={submitting}>{submitting ? "Sending payment request" : `Pay ${formatMoney(product.price, product.currency)}`}</Button>
                  <p className="text-center text-xs leading-5 text-slate-500">The payment is not considered successful until the backend confirms the provider result.</p>
                </form>}
              </Card>}
              <Link to="/" onClick={() => { if (status === "success") sessionStorage.removeItem(SELECTED_PRODUCT_KEY); }} className="block text-center text-sm font-medium text-slate-500 hover:text-slate-900">Back to product catalog</Link>
            </div>
          </div>
        </>}
        {!loadingProduct && !product && !error && <Card className="p-8 text-center"><p className="font-semibold text-slate-800">Product unavailable</p><Link to="/" className="mt-3 inline-block text-sm font-semibold text-orange-600">Return to catalog</Link></Card>}
      </div>
    </main>
  );
}
