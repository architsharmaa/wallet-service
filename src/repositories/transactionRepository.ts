import { PrismaClient } from "@prisma/client";
import { TransactionType, TransactionStatus } from "../types";

export class TransactionRepository {
  constructor(private prisma: PrismaClient) {}

  async findByIdempotencyKey(idempotencyKey: string) {
    return this.prisma.transaction.findUnique({
      where: { idempotency_key: idempotencyKey },
      include: {
        ledger_entries: {
          include: {
            wallet: {
              include: { asset_type: true },
            },
          },
        },
      },
    });
  }

  async create(data: Parameters<typeof this.prisma.transaction.create>[0]['data']) {
    return this.prisma.transaction.create({
      data,
      include: {
        ledger_entries: {
          include: {
            wallet: {
              include: { asset_type: true },
            },
          },
        },
      },
    });
  }

  async findUserTransactions(
    userId: string,
    assetTypeCode?: string,
    limit: number = 50,
    offset: number = 0
  ) {
    const where: any = {
      ledger_entries: {
        some: {
          wallet: {
            owner_type: "USER",
            owner_id: userId,
            ...(assetTypeCode && {
              asset_type: {
                code: assetTypeCode,
              },
            }),
          },
        },
      },
    };

    return this.prisma.transaction.findMany({
      where,
      include: {
        ledger_entries: {
          include: {
            wallet: {
              include: { asset_type: true },
            },
          },
        },
      },
      orderBy: { created_at: "desc" },
      take: limit,
      skip: offset,
    });
  }
}
