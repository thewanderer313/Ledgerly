# Ledgerly Phase 1 — Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the Ledgerly web app with email/password login, an Office/Home space toggle, and full vendor CRUD (including cadence) deployed live on Vercel with Supabase as the backend. After this plan, Ryan can log in and populate his real vendor list.

**Architecture:** Next.js 14 App Router (TypeScript) frontend, Supabase (Postgres + Auth + RLS) backend, deployed on Vercel free tier. Tailwind CSS + shadcn/ui for styling. Space (Office vs Home) is a column on `vendors`, surfaced as a top-level UI toggle that filters all queries. Auth is enforced via Next.js middleware that redirects unauthenticated requests to the login page.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, shadcn/ui, Supabase JS client (`@supabase/ssr` + `@supabase/supabase-js`), Vitest + @testing-library/react for tests, Zod for input validation.

**Reference spec:** `docs/superpowers/specs/2026-05-01-ap-tracker-design.md`

---

## File Structure (created by this plan)

```
ledgerly/
├── app/
│   ├── layout.tsx                     # Root layout
│   ├── page.tsx                       # Redirects to /dashboard or /login
│   ├── globals.css                    # Tailwind directives
│   ├── login/
│   │   └── page.tsx                   # Login form (email + password)
│   ├── auth/
│   │   ├── callback/route.ts          # Supabase auth callback (post-login redirect)
│   │   └── signout/route.ts           # POST handler to sign out
│   └── (app)/                         # Authenticated routes
│       ├── layout.tsx                 # Nav header w/ Office/Home toggle + sign-out
│       ├── dashboard/
│       │   └── page.tsx               # Phase 1 placeholder ("Phase 2 coming")
│       └── vendors/
│           ├── page.tsx               # Vendors list (filtered by active space)
│           ├── new/
│           │   └── page.tsx           # Create vendor
│           └── [id]/
│               └── page.tsx           # Edit vendor
├── components/
│   ├── ui/                            # shadcn-generated primitives (button, input, etc.)
│   ├── nav-bar.tsx                    # Top nav with toggle, vendors link, sign-out
│   ├── space-toggle.tsx               # Office/Home toggle UI
│   ├── vendor-form.tsx                # Reused for create + edit
│   ├── cadence-picker.tsx             # Cadence preset + month chips
│   └── confirm-button.tsx             # Reusable confirm-dialog wrapper
├── lib/
│   ├── supabase/
│   │   ├── client.ts                  # Browser client
│   │   ├── server.ts                  # Server (RSC) client
│   │   └── middleware.ts              # Edge middleware client
│   ├── space.ts                       # Read/write active space (cookie)
│   ├── cadence.ts                     # Cadence preset → due_months mapping
│   ├── vendor-actions.ts              # Server Actions: create/update/delete vendor
│   └── types.ts                       # Vendor, Space, Cadence, PaymentMethod types
├── tests/
│   ├── cadence.test.ts                # Pure-logic tests for cadence helpers
│   └── space.test.ts                  # Pure-logic tests for space cookie helpers
├── supabase/
│   └── migrations/
│       └── 0001_init.sql              # Schema + RLS for vendors table
├── middleware.ts                      # Next.js middleware (redirects unauth)
├── .env.local.example                 # Template; user copies to .env.local
├── .gitignore
├── package.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── vitest.config.ts
└── README.md
```

---

## Task 1: Initialize git and Next.js project

**Files:**
- Create: `ledgerly/` (entire scaffold)

- [ ] **Step 1: Create the project root and initialize git**

Run from `C:/Users/Ryank/Desktop/Vibe Coding/Accounts Payable tracker/`:

```bash
git init
git config user.name "Ryan"
git config user.email "ryan.knox13@gmail.com"
echo "node_modules" > .gitignore
echo ".next" >> .gitignore
echo ".env.local" >> .gitignore
echo ".vercel" >> .gitignore
git add .gitignore docs/
git commit -m "chore: initial commit with design spec and plan"
```

- [ ] **Step 2: Scaffold Next.js app**

Run from project root:

```bash
npx create-next-app@latest ledgerly --typescript --tailwind --app --src-dir=false --import-alias="@/*" --use-npm --no-eslint --no-turbopack
```

When prompted, accept defaults. This creates `ledgerly/` with Next.js 14 App Router + Tailwind preconfigured.

- [ ] **Step 3: Verify the scaffold runs**

```bash
cd ledgerly
npm run dev
```

Expected: Server starts on http://localhost:3000 and shows the default Next.js welcome page. Stop the server with Ctrl+C.

- [ ] **Step 4: Commit**

```bash
git add ledgerly
git commit -m "chore: scaffold Next.js 14 app with TypeScript and Tailwind"
```

---

## Task 2: Install dependencies and configure Vitest

**Files:**
- Modify: `ledgerly/package.json`
- Create: `ledgerly/vitest.config.ts`

- [ ] **Step 1: Install Supabase, Zod, and test deps**

Run from `ledgerly/`:

```bash
npm install @supabase/supabase-js @supabase/ssr zod
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom jsdom @types/node
```

- [ ] **Step 2: Create Vitest config**

Create `ledgerly/vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
})
```

- [ ] **Step 3: Add test script to package.json**

Edit `ledgerly/package.json` `scripts` section to add:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 4: Verify Vitest runs**

Create a temp file `ledgerly/tests/sanity.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'

describe('sanity', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2)
  })
})
```

Run:

```bash
npm test
```

Expected: PASS, 1 test passed. Then delete `tests/sanity.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add ledgerly
git commit -m "chore: add Supabase, Zod, and Vitest dependencies"
```

