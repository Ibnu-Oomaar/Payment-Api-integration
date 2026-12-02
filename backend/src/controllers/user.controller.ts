import { Request, Response } from "express";
import prisma from "../helpers/prisma";
import argon2 from "argon2";
import { generationAccessToken } from "../helpers/jwt";

export const RegisterUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        isSuccess: false,
        message: "Oops! plese the fields is not complete",
      });
    }

    const isTaken_email = await prisma.user.findUnique({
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

    const hashedPassword = await argon2.hash(password);

    const CreateUser = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        role : role === 'admin' ? 'admin' : 'customer',
      },
    });

    if (!CreateUser) {
      return res.status(400).json({
        isSuccess: false,
        message: "Oops! user not created",
      });
    } else {
      return res.status(201).json({
        isSuccess: true,
        message: "user created successfully",
      });
    }
  } catch (error) {
    res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};

/// login

export const LoginUser = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        isSuccess: false,
        message:
          "Oops! the user is not found, please check the email and password",
      });
    }

    const UserId = await prisma.user.findUnique({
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

    const verifyPassword = await argon2.verify(UserId.password, password);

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
    const AccessToken = generationAccessToken(UserId.id, UserId.role);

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
  } catch (error) {
    console.log("LOGIN ERROR:", error);

    res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};

export const GetUser = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;

    const UserId = await prisma.user.findUnique({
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
  } catch (error) {
    return res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};

export const GetAllUsers = async (req: Request, res: Response) => {
  try {
    const GetUsers = await prisma.user.findMany({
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
  } catch (error) {
    console.log("GET ALL USERS ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};

export const UpdateUser = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;

    if (!id || Array.isArray(id)) {
      return res.status(400).json({
        isSuccess: false,
        message: "Oops! invalid user ID",
      });
    }

    const { name, email, password, isActive } = req.body;

    const UserId = await prisma.user.findUnique({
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

    const UpdateUser = await prisma.user.update({
      where: {
        id: id,
      },
      data: {
        ...(name && { name }),
        ...(email && { email: email.toLowerCase() }),
        ...(password && { password: await argon2.hash(password) }),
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
  } catch (error) {
    console.log("UPDATE USER ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};

export const DeleteUser = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;

    if (!id || Array.isArray(id)) {
      return res.status(400).json({
        isSuccess: false,
        message: "Oops! invalid user ID",
      });
    }

    const UserId = await prisma.user.findUnique({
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

    await prisma.user.delete({
      where: {
        id: id,
      },
    });

    return res.status(200).json({
      isSuccess: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.log("DELETE USER ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};
