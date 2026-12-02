import { Router } from "express";
import { SifaloWebhook } from "../controllers/payment.webhook.controller";

const router = Router();

router.post("/", SifaloWebhook);

export default router;