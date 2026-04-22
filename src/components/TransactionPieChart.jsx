import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const COLORS = { income: '#10b981', expense: '#ef4444' }

export default function TransactionPieChart({ transactions = [] }) {
  if (transactions.length === 0) return (
    <div className="text-center py-6 text-gray-500 text-sm">No transactions yet to display.</div>
  )

  const grouped = {}
  for (const tx of transactions) {
    const key = tx.type || 'other'
    grouped[key] = (grouped[key] || 0) + Math.abs(Number(tx.amount))
  }
  const chartData = Object.entries(grouped).map(([name, value]) => ({ name, value }))

  return (
    <div className="mt-8">
      <h2 className="text-lg font-semibold mb-4">Income vs Expenses</h2>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
            {chartData.map((entry, i) => (
              <Cell key={i} fill={COLORS[entry.name] || '#8b5cf6'} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => `$${v.toFixed(2)}`} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
