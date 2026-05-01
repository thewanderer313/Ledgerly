'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import type { Space } from '@/lib/types'

export function SpaceToggle({ initial }: { initial: Space }) {
  const router = useRouter()
  const [space, setSpace] = useState<Space>(initial)
  const [pending, startTransition] = useTransition()

  function switchTo(next: Space) {
    if (next === space) return
    setSpace(next)
    startTransition(async () => {
      await fetch('/space', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ space: next }),
      })
      router.refresh()
    })
  }

  return (
    <div className="inline-flex rounded-md border p-1">
      <Button
        variant={space === 'office' ? 'default' : 'ghost'}
        size="sm"
        disabled={pending}
        onClick={() => switchTo('office')}
      >
        Office
      </Button>
      <Button
        variant={space === 'home' ? 'default' : 'ghost'}
        size="sm"
        disabled={pending}
        onClick={() => switchTo('home')}
      >
        Home
      </Button>
    </div>
  )
}
