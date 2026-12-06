import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { ALL_CATEGORIES, EXPENSE_CATEGORIES, INCOME_CATEGORIES, dateStr, money, todayStr } from '../constants';

const emptyForm = () => ({ type: 'expense', amount: '', category: EXPENSE_CATEGORIES[0], description: '', date: todayStr() });
const emptyFilters = { type: '', category: '', search: '', from: '', to: '' };

export default function Transactions() {
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [list, setList] = useState({ transactions: [], total: 0, pages: 1 });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const params = useCallback(() => {
    const p = {};
    Object.entries(filters).forEach(([k, v]) => v && (p[k] = v));
    return p;
  }, [filters]);

  const load = useCallback(async () => {
    setError('');
    try {
      const r = await api.get('/transactions', { params: { ...params(), page, limit: 8 } });
      setList(r.data);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [params, page]);

  // debounce so typing in the search box does not fire a request per keystroke
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const setFilter = (k, v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  const changeType = (type) =>
    setForm((f) => ({ ...f, type, category: (type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0] }));

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    const amount = Number(form.amount);
    if (!form.amount || Number.isNaN(amount) || amount <= 0) return setFormError('Enter an amount greater than 0');
    if (!form.date) return setFormError('Choose a date');
    setSaving(true);
    try {
      const body = { ...form, amount };
      if (editingId) await api.put(`/transactions/${editingId}`, body);
      else await api.post('/transactions', body);
      setForm(emptyForm());
      setEditingId(null);
      await load();
    } catch (err) {
      setFormError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const edit = (t) => {
    setEditingId(t._id);
    setForm({ type: t.type, amount: String(t.amount), category: t.category, description: t.description || '', date: dateStr(t.date) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError('');
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await api.delete(`/transactions/${id}`);
      if (list.transactions.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const exportCsv = async () => {
    try {
      const r = await api.get('/transactions/export', { params: params(), responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'transactions.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Could not export CSV. Please try again.');
    }
  };

  const cats = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <>
      <div className="page-head"><h1>Transactions</h1></div>

      <form className="card form-grid" onSubmit={submit} noValidate>
        <h3 className="span-all">{editingId ? 'Edit transaction' : 'Add transaction'}</h3>
        {formError && <div className="alert span-all">{formError}</div>}
        <label>Type
          <select value={form.type} onChange={(e) => changeType(e.target.value)}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>
        <label>Amount (INR)
          <input type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </label>
        <label>Category
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {cats.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Date
          <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        </label>
        <label className="span-all">Description (optional)
          <input maxLength={200} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <div className="span-all row">
          <button className="btn" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Update' : 'Add'}</button>
          {editingId && <button type="button" className="btn btn-outline" onClick={cancelEdit}>Cancel</button>}
        </div>
      </form>

      <div className="card">
        <div className="filters">
          <input placeholder="Search..." value={filters.search} onChange={(e) => setFilter('search', e.target.value)} />
          <select value={filters.type} onChange={(e) => setFilter('type', e.target.value)}>
            <option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option>
          </select>
          <select value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
            <option value="">All categories</option>
            {ALL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} title="From" />
          <input type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} title="To" />
          <button className="btn btn-outline" onClick={() => { setFilters(emptyFilters); setPage(1); }}>Reset</button>
          <button className="btn btn-outline" onClick={exportCsv}>Export CSV</button>
        </div>

        {error && <div className="alert">{error}</div>}
        {loading ? (
          <p className="muted">Loading...</p>
        ) : list.transactions.length === 0 ? (
          <p className="muted">No transactions found.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Description</th><th className="num">Amount</th><th></th></tr></thead>
              <tbody>
                {list.transactions.map((t) => (
                  <tr key={t._id}>
                    <td>{dateStr(t.date)}</td>
                    <td><span className={`badge ${t.type}`}>{t.type}</span></td>
                    <td>{t.category}</td>
                    <td>{t.description || '-'}</td>
                    <td className={`num ${t.type === 'income' ? 'pos' : 'neg'}`}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</td>
                    <td className="actions">
                      <button className="link" onClick={() => edit(t)}>Edit</button>
                      <button className="link danger" onClick={() => remove(t._id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pager">
          <button className="btn btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span className="muted">Page {page} of {list.pages} ({list.total} total)</span>
          <button className="btn btn-outline" disabled={page >= list.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
    </>
  );
}
