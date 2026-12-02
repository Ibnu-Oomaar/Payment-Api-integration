"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const payment_controller_1 = require("../controllers/payment.controller");
const jwt_1 = require("../helpers/jwt");
const router = (0, express_1.Router)();
router.post("/create", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("customer", "admin"), payment_controller_1.CreatePayment);
router.post("/verify/:reference", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("customer", "admin"), payment_controller_1.VerifyPayment);
router.get("/my", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("customer", "admin"), payment_controller_1.GetMyPayments);
router.get("/all", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("admin"), payment_controller_1.GetAllPayments);
exports.default = router;
//# sourceMappingURL=payment.route.js.map