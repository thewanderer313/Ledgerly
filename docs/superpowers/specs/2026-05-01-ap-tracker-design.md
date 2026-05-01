# Ledgerly — Design Spec

**Project name:** Ledgerly (Accounts Payable Tracker)
**Date:** 2026-05-01
**Owner:** Ryan
**Status:** Draft, pending user review

---

## 1. Purpose

Build a single-user web app, **Ledgerly**, that lets Ryan track which bills he has paid (or verified as auto-paid) for the current period, across both his office and his home. The app is a *status memory layer* on top of existing payment systems (Bill.com, mailed checks, credit-card vendor portals, ACH auto-deduct). It does not process payments. The core success criterion is: at any moment, Ryan can open the app on his phone or computer and immediately see what is still outstanding for the current month — including any quarterly or annual bills that fall due that month.

## 2. Non-goals

- Not a payment processor; will not integrate with Bill.com or any other payment system.
- Not multi-user; will not support shared accounts, roles, or permissions.
- Not a notification service for v1 (no email, SMS, or push reminders).
- Not an accounting/bookkeeping tool; will not produce P&L, ledger entries, or tax exports.
- Not an attachment/document store (no PDF or photo uploads in v1).

## 3. Users

Single user (Ryan) with one login. No support for guests, sharing, or read-only viewers.

## 4. Platform & access

- Web app, accessible from any modern browser on desktop, laptop, or phone.
- Responsive layout: works equally on a 13" laptop, a 24" office monitor, and an iPhone.
- Authenticated by email + password (no magic links — Ryan wants quick check-ins without bouncing through email).

## 5. Top-level UX model

The app has **two completely separate spaces**: **Office** and **Home**. A persistent toggle in the navigation switches between them. Each space has its own vendor list, its own bills, its own history. Users never see Office and Home content mixed.

## 6. Screens

1. **Login** — email + password.
2. **Dashboard** (default after login) — shows the active space, the selected month, two stacked sections:
   - **Needs action** — bills that are still Outstanding or Pending. Sorted by due date ascending. Bills past their due date are visibly flagged (red).
   - **Done** — bills that are Submitted or Verified. Sorted by date submitted/verified, most recent first.
   - Counts visible at the top of each section (e.g., "5 outstanding, 3 done").
   - Month picker at the top (defaults to current month; user can browse history).
   - Office/Home toggle.
   - "Add one-off bill" button.
3. **Bill detail / edit** — opened by tapping any bill. Editable fields: amount, due date, payment method, status, date submitted, notes. Includes a delete action with confirmation.
4. **Add one-off bill** — form with: name, amount, due date, payment method, notes. Saves to the current month of the active space.
5. **Vendors list** — paginated list of vendors for the active space, with active/inactive filter. Add vendor button. Tapping a vendor opens its detail page.
6. **Vendor detail / edit** — name, payment cadence (Monthly / Quarterly / Semi-annual / Annual / Custom), due months (auto-filled from cadence preset, manually editable), default amount, default due day of month (1–31), default payment method, active/inactive. Includes a delete action with confirmation. Deleting a vendor does *not* delete its historical bills.

## 7. Data model

### 7.1 `users`
Managed by Supabase Auth. One row (Ryan).

### 7.2 `vendors`
| Field | Type | Notes |
|---|---|---|
| id | uuid | primary key |
| user_id | uuid | foreign key to auth.users; always Ryan |
| space | enum | `office` \| `home` |
| name | text | display name |
| cadence | enum | `monthly` \| `quarterly` \| `semi_annual` \| `annual` \| `custom` (UI affordance; the source of truth for generation is `due_months`) |
| due_months | int[] | array of month numbers 1–12 indicating which months this vendor generates a bill in. Monthly = `{1,2,3,4,5,6,7,8,9,10,11,12}`. Quarterly example = `{3,6,9,12}`. Annual example = `{4}`. Length must be ≥ 1. |
| default_amount | numeric, nullable | rough estimate per bill, optional |
| default_due_day | int, 1–31 | day of month bill is typically due |
| default_payment_method | enum | see §7.4 |
| is_active | bool | retired vendors keep history but stop generating new bills |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### 7.3 `bills`
One row per (vendor or one-off) per billing period. Auto-generated on the 1st of each month for any active vendor whose `due_months` includes that month. Created on demand for one-offs.

| Field | Type | Notes |
|---|---|---|
| id | uuid | primary key |
| user_id | uuid | foreign key to auth.users |
| vendor_id | uuid, nullable | null for one-off bills |
| space | enum | `office` \| `home` (denormalized for fast filtering) |
| name | text | denormalized vendor name at time of generation, OR one-off label |
| month | date | the 1st of the month this bill belongs to (e.g., 2026-05-01) |
| amount | numeric, nullable | actual amount; null until user fills it in |
| due_date | date | full date including year, defaults from vendor's default_due_day |
| payment_method | enum | see §7.4; defaults from vendor |
| status | enum | see §7.5 |
| submitted_at | timestamptz, nullable | set when status moves to Submitted/Verified |
| notes | text, nullable | free-text |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### 7.4 `payment_method` enum

`bill_dot_com` | `mailed_check` | `credit_card` | `ach_auto_deduct`

