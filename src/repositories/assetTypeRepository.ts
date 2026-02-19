import { PrismaClient } from "@prisma/client";

export class AssetTypeRepository {
  constructor(private prisma: PrismaClient) {}

  async findByCode(code: string) {
    return this.prisma.assetType.findUnique({
      where: { code },
    });
  }

  async findAll() {
    return this.prisma.assetType.findMany({
      orderBy: { code: "asc" },
    });
  }

  async findById(id: string) {
    return this.prisma.assetType.findUnique({
      where: { id },
    });
  }
}
