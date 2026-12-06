import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errMsg } from '../api';
import { COLORS, dateStr, money, monthStr } from '../constants';

export default function Dashboard() {
  const [month, setMonth] = useState(monthStr());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setError('');
    setData(null);
    api
      .get('/analytics/summary', { params: { month } })
      .then((r) => active && setData(r.data))
      .catch((e) => active && setError(errMsg(e)));
    return () => { active = false; };
  }, [month]);

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>
      {error && <div className="alert">{error}</div>}
      {!data && !error && <p className="muted">Loading... (the free server can take ~30s to wake up)</p>}
      {data && (
        <>
          <div className="grid-3">
            <div className="card stat"><span className="muted">Income</span><strong className="pos">{money(data.income)}</strong></div>
            <div className="card stat"><span className="muted">Expenses</span><strong className="neg">{money(data.expense)}</strong></div>
            <div className="card stat"><span className="muted">Balance</span><strong className={data.balance >= 0 ? 'pos' : 'neg'}>{money(data.balance)}</strong></div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3>Spending by category</h3>
              {data.categories.length === 0 ? (
                <p className="muted">No expenses this month.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={data.categories} dataKey="total" nameKey="category" outerRadius={90} label={false}>
                      {data.categories.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => money(v)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="card">
              <h3>Last 6 months</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.trend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(v) => money(v)} />
                  <Legend />
                  <Bar dataKey="income" fill="#22c55e" />
                  <Bar dataKey="expense" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h3>Recent transactions</h3>
            {data.recent.length === 0 ? (
              <p className="muted">Nothing yet. Add your first transaction from the Transactions page.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Date</th><th>Category</th><th>Description</th><th className="num">Amount</th></tr></thead>
                  <tbody>
                    {data.recent.map((t) => (
                      <tr key={t._id}>
                        <td>{dateStr(t.date)}</td><td>{t.category}</td><td>{t.description || '-'}</td>
                        <td className={`num ${t.type === 'income' ? 'pos' : 'neg'}`}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
