import { Request, Response } from "express";
import { PaymentService } from "../services/paymentService";
import { PrismaClient } from "@prisma/client";
import { ValidationError } from "../utils/errors";
import { z } from "zod";

const initiatePaymentSchema = z.object({
  userId: z.string().uuid(),
  pricingId: z.string().uuid(),
  provider: z.string().min(1),
});

export class PaymentController {
  private paymentService: PaymentService;

  constructor(private prisma: PrismaClient) {
    this.paymentService = new PaymentService(prisma);
  }

  initiatePayment = async (req: Request, res: Response) => {
    const idempotencyKey = req.idempotencyKey!;

    const validationResult = initiatePaymentSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessages = validationResult.error.errors.map((e) => {
        if (e.code === "invalid_string" && e.validation === "uuid") {
          return `Invalid UUID format for ${e.path.join(".")}`;
        }
        return e.message;
      });
      throw new ValidationError(errorMessages.join(", "));
    }

    const { userId, pricingId, provider } = validationResult.data;

    const payment = await this.paymentService.initiatePayment({
      userId,
      pricingId,
      provider,
      idempotencyKey,
    });

    if (!payment) {
      throw new Error("Payment creation failed");
    }

    res.status(201).json({
      data: {
        id: payment.id,
        userId: payment.user_id,
        externalPaymentId: payment.external_payment_id,
        provider: payment.provider,
        amount: payment.amount.toString(),
        currency: payment.currency,
        status: payment.status,
        createdAt: payment.created_at,
      },
    });
  };
}
