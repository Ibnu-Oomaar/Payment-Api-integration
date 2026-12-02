
import { Request, Response } from "express";
import { randomUUID } from "crypto";
import prisma from "../helpers/prisma";
import {
  createSifaloBasicAuthHeader,
  getSifaloFailureMessage,
  getSifaloGateway,
  parseSifaloResponse,
  sanitizeSifaloResponse,
} from "../helpers/sifalopay";

const SIFALO_BASE_URL =
  process.env.SIFALO_BASE_URL ||
  "https://spay-api.sifalo.net/gateway/";

const SIFALO_VERIFY_URL =
  process.env.SIFALO_VERIFY_URL ||
  "https://spay-api.sifalo.net/gateway/verify.php";

const getSifaloAuth = () => {
  const apiUser = process.env.SIFALO_API_USER?.trim();
  const apiKey = process.env.SIFALO_API_KEY?.trim();

  if (!apiUser || !apiKey) {
    throw new Error("SIFALO_API_USER and SIFALO_API_KEY are required");
  }

  return createSifaloBasicAuthHeader(apiUser, apiKey);
};

// CREATE PAYMENT
export const CreatePayment = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    const {
      amount,
      currency = "USD",
      paymentMethod,
      customerPhone,
      description,
      productId,
    } = req.body;

    if (!user?.userId) {
      return res.status(401).json({
        isSuccess: false,
        message: "Unauthorized user",
      });
    }

    const gateway = getSifaloGateway(paymentMethod);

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

    const reference = `PAY-${randomUUID()}`;

    let paymentAmount: number;
    let paymentCurrency: string;
    let payment: { id: string; productId: string | null };

    if (productId !== undefined) {
      if (typeof productId !== "string" || !productId) {
        return res.status(400).json({ isSuccess: false, message: "Please provide a valid product" });
      }

      const purchase = await prisma.$transaction(async (transaction) => {
        const product = await transaction.product.findUnique({ where: { id: productId } });
        if (!product) return { ok: false as const, status: 404, message: "Product not found" };
        if (!product.isActive) return { ok: false as const, status: 409, message: "This product is not available" };
        if (!["USD", "SLSH"].includes(product.currency)) {
          return { ok: false as const, status: 400, message: "This product has an unsupported currency" };
        }
        if (gateway === "pbwallet" && product.currency !== "USD") {
          return { ok: false as const, status: 400, message: "Premier Wallet only supports USD" };
        }

        const reserved = await transaction.product.updateMany({
          where: { id: product.id, isActive: true, stock: { gt: 0 } },
          data: { stock: { decrement: 1 } },
        });
        if (reserved.count !== 1) return { ok: false as const, status: 409, message: "This product is out of stock" };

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
        return { ok: true as const, payment: createdPayment, amount: Number(product.price), currency: product.currency };
      });

      if (!purchase.ok) {
        return res.status(purchase.status).json({ isSuccess: false, message: purchase.message });
      }

      payment = purchase.payment;
      paymentAmount = purchase.amount;
      paymentCurrency = purchase.currency;
    } else {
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

      payment = await prisma.payment.create({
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
          Authorization: auth,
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

      const rawBody = await response.text();
      const result = parseSifaloResponse(rawBody);
      if (!result) {
        console.error("[SifaloPay] charge response", {
          httpStatus: response.status,
          code: "unknown",
          response: sanitizeSifaloResponse(rawBody, [
            process.env.SIFALO_API_USER,
            process.env.SIFALO_API_KEY,
          ]),
        });
        throw new Error("SifaloPay returned an invalid charge response");
      }

      const code = String(result.code ?? "");

      let status: "success" | "pending" | "failed";
      if (code === "601" && response.ok) {
        status = "success";
      } else if (code === "600" || code === "604" || code === "0" || code === "404") {
        status = "failed";
      } else {
        status = "pending";
      }

      const providerError = !response.ok || status === "failed" || (status === "pending" && code !== "603");
      const logResponse = providerError
        ? console.warn
        : console.info;
      logResponse("[SifaloPay] charge response", {
        httpStatus: response.status,
        code: code || "unknown",
        ...(providerError && {
          response: sanitizeSifaloResponse(result.response ?? rawBody, [
            process.env.SIFALO_API_USER,
            process.env.SIFALO_API_KEY,
          ]),
        }),
      });

      const updatedPayment = await prisma.$transaction(async (transaction) => {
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
        message:
          updatedPayment?.status === "success"
            ? "Payment completed successfully"
            : updatedPayment?.status === "pending"
              ? code === "603" && response.ok
                ? "Please approve the payment on your phone"
                : "Payment status is pending. Verify this payment before retrying."
              : getSifaloFailureMessage(code, result.response),
        payment: updatedPayment,
      });
    } catch (error) {
      // A timeout does not mean the provider rejected the payment.
      // Keep it pending and verify before attempting another charge.
      console.warn("[SifaloPay] charge did not return a confirmed result", {
        errorType: error instanceof Error ? error.name : "UnknownError",
      });
      await prisma.payment.update({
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
        message:
          "Payment status is pending. Verify this payment before retrying.",
        reference,
      });
    }
  } catch (error) {
    console.error("CREATE PAYMENT ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Something went wrong while creating payment",
    });
  }
};

