'use strict';

const { app, BrowserWindow, ipcMain, Menu, safeStorage, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const store = require('./lib/store');
const openrouter = require('./lib/openrouter');

const DATA_DIR = path.join(app.getPath('documents'), 'Status dos Projetos');
const SETTINGS_FILE = path.join(app.getPath('userData'), 'settings.json');

// Widget da mesa (WidgetKit). O widget roda isolado (sandbox) e so le um retrato
// do quadro: este arquivo, que o app regrava a cada mudanca.
const WIDGET_ID = 'com.rafael.painelprojetos.widget';
const WIDGET_FILE = path.join(app.getPath('userData'), 'widget.json');
const WIDGET_LOG = path.join(app.getPath('userData'), 'widget-reload.log');
const WIDGET_CONTAINER_DATA = path.join(os.homedir(), 'Library', 'Containers', WIDGET_ID, 'Data');

const DEFAULT_SETTINGS = {
  opacity: 100,
  accent: '#0078D7',
  model: '',
  alwaysOnTop: false,
  openAtLogin: false,
  bounds: null,
  apiKeyEnc: null,
  categories: null
};

let settings = Object.assign({}, DEFAULT_SETTINGS);
let categories = store.copyCategories();
let board = null; // { date, projects, original }
let win = null;

function loadSettings() {
  try {
    const raw = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    settings = Object.assign({}, DEFAULT_SETTINGS, raw);
  } catch (e) {
    settings = Object.assign({}, DEFAULT_SETTINGS);
  }
  // Categorias: quem ja usa o app (sem categorias salvas) recebe as padrao.
  categories = store.sanitizeCategories(settings.categories || store.copyCategories(), settings.categories || null) || store.copyCategories();
  settings.categories = categories;
}

function saveSettings() {
  writeWidgetSnapshot();
  try {
    fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');
  } catch (e) {
    /* sem permissao de escrita: segue sem salvar os ajustes */
  }
}

function publicSettings() {
  return {
    opacity: settings.opacity,
    accent: settings.accent,
    model: settings.model,
    alwaysOnTop: settings.alwaysOnTop,
    openAtLogin: settings.openAtLogin,
    hasKey: !!settings.apiKeyEnc,
    categories: categories
  };
}

function getKey() {
  if (!settings.apiKeyEnc) return null;
  try {
    return safeStorage.decryptString(Buffer.from(settings.apiKeyEnc, 'base64'));
  } catch (e) {
    return null;
  }
}

let lastWidgetJson = '';
let widgetReloadTimer = null;

function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

// Grava o retrato do quadro para o widget e pede ao macOS para redesenha-lo.
function writeWidgetSnapshot() {
  if (!board) return;
  const accent = settings.accent || '#0078D7';
  const snap = {
    v: 1,
    date: board.date,
    accent: accent,
    accentText: luminance(accent) > 0.4 ? '#1A1A1A' : '#FFFFFF',
    categories: categories.map((c) => ({ id: c.id, name: c.name, color: c.color })),
    projects: board.projects.map((p) => ({
      name: p.name,
      cards: p.cards.filter((c) => !store.isDoneStatus(c.status, categories)).map((c) => ({ text: c.text, status: c.status }))
    }))
  };
  const json = JSON.stringify(snap);
  if (json === lastWidgetJson) return;
  const payload = JSON.stringify(Object.assign({ updatedAt: new Date().toISOString() }, snap));
  const targets = [WIDGET_FILE];
  // A pasta do widget so existe depois que o macOS o executou uma vez. Nunca e criada aqui.
  if (process.platform === 'darwin' && fs.existsSync(WIDGET_CONTAINER_DATA)) targets.push(path.join(WIDGET_CONTAINER_DATA, 'widget.json'));
  let wrote = false;
  targets.forEach((file) => {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = file + '.tmp';
      fs.writeFileSync(tmp, payload, 'utf8');
      fs.renameSync(tmp, file);
      wrote = true;
    } catch (e) {
      /* o widget continua com o ultimo retrato */
    }
  });
  if (!wrote) return;
  lastWidgetJson = json;
  clearTimeout(widgetReloadTimer);
  widgetReloadTimer = setTimeout(reloadWidget, 1500);
}

// Pede a recarga de dentro do proprio app, por um modulo nativo. O macOS recusa o pedido
// quando ele vem de um programa separado. O resultado fica em widget-reload.log.
let widgetNative = null;

function reloadWidget() {
  if (process.platform !== 'darwin' || !app.isPackaged) return;
  try {
    if (fs.existsSync(WIDGET_LOG) && fs.statSync(WIDGET_LOG).size > 200 * 1024) fs.unlinkSync(WIDGET_LOG);
    if (!widgetNative) widgetNative = require(path.join(process.resourcesPath, '..', 'Frameworks', 'painel-widget.node'));
    widgetNative.reload(WIDGET_LOG);
  } catch (e) {
    try {
      fs.appendFileSync(WIDGET_LOG, new Date().toISOString() + ' falha no modulo nativo: ' + e.message + '\n', 'utf8');
    } catch (e2) {
      /* sem log: o widget ainda se atualiza sozinho */
    }
  }
}

