import { PrismaClient } from "@prisma/client";

export class PricingRepository {
  constructor(private prisma: PrismaClient) {}

  async findActivePricing(assetTypeCode?: string, currency?: string) {
    const now = new Date();

    return this.prisma.creditPricing.findMany({
      where: {
        active: true,
        ...(assetTypeCode && {
          asset_type: {
            code: assetTypeCode,
          },
        }),
        ...(currency && { currency }),
        AND: [
          {
            OR: [
              { starts_at: null },
              { starts_at: { lte: now } },
            ],
          },
          {
            OR: [
              { ends_at: null },
              { ends_at: { gte: now } },
            ],
          },
        ],
      },
      include: {
        asset_type: true,
      },
      orderBy: {
        credits_amount: "asc",
      },
    });
  }
}
