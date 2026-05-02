// Month-string helpers. Uses America/New_York so the "current month"
// rolls over at midnight Eastern, not midnight UTC.

const TIMEZONE = 'America/New_York'

const yearMonthFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
})

const longFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', // input is already 'YYYY-MM-01' UTC-noon below
  year: 'numeric',
  month: 'long',
})

export function currentMonthFirstDay(now: Date = new Date()): string {
  return `${yearMonthFmt.format(now)}-01`
}

export function formatMonthLong(monthFirstDay: string): string {
  // monthFirstDay is 'YYYY-MM-01'; render as e.g. "May 2026"
  // Use UTC noon to avoid TZ shenanigans when formatting.
  const d = new Date(`${monthFirstDay}T12:00:00Z`)
  return longFmt.format(d)
}