function persistBoard() {
  try {
    store.saveDay(DATA_DIR, board, categories);
    writeWidgetSnapshot();
    return null;
  } catch (e) {
    return 'Não foi possível salvar na pasta Documentos: ' + e.message;
  }
}

function loadBoard() {
  const today = store.dateKey();
  board = store.loadCurrent(DATA_DIR, today, categories);
  // Rotulos que nao existem nas categorias viram categorias novas, sem perder nada.
  const adopted = store.adoptUnknown(board.projects, categories);
  if (adopted.added) {
    categories = adopted.categories;
    settings.categories = categories;
    saveSettings();
  }
  board.projects = adopted.projects;
  // Se ainda nao existe o arquivo do dia (ou a pasta), cria agora. Nunca sobrescreve um existente.
  if (!fs.existsSync(path.join(DATA_DIR, today + '.txt'))) persistBoard();
  else writeWidgetSnapshot();
}

// Virada de dia com o app aberto: tarefas concluidas saem, o resto continua.
function checkNewDay() {
  const today = store.dateKey();
  if (!board || board.date === today) return;
  board = { date: today, projects: store.carryOver(board.projects, categories), original: '' };
  persistBoard();
  if (win && !win.isDestroyed()) win.webContents.send('board:updated', { projects: board.projects, date: board.date });
}

function boardPayload() {
  return { projects: board.projects, date: board.date };
}

function createWindow() {
  const b = settings.bounds;
  win = new BrowserWindow({
    width: b && b.width ? b.width : 1000,
    height: b && b.height ? b.height : 640,
    x: b && typeof b.x === 'number' ? b.x : undefined,
    y: b && typeof b.y === 'number' ? b.y : undefined,
    minWidth: 760,
    minHeight: 480,
    frame: false,
    transparent: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    show: false,
    title: 'Painel de Projetos',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // Janela comum: respeita a ordem das janelas (fica atras dos apps que voce
  // abrir) e aparece em todas as areas de trabalho (Spaces).
  win.setAlwaysOnTop(!!settings.alwaysOnTop);
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false, skipTransformProcessType: true });

  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());

  let timer = null;
  const rememberBounds = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!win || win.isDestroyed() || win.isMinimized() || win.isMaximized()) return;
      settings.bounds = win.getBounds();
      saveSettings();
    }, 400);
  };
  win.on('resize', rememberBounds);
  win.on('move', rememberBounds);
  win.on('closed', () => {
    win = null;
  });
}

