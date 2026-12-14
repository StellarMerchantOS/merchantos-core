# MerchantOS Core

Open-core foundation for non-custodial crypto payment acceptance and financial operations.

## Development

Requirements: Node.js 22+, pnpm and Docker Compose.

Install dependencies:

    pnpm install

Start PostgreSQL, Redis, apply migrations, and run API and worker:

    pnpm dev

Run checks:

    pnpm check

API health endpoint: http://localhost:3000/health

## Important

This repository currently contains a development foundation, not a production payment processor.
Mainnet payments, custody, commission collection and blockchain settlement are not enabled.
Never use the development database credentials in production.
