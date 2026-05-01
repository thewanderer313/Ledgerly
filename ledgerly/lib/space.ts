import { cookies } from 'next/headers'
import type { Space } from './types'

export const DEFAULT_SPACE: Space = 'office'
const COOKIE_NAME = 'ledgerly.space'

export function parseSpace(value: string | undefined): Space {
  if (value === 'office' || value === 'home') return value
  return DEFAULT_SPACE
}

export async function getActiveSpace(): Promise<Space> {
  const cookieStore = await cookies()
  return parseSpace(cookieStore.get(COOKIE_NAME)?.value)
}

export async function setActiveSpace(space: Space): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, space, {
    path: '/',
    httpOnly: false,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365,
  })
}
