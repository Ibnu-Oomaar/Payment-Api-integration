
import { Request, Response } from "express";
import { createHmac, timingSafeEqual } from "crypto";
import prisma from "../helpers/prisma";

type WebhookRequest = Request & {
  rawBody?: Buffer;
};

export const SifaloWebhook = async (
  req: WebhookRequest,
  res: Response
) => {
  try {
    const secret = process.env.SIFALO_WEBHOOK_SECRET;

    if (!secret || !req.rawBody) {
      return res.status(400).json({
        isSuccess: false,
        message: "Webhook configuration is missing",
      });
    }

    // 1. Verify timestamp and signature
    const timestamp = req.headers["x-sifalo-timestamp"];
    const signature = req.headers["x-sifalo-signature"];

    if (
      typeof timestamp !== "string" ||
      typeof signature !== "string"
    ) {
      return res.status(401).json({
        isSuccess: false,
        message: "Missing webhook signature",
      });
    }

    const timestampNumber = Number(timestamp);

    if (
      !Number.isFinite(timestampNumber) ||
      Math.abs(Date.now() / 1000 - timestampNumber) > 300
    ) {
      return res.status(401).json({
        isSuccess: false,
        message: "Webhook timestamp expired",
      });
    }

    const expectedSignature =
      "v1=" +
      createHmac("sha256", secret)
        .update(`${timestamp}.${req.rawBody.toString("utf8")}`)
        .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature);
    const receivedBuffer = Buffer.from(signature);

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(401).json({
        isSuccess: false,
        message: "Invalid webhook signature",
      });
    }

    // 2. Validate payload
    const {
      sid,
      order_id,
      amount,
      currency,
      status,
      code,
      response,
      event_id,
    } = req.body ?? {};

    if (
      !order_id ||
      amount === undefined ||
      !currency ||
      !status ||
      code === undefined ||
      !event_id
    ) {
      return res.status(400).json({
        isSuccess: false,
        message: "Invalid webhook payload",
      });
    }

    // 3. Find payment
    const payment = await prisma.payment.findUnique({
      where: {
        reference: String(order_id),
      },
    });

    if (!payment) {
      return res.status(404).json({
        isSuccess: false,
        message: "Payment not found",
      });
    }

    // 4. Verify amount and currency
    if (
      !payment.amount.equals(String(amount)) ||
      payment.currency.toUpperCase() !==
        String(currency).toUpperCase()
    ) {
      return res.status(400).json({
        isSuccess: false,
        message: "Payment amount or currency mismatch",
      });
    }

    // 5. Check duplicate event
    let previousResponse: any = {};

    try {
      previousResponse = payment.providerResponse
        ? JSON.parse(payment.providerResponse)
        : {};
    } catch {
      previousResponse = {};
    }

    if (previousResponse.event_id === String(event_id)) {
      return res.status(200).json({
        isSuccess: true,
        message: "Webhook already processed",
      });
    }

    // 6. Map SifaloPay status
    const resultCode = String(code);
    const resultStatus = String(status).toLowerCase();

    let paymentStatus: "success" | "pending" | "failed";

    if (resultCode === "601" && resultStatus === "success") {
      paymentStatus = "success";
    } else if (resultCode === "603" && resultStatus === "pending") {
      paymentStatus = "pending";
    } else if (
      ["600", "604"].includes(resultCode) &&
      resultStatus === "failed"
    ) {
      paymentStatus = "failed";
    } else {
      return res.status(400).json({
        isSuccess: false,
        message: "Unknown payment result",
      });
    }

    // 7. Never downgrade a successful payment
    if (payment.status === "success") {
      return res.status(200).json({
        isSuccess: true,
        message: "Payment already confirmed",
      });
    }

    if (payment.status === "cancelled" || (payment.status === "failed" && paymentStatus !== "success")) {
      return res.status(200).json({
        isSuccess: true,
        message: "Payment is already in a final state",
      });
    }

    await prisma.$transaction(async (transaction) => {
      const updated = await transaction.payment.updateMany({
        where: { id: payment.id, status: payment.status },
        data: {
          status: paymentStatus,
          providerRef: sid ? String(sid) : payment.providerRef,
          providerResponse: JSON.stringify({
            event_id: String(event_id),
            response,
            status: resultStatus,
            code: resultCode,
          }),
        },
      });

      if (updated.count !== 1) return;
      if (payment.status === "pending" && paymentStatus === "failed" && payment.productId) {
        await transaction.product.update({
          where: { id: payment.productId },
          data: { stock: { increment: 1 } },
        });
      } else if (payment.status === "failed" && paymentStatus === "success" && payment.productId) {
        await transaction.product.updateMany({
          where: { id: payment.productId, stock: { gt: 0 } },
          data: { stock: { decrement: 1 } },
        });
      }
    });

    return res.status(200).json({
      isSuccess: true,
      message: "Webhook received successfully",
    });
  } catch (error) {
    console.error("SIFALO WEBHOOK ERROR:", error);

    return res.status(500).json({
      isSuccess: false,
      message: "Webhook processing failed",
    });
  }
};
