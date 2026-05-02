'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

function assertMonthString(month: string) {
  if (!/^\d{4}-\d{2}-01$/.test(month)) {
    throw new Error(`Invalid month string: ${month} (expected YYYY-MM-01)`)
  }
}

export async function markVendorPaid(vendorId: string, month: string) {
  assertMonthString(month)
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('vendor_payments')
    .upsert(
      { user_id: user.id, vendor_id: vendorId, month },
      { onConflict: 'vendor_id,month' },
    )
  if (error) throw new Error(error.message)
  revalidatePath('/dashboard')
}

export async function unmarkVendorPaid(vendorId: string, month: string) {
  assertMonthString(month)
  const supabase = await createClient()
  const { error } = await supabase
    .from('vendor_payments')
    .delete()
    .eq('vendor_id', vendorId)
    .eq('month', month)
  if (error) throw new Error(error.message)
  revalidatePath('/dashboard')
}
