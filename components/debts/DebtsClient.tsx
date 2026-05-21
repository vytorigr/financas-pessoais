'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { type Debt, formatCurrency } from '@/lib/types'

const EMPTY_FORM = {
  name: '',
  total_amount: '',
  remaining_amount: '',
  installments_total: '',
  installments_paid: '0',
  monthly_payment: '',
  due_day: '',
  interest_rate: '0',
}

interface Props {
  initialDebts: Debt[]
}

export default function DebtsClient({ initialDebts }: Props) {
  const router = useRouter()
  const [debts, setDebts] = useState(initialDebts)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<'active' | 'paid'>('active')

  const filtered = debts.filter(d => filter === 'active' ? !d.is_paid : d.is_paid)
  const totalRemaining = debts.filter(d => !d.is_paid).reduce((s, d) => s + Number(d.remaining_amount), 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const total = parseFloat(form.total_amount.replace(',', '.'))
    const remaining = form.remaining_amount
      ? parseFloat(form.remaining_amount.replace(',', '.'))
      : total

    const { data } = await supabase
      .from('debts')
      .insert({
        user_id: user.id,
        name: form.name,
        total_amount: total,
        remaining_amount: remaining,
        installments_total: form.installments_total ? parseInt(form.installments_total) : null,
        installments_paid: parseInt(form.installments_paid) || 0,
        monthly_payment: form.monthly_payment ? parseFloat(form.monthly_payment.replace(',', '.')) : null,
        due_day: form.due_day ? parseInt(form.due_day) : null,
        interest_rate: parseFloat(form.interest_rate) || 0,
      })
      .select()
      .single()

    if (data) setDebts(prev => [data, ...prev])
    setForm(EMPTY_FORM)
    setShowForm(false)
    setLoading(false)
    router.refresh()
  }

  async function handlePayInstallment(debt: Debt) {
    if (debt.installments_total && debt.installments_paid >= debt.installments_total) return
    const newPaid = debt.installments_paid + 1
    const newRemaining = Math.max(0, debt.remaining_amount - (debt.monthly_payment ?? 0))
    const isPaid = newRemaining <= 0 || (debt.installments_total !== null && newPaid >= debt.installments_total)

    const supabase = createClient()
    const { data } = await supabase
      .from('debts')
      .update({ installments_paid: newPaid, remaining_amount: newRemaining, is_paid: isPaid })
      .eq('id', debt.id)
      .select()
      .single()
    if (data) setDebts(prev => prev.map(d => d.id === debt.id ? data : d))
  }

  async function handleMarkPaid(id: string, paid: boolean) {
    const supabase = createClient()
    const { data } = await supabase.from('debts').update({ is_paid: paid }).eq('id', id).select().single()
    if (data) setDebts(prev => prev.map(d => d.id === id ? data : d))
  }

  async function handleDelete(id: string) {
    const supabase = createClient()
    await supabase.from('debts').delete().eq('id', id)
    setDebts(prev => prev.filter(d => d.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dívidas</h1>
          {totalRemaining > 0 && (
            <p className="text-sm text-orange-600 font-medium mt-0.5">
              Total em aberto: {formatCurrency(totalRemaining)}
            </p>
          )}
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ Nova dívida</button>
      </div>

      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {(['active', 'paid'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              filter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {f === 'active' ? 'Em aberto' : 'Quitadas'}
          </button>
        ))}
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold mb-4">Nova dívida</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Nome *</label>
                <input
                  className="input"
                  placeholder="Ex: Cartão Nubank"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Valor total (R$) *</label>
                  <input className="input" placeholder="0,00" value={form.total_amount}
                    onChange={e => setForm(f => ({ ...f, total_amount: e.target.value }))} required />
                </div>
                <div>
                  <label className="label">Saldo restante (R$)</label>
                  <input className="input" placeholder="Igual ao total" value={form.remaining_amount}
                    onChange={e => setForm(f => ({ ...f, remaining_amount: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Parcelas totais</label>
                  <input className="input" placeholder="Ex: 12" value={form.installments_total}
                    onChange={e => setForm(f => ({ ...f, installments_total: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Parcelas pagas</label>
                  <input className="input" placeholder="0" value={form.installments_paid}
                    onChange={e => setForm(f => ({ ...f, installments_paid: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Parcela mensal (R$)</label>
                  <input className="input" placeholder="0,00" value={form.monthly_payment}
                    onChange={e => setForm(f => ({ ...f, monthly_payment: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Dia de vencimento</label>
                  <input className="input" type="number" min="1" max="31" placeholder="Ex: 15"
                    value={form.due_day} onChange={e => setForm(f => ({ ...f, due_day: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Juros ao mês (%)</label>
                <input className="input" placeholder="0" value={form.interest_rate}
                  onChange={e => setForm(f => ({ ...f, interest_rate: e.target.value }))} />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancelar</button>
                <button type="submit" className="btn-primary flex-1" disabled={loading}>
                  {loading ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400 text-sm">
            {filter === 'active' ? 'Nenhuma dívida em aberto.' : 'Nenhuma dívida quitada.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(debt => {
            const pct = debt.installments_total
              ? Math.min((debt.installments_paid / debt.installments_total) * 100, 100)
              : Math.min(((debt.total_amount - debt.remaining_amount) / debt.total_amount) * 100, 100)

            return (
              <div key={debt.id} className={`card p-5 ${debt.is_paid ? 'opacity-60' : ''}`}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">{debt.name}</h3>
                    {debt.due_day && (
                      <p className="text-xs text-gray-400">Vence dia {debt.due_day} de cada mês</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-red-600">{formatCurrency(debt.remaining_amount)}</span>
                    <button onClick={() => handleDelete(debt.id)} className="text-gray-200 hover:text-red-500 text-xs">✕</button>
                  </div>
                </div>

                {debt.installments_total && (
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>{debt.installments_paid} de {debt.installments_total} parcelas</span>
                      <span>{pct.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div className="h-2 rounded-full bg-orange-400 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-gray-500 flex-wrap">
                  {debt.monthly_payment && <span>Parcela: {formatCurrency(debt.monthly_payment)}</span>}
                  {debt.interest_rate > 0 && <span>· Juros: {debt.interest_rate}%/mês</span>}
                  <div className="ml-auto flex gap-2">
                    {!debt.is_paid && debt.monthly_payment && (
                      <button
                        onClick={() => handlePayInstallment(debt)}
                        className="text-xs font-medium text-green-600 hover:text-green-700 border border-green-200 px-3 py-1 rounded-lg"
                      >
                        + Pagar parcela
                      </button>
                    )}
                    <button
                      onClick={() => handleMarkPaid(debt.id, !debt.is_paid)}
                      className="text-xs font-medium text-gray-500 hover:text-gray-700 border border-gray-200 px-3 py-1 rounded-lg"
                    >
                      {debt.is_paid ? 'Reabrir' : 'Marcar quitada'}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
