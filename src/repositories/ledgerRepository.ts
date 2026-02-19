import { PrismaClient } from "@prisma/client";
import { EntryType } from "../types";

export class LedgerRepository {
  constructor(private prisma: PrismaClient) {}

  async createDebitEntry(
    transactionId: string,
    walletId: string,
    amount: bigint
  ) {
    return this.prisma.ledgerEntry.create({
      data: {
        transaction_id: transactionId,
        wallet_id: walletId,
        entry_type: EntryType.DEBIT,
        amount,
      },
    });
  }

  async createCreditEntry(
    transactionId: string,
    walletId: string,
    amount: bigint
  ) {
    return this.prisma.ledgerEntry.create({
      data: {
        transaction_id: transactionId,
        wallet_id: walletId,
        entry_type: EntryType.CREDIT,
        amount,
      },
    });
  }

  async createEntries(
    transactionId: string,
    debitWalletId: string,
    creditWalletId: string,
    amount: bigint
  ) {
    // Create both entries in parallel within the transaction
    return Promise.all([
      this.createDebitEntry(transactionId, debitWalletId, amount),
      this.createCreditEntry(transactionId, creditWalletId, amount),
    ]);
  }
}
