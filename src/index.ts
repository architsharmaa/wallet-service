import express from "express";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { errorHandler } from "./middleware/errorHandler";
import { createPricingRoutes } from "./routes/pricingRoutes";
import { createPaymentRoutes } from "./routes/paymentRoutes";
import { createWalletRoutes } from "./routes/walletRoutes";
import { createTransactionRoutes } from "./routes/transactionRoutes";

dotenv.config();

const app = express();
const prisma = new PrismaClient();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "wallet_ms" });
});

// Routes
app.use("/pricing", createPricingRoutes(prisma));
app.use("/payments", createPaymentRoutes(prisma));
app.use("/wallets", createWalletRoutes(prisma));
app.use("/wallets", createTransactionRoutes(prisma));

// Error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Wallet Service running on port ${PORT}`);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM signal received: closing HTTP server");
  server.close(async () => {
    console.log("HTTP server closed");
    await prisma.$disconnect();
    process.exit(0);
  });
});

process.on("SIGINT", async () => {
  console.log("SIGINT signal received: closing HTTP server");
  server.close(async () => {
    console.log("HTTP server closed");
    await prisma.$disconnect();
    process.exit(0);
  });
});
