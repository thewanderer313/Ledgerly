import { NavBar } from '@/components/nav-bar'
import { getActiveSpace } from '@/lib/space'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const space = await getActiveSpace()
  return (
    <>
      <NavBar space={space} />
      <main className="max-w-5xl mx-auto p-4">{children}</main>
    </>
  )
}
