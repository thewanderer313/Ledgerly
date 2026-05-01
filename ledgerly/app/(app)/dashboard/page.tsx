import { getActiveSpace } from '@/lib/space'

export default async function DashboardPage() {
  const space = await getActiveSpace()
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
