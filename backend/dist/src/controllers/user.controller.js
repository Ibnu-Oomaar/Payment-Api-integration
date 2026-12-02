"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeleteUser = exports.UpdateUser = exports.GetAllUsers = exports.GetUser = exports.LoginUser = exports.RegisterUser = void 0;
const prisma_1 = __importDefault(require("../helpers/prisma"));
const argon2_1 = __importDefault(require("argon2"));
const jwt_1 = require("../helpers/jwt");
const RegisterUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! plese the fields is not complete",
            });
        }
        const isTaken_email = await prisma_1.default.user.findUnique({
            where: {
                email: email.toLowerCase(),
            },
        });
        if (isTaken_email) {
            return res.status(409).json({
                isSuccess: false,
                message: "Oops! email is already taken",
            });
        }
        const hashedPassword = await argon2_1.default.hash(password);
        const CreateUser = await prisma_1.default.user.create({
            data: {
                name,
                email: email.toLowerCase(),
                password: hashedPassword,
                role: "customer",
            },
        });
        if (!CreateUser) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! user not created",
            });
        }
        else {
            return res.status(201).json({
                isSuccess: true,
                message: "user created successfully",
            });
        }
    }
    catch (error) {
        res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.RegisterUser = RegisterUser;
/// login
const LoginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! the user is not found, please check the email and password",
            });
        }
        const UserId = await prisma_1.default.user.findUnique({
            where: {
                email: email.toLowerCase(),
            },
        });
        if (!UserId) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! user not found",
            });
        }
        const verifyPassword = await argon2_1.default.verify(UserId.password, password);
        if (!verifyPassword) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! incorrect password",
            });
        }
        if (!UserId.isActive) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! user is inactive",
            });
        }
        // Generate Access Token
        const AccessToken = (0, jwt_1.generationAccessToken)(UserId.id, UserId.role);
        // Store Access Token in Cookie
        res.cookie("accessToken", AccessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 15 * 60 * 1000,
        });
        return res.status(200).json({
            isSuccess: true,
            message: "Login successful",
            user: {
                id: UserId.id,
                name: UserId.name,
                email: UserId.email,
                role: UserId.role,
                isActive: UserId.isActive,
                accessToken: AccessToken,
            },
        });
    }
    catch (error) {
        console.log("LOGIN ERROR:", error);
        res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.LoginUser = LoginUser;
const GetUser = async (req, res) => {
    try {
        const userId = req.user.userId;
        const UserId = await prisma_1.default.user.findUnique({
            where: {
                id: userId,
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                createdAt: true,
            },
        });
        if (!UserId) {
            return res.status(404).json({
                isSuccess: false,
                message: "Oops! user not found",
            });
        }
        return res.status(200).json({
            isSuccess: true,
            message: "User found successfully",
            user: UserId,
        });
    }
    catch (error) {
        return res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.GetUser = GetUser;
const GetAllUsers = async (req, res) => {
    try {
        const GetUsers = await prisma_1.default.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                createdAt: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        });
        return res.status(200).json({
            isSuccess: true,
            message: "Users fetched successfully",
            totalUsers: GetUsers.length,
            users: GetUsers,
        });
    }
    catch (error) {
        console.log("GET ALL USERS ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.GetAllUsers = GetAllUsers;
const UpdateUser = async (req, res) => {
    try {
        const id = req.params.id;
        if (!id || Array.isArray(id)) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! invalid user ID",
            });
        }
        const { name, email, password, isActive } = req.body;
        const UserId = await prisma_1.default.user.findUnique({
            where: {
                id: id,
            },
        });
        if (!UserId) {
            return res.status(404).json({
                isSuccess: false,
                message: "Oops! user not found",
            });
        }
        const UpdateUser = await prisma_1.default.user.update({
            where: {
                id: id,
            },
            data: {
                ...(name && { name }),
                ...(email && { email: email.toLowerCase() }),
                ...(password && { password: await argon2_1.default.hash(password) }),
                ...(typeof isActive === "boolean" && { isActive }),
            },
        });
        return res.status(200).json({
            isSuccess: true,
            message: "User updated successfully",
            user: {
                id: UpdateUser.id,
                name: UpdateUser.name,
                email: UpdateUser.email,
                role: UpdateUser.role,
                isActive: UpdateUser.isActive,
            },
        });
    }
    catch (error) {
        console.log("UPDATE USER ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.UpdateUser = UpdateUser;
const DeleteUser = async (req, res) => {
    try {
        const id = req.params.id;
        if (!id || Array.isArray(id)) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! invalid user ID",
            });
        }
        const UserId = await prisma_1.default.user.findUnique({
            where: {
                id: id,
            },
        });
        if (!UserId) {
            return res.status(404).json({
                isSuccess: false,
                message: "Oops! user not found",
            });
        }
        await prisma_1.default.user.delete({
            where: {
                id: id,
            },
        });
        return res.status(200).json({
            isSuccess: true,
            message: "User deleted successfully",
        });
    }
    catch (error) {
        console.log("DELETE USER ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.DeleteUser = DeleteUser;
//# sourceMappingURL=user.controller.js.map