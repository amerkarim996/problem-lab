const AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

function normalize(text) {
  let s = String(text || '');
  s = s.replace(/[٠-٩]/g, (d) => AR_DIGITS[d]);
  s = s.replace(/٫/g, '.');
  s = s.replace(/[×x]\s*10\s*\^?\s*(-?\d+)/g, (m, e) => 'e' + e);
  s = s.replace(/[×x]\s*10([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m, sup) => {
    const map = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
    return 'e' + sup.split('').map((c) => map[c]).join('');
  });
  return s;
}

const UNITS = [
  { re: /^(فولت|ڤولت|volt|volts|v)$/i, q: 'V', f: 1 },
  { re: /^(كيلوفولت|kv)$/i, q: 'V', f: 1000 },
  { re: /^(مليفولت|mv)$/i, q: 'V', f: 0.001 },
  { re: /^(أمبير|امبير|ampere|amperes|amp|a)$/i, q: 'I', f: 1 },
  { re: /^(مليأمبير|مليامبير|ma)$/i, q: 'I', f: 0.001 },
  { re: /^(أوم|اوم|ohm|ohms|Ω|ω)$/i, q: 'R', f: 1 },
  { re: /^(كيلوأوم|كيلو أوم|kohm|kΩ|kω)$/i, q: 'R', f: 1000 },
  { re: /^(وات|واط|watt|watts|w)$/i, q: 'P', f: 1 },
  { re: /^(كيلووات|كيلو وات|kw)$/i, q: 'P', f: 1000 },
  { re: /^(جول|joule|joules|j)$/i, q: 'E', f: 1 },
  { re: /^(كولوم|coulomb|coulombs|c)$/i, q: 'Q', f: 1 },
  { re: /^(فاراد|farad|farads|f)$/i, q: 'C', f: 1 },
  { re: /^(ميكروفاراد|µf|μf|uf)$/i, q: 'C', f: 0.000001 },
  { re: /^(ثانية|ثانيه|ثواني|sec|secs|s)$/i, q: 't', f: 1 },
  { re: /^(دقيقة|دقيقه|min|minutes)$/i, q: 't', f: 60 },
  { re: /^(ساعة|ساعه|hour|hours|h)$/i, q: 't', f: 3600 },
  { re: /^(متر|m|meter|meters)$/i, q: 'L', f: 1 },
  { re: /^(مم2|مم²|mm2|mm²)$/i, q: 'A', f: 1e-6 },
  { re: /^(م2|م²|m2|m²)$/i, q: 'A', f: 1 },
  { re: /^(أوم\.متر|اوم\.متر|ohm\.m|Ω\.m|ω\.m)$/i, q: 'rho', f: 1 }
];

const NAMES = { V: 'فرق الجهد', I: 'شدة التيار', R: 'المقاومة', P: 'القدرة', E: 'الطاقة', Q: 'الشحنة', t: 'الزمن', C: 'السعة', rho: 'المقاومية', L: 'الطول', A: 'مساحة المقطع' };
const UNIT_OF = { V: 'فولت', I: 'أمبير', R: 'أوم', P: 'وات', E: 'جول', Q: 'كولوم', t: 'ثانية', C: 'فاراد', rho: 'أوم.متر', L: 'متر', A: 'متر²' };

function parse(text) {
  const s = normalize(text);
  const found = [];
  const re = /(-?\d+(?:\.\d+)?(?:e-?\d+)?)\s*([A-Za-z\u0600-\u06FFΩωμµ².]+)?/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const value = parseFloat(m[1]);
    const rawUnit = (m[2] || '').replace(/^[^\p{L}\p{M}\p{N}².µμΩω]+|[^\p{L}\p{M}\p{N}².µμΩω]+$/gu, '');
    let q = null, factor = 1, unitLabel = rawUnit;
    for (const u of UNITS) {
      if (rawUnit && u.re.test(rawUnit)) { q = u.q; factor = u.f; break; }
    }
    if (q) found.push({ q, value: value * factor, unitLabel });
  }
  const knowns = {};
  const multi = {};
  for (const f of found) {
    if (knowns[f.q] === undefined) knowns[f.q] = f.value;
    else { (multi[f.q] = multi[f.q] || [knowns[f.q]]).push(f.value); }
  }
  return { knowns, multi, found };
}

