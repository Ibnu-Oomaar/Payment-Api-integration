import axios from "axios";
import type { AdminUser, Customer, Payment, PaymentMethod, Product } from "./types";

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || "http://localhost:6060/api").replace(/\/+$/, ""),
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      window.dispatchEvent(new Event("paytest:unauthorized"));
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body: unknown = error.response?.data;
    const message = body && typeof body === "object" && "message" in body ? body.message : undefined;
    if (typeof message === "string" && message.trim()) return message;
    if (!error.response) return "The server could not be reached. Check your connection and try again.";
  }
  return "Something went wrong. Please try again.";
}

export function isUnauthorizedError(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ isSuccess: boolean; message: string; user: AdminUser }>(
      "/user/login",
      { email, password },
    ),
  getUser: (id: string) =>
    api.get<{ isSuccess: boolean; user: AdminUser }>(`/user/${encodeURIComponent(id)}`),
  register: (data: { name: string; email: string; password: string }) =>
    api.post<{ isSuccess: boolean; message: string }>("/user/register", data),
};

export const productsApi = {
  list: () => api.get<{ products: Product[] }>("/product/all"),
  get: (id: string) => api.get<{ product: Product }>(`/product/${encodeURIComponent(id)}`),
  create: (data: Pick<Product, "name" | "description" | "imageUrl" | "price" | "currency" | "stock" | "isActive">) =>
    api.post<{ message: string; product: Product }>("/product/create", data),
  update: (id: string, data: Partial<Pick<Product, "name" | "description" | "imageUrl" | "price" | "currency" | "stock" | "isActive">>) =>
    api.put<{ message: string; product: Product }>(`/product/update/${encodeURIComponent(id)}`, data),
  delete: (id: string) =>
    api.delete<{ message: string }>(`/product/delete/${encodeURIComponent(id)}`),
};

export const customersApi = {
  list: () => api.get<{ users: Customer[] }>("/user/all"),
  get: (id: string) => api.get<{ user: Customer }>(`/user/${encodeURIComponent(id)}`),
  update: (id: string, data: { name: string; email: string }) =>
    api.put<{ user: Customer }>(`/user/update/${encodeURIComponent(id)}`, data),
};

export const paymentsApi = {
  list: () => api.get<{ payments: Payment[] }>("/payment/all"),
  create: (data: { productId: string; paymentMethod: PaymentMethod; customerPhone: string }) =>
    api.post<{ isSuccess: boolean; message: string; payment?: Payment; reference?: string }>("/payment/create", data),
  verify: (reference: string) =>
    api.post<{ isSuccess: boolean; message: string; payment?: Payment }>(
      `/payment/verify/${encodeURIComponent(reference)}`,
    ),
};

export default api;
