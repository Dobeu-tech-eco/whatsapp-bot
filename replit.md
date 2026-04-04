# WhatsApp Automation Bot

## Overview

A WhatsApp automation bot framework using the official WhatsApp Business Cloud API (Meta). Includes a backend webhook server and a React dashboard for configuration and monitoring.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui

## Architecture

### Backend (`artifacts/api-server`)
- Express 5 server at `/api`
- WhatsApp Cloud API integration via `axios`
- Webhook endpoint: GET `/api/webhook` (verification) + POST `/api/webhook` (event handler)
- Automatic keyword-based auto-replies using message rules
- DB seeded on startup with default config and sample rules

### Frontend (`artifacts/whatsapp-bot-dashboard`)
- React dashboard at `/`
- Pages: Dashboard, Messages, Message Flows, Configuration, Webhook Logs
- Uses generated API hooks from `@workspace/api-client-react`

### Database Tables
- `webhook_events` — raw incoming webhook payloads
- `message_log` — sent/received messages
- `bot_config` — key-value bot settings (bot_enabled, phone_number_id, api_version, verify_token)
- `message_rules` — keyword trigger → reply text automation rules

## Environment Variables

Required secrets (set via Replit Secrets):
- `ACCESS_TOKEN` — permanent access token from Meta Business System User
- `PHONE_NUMBER_ID` — phone number ID from WhatsApp product setup
- `VERIFY_TOKEN` — your chosen webhook verification token

Non-secret env vars:
- `WHATSAPP_API_VERSION` — Graph API version (default: v23.0)

Fallback variable names (legacy, also supported):
- `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`

Precedence order for `PHONE_NUMBER_ID` and `VERIFY_TOKEN`:
1. DB config (saved via Configuration UI)
2. `PHONE_NUMBER_ID` / `VERIFY_TOKEN` env var (primary)
3. `WHATSAPP_PHONE_NUMBER_ID` / `WHATSAPP_VERIFY_TOKEN` env var (fallback)

`ACCESS_TOKEN` is read only from env vars (not stored in DB).
API version (`WHATSAPP_API_VERSION`) can be overridden via the Configuration UI.

## WhatsApp Setup

1. Create a Meta Developer App with WhatsApp product
2. Generate a permanent access token via Meta Business Settings > System Users
3. Set the three secrets above in Replit Secrets
4. Configure the webhook URL in Meta App Dashboard: `https://<your-domain>/api/webhook`
5. Set the Verify Token to match your `WHATSAPP_VERIFY_TOKEN` secret
6. Subscribe to the `messages` field

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
