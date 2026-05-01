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
