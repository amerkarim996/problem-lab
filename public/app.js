const $ = (s) => document.querySelector(s);
const NAMES = { V: 'فرق الجهد', I: 'شدة التيار', R: 'المقاومة', P: 'القدرة', E: 'الطاقة', Q: 'الشحنة', t: 'الزمن', C: 'السعة' };

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

async function loadStats() {
  try {
    const r = await fetch('/api/stats');
    const d = await r.json();
    if (!d.ok) return;
    const box = $('#stats');
    box.innerHTML = '';
    box.appendChild(el('div', '', ''));
    const a = el('div', ''); a.innerHTML = `<b>${d.problems}</b> مسألة محفوظة`;
    const b = el('div', ''); b.innerHTML = `<b>${d.views}</b> مشاهدة`;
    box.appendChild(a); box.appendChild(b);
  } catch (e) {}
}

function render(data, text) {
  const out = $('#out');
  out.innerHTML = '';
  const card = el('section', 'card');
  if (!data.ok) {
    card.appendChild(el('div', 'err', data.reason || 'مش قادر أحسب المسألة دي.'));
    if (data.knowns && Object.keys(data.knowns).length) {
      const chips = el('div', 'chips');
      Object.entries(data.knowns).forEach(([k, v]) => chips.appendChild(el('span', 'chip', `${NAMES[k] || k}: ${v}`)));
      card.appendChild(chips);
    }
    out.appendChild(card);
    return;
  }
  card.appendChild(el('div', 'law', data.law));
  const ans = el('div', 'answer', `${data.display} ${data.unit}`);
  card.appendChild(ans);
  const ol = el('ol', 'steps');
  data.steps.forEach((s) => ol.appendChild(el('li', '', s)));
  card.appendChild(ol);

  if (data.notes && data.notes.length) {
    data.notes.forEach((n) => card.appendChild(el('div', 'note', n)));
  }
  if (data.knowns && Object.keys(data.knowns).length) {
    const chips = el('div', 'chips');
    Object.entries(data.knowns).forEach(([k, v]) => chips.appendChild(el('span', 'chip', `${NAMES[k] || k}: ${v}`)));
    card.appendChild(chips);
  }

  const share = el('div', 'share');
  const input = el('input');
  input.type = 'text';
  input.readOnly = true;
  input.value = location.origin + data.url;
  const copy = el('button', 'ghost', 'انسخ اللينك');
  copy.type = 'button';
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(input.value); copy.textContent = 'اتنسخ'; }
    catch (e) { input.select(); }
  };
  const open = el('a', 'ghost');
  open.href = data.url; open.textContent = 'افتح صفحة المسألة';
  open.style.cssText = 'display:inline-flex;align-items:center;padding:12px 18px;border:1px solid var(--line);border-radius:11px;color:var(--text)';
  share.appendChild(input); share.appendChild(copy); share.appendChild(open);
  card.appendChild(share);

  if (data.saved === false) {
    card.appendChild(el('div', 'note', 'اتحسبت صح بس الحفظ في الأرشيف فشل دلوقتي، واللينك مش هيفتح. جرّب تاني بعد شوية.'));
  }
  out.appendChild(card);
}

async function run() {
  const text = $('#text').value.trim();
  const target = $('#target').value;
  const btn = $('#go');
  if (text.length < 8) { render({ ok: false, reason: 'اكتب نص المسألة كامل بالمعطيات.' }); return; }
  btn.disabled = true; btn.textContent = 'بيحسب...';
  try {
    const r = await fetch('/api/solve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, target })
    });
    const d = await r.json();
    render(d, text);
    if (d.ok) loadStats();
  } catch (e) {
    render({ ok: false, reason: 'مش قادر أوصل للسيرفر. جرّب تاني.' });
  } finally {
    btn.disabled = false; btn.textContent = 'احسب واحفظ';
  }
}

$('#go').addEventListener('click', run);
document.querySelectorAll('#examples button').forEach((b) => {
  b.addEventListener('click', () => {
    $('#text').value = b.dataset.t;
    $('#target').value = b.dataset.g;
  });
});
loadStats();
