import { Router } from "express";

import {
  CreatePayment,
  VerifyPayment,
  GetMyPayments,
  GetAllPayments,
} from "../controllers/payment.controller";

import {
  AuthMiddleware,
  RoleMiddleware,
} from "../helpers/jwt";

const router = Router();

router.post(
  "/create",
  AuthMiddleware,
  RoleMiddleware("customer", "admin"),
  CreatePayment
);

router.post(
  "/verify/:reference",
  AuthMiddleware,
  RoleMiddleware("customer", "admin"),
  VerifyPayment
);

router.get(
  "/my",
  AuthMiddleware,
  RoleMiddleware("customer", "admin"),
  GetMyPayments
);

router.get(
  "/all",
  AuthMiddleware,
  RoleMiddleware("admin"),
  GetAllPayments
);

export default router;