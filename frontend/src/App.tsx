import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { authApi } from "./api";
import AdminLayout from "./components/AdminLayout";
import { EmptyState } from "./components/ui";
import type { AdminUser } from "./types";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import CustomerAuth from "./pages/CustomerAuth";
import Checkout from "./pages/Checkout";
import Dashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import Products from "./pages/Products";
import ProductForm from "./pages/ProductForm";
import ProductDetails from "./pages/ProductDetails";
import Customers from "./pages/Customers";
import CustomerDetails from "./pages/CustomerDetails";
import Payments from "./pages/Payments";
import PaymentDetails from "./pages/PaymentDetails";
import Verify from "./pages/Verify";
import Settings from "./pages/Settings";

const ADMIN_USER_KEY = "paytest.admin.id";

function App() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(localStorage.getItem(ADMIN_USER_KEY)));

  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem(ADMIN_USER_KEY);
      setUser(null);
    };
    window.addEventListener("paytest:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("paytest:unauthorized", handleUnauthorized);
  }, []);

  useEffect(() => {
    const userId = localStorage.getItem(ADMIN_USER_KEY);
    if (!userId) return;
    let active = true;
    authApi.getUser(userId)
      .then(({ data }) => {
        if (active && data.user.role === "admin" && data.user.isActive) setUser(data.user);
        else localStorage.removeItem(ADMIN_USER_KEY);
      })
      .catch(() => {
        localStorage.removeItem(ADMIN_USER_KEY);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => { active = false; };
  }, []);

  function signIn(nextUser: AdminUser) {
    localStorage.setItem(ADMIN_USER_KEY, nextUser.id);
    setUser(nextUser);
  }

  function signOut() {
    localStorage.removeItem(ADMIN_USER_KEY);
    setUser(null);
  }

  return (
    <BrowserRouter>
      {checkingSession ? (
        <div className="grid min-h-screen place-items-center bg-[#f5f7fa]"><div role="status" className="text-sm font-medium text-slate-500">Checking secure session…</div></div>
      ) : (
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<CustomerAuth mode="login" />} />
          <Route path="/register" element={<CustomerAuth mode="register" />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/admin/login" element={user ? <Navigate to="/admin" replace /> : <Login onLogin={signIn} />} />
          <Route path="/admin/*" element={user ? <AdminLayout user={user} onSignOut={signOut} /> : <Navigate to="/admin/login" replace />} >
            <Route index element={<Dashboard />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id/edit" element={<ProductForm />} />
            <Route path="products/:id" element={<ProductDetails />} />
            <Route path="customers" element={<Customers />} />
            <Route path="customers/:id" element={<CustomerDetails />} />
            <Route path="payments" element={<Payments />} />
            <Route path="payments/:id" element={<PaymentDetails />} />
            <Route path="verify" element={<Verify />} />
            <Route path="settings" element={user ? <Settings user={user} onUserUpdate={(updatedUser) => setUser(updatedUser)} /> : <Navigate to="/admin/login" replace />} />
            <Route path="*" element={<EmptyState title="Page not found" description="This admin page does not exist." />} />
          </Route>
          <Route path="*" element={<Landing />} />
        </Routes>
      )}
    </BrowserRouter>
  );
}

export default App;