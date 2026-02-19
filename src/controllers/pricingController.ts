import { Request, Response } from "express";
import { PricingRepository } from "../repositories/pricingRepository";
import { PrismaClient } from "@prisma/client";

export class PricingController {
  private pricingRepo: PricingRepository;

  constructor(private prisma: PrismaClient) {
    this.pricingRepo = new PricingRepository(prisma);
  }

  getPricing = async (req: Request, res: Response) => {
    const asset = req.query.asset as string | undefined;
    const currency = req.query.currency as string | undefined;

    const pricing = await this.pricingRepo.findActivePricing(asset, currency);

    res.json({
      data: pricing.map((p: any) => ({
        id: p.id,
        assetType: p.asset_type.code,
        assetTypeName: p.asset_type.name,
        creditsAmount: p.credits_amount.toString(),
        priceAmount: p.price_amount.toString(),
        currency: p.currency,
        active: p.active,
        startsAt: p.starts_at,
        endsAt: p.ends_at,
      })),
    });
  };
}
