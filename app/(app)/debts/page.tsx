import { createClient } from '@/lib/supabase/server'
import DebtsClient from '@/components/debts/DebtsClient'

export default async function DebtsPage() {
  const supabase = createClient()
  const { data: debts } = await supabase.from('debts').select('*').order('created_at', { ascending: false })

  return <DebtsClient initialDebts={debts ?? []} />
}
