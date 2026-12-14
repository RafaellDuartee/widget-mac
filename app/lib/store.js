'use strict';
// Logica pura (sem Electron): formato dos arquivos diarios, carregamento,
// regras de virada de dia, fusao das respostas da IA e montagem do prompt.

const fs = require('fs');
const path = require('path');

const DONE_ID = 'concluido';
const DEFAULT_CATEGORIES = [
  { id: 'andamento', name: 'Em andamento', color: '#0078D7', aliases: ['andamento', 'in progress', 'trabalhando'] },
  { id: 'bloqueado', name: 'Bloqueado', color: '#E81123', aliases: ['blocked'] },
  { id: 'aguardando', name: 'Aguardando', color: '#D98200', aliases: ['esperando'] },
  { id: 'freelancer', name: 'Com o freelancer', color: '#8E5BD9', aliases: ['freelancer'] },
  { id: 'estagiario', name: 'Com o estagiário', color: '#0B8F86', aliases: ['estagiário', 'intern'] },
  { id: DONE_ID, name: 'Concluído', color: '#2E9E4F', aliases: ['done', 'feito', 'finalizado'] }
];
const STATUS_KEYS = DEFAULT_CATEGORIES.map((c) => c.id);
const AUTO_COLORS = ['#C2410C', '#B83280', '#4F7CAC', '#A16207', '#0E7490', '#6B7280'];
const DEFAULT_PROJECTS = ['PhData', 'Sparklight', 'Axonify', 'ExxonMobil', 'Wind Creek'];
const ORIGINAL_MARKER = 'Texto original:';

let idCounter = 1;
function newId() {
  idCounter += 1;
  return 'c' + Date.now().toString(36) + idCounter.toString(36);
}

let catCounter = 1;
function newCatId() {
  catCounter += 1;
  return 'k' + Date.now().toString(36) + catCounter.toString(36);
}

