
import { Router } from "express";

import {
  CreateProduct,
  GetAllProducts,
  GetOneProduct,
  UpdateProduct,
  DeleteProduct,
} from "../controllers/products.controller";

import {
  AuthMiddleware,
  OptionalAuthMiddleware,
  RoleMiddleware,
} from "../helpers/jwt";

const router = Router();

router.post("/create", AuthMiddleware, RoleMiddleware("admin"), CreateProduct);

router.get("/all", OptionalAuthMiddleware, GetAllProducts);

router.get("/:id", OptionalAuthMiddleware, GetOneProduct);

router.put("/update/:id", AuthMiddleware, RoleMiddleware("admin"), UpdateProduct);

router.delete("/delete/:id", AuthMiddleware, RoleMiddleware("admin"), DeleteProduct);

export default router;
