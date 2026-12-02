"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = require("../controllers/user.controller");
const jwt_1 = require("../helpers/jwt");
const router = (0, express_1.Router)();
// Register & Login
router.post("/register", user_controller_1.RegisterUser);
router.post("/login", user_controller_1.LoginUser);
// Get Users
router.get("/all", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("admin"), user_controller_1.GetAllUsers);
router.get("/:id", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("admin"), user_controller_1.GetUser);
// Update & Delete
router.put("/update/:id", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("admin"), user_controller_1.UpdateUser);
router.delete("/delete/:id", jwt_1.AuthMiddleware, (0, jwt_1.RoleMiddleware)("admin"), user_controller_1.DeleteUser);
exports.default = router;
//# sourceMappingURL=user.route.js.map