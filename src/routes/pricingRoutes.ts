import { Router } from "express";
import { PricingController } from "../controllers/pricingController";
import { PrismaClient } from "@prisma/client";

export function createPricingRoutes(prisma: PrismaClient) {
  const router = Router();
  const controller = new PricingController(prisma);

  router.get("/", controller.getPricing);

  return router;
}