function fold(s) {
  return String(s == null ? '' : s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

function normalizeStatus(value) {
  const t = fold(value).replace(/[^a-z ]/g, '').trim();
  if (!t) return null;
  if (t.startsWith('conclu') || t === 'done' || t === 'feito' || t === 'finalizado') return 'concluido';
  if (t.startsWith('bloque') || t === 'blocked') return 'bloqueado';
  if (t.startsWith('freela')) return 'freelancer';
  if (t.startsWith('estagi') || t === 'intern') return 'estagiario';
  if (t === 'em andamento' || t.startsWith('andamento') || t === 'in progress' || t === 'trabalhando') return 'andamento';
  return null;
}

function nameKey(s) {
  return fold(s).replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
}

function copyCategories(list) {
  return (list || DEFAULT_CATEGORIES).map((c) => ({ id: c.id, name: c.name, color: c.color, aliases: (c.aliases || []).slice() }));
}

function isDoneCat(cat) {
  return !!cat && cat.id === DONE_ID;
}

// Converte um texto (id, nome, apelido antigo) no id de uma categoria. Devolve null se nao achar.
function resolveStatus(value, cats) {
  const list = cats || DEFAULT_CATEGORIES;
  const raw = String(value == null ? '' : value).trim();
  if (!raw) return null;
  const byId = list.find((c) => c.id === raw);
  if (byId) return byId.id;
  const k = nameKey(raw);
  if (!k) return null;
  const byName = list.find((c) => nameKey(c.name) === k);
  if (byName) return byName.id;
  const byAlias = list.find((c) => (c.aliases || []).some((a) => nameKey(a) === k));
  if (byAlias) return byAlias.id;
  const legacy = normalizeStatus(raw);
  if (legacy && list.some((c) => c.id === legacy)) return legacy;
  return null;
}

function isDoneStatus(status, cats) {
  const list = cats || DEFAULT_CATEGORIES;
  return list.some((c) => c.id === status && isDoneCat(c));
}

function statusLabel(status, cats) {
  const list = cats || DEFAULT_CATEGORIES;
  if (typeof status === 'string' && status.indexOf('raw:') === 0) return status.slice(4);
  const c = list.find((x) => x.id === status) || list[0];
  return c.name.toLowerCase();
}

function defaultStatus(cats) {
  const list = cats || DEFAULT_CATEGORIES;
  const c = list.find((x) => !isDoneCat(x)) || list[0];
  return c.id;
}

function pickColor(cats) {
  const used = new Set((cats || []).map((c) => String(c.color).toLowerCase()));
  return AUTO_COLORS.find((c) => !used.has(c.toLowerCase())) || '#6B7280';
}

// Valida a lista de categorias. prev serve para guardar o nome antigo como apelido ao renomear.
function sanitizeCategories(input, prev) {
  if (!Array.isArray(input)) return null;
  const out = [];
  const ids = new Set();
  const names = new Set();
  input.forEach((c) => {
    if (!c || typeof c !== 'object') return;
    const name = cleanText(c.name).replace(/[\[\]|]/g, '').trim().slice(0, 40);
    const key = nameKey(name);
    if (!name || !key || names.has(key)) return;
    let id = typeof c.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(c.id) && !ids.has(c.id) ? c.id : newCatId();
    ids.add(id);
    names.add(key);
    const color = typeof c.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.color) ? c.color : '#6B7280';
    const before = (prev || []).find((p) => p.id === id);
    let aliases = before ? before.aliases.slice() : Array.isArray(c.aliases) ? c.aliases.filter((a) => typeof a === 'string').slice(0, 10) : [];
    if (before && nameKey(before.name) !== key) aliases.push(before.name);
    aliases = aliases.map((a) => cleanText(a).slice(0, 40)).filter((a, i, arr) => a && nameKey(a) !== key && arr.findIndex((x) => nameKey(x) === nameKey(a)) === i).slice(0, 12);
    out.push({ id: id, name: name, color: color, aliases: aliases });
  });
  if (!out.some((c) => c.id === DONE_ID)) {
    const def = DEFAULT_CATEGORIES.find((c) => c.id === DONE_ID);
    const d = { id: def.id, name: def.name, color: def.color, aliases: def.aliases.slice() };
    if (names.has(nameKey(d.name))) d.name = 'Concluído (padrão)';
    out.push(d);
  }
  if (out.every((c) => c.id === DONE_ID)) {
    const first = DEFAULT_CATEGORIES[0];
    out.unshift({ id: first.id, name: first.name, color: first.color, aliases: first.aliases.slice() });
  }
  return out;
}

// Cards cujo status nao existe nas categorias (rotulo desconhecido no arquivo) viram categorias novas.
function adoptUnknown(projects, cats) {
  const list = copyCategories(cats);
  const made = {};
  let added = 0;
  const next = projects.map((p) => ({
    name: p.name,
    cards: p.cards.map((c) => {
      if (typeof c.status !== 'string' || c.status.indexOf('raw:') !== 0) return c;
      const label = c.status.slice(4);
      const k = nameKey(label);
      if (!k) return { id: c.id, text: c.text, status: defaultStatus(list) };
      if (!made[k]) {
        const name = label.charAt(0).toUpperCase() + label.slice(1);
        made[k] = { id: newCatId(), name: name.slice(0, 40), color: pickColor(list), aliases: [] };
        list.push(made[k]);
        added += 1;
      }
      return { id: c.id, text: c.text, status: made[k].id };
    })
  }));
  return { projects: next, categories: list, added: added };
}

function dateKey(d) {
  const dt = d || new Date();
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function cleanText(s) {
  return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 300);
}

function emptyBoard(names) {
  return (names || DEFAULT_PROJECTS).map((name) => ({ name: name, cards: [] }));
}

function serializeDay(day, cats) {
  const out = [];
  out.push('Dia: ' + day.date);
  out.push('');
  day.projects.forEach((p) => {
    out.push('[' + p.name + ']');
    p.cards.forEach((c) => {
      out.push('- ' + cleanText(c.text) + ' | ' + statusLabel(c.status, cats));
    });
    out.push('');
  });
  const original = String(day.original || '').trim();
  if (original) {
    out.push(ORIGINAL_MARKER);
    out.push(original);
    out.push('');
  }
  return out.join('\n');
}

function parseDay(text, cats) {
  const lines = String(text || '').split(/\r?\n/);
  const res = { date: null, projects: [], original: '' };
  let current = null;
  let i = 0;
  for (; i < lines.length; i += 1) {
    const raw = lines[i];
    const line = raw.trim();
    if (line === ORIGINAL_MARKER) {
      res.original = lines.slice(i + 1).join('\n').trim();
      break;
    }
    if (!line) continue;
    const dm = /^Dia:\s*(\d{4}-\d{2}-\d{2})$/.exec(line);
    if (dm) {
      res.date = dm[1];
      continue;
    }
    const sm = /^\[(.+)\]$/.exec(line);
    if (sm) {
      current = { name: sm[1].trim(), cards: [] };
      res.projects.push(current);
      continue;
    }
    const bm = /^-\s+(.*)$/.exec(line);
    if (bm && current) {
      const body = bm[1];
      const cut = body.lastIndexOf(' | ');
      let textPart = body;
      let status = defaultStatus(cats);
      if (cut >= 0) {
        const label = body.slice(cut + 3).trim();
        const st = resolveStatus(label, cats);
        if (st) {
          textPart = body.slice(0, cut);
          status = st;
        } else if (label && label.length <= 40) {
          textPart = body.slice(0, cut);
          status = 'raw:' + label;
        }
      }
      textPart = cleanText(textPart);
      if (textPart) current.cards.push({ id: newId(), text: textPart, status: status });
    }
  }
  return res;
}

function listDays(dir) {
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.txt$/.test(f))
      .map((f) => f.slice(0, 10))
      .sort();
  } catch (e) {
    return [];
  }
}

