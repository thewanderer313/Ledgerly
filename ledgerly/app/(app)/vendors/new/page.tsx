import { VendorForm } from '@/components/vendor-form'
import { createVendor } from '@/lib/vendor-actions'
import { getActiveSpace } from '@/lib/space'

export default async function NewVendorPage() {
  const space = await getActiveSpace()
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold capitalize">Add {space} vendor</h1>
      <VendorForm action={createVendor} submitLabel="Create vendor" />
    </section>
  )
}
