'use strict';

const FALLBACK_COLOR = '#6B7280';
const NEW_CAT_COLORS = ['#C2410C', '#B83280', '#4F7CAC', '#A16207', '#0E7490', '#6B7280'];
const DONE_ID = 'concluido';
const PRESETS = [
  { label: 'Azul (padrão)', color: '#0078D7' },
  { label: 'Vermelho', color: '#C8102E' },
  { label: 'Verde', color: '#2E7D32' },
  { label: 'Roxo', color: '#6B46C1' },
  { label: 'Laranja', color: '#C2410C' },
  { label: 'Grafite', color: '#3A3A3A' }
];
const DEFAULT_ACCENT = '#0078D7';
const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const CAT_DEFAULTS = [{ id: 'andamento', name: 'Em andamento', color: '#0078D7' }, { id: DONE_ID, name: 'Concluído', color: '#2E9E4F' }];

const state = {
  tab: 'board',
  projects: [],
  date: '',
  cats: CAT_DEFAULTS,
  viewDate: null,
  viewData: null,
  view: 'board',
  dateMenu: false,
  dateList: [],
  doneHist: [],
  confirmCat: null,
  settings: { opacity: 100, accent: DEFAULT_ACCENT, model: '', alwaysOnTop: false, openAtLogin: false, hasKey: false },
  dataDir: '',
  models: [],
  modelsMsg: '',
  adding: null,
  editing: null,
  confirmRemove: null,
  busy: false,
  msg: null,
  testMsg: null,
  keyMsg: null,
  drafts: { task: '', text: '', key: '', project: '', cat: '', catColor: '' }
};

const root = document.getElementById('root');

