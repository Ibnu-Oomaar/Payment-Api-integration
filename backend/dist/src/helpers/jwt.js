"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoleMiddleware = exports.OptionalAuthMiddleware = exports.AuthMiddleware = exports.generationAccessToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;
if (!ACCESS_TOKEN_SECRET) {
    throw new Error("ACCESS_TOKEN_SECRET is missing from environment variables");
}
// Generate Access Token
const generationAccessToken = (userId, role) => {
    const payload = { userId, role };
    const expiresIn = "15m";
    const token = jsonwebtoken_1.default.sign(payload, ACCESS_TOKEN_SECRET, {
        expiresIn: expiresIn,
    });
    return token;
};
exports.generationAccessToken = generationAccessToken;
// Verify Access Token
const AuthMiddleware = (req, res, next) => {
    try {
        const token = req.cookies?.accessToken;
        if (!token) {
            return res.status(401).json({
                isSuccess: false,
                message: "Oops! access token is required",
            });
        }
        const decoded = jsonwebtoken_1.default.verify(token, ACCESS_TOKEN_SECRET);
        req.user = decoded;
        next();
    }
    catch (error) {
        return res.status(401).json({
            isSuccess: false,
            message: "Oops! invalid or expired token",
        });
    }
};
exports.AuthMiddleware = AuthMiddleware;
const OptionalAuthMiddleware = (req, _res, next) => {
    const token = req.cookies?.accessToken;
    if (token) {
        try {
            req.user = jsonwebtoken_1.default.verify(token, ACCESS_TOKEN_SECRET);
        }
        catch {
            // Public catalog requests remain available when a browser has an expired session.
        }
    }
    next();
};
exports.OptionalAuthMiddleware = OptionalAuthMiddleware;
const RoleMiddleware = (...roles) => {
    return (req, res, next) => {
        try {
            const user = req.user;
            if (!user || !roles.includes(user.role)) {
                return res.status(403).json({
                    isSuccess: false,
                    message: "Oops! you don't have permission",
                });
            }
            next();
        }
        catch (error) {
            return res.status(500).json({
                isSuccess: false,
                message: "Oops! something went wrong with server occured",
            });
        }
    };
};
exports.RoleMiddleware = RoleMiddleware;
//# sourceMappingURL=jwt.js.map