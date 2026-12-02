
import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;

if (!ACCESS_TOKEN_SECRET) {
  throw new Error("ACCESS_TOKEN_SECRET is missing from environment variables");
}

// Generate Access Token
export const generationAccessToken = (userId: string ,   role: string): string => {
  const payload = { userId, role };
  const expiresIn = "15m";

  const token = jwt.sign(payload, ACCESS_TOKEN_SECRET, {
    expiresIn: expiresIn,
  });

  return token;
};

// Verify Access Token
export const AuthMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.cookies?.accessToken;

    if (!token) {
      return res.status(401).json({
        isSuccess: false,
        message: "Oops! access token is required",
      });
    }

    const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET);

    (req as any).user = decoded;

    next();

  } catch (error) {
    return res.status(401).json({
      isSuccess: false,
      message: "Oops! invalid or expired token",
    });
  }
};  

export const OptionalAuthMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const token = req.cookies?.accessToken;
  if (token) {
    try {
      (req as any).user = jwt.verify(token, ACCESS_TOKEN_SECRET);
    } catch {
      // Public catalog requests remain available when a browser has an expired session.
    }
  }
  next();
};





export const RoleMiddleware = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = (req as any).user;

      if (!user || !roles.includes(user.role)) {
        return res.status(403).json({
          isSuccess: false,
          message: "Oops! you don't have permission",
        });
      }

      next();

    } catch (error) {
      return res.status(500).json({
        isSuccess: false,
        message: "Oops! something went wrong with server occured",
      });
    }
  };
};
