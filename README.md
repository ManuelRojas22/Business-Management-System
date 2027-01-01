# NexaERP - Multi-tenant ERP SaaS with Microservices

A modern ERP system built with microservices architecture using NestJS, Next.js, PostgreSQL, and Prisma.

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────────────┐
│  Frontend   │────▶│ API Gateway  │────▶│ Inventory Service   │
│  (Next.js)  │     │  (NestJS)    │     │     (NestJS)        │
│  Port 3000  │     │  Port 4000   │     │     Port 3001       │
└─────────────┘     └──────────────┘     └─────────────────────┘
                                               │
                                               ▼
                                        ┌──────────────┐
                                        │  PostgreSQL  │
                                        │   Port 5432  │
                                        └──────────────┘
```

## Services

| Service | Technology | Port | Description |
|---------|------------|------|-------------|
| Frontend | Next.js 15, TypeScript, Tailwind | 3000 | Product management UI |
| API Gateway | NestJS 11 | 4000 | Routes requests, handles CORS |
| Inventory Service | NestJS 11, Prisma 6 | 3001 | Product CRUD with validation |
| Database | PostgreSQL 16 | 5432 | Data persistence |

## Prerequisites

- **Node.js** 20+
- **pnpm** 12+
- **Docker Desktop** (for PostgreSQL)
- **Git**

## Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd nexaerp
pnpm install
```

### 2. Start Database

```bash
# Start PostgreSQL in Docker
docker compose up -d

# Verify database is ready
docker compose ps
```

### 3. Set Up Environment Variables

```bash
# Copy example env files
cp .env.example .env
cp backend/services/inventory-service/.env.example backend/services/inventory-service/.env
cp backend/api-gateway/.env.example backend/api-gateway/.env
cp frontend/.env.example frontend/.env
```

### 4. Initialize Database

```bash
# Generate Prisma client and push schema
cd backend/services/inventory-service
pnpm db:generate
pnpm db:push
cd ../..
```

### 5. Start All Services

```bash
# Option 1: Start all services together (requires concurrent terminals)
pnpm dev

# Option 2: Start each service in separate terminals
# Terminal 1 - Inventory Service
cd backend/services/inventory-service && pnpm dev

# Terminal 2 - API Gateway
cd backend/api-gateway && pnpm dev

# Terminal 3 - Frontend
cd frontend && pnpm dev
```

### 6. Access the Application

- **Frontend**: http://localhost:3000
- **API Gateway**: http://localhost:4000
- **Inventory Service API**: http://localhost:3001
- **Swagger Docs**: http://localhost:3001/docs

## Development

### Project Structure

```
nexaerp/
├── docker-compose.yml          # PostgreSQL container
├── pnpm-workspace.yaml         # Monorepo config
├── package.json                # Root scripts
├── .env.example                # Environment template
├── .gitignore
├── backend/
│   ├── services/
│   │   └── inventory-service/  # Product CRUD microservice
│   │       ├── src/
│   │       │   ├── main.ts
│   │       │   ├── app.module.ts
│   │       │   ├── prisma/
│   │       │   └── modules/products/
│   │       ├── prisma/schema.prisma
│   │       └── package.json
│   └── api-gateway/            # API Gateway
│       ├── src/
│       │   ├── main.ts
│       │   ├── app.module.ts
│       │   └── inventory-proxy/
│       └── package.json
└── frontend/                   # Next.js application
    ├── src/
    │   ├── app/
    │   ├── components/
    │   ├── lib/
    │   └── types/
    └── package.json
```

### API Endpoints

