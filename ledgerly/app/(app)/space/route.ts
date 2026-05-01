import { NextResponse } from 'next/server'
import { setActiveSpace } from '@/lib/space'
import type { Space } from '@/lib/types'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const space = body?.space as Space | undefined
  if (space !== 'office' && space !== 'home') {
    return NextResponse.json({ error: 'invalid space' }, { status: 400 })
  }
  await setActiveSpace(space)
  return NextResponse.json({ ok: true })
}
