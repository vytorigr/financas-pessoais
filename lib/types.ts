export type TransactionType = 'income' | 'expense'
export type InvestmentType = 'renda_fixa' | 'renda_variavel' | 'cripto' | 'fundo' | 'outros'

export interface Category {
  id: string
  user_id: string
  name: string
  type: TransactionType
  color: string
  icon: string
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  category_id: string | null
  type: TransactionType
  amount: number
  description: string
  date: string
  notes: string | null
  created_at: string
  categories?: Category
}

export interface Goal {
  id: string
  user_id: string
  name: string
  target_amount: number
  current_amount: number
  deadline: string | null
  color: string
  created_at: string
}

export interface Debt {
  id: string
  user_id: string
  name: string
  total_amount: number
  remaining_amount: number
  installments_total: number | null
  installments_paid: number
  monthly_payment: number | null
  due_day: number | null
  interest_rate: number
  is_paid: boolean
  created_at: string
}

export interface Investment {
  id: string
  user_id: string
  name: string
  type: InvestmentType
  invested_amount: number
  current_value: number
  monthly_contribution: number
  institution: string | null
  notes: string | null
  created_at: string
}

export interface CreditCard {
  id: string
  user_id: string
  name: string
  invoice_amount: number
  created_at: string
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('pt-BR').format(new Date(date + 'T00:00:00'))
}

export const INVESTMENT_TYPE_LABELS: Record<InvestmentType, string> = {
  renda_fixa: 'Renda Fixa',
  renda_variavel: 'Renda Variável',
  cripto: 'Criptomoedas',
  fundo: 'Fundos',
  outros: 'Outros',
}
