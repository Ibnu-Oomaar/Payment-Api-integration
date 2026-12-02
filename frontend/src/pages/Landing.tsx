
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowRight,
  ShieldCheck,
  Zap,
  CreditCard,
  Menu,
  X,
  RefreshCw,
} from "lucide-react";

type Product = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: number | string;
  currency: string;
  stock: number;
  isActive: boolean;
};

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:6060/api";
const CUSTOMER_ID_KEY = "paytest.customer.id";
const SELECTED_PRODUCT_KEY = "selectedProductId";

export default function Landing() {
  const navigate = useNavigate();
  const previewDialog = useRef<HTMLDialogElement>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);

  useEffect(() => {
    const dialog = previewDialog.current;
    if (!dialog) return;
    if (previewProduct && !dialog.open) dialog.showModal();
    else if (!previewProduct && dialog.open) dialog.close();
  }, [previewProduct]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(`${API_URL}/product/all`);

        const data = response.data;
        setProducts(
          Array.isArray(data)
            ? data
            : data.products ?? data.data ?? [],
        );
      } catch {
        setError("Unable to load products. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    void fetchProducts();
  }, []);

  const handleProductSelect = (productId: string) => {
    sessionStorage.setItem(SELECTED_PRODUCT_KEY, productId);
    navigate(sessionStorage.getItem(CUSTOMER_ID_KEY) ? "/checkout" : "/login");
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#171a21] text-[#f4f5f6]">
      <nav className="sticky top-0 z-50 border-b border-white/10 bg-[#171a21]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="/" className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f07836] text-xl font-black text-white">
              S
            </span>
            <span className="text-xl font-bold tracking-tight">
              Sifalo<span className="text-[#f07836]">Pay</span>
            </span>
          </a>

          <div className="hidden items-center gap-9 text-sm text-gray-400 md:flex">
            <a href="#products" className="transition hover:text-white">Products</a>
            <a href="#payments" className="transition hover:text-white">Payment Methods</a>
            <a href="#about" className="transition hover:text-white">About</a>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <a href="/login" className="px-5 py-3 text-sm font-medium text-gray-300 hover:text-white">
              Login
            </a>
            <a href="/register" className="rounded-xl bg-[#f07836] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#df6428]">
              Get Started <ArrowRight className="ml-2 inline" size={16} />
            </a>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="text-white md:hidden"
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {menuOpen && (
          <div className="space-y-4 border-t border-white/10 px-6 py-5 md:hidden">
            <a href="#products" onClick={() => setMenuOpen(false)} className="block text-gray-300">Products</a>
            <a href="#payments" onClick={() => setMenuOpen(false)} className="block text-gray-300">Payment Methods</a>
            <a href="/login" className="block text-gray-300">Login</a>
            <a href="/register" className="block font-semibold text-[#f07836]">Get Started</a>
          </div>
        )}
      </nav>

      <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 py-24 lg:grid-cols-2 lg:py-32">
        <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-[#f07836]/10 blur-[120px]" />

        <div className="relative z-10">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#f07836]/30 bg-[#f07836]/10 px-4 py-2 text-xs font-semibold text-[#ffad7c]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#f07836]" />
            Payment testing platform
          </div>

          <h1 className="max-w-2xl text-5xl font-bold leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl">
            Test payments.
            <br />
            <span className="text-[#f07836]">Build with confidence.</span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-8 text-gray-400">
            Explore products and test payment transactions through
            Somaliland's popular digital payment methods, all in one platform.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a href="#products" className="rounded-xl bg-[#f07836] px-7 py-4 font-semibold text-white transition hover:-translate-y-1 hover:bg-[#df6428]">
              Explore Products <ArrowRight className="ml-2 inline" size={18} />
            </a>
            <a href="/login" className="rounded-xl border border-white/15 px-7 py-4 font-semibold text-white transition hover:bg-white/5">
              Sign In
            </a>
          </div>

          <div className="mt-12 flex flex-wrap gap-7 text-sm text-gray-400">
            <span className="flex items-center gap-2"><ShieldCheck className="text-[#f07836]" size={18} /> Secure testing</span>
            <span className="flex items-center gap-2"><Zap className="text-[#f07836]" size={18} /> Fast integration</span>
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-0 rounded-3xl bg-[#f07836]/10 blur-3xl" />
          <div className="relative rounded-3xl border border-white/10 bg-[#20242d] p-7 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-6">
              <div>
                <p className="text-sm text-gray-400">Payment environment</p>
                <h3 className="mt-1 text-xl font-bold">SifaaloPay Gateway</h3>
              </div>
              <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">Ready to test</span>
            </div>

            <div className="my-7 rounded-2xl border border-white/10 bg-[#171a21] p-6">
              <p className="text-sm text-gray-500">Payment providers</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {["ZAAD", "WAAFI", "Premier Wallet", "eDahab"].map((name) => (
                  <div key={name} className="rounded-xl border border-white/10 bg-[#252a34] p-4 text-center font-semibold">
                    {name}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#f07836]/10 p-4">
              <div>
                <p className="text-xs text-gray-400">Payment testing</p>
                <p className="mt-1 font-semibold">One integrated platform</p>
              </div>
              <CreditCard className="text-[#f07836]" size={28} />
            </div>
          </div>
        </div>
      </section>

      <section id="products" className="mx-auto max-w-7xl px-6 py-24">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#f07836]">
              Product catalog
            </p>
            <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Explore our products<span className="text-[#f07836]">.</span>
            </h2>
            <p className="mt-4 max-w-xl text-gray-400">
              Select a product to begin your payment testing experience.
            </p>
          </div>
          <span className="text-sm text-gray-500">
            {products.length} published product{products.length === 1 ? "" : "s"}
          </span>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-72 animate-pulse rounded-2xl border border-white/10 bg-[#20242d]" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-10 text-center">
            <p className="text-red-400">{error}</p>
            <button onClick={() => window.location.reload()} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#f07836] px-5 py-3 font-semibold">
              <RefreshCw size={16} /> Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#20242d] px-6 py-16 text-center">
            <CreditCard className="mx-auto mb-4 text-gray-500" size={36} />
            <h3 className="text-xl font-semibold">No products available</h3>
            <p className="mt-2 text-gray-400">Products will appear here when they are added by the administrator.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <article key={product.id} className="group overflow-hidden rounded-2xl border border-white/10 bg-[#20242d] transition duration-300 hover:-translate-y-2 hover:border-[#f07836]/50">
                <div className="flex h-52 items-center justify-center overflow-hidden bg-[#252a34]">
              {product.imageUrl ? (
                <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  ) : (
                <div className="text-center text-gray-500"><CreditCard className="mx-auto mb-2 text-[#f07836]/60" size={44} /><span className="text-xs">Image not provided</span></div>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold">{product.name}</h3>
                  <p className="mt-3 min-h-12 text-sm leading-6 text-gray-400">
                {product.description || "No description provided."}
                  </p>
                  <div className="mt-6 flex items-center justify-between">
                    <p className="text-2xl font-bold text-[#f07836]">
                  {product.currency} {Number(product.price).toFixed(2)}
                    </p>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${product.stock > 0 ? "bg-green-500/10 text-green-400" : "bg-white/10 text-gray-400"}`}>{product.stock > 0 ? `${product.stock} available` : "Out of stock"}</span>
                  </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setPreviewProduct(product)} className="min-h-11 rounded-xl border border-white/15 px-3 text-sm font-semibold text-white transition hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f07836]">View details</button>
                <button type="button" disabled={product.stock <= 0} onClick={() => handleProductSelect(product.id)} className="min-h-11 rounded-xl bg-[#f07836] px-3 text-sm font-semibold text-white transition hover:bg-[#df6428] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f07836] disabled:cursor-not-allowed disabled:opacity-45">Buy now <ArrowRight className="ml-1 inline" size={15} /></button>
              </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <dialog
        ref={previewDialog}
        aria-labelledby="product-preview-title"
        onCancel={(event) => { event.preventDefault(); setPreviewProduct(null); }}
        onClose={() => setPreviewProduct(null)}
        className="m-auto w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-[#20242d] p-0 text-white shadow-2xl backdrop:bg-black/70"
      >
        {previewProduct && <div>
          <div className="relative flex max-h-[45vh] min-h-48 items-center justify-center overflow-hidden bg-[#252a34]">
            {previewProduct.imageUrl ? <img src={previewProduct.imageUrl} alt={previewProduct.name} className="h-full w-full object-cover" /> : <CreditCard className="text-[#f07836]/60" size={48} />}
          </div>
          <div className="p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffad7c]">Product details</p>
            <h2 id="product-preview-title" className="mt-2 text-2xl font-bold">{previewProduct.name}</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-400">{previewProduct.description || "No description provided."}</p>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-5">
              <div><p className="text-xs text-gray-500">Price</p><p className="mt-1 text-2xl font-bold text-[#f07836]">{previewProduct.currency} {Number(previewProduct.price).toFixed(2)}</p></div>
              <p className={`text-sm font-semibold ${previewProduct.stock > 0 ? "text-green-400" : "text-gray-400"}`}>{previewProduct.stock > 0 ? `${previewProduct.stock} available` : "Out of stock"}</p>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setPreviewProduct(null)} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm font-semibold text-white hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f07836]">Close</button>
              <button type="button" disabled={previewProduct.stock <= 0} onClick={() => { handleProductSelect(previewProduct.id); setPreviewProduct(null); }} className="min-h-11 rounded-xl bg-[#f07836] px-4 text-sm font-semibold text-white hover:bg-[#df6428] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f07836] disabled:cursor-not-allowed disabled:opacity-45">Buy now <ArrowRight className="ml-1 inline" size={15} /></button>
            </div>
          </div>
        </div>}
      </dialog>

      <section id="payments" className="border-y border-white/10 bg-[#20242d]/60">
        <div className="mx-auto max-w-7xl px-6 py-20 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f07836]">Supported providers</p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">Payment methods in one place.</h2>
          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
            {["ZAAD", "WAAFI", "Premier Wallet", "eDahab"].map((provider) => (
              <div key={provider} className="rounded-2xl border border-white/10 bg-[#171a21] px-5 py-8 text-lg font-bold transition hover:border-[#f07836]/50">
                {provider}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-7xl px-6 py-20 text-center">
        <h2 className="text-3xl font-bold sm:text-4xl">Ready to test your payment flow?</h2>
        <p className="mx-auto mt-4 max-w-xl text-gray-400">
          Choose a product and explore the payment testing process with SifaaloPay.
        </p>
        <a href="#products" className="mt-8 inline-flex items-center rounded-xl bg-[#f07836] px-7 py-4 font-semibold text-white hover:bg-[#df6428]">
          Browse Products <ArrowRight className="ml-2" size={18} />
        </a>
      </section>

      <footer className="border-t border-white/10 px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 text-sm text-gray-500">
          <p>© {new Date().getFullYear()} SifaaloPay. All rights reserved.</p>
          <p>Payment testing platform</p>
        </div>
      </footer>
    </main>
  );
}
