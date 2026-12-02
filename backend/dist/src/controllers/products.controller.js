"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeleteProduct = exports.UpdateProduct = exports.GetOneProduct = exports.GetAllProducts = exports.CreateProduct = void 0;
const prisma_1 = __importDefault(require("../helpers/prisma"));
// Create Product
const CreateProduct = async (req, res) => {
    try {
        const { name, price, stock, description, imageUrl, currency = "USD", isActive = true } = req.body;
        if (!name ||
            typeof name !== "string" ||
            price === undefined ||
            stock === undefined ||
            typeof description !== "string" ||
            !description.trim() ||
            typeof imageUrl !== "string" ||
            !imageUrl.trim()) {
            return res.status(400).json({
                isSuccess: false,
                message: "Name, description, image URL, price, and stock are required",
            });
        }
        const numericPrice = Number(price);
        const numericStock = Number(stock);
        if (!Number.isFinite(numericPrice) ||
            numericPrice <= 0 ||
            !Number.isInteger(numericStock) ||
            numericStock < 0 ||
            !["USD", "SLSH"].includes(currency) ||
            typeof isActive !== "boolean") {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! invalid price or stock",
            });
        }
        if (imageUrl !== undefined && imageUrl !== null && imageUrl !== "") {
            try {
                const parsedImageUrl = new URL(imageUrl);
                if (!["http:", "https:"].includes(parsedImageUrl.protocol))
                    throw new Error();
            }
            catch {
                return res.status(400).json({
                    isSuccess: false,
                    message: "Image URL must be a valid HTTP or HTTPS URL",
                });
            }
        }
        const product = await prisma_1.default.product.create({
            data: {
                name: name.trim(),
                description: typeof description === "string" && description.trim() ? description.trim() : null,
                imageUrl: typeof imageUrl === "string" && imageUrl.trim() ? imageUrl.trim() : null,
                currency,
                price: numericPrice,
                stock: numericStock,
                isActive,
            },
        });
        return res.status(201).json({
            isSuccess: true,
            message: "Product created successfully",
            product,
        });
    }
    catch (error) {
        console.log("CREATE PRODUCT ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.CreateProduct = CreateProduct;
// Get All Products
const GetAllProducts = async (req, res) => {
    try {
        const isAdmin = req.user?.role === "admin";
        const GetProducts = isAdmin
            ? await prisma_1.default.product.findMany({ orderBy: { createdAt: "desc" } })
            : await prisma_1.default.product.findMany({ where: { isActive: true }, orderBy: { createdAt: "desc" } });
        return res.status(200).json({
            isSuccess: true,
            message: "Products fetched successfully",
            totalProducts: GetProducts.length,
            products: GetProducts,
        });
    }
    catch (error) {
        console.log("GET ALL PRODUCTS ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.GetAllProducts = GetAllProducts;
// Get One Product
const GetOneProduct = async (req, res) => {
    try {
        const id = req.params.id;
        if (!id || Array.isArray(id)) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! invalid product ID",
            });
        }
        const ProductId = await prisma_1.default.product.findUnique({
            where: { id },
        });
        if (!ProductId) {
            return res.status(404).json({
                isSuccess: false,
                message: "Oops! product not found",
            });
        }
        if (req.user?.role !== "admin" && !ProductId.isActive) {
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
    }
    catch (error) {
        console.log("GET ONE PRODUCT ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.GetOneProduct = GetOneProduct;
// Update Product
const UpdateProduct = async (req, res) => {
    try {
        const id = req.params.id;
        if (!id || Array.isArray(id)) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! invalid product ID",
            });
        }
        const { name, price, stock, isActive, description, imageUrl, currency } = req.body;
        const ProductId = await prisma_1.default.product.findUnique({
            where: { id },
        });
        if (!ProductId) {
            return res.status(404).json({
                isSuccess: false,
                message: "Oops! product not found",
            });
        }
        if (price !== undefined && (!Number.isFinite(Number(price)) || Number(price) <= 0)) {
            return res.status(400).json({ isSuccess: false, message: "Please provide a valid price" });
        }
        if (stock !== undefined && (!Number.isInteger(Number(stock)) || Number(stock) < 0)) {
            return res.status(400).json({ isSuccess: false, message: "Please provide a valid stock value" });
        }
        if (currency !== undefined && !["USD", "SLSH"].includes(currency)) {
            return res.status(400).json({ isSuccess: false, message: "Currency must be USD or SLSH" });
        }
        if (imageUrl !== undefined && imageUrl !== null && imageUrl !== "") {
            try {
                const parsedImageUrl = new URL(imageUrl);
                if (!["http:", "https:"].includes(parsedImageUrl.protocol))
                    throw new Error();
            }
            catch {
                return res.status(400).json({
                    isSuccess: false,
                    message: "Image URL must be a valid HTTP or HTTPS URL",
                });
            }
        }
        const updatedProduct = await prisma_1.default.product.update({
            where: { id },
            data: {
                ...(typeof name === "string" && name.trim() && { name: name.trim() }),
                ...(description !== undefined && { description: typeof description === "string" && description.trim() ? description.trim() : null }),
                ...(imageUrl !== undefined && { imageUrl: typeof imageUrl === "string" && imageUrl.trim() ? imageUrl.trim() : null }),
                ...(currency !== undefined && { currency }),
                ...(price !== undefined && { price: Number(price) }),
                ...(stock !== undefined && { stock: Number(stock) }),
                ...(typeof isActive === "boolean" && { isActive }),
            },
        });
        return res.status(200).json({
            isSuccess: true,
            message: "Product updated successfully",
            product: updatedProduct,
        });
    }
    catch (error) {
        console.log("UPDATE PRODUCT ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.UpdateProduct = UpdateProduct;
// Delete Product
const DeleteProduct = async (req, res) => {
    try {
        const id = req.params.id;
        if (!id || Array.isArray(id)) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! invalid product ID",
            });
        }
        const ProductId = await prisma_1.default.product.findUnique({
            where: { id },
        });
        if (!ProductId) {
            return res.status(404).json({
                isSuccess: false,
                message: "Oops! product not found",
            });
        }
        const paymentCount = await prisma_1.default.payment.count({ where: { productId: id } });
        if (paymentCount > 0) {
            return res.status(409).json({
                isSuccess: false,
                message: "Products with payment history cannot be deleted. Unpublish this product instead.",
            });
        }
        await prisma_1.default.product.delete({
            where: { id },
        });
        return res.status(200).json({
            isSuccess: true,
            message: "Product deleted successfully",
        });
    }
    catch (error) {
        console.log("DELETE PRODUCT ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Oops! something went wrong with server occured",
        });
    }
};
exports.DeleteProduct = DeleteProduct;
//# sourceMappingURL=products.controller.js.map