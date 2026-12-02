
import { Request, Response } from "express";
import prisma from "../helpers/prisma";

// Create Product
export const CreateProduct = async (req: Request, res: Response) => {
  try {
    const { name, price, stock } = req.body;

    if (!name || price === undefined || stock === undefined) {
      return res.status(400).json({
        isSuccess: false,
        message: "Oops! please complete all fields",
      });
    }

    if (Number(price) <= 0 || Number(stock) < 0) {
      return res.status(400).json({
        isSuccess: false,
        message: "Oops! invalid price or stock",
      });
    }

    const CreateProduct = await prisma.product.create({
      data: {
        name,
        price: Number(price),
        stock: Number(stock),
      },
    });

    return res.status(201).json({
      isSuccess: true,
      message: "Product created successfully",
      product: CreateProduct,
    });

  } catch (error) {
    console.log("CREATE PRODUCT ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};

// Get All Products
export const GetAllProducts = async (req: Request, res: Response) => {
  try {
    const GetProducts = await prisma.product.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      isSuccess: true,
      message: "Products fetched successfully",
      totalProducts: GetProducts.length,
      products: GetProducts,
    });

  } catch (error) {
    console.log("GET ALL PRODUCTS ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};

// Get One Product
export const GetOneProduct = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;

    if (!id || Array.isArray(id)) {
      return res.status(400).json({
        isSuccess: false,
        message: "Oops! invalid product ID",
      });
    }

    const ProductId = await prisma.product.findUnique({
      where: { id },
    });

    if (!ProductId) {
      return res.status(404).json({
        isSuccess: false,
        message: "Oops! product not found",
      });
    }

    return res.status(200).json({
      isSuccess: true,
      message: "Product found successfully",
      product: ProductId,
    });

  } catch (error) {
    console.log("GET ONE PRODUCT ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};

// Update Product
export const UpdateProduct = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;

    if (!id || Array.isArray(id)) {
      return res.status(400).json({
        isSuccess: false,
        message: "Oops! invalid product ID",
      });
    }

    const { name, price, stock, isActive } = req.body;

    const ProductId = await prisma.product.findUnique({
      where: { id },
    });

    if (!ProductId) {
      return res.status(404).json({
        isSuccess: false,
        message: "Oops! product not found",
      });
    }

    const UpdateProduct = await prisma.product.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(price !== undefined && { price: Number(price) }),
        ...(stock !== undefined && { stock: Number(stock) }),
        ...(typeof isActive === "boolean" && { isActive }),
      },
    });

    return res.status(200).json({
      isSuccess: true,
      message: "Product updated successfully",
      product: UpdateProduct,
    });

  } catch (error) {
    console.log("UPDATE PRODUCT ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};

// Delete Product
export const DeleteProduct = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;

    if (!id || Array.isArray(id)) {
      return res.status(400).json({
        isSuccess: false,
        message: "Oops! invalid product ID",
      });
    }

    const ProductId = await prisma.product.findUnique({
      where: { id },
    });

    if (!ProductId) {
      return res.status(404).json({
        isSuccess: false,
        message: "Oops! product not found",
      });
    }

    await prisma.product.delete({
      where: { id },
    });

    return res.status(200).json({
      isSuccess: true,
      message: "Product deleted successfully",
    });

  } catch (error) {
    console.log("DELETE PRODUCT ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Oops! something went wrong with server occured",
    });
  }
};
