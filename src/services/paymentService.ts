import { PrismaClient } from "@prisma/client";
import { PaymentRepository } from "../repositories/paymentRepository";
import { WalletService } from "./walletService";
import { AssetTypeRepository } from "../repositories/assetTypeRepository";
import { PaymentStatus, TransactionType, OwnerType } from "../types";
import { NotFoundError, ConflictError, ValidationError } from "../utils/errors";

export class PaymentService {
  private paymentRepo: PaymentRepository;
  private walletService: WalletService;
  private assetTypeRepo: AssetTypeRepository;

  constructor(private prisma: PrismaClient) {
    this.paymentRepo = new PaymentRepository(prisma);
    this.walletService = new WalletService(prisma);
    this.assetTypeRepo = new AssetTypeRepository(prisma);
  }

  async initiatePayment(params: {
    userId: string;
    pricingId: string;
    provider: string;
    idempotencyKey: string;
  }) {
    const { userId, pricingId, provider, idempotencyKey } = params;

    // Check idempotency
    const existingPayment = await this.paymentRepo.findByIdempotencyKey(
      idempotencyKey
    );
    if (existingPayment) {
      return existingPayment;
    }

    // Get pricing details
    let pricing;
    try {
      pricing = await this.prisma.creditPricing.findUnique({
        where: { id: pricingId },
        include: { asset_type: true },
      });
    } catch (error: any) {
      if (error.message?.includes("Invalid uuid") || error.code === "P2023") {
        throw new ValidationError(`Invalid pricing ID format: ${pricingId}`);
      }
      throw error;
    }

    if (!pricing) {
      throw new NotFoundError(`Pricing bundle with ID ${pricingId}`);
    }

    if (!pricing.active) {
      throw new Error("Pricing bundle is not active");
    }

    // Verify user exists
    let user;
    try {
      user = await this.prisma.user.findUnique({
        where: { id: userId },
      });
    } catch (error: any) {
      if (error.message?.includes("Invalid uuid") || error.code === "P2023") {
        throw new ValidationError(`Invalid user ID format: ${userId}`);
      }
      throw error;
    }

    if (!user) {
      throw new NotFoundError(`User with ID ${userId}`);
    }

    // Create payment transaction
    const paymentTransaction = await this.paymentRepo.create({
      user: { connect: { id: userId } },
      idempotency_key: idempotencyKey,
      provider,
      amount: pricing.price_amount,
      currency: pricing.currency,
      status: PaymentStatus.INITIATED,
    });

    // In a real implementation, this would integrate with external payment gateway
    // For now, we'll simulate payment success immediately
    // TODO: Replace with actual payment gateway integration

    // Simulate payment success
    await this.processPaymentSuccess(paymentTransaction.id, {
      externalPaymentId: `ext_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      pricingId: pricing.id,
    });

    return await this.paymentRepo.findByIdempotencyKey(idempotencyKey);
  }

  async processPaymentSuccess(
    paymentId: string,
    params: { externalPaymentId: string; pricingId: string }
  ) {
    return await this.prisma.$transaction(async (tx: any) => {
      const payment = await tx.paymentTransaction.findUnique({
        where: { id: paymentId },
        include: {
          user: true,
        },
      });

      if (!payment) {
        throw new NotFoundError("Payment transaction");
      }

      if (payment.status === PaymentStatus.SUCCESS) {
        // Already processed
        return payment;
      }

      // Get pricing details
      const pricing = await tx.creditPricing.findUnique({
        where: { id: params.pricingId },
        include: { asset_type: true },
      });

      if (!pricing) {
        throw new NotFoundError("Pricing bundle");
      }

      // Update payment status
      await tx.paymentTransaction.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.SUCCESS,
          external_payment_id: params.externalPaymentId,
        },
      });

      // Get or create user wallet
      let userWallet = await tx.wallet.findUnique({
        where: {
          owner_type_owner_id_asset_type_id: {
            owner_type: OwnerType.USER,
            owner_id: payment.user_id,
            asset_type_id: pricing.asset_type_id,
          },
        },
      });

      if (!userWallet) {
        userWallet = await tx.wallet.create({
          data: {
            owner_type: OwnerType.USER,
            owner_id: payment.user_id,
            asset_type_id: pricing.asset_type_id,
            balance: 0n,
          },
        });
      }

      // Get system wallet
      const systemWallet = await tx.wallet.findUnique({
        where: {
          owner_type_owner_id_asset_type_id: {
            owner_type: OwnerType.SYSTEM,
            owner_id: "SYSTEM",
            asset_type_id: pricing.asset_type_id,
          },
        },
      });

      if (!systemWallet) {
        throw new Error("System wallet not found");
      }

      // Execute wallet transaction (top-up)
      // Create a temporary WalletService instance to use the transaction client
      const walletService = new WalletService(this.prisma);
      await walletService.executeTransactionInTx(tx, {
        sourceWalletId: systemWallet.id,
        destinationWalletId: userWallet.id,
        amount: pricing.credits_amount,
        transactionType: TransactionType.TOPUP,
        referenceId: payment.id,
        idempotencyKey: `topup_${payment.idempotency_key}`,
        description: `Top-up via ${payment.provider}`,
      });

      return await tx.paymentTransaction.findUnique({
        where: { id: paymentId },
      });
    });
  }
}
