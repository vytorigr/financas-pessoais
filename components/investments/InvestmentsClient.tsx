'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { type Investment, type InvestmentType, formatCurrency, INVESTMENT_TYPE_LABELS } from '@/lib/types'

const EMPTY_FORM = {
  name: '',
  type: 'renda_fixa' as InvestmentType,
  invested_amount: '',
  current_value: '',
  monthly_contribution: '',
  institution: '',
  notes: '',
}

interface Props {
  initialInvestments: Investment[]
}

const TYPE_COLORS: Record<InvestmentType, string> = {
  renda_fixa: '#10b981',
  renda_variavel: '#3b82f6',
  cripto: '#f59e0b',
  fundo: '#8b5cf6',
  outros: '#6b7280',
}

export default function InvestmentsClient({ initialInvestments }: Props) {
  const router = useRouter()
  const [investments, setInvestments] = useState(initialInvestments)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const totalInvested = investments.reduce((s, i) => s + Number(i.invested_amount), 0)
  const totalCurrent = investments.reduce((s, i) => s + Number(i.current_value), 0)
  const totalReturn = totalCurrent - totalInvested
  const returnPct = totalInvested > 0 ? (totalReturn / totalInvested) * 100 : 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const payload = {
      name: form.name,
      type: form.type,
      invested_amount: parseFloat(form.invested_amount.replace(',', '.')),
      current_value: parseFloat(form.current_value.replace(',', '.')),
      monthly_contribution: form.monthly_contribution ? parseFloat(form.monthly_contribution.replace(',', '.')) : 0,
      institution: form.institution || null,
      notes: form.notes || null,
    }

    if (editingId) {
      const { data } = await supabase.from('investments').update(payload).eq('id', editingId).select().single()
      if (data) setInvestments(prev => prev.map(i => i.id === editingId ? data : i))
    } else {
      const { data } = await supabase.from('investments').insert({ ...payload, user_id: user.id }).select().single()
      if (data) setInvestments(prev => [data, ...prev])
    }

    setForm(EMPTY_FORM)
    setShowForm(false)
    setEditingId(null)
    setLoading(false)
    router.refresh()
  }

  function openEdit(inv: Investment) {
    setForm({
      name: inv.name,
      type: inv.type,
      invested_amount: String(inv.invested_amount),
      current_value: String(inv.current_value),
      monthly_contribution: String(inv.monthly_contribution),
      institution: inv.institution ?? '',
      notes: inv.notes ?? '',
    })
    setEditingId(inv.id)
    setShowForm(true)
  }

  async function handleDelete(id: string) {
    const supabase = createClient()
    await supabase.from('investments').delete().eq('id', id)
    setInvestments(prev => prev.filter(i => i.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Investimentos</h1>
        <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowForm(true) }} className="btn-primary">
          + Novo investimento
        </button>
      </div>

      {/* Summary */}
      {investments.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="card p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Total investido</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{formatCurrency(totalInvested)}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Valor atual</p>
            <p className="text-xl font-bold text-blue-600 mt-1">{formatCurrency(totalCurrent)}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Rentabilidade</p>
            <p className={`text-xl font-bold mt-1 ${totalReturn >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {totalReturn >= 0 ? '+' : ''}{formatCurrency(totalReturn)}
              <span className="text-sm ml-1">({returnPct.toFixed(1)}%)</span>
            </p>
          </div>
        </div>
      )}

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold mb-4">{editingId ? 'Editar investimento' : 'Novo investimento'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Nome *</label>
                <input className="input" placeholder="Ex: Tesouro Selic 2029"
                  value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Tipo *</label>
                  <select className="input" value={form.type}
                    onChange={e => setForm(f => ({ ...f, type: e.target.value as InvestmentType }))}>
                    {Object.entries(INVESTMENT_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Instituição</label>
                  <input className="input" placeholder="Ex: XP, Nubank..."
                    value={form.institution} onChange={e => setForm(f => ({ ...f, institution: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Valor investido (R$) *</label>
                  <input className="input" placeholder="0,00"
                    value={form.invested_amount} onChange={e => setForm(f => ({ ...f, invested_amount: e.target.value }))} required />
                </div>
                <div>
                  <label className="label">Valor atual (R$) *</label>
                  <input className="input" placeholder="0,00"
                    value={form.current_value} onChange={e => setForm(f => ({ ...f, current_value: e.target.value }))} required />
                </div>
              </div>
              <div>
                <label className="label">Aporte mensal (R$)</label>
                <input className="input" placeholder="0,00"
                  value={form.monthly_contribution} onChange={e => setForm(f => ({ ...f, monthly_contribution: e.target.value }))} />
              </div>
              <div>
                <label className="label">Observações</label>
                <textarea className="input resize-none" rows={2} placeholder="Opcional"
                  value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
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

      {investments.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400 text-sm">Nenhum investimento registrado.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {investments.map(inv => {
            const ret = Number(inv.current_value) - Number(inv.invested_amount)
            const retPct = Number(inv.invested_amount) > 0 ? (ret / Number(inv.invested_amount)) * 100 : 0
            const color = TYPE_COLORS[inv.type]
            return (
              <div key={inv.id} className="card p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="w-3 h-3 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: color }} />
                    <div>
                      <h3 className="font-semibold text-gray-900">{inv.name}</h3>
                      <p className="text-xs text-gray-400">
                        {INVESTMENT_TYPE_LABELS[inv.type]}
                        {inv.institution && ` · ${inv.institution}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-blue-600">{formatCurrency(Number(inv.current_value))}</p>
                    <p className={`text-xs font-medium ${ret >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {ret >= 0 ? '+' : ''}{formatCurrency(ret)} ({retPct.toFixed(1)}%)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                  <span>Investido: {formatCurrency(Number(inv.invested_amount))}</span>
                  {inv.monthly_contribution > 0 && <span>· Aporte: {formatCurrency(Number(inv.monthly_contribution))}/mês</span>}
                  <div className="ml-auto flex gap-2">
                    <button onClick={() => openEdit(inv)} className="text-gray-300 hover:text-blue-500">✎</button>
                    <button onClick={() => handleDelete(inv.id)} className="text-gray-300 hover:text-red-500">✕</button>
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
