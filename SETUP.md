# Quick Setup Guide

## Prerequisites
- Node.js 20+
- Docker & Docker Compose (recommended)
- PostgreSQL 15+ (if not using Docker)

## Quick Start with Docker

1. **Start services:**
```bash
docker-compose up --build
```

2. **Seed database (in a new terminal):**
```bash
docker-compose exec wallet_ms npm run prisma:seed
```

3. **Access the service:**
- API: http://localhost:3000
- Health: http://localhost:3000/health

## Local Development Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment:**
```bash
# .env file is already created with default values
# Edit if needed
```

3. **Set up database:**
```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations (creates database schema)
npm run prisma:migrate

# Seed database
npm run prisma:seed
```

4. **Start development server:**
```bash
npm run dev
```

## Testing the API

### 1. Get Pricing
```bash
curl http://localhost:3000/pricing?asset=GOLD&currency=INR
```

### 2. Get User ID from seed
Check the console output when running the seed script, or query the database.

### 3. Initiate Payment
```bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: test-payment-001" \
  -d '{
    "userId": "USER_UUID_FROM_SEED",
    "pricingId": "PRICING_UUID_FROM_SEED",
    "provider": "stripe"
  }'
```

### 4. Get Wallet Balance
```bash
curl "http://localhost:3000/wallets/USER_UUID?asset=GOLD"
```

### 5. Spend Credits
```bash
curl -X POST http://localhost:3000/wallets/spend \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: test-spend-001" \
  -d '{
    "userId": "USER_UUID",
    "assetTypeCode": "GOLD",
    "amount": "100",
    "description": "Test purchase"
  }'
```

### 6. Credit Wallet (Bonus)
```bash
curl -X POST http://localhost:3000/wallets/credit \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: test-credit-001" \
  -d '{
    "userId": "USER_UUID",
    "assetTypeCode": "GOLD",
    "amount": "50",
    "description": "Referral bonus"
  }'
```

### 7. Get Transaction History
```bash
curl "http://localhost:3000/wallets/USER_UUID/transactions?asset=GOLD&limit=10"
```

## Important Notes

- All mutating operations (POST /payments, POST /wallets/spend, POST /wallets/credit) require an `Idempotency-Key` header
- System wallets are seeded with 1 billion credits to support top-ups
- All transactions are ACID-compliant and use double-entry ledger
- Database migrations run automatically in Docker setup

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check DATABASE_URL in .env file
- For Docker: ensure postgres service is healthy before wallet_ms starts

### Migration Issues
```bash
# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Then seed again
npm run prisma:seed
```

### Port Already in Use
- Change PORT in .env file
- Or stop the service using port 3000