---

## Task 3: Install and configure shadcn/ui

**Files:**
- Modify: `ledgerly/components.json` (created by shadcn)
- Modify: `ledgerly/app/globals.css`

- [ ] **Step 1: Initialize shadcn**

Run from `ledgerly/`:

```bash
npx shadcn@latest init -d
```

When prompted: choose "New York" style, "Slate" base color, accept other defaults. This creates `components/ui/` and updates `globals.css`.

- [ ] **Step 2: Add the primitive components we'll use in Phase 1**

```bash
npx shadcn@latest add button input label select checkbox dialog toast form
```

- [ ] **Step 3: Verify a primitive renders**

Edit `ledgerly/app/page.tsx` to a smoke test:

```tsx
import { Button } from '@/components/ui/button'

export default function Home() {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">Ledgerly</h1>
      <Button>Test button</Button>
    </main>
  )
}
```

Run `npm run dev`, open http://localhost:3000, confirm a styled button renders. Stop the server.

- [ ] **Step 4: Commit**

```bash
git add ledgerly
git commit -m "chore: install shadcn/ui and add Phase 1 primitives"
```

---

## Task 4: User-driven setup — Vercel and Supabase accounts

This task is performed by Ryan with guidance. The implementing engineer should pause and walk Ryan through these steps, then resume.

**Files:**
- Create: `ledgerly/.env.local.example`
- Create: `ledgerly/.env.local` (Ryan-specific; not committed)

- [ ] **Step 1: Sign up for Supabase**

Walk Ryan through:
1. Open https://supabase.com/dashboard/sign-up
2. Sign up with email `ryan.knox13@gmail.com` (or GitHub, his choice)
3. Create a new project named **"Ledgerly"**, region: `us-east-1` (or closest US region), with a strong database password (have him save it in his password manager)
4. Wait for the project to provision (~2 minutes)

- [ ] **Step 2: Capture Supabase credentials**

In the Supabase dashboard for the Ledgerly project, navigate to **Settings → API**. Have Ryan copy:
- **Project URL** (e.g., `https://xxxx.supabase.co`)
- **Project API keys → `anon` `public`**
- **Project API keys → `service_role` `secret`** (warn Ryan: this is sensitive — never share or commit)

- [ ] **Step 3: Sign up for Vercel**

Walk Ryan through:
1. Open https://vercel.com/signup
2. Sign up with the same email or with GitHub (recommended — easier deploys later)

- [ ] **Step 4: Create env file template**

Create `ledgerly/.env.local.example`:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Then create `ledgerly/.env.local` with Ryan's actual values pasted in.

- [ ] **Step 5: Verify .env.local is gitignored**

Run from `ledgerly/`:

```bash
cat .gitignore | grep ".env"
```

Expected: shows `.env*.local` or similar. If not, add `.env*.local` to `.gitignore`.

- [ ] **Step 6: Commit (template only)**

```bash
git add ledgerly/.env.local.example ledgerly/.gitignore
git commit -m "chore: add env template for Supabase credentials"
```

---

## Task 5: Database schema and RLS migration

**Files:**
- Create: `ledgerly/supabase/migrations/0001_init.sql`

- [ ] **Step 1: Write the migration SQL**

Create `ledgerly/supabase/migrations/0001_init.sql`:

```sql
-- Ledgerly Phase 1 schema: vendors table only.
-- Bills table is added in Phase 2.

create type space_t as enum ('office', 'home');
create type cadence_t as enum ('monthly', 'quarterly', 'semi_annual', 'annual', 'custom');
create type payment_method_t as enum ('bill_dot_com', 'mailed_check', 'credit_card', 'ach_auto_deduct');

create table vendors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  space space_t not null,
  name text not null check (length(trim(name)) > 0),
  cadence cadence_t not null default 'monthly',
  due_months int[] not null default '{1,2,3,4,5,6,7,8,9,10,11,12}',
  default_amount numeric(12,2),
  default_due_day int not null check (default_due_day between 1 and 31),
  default_payment_method payment_method_t not null,
  is_active bool not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint due_months_valid check (
    array_length(due_months, 1) between 1 and 12
    and not exists (
      select 1 from unnest(due_months) m where m < 1 or m > 12
    )
  )
);

create index vendors_user_space_active_idx on vendors (user_id, space, is_active);

-- Auto-update updated_at on row update
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger vendors_updated_at
before update on vendors
for each row execute procedure set_updated_at();

-- Row-Level Security: each user sees only their own rows.
alter table vendors enable row level security;

create policy "vendors_select_own" on vendors
  for select using (auth.uid() = user_id);

create policy "vendors_insert_own" on vendors
  for insert with check (auth.uid() = user_id);

create policy "vendors_update_own" on vendors
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "vendors_delete_own" on vendors
  for delete using (auth.uid() = user_id);
```

- [ ] **Step 2: Apply migration in Supabase dashboard**

Walk Ryan through:
1. In the Supabase dashboard for Ledgerly, open the **SQL Editor**.
2. Click "New query"
3. Paste the entire contents of `supabase/migrations/0001_init.sql`
4. Click "Run". Expect: "Success. No rows returned."

- [ ] **Step 3: Verify the table exists**

In SQL Editor, run:

```sql
select column_name, data_type from information_schema.columns where table_name = 'vendors' order by ordinal_position;
```

Expected: 12 rows showing the columns from the schema.

- [ ] **Step 4: Verify RLS is on**

```sql
select relrowsecurity from pg_class where relname = 'vendors';
```

Expected: `true`.

