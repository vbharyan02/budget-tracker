import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import supabase from '../lib/supabase'
import TransactionPieChart from '../components/TransactionPieChart'

const today = new Date().toISOString().split('T')[0]

export default function MainPage() {
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [formTitle, setFormTitle] = useState('')
  const [formAmount, setFormAmount] = useState('')
  const [formType, setFormType] = useState('expense')
  const [formDate, setFormDate] = useState(today)
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchTransactions()
  }, [])

  async function fetchTransactions() {
    setIsLoading(true)
    setError(null)
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      setTransactions(data)
    } catch (err) {
      if (
        err.message.includes('does not exist') ||
        err.message.includes('schema cache') ||
        err.message.includes('relation') ||
        err.message.includes('Could not find')
      ) {
        setError('Something went wrong. Please try again later.')
      } else {
        setError(err.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCreate(e) {
    e.preventDefault()
    setFormError(null)
    if (!formTitle.trim()) { setFormError('Title is required'); return }
    if (!formAmount || isNaN(Number(formAmount)) || Number(formAmount) <= 0) {
      setFormError('A valid amount is required')
      return
    }
    if (!formDate) { setFormError('Date is required'); return }
    setSubmitting(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          title: formTitle.trim(),
          amount: Math.round(Number(formAmount)),
          type: formType || 'expense',
          date: formDate,
        })
        .select()
        .single()
      if (error) throw error
      setTransactions(prev => [data, ...prev])
      setFormTitle('')
      setFormAmount('')
      setFormType('expense')
      setFormDate(today)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id) {
    try {
      const { error } = await supabase.from('transactions').delete().eq('id', id)
      if (error) throw error
      setTransactions(prev => prev.filter(t => t.id !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <div className="max-w-xl mx-auto mt-10 px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Transactions</h1>
        <button
          onClick={handleLogout}
          className="bg-gray-200 text-gray-800 px-3 py-1 rounded text-sm"
        >
          Logout
        </button>
      </div>

      <form onSubmit={handleCreate} className="space-y-3 mb-8 border rounded p-4">
        <h2 className="font-semibold text-lg">New Transaction</h2>
        <input
          type="text"
          placeholder="Title *"
          value={formTitle}
          onChange={e => setFormTitle(e.target.value)}
          className="border rounded px-3 py-2 w-full"
        />
        <div className="flex gap-3">
          <input
            type="number"
            placeholder="Amount *"
            value={formAmount}
            onChange={e => setFormAmount(e.target.value)}
            min="1"
            className="border rounded px-3 py-2 flex-1"
          />
          <select
            value={formType}
            onChange={e => setFormType(e.target.value)}
            className="border rounded px-3 py-2 flex-1"
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>
        <input
          type="date"
          value={formDate}
          onChange={e => setFormDate(e.target.value)}
          className="border rounded px-3 py-2 w-full"
        />
        {formError && <p className="text-red-500 text-sm">{formError}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="bg-blue-600 text-white px-4 py-2 rounded w-full disabled:opacity-50"
        >
          {submitting ? 'Adding...' : 'Add Transaction'}
        </button>
      </form>

      {isLoading && <div className="text-center py-8">Loading...</div>}
      {error && <div className="text-red-500 text-center py-8">{error}</div>}

      {!isLoading && !error && transactions.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No transactions yet. Create your first one above.
        </div>
      )}

      {!isLoading && !error && transactions.length > 0 && (
        <ul className="space-y-3">
          {transactions.map(tx => (
            <li key={tx.id} className="border rounded px-4 py-3 flex justify-between items-center">
              <div className="flex-1 min-w-0 mr-3">
                <p className="font-medium truncate">{tx.title}</p>
                <div className="flex gap-2 mt-1 flex-wrap items-center">
                  <span className={`text-xs px-2 py-0.5 rounded font-semibold ${tx.type === 'income' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {tx.type === 'income' ? '+' : '-'}{tx.amount}
                  </span>
                  <span className="text-xs text-gray-500">{tx.date}</span>
                </div>
              </div>
              <button
                onClick={() => handleDelete(tx.id)}
                className="text-red-500 text-sm hover:text-red-700 shrink-0"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      {!isLoading && !error && (
        <TransactionPieChart transactions={transactions} />
      )}
    </div>
  )
}