All endpoints are accessed through the API Gateway at `http://localhost:4000/api`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/inventory/products` | List all products |
| GET | `/inventory/products/:id` | Get product by ID |
| POST | `/inventory/products` | Create product |
| PUT | `/inventory/products/:id` | Update product |
| DELETE | `/inventory/products/:id` | Delete product |

### Product Schema

```typescript
{
  id: string (UUID)
  name: string (max 255 chars)
  sku: string (unique, max 100 chars)
  price: number (positive, 2 decimal places)
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Validation Rules

- **Name**: Required, max 255 characters
- **SKU**: Required, unique, max 100 characters (auto-uppercased)
- **Price**: Required, positive number, max 2 decimal places

### Error Responses

```json
// Validation Error (400)
{
  "statusCode": 400,
  "message": "name: Name is required; sku: SKU is required",
  "error": "Bad Request"
}

// Duplicate SKU (409)
{
  "statusCode": 409,
  "message": "Product with SKU \"LAP-PRO-15\" already exists",
  "error": "Conflict"
}

// Not Found (404)
{
  "statusCode": 404,
  "message": "Product with ID \"...\" not found",
  "error": "Not Found"
}
```

## Available Scripts

### Root Level

```bash
pnpm dev              # Start all services (dev mode)
pnpm build            # Build all services
pnpm db:generate      # Generate Prisma client
pnpm db:push          # Push schema to database
pnpm db:migrate       # Run migrations
pnpm db:studio        # Open Prisma Studio
pnpm docker:up        # Start PostgreSQL
pnpm docker:down      # Stop PostgreSQL
```

### Inventory Service

```bash
cd backend/services/inventory-service
pnpm dev              # Start with hot reload
pnpm build            # Build for production
pnpm start:prod       # Run production build
pnpm db:generate      # Generate Prisma client
pnpm db:push          # Push schema changes
pnpm db:migrate       # Create and run migration
pnpm db:studio        # Open Prisma Studio
pnpm test             # Run tests
```

### API Gateway

```bash
cd backend/api-gateway
pnpm dev              # Start with hot reload
pnpm build            # Build for production
pnpm start:prod       # Run production build
pnpm test             # Run tests
```

### Frontend

```bash
cd frontend
pnpm dev              # Start dev server
pnpm build            # Build for production
pnpm start            # Run production build
pnpm lint             # Run ESLint
pnpm type-check       # TypeScript check
```

## Environment Variables

### Root (.env)

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nexaerp?schema=public"
```

### Inventory Service

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nexaerp?schema=public"
INVENTORY_SERVICE_PORT=3001
INVENTORY_SERVICE_HOST=localhost
CORS_ORIGIN=http://localhost:3000
```

### API Gateway

```env
API_GATEWAY_PORT=4000
API_GATEWAY_HOST=localhost
INVENTORY_SERVICE_HOST=localhost
INVENTORY_SERVICE_PORT=3001
CORS_ORIGIN=http://localhost:3000
```

### Frontend

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## Troubleshooting

### Database Connection Issues

1. Ensure Docker Desktop is running
2. Check container status: `docker compose ps`
3. View logs: `docker compose logs postgres`
4. Verify DATABASE_URL in .env files

### Port Conflicts

Default ports:
- 3000: Frontend
- 3001: Inventory Service
- 4000: API Gateway
- 5432: PostgreSQL

Change ports in respective .env files if needed.

### Prisma Issues

```bash
# Regenerate client
cd backend/services/inventory-service
pnpm db:generate

# Reset database (development only)
pnpm db:push --force-reset
```

### CORS Errors

Ensure `CORS_ORIGIN` in backend services matches frontend URL (default: http://localhost:3000).

## Production Deployment

1. Build all services:
   ```bash
   pnpm build
   ```

2. Run database migrations:
   ```bash
   cd backend/services/inventory-service
   pnpm db:migrate:prod
   ```

3. Start services with production commands:
   ```bash
   # Inventory Service
   cd backend/services/inventory-service && pnpm start:prod

   # API Gateway
   cd backend/api-gateway && pnpm start:prod

   # Frontend
   cd frontend && pnpm start
   ```

4. Configure reverse proxy (nginx/Traefik) for SSL termination and routing.

## License

MIT