// VERIFY PAYMENT
export const VerifyPayment = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { reference } = req.params;

    if (!reference || Array.isArray(reference)) {
      return res.status(400).json({
        isSuccess: false,
        message: "Invalid payment reference",
      });
    }

    const payment = await prisma.payment.findUnique({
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

    // SifaloPay verification uses JSON without HTTP Basic authentication.
    const verifyResponse = await fetch(SIFALO_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        payment.providerRef
          ? { sid: payment.providerRef }
          : { order_id: payment.reference }
      ),
      signal: AbortSignal.timeout(30000),
    });

    const rawVerifyBody = await verifyResponse.text();
    const result = parseSifaloResponse(rawVerifyBody);
    if (!result) {
      console.error("[SifaloPay] verify response", {
        httpStatus: verifyResponse.status,
        code: "unknown",
        response: sanitizeSifaloResponse(rawVerifyBody, [
          process.env.SIFALO_API_USER,
          process.env.SIFALO_API_KEY,
        ]),
      });
      return res.status(502).json({
        isSuccess: false,
        message: "SifaloPay returned an invalid verification response. Payment remains pending.",
      });
    }

    const code = String(result.code ?? "");
    const verificationError =
      !verifyResponse.ok ||
      (code !== "601" && code !== "603") ||
      result.status === "failed" ||
      result.status === "refunded";
    const logVerifyResponse = verificationError ? console.warn : console.info;
    logVerifyResponse("[SifaloPay] verify response", {
      httpStatus: verifyResponse.status,
      code: code || "unknown",
      ...(verificationError && {
        response: sanitizeSifaloResponse(result.response ?? rawVerifyBody, [
          process.env.SIFALO_API_USER,
          process.env.SIFALO_API_KEY,
        ]),
      }),
    });

    // Only mark paid if provider confirms success and amount matches.
    if (verifyResponse.ok && result.status === "success" && code === "601") {
      const verifiedAmount = Number(result.amount);

      if (
        !Number.isFinite(verifiedAmount) ||
        verifiedAmount !== Number(payment.amount) ||
        result.currency !== payment.currency
      ) {
        return res.status(409).json({
          isSuccess: false,
          message: "Payment amount or currency does not match",
        });
      }

      const updatedPayment = await prisma.$transaction(async (transaction) => {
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

    if (
      verifyResponse.ok &&
      result.status === "failed" &&
      (code === "600" || code === "604")
    ) {
      const updatedPayment = await prisma.$transaction(async (transaction) => {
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

    const updatedPayment = await prisma.payment.update({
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
  } catch (error) {
    console.error("VERIFY PAYMENT ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Something went wrong while verifying payment",
    });
  }
};

// GET MY PAYMENTS
export const GetMyPayments = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    const payments = await prisma.payment.findMany({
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
  } catch (error) {
    console.error("GET MY PAYMENTS ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Something went wrong while retrieving payments",
    });
  }
};

// GET ALL PAYMENTS (ADMIN)
export const GetAllPayments = async (req: Request, res: Response) => {
  try {
    const payments = await prisma.payment.findMany({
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
  } catch (error) {
    console.error("GET ALL PAYMENTS ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Something went wrong while retrieving payments",
    });
  }
};