// Carrega o estado atual. Se o ultimo arquivo e de outro dia, as tarefas em
// aberto continuam e as concluidas saem do quadro.
function carryOver(projects, cats) {
  return projects.map((p) => ({
    name: p.name,
    cards: p.cards.filter((c) => !isDoneStatus(c.status, cats)).map((c) => ({ id: newId(), text: c.text, status: c.status }))
  }));
}

function loadCurrent(dir, today, cats) {
  const days = listDays(dir);
  if (!days.length) return { date: today, projects: emptyBoard(), original: '' };
  const last = days[days.length - 1];
  let parsed;
  try {
    parsed = parseDay(fs.readFileSync(path.join(dir, last + '.txt'), 'utf8'), cats);
  } catch (e) {
    return { date: today, projects: emptyBoard(), original: '' };
  }
  if (!parsed.projects.length) parsed.projects = emptyBoard();
  if (last === today) return { date: today, projects: parsed.projects, original: parsed.original };
  return { date: today, projects: carryOver(parsed.projects, cats), original: '' };
}

const backedUp = new Set();
function saveDay(dir, day, cats) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, day.date + '.txt');
  // Na primeira gravacao de cada arquivo existente, guarda uma copia de seguranca.
  if (!backedUp.has(file)) {
    backedUp.add(file);
    try {
      if (fs.existsSync(file)) {
        const bdir = path.join(dir, '.backup');
        fs.mkdirSync(bdir, { recursive: true });
        fs.copyFileSync(file, path.join(bdir, day.date + '-' + Date.now() + '.txt'));
      }
    } catch (e) {
      /* a copia e apenas uma seguranca extra */
    }
  }
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, serializeDay(day, cats), 'utf8');
  fs.renameSync(tmp, file);
  return file;
}

function appendOriginal(original, text, now) {
  const d = now || new Date();
  const stamp = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const block = '[' + stamp + '] ' + String(text).trim();
  const base = String(original || '').trim();
  return base ? base + '\n\n' + block : block;
}

function sanitizeBoard(input, cats) {
  if (!Array.isArray(input)) return null;
  const seen = new Set();
  const out = [];
  for (const p of input) {
    if (!p || typeof p.name !== 'string') continue;
    const name = cleanText(p.name).replace(/[\[\]]/g, '');
    if (!name || seen.has(fold(name))) continue;
    seen.add(fold(name));
    const cards = [];
    (Array.isArray(p.cards) ? p.cards : []).forEach((c) => {
      if (!c) return;
      const text = cleanText(c.text);
      if (!text) return;
      let status = defaultStatus(cats);
      if (typeof c.status === 'string' && c.status.indexOf('raw:') === 0) status = c.status.slice(0, 64);
      else if ((cats || DEFAULT_CATEGORIES).some((k) => k.id === c.status)) status = c.status;
      else status = resolveStatus(c.status, cats) || status;
      cards.push({ id: typeof c.id === 'string' && c.id ? c.id : newId(), text: text, status: status });
    });
    out.push({ name: name, cards: cards });
  }
  return out;
}

// Aplica as mudancas devolvidas pela IA sem nunca apagar cards.
function applyChanges(projects, changes, cats) {
  const next = projects.map((p) => ({ name: p.name, cards: p.cards.map((c) => ({ id: c.id, text: c.text, status: c.status })) }));
  const unknown = [];
  let applied = 0;
  (changes || []).forEach((ch) => {
    const proj = next.find((p) => fold(p.name) === fold(ch.project));
    if (!proj) {
      const n = cleanText(ch.project);
      if (n && unknown.indexOf(n) < 0) unknown.push(n);
      return;
    }
    const status = resolveStatus(ch.status, cats);
    const text = cleanText(ch.text);
    let card = null;
    if (ch.id) card = proj.cards.find((c) => c.id === ch.id) || null;
    if (!card && text) card = proj.cards.find((c) => !isDoneStatus(c.status, cats) && fold(c.text) === fold(text)) || null;
    if (card) {
      let changed = false;
      if (status && card.status !== status) {
        card.status = status;
        changed = true;
      }
      if (text && ch.id && fold(card.text) !== fold(text)) {
        card.text = text;
        changed = true;
      }
      if (changed) applied += 1;
      return;
    }
    if (!text) return;
    proj.cards.push({ id: newId(), text: text, status: status || defaultStatus(cats) });
    applied += 1;
  });
  return { projects: next, applied: applied, unknown: unknown };
}

