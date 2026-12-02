"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const payment_webhook_controller_1 = require("../controllers/payment.webhook.controller");
const router = (0, express_1.Router)();
router.post("/", payment_webhook_controller_1.SifaloWebhook);
exports.default = router;
//# sourceMappingURL=payment-webhook.route.js.map