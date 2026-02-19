import { Router } from "express";
import { PaymentController } from "../controllers/paymentController";
import { PrismaClient } from "@prisma/client";
import { requireIdempotencyKey } from "../middleware/idempotency";

export function createPaymentRoutes(prisma: PrismaClient) {
  const router = Router();
  const controller = new PaymentController(prisma);

  router.post("/", requireIdempotencyKey, controller.initiatePayment);

  return router;
}
