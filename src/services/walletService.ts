import { PrismaClient } from "@prisma/client";
import {
  ExecuteTransactionParams,
  TransactionResult,
  TransactionType,
  TransactionStatus,
  OwnerType,
} from "../types";
import { WalletRepository } from "../repositories/walletRepository";
import { TransactionRepository } from "../repositories/transactionRepository";
import { LedgerRepository } from "../repositories/ledgerRepository";
import {
  NotFoundError,
  InsufficientBalanceError,
  ConflictError,
} from "../utils/errors";

export class WalletService {
  private walletRepo: WalletRepository;
  private transactionRepo: TransactionRepository;
  private ledgerRepo: LedgerRepository;

  constructor(private prisma: PrismaClient) {
    this.walletRepo = new WalletRepository(prisma);
    this.transactionRepo = new TransactionRepository(prisma);
    this.ledgerRepo = new LedgerRepository(prisma);
  }

  async executeTransaction(
    params: ExecuteTransactionParams
  ): Promise<TransactionResult> {
    const {
      sourceWalletId,
      destinationWalletId,
      amount,
      transactionType,
      referenceId,
      idempotencyKey,
      description,
    } = params;

    // Validate amount
    if (amount <= 0n) {
      throw new Error("Amount must be positive");
    }

    // Check idempotency - if transaction already exists, return it
    const existingTransaction =
      await this.transactionRepo.findByIdempotencyKey(idempotencyKey);
    if (existingTransaction) {
      const debitEntry = existingTransaction.ledger_entries.find(
        (e: any) => e.entry_type === "DEBIT"
      );
      const creditEntry = existingTransaction.ledger_entries.find(
        (e: any) => e.entry_type === "CREDIT"
      );

      return {
        transactionId: existingTransaction.id,
        status: existingTransaction.status as TransactionStatus,
        sourceWalletId: debitEntry?.wallet_id || sourceWalletId,
        destinationWalletId: creditEntry?.wallet_id || destinationWalletId,
        amount: debitEntry?.amount || amount,
      };
    }

    // Execute within a transaction
    return await this.executeTransactionInTx(this.prisma, params);
  }

  async executeTransactionInTx(
    prismaOrTx: any,
    params: ExecuteTransactionParams
  ): Promise<TransactionResult> {
    // Check if we're already in a transaction (tx has $queryRaw but not $transaction)
    const isInTransaction = typeof prismaOrTx.$transaction !== 'function';
    
    if (isInTransaction) {
      // Already in a transaction, execute directly
      return await this.executeTransactionLogic(prismaOrTx, params);
    } else {
      // Start a new transaction
      return await prismaOrTx.$transaction(async (tx: any) => {
        return await this.executeTransactionLogic(tx, params);
      });
    }
  }

  private async executeTransactionLogic(
    tx: any,
    params: ExecuteTransactionParams
  ): Promise<TransactionResult> {
    const {
      sourceWalletId,
      destinationWalletId,
      amount,
      transactionType,
      referenceId,
      idempotencyKey,
      description,
    } = params;

    // Validate amount
    if (amount <= 0n) {
      throw new Error("Amount must be positive");
    }

    // Check idempotency - if transaction already exists, return it
    const existingTransaction = await tx.transaction.findUnique({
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

    if (existingTransaction) {
      const debitEntry = existingTransaction.ledger_entries.find(
        (e: any) => e.entry_type === "DEBIT"
      );
      const creditEntry = existingTransaction.ledger_entries.find(
        (e: any) => e.entry_type === "CREDIT"
      );

      return {
        transactionId: existingTransaction.id,
        status: existingTransaction.status as TransactionStatus,
        sourceWalletId: debitEntry?.wallet_id || sourceWalletId,
        destinationWalletId: creditEntry?.wallet_id || destinationWalletId,
        amount: debitEntry?.amount || amount,
      };
    }

    // Lock wallets in consistent order to prevent deadlocks
    const walletIds = [sourceWalletId, destinationWalletId].sort();
    const lockedWallets = await tx.$queryRaw<Array<any>>`
      SELECT * FROM wallets WHERE id = ANY(${walletIds}) ORDER BY id FOR UPDATE
    `;

    if (lockedWallets.length !== 2) {
      throw new NotFoundError("One or both wallets not found");
    }

    const sourceWallet = lockedWallets.find((w: any) => w.id === sourceWalletId);
    const destWallet = lockedWallets.find((w: any) => w.id === destinationWalletId);

    if (!sourceWallet || !destWallet) {
      throw new NotFoundError("Wallet not found");
    }

    // Validate asset type match
    if (sourceWallet.asset_type_id !== destWallet.asset_type_id) {
      throw new Error("Source and destination wallets must have the same asset type");
    }

    // Validate sufficient balance for debit operations
    if (transactionType === TransactionType.SPEND) {
      const currentBalance = BigInt(sourceWallet.balance);
      if (currentBalance < amount) {
        throw new InsufficientBalanceError();
      }
    }

    // Create transaction record
    const transaction = await tx.transaction.create({
      data: {
        idempotency_key: idempotencyKey,
        type: transactionType,
        reference_id: referenceId,
        description,
        status: TransactionStatus.SUCCESS,
      },
    });

    // Create ledger entries (DEBIT and CREDIT)
    await Promise.all([
      tx.ledgerEntry.create({
        data: {
          transaction_id: transaction.id,
          wallet_id: sourceWalletId,
          entry_type: "DEBIT",
          amount,
        },
      }),
      tx.ledgerEntry.create({
        data: {
          transaction_id: transaction.id,
          wallet_id: destinationWalletId,
          entry_type: "CREDIT",
          amount,
        },
      }),
    ]);

    // Update wallet balances
    const sourceNewBalance = BigInt(sourceWallet.balance) - amount;
    const destNewBalance = BigInt(destWallet.balance) + amount;

    // Ensure balance doesn't go negative
    if (sourceNewBalance < 0n) {
      throw new InsufficientBalanceError();
    }

    await Promise.all([
      tx.wallet.update({
        where: { id: sourceWalletId },
        data: { balance: sourceNewBalance },
      }),
      tx.wallet.update({
        where: { id: destinationWalletId },
        data: { balance: destNewBalance },
      }),
    ]);

    return {
      transactionId: transaction.id,
      status: TransactionStatus.SUCCESS,
      sourceWalletId,
      destinationWalletId,
      amount,
    };
  }

  async getWalletBalance(userId: string, assetTypeCode: string) {
    const assetType = await this.prisma.assetType.findUnique({
      where: { code: assetTypeCode },
    });

    if (!assetType) {
      throw new NotFoundError("Asset type");
    }

    const wallet = await this.walletRepo.findUserWallet(userId, assetType.id);

    if (!wallet) {
      throw new NotFoundError("Wallet");
    }

    return {
      walletId: wallet.id,
      userId,
      assetType: assetType.code,
      balance: wallet.balance.toString(),
    };
  }

  async ensureUserWallet(userId: string, assetTypeId: string) {
    const existing = await this.walletRepo.findUserWallet(userId, assetTypeId);
    if (existing) {
      return existing;
    }

    // Create wallet if it doesn't exist
    return await this.walletRepo.create({
      owner_type: OwnerType.USER,
      owner_id: userId,
      asset_type: { connect: { id: assetTypeId } },
      balance: 0n,
    });
  }
}
