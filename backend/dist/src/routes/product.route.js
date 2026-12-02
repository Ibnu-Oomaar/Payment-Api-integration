"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const products_controller_1 = require("../controllers/products.controller");
const jwt_1 = require("../helpers/jwt");
const router = (0, express_1.Router)();
router.post("/create", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("admin"), products_controller_1.CreateProduct);
router.get("/all", jwt_1.OptionalAuthMiddleware, products_controller_1.GetAllProducts);
router.get("/:id", jwt_1.OptionalAuthMiddleware, products_controller_1.GetOneProduct);
router.put("/update/:id", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("admin"), products_controller_1.UpdateProduct);
router.delete("/delete/:id", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("admin"), products_controller_1.DeleteProduct);
exports.default = router;
//# sourceMappingURL=product.route.js.map