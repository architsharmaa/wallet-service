import { Router } from "express";
import { WalletController } from "../controllers/walletController";
import { PrismaClient } from "@prisma/client";
import { requireIdempotencyKey } from "../middleware/idempotency";

export function createWalletRoutes(prisma: PrismaClient) {
  const router = Router();
  const controller = new WalletController(prisma);

  router.get("/:user_id", controller.getWalletBalance);
  router.post("/spend", requireIdempotencyKey, controller.spend);
  router.post("/credit", requireIdempotencyKey, controller.credit);

  return router;
}
