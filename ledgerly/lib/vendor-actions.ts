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
  const space = await getActiveSpace()
  const supabase = await createClient()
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
  const supabase = await createClient()
  const { error } = await supabase.from('vendors').update(input).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/vendors')
  revalidatePath(`/vendors/${id}`)
  redirect('/vendors')
}

export async function deleteVendor(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('vendors').delete().eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/vendors')
  redirect('/vendors')
}

export async function setVendorActive(id: string, is_active: boolean) {
  const supabase = await createClient()
  const { error } = await supabase.from('vendors').update({ is_active }).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/vendors')
  revalidatePath(`/vendors/${id}`)
}
