'use client'

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import { formatCurrency } from '@/lib/types'

interface CategoryData {
  name: string
  color: string
  total: number
}

interface Props {
  expenseByCategory: CategoryData[]
  income: number
  expenses: number
}

export default function DashboardCharts({ expenseByCategory, income, expenses }: Props) {
  const barData = [
    { name: 'Receitas', value: income, fill: '#10b981' },
    { name: 'Despesas', value: expenses, fill: '#ef4444' },
  ]

  return (
    <>
      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 mb-4">Receitas vs Despesas</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={barData} barSize={48}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => formatCurrency(v)} />
            <Bar dataKey="value">
              {barData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 mb-4">Despesas por categoria</h2>
        {expenseByCategory.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-10">Nenhuma despesa registrada</p>
        ) : (
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="50%" height={180}>
              <PieChart>
                <Pie
                  data={expenseByCategory}
                  dataKey="total"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                >
                  {expenseByCategory.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-1.5">
              {expenseByCategory.slice(0, 5).map((cat, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                  <span className="text-gray-600 truncate flex-1">{cat.name}</span>
                  <span className="font-medium text-gray-900">{formatCurrency(cat.total)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
