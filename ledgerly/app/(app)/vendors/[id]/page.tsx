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

export default async function EditVendorPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: vendor, error } = await supabase
    .from('vendors')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) {
    return <p className="text-red-600">Couldn&apos;t load vendor: {error.message}</p>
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
