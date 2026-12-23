# Sulver Design

Site da Sulver Design com páginas para apresentar soluções digitais a negócios locais e receber pedidos de orçamento.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server at `/api`
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Admin preview: `SULVER_ADMIN_EMAIL` as a shared environment variable and `SULVER_ADMIN_PASSWORD` as a Replit Secret (minimum 14 characters); `SESSION_SECRET` signs the short-lived admin session.
- Cloudflare Pages: configure `ADMIN_PASSWORD`, `GEMINI_API_KEY`, and the `SULVER_KV` binding in Cloudflare; see `CLOUDFLARE_DEPLOY.md`.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/sulver-design/` — Sulver Design website and Supabase quote form
- `artifacts/api-server/` — shared API, including `POST /api/quote-requests`
- `functions/` and `cloudflare/` — Cloudflare Pages API and KV-backed persistence
- `wrangler.toml` — Pages output and `SULVER_KV` binding
- `lib/api-spec/openapi.yaml` — API contract source of truth
- `artifacts/sulver-design/drizzle/migrations/` — quote request table migration
- `artifacts/mockup-sandbox/` — reusable UI preview canvas

## Architecture decisions

- Quote requests go through the shared API server so the Supabase service-role key stays server-side.
- The provided SQL migration is stored with the website; it must be applied to Supabase separately.
- The Replit admin API lives in the shared API server and reads quote requests from Supabase. The Replit chat remains simulated and is not persisted; cPanel uses its separate PHP/MySQL admin API.
- The Cloudflare static build uses `VITE_SULVER_API_MODE=cloudflare`; its Pages Functions store quotes, chats, and aggregate analytics in KV. Do not add visitor IPs or stable visitor identifiers to analytics.

## Product

- Home page, solutions gallery, quote request page, simulated chat, and WhatsApp contact link.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
