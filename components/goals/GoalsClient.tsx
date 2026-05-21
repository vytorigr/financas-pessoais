'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { type Goal, formatCurrency, formatDate } from '@/lib/types'

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316']

const EMPTY_FORM = {
  name: '',
  target_amount: '',
  current_amount: '',
  deadline: '',
  color: '#10b981',
}

interface Props {
  initialGoals: Goal[]
}

export default function GoalsClient({ initialGoals }: Props) {
  const router = useRouter()
  const [goals, setGoals] = useState(initialGoals)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const payload = {
      name: form.name,
      target_amount: parseFloat(form.target_amount.replace(',', '.')),
      current_amount: parseFloat(form.current_amount.replace(',', '.') || '0'),
      deadline: form.deadline || null,
      color: form.color,
    }

    if (editingId) {
      const { data } = await supabase.from('goals').update(payload).eq('id', editingId).select().single()
      if (data) setGoals(prev => prev.map(g => g.id === editingId ? data : g))
    } else {
      const { data } = await supabase.from('goals').insert({ ...payload, user_id: user.id }).select().single()
      if (data) setGoals(prev => [data, ...prev])
    }

    setForm(EMPTY_FORM)
    setShowForm(false)
    setEditingId(null)
    setLoading(false)
    router.refresh()
  }

  function openEdit(goal: Goal) {
    setForm({
      name: goal.name,
      target_amount: String(goal.target_amount),
      current_amount: String(goal.current_amount),
      deadline: goal.deadline ?? '',
      color: goal.color,
    })
    setEditingId(goal.id)
    setShowForm(true)
  }

  async function handleDelete(id: string) {
    const supabase = createClient()
    await supabase.from('goals').delete().eq('id', id)
    setGoals(prev => prev.filter(g => g.id !== id))
  }

  async function handleDeposit(goal: Goal) {
    const amount = prompt(`Quanto deseja adicionar à meta "${goal.name}"? (R$)`)
    if (!amount) return
    const value = parseFloat(amount.replace(',', '.'))
    if (isNaN(value) || value <= 0) return

    const newAmount = Math.min(goal.current_amount + value, goal.target_amount)
    const supabase = createClient()
    const { data } = await supabase
      .from('goals')
      .update({ current_amount: newAmount })
      .eq('id', goal.id)
      .select()
      .single()
    if (data) setGoals(prev => prev.map(g => g.id === goal.id ? data : g))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Metas</h1>
        <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowForm(true) }} className="btn-primary">
          + Nova meta
        </button>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">{editingId ? 'Editar meta' : 'Nova meta'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Nome da meta *</label>
                <input
                  className="input"
                  placeholder="Ex: Viagem para Europa"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Valor alvo (R$) *</label>
                  <input
                    className="input"
                    placeholder="0,00"
                    value={form.target_amount}
                    onChange={e => setForm(f => ({ ...f, target_amount: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="label">Já guardado (R$)</label>
                  <input
                    className="input"
                    placeholder="0,00"
                    value={form.current_amount}
                    onChange={e => setForm(f => ({ ...f, current_amount: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <label className="label">Prazo</label>
                <input
                  type="date"
                  className="input"
                  value={form.deadline}
                  onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Cor</label>
                <div className="flex gap-2 flex-wrap">
                  {COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, color: c }))}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${form.color === c ? 'border-gray-800 scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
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

      {goals.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400 text-sm">Nenhuma meta criada ainda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map(goal => {
            const pct = goal.target_amount > 0 ? Math.min((goal.current_amount / goal.target_amount) * 100, 100) : 0
            const remaining = goal.target_amount - goal.current_amount
            return (
              <div key={goal.id} className="card p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: goal.color }} />
                    <h3 className="font-semibold text-gray-900">{goal.name}</h3>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(goal)} className="text-gray-300 hover:text-blue-500 text-xs px-1">✎</button>
                    <button onClick={() => handleDelete(goal.id)} className="text-gray-300 hover:text-red-500 text-xs px-1">✕</button>
                  </div>
                </div>

                <div className="mb-3">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{formatCurrency(goal.current_amount)}</span>
                    <span>{formatCurrency(goal.target_amount)}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2.5">
                    <div
                      className="h-2.5 rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: goal.color }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{pct.toFixed(0)}% · Faltam {formatCurrency(remaining)}</p>
                </div>

                {goal.deadline && (
                  <p className="text-xs text-gray-400 mb-3">Prazo: {formatDate(goal.deadline)}</p>
                )}

                <button
                  onClick={() => handleDeposit(goal)}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 border border-blue-200 hover:border-blue-300 px-3 py-1.5 rounded-lg transition-colors"
                  disabled={pct >= 100}
                >
                  {pct >= 100 ? '✓ Meta atingida!' : '+ Adicionar valor'}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
