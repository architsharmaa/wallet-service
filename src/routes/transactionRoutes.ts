import { Router } from "express";
import { TransactionController } from "../controllers/transactionController";
import { PrismaClient } from "@prisma/client";

export function createTransactionRoutes(prisma: PrismaClient) {
  const router = Router();
  const controller = new TransactionController(prisma);

  router.get("/:user_id/transactions", controller.getTransactionHistory);

  return router;
}
