"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetAllPayments = exports.GetMyPayments = exports.VerifyPayment = exports.CreatePayment = void 0;
const crypto_1 = require("crypto");
const prisma_1 = __importDefault(require("../helpers/prisma"));
const SIFALO_BASE_URL = process.env.SIFALO_BASE_URL ||
    "https://spay-api.sifalo.net/gateway/";
const SIFALO_VERIFY_URL = process.env.SIFALO_VERIFY_URL ||
    "https://spay-api.sifalo.net/gateway/verify.php";
const getSifaloAuth = () => {
    const apiUser = process.env.SIFALO_API_USER;
    const apiKey = process.env.SIFALO_API_KEY;
    if (!apiUser || !apiKey) {
        throw new Error("SifaaloPay API credentials are missing");
    }
    return Buffer.from(`${apiUser}:${apiKey}`).toString("base64");
};
const getGateway = (paymentMethod) => {
    const gateways = {
        zaad: "waafi",
        waafi: "waafi",
        premier_wallet: "pbwallet",
        edahab: "edahab",
    };
    return gateways[paymentMethod];
};
// CREATE PAYMENT
const CreatePayment = async (req, res) => {
    try {
        const user = req.user;
        const { amount, currency = "USD", paymentMethod, customerPhone, description, productId, } = req.body;
        if (!user?.userId) {
            return res.status(401).json({
                isSuccess: false,
                message: "Unauthorized user",
            });
        }
        const gateway = getGateway(paymentMethod);
        if (!gateway) {
            return res.status(400).json({
                isSuccess: false,
                message: "Invalid payment method",
            });
        }
        if (!customerPhone || typeof customerPhone !== "string") {
            return res.status(400).json({
                isSuccess: false,
                message: "Customer phone number is required",
            });
        }
        if (productId === undefined) {
            const paymentAmount = Number(amount);
            if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
                return res.status(400).json({ isSuccess: false, message: "Please provide a valid amount" });
            }
            if (!["USD", "SLSH"].includes(currency)) {
                return res.status(400).json({ isSuccess: false, message: "Currency must be USD or SLSH" });
            }
            if (gateway === "pbwallet" && currency !== "USD") {
                return res.status(400).json({ isSuccess: false, message: "Premier Wallet only supports USD" });
            }
        }
        // Check API credentials before creating payment
        const auth = getSifaloAuth();
        const reference = `PAY-${(0, crypto_1.randomUUID)()}`;
        let paymentAmount;
        let paymentCurrency;
        let payment;
        if (productId !== undefined) {
            if (typeof productId !== "string" || !productId) {
                return res.status(400).json({ isSuccess: false, message: "Please provide a valid product" });
            }
            const purchase = await prisma_1.default.$transaction(async (transaction) => {
                const product = await transaction.product.findUnique({ where: { id: productId } });
                if (!product)
                    return { ok: false, status: 404, message: "Product not found" };
                if (!product.isActive)
                    return { ok: false, status: 409, message: "This product is not available" };
                if (!["USD", "SLSH"].includes(product.currency)) {
                    return { ok: false, status: 400, message: "This product has an unsupported currency" };
                }
                if (gateway === "pbwallet" && product.currency !== "USD") {
                    return { ok: false, status: 400, message: "Premier Wallet only supports USD" };
                }
                const reserved = await transaction.product.updateMany({
                    where: { id: product.id, isActive: true, stock: { gt: 0 } },
                    data: { stock: { decrement: 1 } },
                });
                if (reserved.count !== 1)
                    return { ok: false, status: 409, message: "This product is out of stock" };
                const createdPayment = await transaction.payment.create({
                    data: {
                        reference,
                        amount: product.price,
                        currency: product.currency,
                        paymentMethod,
                        status: "pending",
                        customerPhone,
                        description: product.name,
                        userId: user.userId,
                        productId: product.id,
                    },
                });
                return { ok: true, payment: createdPayment, amount: Number(product.price), currency: product.currency };
            });
            if (!purchase.ok) {
                return res.status(purchase.status).json({ isSuccess: false, message: purchase.message });
            }
            payment = purchase.payment;
            paymentAmount = purchase.amount;
            paymentCurrency = purchase.currency;
        }
        else {
            paymentAmount = Number(amount);
            paymentCurrency = currency;
            if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
                return res.status(400).json({ isSuccess: false, message: "Please provide a valid amount" });
            }
            if (!["USD", "SLSH"].includes(paymentCurrency)) {
                return res.status(400).json({ isSuccess: false, message: "Currency must be USD or SLSH" });
            }
            if (gateway === "pbwallet" && paymentCurrency !== "USD") {
                return res.status(400).json({
                    isSuccess: false,
                    message: "Premier Wallet only supports USD",
                });
            }
            payment = await prisma_1.default.payment.create({
                data: {
                    reference,
                    amount: paymentAmount,
                    currency: paymentCurrency,
                    paymentMethod,
                    status: "pending",
                    customerPhone,
                    description,
                    userId: user.userId,
                },
            });
        }
        try {
            const response = await fetch(SIFALO_BASE_URL, {
                method: "POST",
                headers: {
                    Authorization: `Basic ${auth}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    account: customerPhone,
                    gateway,
                    amount: String(paymentAmount),
                    currency: paymentCurrency,
                    order_id: reference,
                }),
                signal: AbortSignal.timeout(120000),
            });
            const result = (await response.json());
            const code = String(result.code ?? "");
            let status = "failed";
            if (code === "601") {
                status = "success";
            }
            else if (code === "603") {
                status = "pending";
            }
            const updatedPayment = await prisma_1.default.$transaction(async (transaction) => {
                const changed = await transaction.payment.updateMany({
                    where: { id: payment.id, status: "pending" },
                    data: {
                        providerRef: result.sid ?? null,
                        status,
                        providerResponse: JSON.stringify(result),
                    },
                });
                if (changed.count === 1 && status === "failed" && payment.productId) {
                    await transaction.product.update({
                        where: { id: payment.productId },
                        data: { stock: { increment: 1 } },
                    });
                }
                return transaction.payment.findUnique({ where: { id: payment.id } });
            });
            return res.status(201).json({
                isSuccess: updatedPayment?.status === "success" || updatedPayment?.status === "pending",
                message: updatedPayment?.status === "success"
                    ? "Payment completed successfully"
                    : updatedPayment?.status === "pending"
                        ? "Please approve the payment on your phone"
                        : result.response || "Payment failed",
                payment: updatedPayment,
            });
        }
        catch (error) {
            // A timeout does not mean the provider rejected the payment.
            // Keep it pending and verify before attempting another charge.
            await prisma_1.default.payment.update({
                where: { id: payment.id },
                data: {
                    status: "pending",
                    providerResponse: JSON.stringify({
                        message: "Payment request timed out or provider unavailable",
                    }),
                },
            });
            return res.status(202).json({
                isSuccess: false,
                message: "Payment status is pending. Verify this payment before retrying.",
                reference,
            });
        }
    }
    catch (error) {
        console.error("CREATE PAYMENT ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Something went wrong while creating payment",
        });
    }
};
exports.CreatePayment = CreatePayment;
// VERIFY PAYMENT
const VerifyPayment = async (req, res) => {
    try {
        const user = req.user;
        const { reference } = req.params;
        if (!reference || Array.isArray(reference)) {
            return res.status(400).json({
                isSuccess: false,
                message: "Invalid payment reference",
            });
        }
        const payment = await prisma_1.default.payment.findUnique({
            where: { reference },
        });
        if (!payment) {
            return res.status(404).json({
                isSuccess: false,
                message: "Payment not found",
            });
        }
        // Customer can only verify their own payment.
        if (user.role !== "admin" && payment.userId !== user.userId) {
            return res.status(403).json({
                isSuccess: false,
                message: "You cannot access this payment",
            });
        }
        if (payment.status === "success") {
            return res.status(200).json({
                isSuccess: true,
                message: "Payment already completed",
                payment,
            });
        }
        if (payment.status === "failed" || payment.status === "cancelled") {
            return res.status(200).json({
                isSuccess: false,
                message: `Payment is already ${payment.status}`,
                payment,
            });
        }
        const verifyResponse = await fetch(SIFALO_VERIFY_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payment.providerRef
                ? { sid: payment.providerRef }
                : { order_id: payment.reference }),
            signal: AbortSignal.timeout(30000),
        });
        const result = (await verifyResponse.json());
        const code = String(result.code ?? "");
        // Only mark paid if provider confirms success and amount matches.
        if (result.status === "success" && code === "601") {
            const verifiedAmount = Number(result.amount);
            if (!Number.isFinite(verifiedAmount) ||
                verifiedAmount !== Number(payment.amount) ||
                result.currency !== payment.currency) {
                return res.status(409).json({
                    isSuccess: false,
                    message: "Payment amount or currency does not match",
                });
            }
            const updatedPayment = await prisma_1.default.$transaction(async (transaction) => {
                await transaction.payment.updateMany({
                    where: { id: payment.id, status: "pending" },
                    data: {
                        status: "success",
                        providerRef: result.sid ?? payment.providerRef,
                        providerResponse: JSON.stringify(result),
                    },
                });
                return transaction.payment.findUnique({ where: { id: payment.id } });
            });
            return res.status(200).json({
                isSuccess: updatedPayment?.status === "success",
                message: updatedPayment?.status === "success" ? "Payment verified successfully" : "Payment status changed while verification was in progress",
                payment: updatedPayment,
            });
        }
        if (code === "600" || code === "604") {
            const updatedPayment = await prisma_1.default.$transaction(async (transaction) => {
                const changed = await transaction.payment.updateMany({
                    where: { id: payment.id, status: "pending" },
                    data: {
                        status: "failed",
                        providerResponse: JSON.stringify(result),
                    },
                });
                if (changed.count === 1 && payment.productId) {
                    await transaction.product.update({
                        where: { id: payment.productId },
                        data: { stock: { increment: 1 } },
                    });
                }
                return transaction.payment.findUnique({ where: { id: payment.id } });
            });
            return res.status(200).json({
                isSuccess: updatedPayment?.status === "success",
                message: updatedPayment?.status === "success" ? "Payment already completed" : result.response || "Payment failed",
                payment: updatedPayment,
            });
        }
        const updatedPayment = await prisma_1.default.payment.update({
            where: { id: payment.id },
            data: {
                providerRef: result.sid ?? payment.providerRef,
                providerResponse: JSON.stringify(result),
            },
        });
        return res.status(200).json({
            message: updatedPayment.status === "success"
                ? "Payment was confirmed while verification was in progress"
                : "Payment is still pending. Please approve it on your phone.",
            isSuccess: updatedPayment.status === "success",
            payment: updatedPayment,
        });
    }
    catch (error) {
        console.error("VERIFY PAYMENT ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Something went wrong while verifying payment",
        });
    }
};
exports.VerifyPayment = VerifyPayment;
// GET MY PAYMENTS
const GetMyPayments = async (req, res) => {
    try {
        const user = req.user;
        const payments = await prisma_1.default.payment.findMany({
            include: { product: true },
            where: {
                userId: user.userId,
            },
            orderBy: {
                createdAt: "desc",
            },
        });
        return res.status(200).json({
            isSuccess: true,
            message: "Your payments retrieved successfully",
            payments,
        });
    }
    catch (error) {
        console.error("GET MY PAYMENTS ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Something went wrong while retrieving payments",
        });
    }
};
exports.GetMyPayments = GetMyPayments;
// GET ALL PAYMENTS (ADMIN)
const GetAllPayments = async (req, res) => {
    try {
        const payments = await prisma_1.default.payment.findMany({
            include: {
                product: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });
        return res.status(200).json({
            isSuccess: true,
            message: "All payments retrieved successfully",
            payments,
        });
    }
    catch (error) {
        console.error("GET ALL PAYMENTS ERROR:", error);
        return res.status(500).json({
            isSuccess: false,
            message: "Something went wrong while retrieving payments",
        });
    }
};
exports.GetAllPayments = GetAllPayments;
//# sourceMappingURL=payment.controller.js.map