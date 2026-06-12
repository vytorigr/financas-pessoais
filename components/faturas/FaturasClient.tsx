'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { type CreditCard, formatCurrency } from '@/lib/types'

interface Props {
  initialCards: CreditCard[]
}

export default function FaturasClient({ initialCards }: Props) {
  const router = useRouter()
  const [cards, setCards] = useState(initialCards)
  const [showForm, setShowForm] = useState(false)
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null)
  const [form, setForm] = useState({ name: '', invoice_amount: '' })
  const [loading, setLoading] = useState(false)

  const total = cards.reduce((s, c) => s + Number(c.invoice_amount), 0)

  function openAdd() {
    setEditingCard(null)
    setForm({ name: '', invoice_amount: '' })
    setShowForm(true)
  }

  function openEdit(card: CreditCard) {
    setEditingCard(card)
    setForm({ name: card.name, invoice_amount: String(card.invoice_amount).replace('.', ',') })
    setShowForm(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const amount = parseFloat(form.invoice_amount.replace(',', '.'))

    if (editingCard) {
      const { data } = await supabase
        .from('credit_cards')
        .update({ name: form.name, invoice_amount: amount })
        .eq('id', editingCard.id)
        .select()
        .single()
      if (data) setCards(prev => prev.map(c => c.id === editingCard.id ? data : c))
    } else {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      const { data } = await supabase
        .from('credit_cards')
        .insert({ user_id: user.id, name: form.name, invoice_amount: amount })
        .select()
        .single()
      if (data) setCards(prev => [data, ...prev])
    }

    setForm({ name: '', invoice_amount: '' })
    setShowForm(false)
    setLoading(false)
    router.refresh()
  }

  async function handleDelete(id: string) {
    const supabase = createClient()
    await supabase.from('credit_cards').delete().eq('id', id)
    setCards(prev => prev.filter(c => c.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Faturas</h1>
          {total > 0 && (
            <p className="text-sm text-red-600 font-medium mt-0.5">
              Total em faturas: {formatCurrency(total)}
            </p>
          )}
        </div>
        <button onClick={openAdd} className="btn-primary">+ Adicionar cartão</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold mb-4">
              {editingCard ? 'Editar fatura' : 'Novo cartão'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Nome do cartão *</label>
                <input
                  className="input"
                  placeholder="Ex: Nubank, Itaú, Bradesco"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label">Valor da fatura (R$) *</label>
                <input
                  className="input"
                  placeholder="0,00"
                  value={form.invoice_amount}
                  onChange={e => setForm(f => ({ ...f, invoice_amount: e.target.value }))}
                  required
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="btn-secondary flex-1"
                >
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

      {cards.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400 text-sm">Nenhum cartão cadastrado.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {cards.map(card => (
            <div key={card.id} className="card p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center text-lg">
                  💳
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{card.name}</p>
                  <p className="text-xs text-gray-400">Fatura atual</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold text-red-600">
                  {formatCurrency(Number(card.invoice_amount))}
                </span>
                <button
                  onClick={() => openEdit(card)}
                  className="text-xs font-medium text-blue-500 hover:text-blue-700 border border-blue-200 px-3 py-1 rounded-lg"
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(card.id)}
                  className="text-gray-200 hover:text-red-500 text-sm"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
