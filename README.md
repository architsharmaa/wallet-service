# Wallet Service - Transaction Engine

A production-ready microservice for managing wallet transactions with ACID compliance, double-entry ledger system, and idempotent operations.

DESIGN DOC - https://docs.google.com/document/d/1U7t2k7b5HYUx1Pu4LoDcD-zpI28cyMcrheYJ81cWOCU/edit?usp=sharing

## Architecture

This service implements a centralized Transaction Engine with:

- **ACID-compliant operations** - All financial operations execute within PostgreSQL transactions
- **Double-entry ledger model** - Every transaction creates balanced DEBIT and CREDIT entries
- **Idempotent mutating operations** - Prevents duplicate financial operations via idempotency keys
- **Asset-based wallet isolation** - Each asset type (GOLD, DIAMOND, etc.) operates independently
- **Strong consistency** - Synchronous, strongly consistent transactions

## Tech Stack

- **Language**: TypeScript
- **Runtime**: Node.js 20
- **Framework**: Express.js
- **Database**: PostgreSQL 15
- **ORM**: Prisma
- **Validation**: Zod
- **Containerization**: Docker & Docker Compose

## Database Schema

The service maintains 7 core tables:

1. **users** - User accounts
2. **asset_types** - Supported asset types (GOLD, DIAMOND, etc.)
3. **wallets** - User and system wallets per asset type
4. **transactions** - Transaction records with idempotency keys
5. **ledger_entries** - Double-entry ledger (DEBIT/CREDIT)
6. **payment_transactions** - External payment gateway records
7. **credit_pricing** - Pricing bundles for credit purchases

## API Endpoints

### Pricing Module

- `GET /pricing?asset=GOLD&currency=INR` - Get active pricing bundles

### Payment Module

- `POST /payments` - Initiate a payment transaction
  - Requires `Idempotency-Key` header
  - Body: `{ userId, pricingId, provider }`

### Wallet Module

- `GET /wallets/:user_id?asset=GOLD` - Get wallet balance
- `POST /wallets/spend` - Deduct credits (spending)
  - Requires `Idempotency-Key` header
  - Body: `{ userId, assetTypeCode, amount, referenceId?, description? }`
- `POST /wallets/credit` - Add credits (bonus/reward)
  - Requires `Idempotency-Key` header
  - Body: `{ userId, assetTypeCode, amount, referenceId?, description? }`

### Transaction History Module

- `GET /wallets/:user_id/transactions?asset=GOLD&limit=50&offset=0` - Get transaction history

## Setup Instructions

### Prerequisites

- Node.js 20+
- Docker and Docker Compose
- PostgreSQL 15+ (if running locally without Docker)

### Local Development Setup

1. **Clone and install dependencies:**

```bash
npm install
```

2. **Set up environment variables:**

```bash
cp .env.example .env
```

Edit `.env` with your database connection string:

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/wallet_db?schema=public"
PORT=3000
NODE_ENV=development
```

3. **Set up database:**

```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database
npm run prisma:seed
```

4. **Start development server:**

```bash


```

The service will be available at `http://localhost:3000`

### Docker Setup

1. **Build and start services:**

```bash
docker-compose up --build
```

This will:
- Start PostgreSQL database
- Run migrations automatically
- Start the wallet service

2. **Seed the database (optional):**

```bash
docker-compose exec wallet_ms npm run prisma:seed
```

3. **Access the service:**

- API: `http://localhost:3000`
- Health check: `http://localhost:3000/health`

### Database Migrations

```bash
# Create a new migration
npm run prisma:migrate

# Apply migrations in production
npx prisma migrate deploy
```

## Key Concepts

### ACID Compliance

All wallet operations execute within a single PostgreSQL transaction, ensuring:
- **Atomicity**: All operations succeed or fail together
- **Consistency**: Database constraints prevent invalid states
- **Isolation**: Row-level locking prevents concurrent corruption
- **Durability**: Committed transactions are persisted

### Double-Entry Ledger

Every transaction creates two ledger entries:
- One **DEBIT** entry (source wallet)
- One **CREDIT** entry (destination wallet)

Both entries reference the same transaction ID and must balance.

### Idempotency

Mutating operations require an `Idempotency-Key` header:
- Duplicate requests with the same key return the original result
- Prevents duplicate financial operations
- Stored in `transactions.idempotency_key` (UNIQUE constraint)

### Concurrency Control

- Row-level locking (`SELECT FOR UPDATE`) on wallet rows
- Consistent lock ordering prevents deadlocks
- Balance validation occurs after locking

### Asset-Based Isolation

- Each asset type has independent wallets
- Exactly one SYSTEM wallet per asset type
- Transactions only occur between wallets of the same asset type

## Example Usage

### Get Pricing

```bash
curl http://localhost:3000/pricing?asset=GOLD&currency=INR
```

### Initiate Payment

```bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: payment-123" \
  -d '{
    "userId": "user-uuid",
    "pricingId": "pricing-uuid",
    "provider": "stripe"
  }'
```

### Get Wallet Balance

```bash
curl http://localhost:3000/wallets/USER_ID?asset=GOLD
```

### Spend Credits

```bash
curl -X POST http://localhost:3000/wallets/spend \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: spend-456" \
  -d '{
    "userId": "user-uuid",
    "assetTypeCode": "GOLD",
    "amount": "100",
    "description": "Purchase item"
  }'
```

### Credit Wallet (Bonus/Reward)

```bash
curl -X POST http://localhost:3000/wallets/credit \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: credit-789" \
  -d '{
    "userId": "user-uuid",
    "assetTypeCode": "GOLD",
    "amount": "50",
    "description": "Referral bonus"
  }'
```

### Get Transaction History

```bash
curl "http://localhost:3000/wallets/USER_ID/transactions?asset=GOLD&limit=20&offset=0"
```

## Project Structure

```
src/
  controllers/     # Request handlers
  services/        # Business logic
  repositories/    # Database access layer
  routes/          # Route definitions
  middleware/      # Express middleware
  types/           # TypeScript types and enums
  utils/           # Utility functions and errors
prisma/
  schema.prisma    # Database schema
  seed.ts          # Seed script
```

## Testing

Health check endpoint:

```bash
curl http://localhost:3000/health
```

## Production Considerations

- Set `NODE_ENV=production`
- Use environment variables for sensitive configuration
- Configure proper database connection pooling
- Set up monitoring and logging
- Implement rate limiting
- Add authentication/authorization middleware
- Configure CORS appropriately
- Set up database backups

## Trade-offs

As per design document:

- **Double-Entry Ledger vs Simple Balance Updates** - Chose double-entry for auditability at the cost of complexity
- **Stored Balance vs Ledger Computation** - Stored balances for performance with strict transactional logic
- **Strong Consistency vs Eventual Consistency** - Prioritized strong consistency over distributed scalability
- **Idempotency at Transaction Layer** - Enforced at transaction level despite added storage
- **Asset-Based Wallet Isolation** - Isolated wallets per asset type accepting schema complexity
- **Centralized Transaction Engine** - Centralized financial logic to maintain clear invariants

## License

ISC
