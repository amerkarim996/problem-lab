const API = 'https://api.github.com';
const OWNER = process.env.GH_OWNER || 'amerkarim996';
const REPO = process.env.GH_REPO || 'problem-lab-data';
const TOKEN = process.env.GH_TOKEN;

function headers(extra) {
  return Object.assign({
    Authorization: `token ${TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'problem-lab'
  }, extra || {});
}

async function gh(path, opts) {
  const r = await fetch(`${API}${path}`, Object.assign({ headers: headers() }, opts || {}));
  if (r.status === 404) return null;
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`github ${r.status}: ${t.slice(0, 200)}`);
  }
  return r.json();
}

async function getFile(path) {
  const d = await gh(`/repos/${OWNER}/${REPO}/contents/${path}`);
  if (!d) return null;
  const text = Buffer.from(d.content, 'base64').toString('utf8');
  return { sha: d.sha, data: JSON.parse(text) };
}

async function putFile(path, obj, sha, message) {
  const body = {
    message: message || `update ${path}`,
    content: Buffer.from(JSON.stringify(obj)).toString('base64')
  };
  if (sha) body.sha = sha;
  const d = await gh(`/repos/${OWNER}/${REPO}/contents/${path}`, {
    method: 'PUT',
    body: JSON.stringify(body)
  });
  return d;
}

async function readIndex() {
  const f = await getFile('index.json');
  if (!f) return { sha: null, index: { problems: [], updated: new Date().toISOString() } };
  return { sha: f.sha, index: f.data };
}

async function saveProblem(record) {
  await putFile(`problems/${record.id}.json`, record, null, `problem ${record.id}`);
  let saved = false;
  for (let attempt = 0; attempt < 3 && !saved; attempt++) {
    const { sha, index } = await readIndex();
    index.problems = index.problems || [];
    if (!index.problems.some((p) => p.id === record.id)) {
      index.problems.push({
        id: record.id,
        title: record.title,
        chapter: record.chapter,
        law: record.law,
        answer: record.answer,
        views: 0,
        created: record.created
      });
    }
    index.updated = new Date().toISOString();
    try {
      await putFile('index.json', index, sha, `index + ${record.id}`);
      saved = true;
    } catch (e) {
      await new Promise((r) => setTimeout(r, 200 + attempt * 300));
    }
  }
  return saved;
}

async function getProblem(id) {
  const f = await getFile(`problems/${id}.json`);
  return f ? f.data : null;
}

async function bumpView(id) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const { sha, index } = await readIndex();
    const row = (index.problems || []).find((p) => p.id === id);
    if (!row) return false;
    row.views = (row.views || 0) + 1;
    index.updated = new Date().toISOString();
    try {
      await putFile('index.json', index, sha, `view ${id}`);
      return row.views;
    } catch (e) {
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  return false;
}

async function listProblems() {
  const { index } = await readIndex();
  return index.problems || [];
}

module.exports = { saveProblem, getProblem, bumpView, listProblems };