- [ ] **Step 5: Confirm daily backups are enabled**

Walk Ryan through:
1. Supabase dashboard → **Database → Backups**
2. Confirm: "Daily backups" is shown as enabled (it's on by default for the free tier)
3. Note the retention window (typically 7 days on the free tier)

If for any reason backups aren't enabled, enable them now. No code change needed.

- [ ] **Step 6: Commit**

```bash
git add ledgerly/supabase
git commit -m "feat: add vendors schema with RLS policies"
```

---

## Task 6: Supabase client utilities

**Files:**
- Create: `ledgerly/lib/supabase/client.ts`
- Create: `ledgerly/lib/supabase/server.ts`
- Create: `ledgerly/lib/supabase/middleware.ts`
- Create: `ledgerly/lib/types.ts`

- [ ] **Step 1: Create the shared types file**

Create `ledgerly/lib/types.ts`:

```typescript
export type Space = 'office' | 'home'

export type Cadence = 'monthly' | 'quarterly' | 'semi_annual' | 'annual' | 'custom'

export type PaymentMethod =
  | 'bill_dot_com'
  | 'mailed_check'
  | 'credit_card'
  | 'ach_auto_deduct'

export type Vendor = {
  id: string
  user_id: string
  space: Space
  name: string
  cadence: Cadence
  due_months: number[]
  default_amount: number | null
  default_due_day: number
  default_payment_method: PaymentMethod
  is_active: boolean
  created_at: string
  updated_at: string
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bill_dot_com: 'Bill.com',
  mailed_check: 'Mailed check',
  credit_card: 'Credit card',
  ach_auto_deduct: 'ACH auto-deduct',
}

export const CADENCE_LABELS: Record<Cadence, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  semi_annual: 'Semi-annual',
  annual: 'Annual',
  custom: 'Custom',
}
```

- [ ] **Step 2: Create the browser client**

Create `ledgerly/lib/supabase/client.ts`:

```typescript
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}
```

- [ ] **Step 3: Create the server (RSC) client**

Create `ledgerly/lib/supabase/server.ts`:

```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function createClient() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // Called from a Server Component — ignore (middleware refreshes the session).
          }
        },
      },
    },
  )
}
```

- [ ] **Step 4: Create the middleware client and helper**

Create `ledgerly/lib/supabase/middleware.ts`:

```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Redirect unauthenticated requests to /login (except for /login itself, /auth/*, and static assets)
  const path = request.nextUrl.pathname
  const isPublic =
    path === '/login' ||
    path.startsWith('/auth') ||
    path.startsWith('/_next') ||
    path === '/favicon.ico'

  if (!user && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
```

- [ ] **Step 5: Create the Next.js middleware entry**

Create `ledgerly/middleware.ts`:

```typescript
import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
```

- [ ] **Step 6: Commit**

```bash
git add ledgerly/lib ledgerly/middleware.ts
git commit -m "feat: add Supabase clients and auth middleware"
```

---

## Task 7: Login page and auth routes

**Files:**
- Create: `ledgerly/app/login/page.tsx`
- Create: `ledgerly/app/auth/signout/route.ts`
- Modify: `ledgerly/app/page.tsx`

- [ ] **Step 1: Replace the home page with an auth-aware redirect**

Replace `ledgerly/app/page.tsx`:

```tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function Root() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  redirect(user ? '/dashboard' : '/login')
}
```

- [ ] **Step 2: Create the login page**

Create `ledgerly/app/login/page.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) {
      setError(error.message)
      return
    }
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 border rounded-lg p-6">
        <h1 className="text-2xl font-semibold">Ledgerly</h1>
        <p className="text-sm text-muted-foreground">Sign in to track your bills.</p>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </main>
  )
}
```

- [ ] **Step 3: Create the sign-out route**

Create `ledgerly/app/auth/signout/route.ts`:

```typescript
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = createClient()
  await supabase.auth.signOut()
  const url = new URL('/login', request.url)
  return NextResponse.redirect(url, { status: 303 })
}
```

- [ ] **Step 4: Create Ryan's user account in Supabase**

Walk Ryan through:
1. Supabase dashboard → **Authentication → Users → Add user → Create new user**
2. Email: `ryan.knox13@gmail.com`
3. Password: a strong one of his choosing (saved in his password manager)
4. Toggle "Auto-confirm user" ON so he doesn't need to click an email link
5. Click **Create user**

- [ ] **Step 5: Verify login flow end-to-end**

Run from `ledgerly/`:

```bash
npm run dev
```

Open http://localhost:3000. Expected:
- Redirects to `/login`
- Submit with Ryan's credentials
- Redirects to `/dashboard` (which will 404 until next task — that's fine, the auth redirect itself is what we're verifying)
- Wrong credentials show an error message

Stop the server.

- [ ] **Step 6: Commit**

```bash
git add ledgerly
git commit -m "feat: add email/password login and signout"
```

---

## Task 8: Space cookie helpers (with tests)

**Files:**
- Create: `ledgerly/lib/space.ts`
- Create: `ledgerly/tests/space.test.ts`

- [ ] **Step 1: Write failing tests for the space helpers**

Create `ledgerly/tests/space.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { parseSpace, DEFAULT_SPACE } from '@/lib/space'

describe('parseSpace', () => {
  it('returns "office" when given "office"', () => {
    expect(parseSpace('office')).toBe('office')
  })

  it('returns "home" when given "home"', () => {
    expect(parseSpace('home')).toBe('home')
  })

  it('returns the default when given undefined', () => {
    expect(parseSpace(undefined)).toBe(DEFAULT_SPACE)
  })

  it('returns the default when given a garbage string', () => {
    expect(parseSpace('garbage')).toBe(DEFAULT_SPACE)
  })

  it('uses "office" as the default', () => {
    expect(DEFAULT_SPACE).toBe('office')
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test
```

Expected: FAIL — module `@/lib/space` not found.

- [ ] **Step 3: Implement the space helpers**

Create `ledgerly/lib/space.ts`:

```typescript
import { cookies } from 'next/headers'
import type { Space } from './types'

export const DEFAULT_SPACE: Space = 'office'
const COOKIE_NAME = 'ledgerly.space'

export function parseSpace(value: string | undefined): Space {
  if (value === 'office' || value === 'home') return value
  return DEFAULT_SPACE
}

export function getActiveSpace(): Space {
  const cookieStore = cookies()
  return parseSpace(cookieStore.get(COOKIE_NAME)?.value)
}

export function setActiveSpace(space: Space): void {
  const cookieStore = cookies()
  cookieStore.set(COOKIE_NAME, space, {
    path: '/',
    httpOnly: false,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365,
  })
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm test
```

Expected: PASS, 5 tests in `tests/space.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add ledgerly
git commit -m "feat: add space cookie helpers"
```

---

## Task 9: Cadence helpers (with tests)

**Files:**
- Create: `ledgerly/lib/cadence.ts`
- Create: `ledgerly/tests/cadence.test.ts`

- [ ] **Step 1: Write failing tests**

Create `ledgerly/tests/cadence.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { defaultDueMonthsFor, isValidDueMonths, ALL_MONTHS } from '@/lib/cadence'

describe('defaultDueMonthsFor', () => {
  it('returns all 12 months for monthly', () => {
    expect(defaultDueMonthsFor('monthly')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  it('returns 4 evenly-spaced months for quarterly', () => {
    expect(defaultDueMonthsFor('quarterly')).toEqual([3, 6, 9, 12])
  })

  it('returns 2 months 6 apart for semi_annual', () => {
    expect(defaultDueMonthsFor('semi_annual')).toEqual([6, 12])
  })

  it('returns one month for annual', () => {
    expect(defaultDueMonthsFor('annual')).toEqual([12])
  })

  it('returns an empty array for custom (user must pick)', () => {
    expect(defaultDueMonthsFor('custom')).toEqual([])
  })
})

describe('isValidDueMonths', () => {
  it('accepts a non-empty array of valid months', () => {
    expect(isValidDueMonths([1, 6, 12])).toBe(true)
  })

  it('rejects an empty array', () => {
    expect(isValidDueMonths([])).toBe(false)
  })

  it('rejects months out of range', () => {
    expect(isValidDueMonths([0, 5])).toBe(false)
    expect(isValidDueMonths([5, 13])).toBe(false)
  })

  it('rejects duplicates', () => {
    expect(isValidDueMonths([3, 3, 9])).toBe(false)
  })
})

describe('ALL_MONTHS', () => {
  it('lists all 12 months in order', () => {
    expect(ALL_MONTHS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- cadence
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement cadence helpers**

Create `ledgerly/lib/cadence.ts`:

```typescript
import type { Cadence } from './types'

export const ALL_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const

export function defaultDueMonthsFor(cadence: Cadence): number[] {
  switch (cadence) {
    case 'monthly':
      return [...ALL_MONTHS]
    case 'quarterly':
      return [3, 6, 9, 12]
    case 'semi_annual':
      return [6, 12]
    case 'annual':
      return [12]
    case 'custom':
      return []
  }
}

export function isValidDueMonths(months: number[]): boolean {
  if (months.length === 0 || months.length > 12) return false
  if (!months.every((m) => Number.isInteger(m) && m >= 1 && m <= 12)) return false
  if (new Set(months).size !== months.length) return false
  return true
}

export const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm test -- cadence
```

Expected: PASS, 11 tests.

- [ ] **Step 5: Commit**

```bash
git add ledgerly
git commit -m "feat: add cadence helpers with default due-month presets"
```

---

## Task 10: Authenticated layout with nav and Office/Home toggle

**Files:**
- Create: `ledgerly/app/(app)/layout.tsx`
- Create: `ledgerly/app/(app)/dashboard/page.tsx`
- Create: `ledgerly/components/nav-bar.tsx`
- Create: `ledgerly/components/space-toggle.tsx`
- Create: `ledgerly/app/(app)/space/route.ts` (Server Action endpoint to switch space)

- [ ] **Step 1: Create the space-switching route**

Create `ledgerly/app/(app)/space/route.ts`:

```typescript
import { NextResponse } from 'next/server'
import { setActiveSpace } from '@/lib/space'
import type { Space } from '@/lib/types'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const space = body?.space as Space | undefined
  if (space !== 'office' && space !== 'home') {
    return NextResponse.json({ error: 'invalid space' }, { status: 400 })
  }
  setActiveSpace(space)
  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 2: Create the SpaceToggle component**

Create `ledgerly/components/space-toggle.tsx`:

```tsx
'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import type { Space } from '@/lib/types'

export function SpaceToggle({ initial }: { initial: Space }) {
  const router = useRouter()
  const [space, setSpace] = useState<Space>(initial)
  const [pending, startTransition] = useTransition()

  function switchTo(next: Space) {
    if (next === space) return
    setSpace(next)
    startTransition(async () => {
      await fetch('/space', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ space: next }),
      })
      router.refresh()
    })
  }

  return (
    <div className="inline-flex rounded-md border p-1">
      <Button
        variant={space === 'office' ? 'default' : 'ghost'}
        size="sm"
        disabled={pending}
        onClick={() => switchTo('office')}
      >
        Office
      </Button>
      <Button
        variant={space === 'home' ? 'default' : 'ghost'}
        size="sm"
        disabled={pending}
        onClick={() => switchTo('home')}
      >
        Home
      </Button>
    </div>
  )
}
```

- [ ] **Step 3: Create the NavBar**

Create `ledgerly/components/nav-bar.tsx`:

```tsx
import Link from 'next/link'
import { SpaceToggle } from './space-toggle'
import { Button } from '@/components/ui/button'
import type { Space } from '@/lib/types'

export function NavBar({ space }: { space: Space }) {
  return (
    <header className="border-b">
      <nav className="flex flex-wrap items-center gap-3 px-4 py-3 max-w-5xl mx-auto">
        <Link href="/dashboard" className="font-semibold text-lg">
          Ledgerly
        </Link>
        <SpaceToggle initial={space} />
        <div className="flex-1" />
        <Link href="/dashboard" className="text-sm hover:underline">
          Dashboard
        </Link>
        <Link href="/vendors" className="text-sm hover:underline">
          Vendors
        </Link>
        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </nav>
    </header>
  )
}
```

- [ ] **Step 4: Create the authenticated layout**

Create `ledgerly/app/(app)/layout.tsx`:

```tsx
import { NavBar } from '@/components/nav-bar'
import { getActiveSpace } from '@/lib/space'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const space = getActiveSpace()
  return (
    <>
      <NavBar space={space} />
      <main className="max-w-5xl mx-auto p-4">{children}</main>
    </>
  )
}
```

- [ ] **Step 5: Create the placeholder dashboard**

Create `ledgerly/app/(app)/dashboard/page.tsx`:

```tsx
import { getActiveSpace } from '@/lib/space'

export default function DashboardPage() {
  const space = getActiveSpace()
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold capitalize">{space} Dashboard</h1>
      <p className="text-muted-foreground">
        Bill tracking lands here in Phase 2. For now, head over to{' '}
        <a href="/vendors" className="underline">
          Vendors
        </a>{' '}
        to set up the bills you pay regularly.
      </p>
    </section>
  )
}
```

- [ ] **Step 6: Manually verify the layout**

Run `npm run dev`. Log in as Ryan. Expected:
- Lands on `/dashboard`
- Shows "Office Dashboard" header
- Top nav: Ledgerly, Office | Home toggle, Dashboard / Vendors links, Sign out button
- Click "Home" — header changes to "Home Dashboard"; click "Office" — switches back
- Click Sign out — returns to `/login`

Stop the server.

- [ ] **Step 7: Commit**

```bash
git add ledgerly
git commit -m "feat: add authenticated layout with Office/Home toggle"
```

---

## Task 11: Vendor list page (read)

**Files:**
- Create: `ledgerly/app/(app)/vendors/page.tsx`

- [ ] **Step 1: Create the vendors list page**

Create `ledgerly/app/(app)/vendors/page.tsx`:

```tsx
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getActiveSpace } from '@/lib/space'
import { Button } from '@/components/ui/button'
import { CADENCE_LABELS, PAYMENT_METHOD_LABELS, type Vendor } from '@/lib/types'

export default async function VendorsPage({
  searchParams,
}: {
  searchParams: { include_inactive?: string }
}) {
  const space = getActiveSpace()
  const includeInactive = searchParams.include_inactive === '1'
  const supabase = createClient()

  const query = supabase
    .from('vendors')
    .select('*')
    .eq('space', space)
    .order('is_active', { ascending: false })
    .order('name', { ascending: true })

  if (!includeInactive) query.eq('is_active', true)

  const { data: vendors, error } = await query

  if (error) {
    return <p className="text-destructive">Couldn't load vendors: {error.message}</p>
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-semibold capitalize">{space} Vendors</h1>
        <div className="flex items-center gap-2">
          <Link
            href={includeInactive ? '/vendors' : '/vendors?include_inactive=1'}
            className="text-sm underline"
          >
            {includeInactive ? 'Hide inactive' : 'Show inactive'}
          </Link>
          <Link href="/vendors/new">
            <Button>Add vendor</Button>
          </Link>
        </div>
      </div>

      {vendors && vendors.length === 0 ? (
        <p className="text-muted-foreground">
          No vendors yet for this space. Click <strong>Add vendor</strong> to create your first.
        </p>
      ) : (
        <ul className="divide-y border rounded-md">
          {vendors?.map((v: Vendor) => (
            <li key={v.id} className="p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Link href={`/vendors/${v.id}`} className="font-medium hover:underline truncate">
                    {v.name}
                  </Link>
                  {!v.is_active && (
                    <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground">
                      Inactive
                    </span>
                  )}
                </div>
                <div className="text-sm text-muted-foreground">
                  {CADENCE_LABELS[v.cadence]} · Due day {v.default_due_day} ·{' '}
                  {PAYMENT_METHOD_LABELS[v.default_payment_method]}
                </div>
              </div>
              <Link href={`/vendors/${v.id}`} className="text-sm underline shrink-0">
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
```

- [ ] **Step 2: Manually verify the empty state**

Run `npm run dev`, log in, click Vendors. Expected: page renders with empty-state message ("No vendors yet for this space.") and an "Add vendor" button. Switch to Home space — same empty state. Stop the server.

- [ ] **Step 3: Commit**

```bash
git add ledgerly
git commit -m "feat: add vendors list page with active/inactive filter"
```

---

## Task 12: Cadence picker component

**Files:**
- Create: `ledgerly/components/cadence-picker.tsx`

- [ ] **Step 1: Create the CadencePicker component**

Create `ledgerly/components/cadence-picker.tsx`:

```tsx
'use client'

import { useEffect, useState } from 'react'
import { defaultDueMonthsFor, MONTH_LABELS } from '@/lib/cadence'
import { CADENCE_LABELS, type Cadence } from '@/lib/types'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type Props = {
  cadence: Cadence
  dueMonths: number[]
  onChange: (next: { cadence: Cadence; dueMonths: number[] }) => void
}

export function CadencePicker({ cadence, dueMonths, onChange }: Props) {
  const [internalCadence, setInternalCadence] = useState<Cadence>(cadence)
  const [internalMonths, setInternalMonths] = useState<number[]>(dueMonths)

  useEffect(() => {
    onChange({ cadence: internalCadence, dueMonths: internalMonths })
  }, [internalCadence, internalMonths, onChange])

  function handleCadenceChange(next: Cadence) {
    setInternalCadence(next)
    if (next !== 'custom') {
      setInternalMonths(defaultDueMonthsFor(next))
    }
  }

  function toggleMonth(m: number) {
    setInternalMonths((prev) => {
      const has = prev.includes(m)
      if (has) return prev.filter((x) => x !== m).sort((a, b) => a - b)
      return [...prev, m].sort((a, b) => a - b)
    })
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="cadence">Payment cadence</Label>
      <Select value={internalCadence} onValueChange={(v) => handleCadenceChange(v as Cadence)}>
        <SelectTrigger id="cadence">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(['monthly', 'quarterly', 'semi_annual', 'annual', 'custom'] as Cadence[]).map((c) => (
            <SelectItem key={c} value={c}>
              {CADENCE_LABELS[c]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="space-y-1">
        <Label>Due months</Label>
        <div className="flex flex-wrap gap-1">
          {MONTH_LABELS.map((label, idx) => {
            const m = idx + 1
            const selected = internalMonths.includes(m)
            return (
              <button
                key={m}
                type="button"
                onClick={() => toggleMonth(m)}
                aria-pressed={selected}
                className={
                  'px-2 py-1 text-xs rounded border ' +
                  (selected
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background hover:bg-muted')
                }
              >
                {label}
              </button>
            )
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          Bills are auto-generated on the 1st of each selected month.
        </p>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add ledgerly
git commit -m "feat: add cadence picker component with month chips"
```

---

## Task 13: Vendor server actions (create/update/delete/retire)

**Files:**
- Create: `ledgerly/lib/vendor-actions.ts`

- [ ] **Step 1: Create the server actions module**

Create `ledgerly/lib/vendor-actions.ts`:

```typescript
'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveSpace } from '@/lib/space'
import { isValidDueMonths } from '@/lib/cadence'
import type { PaymentMethod } from '@/lib/types'

const VendorInput = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  cadence: z.enum(['monthly', 'quarterly', 'semi_annual', 'annual', 'custom']),
  due_months: z
    .array(z.number().int().min(1).max(12))
    .refine(isValidDueMonths, 'Pick at least one valid month with no duplicates'),
  default_amount: z.number().nonnegative().nullable(),
  default_due_day: z.number().int().min(1).max(31),
  default_payment_method: z.enum([
    'bill_dot_com',
    'mailed_check',
    'credit_card',
    'ach_auto_deduct',
  ]),
  is_active: z.boolean().default(true),
})

export type VendorInputT = z.infer<typeof VendorInput>

function parseFormData(formData: FormData): VendorInputT {
  const rawAmount = formData.get('default_amount')
  return VendorInput.parse({
    name: formData.get('name'),
    cadence: formData.get('cadence'),
    due_months: JSON.parse((formData.get('due_months') as string) || '[]'),
    default_amount:
      rawAmount === null || rawAmount === '' ? null : Number(rawAmount),
    default_due_day: Number(formData.get('default_due_day')),
    default_payment_method: formData.get('default_payment_method') as PaymentMethod,
    is_active: formData.get('is_active') === 'on' || formData.get('is_active') === 'true',
  })
}

export async function createVendor(formData: FormData) {
  const input = parseFormData(formData)
  const space = getActiveSpace()
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase.from('vendors').insert({
    user_id: user.id,
    space,
    ...input,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/vendors')
  redirect('/vendors')
}

export async function updateVendor(id: string, formData: FormData) {
  const input = parseFormData(formData)
  const supabase = createClient()
  const { error } = await supabase.from('vendors').update(input).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/vendors')
  revalidatePath(`/vendors/${id}`)
  redirect('/vendors')
}

export async function deleteVendor(id: string) {
  const supabase = createClient()
  const { error } = await supabase.from('vendors').delete().eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/vendors')
  redirect('/vendors')
}

export async function setVendorActive(id: string, is_active: boolean) {
  const supabase = createClient()
  const { error } = await supabase.from('vendors').update({ is_active }).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/vendors')
  revalidatePath(`/vendors/${id}`)
}
```

- [ ] **Step 2: Commit**

```bash
git add ledgerly
git commit -m "feat: add vendor server actions (create/update/delete/retire)"
```

---

## Task 14: Vendor form component (shared by create + edit)

**Files:**
- Create: `ledgerly/components/vendor-form.tsx`

- [ ] **Step 1: Create the VendorForm**

Create `ledgerly/components/vendor-form.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { CadencePicker } from './cadence-picker'
import {
  PAYMENT_METHOD_LABELS,
  type Cadence,
  type PaymentMethod,
  type Vendor,
} from '@/lib/types'

type Props = {
  initial?: Partial<Vendor>
  action: (formData: FormData) => Promise<void>
  submitLabel: string
}

export function VendorForm({ initial, action, submitLabel }: Props) {
  const [cadence, setCadence] = useState<Cadence>(initial?.cadence ?? 'monthly')
  const [dueMonths, setDueMonths] = useState<number[]>(
    initial?.due_months ?? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  )
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(formData: FormData) {
    setError(null)
    setSubmitting(true)
    formData.set('cadence', cadence)
    formData.set('due_months', JSON.stringify(dueMonths))
    try {
      await action(formData)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setSubmitting(false)
    }
  }

  return (
    <form action={onSubmit} className="space-y-4 max-w-md">
      <div className="space-y-2">
        <Label htmlFor="name">Vendor name</Label>
        <Input
          id="name"
          name="name"
          required
          defaultValue={initial?.name ?? ''}
          maxLength={120}
        />
      </div>

      <CadencePicker
        cadence={cadence}
        dueMonths={dueMonths}
        onChange={({ cadence, dueMonths }) => {
          setCadence(cadence)
          setDueMonths(dueMonths)
        }}
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="default_due_day">Default due day</Label>
          <Input
            id="default_due_day"
            name="default_due_day"
            type="number"
            min={1}
            max={31}
            required
            defaultValue={initial?.default_due_day ?? 1}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="default_amount">Default amount (optional)</Label>
          <Input
            id="default_amount"
            name="default_amount"
            type="number"
            step="0.01"
            min={0}
            defaultValue={initial?.default_amount ?? ''}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="default_payment_method">Default payment method</Label>
        <Select
          name="default_payment_method"
          defaultValue={initial?.default_payment_method ?? 'bill_dot_com'}
        >
          <SelectTrigger id="default_payment_method">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
              <SelectItem key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="is_active"
          name="is_active"
          defaultChecked={initial?.is_active ?? true}
        />
        <Label htmlFor="is_active">Active (generates bills each due month)</Label>
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" disabled={submitting}>
        {submitting ? 'Saving…' : submitLabel}
      </Button>
    </form>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add ledgerly
git commit -m "feat: add shared vendor form component"
```

---

## Task 15: Add-vendor page

**Files:**
- Create: `ledgerly/app/(app)/vendors/new/page.tsx`

- [ ] **Step 1: Create the new-vendor page**

Create `ledgerly/app/(app)/vendors/new/page.tsx`:

```tsx
import { VendorForm } from '@/components/vendor-form'
import { createVendor } from '@/lib/vendor-actions'
import { getActiveSpace } from '@/lib/space'

export default function NewVendorPage() {
  const space = getActiveSpace()
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold capitalize">Add {space} vendor</h1>
      <VendorForm action={createVendor} submitLabel="Create vendor" />
    </section>
  )
}
```

- [ ] **Step 2: Manually verify create flow**

Run `npm run dev`, log in, navigate to Vendors → Add vendor. Expected:
- Form renders with all fields
- Default cadence "Monthly", all 12 month chips selected
- Switch to "Quarterly" → only Mar/Jun/Sep/Dec chips selected
- Switch to "Custom" → no chips selected; clicking chips toggles them
- Fill in: name "Patterson Dental", cadence Monthly, default due day 15, default amount 250, payment method Bill.com, Active checked
- Click "Create vendor"
- Redirects to `/vendors` showing "Patterson Dental" in the list

Repeat with a quarterly vendor (e.g., "Shelterpoint", quarterly with Mar/Jun/Sep/Dec, due day 1, payment method Mailed check).

Stop the server.

- [ ] **Step 3: Commit**

```bash
git add ledgerly
git commit -m "feat: add new vendor page"
```

---

## Task 16: Edit-vendor page with retire/delete

**Files:**
- Create: `ledgerly/app/(app)/vendors/[id]/page.tsx`
- Create: `ledgerly/components/confirm-button.tsx`

- [ ] **Step 1: Create the confirm-button component**

Create `ledgerly/components/confirm-button.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

type Props = {
  triggerLabel: string
  triggerVariant?: 'default' | 'destructive' | 'outline' | 'ghost'
  title: string
  description: string
  confirmLabel: string
  onConfirm: () => Promise<void>
}

export function ConfirmButton({
  triggerLabel,
  triggerVariant = 'destructive',
  title,
  description,
  confirmLabel,
  onConfirm,
}: Props) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  async function handleConfirm() {
    setPending(true)
    try {
      await onConfirm()
    } finally {
      setPending(false)
      setOpen(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={triggerVariant} size="sm">
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={pending}>
            {pending ? 'Working…' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 2: Create the edit-vendor page**

Create `ledgerly/app/(app)/vendors/[id]/page.tsx`:

```tsx
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { VendorForm } from '@/components/vendor-form'
import { ConfirmButton } from '@/components/confirm-button'
import {
  updateVendor,
  deleteVendor,
  setVendorActive,
} from '@/lib/vendor-actions'
import type { Vendor } from '@/lib/types'

export default async function EditVendorPage({ params }: { params: { id: string } }) {
  const supabase = createClient()
  const { data: vendor, error } = await supabase
    .from('vendors')
    .select('*')
    .eq('id', params.id)
    .maybeSingle()

  if (error) {
    return <p className="text-destructive">Couldn't load vendor: {error.message}</p>
  }
  if (!vendor) notFound()
  const v = vendor as Vendor

  const updateAction = async (formData: FormData) => {
    'use server'
    await updateVendor(v.id, formData)
  }

  const toggleActiveAction = async () => {
    'use server'
    await setVendorActive(v.id, !v.is_active)
  }

  const deleteAction = async () => {
    'use server'
    await deleteVendor(v.id)
  }

  return (
    <section className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-semibold">Edit vendor</h1>
        <div className="flex items-center gap-2">
          <ConfirmButton
            triggerLabel={v.is_active ? 'Retire' : 'Reactivate'}
            triggerVariant="outline"
            title={v.is_active ? 'Retire this vendor?' : 'Reactivate this vendor?'}
            description={
              v.is_active
                ? 'Retired vendors stop generating new bills but their history is preserved.'
                : 'Reactivating starts generating bills again on each due month.'
            }
            confirmLabel={v.is_active ? 'Retire' : 'Reactivate'}
            onConfirm={toggleActiveAction}
          />
          <ConfirmButton
            triggerLabel="Delete"
            title="Delete this vendor permanently?"
            description="This removes the vendor and any bills tied to it. This cannot be undone."
            confirmLabel="Delete vendor"
            onConfirm={deleteAction}
          />
        </div>
      </div>

      <VendorForm initial={v} action={updateAction} submitLabel="Save changes" />
    </section>
  )
}
```

- [ ] **Step 3: Manually verify the edit, retire, and delete flows**

Run `npm run dev`, log in, click on a vendor from the list. Expected:
- Form pre-fills with vendor's current values (cadence, due months, amount, etc.)
- Change the name, click "Save changes" → returns to list with updated name
- Click "Retire" on an active vendor → confirm dialog opens → click "Retire" → vendor shows "Inactive" badge
- Toggle "Show inactive" on the list to see it
- Click into the inactive vendor → "Reactivate" button appears in the same spot
- Click "Delete" → confirm dialog → click "Delete vendor" → vendor disappears from list

Stop the server.

- [ ] **Step 4: Commit**

```bash
git add ledgerly
git commit -m "feat: add edit-vendor page with retire/reactivate and delete"
```

---

## Task 17: Quick smoke check across spaces

**Files:**
- (None — manual verification only)

- [ ] **Step 1: Verify vendor isolation between spaces**

Run `npm run dev`, log in. Steps:
1. In Office space, create vendor "Patterson Dental".
2. In Office space, vendors list shows "Patterson Dental".
3. Toggle to Home space — vendors list is empty (no leak).
4. In Home space, create vendor "Netflix" (Monthly, due day 5, Credit card).
5. Home list shows "Netflix" only. Toggle back to Office — list shows "Patterson Dental" only.

If any of these fail, the bug is most likely in `vendor-actions.ts` (using `getActiveSpace()` on insert) or in `vendors/page.tsx` (filtering by space). Stop the server when done.

- [ ] **Step 2: Run all tests one more time**

```bash
npm test
```

Expected: PASS, all tests green.

- [ ] **Step 3: Type-check the project**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit (if any fixes were needed)**

If smoke testing or type-check surfaced fixes, commit them now:

```bash
git add ledgerly
git commit -m "fix: address smoke-test and type-check findings"
```

If everything was already clean, skip the commit.

---

## Task 18: Deploy to Vercel

**Files:**
- (None — Vercel deployment via dashboard)

- [ ] **Step 1: Push the project to GitHub**

Walk Ryan through:
1. Create a new private GitHub repo named `ledgerly` at https://github.com/new
2. From the project root, run:

```bash
git remote add origin https://github.com/<ryan-github-username>/ledgerly.git
git branch -M main
git push -u origin main
```

If Ryan doesn't have a GitHub account, walk him through creating one at https://github.com/signup first.

- [ ] **Step 2: Import the project into Vercel**

Walk Ryan through:
1. Open https://vercel.com/new
2. Click "Import" next to the `ledgerly` GitHub repo
3. Vercel auto-detects Next.js. Set **Root Directory** to `ledgerly` (since the repo root contains both `ledgerly/` and `docs/`)
4. Expand "Environment Variables" and add the same three keys from `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
5. Click **Deploy**. Wait for build to finish (~2 min).

- [ ] **Step 3: Add the deployed URL to Supabase auth**

Walk Ryan through:
1. Note the URL Vercel assigned (e.g., `https://ledgerly-xxx.vercel.app`)
2. In the Supabase dashboard for Ledgerly, go to **Authentication → URL Configuration**
3. Set **Site URL** to the Vercel URL
4. Add the Vercel URL to **Redirect URLs** (also keep `http://localhost:3000` for local dev)
5. Save

- [ ] **Step 4: Verify the deployed app works**

1. Open the Vercel URL on a desktop browser. Confirm: redirects to `/login`.
2. Log in with Ryan's credentials. Confirm: lands on `/dashboard`.
3. Toggle to Home and back to Office. Confirm: works.
4. Open the Vercel URL on Ryan's phone. Confirm: layout is readable, all controls usable.
5. Sign out. Confirm: returns to `/login`.

- [ ] **Step 5: Final commit and push**

```bash
git add .
git commit -m "chore: complete Phase 1 foundation" --allow-empty
git push
```

---

## Phase 1 Complete

When this plan is finished:

- ✅ Ledgerly is live at a Vercel URL
- ✅ Ryan can log in with email + password
- ✅ Office and Home are separate spaces, switchable via toggle
- ✅ Ryan can add, edit, retire, and delete vendors with full cadence support
- ✅ Daily Supabase backups are running on the free tier
- ✅ All written logic has unit tests; the project type-checks clean

**Next plan:** `2026-XX-XX-ledgerly-phase-2-bills.md` — bill auto-generation, dashboard with current-month view, mark-submitted/verified actions.
