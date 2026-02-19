import { Request, Response } from "express";
import { WalletService } from "../services/walletService";
import { PrismaClient } from "@prisma/client";
import { ValidationError, NotFoundError } from "../utils/errors";
import { TransactionType } from "../types";
import { z } from "zod";

const spendSchema = z.object({
  userId: z.string().uuid(),
  assetTypeCode: z.string().min(1),
  amount: z.string().refine((val) => {
    const num = BigInt(val);
    return num > 0n;
  }, "Amount must be positive"),
  referenceId: z.string().optional(),
  description: z.string().optional(),
});

const creditSchema = z.object({
  userId: z.string().uuid(),
  assetTypeCode: z.string().min(1),
  amount: z.string().refine((val) => {
    const num = BigInt(val);
    return num > 0n;
  }, "Amount must be positive"),
  referenceId: z.string().optional(),
  description: z.string().optional(),
});

export class WalletController {
  private walletService: WalletService;

  constructor(private prisma: PrismaClient) {
    this.walletService = new WalletService(prisma);
  }

  getWalletBalance = async (req: Request, res: Response) => {
    const userId = req.params.user_id;
    const assetTypeCode = req.query.asset as string;

    if (!assetTypeCode) {
      throw new ValidationError("asset query parameter is required");
    }

    const balance = await this.walletService.getWalletBalance(
      userId,
      assetTypeCode
    );

    res.json({ data: balance });
  };

  spend = async (req: Request, res: Response) => {
    const idempotencyKey = req.idempotencyKey!;

    const validationResult = spendSchema.safeParse(req.body);
    if (!validationResult.success) {
      throw new ValidationError(
        validationResult.error.errors.map((e) => e.message).join(", ")
      );
    }

    const { userId, assetTypeCode, amount, referenceId, description } =
      validationResult.data;

    // Get user wallet
    const assetType = await this.prisma.assetType.findUnique({
      where: { code: assetTypeCode },
    });

    if (!assetType) {
      throw new NotFoundError("Asset type");
    }

    const userWallet = await this.prisma.wallet.findUnique({
      where: {
        owner_type_owner_id_asset_type_id: {
          owner_type: "USER",
          owner_id: userId,
          asset_type_id: assetType.id,
        },
      },
    });

    if (!userWallet) {
      throw new NotFoundError("Wallet");
    }

    // Get system wallet
    const systemWallet = await this.prisma.wallet.findUnique({
      where: {
        owner_type_owner_id_asset_type_id: {
          owner_type: "SYSTEM",
          owner_id: "SYSTEM",
          asset_type_id: assetType.id,
        },
      },
    });

    if (!systemWallet) {
      throw new Error("System wallet not found");
    }

    const result = await this.walletService.executeTransaction({
      sourceWalletId: userWallet.id,
      destinationWalletId: systemWallet.id,
      amount: BigInt(amount),
      transactionType: TransactionType.SPEND,
      referenceId,
      idempotencyKey,
      description,
    });

    res.status(201).json({
      data: {
        transactionId: result.transactionId,
        status: result.status,
        amount: result.amount.toString(),
      },
    });
  };

  credit = async (req: Request, res: Response) => {
    const idempotencyKey = req.idempotencyKey!;

    const validationResult = creditSchema.safeParse(req.body);
    if (!validationResult.success) {
      throw new ValidationError(
        validationResult.error.errors.map((e) => e.message).join(", ")
      );
    }

    const { userId, assetTypeCode, amount, referenceId, description } =
      validationResult.data;

    // Get user wallet
    const assetType = await this.prisma.assetType.findUnique({
      where: { code: assetTypeCode },
    });

    if (!assetType) {
      throw new NotFoundError("Asset type");
    }

    const userWallet = await this.prisma.wallet.findUnique({
      where: {
        owner_type_owner_id_asset_type_id: {
          owner_type: "USER",
          owner_id: userId,
          asset_type_id: assetType.id,
        },
      },
    });

    if (!userWallet) {
      throw new NotFoundError("Wallet");
    }

    // Get system wallet
    const systemWallet = await this.prisma.wallet.findUnique({
      where: {
        owner_type_owner_id_asset_type_id: {
          owner_type: "SYSTEM",
          owner_id: "SYSTEM",
          asset_type_id: assetType.id,
        },
      },
    });

    if (!systemWallet) {
      throw new Error("System wallet not found");
    }

    const result = await this.walletService.executeTransaction({
      sourceWalletId: systemWallet.id,
      destinationWalletId: userWallet.id,
      amount: BigInt(amount),
      transactionType: TransactionType.BONUS,
      referenceId,
      idempotencyKey,
      description,
    });

    res.status(201).json({
      data: {
        transactionId: result.transactionId,
        status: result.status,
        amount: result.amount.toString(),
      },
    });
  };
}
