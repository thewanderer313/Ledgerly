import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getActiveSpace } from '@/lib/space'
import { Button } from '@/components/ui/button'
import { CADENCE_LABELS, PAYMENT_METHOD_LABELS, type Vendor } from '@/lib/types'

export default async function VendorsPage({
  searchParams,
}: {
  searchParams: Promise<{ include_inactive?: string }>
}) {
  const space = await getActiveSpace()
  const params = await searchParams
  const includeInactive = params.include_inactive === '1'
  const supabase = await createClient()

  const query = supabase
    .from('vendors')
    .select('*')
    .eq('space', space)
    .order('is_active', { ascending: false })
    .order('name', { ascending: true })

  if (!includeInactive) query.eq('is_active', true)

  const { data: vendors, error } = await query

  if (error) {
    return <p className="text-red-600">Couldn&apos;t load vendors: {error.message}</p>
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
