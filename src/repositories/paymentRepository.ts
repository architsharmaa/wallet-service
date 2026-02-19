import { PrismaClient } from "@prisma/client";
import { PaymentStatus } from "../types";

export class PaymentRepository {
  constructor(private prisma: PrismaClient) {}

  async findByIdempotencyKey(idempotencyKey: string) {
    return this.prisma.paymentTransaction.findUnique({
      where: { idempotency_key: idempotencyKey },
    });
  }

  async create(data: Parameters<typeof this.prisma.paymentTransaction.create>[0]['data']) {
    return this.prisma.paymentTransaction.create({ data });
  }

  async updateStatus(id: string, status: PaymentStatus) {
    return this.prisma.paymentTransaction.update({
      where: { id },
      data: { status },
    });
  }
}
