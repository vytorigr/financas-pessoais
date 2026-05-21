import { createClient } from '@/lib/supabase/server'
import { formatCurrency } from '@/lib/types'
import DashboardCharts from '@/components/dashboard/DashboardCharts'

export default async function DashboardPage() {
  const supabase = createClient()

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]

  const [{ data: transactions }, { data: goals }, { data: debts }, { data: investments }] =
    await Promise.all([
      supabase
        .from('transactions')
        .select('*, categories(name, color)')
        .gte('date', startOfMonth)
        .lte('date', endOfMonth)
        .order('date', { ascending: false }),
      supabase.from('goals').select('*'),
      supabase.from('debts').select('*').eq('is_paid', false),
      supabase.from('investments').select('*'),
    ])

  const income = (transactions ?? [])
    .filter(t => t.type === 'income')
    .reduce((s, t) => s + Number(t.amount), 0)

  const expenses = (transactions ?? [])
    .filter(t => t.type === 'expense')
    .reduce((s, t) => s + Number(t.amount), 0)

  const balance = income - expenses

  const totalInvested = (investments ?? []).reduce((s, i) => s + Number(i.current_value), 0)
  const totalDebt = (debts ?? []).reduce((s, d) => s + Number(d.remaining_amount), 0)

  const expenseByCategory: Record<string, { name: string; color: string; total: number }> = {}
  for (const t of transactions ?? []) {
    if (t.type === 'expense' && t.categories) {
      const key = t.category_id ?? 'outros'
      if (!expenseByCategory[key]) {
        expenseByCategory[key] = { name: t.categories.name, color: t.categories.color, total: 0 }
      }
      expenseByCategory[key].total += Number(t.amount)
    }
  }

  const monthName = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm capitalize">{monthName}</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Saldo do mês</p>
          <p className={`text-2xl font-bold mt-1 ${balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {formatCurrency(balance)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Receitas</p>
          <p className="text-2xl font-bold mt-1 text-green-600">{formatCurrency(income)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Despesas</p>
          <p className="text-2xl font-bold mt-1 text-red-600">{formatCurrency(expenses)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Investido</p>
          <p className="text-2xl font-bold mt-1 text-blue-600">{formatCurrency(totalInvested)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Charts */}
        <DashboardCharts
          expenseByCategory={Object.values(expenseByCategory)}
          income={income}
          expenses={expenses}
        />

        {/* Recent transactions */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Últimos lançamentos</h2>
          {(transactions ?? []).length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">Nenhum lançamento este mês</p>
          ) : (
            <div className="space-y-2">
              {(transactions ?? []).slice(0, 6).map(t => (
                <div key={t.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{t.description}</p>
                    <p className="text-xs text-gray-400">
                      {t.categories?.name} · {new Date(t.date + 'T00:00:00').toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <span className={`text-sm font-semibold ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                    {t.type === 'income' ? '+' : '-'}{formatCurrency(Number(t.amount))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Debts summary */}
      {totalDebt > 0 && (
        <div className="card p-5 border-l-4 border-orange-400">
          <h2 className="font-semibold text-gray-900 mb-1">Dívidas em aberto</h2>
          <p className="text-2xl font-bold text-orange-600">{formatCurrency(totalDebt)}</p>
          <p className="text-sm text-gray-500 mt-1">{(debts ?? []).length} dívida(s) ativa(s)</p>
        </div>
      )}
    </div>
  )
}
