"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const dotenv_1 = __importDefault(require("dotenv"));
const user_route_1 = __importDefault(require("./routes/user.route"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const product_route_1 = __importDefault(require("./routes/product.route"));
const payment_route_1 = __importDefault(require("./routes/payment.route"));
const payment_webhook_route_1 = __importDefault(require("./routes/payment-webhook.route"));
dotenv_1.default.config();
const server = (0, express_1.default)();
server.use(express_1.default.json());
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
server.use((0, cors_1.default)({ origin: allowedOrigins, credentials: true }));
server.use((0, cookie_parser_1.default)());
server.use((0, helmet_1.default)());
server.use(express_1.default.json({
    verify: (req, res, buf) => {
        req.rawBody = Buffer.from(buf);
    },
}));
server.use('/api/user', user_route_1.default);
server.use('/api/product', product_route_1.default);
server.use("/api/payment", payment_route_1.default);
server.use("/api/payment/webhook", payment_webhook_route_1.default);
const port = process.env.PORT || 6060;
server.listen(port, () => {
    console.log(`server is connected on port ${port}`);
});
//# sourceMappingURL=server.js.map