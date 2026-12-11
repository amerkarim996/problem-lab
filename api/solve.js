const { solve, NAMES } = require('../lib/solver');
const store = require('../lib/store');

const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const rec = hits.get(ip) || { t: now, n: 0 };
  if (now - rec.t > 60000) { rec.t = now; rec.n = 0; }
  rec.n++;
  hits.set(ip, rec);
  return rec.n > 30;
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') { res.status(405).json({ ok: false, reason: 'POST only' }); return; }
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'anon';
  if (limited(ip)) { res.status(429).json({ ok: false, reason: 'عدد كبير من المحاولات. استنى دقيقة وجرب تاني.' }); return; }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const text = String((body && body.text) || '').trim();
  const target = String((body && body.target) || '').trim();

  if (text.length < 8) { res.status(400).json({ ok: false, reason: 'اكتب نص المسألة كامل بالمعطيات.' }); return; }
  if (text.length > 1200) { res.status(400).json({ ok: false, reason: 'المسألة طويلة جدًا. اختصرها للمعطيات والمطلوب.' }); return; }
  if (!NAMES[target]) { res.status(400).json({ ok: false, reason: 'اختار المطلوب من القائمة.' }); return; }

  const result = solve(text, target);
  if (!result.ok) { res.status(200).json(result); return; }

  const record = {
    id: newId(),
    text,
    title: text.slice(0, 80),
    chapter: 'electricity',
    target,
    targetName: result.targetName,
    law: result.law,
    formula: result.formula,
    substitution: result.substitution,
    value: result.value,
    display: result.display,
    unit: result.unit,
    steps: result.steps,
    notes: result.notes,
    knowns: result.knowns,
    created: new Date().toISOString()
  };

  let saved = false;
  try { saved = await store.saveProblem(record); } catch (e) { saved = false; }

  res.status(200).json({
    ok: true,
    id: record.id,
    saved,
    url: `/p/${record.id}`,
    law: result.law,
    formula: result.formula,
    substitution: result.substitution,
    value: result.value,
    display: result.display,
    unit: result.unit,
    targetName: result.targetName,
    steps: result.steps,
    notes: result.notes,
    knowns: result.knowns
  });
};