function fmt(n) {
  if (!isFinite(n)) return '—';
  const a = Math.abs(n);
  if (a !== 0 && (a < 0.001 || a >= 100000)) {
    const sup = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
    const parts = n.toExponential(3).split('e');
    const mant = String(Math.round(parseFloat(parts[0]) * 1000) / 1000);
    return mant + ' × 10' + parts[1].split('').map((c) => sup[c] || c).join('');
  }
  return String(Math.round(n * 1000) / 1000);
}

function missing(list) { return list.filter((x) => x); }

function solve(text, target) {
  const { knowns, multi } = parse(text);
  const k = knowns;
  const steps = [];
  const notes = [];
  const s = normalize(text);
  const series = /توالي|على التوالي/.test(s);
  const parallel = /توازي|على التوازي/.test(s);
  let law = null, formula = null, value = null, unit = UNIT_OF[target] || '', subst = null;

  const need = (msg) => ({ ok: false, reason: msg, knowns });

  if (target === 'R' && (series || parallel) && multi.R && multi.R.length >= 2) {
    const list = multi.R;
    if (series) {
      value = list.reduce((a, b) => a + b, 0);
      law = 'المقاومات على التوالي'; formula = 'R = R₁ + R₂ + …';
      subst = `R = ${list.map(fmt).join(' + ')}`;
    } else {
      value = 1 / list.reduce((a, b) => a + 1 / b, 0);
      law = 'المقاومات على التوازي'; formula = '1/R = 1/R₁ + 1/R₂ + …';
      subst = `1/R = ${list.map((x) => `1/${fmt(x)}`).join(' + ')}`;
    }
    steps.push('جمعت المقاومات بنفس طريقة التوصيل المذكورة في المسألة.');
  } else if (target === 'R' && k.rho !== undefined && k.L !== undefined && k.A !== undefined) {
    value = (k.rho * k.L) / k.A;
    law = 'مقاومة سلك'; formula = 'R = ρ L / A';
    subst = `R = ${fmt(k.rho)} × ${fmt(k.L)} ÷ ${fmt(k.A)}`;
    steps.push('استخدمت قانون المقاومية لأن المقاومية والطول ومساحة المقطع معطاة.');
  } else if (target === 'V') {
    if (k.I !== undefined && k.R !== undefined) { value = k.I * k.R; law = 'قانون أوم'; formula = 'V = I × R'; subst = `V = ${fmt(k.I)} × ${fmt(k.R)}`; }
    else if (k.P !== undefined && k.I !== undefined) { value = k.P / k.I; law = 'القدرة'; formula = 'V = P ÷ I'; subst = `V = ${fmt(k.P)} ÷ ${fmt(k.I)}`; }
    else if (k.Q !== undefined && k.C !== undefined) { value = k.Q / k.C; law = 'سعة المكثف'; formula = 'V = Q ÷ C'; subst = `V = ${fmt(k.Q)} ÷ ${fmt(k.C)}`; }
  } else if (target === 'I') {
    if (k.V !== undefined && k.R !== undefined) { value = k.V / k.R; law = 'قانون أوم'; formula = 'I = V ÷ R'; subst = `I = ${fmt(k.V)} ÷ ${fmt(k.R)}`; }
    else if (k.P !== undefined && k.V !== undefined) { value = k.P / k.V; law = 'القدرة'; formula = 'I = P ÷ V'; subst = `I = ${fmt(k.P)} ÷ ${fmt(k.V)}`; }
    else if (k.Q !== undefined && k.t !== undefined) { value = k.Q / k.t; law = 'شدة التيار'; formula = 'I = Q ÷ t'; subst = `I = ${fmt(k.Q)} ÷ ${fmt(k.t)}`; }
  } else if (target === 'R') {
    if (k.V !== undefined && k.I !== undefined) { value = k.V / k.I; law = 'قانون أوم'; formula = 'R = V ÷ I'; subst = `R = ${fmt(k.V)} ÷ ${fmt(k.I)}`; }
    else if (k.P !== undefined && k.I !== undefined) { value = k.P / (k.I * k.I); law = 'القدرة'; formula = 'R = P ÷ I²'; subst = `R = ${fmt(k.P)} ÷ ${fmt(k.I)}²`; }
    else if (k.P !== undefined && k.V !== undefined) { value = (k.V * k.V) / k.P; law = 'القدرة'; formula = 'R = V² ÷ P'; subst = `R = ${fmt(k.V)}² ÷ ${fmt(k.P)}`; }
  } else if (target === 'P') {
    if (k.V !== undefined && k.I !== undefined) { value = k.V * k.I; law = 'القدرة الكهربية'; formula = 'P = V × I'; subst = `P = ${fmt(k.V)} × ${fmt(k.I)}`; }
    else if (k.I !== undefined && k.R !== undefined) { value = k.I * k.I * k.R; law = 'القدرة الكهربية'; formula = 'P = I² × R'; subst = `P = ${fmt(k.I)}² × ${fmt(k.R)}`; }
    else if (k.V !== undefined && k.R !== undefined) { value = (k.V * k.V) / k.R; law = 'القدرة الكهربية'; formula = 'P = V² ÷ R'; subst = `P = ${fmt(k.V)}² ÷ ${fmt(k.R)}`; }
  } else if (target === 'E') {
    if (k.P !== undefined && k.t !== undefined) { value = k.P * k.t; law = 'الطاقة الكهربية'; formula = 'E = P × t'; subst = `E = ${fmt(k.P)} × ${fmt(k.t)}`; }
    else if (k.V !== undefined && k.I !== undefined && k.t !== undefined) { value = k.V * k.I * k.t; law = 'الطاقة الكهربية'; formula = 'E = V × I × t'; subst = `E = ${fmt(k.V)} × ${fmt(k.I)} × ${fmt(k.t)}`; }
    else if (k.Q !== undefined && k.V !== undefined) { value = k.Q * k.V; law = 'طاقة المكثف'; formula = 'E = Q × V'; subst = `E = ${fmt(k.Q)} × ${fmt(k.V)}`; }
  } else if (target === 'Q') {
    if (k.I !== undefined && k.t !== undefined) { value = k.I * k.t; law = 'كمية الشحنة'; formula = 'Q = I × t'; subst = `Q = ${fmt(k.I)} × ${fmt(k.t)}`; }
    else if (k.C !== undefined && k.V !== undefined) { value = k.C * k.V; law = 'شحنة المكثف'; formula = 'Q = C × V'; subst = `Q = ${fmt(k.C)} × ${fmt(k.V)}`; }
  } else if (target === 't') {
    if (k.Q !== undefined && k.I !== undefined) { value = k.Q / k.I; law = 'الزمن'; formula = 't = Q ÷ I'; subst = `t = ${fmt(k.Q)} ÷ ${fmt(k.I)}`; }
    else if (k.E !== undefined && k.P !== undefined) { value = k.E / k.P; law = 'الزمن'; formula = 't = E ÷ P'; subst = `t = ${fmt(k.E)} ÷ ${fmt(k.P)}`; }
  } else if (target === 'C') {
    if (k.Q !== undefined && k.V !== undefined) { value = k.Q / k.V; law = 'سعة المكثف'; formula = 'C = Q ÷ V'; subst = `C = ${fmt(k.Q)} ÷ ${fmt(k.V)}`; }
  }

  if (value === null || !isFinite(value)) {
    const have = Object.keys(k).map((x) => NAMES[x] || x).join('، ') || 'ولا كمية';
    return need(`السيرفر قرأ من المسألة: ${have}. ده مش كفاية لحساب ${NAMES[target] || target}. اكتب المعطيات بالوحدات (فولت، أمبير، أوم، وات، جول، كولوم، ثانية، فاراد).`);
  }

  if (Object.keys(multi).length) {
    for (const q of Object.keys(multi)) {
      if (!(target === 'R' && (series || parallel))) notes.push(`في أكثر من قيمة لـ${NAMES[q]} في المسألة، استخدمت الأولى. لو المقصود غير كده اكتب كل مقاومة لوحدها وقول توالي ولا توازي.`);
    }
  }

  const ISO = '\u2066', ISOE = '\u2069';
  steps.push(`طبّقت ${law}: ${ISO}${formula}${ISOE}`);
  steps.push(`عوّضت بالقيم: ${ISO}${subst}${ISOE}`);
  steps.push(`الناتج ${ISO}${fmt(value)} ${unit}${ISOE}`);

  return {
    ok: true,
    law, formula, substitution: subst,
    value: Math.round(value * 1e6) / 1e6,
    display: fmt(value),
    unit,
    target,
    targetName: NAMES[target],
    steps,
    notes,
    knowns: k
  };
}

module.exports = { solve, parse, normalize, NAMES, UNIT_OF, fmt };