function extractJson(content) {
  let s = String(content || '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('A IA não devolveu um JSON válido.');
  return JSON.parse(s.slice(a, b + 1));
}

function parseAiChanges(content) {
  const obj = extractJson(content);
  const list = Array.isArray(obj.changes) ? obj.changes : [];
  return list
    .filter((c) => c && typeof c === 'object' && typeof c.project === 'string')
    .map((c) => ({
      project: c.project,
      id: typeof c.id === 'string' && c.id && c.id !== 'null' ? c.id : null,
      text: typeof c.text === 'string' ? c.text : '',
      status: c.status
    }));
}

const CATEGORY_HINTS = {
  andamento: 'em progresso (padrão quando nada indica outra coisa)',
  bloqueado: 'travado por um impedimento, sem acesso ou dependência que impede de avançar',
  aguardando: 'esperando um retorno, resposta, aprovação ou entrega de outra pessoa ou equipe',
  freelancer: 'o freelancer assumiu a tarefa',
  estagiario: 'o estagiário assumiu a tarefa',
  concluido: 'terminou, entregou ou finalizou'
};

function buildMessages(projects, text, today, cats) {
  const list = cats || DEFAULT_CATEGORIES;
  const catLines = list.map((c) => '- ' + c.id + ': ' + c.name + (CATEGORY_HINTS[c.id] ? ' (' + CATEGORY_HINTS[c.id] + ')' : ''));
  const system = [
    'Você organiza o quadro de status de projetos de uma pessoa. Ela escreve um texto livre em português sobre o que fez hoje em cada projeto.',
    'Você recebe o quadro atual (projetos com tarefas em aberto, cada tarefa com id e status) e o texto de hoje.',
    'Devolva SOMENTE um JSON no formato {"changes":[{"project":"nome","id":"id ou null","text":"tarefa","status":"id da categoria"}]}.',
    'Categorias disponíveis (use exatamente o id no campo status):',
    catLines.join('\n'),
    'Regras:',
    '- Inclua apenas tarefas novas ou que mudaram de status. Não repita o que não mudou.',
    '- Use o nome exato do projeto como aparece no quadro. Se o texto citar um projeto que não está no quadro, use o nome citado mesmo assim.',
    '- Se o texto se refere a uma tarefa que já existe no quadro, devolva o id dela e o novo status. Para tarefa nova, id deve ser null.',
    '- text deve ser curto (3 a 8 palavras), em português, descrevendo a tarefa. Não inclua o nome da pessoa que a executa.',
    '- Escolha a categoria que melhor descreve a situação da tarefa segundo o texto. Sem indicação clara, use ' + defaultStatus(list) + '.',
    '- Frases como "sem novidades" não geram mudança. Nunca remova tarefas.',
    '- Se nada mudou, devolva {"changes":[]}.'
  ].join('\n');
  const board = projects.map((p) => ({
    name: p.name,
    tasks: p.cards.filter((c) => !isDoneStatus(c.status, list)).map((c) => ({ id: c.id, text: c.text, status: c.status }))
  }));
  const user = 'Data: ' + today + '\nQuadro atual:\n' + JSON.stringify(board) + '\n\nTexto de hoje:\n' + text.trim();
  return [
    { role: 'system', content: system },
    { role: 'user', content: user }
  ];
}

// Lista de modelos baratos do OpenRouter que aceitam saida estruturada.
function pickModels(apiJson, limit) {
  const data = apiJson && Array.isArray(apiJson.data) ? apiJson.data : [];
  const out = [];
  data.forEach((m) => {
    if (!m || typeof m.id !== 'string' || !m.pricing) return;
    const params = Array.isArray(m.supported_parameters) ? m.supported_parameters : [];
    if (params.indexOf('response_format') < 0 && params.indexOf('structured_outputs') < 0) return;
    const pin = Number(m.pricing.prompt);
    const pout = Number(m.pricing.completion);
    if (!isFinite(pin) || !isFinite(pout) || pin < 0 || pout < 0) return;
    out.push({ id: m.id, name: m.name || m.id, inputPerM: pin * 1e6, outputPerM: pout * 1e6 });
  });
  out.sort((a, b) => a.inputPerM + a.outputPerM - (b.inputPerM + b.outputPerM) || a.id.localeCompare(b.id));
  return out.slice(0, limit || 60);
}

module.exports = {
  STATUS_KEYS,
  DONE_ID,
  DEFAULT_CATEGORIES,
  copyCategories,
  resolveStatus,
  isDoneStatus,
  statusLabel,
  defaultStatus,
  pickColor,
  sanitizeCategories,
  adoptUnknown,
  DEFAULT_PROJECTS,
  newId,
  fold,
  normalizeStatus,
  dateKey,
  cleanText,
  emptyBoard,
  serializeDay,
  parseDay,
  listDays,
  carryOver,
  loadCurrent,
  saveDay,
  appendOriginal,
  sanitizeBoard,
  applyChanges,
  extractJson,
  parseAiChanges,
  buildMessages,
  pickModels
};
