import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { dateStr, money } from '../constants';

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState({ title: '', targetAmount: '', deadline: '' });
  const [amounts, setAmounts] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const r = await api.get('/goals');
      setGoals(r.data);
      setError('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    const target = Number(form.targetAmount);
    if (!form.title.trim()) return setError('Give your goal a title');
    if (!form.targetAmount || Number.isNaN(target) || target < 1) return setError('Target must be at least 1');
    try {
      await api.post('/goals', { title: form.title, targetAmount: target, deadline: form.deadline || undefined });
      setForm({ title: '', targetAmount: '', deadline: '' });
      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const contribute = async (id) => {
    const amount = Number(amounts[id]);
    if (!amounts[id] || Number.isNaN(amount) || amount <= 0) return setError('Enter an amount greater than 0');
    try {
      await api.post(`/goals/${id}/contribute`, { amount });
      setAmounts({ ...amounts, [id]: '' });
      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this goal?')) return;
    try {
      await api.delete(`/goals/${id}`);
      await load();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <>
      <div className="page-head"><h1>Savings goals</h1></div>

      <form className="card form-grid" onSubmit={submit} noValidate>
        <h3 className="span-all">New goal</h3>
        <label>Title<input maxLength={100} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label>Target (INR)<input type="number" min="1" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} /></label>
        <label>Deadline (optional)<input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
        <div className="row end"><button className="btn">Add goal</button></div>
      </form>

      {error && <div className="alert">{error}</div>}
      {loading ? <p className="muted">Loading...</p> : goals.length === 0 ? (
        <p className="muted">No goals yet. Create one above.</p>
      ) : (
        <div className="grid-2">
          {goals.map((g) => {
            const pct = Math.round((g.savedAmount / g.targetAmount) * 100);
            return (
              <div className="card" key={g._id}>
                <div className="row between">
                  <h3>{g.title}</h3>
                  <button className="link danger" onClick={() => remove(g._id)}>Delete</button>
                </div>
                <div className="progress"><div className={`bar ${pct >= 100 ? 'ok' : 'info'}`} style={{ width: `${Math.min(pct, 100)}%` }} /></div>
                <p>{money(g.savedAmount)} of {money(g.targetAmount)} <span className="muted">({pct}%)</span></p>
                {g.deadline && <p className="muted">Deadline: {dateStr(g.deadline)}</p>}
                {pct >= 100 ? (
                  <p className="pos">Goal reached!</p>
                ) : (
                  <div className="row">
                    <input type="number" min="1" placeholder="Add amount" value={amounts[g._id] || ''} onChange={(e) => setAmounts({ ...amounts, [g._id]: e.target.value })} />
                    <button className="btn" type="button" onClick={() => contribute(g._id)}>Add</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
