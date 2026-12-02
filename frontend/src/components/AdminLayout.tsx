import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Activity, BarChart3, CreditCard, LayoutDashboard, LogOut, Menu, Package,
  SearchCheck, Settings, Users, X,
} from "lucide-react";
import type { AdminUser } from "../types";

const navigation = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
  { to: "/admin/verify", label: "Verify transaction", icon: SearchCheck },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({ user, onSignOut }: { user: AdminUser; onSignOut: () => void }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-slate-900">
      <a href="#main-content" className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:ring-2 focus:ring-orange-500">Skip to content</a>
      {sidebarOpen && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside id="admin-navigation-panel" className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col bg-[#101c2d] text-white transition-transform duration-200 lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-6">
          <a href="/admin" className="flex items-center gap-3" aria-label="PayTest admin home">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-500 text-base font-black">P</span>
            <span className="text-lg font-bold tracking-tight">PayTest<span className="ml-1 font-medium text-slate-400">Admin</span></span>
          </a>
          <button type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"><X size={18} /></button>
        </div>

        <div className="px-4 pt-7">
          <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
          <nav aria-label="Admin navigation" className="space-y-1">
            {navigation.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${isActive ? "bg-orange-500 text-white shadow-md shadow-orange-950/20" : "text-slate-300 hover:bg-white/[0.07] hover:text-white"}`}
              >
                <Icon size={18} strokeWidth={1.8} />{label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mx-4 mt-auto mb-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange-500/15 text-sm font-bold text-orange-300">{user.name.slice(0, 1).toUpperCase()}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-slate-400">Administrator</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { onSignOut(); navigate("/admin/login", { replace: true }); }}
            className="mt-4 flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-sm text-slate-300 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-7 lg:px-9">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Open navigation" aria-expanded={sidebarOpen} aria-controls="admin-navigation-panel" onClick={() => setSidebarOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 lg:hidden"><Menu size={20} /></button>
            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex"><Activity size={15} /> Payment testing operations</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block"><span className="block text-sm font-semibold text-slate-800">{user.name}</span><span className="block text-xs text-slate-500">{user.email}</span></span>
            <button type="button" onClick={() => navigate("/admin/settings")} aria-label="Open account settings" className="grid h-10 w-10 place-items-center rounded-full bg-orange-100 text-sm font-bold text-orange-700 ring-2 ring-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">{user.name.slice(0, 1).toUpperCase()}</button>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] px-4 py-7 outline-none sm:px-7 lg:px-9 lg:py-9"><Outlet /></main>
      </div>
    </div>
  );
}
