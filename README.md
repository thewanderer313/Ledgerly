# Ledgerly

A single-user web app for tracking which bills have been paid (or verified as auto-paid) each month, across both office and home contexts. A status memory layer over existing payment systems (Bill.com, mailed checks, credit-card portals, ACH auto-deduct) — not a payment processor.

## Repository layout

```
.
├── docs/superpowers/
│   ├── specs/  — design specs
│   └── plans/  — implementation plans
└── ledgerly/   — the Next.js application
```

## Local development

```bash
cd ledgerly
npm install
cp .env.local.example .env.local   # then fill in Supabase credentials
npm run dev
```

App runs at http://localhost:3000.

## Tech stack

- Next.js 16 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui (Base UI primitives)
- Supabase (Postgres + Auth + Row-Level Security)
- Vitest for unit tests
- Hosted on Vercel