const ICON = {
  min: '<svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10"><rect x="1" y="7" width="8" height="2" fill="#1A1A1A"/></svg>',
  zoom: '<svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="#1A1A1A" stroke-width="1.4"><rect x="1.5" y="1.5" width="7" height="7"/></svg>',
  close: '<svg aria-hidden="true" width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="#1A1A1A" stroke-width="1.6"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg>',
  left: '<svg aria-hidden="true" width="7" height="9" viewBox="0 0 8 10" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 1.5L2.5 5L6 8.5"/></svg>',
  right: '<svg aria-hidden="true" width="7" height="9" viewBox="0 0 8 10" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 1.5L5.5 5L2 8.5"/></svg>',
  x: '<svg aria-hidden="true" width="8" height="8" viewBox="0 0 10 10" fill="none" stroke="#1A1A1A" stroke-width="1.8"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg>',
  plus: '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 1.5v9M1.5 6h9"/></svg>',
  grip: '<svg aria-hidden="true" width="8" height="12" viewBox="0 0 8 12" fill="currentColor"><circle cx="2" cy="2" r="1.1"/><circle cx="6" cy="2" r="1.1"/><circle cx="2" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="2" cy="10" r="1.1"/><circle cx="6" cy="10" r="1.1"/></svg>',
  chev: '<svg aria-hidden="true" width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="#1A1A1A" stroke-width="1.5"><path d="M1.5 3l2.5 2.5L6.5 3"/></svg>'
};

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function newCardId() {
  return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function luminance(hex) {
  const h = String(hex).replace('#', '');
  const v = [0, 2, 4].map((i) => {
    const c = parseInt(h.substr(i, 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}

function applyTheme() {
  const accent = state.settings.accent || DEFAULT_ACCENT;
  const L = luminance(accent);
  const text = 1.05 / (L + 0.05) >= (L + 0.05) / 0.06 ? '#FFFFFF' : '#1A1A1A';
  document.documentElement.style.setProperty('--accent', accent);
  document.documentElement.style.setProperty('--accent-text', text);
  const win = document.querySelector('.window');
  if (win) win.style.opacity = String(state.settings.opacity / 100);
}

function parseKey(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
}

function shortDate(key, withYear) {
  const d = parseKey(key);
  return WEEKDAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + (withYear ? ' ' + d.getFullYear() : '');
}

function dateLabel() {
  return shortDate(state.viewDate || state.date);
}

function statusInfo(key) {
  if (typeof key === 'string' && key.indexOf('raw:') === 0) return { id: key, name: key.slice(4), color: FALLBACK_COLOR, raw: true };
  return state.cats.find((c) => c.id === key) || state.cats.find((c) => c.id !== DONE_ID) || state.cats[0];
}

function isDone(key) {
  return key === DONE_ID && state.cats.some((c) => c.id === DONE_ID);
}

function firstOpenStatus() {
  const c = state.cats.find((x) => x.id !== DONE_ID) || state.cats[0];
  return c.id;
}

function viewing() {
  return !!(state.viewDate && state.viewData);
}

function doneCount() {
  let n = 0;
  state.projects.forEach((p) => p.cards.forEach((c) => { if (isDone(c.status)) n += 1; }));
  return n;
}

function saveBoard() {
  window.api.setBoard(state.projects);
}

function saveSettings(patch) {
  return window.api.setSettings(patch).then((r) => {
    if (r && r.ok) state.settings = Object.assign({}, state.settings, r.settings);
    return r;
  });
}

/* ---------- Telas ---------- */

function boardHtml(readonly) {
  const projects = readonly ? state.viewData.projects : state.projects;
  if (!projects.length) {
    return '<div class="empty">' + (readonly ? 'Nada registrado neste dia.' : 'Nenhum projeto. Adicione um em Ajustes.') + '</div>';
  }
  const last = projects.length - 1;
  const cols = projects
    .map((p, j) => {
      const visible = p.cards.filter((c) => readonly || !isDone(c.status));
      const cards = visible
        .map((c) => {
          const st = statusInfo(c.status);
          let chip;
          if (readonly) {
            chip = '<span class="chip"><span class="dot" style="background:' + st.color + '"></span><span class="chiptext">' + esc(st.name) + '</span></span>';
          } else {
            let options = state.cats.map((s2) => '<option value="' + esc(s2.id) + '"' + (s2.id === c.status ? ' selected' : '') + '>' + esc(s2.name) + '</option>').join('');
            if (st.raw) options = '<option value="' + esc(c.status) + '" selected>' + esc(st.name) + '</option>' + options;
            chip =
              '<span class="chip"><span class="dot" style="background:' + st.color + '"></span>' +
              '<select aria-label="Status da tarefa" data-act="status" data-j="' + j + '" data-c="' + esc(c.id) + '">' + options + '</select>' + ICON.chev + '</span>';
          }
          const grip = readonly ? '' : '<span class="grip" title="Arraste para reordenar" data-grip="' + esc(c.id) + '" data-j="' + j + '">' + ICON.grip + '</span>';
          const del = readonly ? '' : '<button type="button" class="sq" aria-label="Excluir tarefa" data-act="cardremove" data-j="' + j + '" data-c="' + esc(c.id) + '">' + ICON.x + '</button>';
          return (
            '<div class="card" data-card="' + esc(c.id) + '">' +
            '<div class="cardtop">' + grip + (!readonly && state.editing && state.editing.id === c.id
              ? '<textarea id="editInput" class="field slim cardedit" rows="2" aria-label="Editar tarefa" data-edit="1">' + esc(state.editing.text) + '</textarea>'
              : '<span class="cardtext' + (readonly ? '' : ' editable') + '"' + (readonly ? '' : ' title="Clique para editar" data-act="editopen" data-j="' + j + '" data-c="' + esc(c.id) + '"') + '>' + esc(c.text) + '</span>') + del + '</div>' + chip + '</div>'
          );
        })
        .join('');
      let tail = '';
      if (!visible.length && state.adding !== j) tail += '<div class="empty">Sem novidades</div>';
      if (!readonly) {
        if (state.adding === j) {
          tail +=
            '<div class="addbox"><input id="taskInput" class="field slim" type="text" aria-label="Nova tarefa" placeholder="Nova tarefa" value="' + esc(state.drafts.task) + '" data-input="task">' +
            '<div class="row"><button type="button" class="btn small" data-act="addconfirm" data-j="' + j + '">Adicionar</button>' +
            '<button type="button" class="btn small gray" data-act="addcancel">Cancelar</button></div></div>';
        } else {
          tail += '<button type="button" class="btn plus" aria-label="Adicionar tarefa em ' + esc(p.name) + '" data-act="addopen" data-j="' + j + '">' + ICON.plus + '</button>';
        }
      }
      const arrows = readonly
        ? ''
        : '<div class="arrows">' +
          '<button type="button" class="sq" aria-label="Mover ' + esc(p.name) + ' para a esquerda" data-act="move" data-j="' + j + '" data-dir="-1"' + (j === 0 ? ' disabled' : '') + '>' + ICON.left + '</button>' +
          '<button type="button" class="sq" aria-label="Mover ' + esc(p.name) + ' para a direita" data-act="move" data-j="' + j + '" data-dir="1"' + (j === last ? ' disabled' : '') + '>' + ICON.right + '</button>' +
          '</div>';
      return (
        '<div class="col"><div class="colhead"><span class="colname" title="' + esc(p.name) + '">' + esc(p.name) + '</span>' + arrows +
        '</div><div class="cards" data-col="' + j + '">' + cards + tail + '</div></div>'
      );
    })
    .join('');
  return '<div class="board">' + cols + '</div>';
}

function toolbarHtml() {
  if (viewing()) {
    const days = state.dateList.map((d) => d.date);
    const i = days.indexOf(state.viewDate);
    // dateList vem do mais novo para o mais antigo
    const older = i >= 0 && i < days.length - 1 ? days[i + 1] : null;
    const newer = i > 0 ? days[i - 1] : null;
    return (
      '<div class="toolbar"><div class="row"><span class="banner">Vendo ' + esc(shortDate(state.viewDate, true)) + ' (somente leitura)</span>' +
      '<button type="button" class="sq" aria-label="Dia anterior" data-act="dayview" data-date="' + (older || '') + '"' + (older ? '' : ' disabled') + '>' + ICON.left + '</button>' +
      '<button type="button" class="sq" aria-label="Dia seguinte" data-act="dayview" data-date="' + (newer || '') + '"' + (newer ? '' : ' disabled') + '>' + ICON.right + '</button></div>' +
      '<button type="button" class="btn small" data-act="daytoday">Voltar para hoje</button></div>'
    );
  }
  if (state.view === 'done') {
    return '<div class="toolbar"><span class="banner">Tarefas concluídas</span><button type="button" class="btn small" data-act="doneclose">Voltar ao quadro</button></div>';
  }
  return '<div class="toolbar"><span></span><button type="button" class="btn small gray" data-act="doneopen">Concluídos (' + doneCount() + ')</button></div>';
}

function doneHtml() {
  let html = '';
  const todayItems = [];
  state.projects.forEach((p, j) => p.cards.forEach((c) => { if (isDone(c.status)) todayItems.push({ p: p, j: j, c: c }); }));
  html += '<div class="dsec"><span class="label">Hoje, ' + esc(shortDate(state.date)) + '</span>';
  if (!todayItems.length) html += '<div class="empty">Nenhuma tarefa concluída hoje</div>';
  todayItems.forEach((it) => {
    html +=
      '<div class="donerow"><span class="dpro">' + esc(it.p.name) + '</span><span class="dtext">' + esc(it.c.text) + '</span>' +
      '<button type="button" class="btn small gray" data-act="reopen" data-j="' + it.j + '" data-c="' + esc(it.c.id) + '">Reabrir</button></div>';
  });
  html += '</div>';
  state.doneHist.forEach((d) => {
    html += '<div class="dsec"><span class="label">' + esc(shortDate(d.date, true)) + '</span>';
    d.items.forEach((it) => {
      html += '<div class="donerow"><span class="dpro">' + esc(it.project) + '</span><span class="dtext">' + esc(it.text) + '</span></div>';
    });
    html += '</div>';
  });
  return '<div class="donelist">' + html + '</div>';
}

function dateMenuHtml() {
  if (!state.dateMenu) return '';
  const items = state.dateList
    .map((d) => {
      const on = (state.viewDate || state.date) === d.date;
      const info = d.total ? d.total + (d.total === 1 ? ' tarefa' : ' tarefas') + (d.done ? ', ' + d.done + ' concluída' + (d.done === 1 ? '' : 's') : '') : 'vazio';
      return '<button type="button" class="dayitem' + (on ? ' on' : '') + '" data-act="dayview" data-date="' + esc(d.date) + '"><span>' + esc(shortDate(d.date, true)) + (d.date === state.date ? ' (hoje)' : '') + '</span><span class="dinfo">' + esc(info) + '</span></button>';
    })
    .join('');
  return '<div class="daymenu" role="menu">' + (items || '<div class="empty">Sem dias registrados</div>') + '</div>';
}

function logHtml() {
  let msg = '';
  if (state.busy) msg = '<span class="msg">Processando…</span>';
  else if (state.msg) {
    msg = '<span class="msg ' + (state.msg.kind === 'err' ? 'err' : 'ok') + '">' + esc(state.msg.text) + '</span>';
    if (state.msg.kind === 'ok') msg += ' <button type="button" class="linkbtn" data-act="tab" data-tab="board">Ver no quadro</button>';
  } else {
    msg = '<span class="hint">Escreva livremente. O projeto e o status são identificados pelo texto.</span>';
  }
  return (
    '<div class="log"><textarea id="logText" aria-label="O que foi feito hoje" data-input="text" placeholder="Hoje no projeto X eu fiz isso, no projeto Y eu fiz aquilo…"' + (state.busy ? ' readonly' : '') + '>' + esc(state.drafts.text) + '</textarea>' +
    '<div class="logfoot"><div>' + msg + '</div>' +
    '<button type="button" class="btn" data-act="submit"' + (state.busy ? ' disabled' : '') + '>' + (state.busy ? 'Processando…' : 'Salvar no quadro') + '</button></div></div>'
  );
}

function newCatColor() {
  if (state.drafts.catColor) return state.drafts.catColor;
  const used = state.cats.map((c) => c.color.toLowerCase());
  return NEW_CAT_COLORS.find((c) => used.indexOf(c.toLowerCase()) < 0) || FALLBACK_COLOR;
}

function settingsHtml() {
  const s = state.settings;
  const swatches = PRESETS.map((p) => {
    const on = p.color.toLowerCase() === String(s.accent).toLowerCase();
    return '<button type="button" class="swatch" aria-label="Usar cor ' + esc(p.label) + '" aria-pressed="' + on + '" data-act="swatch" data-color="' + p.color + '" style="background:' + p.color + ';outline:' + (on ? '2px solid #1A1A1A' : 'none') + '"></button>';
  }).join('');

  const projects = state.projects
    .map((p, j) => {
      const right =
        state.confirmRemove === j
          ? '<div class="row"><span class="hint">Remove também as tarefas</span>' +
            '<button type="button" class="btn small" data-act="projremove" data-j="' + j + '">Confirmar</button>' +
            '<button type="button" class="btn small gray" data-act="projcancel">Cancelar</button></div>'
          : '<button type="button" class="btn small gray" aria-label="Remover ' + esc(p.name) + '" data-act="projask" data-j="' + j + '">Remover</button>';
      return '<div class="projrow"><span>' + esc(p.name) + '</span>' + right + '</div>';
    })
    .join('');

  const catRows = state.cats
    .map((c) => {
      const isDoneCat = c.id === DONE_ID;
      const right = isDoneCat
        ? '<span class="hint">fixa</span>'
        : state.confirmCat === c.id
          ? '<div class="row"><span class="hint">Cards voltam para a primeira</span><button type="button" class="btn small" data-act="catremove" data-id="' + esc(c.id) + '">Confirmar</button><button type="button" class="btn small gray" data-act="catcancel">Cancelar</button></div>'
          : '<button type="button" class="btn small gray" aria-label="Remover ' + esc(c.name) + '" data-act="catask" data-id="' + esc(c.id) + '">Remover</button>';
      return (
        '<div class="projrow catrow"><input class="colorpick" type="color" aria-label="Cor de ' + esc(c.name) + '" value="' + esc(c.color) + '" data-act="catcolor" data-id="' + esc(c.id) + '">' +
        '<input class="field slim catname" type="text" aria-label="Nome da categoria" maxlength="40" value="' + esc(c.name) + '" data-act="catname" data-id="' + esc(c.id) + '">' + right + '</div>'
      );
    })
    .join('');

  const modelOptions = state.models
    .map((m) => '<option value="' + esc(m.id) + '">' + esc('US$ ' + m.inputPerM.toFixed(2) + ' entrada / US$ ' + m.outputPerM.toFixed(2) + ' saída por milhão') + '</option>')
    .join('');

  const keyPlaceholder = s.hasKey ? 'Chave salva. Digite para trocar.' : 'sk-or-v1-…';
  const testMsg = state.testMsg ? '<span class="msg ' + (state.testMsg.ok ? 'ok' : 'err') + '">' + esc(state.testMsg.text) + '</span>' : '';
  const keyMsg = state.keyMsg ? '<span class="msg ' + (state.keyMsg.ok ? 'ok' : 'err') + '">' + esc(state.keyMsg.text) + '</span>' : '';

  return (
    '<div class="settings">' +
    // Transparencia
    '<div class="sect"><div class="row between"><label class="label" for="opacity">Transparência da janela</label><span id="opacityLabel">' + s.opacity + '%</span></div>' +
    '<input id="opacity" class="range" type="range" min="40" max="100" step="1" value="' + s.opacity + '" data-act="opacity">' +
    '<span class="hint">Afeta a janela inteira: fundo, cards, textos e bordas.</span></div>' +
    // Cor
    '<div class="sect"><span class="label">Cor de destaque</span><div class="row">' + swatches +
    '<label class="hint" for="accentPick" style="margin-left:8px">Personalizada</label>' +
    '<input id="accentPick" class="colorpick" type="color" value="' + esc(s.accent) + '" data-act="accent">' +
    '<button type="button" class="btn small gray" data-act="accentreset">Padrão</button></div>' +
    '<span class="hint">O azul é o padrão. A cor vale para a barra de título, os botões e o botão "+".</span></div>' +
    // Comportamento
    '<div class="sect"><span class="label">Janela</span>' +
    '<label class="check"><input type="checkbox" data-act="ontop"' + (s.alwaysOnTop ? ' checked' : '') + '>Manter sempre por cima das outras janelas</label>' +
    '<label class="check"><input type="checkbox" data-act="login"' + (s.openAtLogin ? ' checked' : '') + '>Abrir quando o Mac iniciar</label>' +
    '<span class="hint">Sem a primeira opção, o painel respeita a ordem das janelas e fica atrás dos apps que você abrir.</span></div>' +
    // Chave
    '<div class="sect"><label class="label" for="keyInput">Chave de acesso do OpenRouter</label>' +
    '<input id="keyInput" class="field" type="password" autocomplete="off" placeholder="' + esc(keyPlaceholder) + '" value="' + esc(state.drafts.key) + '" data-input="key">' +
    '<div class="row"><button type="button" class="btn" data-act="keysave">Salvar chave</button>' +
    (s.hasKey ? '<button type="button" class="btn gray" data-act="keyremove">Remover chave</button>' : '') + keyMsg + '</div>' +
    '<span class="hint">Fica guardada com criptografia pelo Chaveiro do Mac, nunca em arquivo de texto.</span></div>' +
    // Modelo
    '<div class="sect"><label class="label" for="modelInput">Modelo</label>' +
    '<input id="modelInput" class="field" type="text" list="modelList" placeholder="nome do modelo no OpenRouter" value="' + esc(s.model) + '" data-act="model">' +
    '<datalist id="modelList">' + modelOptions + '</datalist>' +
    '<div class="row"><button type="button" class="btn gray" data-act="models">Listar modelos baratos</button>' +
    '<button type="button" class="btn" data-act="keytest">Testar conexão</button>' + testMsg + '</div>' +
    (state.modelsMsg ? '<span class="hint">' + esc(state.modelsMsg) + '</span>' : '') + '</div>' +
    // Categorias
    '<div class="sect"><span class="label">Categorias</span>' + catRows +
    '<div class="row"><input id="catColor" class="colorpick" type="color" aria-label="Cor da nova categoria" value="' + esc(newCatColor()) + '" data-input="catColor">' +
    '<input id="catInput" class="field slim" style="flex:1;width:auto" type="text" aria-label="Nome da nova categoria" placeholder="Nova categoria" value="' + esc(state.drafts.cat) + '" data-input="cat">' +
    '<button type="button" class="btn" data-act="catadd">Adicionar categoria</button></div>' +
    '<span class="hint">As categorias são usadas nos cards e a IA escolhe entre elas ao organizar o texto da aba Hoje. Cards concluídos saem do quadro e ficam em Concluídos.</span></div>' +
    // Projetos
    '<div class="sect"><span class="label">Projetos</span>' + projects +
    '<div class="row"><input id="projInput" class="field slim" style="flex:1;width:auto" type="text" aria-label="Nome do novo projeto" placeholder="Novo projeto" value="' + esc(state.drafts.project) + '" data-input="project">' +
    '<button type="button" class="btn" data-act="projadd">Adicionar projeto</button></div></div>' +
    // Dados
    '<div class="sect"><span class="label">Dados</span><span class="path">' + esc(state.dataDir) + '</span>' +
    '<div class="row"><button type="button" class="btn gray" data-act="folder">Abrir pasta</button></div>' +
    '<span class="hint">Um arquivo de texto por dia, com as tarefas agrupadas por projeto e status.</span></div>' +
    '</div>'
  );
}

function windowHtml() {
  const tab = (key, label) => '<button type="button" class="tab' + (state.tab === key ? ' on' : '') + '" data-act="tab" data-tab="' + key + '">' + label + '</button>';
  let body = '';
  if (state.tab === 'board') {
    const ro = viewing();
    body = toolbarHtml() + (!ro && state.view === 'done' ? doneHtml() : boardHtml(ro));
  } else if (state.tab === 'log') body = logHtml();
  else body = settingsHtml();
  return (
    '<div class="window">' +
    '<div class="titlebar">' +
    '<div class="wbtns"><button type="button" class="wbtn" aria-label="Fechar" data-act="close">' + ICON.close + '</button>' +
    '<button type="button" class="wbtn" aria-label="Minimizar" data-act="min">' + ICON.min + '</button>' +
    '<button type="button" class="wbtn" aria-label="Ampliar" data-act="zoom">' + ICON.zoom + '</button></div>' +
    '<div class="tleft"><span class="name">Projetos</span>' +
    '<button type="button" class="datebtn" aria-label="Ver outros dias" data-act="datemenu">' + esc(dateLabel()) + ' ' + ICON.chev.replace(/#1A1A1A/g, 'currentColor') + '</button></div></div>' +
    dateMenuHtml() +
    '<div class="tabs">' + tab('board', 'Quadro') + tab('log', 'Hoje') + tab('cfg', 'Ajustes') + '</div>' +
    '<div class="content">' + body + '</div></div>'
  );
}

function render() {
  // guarda as posicoes de rolagem para a tela nao "pular" a cada alteracao
  const scroll = {
    board: (root.querySelector('.board') || {}).scrollLeft || 0,
    settings: (root.querySelector('.settings') || {}).scrollTop || 0,
    cols: Array.prototype.map.call(root.querySelectorAll('.cards'), (el) => el.scrollTop)
  };
  root.innerHTML = windowHtml();
  const board = root.querySelector('.board');
  if (board) {
    board.scrollLeft = scroll.board;
    Array.prototype.forEach.call(root.querySelectorAll('.cards'), (el, i) => {
      el.scrollTop = scroll.cols[i] || 0;
    });
  }
  const settings = root.querySelector('.settings');
  if (settings) settings.scrollTop = scroll.settings;
  applyTheme();
  if (state.editing) {
    const ed = document.getElementById('editInput');
    if (ed) {
      ed.focus();
      ed.setSelectionRange(ed.value.length, ed.value.length);
      fitEdit(ed);
    }
  } else if (state.adding !== null) {
    const input = document.getElementById('taskInput');
    if (input) input.focus();
  }
}

/* ---------- Acoes ---------- */

function fitEdit(el) {
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 4 + 'px';
}

function openEdit(j, id) {
  const p = state.projects[j];
  const card = p && p.cards.find((c) => c.id === id);
  if (!card) return;
  state.adding = null;
  state.editing = { j: j, id: id, text: card.text };
  render();
}

// Grava a edicao do texto. Texto vazio mantem o texto antigo.
function finishEdit(save) {
  const ed = state.editing;
  if (!ed) return;
  state.editing = null;
  if (save) {
    const p = state.projects[ed.j];
    const card = p && p.cards.find((c) => c.id === ed.id);
    const text = ed.text.replace(/\s+/g, ' ').trim();
    if (card && text && text !== card.text) {
      card.text = text;
      saveBoard();
    }
  }
  render();
}

function moveProject(j, dir) {
  const to = j + dir;
  if (to < 0 || to >= state.projects.length) return;
  const list = state.projects.slice();
  const tmp = list[j];
  list[j] = list[to];
  list[to] = tmp;
  state.projects = list;
  saveBoard();
  render();
}

function confirmAdd(j) {
  const text = state.drafts.task.trim();
  const p = state.projects[j];
  if (!p || !text) return;
  p.cards.push({ id: newCardId(), text: text, status: firstOpenStatus() });
  state.adding = null;
  state.drafts.task = '';
  saveBoard();
  render();
}

function addProject() {
  const name = state.drafts.project.trim().replace(/[\[\]]/g, '');
  if (!name) return;
  const exists = state.projects.some((p) => p.name.toLowerCase() === name.toLowerCase());
  if (exists) return;
  state.projects.push({ name: name, cards: [] });
  state.drafts.project = '';
  saveBoard();
  render();
}

function removeProject(j) {
  state.projects.splice(j, 1);
  state.confirmRemove = null;
  if (state.adding !== null) state.adding = null;
  saveBoard();
  render();
}

async function openDateMenu() {
  if (state.dateMenu) {
    state.dateMenu = false;
    render();
    return;
  }
  const r = await window.api.listDays();
  const list = r && r.ok ? r.days.slice() : [];
  if (!list.some((d) => d.date === state.date)) {
    let total = 0;
    let done = 0;
    state.projects.forEach((p) => p.cards.forEach((c) => { total += 1; if (isDone(c.status)) done += 1; }));
    list.unshift({ date: state.date, total: total, done: done });
  }
  state.dateList = list;
  state.dateMenu = true;
  render();
}

async function viewDay(date) {
  state.dateMenu = false;
  if (!date) {
    render();
    return;
  }
  if (date === state.date) {
    state.viewDate = null;
    state.viewData = null;
    render();
    return;
  }
  const r = await window.api.getDay(date);
  if (r && r.ok) {
    state.viewDate = date;
    state.viewData = { projects: r.projects, original: r.original };
    state.tab = 'board';
    if (!state.dateList.some((d) => d.date === date) || state.dateList.length < 2) {
      const l = await window.api.listDays();
      if (l && l.ok) state.dateList = l.days;
    }
  }
  render();
}

function leaveHistory() {
  state.viewDate = null;
  state.viewData = null;
  state.dateMenu = false;
}

async function openDone() {
  const r = await window.api.listDone();
  state.doneHist = r && r.ok ? r.days : [];
  state.view = 'done';
  render();
}

// Reordena um card dentro do projeto. Cards concluidos (ocultos) mantem seus lugares.
function reorderCard(j, id, idx) {
  const p = state.projects[j];
  if (!p) return;
  const visibleIdx = [];
  p.cards.forEach((c, k) => { if (!isDone(c.status)) visibleIdx.push(k); });
  const visible = visibleIdx.map((k) => p.cards[k]);
  const from = visible.findIndex((c) => c.id === id);
  if (from < 0) return;
  const moved = visible.splice(from, 1)[0];
  const to = Math.max(0, Math.min(idx, visible.length));
  visible.splice(to, 0, moved);
  const next = p.cards.slice();
  visibleIdx.forEach((k, n) => { next[k] = visible[n]; });
  if (next.every((c, k) => c === p.cards[k])) return;
  p.cards = next;
  saveBoard();
}

async function applyCats(list) {
  const r = await window.api.setCategories(list);
  if (r && r.ok) {
    state.cats = r.categories;
    state.settings.categories = r.categories;
    state.projects = r.projects;
  }
  render();
}

function addCategory() {
  const name = state.drafts.cat.trim();
  if (!name) return;
  const color = newCatColor();
  state.drafts.cat = '';
  state.drafts.catColor = '';
  applyCats(state.cats.concat([{ id: '', name: name, color: color }]));
}

async function submitText() {
  const text = state.drafts.text.trim();
  if (!text) {
    state.msg = { kind: 'err', text: 'Escreva o que foi feito hoje.' };
    render();
    return;
  }
  state.busy = true;
  state.msg = null;
  render();
  const r = await window.api.processText(text);
  state.busy = false;
  if (r && r.ok) {
    state.projects = r.projects;
    state.drafts.text = '';
    let t = r.applied === 0 ? 'Nenhuma mudança no quadro.' : r.applied === 1 ? '1 atualização aplicada.' : r.applied + ' atualizações aplicadas.';
    if (r.unknown && r.unknown.length) t += ' Projeto não cadastrado: ' + r.unknown.join(', ') + '.';
    state.msg = { kind: 'ok', text: t };
  } else {
    state.msg = { kind: 'err', text: (r && r.error) || 'Falha ao processar o texto.' };
  }
  render();
}

async function loadModels() {
  state.modelsMsg = 'Carregando…';
  render();
  const r = await window.api.listModels();
  if (r && r.ok) {
    state.models = r.models;
    state.modelsMsg = r.models.length + ' modelos que aceitam resposta estruturada, do mais barato ao mais caro. Clique no campo para escolher.';
  } else {
    state.modelsMsg = (r && r.error) || 'Não foi possível carregar a lista.';
  }
  render();
}

async function saveKey() {
  const value = state.drafts.key.trim();
  if (!value) {
    state.keyMsg = { ok: false, text: 'Digite a chave primeiro.' };
    render();
    return;
  }
  const r = await window.api.setKey(value);
  if (r && r.ok) {
    state.settings.hasKey = r.hasKey;
    state.drafts.key = '';
    state.keyMsg = { ok: true, text: 'Chave salva.' };
  } else {
    state.keyMsg = { ok: false, text: (r && r.error) || 'Não foi possível salvar a chave.' };
  }
  render();
}

async function removeKey() {
  const r = await window.api.setKey('');
  if (r && r.ok) {
    state.settings.hasKey = false;
    state.keyMsg = { ok: true, text: 'Chave removida.' };
  }
  render();
}

async function testKey() {
  state.testMsg = { ok: true, text: 'Testando…' };
  render();
  const r = await window.api.testKey();
  state.testMsg = r && r.ok ? { ok: true, text: 'Conectado.' } : { ok: false, text: (r && r.error) || 'Falha na conexão.' };
  render();
}

/* ---------- Eventos ---------- */

root.addEventListener('click', (e) => {
  if (state.dateMenu && !e.target.closest('.daymenu') && !e.target.closest('[data-act=datemenu]')) {
    state.dateMenu = false;
    render();
  }
  const el = e.target.closest('[data-act]');
  if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT') return;
  const act = el.getAttribute('data-act');
  const j = Number(el.getAttribute('data-j'));
  switch (act) {
    case 'min': window.api.minimize(); break;
    case 'zoom': window.api.zoom(); break;
    case 'close': window.api.close(); break;
    case 'tab':
      state.tab = el.getAttribute('data-tab');
      state.dateMenu = false;
      if (state.tab !== 'board') leaveHistory();
      state.adding = null;
      state.confirmRemove = null;
      render();
      break;
    case 'move': moveProject(j, Number(el.getAttribute('data-dir'))); break;
    case 'addopen':
      state.adding = j;
      state.drafts.task = '';
      render();
      break;
    case 'addcancel':
      state.adding = null;
      state.drafts.task = '';
      render();
      break;
    case 'addconfirm': confirmAdd(j); break;
    case 'editopen': openEdit(j, el.getAttribute('data-c')); break;
    case 'cardremove': {
      const p = state.projects[j];
      if (p) {
        p.cards = p.cards.filter((c) => c.id !== el.getAttribute('data-c'));
        saveBoard();
        render();
      }
      break;
    }
    case 'submit': submitText(); break;
    case 'datemenu': openDateMenu(); break;
    case 'dayview': viewDay(el.getAttribute('data-date')); break;
    case 'daytoday': leaveHistory(); render(); break;
    case 'doneopen': openDone(); break;
    case 'doneclose':
      state.view = 'board';
      render();
      break;
    case 'reopen': {
      const p = state.projects[j];
      const card = p && p.cards.find((c) => c.id === el.getAttribute('data-c'));
      if (card) {
        card.status = firstOpenStatus();
        saveBoard();
        render();
      }
      break;
    }
    case 'catadd': addCategory(); break;
    case 'catask':
      state.confirmCat = el.getAttribute('data-id');
      render();
      break;
    case 'catcancel':
      state.confirmCat = null;
      render();
      break;
    case 'catremove':
      state.confirmCat = null;
      applyCats(state.cats.filter((c) => c.id !== el.getAttribute('data-id')));
      break;
    case 'swatch':
      saveSettings({ accent: el.getAttribute('data-color') }).then(render);
      state.settings.accent = el.getAttribute('data-color');
      applyTheme();
      break;
    case 'accentreset':
      state.settings.accent = DEFAULT_ACCENT;
      applyTheme();
      saveSettings({ accent: DEFAULT_ACCENT }).then(render);
      break;
    case 'keysave': saveKey(); break;
    case 'keyremove': removeKey(); break;
    case 'keytest': testKey(); break;
    case 'models': loadModels(); break;
    case 'projask':
      state.confirmRemove = j;
      render();
      break;
    case 'projcancel':
      state.confirmRemove = null;
      render();
      break;
    case 'projremove': removeProject(j); break;
    case 'projadd': addProject(); break;
    case 'folder': window.api.openFolder(); break;
    default: break;
  }
});

root.addEventListener('change', (e) => {
  const el = e.target;
  const act = el.getAttribute && el.getAttribute('data-act');
  if (!act) return;
  if (act === 'status') {
    const p = state.projects[Number(el.getAttribute('data-j'))];
    const card = p && p.cards.find((c) => c.id === el.getAttribute('data-c'));
    if (card) {
      card.status = el.value;
      saveBoard();
      render();
    }
  } else if (act === 'catname' || act === 'catcolor') {
    const id = el.getAttribute('data-id');
    const next = state.cats.map((c) => {
      if (c.id !== id) return c;
      if (act === 'catcolor') return { id: c.id, name: c.name, color: el.value };
      const name = el.value.trim();
      return { id: c.id, name: name || c.name, color: c.color };
    });
    applyCats(next);
  } else if (act === 'opacity') {
    saveSettings({ opacity: Number(el.value) });
  } else if (act === 'accent') {
    saveSettings({ accent: el.value }).then(render);
  } else if (act === 'ontop') {
    saveSettings({ alwaysOnTop: el.checked });
  } else if (act === 'login') {
    saveSettings({ openAtLogin: el.checked });
  } else if (act === 'model') {
    saveSettings({ model: el.value });
  }
});

root.addEventListener('input', (e) => {
  const el = e.target;
  if (el.getAttribute && el.getAttribute('data-edit') && state.editing) {
    state.editing.text = el.value;
    fitEdit(el);
    return;
  }
  const field = el.getAttribute && el.getAttribute('data-input');
  if (field) {
    state.drafts[field] = el.value;
    return;
  }
  const act = el.getAttribute && el.getAttribute('data-act');
  if (act === 'opacity') {
    state.settings.opacity = Number(el.value);
    const label = document.getElementById('opacityLabel');
    if (label) label.textContent = el.value + '%';
    applyTheme();
  } else if (act === 'accent') {
    state.settings.accent = el.value;
    applyTheme();
  }
});

root.addEventListener('keydown', (e) => {
  const el = e.target;
  if (el.getAttribute && el.getAttribute('data-edit')) {
    if (e.key === 'Enter') {
      e.preventDefault();
      finishEdit(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      finishEdit(false);
    }
    return;
  }
  const field = el.getAttribute && el.getAttribute('data-input');
  if (!field) return;
  if (e.key === 'Enter' && field !== 'text') {
    e.preventDefault();
    if (field === 'task' && state.adding !== null) confirmAdd(state.adding);
    else if (field === 'project') addProject();
    else if (field === 'cat') addCategory();
    else if (field === 'key') saveKey();
  } else if (e.key === 'Escape' && field === 'task') {
    state.adding = null;
    state.drafts.task = '';
    render();
  }
});

// Clicar fora do campo grava a edicao.
root.addEventListener('focusout', (e) => {
  if (e.target.getAttribute && e.target.getAttribute('data-edit') && state.editing) {
    setTimeout(() => finishEdit(true), 0);
  }
});

/* ---------- Arrastar cards ---------- */

let drag = null;

function clearDropMarks() {
  Array.prototype.forEach.call(root.querySelectorAll('.drop-before, .drop-after'), (el) => el.classList.remove('drop-before', 'drop-after'));
}

root.addEventListener('mousedown', (e) => {
  const g = e.target.closest && e.target.closest('[data-grip]');
  if (!g || e.button !== 0) return;
  const cardEl = g.closest('.card');
  const colEl = cardEl && cardEl.closest('.cards');
  if (!cardEl || !colEl) return;
  drag = { id: g.getAttribute('data-grip'), j: Number(g.getAttribute('data-j')), cardEl: cardEl, colEl: colEl, startY: e.clientY, active: false, idx: null };
  e.preventDefault();
});

document.addEventListener('mousemove', (e) => {
  if (!drag) return;
  if (!drag.active) {
    if (Math.abs(e.clientY - drag.startY) < 4) return;
    drag.active = true;
    drag.cardEl.classList.add('dragging');
    document.body.classList.add('dragmode');
  }
  const r = drag.colEl.getBoundingClientRect();
  if (e.clientY < r.top + 24) drag.colEl.scrollTop -= 12;
  else if (e.clientY > r.bottom - 24) drag.colEl.scrollTop += 12;
  const others = Array.prototype.filter.call(drag.colEl.querySelectorAll('.card'), (c) => c !== drag.cardEl);
  let idx = others.length;
  for (let i = 0; i < others.length; i += 1) {
    const b = others[i].getBoundingClientRect();
    if (e.clientY < b.top + b.height / 2) {
      idx = i;
      break;
    }
  }
  drag.idx = idx;
  clearDropMarks();
  if (others.length) {
    if (idx < others.length) others[idx].classList.add('drop-before');
    else others[others.length - 1].classList.add('drop-after');
  }
});

document.addEventListener('mouseup', () => {
  if (!drag) return;
  const d = drag;
  drag = null;
  document.body.classList.remove('dragmode');
  if (d.active && d.idx !== null) {
    reorderCard(d.j, d.id, d.idx);
  }
  render();
});

/* ---------- Inicio ---------- */

window.api.onBoardUpdated((payload) => {
  if (drag) return;
  state.editing = null;
  state.projects = payload.projects;
  state.date = payload.date;
  state.view = 'board';
  leaveHistory();
  render();
});

window.api.init().then((data) => {
  state.projects = data.projects;
  state.date = data.date;
  state.settings = Object.assign(state.settings, data.settings);
  state.cats = data.settings.categories || state.cats;
  state.dataDir = data.dataDir;
  render();
});