(Note: "credit card" is a single bucket; the specific card can be noted in the bill's `notes` field. We can promote this to a structured field later if Ryan finds himself wanting it.)

### 7.5 `status` enum and semantics

Two flavors of status flow, determined by `payment_method`:

- **Active-submission flow** (`bill_dot_com`, `mailed_check`, `credit_card`):
  - `outstanding` → `submitted`
  - "Needs action" until `submitted`. "Done" once submitted.
- **Auto-deduct flow** (`ach_auto_deduct`):
  - `pending` → `verified`
  - "Needs action" until `verified`. "Done" once verified.

The two flows share a column but use different status values to keep the user-facing language honest. The dashboard groups bills by `Needs action` (status in {outstanding, pending}) vs `Done` (status in {submitted, verified}).

### 7.6 Authorization

Every table uses Supabase Row-Level Security (RLS) policies that constrain rows to `user_id = auth.uid()`. Even though there's only one user, RLS protects the data if credentials are ever compromised in a way that bypasses application logic.

## 8. Bill generation

A scheduled job runs shortly after midnight UTC on the 1st of each month and inserts one `bills` row for each active vendor whose `due_months` includes the new month, if one does not already exist for that `(vendor_id, month)`. Implementation: `pg_cron` on Supabase (or a Supabase Edge Function on a schedule) calling an idempotent SQL upsert. UTC is used for the scheduler since Ryan's timezone is unambiguous and the lazy fallback (below) covers any edge cases.

**Examples:**
- A monthly vendor (`due_months = {1..12}`) gets a bill in every month.
- Shelterpoint, paid quarterly with `due_months = {3,6,9,12}`, gets a bill only in March, June, September, and December — no row is generated in the off months.
- An annual professional license with `due_months = {7}` gets exactly one bill per year, in July.

If the scheduled job is missed (e.g., service downtime), the dashboard will detect the gap on first load of a new month and lazily generate any missing bills for active vendors whose `due_months` include the current month. This makes the system self-healing and safe to deploy without obsessing over scheduler reliability.

## 9. History

The dashboard's month picker can navigate to any past month or to next month. Past months are read-only by default (a small "Edit" toggle unlocks them for corrections). Next month is viewable so Ryan can see what will be auto-generated, but bills there cannot be marked submitted/verified until they reach their actual month. Months further ahead than next month are not selectable in v1.

## 10. Reliability & data safety

- **Backups:** Supabase performs daily automated backups on the free tier; we verify this is enabled and document the restore procedure.
- **Confirmation prompts:** Deleting a vendor or a bill requires a confirm dialog.
- **Optimistic UI with reconciliation:** Status-change actions update the UI instantly and roll back with a toast if the server rejects the change.
- **No silent data loss:** All edits write through to Supabase; the app does not buffer or queue writes locally beyond the current request.

## 11. Tech stack

- **Framework:** Next.js (App Router) with TypeScript.
- **Styling:** Tailwind CSS.
- **UI primitives:** shadcn/ui (lightweight, copy-in components — no heavy runtime dependency).
- **Backend:** Supabase (Postgres database, Auth, Row-Level Security, scheduled functions).
- **Hosting:** Vercel (free tier).
- **Tests:** Vitest for unit tests on core logic (status transitions, monthly generation idempotency). No end-to-end browser tests in v1.

## 12. Build phases

The app is built in four phases. Each phase ends with something Ryan can actually use.

- **Phase 1 — Foundation.** Project scaffold, deploy to Vercel, Supabase project + RLS policies, login screen, Office/Home toggle, vendors list with add/edit/retire including cadence and `due_months`. *Outcome:* Ryan can log in and populate his real vendor list with the correct billing cadence for each.
- **Phase 2 — Core tracker.** Cadence-aware bill auto-generation (scheduled + lazy), dashboard with current-month view, "Needs action" / "Done" sections, mark-submitted and mark-verified actions, bill edit screen. *Outcome:* Ryan starts using the app for live bill tracking.
- **Phase 3 — Coverage.** One-off bills, history view (read-only past months with edit unlock), notes, overdue flagging. *Outcome:* App handles the full set of bill types Ryan deals with.
- **Phase 4 — Polish.** Mobile responsive refinements, counts and quick filters, vendor sort/search, empty-state messaging, accessibility passes (keyboard nav, contrast). *Outcome:* App feels finished.

## 13. Open questions for Ryan to confirm during build

- Preferred URL slug for deployment (e.g., `ledgerly.vercel.app` if available, otherwise `ledgerly-ryan.vercel.app` or similar).
- Initial vendor list — Ryan can populate during Phase 1; no need to decide up front.

**Already decided (recorded here for clarity):**

- Project name: **Ledgerly**.
- Authentication: email + password (not magic links).
- Vendors support multiple billing cadences via `due_months` (monthly, quarterly, semi-annual, annual, custom).

## 14. Out of scope for v1, candidates for v2

- Email reminders for upcoming/overdue bills.
- PDF/photo attachments per bill.
- Spend reports, monthly totals, year-over-year comparisons.
- CSV/spreadsheet export.
- A second user (e.g., bookkeeper read-only access).
