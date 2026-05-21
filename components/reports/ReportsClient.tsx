'use client'

import { useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend
} from 'recharts'
import { type Transaction, formatCurrency } from '@/lib/types'
import { format, parseISO, startOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface Props {
  transactions: Transaction[]
}

export default function ReportsClient({ transactions }: Props) {
  const monthlyData = useMemo(() => {
    const map: Record<string, { month: string; income: number; expense: number }> = {}

    for (const t of transactions) {
      const key = t.date.substring(0, 7)
      if (!map[key]) {
        const label = format(startOfMonth(parseISO(t.date + 'T00:00:00')), 'MMM/yy', { locale: ptBR })
        map[key] = { month: label, income: 0, expense: 0 }
      }
      if (t.type === 'income') map[key].income += Number(t.amount)
      else map[key].expense += Number(t.amount)
    }

    return Object.values(map)
  }, [transactions])

  const categoryData = useMemo(() => {
    const map: Record<string, { name: string; color: string; total: number }> = {}

    for (const t of transactions) {
      if (t.type !== 'expense') continue
      const key = t.category_id ?? 'sem-categoria'
      if (!map[key]) {
        map[key] = {
          name: (t as any).categories?.name ?? 'Sem categoria',
          color: (t as any).categories?.color ?? '#94a3b8',
          total: 0,
        }
      }
      map[key].total += Number(t.amount)
    }

    return Object.values(map).sort((a, b) => b.total - a.total).slice(0, 8)
  }, [transactions])

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Relatórios (últimos 6 meses)</h1>

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Total de receitas</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Total de despesas</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{formatCurrency(totalExpense)}</p>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 mb-4">Evolução mensal</h2>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => formatCurrency(v)} />
            <Legend />
            <Line type="monotone" dataKey="income" name="Receitas" stroke="#10b981" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="expense" name="Despesas" stroke="#ef4444" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 mb-4">Despesas por categoria</h2>
        {categoryData.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-8">Nenhuma despesa registrada</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={categoryData} layout="vertical" barSize={20}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={100} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="total" name="Total">
                {categoryData.map((entry, i) => (
                  <rect key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
