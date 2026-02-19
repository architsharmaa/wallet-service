import { PrismaClient } from "@prisma/client";
import { OwnerType } from "../types";

export class WalletRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: string) {
    return this.prisma.wallet.findUnique({
      where: { id },
      include: { asset_type: true },
    });
  }

  async findByOwnerAndAsset(
    ownerType: OwnerType,
    ownerId: string,
    assetTypeId: string
  ) {
    return this.prisma.wallet.findUnique({
      where: {
        owner_type_owner_id_asset_type_id: {
          owner_type: ownerType,
          owner_id: ownerId,
          asset_type_id: assetTypeId,
        },
      },
      include: { asset_type: true },
    });
  }

  async findSystemWallet(assetTypeId: string) {
    return this.findByOwnerAndAsset(OwnerType.SYSTEM, "SYSTEM", assetTypeId);
  }

  async findUserWallet(userId: string, assetTypeId: string) {
    return this.findByOwnerAndAsset(OwnerType.USER, userId, assetTypeId);
  }

  async lockWalletForUpdate(id: string) {
    return this.prisma.$queryRaw<Array<any>>`
      SELECT * FROM wallets WHERE id = ${id} FOR UPDATE
    `;
  }

  async lockWalletsForUpdate(ids: string[]) {
    // Lock wallets in consistent order to prevent deadlocks
    const sortedIds = [...ids].sort();
    return this.prisma.$queryRaw<Array<any>>`
      SELECT * FROM wallets WHERE id = ANY(${sortedIds}) ORDER BY id FOR UPDATE
    `;
  }

  async updateBalance(id: string, newBalance: bigint) {
    return this.prisma.wallet.update({
      where: { id },
      data: { balance: newBalance },
    });
  }

  async create(data: Parameters<typeof this.prisma.wallet.create>[0]['data']) {
    return this.prisma.wallet.create({ data });
  }
}
