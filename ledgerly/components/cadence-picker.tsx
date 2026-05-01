'use client'

import { useEffect, useState } from 'react'
import { defaultDueMonthsFor, MONTH_LABELS } from '@/lib/cadence'
import { CADENCE_LABELS, type Cadence } from '@/lib/types'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type Props = {
  cadence: Cadence
  dueMonths: number[]
  onChange: (next: { cadence: Cadence; dueMonths: number[] }) => void
}

export function CadencePicker({ cadence, dueMonths, onChange }: Props) {
  const [internalCadence, setInternalCadence] = useState<Cadence>(cadence)
  const [internalMonths, setInternalMonths] = useState<number[]>(dueMonths)

  useEffect(() => {
    onChange({ cadence: internalCadence, dueMonths: internalMonths })
  }, [internalCadence, internalMonths, onChange])

  function handleCadenceChange(next: Cadence) {
    setInternalCadence(next)
    if (next !== 'custom') {
      setInternalMonths(defaultDueMonthsFor(next))
    }
  }

  function toggleMonth(m: number) {
    setInternalMonths((prev) => {
      const has = prev.includes(m)
      if (has) return prev.filter((x) => x !== m).sort((a, b) => a - b)
      return [...prev, m].sort((a, b) => a - b)
    })
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="cadence">Payment cadence</Label>
      <Select value={internalCadence} onValueChange={(v) => handleCadenceChange(v as Cadence)}>
        <SelectTrigger id="cadence">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(['monthly', 'quarterly', 'semi_annual', 'annual', 'custom'] as Cadence[]).map((c) => (
            <SelectItem key={c} value={c}>
              {CADENCE_LABELS[c]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="space-y-1">
        <Label>Due months</Label>
        <div className="flex flex-wrap gap-1">
          {MONTH_LABELS.map((label, idx) => {
            const m = idx + 1
            const selected = internalMonths.includes(m)
            return (
              <button
                key={m}
                type="button"
                onClick={() => toggleMonth(m)}
                aria-pressed={selected}
                className={
                  'px-2 py-1 text-xs rounded border ' +
                  (selected
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background hover:bg-muted')
                }
              >
                {label}
              </button>
            )
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          Bills are auto-generated on the 1st of each selected month.
        </p>
      </div>
    </div>
  )
}
