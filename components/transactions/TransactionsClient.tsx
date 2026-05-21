'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { type Transaction, type Category, formatCurrency } from '@/lib/types'

interface Props {
  initialTransactions: Transaction[]
  categories: Category[]
}

const EMPTY_FORM = {
  type: 'expense' as 'income' | 'expense',
  amount: '',
  description: '',
  date: new Date().toISOString().split('T')[0],
  category_id: '',
  notes: '',
}

export default function TransactionsClient({ initialTransactions, categories }: Props) {
  const router = useRouter()
  const [transactions, setTransactions] = useState(initialTransactions)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const filteredCategories = categories.filter(c => c.type === form.type)
  const filteredTransactions = filter === 'all' ? transactions : transactions.filter(t => t.type === filter)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.amount || !form.description || !form.date) {
      setError('Preencha todos os campos obrigatórios.')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Usuário não autenticado.'); setLoading(false); return }

    const { data, error: err } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        type: form.type,
        amount: parseFloat(form.amount.replace(',', '.')),
        description: form.description,
        date: form.date,
        category_id: form.category_id || null,
        notes: form.notes || null,
      })
      .select('*, categories(name, color)')
      .single()

    if (err) {
      setError('Erro ao salvar lançamento.')
    } else {
      setTransactions(prev => [data, ...prev])
      setForm(EMPTY_FORM)
      setShowForm(false)
      router.refresh()
    }
    setLoading(false)
  }

  async function handleDelete(id: string) {
    const supabase = createClient()
    await supabase.from('transactions').delete().eq('id', id)
    setTransactions(prev => prev.filter(t => t.id !== id))
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Lançamentos</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          + Novo lançamento
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {(['all', 'income', 'expense'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              filter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {f === 'all' ? 'Todos' : f === 'income' ? 'Receitas' : 'Despesas'}
          </button>
        ))}
      </div>

      {/* Modal form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold mb-4">Novo lançamento</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Type toggle */}
              <div className="flex gap-2">
                {(['expense', 'income'] as const).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, type: t, category_id: '' }))}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      form.type === t
                        ? t === 'income'
                          ? 'bg-green-50 border-green-500 text-green-700'
                          : 'bg-red-50 border-red-500 text-red-700'
                        : 'border-gray-200 text-gray-500'
                    }`}
                  >
                    {t === 'income' ? '+ Receita' : '- Despesa'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Valor (R$) *</label>
                  <input
                    className="input"
                    placeholder="0,00"
                    value={form.amount}
                    onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="label">Data *</label>
                  <input
                    type="date"
                    className="input"
                    value={form.date}
                    onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label">Descrição *</label>
                <input
                  className="input"
                  placeholder="Ex: Supermercado"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  required
                />
              </div>

              <div>
                <label className="label">Categoria</label>
                <select
                  className="input"
                  value={form.category_id}
                  onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}
                >
                  <option value="">Sem categoria</option>
                  {filteredCategories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Observações</label>
                <textarea
                  className="input resize-none"
                  rows={2}
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Opcional"
                />
              </div>

              {error && <p className="text-red-600 text-sm">{error}</p>}

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">
                  Cancelar
                </button>
                <button type="submit" className="btn-primary flex-1" disabled={loading}>
                  {loading ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transaction list */}
      <div className="card divide-y divide-gray-50">
        {filteredTransactions.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-12">Nenhum lançamento encontrado</p>
        ) : (
          filteredTransactions.map(t => (
            <div key={t.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 group">
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: (t as any).categories?.color ?? '#94a3b8' }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{t.description}</p>
                <p className="text-xs text-gray-400">
                  {(t as any).categories?.name ?? 'Sem categoria'} ·{' '}
                  {new Date(t.date + 'T00:00:00').toLocaleDateString('pt-BR')}
                </p>
              </div>
              <span className={`text-sm font-semibold ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                {t.type === 'income' ? '+' : '-'}{formatCurrency(Number(t.amount))}
              </span>
              <button
                onClick={() => handleDelete(t.id)}
                className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 text-xs transition-opacity ml-1"
                title="Excluir"
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
