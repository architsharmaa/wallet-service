import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting seed...");

  // Create asset types
  const goldAsset = await prisma.assetType.upsert({
    where: { code: "GOLD" },
    update: {},
    create: {
      code: "GOLD",
      name: "Gold Coins",
    },
  });

  const diamondAsset = await prisma.assetType.upsert({
    where: { code: "DIAMOND" },
    update: {},
    create: {
      code: "DIAMOND",
      name: "Diamonds",
    },
  });

  console.log("Created asset types:", { goldAsset, diamondAsset });

  // Create system wallets
  // System wallets are seeded with a large balance to support top-ups
  // In production, you may want to use a different approach (e.g., allow negative balances for system wallets)
  const SYSTEM_WALLET_INITIAL_BALANCE = 1000000000n; // 1 billion credits

  const goldSystemWallet = await prisma.wallet.upsert({
    where: {
      owner_type_owner_id_asset_type_id: {
        owner_type: "SYSTEM",
        owner_id: "SYSTEM",
        asset_type_id: goldAsset.id,
      },
    },
    update: {},
    create: {
      owner_type: "SYSTEM",
      owner_id: "SYSTEM",
      asset_type_id: goldAsset.id,
      balance: SYSTEM_WALLET_INITIAL_BALANCE,
    },
  });

  const diamondSystemWallet = await prisma.wallet.upsert({
    where: {
      owner_type_owner_id_asset_type_id: {
        owner_type: "SYSTEM",
        owner_id: "SYSTEM",
        asset_type_id: diamondAsset.id,
      },
    },
    update: {},
    create: {
      owner_type: "SYSTEM",
      owner_id: "SYSTEM",
      asset_type_id: diamondAsset.id,
      balance: SYSTEM_WALLET_INITIAL_BALANCE,
    },
  });

  console.log("Created system wallets:", {
    goldSystemWallet,
    diamondSystemWallet,
  });

  // Create sample users
  const user1 = await prisma.user.upsert({
    where: { email: "user1@example.com" },
    update: {},
    create: {
      email: "user1@example.com",
      status: "ACTIVE",
    },
  });

  const user2 = await prisma.user.upsert({
    where: { email: "user2@example.com" },
    update: {},
    create: {
      email: "user2@example.com",
      status: "ACTIVE",
    },
  });

  console.log("Created users:", { user1, user2 });

  // Create user wallets
  const user1GoldWallet = await prisma.wallet.upsert({
    where: {
      owner_type_owner_id_asset_type_id: {
        owner_type: "USER",
        owner_id: user1.id,
        asset_type_id: goldAsset.id,
      },
    },
    update: {},
    create: {
      owner_type: "USER",
      owner_id: user1.id,
      asset_type_id: goldAsset.id,
      balance: 0n,
    },
  });

  const user1DiamondWallet = await prisma.wallet.upsert({
    where: {
      owner_type_owner_id_asset_type_id: {
        owner_type: "USER",
        owner_id: user1.id,
        asset_type_id: diamondAsset.id,
      },
    },
    update: {},
    create: {
      owner_type: "USER",
      owner_id: user1.id,
      asset_type_id: diamondAsset.id,
      balance: 0n,
    },
  });

  const user2GoldWallet = await prisma.wallet.upsert({
    where: {
      owner_type_owner_id_asset_type_id: {
        owner_type: "USER",
        owner_id: user2.id,
        asset_type_id: goldAsset.id,
      },
    },
    update: {},
    create: {
      owner_type: "USER",
      owner_id: user2.id,
      asset_type_id: goldAsset.id,
      balance: 0n,
    },
  });

  const user2DiamondWallet = await prisma.wallet.upsert({
    where: {
      owner_type_owner_id_asset_type_id: {
        owner_type: "USER",
        owner_id: user2.id,
        asset_type_id: diamondAsset.id,
      },
    },
    update: {},
    create: {
      owner_type: "USER",
      owner_id: user2.id,
      asset_type_id: diamondAsset.id,
      balance: 0n,
    },
  });

  console.log("Created user wallets:", {
    user1GoldWallet,
    user1DiamondWallet,
    user2GoldWallet,
    user2DiamondWallet,
  });

  // Create pricing bundles
  const goldPricing1 = await prisma.creditPricing.create({
    data: {
      asset_type_id: goldAsset.id,
      credits_amount: 500n,
      price_amount: 10000n, // 100.00 INR in paise
      currency: "INR",
      active: true,
    },
  });

  const goldPricing2 = await prisma.creditPricing.create({
    data: {
      asset_type_id: goldAsset.id,
      credits_amount: 1000n,
      price_amount: 18000n, // 180.00 INR in paise
      currency: "INR",
      active: true,
    },
  });

  const goldPricing3 = await prisma.creditPricing.create({
    data: {
      asset_type_id: goldAsset.id,
      credits_amount: 2500n,
      price_amount: 40000n, // 400.00 INR in paise
      currency: "INR",
      active: true,
    },
  });

  const diamondPricing1 = await prisma.creditPricing.create({
    data: {
      asset_type_id: diamondAsset.id,
      credits_amount: 100n,
      price_amount: 50000n, // 500.00 INR in paise
      currency: "INR",
      active: true,
    },
  });

  const diamondPricing2 = await prisma.creditPricing.create({
    data: {
      asset_type_id: diamondAsset.id,
      credits_amount: 250n,
      price_amount: 110000n, // 1100.00 INR in paise
      currency: "INR",
      active: true,
    },
  });

  console.log("Created pricing bundles:", {
    goldPricing1,
    goldPricing2,
    goldPricing3,
    diamondPricing1,
    diamondPricing2,
  });

  console.log("\n" + "=".repeat(60));
  console.log("POSTMAN ENVIRONMENT VARIABLES");
  console.log("=".repeat(60));
  console.log(`user_id: ${user1.id}`);
  console.log(`user_id_2: ${user2.id}`);
  console.log(`gold_pricing_500_id: ${goldPricing1.id}`);
  console.log(`gold_pricing_1000_id: ${goldPricing2.id}`);
  console.log(`gold_pricing_2500_id: ${goldPricing3.id}`);
  console.log(`diamond_pricing_100_id: ${diamondPricing1.id}`);
  console.log(`diamond_pricing_250_id: ${diamondPricing2.id}`);
  console.log("=".repeat(60));
  console.log("\nSeed completed successfully!");
  console.log("\nCopy the above IDs into your Postman environment variables.");
}

main()
  .catch((e) => {
    console.error("Error during seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
