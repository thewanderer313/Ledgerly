'use client'

import { useState, useTransition } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { markVendorPaid, unmarkVendorPaid } from '@/lib/payment-actions'

type Props = {
  vendorId: string
  month: string // 'YYYY-MM-01'
  initialPaid: boolean
}

export function PaidCheckbox({ vendorId, month, initialPaid }: Props) {
  const [paid, setPaid] = useState(initialPaid)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function toggle() {
    const next = !paid
    setPaid(next) // optimistic
    setError(null)
    startTransition(async () => {
      try {
        if (next) {
          await markVendorPaid(vendorId, month)
        } else {
          await unmarkVendorPaid(vendorId, month)
        }
      } catch (e) {
        setPaid(!next) // rollback
        setError(e instanceof Error ? e.message : 'Failed to save')
      }
    })
  }

  return (
    <div className="flex items-center">
      <Checkbox
        checked={paid}
        onCheckedChange={toggle}
        disabled={pending}
        aria-label={paid ? 'Mark as unpaid' : 'Mark as paid'}
      />
      {error && (
        <span className="text-xs text-red-600 ml-2" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
