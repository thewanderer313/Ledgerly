export type Space = 'office' | 'home'

export type Cadence = 'monthly' | 'quarterly' | 'semi_annual' | 'annual' | 'custom'

export type PaymentMethod =
  | 'bill_dot_com'
  | 'mailed_check'
  | 'credit_card'
  | 'ach_auto_deduct'

export type Vendor = {
  id: string
  user_id: string
  space: Space
  name: string
  cadence: Cadence
  due_months: number[]
  default_amount: number | null
  default_due_day: number
  default_payment_method: PaymentMethod
  is_active: boolean
  created_at: string
  updated_at: string
}

export type VendorPayment = {
  id: string
  user_id: string
  vendor_id: string
  month: string // 'YYYY-MM-DD' (first of month)
  paid_at: string
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bill_dot_com: 'Bill.com',
  mailed_check: 'Mailed check',
  credit_card: 'Credit card',
  ach_auto_deduct: 'ACH auto-deduct',
}

export const CADENCE_LABELS: Record<Cadence, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  semi_annual: 'Semi-annual',
  annual: 'Annual',
  custom: 'Custom',
}
