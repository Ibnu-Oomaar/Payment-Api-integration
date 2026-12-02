
import { Request, Response } from "express";
import { randomUUID } from "crypto";
import prisma from "../helpers/prisma";

const SIFALO_BASE_URL =
  process.env.SIFALO_BASE_URL ||
  "https://spay-api.sifalo.net/gateway/";

const SIFALO_VERIFY_URL =
  process.env.SIFALO_VERIFY_URL ||
  "https://spay-api.sifalo.net/gateway/verify.php";

const getSifaloAuth = () => {
  const apiUser = process.env.SIFALO_API_USER;
  const apiKey = process.env.SIFALO_API_KEY;

  if (!apiUser || !apiKey) {
    throw new Error("SifaaloPay API credentials are missing");
  }

  return Buffer.from(`${apiUser}:${apiKey}`).toString("base64");
};

type SifaloResponse = {
  code?: string | number;
  sid?: string;
  response?: string;
  status?: string;
  amount?: string | number;
  currency?: string;
};

const getGateway = (paymentMethod: string) => {
  const gateways: Record<string, string> = {
    zaad: "waafi",
    waafi: "waafi",
    premier_wallet: "pbwallet",
    edahab: "edahab",
  };

  return gateways[paymentMethod];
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
    } = req.body;

    if (!user?.userId) {
      return res.status(401).json({
        isSuccess: false,
        message: "Unauthorized user",
      });
    }

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      return res.status(400).json({
        isSuccess: false,
        message: "Please provide a valid amount",
      });
    }

    if (!["USD", "SLSH"].includes(currency)) {
      return res.status(400).json({
        isSuccess: false,
        message: "Currency must be USD or SLSH",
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

    if (gateway === "pbwallet" && currency !== "USD") {
      return res.status(400).json({
        isSuccess: false,
        message: "Premier Wallet only supports USD",
      });
    }

    // Check API credentials before creating payment
    const auth = getSifaloAuth();

    const reference = `PAY-${randomUUID()}`;

    // Save payment first
    const payment = await prisma.payment.create({
      data: {
        reference,
        amount: paymentAmount,
        currency,
        paymentMethod,
        status: "pending",
        customerPhone,
        description,
        userId: user.userId,
      },
    });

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
          currency,
          order_id: reference,
        }),
        signal: AbortSignal.timeout(120000),
      });

      const result =
        (await response.json()) as SifaloResponse;

      const code = String(result.code ?? "");

      let status: "success" | "pending" | "failed" = "failed";

      if (code === "601") {
        status = "success";
      } else if (code === "603") {
        status = "pending";
      }

      const updatedPayment = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          providerRef: result.sid ?? null,
          status,
          providerResponse: JSON.stringify(result),
        },
      });

      return res.status(201).json({
        isSuccess: status !== "failed",
        message:
          status === "success"
            ? "Payment completed successfully"
            : status === "pending"
              ? "Please approve the payment on your phone"
              : result.response || "Payment failed",
        payment: updatedPayment,
      });
    } catch (error) {
      // A timeout does not mean the provider rejected the payment.
      // Keep it pending and verify before attempting another charge.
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

    const result =
      (await verifyResponse.json()) as SifaloResponse;

    const code = String(result.code ?? "");

    // Only mark paid if provider confirms success and amount matches.
    if (result.status === "success" && code === "601") {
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

      const updatedPayment = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "success",
          providerRef: result.sid ?? payment.providerRef,
          providerResponse: JSON.stringify(result),
        },
      });

      return res.status(200).json({
        isSuccess: true,
        message: "Payment verified successfully",
        payment: updatedPayment,
      });
    }

    if (code === "600" || code === "604") {
      const updatedPayment = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "failed",
          providerResponse: JSON.stringify(result),
        },
      });

      return res.status(200).json({
        isSuccess: false,
        message: result.response || "Payment failed",
        payment: updatedPayment,
      });
    }

    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "pending",
        providerRef: result.sid ?? payment.providerRef,
        providerResponse: JSON.stringify(result),
      },
    });

    return res.status(200).json({
      isSuccess: false,
      message: "Payment is still pending. Please approve it on your phone.",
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
