import { createClient } from '@/lib/supabase/server'
import TransactionsClient from '@/components/transactions/TransactionsClient'

export default async function TransactionsPage() {
  const supabase = createClient()

  const [{ data: transactions }, { data: categories }] = await Promise.all([
    supabase
      .from('transactions')
      .select('*, categories(name, color)')
      .order('date', { ascending: false })
      .limit(100),
    supabase.from('categories').select('*').order('name'),
  ])

  return (
    <TransactionsClient
      initialTransactions={transactions ?? []}
      categories={categories ?? []}
    />
  )
}
