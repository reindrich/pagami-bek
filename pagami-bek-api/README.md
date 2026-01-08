# Pagami-Bek API

Backend API for the Pagami-Bek bill splitting and payment request app.

## Tech Stack

- **Runtime:** Node.js 20+
- **Framework:** Fastify
- **Language:** TypeScript
- **Database:** PostgreSQL (via Prisma)
- **Cache:** Redis
- **SMS:** Twilio

## Getting Started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- npm or yarn

### Setup

1. Install dependencies:
```bash
npm install
```

2. Start the database and Redis:
```bash
docker-compose up -d
```

3. Copy environment file and configure:
```bash
cp .env.example .env
# Edit .env with your settings
```

4. Run database migrations:
```bash
npm run db:migrate
```

5. Generate Prisma client:
```bash
npm run db:generate
```

6. Start development server:
```bash
npm run dev
```

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run tests |
| `npm run db:migrate` | Run database migrations |
| `npm run db:studio` | Open Prisma Studio |

## API Documentation

When the server is running, visit:
- Swagger UI: http://localhost:3000/docs
- Health Check: http://localhost:3000/health

## Project Structure

```
src/
├── index.ts          # Application entry point
├── routes/           # API route handlers
├── services/         # Business logic
├── repositories/     # Database operations
├── middlewares/      # Express middlewares
├── utils/            # Utility functions
└── types/            # TypeScript types
```

## Environment Variables

See `.env.example` for required variables.