function showWindow() {
  if (!app.isReady()) return;
  if (!win || win.isDestroyed()) {
    createWindow();
    return;
  }
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function buildMenu() {
  const template = [
    {
      label: app.name,
      submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }]
    },
    {
      label: 'Editar',
      submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }]
    },
    {
      label: 'Janela',
      submenu: [{ role: 'minimize' }, { role: 'zoom' }, { role: 'close' }]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function ok(extra) {
  return Object.assign({ ok: true }, extra || {});
}
function fail(message) {
  return { ok: false, error: message };
}

function registerIpc() {
  ipcMain.handle('init', () => {
    checkNewDay();
    return Object.assign(boardPayload(), { settings: publicSettings(), dataDir: DATA_DIR, platform: process.platform });
  });

  ipcMain.handle('board:set', (_e, input) => {
    const clean = store.sanitizeBoard(input, categories);
    if (!clean) return fail('Dados do quadro inválidos.');
    checkNewDay();
    board.projects = clean;
    const err = persistBoard();
    return err ? fail(err) : ok();
  });

  ipcMain.handle('settings:set', (_e, patch) => {
    if (!patch || typeof patch !== 'object') return fail('Ajustes inválidos.');
    if (typeof patch.opacity === 'number' && isFinite(patch.opacity)) {
      settings.opacity = Math.max(40, Math.min(100, Math.round(patch.opacity)));
    }
    if (typeof patch.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(patch.accent)) settings.accent = patch.accent;
    if (typeof patch.model === 'string') settings.model = patch.model.trim().slice(0, 200);
    if (typeof patch.alwaysOnTop === 'boolean') {
      settings.alwaysOnTop = patch.alwaysOnTop;
      if (win) win.setAlwaysOnTop(settings.alwaysOnTop);
    }
    if (typeof patch.openAtLogin === 'boolean') {
      settings.openAtLogin = patch.openAtLogin;
      try {
        app.setLoginItemSettings({ openAtLogin: settings.openAtLogin });
      } catch (e) {
        /* ignorado fora do macOS */
      }
    }
    saveSettings();
    return ok({ settings: publicSettings() });
  });

  ipcMain.handle('key:set', (_e, key) => {
    const value = typeof key === 'string' ? key.trim() : '';
    if (!value) {
      settings.apiKeyEnc = null;
      saveSettings();
      return ok({ hasKey: false });
    }
    if (!safeStorage.isEncryptionAvailable()) return fail('O Chaveiro do Mac não está disponível para guardar a chave.');
    settings.apiKeyEnc = safeStorage.encryptString(value).toString('base64');
    saveSettings();
    return ok({ hasKey: true });
  });

  ipcMain.handle('key:test', async () => {
    const key = getKey();
    if (!key) return fail('Salve a chave do OpenRouter primeiro.');
    try {
      await openrouter.testKey(key);
      return ok();
    } catch (e) {
      return fail(e.message);
    }
  });

  ipcMain.handle('models:list', async () => {
    try {
      const json = await openrouter.listModels();
      return ok({ models: store.pickModels(json, 60) });
    } catch (e) {
      return fail(e.message);
    }
  });

  ipcMain.handle('ai:process', async (_e, text) => {
    const input = typeof text === 'string' ? text.trim() : '';
    if (!input) return fail('Escreva o que foi feito hoje.');
    const key = getKey();
    if (!key) return fail('Salve a chave do OpenRouter em Ajustes.');
    if (!settings.model) return fail('Escolha o modelo em Ajustes.');
    checkNewDay();
    try {
      const messages = store.buildMessages(board.projects, input, board.date, categories);
      const content = await openrouter.chat(key, settings.model, messages);
      const changes = store.parseAiChanges(content);
      const result = store.applyChanges(board.projects, changes, categories);
      board.projects = result.projects;
      board.original = store.appendOriginal(board.original, input);
      const err = persistBoard();
      if (err) return fail(err);
      return ok({ projects: board.projects, applied: result.applied, unknown: result.unknown });
    } catch (e) {
      return fail(e.message || 'Falha ao processar o texto.');
    }
  });

  ipcMain.handle('cats:set', (_e, input) => {
    const clean = store.sanitizeCategories(input, categories);
    if (!clean) return fail('Categorias inválidas.');
    const keep = new Set(clean.map((c) => c.id));
    const fallback = store.defaultStatus(clean);
    // Cards de uma categoria removida passam para a primeira categoria.
    board.projects = board.projects.map((p) => ({
      name: p.name,
      cards: p.cards.map((c) => (typeof c.status === 'string' && c.status.indexOf('raw:') === 0) || keep.has(c.status) ? c : { id: c.id, text: c.text, status: fallback })
    }));
    categories = clean;
    settings.categories = categories;
    saveSettings();
    const err = persistBoard();
    return err ? fail(err) : ok({ categories: categories, projects: board.projects });
  });

  ipcMain.handle('day:list', () => {
    const days = store.listDays(DATA_DIR).reverse().slice(0, 120);
    const out = days.map((d) => {
      try {
        const parsed = store.parseDay(fs.readFileSync(path.join(DATA_DIR, d + '.txt'), 'utf8'), categories);
        let total = 0;
        let done = 0;
        parsed.projects.forEach((p) =>
          p.cards.forEach((c) => {
            total += 1;
            if (store.isDoneStatus(c.status, categories)) done += 1;
          })
        );
        return { date: d, total: total, done: done };
      } catch (e) {
        return { date: d, total: 0, done: 0 };
      }
    });
    return ok({ days: out, today: store.dateKey() });
  });

  ipcMain.handle('day:get', (_e, date) => {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('Data inválida.');
    try {
      const parsed = store.parseDay(fs.readFileSync(path.join(DATA_DIR, date + '.txt'), 'utf8'), categories);
      return ok({ date: date, projects: parsed.projects, original: parsed.original });
    } catch (e) {
      return fail('Não foi possível ler o dia ' + date + '.');
    }
  });

  ipcMain.handle('done:list', () => {
    const today = store.dateKey();
    const days = store.listDays(DATA_DIR).reverse().filter((d) => d !== today).slice(0, 120);
    const out = [];
    days.forEach((d) => {
      try {
        const parsed = store.parseDay(fs.readFileSync(path.join(DATA_DIR, d + '.txt'), 'utf8'), categories);
        const items = [];
        parsed.projects.forEach((p) =>
          p.cards.forEach((c) => {
            if (store.isDoneStatus(c.status, categories)) items.push({ project: p.name, text: c.text });
          })
        );
        if (items.length) out.push({ date: d, items: items });
      } catch (e) {
        /* arquivo ilegivel: ignora */
      }
    });
    return ok({ days: out });
  });

  ipcMain.handle('win:minimize', () => {
    if (win) win.minimize();
  });
  ipcMain.handle('win:zoom', () => {
    if (!win) return;
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  });
  ipcMain.handle('win:close', () => {
    if (win) win.close();
  });
  ipcMain.handle('open:folder', async () => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    } catch (e) {
      /* a pasta pode ja existir */
    }
    await shell.openPath(DATA_DIR);
    return ok();
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // painelprojetos:// vem do clique no widget
  app.setAsDefaultProtocolClient('painelprojetos');
  app.on('open-url', (e) => {
    e.preventDefault();
    showWindow();
  });

  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    loadSettings();
    loadBoard();
    buildMenu();
    registerIpc();
    createWindow();
    setInterval(checkNewDay, 60 * 1000);
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
