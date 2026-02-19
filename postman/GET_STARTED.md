# Quick Start Guide - Postman Collection

## Step 1: Import Collection and Environment

1. Open Postman
2. Click **Import** (top left)
3. Import both files:
   - `Wallet_Service.postman_collection.json`
   - `Wallet_Service.postman_environment.json`

## Step 2: Start the Service

```bash
# Option 1: Docker
docker-compose up

# Option 2: Local
npm run dev
```

## Step 3: Seed the Database

```bash
# Option 1: Docker
docker-compose exec wallet_ms npm run prisma:seed

# Option 2: Local
npm run prisma:seed
```

**Important**: Copy the user IDs and pricing IDs from the seed output!

## Step 4: Configure Environment Variables

1. In Postman, click **Environments** (left sidebar)
2. Select **Wallet Service - Local**
3. Update variables with IDs from seed output:

```
user_id: <from seed output>
gold_pricing_500_id: <from seed output>
gold_pricing_1000_id: <from seed output>
gold_pricing_2500_id: <from seed output>
diamond_pricing_100_id: <from seed output>
diamond_pricing_250_id: <from seed output>
```

## Step 5: Select Environment

1. Click the environment dropdown (top right)
2. Select **Wallet Service - Local**

## Step 6: Test the API

### Quick Test Flow

1. **Health Check** → `GET /health`
   - Should return `{ "status": "ok", "service": "wallet_ms" }`

2. **Get Pricing** → `GET /pricing?asset=GOLD`
   - Should return available pricing bundles

3. **Initiate Payment** → `POST /payments`
   - Uses `user_id` and `gold_pricing_500_id` from environment
   - Automatically credits user wallet

4. **Get Wallet Balance** → `GET /wallets/:user_id?asset=GOLD`
   - Should show updated balance after payment

5. **Spend Credits** → `POST /wallets/spend`
   - Deducts credits from wallet

6. **Get Transaction History** → `GET /wallets/:user_id/transactions`
   - Shows all transactions

### Run Complete Test Scenario

1. Navigate to **Test Scenarios** folder
2. Click **Complete Flow: Top-Up and Spend**
3. Click **Run** (top right)
4. Click **Run Wallet Service - Transaction Engine**

This will execute all requests in sequence automatically!

## Troubleshooting

### "Idempotency-Key header is required"
- Ensure you're using requests from the collection (they have headers pre-configured)
- Check that the `Idempotency-Key` header is present

### "User not found" or "Wallet not found"
- Verify `user_id` is set correctly in environment
- Ensure seed script ran successfully

### Connection refused
- Check service is running: `http://localhost:3000/health`
- Verify `base_url` in environment is `http://localhost:3000`

### Want to test with different user?
- Update `user_id` in environment variables
- Or use `user_id_2` for the second seeded user

## Pro Tips

1. **Use Test Scenarios**: Pre-configured workflows test complete flows
2. **Idempotency Test**: Verify duplicate requests don't create duplicates
3. **Environment Variables**: All IDs are stored as variables for easy switching
4. **Dynamic Keys**: Idempotency keys use timestamps for uniqueness

## Next Steps

- Explore all endpoints in the collection
- Modify request bodies to test different scenarios
- Check transaction history after operations
- Test error scenarios (insufficient balance, invalid IDs, etc.)
