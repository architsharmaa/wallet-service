# Database Setup Guide

## Option 1: Using Docker (Recommended)

### Step 1: Start PostgreSQL Container

```bash
docker-compose up -d postgres
```

This will start only the PostgreSQL container without the wallet service.

### Step 2: Verify Database is Running

```bash
docker ps
```

You should see `wallet_db` container running.

### Step 3: Check Database Connection

```bash
docker-compose exec postgres psql -U postgres -d wallet_db -c "SELECT version();"
```

### Step 4: Run Migrations

```bash
npm run prisma:migrate
```

## Option 2: Using Local PostgreSQL

If you have PostgreSQL installed locally:

### Step 1: Create Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE wallet_db;

# Exit
\q
```

### Step 2: Update .env File

Make sure your `.env` file has the correct credentials:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/wallet_db?schema=public"
PORT=3000
NODE_ENV=development
```

Replace `YOUR_PASSWORD` with your actual PostgreSQL password.

### Step 3: Run Migrations

```bash
npm run prisma:migrate
```

## Troubleshooting

### Error: Authentication failed

**Possible causes:**
1. PostgreSQL is not running
2. Wrong password in `.env` file
3. Database doesn't exist

**Solutions:**

1. **Check if PostgreSQL is running:**
   ```bash
   # Windows
   Get-Service postgresql*
   
   # Or check Docker
   docker ps
   ```

2. **Verify .env credentials match:**
   - Default Docker credentials: `postgres:postgres`
   - Check your local PostgreSQL password if not using Docker

3. **Test connection manually:**
   ```bash
   # Docker
   docker-compose exec postgres psql -U postgres
   
   # Local
   psql -U postgres -h localhost
   ```

### Error: Database doesn't exist

Create the database:

```bash
# Docker (database is auto-created)
docker-compose up -d postgres

# Local PostgreSQL
psql -U postgres -c "CREATE DATABASE wallet_db;"
```

### Reset Everything (Docker)

If you want to start fresh:

```bash
# Stop and remove containers
docker-compose down

# Remove volumes (WARNING: deletes all data)
docker-compose down -v

# Start fresh
docker-compose up -d postgres

# Run migrations
npm run prisma:migrate
```

## Quick Start (Docker)

```bash
# 1. Start PostgreSQL
docker-compose up -d postgres

# 2. Wait a few seconds for database to initialize

# 3. Run migrations
npm run prisma:migrate

# 4. Seed database
npm run prisma:seed

# 5. Start the service
npm run dev
```

## Verify Setup

After setup, verify everything works:

```bash
# Check database connection
npm run prisma:studio
```

This opens Prisma Studio where you can view your database tables.
