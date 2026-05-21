import { createClient } from '@/lib/supabase/server'
import ReportsClient from '@/components/reports/ReportsClient'

export default async function ReportsPage() {
  const supabase = createClient()

  const sixMonthsAgo = new Date()
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5)
  const startDate = new Date(sixMonthsAgo.getFullYear(), sixMonthsAgo.getMonth(), 1)
    .toISOString()
    .split('T')[0]

  const { data: transactions } = await supabase
    .from('transactions')
    .select('*, categories(name, color)')
    .gte('date', startDate)
    .order('date', { ascending: true })

  return <ReportsClient transactions={transactions ?? []} />
}
