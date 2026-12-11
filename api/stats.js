const store = require('../lib/store');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  let all = [];
  try { all = await store.listProblems(); } catch (e) { all = []; }
  const views = all.reduce((a, r) => a + (r.views || 0), 0);
  res.status(200).json({ ok: true, problems: all.length, views, latest: all.length ? all[all.length - 1].created : null });
};
