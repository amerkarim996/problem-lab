const store = require('../lib/store');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const q = String((req.query && req.query.q) || '').trim().toLowerCase();
  const page = Math.max(1, parseInt((req.query && req.query.page) || '1', 10) || 1);
  const size = 12;
  let all = [];
  try { all = await store.listProblems(); } catch (e) { all = []; }
  let rows = all.slice().sort((a, b) => String(b.created).localeCompare(String(a.created)));
  if (q) {
    rows = rows.filter((r) => (r.title || '').toLowerCase().includes(q) || (r.law || '').toLowerCase().includes(q));
  }
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const items = rows.slice((page - 1) * size, page * size);
  res.status(200).json({ ok: true, total, page, pages, items });
};
