import { Request, Response } from "express";
import { TransactionRepository } from "../repositories/transactionRepository";
import { PrismaClient } from "@prisma/client";
import { ValidationError } from "../utils/errors";

export class TransactionController {
  private transactionRepo: TransactionRepository;

  constructor(private prisma: PrismaClient) {
    this.transactionRepo = new TransactionRepository(prisma);
  }

  getTransactionHistory = async (req: Request, res: Response) => {
    const userId = req.params.user_id;
    const assetTypeCode = req.query.asset as string | undefined;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    if (limit > 100) {
      throw new ValidationError("Limit cannot exceed 100");
    }

    const transactions = await this.transactionRepo.findUserTransactions(
      userId,
      assetTypeCode,
      limit,
      offset
    );

    res.json({
      data: transactions.map((t: any) => ({
        id: t.id,
        type: t.type,
        status: t.status,
        referenceId: t.reference_id,
        description: t.description,
        createdAt: t.created_at,
        entries: t.ledger_entries.map((e: any) => ({
          walletId: e.wallet_id,
          entryType: e.entry_type,
          amount: e.amount.toString(),
          assetType: e.wallet.asset_type.code,
        })),
      })),
      pagination: {
        limit,
        offset,
        count: transactions.length,
      },
    });
  };
}
