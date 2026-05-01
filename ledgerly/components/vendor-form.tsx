'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { CadencePicker } from './cadence-picker'
import {
  PAYMENT_METHOD_LABELS,
  type Cadence,
  type PaymentMethod,
  type Vendor,
} from '@/lib/types'

type Props = {
  initial?: Partial<Vendor>
  action: (formData: FormData) => Promise<void>
  submitLabel: string
}

export function VendorForm({ initial, action, submitLabel }: Props) {
  const [cadence, setCadence] = useState<Cadence>(initial?.cadence ?? 'monthly')
  const [dueMonths, setDueMonths] = useState<number[]>(
    initial?.due_months ?? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  )
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(formData: FormData) {
    setError(null)
    setSubmitting(true)
    formData.set('cadence', cadence)
    formData.set('due_months', JSON.stringify(dueMonths))
    try {
      await action(formData)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setSubmitting(false)
    }
  }

  return (
    <form action={onSubmit} className="space-y-4 max-w-md">
      <div className="space-y-2">
        <Label htmlFor="name">Vendor name</Label>
        <Input
          id="name"
          name="name"
          required
          defaultValue={initial?.name ?? ''}
          maxLength={120}
        />
      </div>

      <CadencePicker
        cadence={cadence}
        dueMonths={dueMonths}
        onChange={({ cadence, dueMonths }) => {
          setCadence(cadence)
          setDueMonths(dueMonths)
        }}
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="default_due_day">Default due day</Label>
          <Input
            id="default_due_day"
            name="default_due_day"
            type="number"
            min={1}
            max={31}
            required
            defaultValue={initial?.default_due_day ?? 1}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="default_amount">Default amount (optional)</Label>
          <Input
            id="default_amount"
            name="default_amount"
            type="number"
            step="0.01"
            min={0}
            defaultValue={initial?.default_amount ?? ''}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="default_payment_method">Default payment method</Label>
        <Select
          name="default_payment_method"
          defaultValue={initial?.default_payment_method ?? 'bill_dot_com'}
        >
          <SelectTrigger id="default_payment_method">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
              <SelectItem key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="is_active"
          name="is_active"
          defaultChecked={initial?.is_active ?? true}
        />
        <Label htmlFor="is_active">Active (generates bills each due month)</Label>
      </div>

      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" disabled={submitting}>
        {submitting ? 'Saving…' : submitLabel}
      </Button>
    </form>
  )
}
