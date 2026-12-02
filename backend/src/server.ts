import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import userRoutes from "./routes/user.route";
import cookieParser from "cookie-parser";
import productRoutes from "./routes/product.route";
import paymentRoutes from "./routes/payment.route"; 
import paymentWebhookRoutes from "./routes/payment-webhook.route";


dotenv.config();

const server = express();

server.use(express.json());
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
server.use(cors({ origin: allowedOrigins, credentials: true }));
server.use(cookieParser());
server.use(helmet());
server.use(
  express.json({
    verify: (req, res, buf) => {
      (req as any).rawBody = Buffer.from(buf);
    },
  })
);

server.use('/api/user', userRoutes);
server.use('/api/product', productRoutes);
server.use("/api/payment", paymentRoutes);
server.use("/api/payment/webhook", paymentWebhookRoutes);





const port = process.env.PORT || 6060;


server.listen(port, ()=>{
    console.log(`server is connected on port ${port}`);
})