import { createClient } from '@/lib/supabase/server'
import InvestmentsClient from '@/components/investments/InvestmentsClient'

export default async function InvestmentsPage() {
  const supabase = createClient()
  const { data: investments } = await supabase
    .from('investments')
    .select('*')
    .order('created_at', { ascending: false })

  return <InvestmentsClient initialInvestments={investments ?? []} />
}
