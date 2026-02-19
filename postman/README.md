# Postman Collection for Wallet Service

This directory contains Postman collections and environments for testing the Wallet Service API.

## Files

- **Wallet_Service.postman_collection.json** - Complete API collection with all endpoints
- **Wallet_Service.postman_environment.json** - Environment variables for local development

## Import Instructions

### Option 1: Import Both Files

1. Open Postman
2. Click **Import** button (top left)
3. Select both JSON files:
   - `Wallet_Service.postman_collection.json`
   - `Wallet_Service.postman_environment.json`
4. Click **Import**

### Option 2: Import Collection Only

1. Open Postman
2. Click **Import** button
3. Select `Wallet_Service.postman_collection.json`
4. Click **Import**

## Setup Environment Variables

After importing, you need to set up environment variables:

1. Click on **Environments** in the left sidebar
2. Select **Wallet Service - Local** environment
3. Update the following variables:

### Required Variables

- **base_url**: `http://localhost:3000` (default)
- **user_id**: Get from seed script output or database query
- **pricing_id**: Get from `/pricing` endpoint response

### Getting User IDs

After running the seed script, you can get user IDs by:

1. Querying the database:
```sql
SELECT id, email FROM users;
```

2. Or check the seed script console output

### Getting Pricing IDs

1. Run the **Get All Pricing** request
2. Copy the `id` from the response
3. Update environment variables:
   - `gold_pricing_500_id` - ID for 500 Gold bundle
   - `gold_pricing_1000_id` - ID for 1000 Gold bundle
   - `gold_pricing_2500_id` - ID for 2500 Gold bundle
   - `diamond_pricing_100_id` - ID for 100 Diamonds bundle
   - `diamond_pricing_250_id` - ID for 250 Diamonds bundle

## Collection Structure

### 1. Health Check
- Health check endpoint

### 2. Pricing Module
- Get all pricing bundles
- Get pricing by asset type
- Get Diamond pricing

### 3. Payment Module
- Initiate payment (generic)
- Initiate payment for specific bundles
- All requests include Idempotency-Key header

### 4. Wallet Module
- Get wallet balance
- Spend credits
- Credit wallet (bonus/reward)
- Test insufficient balance scenario

### 5. Transaction History
- Get all transactions
- Get transactions filtered by asset
- Pagination support

### 6. Test Scenarios
- **Complete Flow**: End-to-end test (Top-up → Spend → History)
- **Idempotency Test**: Verify duplicate requests return same result

## Usage Tips

### Idempotency Keys

All mutating operations (POST /payments, POST /wallets/spend, POST /wallets/credit) require an `Idempotency-Key` header. The collection uses dynamic values:

- `payment-{{$timestamp}}-{{$randomInt}}` - Unique payment keys
- `spend-{{$timestamp}}-{{$randomInt}}` - Unique spend keys
- `credit-{{$timestamp}}-{{$randomInt}}` - Unique credit keys

### Running Test Scenarios

1. Select **Wallet Service - Local** environment
2. Navigate to **Test Scenarios** folder
3. Run **Complete Flow: Top-Up and Spend** collection
4. This will execute all requests in sequence

### Testing Idempotency

1. Run **Idempotency Test** → **First Request**
2. Note the transaction ID in response
3. Run **Idempotency Test** → **Duplicate Request (Same Key)**
4. Verify it returns the same transaction ID (no duplicate created)

## Example Workflow

1. **Get Pricing**: Run `Get All Pricing` to see available bundles
2. **Update Environment**: Copy pricing IDs to environment variables
3. **Initiate Payment**: Use `Initiate Payment (Gold 500)` to top-up wallet
4. **Check Balance**: Run `Get Wallet Balance` to verify credits added
5. **Spend Credits**: Use `Spend Credits` to make a purchase
6. **View History**: Run `Get Transaction History` to see all transactions

## Troubleshooting

### 400 Bad Request - Idempotency-Key Missing
- Ensure the request has `Idempotency-Key` header
- Check that the header value is not empty

### 404 Not Found - User/Wallet
- Verify `user_id` is set correctly in environment
- Ensure seed script has been run

### 400 Insufficient Balance
- Top-up wallet first using payment endpoint
- Check current balance using `Get Wallet Balance`

### Connection Refused
- Ensure service is running (`npm run dev` or `docker-compose up`)
- Verify `base_url` is correct (default: `http://localhost:3000`)

## Notes

- All amounts are stored as strings (BigInt representation)
- Asset codes are case-sensitive: `GOLD`, `DIAMOND`
- Transaction history is paginated (max 100 per request)
- System wallets are seeded with 1 billion credits for top-ups
