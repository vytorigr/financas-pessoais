import { createClient } from '@/lib/supabase/server'
import FaturasClient from '@/components/faturas/FaturasClient'

export default async function FaturasPage() {
  const supabase = createClient()
  const { data: cards } = await supabase
    .from('credit_cards')
    .select('*')
    .order('created_at', { ascending: false })

  return <FaturasClient initialCards={cards ?? []} />
}
