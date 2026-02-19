export enum OwnerType {
  USER = "USER",
  SYSTEM = "SYSTEM",
}

export enum TransactionType {
  TOPUP = "TOPUP",
  BONUS = "BONUS",
  SPEND = "SPEND",
}

export enum EntryType {
  DEBIT = "DEBIT",
  CREDIT = "CREDIT",
}

export enum TransactionStatus {
  SUCCESS = "SUCCESS",
  FAILED = "FAILED",
}

export enum PaymentStatus {
  INITIATED = "INITIATED",
  SUCCESS = "SUCCESS",
  FAILED = "FAILED",
  REFUNDED = "REFUNDED",
}

export enum UserStatus {
  ACTIVE = "ACTIVE",
  SUSPENDED = "SUSPENDED",
  DELETED = "DELETED",
}

export interface ExecuteTransactionParams {
  sourceWalletId: string;
  destinationWalletId: string;
  amount: bigint;
  transactionType: TransactionType;
  referenceId?: string;
  idempotencyKey: string;
  description?: string;
}

export interface TransactionResult {
  transactionId: string;
  status: TransactionStatus;
  sourceWalletId: string;
  destinationWalletId: string;
  amount: bigint;
}
