const store = require('../../lib/store');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const id = String((req.query && req.query.id) || '').replace(/[^a-z0-9]/gi, '');
  if (!id) { res.status(400).json({ ok: false, reason: 'معرّف غير صالح' }); return; }
  let p = null;
  try { p = await store.getProblem(id); } catch (e) { p = null; }
  if (!p) { res.status(404).json({ ok: false, reason: 'المسألة مش موجودة' }); return; }
  let views = null;
  try { views = await store.bumpView(id); } catch (e) { views = null; }
  res.status(200).json({ ok: true, problem: p, views });
};
