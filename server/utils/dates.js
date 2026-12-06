const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const currentMonth = () => {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${month}`;
};
const resolveMonth = (m) => (MONTH_RE.test(m || '') ? m : currentMonth());
const monthRange = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return { start: new Date(Date.UTC(y, mo - 1, 1)), end: new Date(Date.UTC(y, mo, 1)) };
};
module.exports = { MONTH_RE, currentMonth, resolveMonth, monthRange };
