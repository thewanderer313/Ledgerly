import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getActiveSpace } from '@/lib/space'
import { currentMonthFirstDay, formatMonthLong } from '@/lib/month'
import { PaidCheckbox } from '@/components/paid-checkbox'
import {
  CADENCE_LABELS,
  PAYMENT_METHOD_LABELS,
  type Vendor,
  type VendorPayment,
} from '@/lib/types'

export default async function DashboardPage() {
  const space = await getActiveSpace()
  const month = currentMonthFirstDay()
  const supabase = await createClient()

  const { data: vendors, error: vendorsError } = await supabase
    .from('vendors')
    .select('*')
    .eq('space', space)
    .eq('is_active', true)
    .order('name', { ascending: true })

  if (vendorsError) {
    return <p className="text-red-600">Couldn&apos;t load vendors: {vendorsError.message}</p>
  }

  const vendorIds = (vendors ?? []).map((v: Vendor) => v.id)

  const { data: payments, error: paymentsError } = vendorIds.length
    ? await supabase
        .from('vendor_payments')
        .select('*')
        .in('vendor_id', vendorIds)
    : { data: [] as VendorPayment[], error: null }

  if (paymentsError) {
    return <p className="text-red-600">Couldn&apos;t load payments: {paymentsError.message}</p>
  }

  // Group payments by vendor; track current-month paid + most recent paid month.
  const paidThisMonth = new Set<string>()
  const lastPaidByVendor = new Map<string, string>()

  for (const p of payments ?? []) {
    if (p.month === month) paidThisMonth.add(p.vendor_id)
    const prev = lastPaidByVendor.get(p.vendor_id)
    if (!prev || p.month > prev) lastPaidByVendor.set(p.vendor_id, p.month)
  }

  const paidCount = paidThisMonth.size
  const totalCount = vendors?.length ?? 0
  const remaining = totalCount - paidCount

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold capitalize">{space} Dashboard</h1>
        <p className="text-muted-foreground">
          {formatMonthLong(month)} — {paidCount} of {totalCount} paid
          {remaining > 0 ? ` (${remaining} remaining)` : ''}
        </p>
      </header>

      {totalCount === 0 ? (
        <p className="text-muted-foreground">
          No active vendors for this space.{' '}
          <Link href="/vendors/new" className="underline">
            Add one
          </Link>{' '}
          to start tracking.
        </p>
      ) : (
        <ul className="divide-y border rounded-md">
          {vendors!.map((v: Vendor) => {
            const isPaid = paidThisMonth.has(v.id)
            const lastPaid = lastPaidByVendor.get(v.id)
            return (
              <li key={v.id} className="p-3 flex items-center gap-3">
                <PaidCheckbox vendorId={v.id} month={month} initialPaid={isPaid} />
                <div className="min-w-0 flex-1">
                  <Link href={`/vendors/${v.id}`} className="font-medium hover:underline truncate">
                    {v.name}
                  </Link>
                  <div className="text-sm text-muted-foreground">
                    {CADENCE_LABELS[v.cadence]} · Due day {v.default_due_day} ·{' '}
                    {PAYMENT_METHOD_LABELS[v.default_payment_method]}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground shrink-0">
                  {lastPaid ? `Last paid: ${formatMonthLong(lastPaid)}` : 'Never paid'}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
