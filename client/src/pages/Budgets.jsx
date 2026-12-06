import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { EXPENSE_CATEGORIES, money, monthStr } from '../constants';

export default function Budgets() {
  const [month, setMonth] = useState(monthStr());
  const [budgets, setBudgets] = useState([]);
  const [form, setForm] = useState({ category: 'Overall', limit: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get('/budgets', { params: { month } });
      setBudgets(r.data.budgets);
      setError('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    const limit = Number(form.limit);
    if (!form.limit || Number.isNaN(limit) || limit < 1) return setError('Limit must be at least 1');
    try {
      await api.post('/budgets', { month, category: form.category, limit });
      setForm({ ...form, limit: '' });
      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this budget?')) return;
    try {
      await api.delete(`/budgets/${id}`);
      await load();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Monthly budgets</h1>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>

      <form className="card form-grid" onSubmit={submit} noValidate>
        <h3 className="span-all">Set a budget for {month}</h3>
        <label>Category
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            <option>Overall</option>
            {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Limit (INR)
          <input type="number" min="1" step="1" value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} />
        </label>
        <div className="row end"><button className="btn">Save budget</button></div>
        <p className="muted span-all">Saving a budget for a category that already has one updates its limit.</p>
      </form>

      {error && <div className="alert">{error}</div>}
      {loading ? <p className="muted">Loading...</p> : budgets.length === 0 ? (
        <p className="muted">No budgets for this month yet.</p>
      ) : (
        <div className="grid-2">
          {budgets.map((b) => {
            const state = b.percent >= 100 ? 'over' : b.percent >= 80 ? 'warn' : 'ok';
            return (
              <div className="card" key={b._id}>
                <div className="row between">
                  <h3>{b.category}</h3>
                  <button className="link danger" onClick={() => remove(b._id)}>Delete</button>
                </div>
                <div className="progress"><div className={`bar ${state}`} style={{ width: `${Math.min(b.percent, 100)}%` }} /></div>
                <p>{money(b.spent)} of {money(b.limit)} <span className="muted">({b.percent}%)</span></p>
                {state === 'over' && <p className="neg">Over budget by {money(b.spent - b.limit)}</p>}
                {state === 'warn' && <p className="warn-text">You have used {b.percent}% of this budget.</p>}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
