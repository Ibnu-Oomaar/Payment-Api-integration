export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "customer";
  isActive: boolean;
  createdAt?: string;
};

export type Product = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: number | string;
  currency: string;
  stock: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Customer = AdminUser;

export type PaymentStatus = "pending" | "success" | "failed" | "cancelled";
export type PaymentMethod = "zaad" | "waafi" | "premier_wallet" | "edahab";

export type Payment = {
  id: string;
  reference: string;
  providerRef: string | null;
  amount: number | string;
  currency: string;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  customerPhone: string;
  description: string | null;
  providerResponse: string | null;
  userId: string;
  user?: Pick<AdminUser, "id" | "name" | "email">;
  product?: Pick<Product, "id" | "name" | "imageUrl" | "currency"> | null;
  productId: string | null;
  createdAt: string;
  updatedAt: string;
};
