import { Router } from "express";

import {
  RegisterUser,
  LoginUser,
  GetUser,
  GetAllUsers,
  UpdateUser,
  DeleteUser,
} from "../controllers/user.controller";

import {
  AuthMiddleware,
  RoleMiddleware,
} from "../helpers/jwt";

const router = Router();

// Register & Login
router.post("/register", RegisterUser);
router.post("/login", LoginUser);

// Get Users
router.get("/all", AuthMiddleware, RoleMiddleware("admin"), GetAllUsers);
router.get("/:id", AuthMiddleware, RoleMiddleware("admin"), GetUser);

// Update & Delete
router.put("/update/:id", AuthMiddleware, RoleMiddleware("admin"), UpdateUser);
router.delete("/delete/:id", AuthMiddleware, RoleMiddleware("admin"), DeleteUser);

export default router;