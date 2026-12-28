import { WORLDS, REALMS, SHEET_FIELDS, PRESET_SHEET, emptySheet } from './data.js';
import { uid, newCampaign, buildMessages, summaryMessages, parseSummary, toMarkdown, importCampaign } from './core.js';
import { loadSettings, saveSettings, listCampaigns, putCampaign, deleteCampaign } from './storage.js';
import { chat } from './api.js';

const $ = (sel) => document.querySelector(sel);
const chatEl = $('#chat');
const input = $('#input');

let settings = loadSettings();
let campaigns = [];
let current = null;
let abort = null;      // AbortController da requisição em andamento
let tab = 'game';
let editing = null;    // id da mensagem em edição
let redoing = null;    // id da ação do jogador que está sendo refeita

// ---------- utilidades de DOM (sempre texto, nunca innerHTML) ----------
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== undefined) el[k] = v;
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}
const button = (text, onclick, className = '') => h('button', { type: 'button', textContent: text, onclick, className });
const field = (label, control) => h('label', {}, label, control);

// Markdown mínimo: parágrafos, **negrito** e *itálico*.
function prose(text) {
  return text.split(/\n{2,}/).map((para) =>
    h('p', {}, para.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/).map((part) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return h('strong', {}, part.slice(2, -2));
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return h('em', {}, part.slice(1, -1));
      return part;
    })));
}

// ---------- rostos e balões ----------
const PLAYER = 'player';
const playerName = (c) => c.sheet.nome.split(',')[0].trim() || 'Você';

function pickAvatar(c, key) {
  h('input', { type: 'file', accept: 'image/*', onchange: async (e) => {
    const [f] = e.target.files;
    if (!f) return;
    try {
      const img = await createImageBitmap(f);
      const side = Math.min(img.width, img.height);
      const canvas = h('canvas', { width: 256, height: 256 });
      canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      (c.avatars ??= {})[key] = canvas.toDataURL('image/jpeg', 0.85);
      await save(c);
      renderChat(false);
      if (tab === 'sheet') renderPanel();
    } catch {
      status('Não consegui abrir essa imagem.', true);
    }
  } }).click();
}

// Imagem escolhida pelo jogador, retrato padrão do Leo ou um círculo com a inicial.
function avatar(c, key, name) {
  const custom = c.avatars && Object.hasOwn(c.avatars, key) ? c.avatars[key] : null;
  const src = custom ?? (key === PLAYER && /^leo\b/i.test(name) ? 'icons/leo.svg' : null);
  const el = h('button', { type: 'button', className: 'avatar', title: `Trocar a imagem de ${name}`, ariaLabel: `Trocar a imagem de ${name}`, onclick: () => pickAvatar(c, key) },
    src ? h('img', { src, alt: '' }) : name.charAt(0).toUpperCase());
  if (!src) el.style.background = `hsl(${[...name].reduce((n, ch) => (n * 31 + ch.codePointAt(0)) % 360, 0)} 35% 32%)`;
  return el;
}

// Narração em texto corrido; falas "@Nome: ..." viram balões.
function narration(c, text) {
  return text.split(/\n{2,}|\n(?=@)/).flatMap((block) => {
    const speech = block.match(/^\s*@([^:\n]{1,40}):\s*([\s\S]+)$/);
    if (!speech) return prose(block);
    const name = speech[1].replace(/\*/g, '').trim();
    return h('div', { className: 'speech' },
      avatar(c, `npc:${name.toLowerCase()}`, name),
      h('div', { className: 'balloon' }, h('span', { className: 'who' }, name), prose(speech[2])));
  });
}

function messageBody(c, m) {
  if (m.role === 'assistant') return h('div', { className: 'body' }, narration(c, m.content));
  const name = playerName(c);
  return h('div', { className: 'speech mine' },
    h('div', { className: 'body balloon' }, h('span', { className: 'who' }, name), prose(m.content)),
    avatar(c, PLAYER, name));
}

// ---------- persistência ----------
async function save(c = current) {
  c.updatedAt = Date.now();
  try {
    await putCampaign(c);
  } catch (err) {
    status(`Não foi possível salvar: ${err?.message ?? err}. Exporte a campanha em Mundos.`, true);
  }
}
let saveTimer;
let pending = null;
function saveSoon() {
  pending = current;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 400);
}
function flush() {
  clearTimeout(saveTimer);
  if (pending) save(pending);
  pending = null;
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => document.hidden && flush());

// ---------- render do jogo ----------
function status(text = '', error = false, action) {
  const el = $('#status');
  el.hidden = !text;
  el.className = error ? 'error' : '';
  el.replaceChildren(text, ...(action ? [action] : []));
}

function messageEl(m) {
  const el = h('article', { className: `msg ${m.role}` });
  if (editing === m.id) {
    const area = h('textarea', { value: m.content, ariaLabel: 'Editar mensagem' });
    el.append(area, h('div', { className: 'actions' },
      button('Apagar', async () => {
        if (!confirm('Apagar esta mensagem?')) return;
        const i = current.messages.indexOf(m);
        current.messages.splice(i, 1);
        if (i < current.summarized) current.summarized--;
        editing = null;
        await save();
        renderChat(false);
      }, 'danger'),
      button('Cancelar', () => { editing = null; renderChat(false); }),
      button('Salvar', async () => {
        m.content = area.value.trim() || m.content;
        editing = null;
        await save();
        renderChat(false);
      }, 'primary')));
    return el;
  }
  el.append(messageBody(current, m));
  if (!abort) el.append(h('div', { className: 'actions' }, button('Editar', () => { editing = m.id; renderChat(false); }, 'ghost')));
  return el;
}

function renderChat(scroll = true) {
  const top = chatEl.scrollTop;
  if (!current) {
    chatEl.replaceChildren(h('div', { className: 'empty' },
      h('p', {}, 'Nenhuma campanha ainda.'),
      button('Nova campanha', () => openTab('worlds'), 'primary')));
  } else if (!current.messages.length && !abort) {
    chatEl.replaceChildren(h('div', { className: 'empty' },
      h('p', {}, 'A história ainda não começou.'),
      button('Começar a aventura', () => generate(), 'primary')));
  } else {
    chatEl.replaceChildren(...current.messages.map(messageEl));
  }
  chatEl.scrollTop = scroll ? chatEl.scrollHeight : top;
}

function renderChrome() {
  $('#title').textContent = current?.name ?? 'Samsara RPG';
  $('#subtitle').textContent = current ? WORLDS[current.worldId].name : '';
  const realm = $('#realm');
  realm.replaceChildren(
    h('option', { value: '' }, current?.usesRealms ? 'Nenhum reino invocado' : 'Sem os 6 Reinos'),
    ...(current?.usesRealms ? Object.entries(REALMS).map(([id, r]) => h('option', { value: id }, `${r.name} · ${r.tag}`)) : []));
  realm.value = current?.realm ?? '';
  realm.disabled = !current?.usesRealms;
  $('#quick').hidden = !settings.showQuick;
  $('#toggle-quick').textContent = settings.showQuick ? 'Ocultar ações' : 'Ações';
  const send = $('#send');
  send.textContent = abort ? 'Parar' : 'Enviar';
  send.disabled = !current;
  for (const b of $('#quick').children) b.disabled = !current || !!abort;
  document.documentElement.style.setProperty('--size', `${settings.fontSize}px`);
}

// ---------- conversa com a IA ----------
function needKey() {
  if (settings.apiKey.trim() && settings.model.trim()) return false;
  status('Informe a API key e o modelo em Config.', true);
  openTab('config');
  return true;
}

const retryButton = () => button('Tentar de novo', () => generate());

// Gera a resposta do Mestre. Com redo, a última resposta só é substituída se a nova chegar.
async function generate({ redo = false } = {}) {
  if (abort || !current || needKey()) return;
  const c = current;
  editing = null;
  const replaced = redo && c.messages.at(-1)?.role === 'assistant' ? c.messages.at(-1) : null;
  const history = replaced ? c.messages.slice(0, -1) : c.messages;

  abort = new AbortController();
  renderChrome();
  renderChat();
  const body = h('div', { className: 'body' });
  const live = h('article', { className: 'msg assistant' }, body);
  if (replaced) chatEl.lastElementChild?.remove();
  chatEl.querySelector('.empty')?.remove();
  chatEl.append(live);
  chatEl.scrollTop = chatEl.scrollHeight;
  status('O Mestre está narrando…');

  let text = '';
  let note = null;
  let frame = 0;
  const draw = () => {
    frame = 0;
    const stick = chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight < 80;
    body.replaceChildren(...narration(c, text));
    if (stick) chatEl.scrollTop = chatEl.scrollHeight;
  };
  let ok = false;
  try {
    const result = await chat({
      settings,
      messages: buildMessages(c, Number(settings.lastN), history),
      signal: abort.signal,
      onText: (t) => { text = t; frame ||= requestAnimationFrame(draw); },
    });
    text = result.text;
    ok = true;
    if (result.finish === 'length') note = ['A resposta foi cortada pelo limite de tokens. Aumente em Config ou use "Continuar cena".', false];
  } catch (err) {
    if (err.name === 'AbortError') note = ['Geração interrompida.', false];
    else note = [err instanceof TypeError ? 'Sem conexão com a OpenRouter.' : err.message, true];
  }
  cancelAnimationFrame(frame);

  // Numa falha ao refazer, mantém a resposta antiga. Numa resposta nova, guarda o que já chegou.
  if (text.trim() && (ok || !replaced)) {
    if (replaced) {
      c.messages.pop();
      c.summarized = Math.min(c.summarized, c.messages.length);
    }
    c.messages.push({ id: uid(), role: 'assistant', content: text.trim() });
    await save(c);
  }
  abort = null;
  renderChrome();
  renderChat(false);
  if (note) status(note[0], note[1], note[1] && !replaced && c.messages.at(-1)?.role !== 'assistant' ? retryButton() : null);
  else status();
  if (ok) await autoSummary(c);
}

async function sendText(text) {
  if (abort || !current) return false;
  if (needKey()) return false;
  // Ao refazer uma ação, ela e tudo o que veio depois só são trocados no envio.
  const from = current.messages.findIndex((m) => m.id === redoing);
  if (from >= 0) {
    current.messages.splice(from);
    current.summarized = Math.min(current.summarized, from);
  }
  redoing = null;
  current.messages.push({ id: uid(), role: 'user', content: text });
  await save();
  generate();
  return true;
}

// ---------- memória ----------
// keep = quantas mensagens recentes ficam fora do resumo (ainda podem ser editadas/refeitas).
async function summarize(c, keep = 0) {
  if (abort || needKey()) return;
  const end = c.messages.length - keep;
  if (end <= c.summarized) { status('Não há turnos novos para resumir.'); return; }
  abort = new AbortController();
  renderChrome();
  renderChat(false);
  status('Atualizando a memória…', false, button('Cancelar', () => abort?.abort()));
  try {
    while (c.summarized < end) {
      const next = Math.min(end, c.summarized + 30);
      const { text, finish } = await chat({
        settings,
        messages: summaryMessages(c, c.messages.slice(c.summarized, next)),
        maxTokens: 4000,
        temperature: 0.2,
        signal: abort.signal,
      });
      if (finish === 'length') throw new Error('O resumo foi cortado pelo limite de tokens. Enxugue o texto da memória e tente de novo.');
      c.memory = parseSummary(text);
      c.summarized = next;
      await save(c);
    }
    status('Memória atualizada.');
  } catch (err) {
    status(err.name === 'AbortError' ? 'Resumo cancelado.' : `Resumo falhou: ${err.message}`, err.name !== 'AbortError');
  }
  abort = null;
  renderChrome();
  renderChat(false);
  if (tab === 'memory') renderPanel();
}

async function autoSummary(c) {
  const KEEP = 2;
  if (settings.autoSummary && c.messages.length - c.summarized - KEEP >= Number(settings.autoEvery) * 2) {
    await summarize(c, KEEP);
  }
}

// ---------- painéis ----------
const TITLES = { sheet: 'Ficha do Personagem', memory: 'Memória da Campanha', worlds: 'Mundos e Campanhas', config: 'Configurações' };

function openTab(name) {
  flush();
  tab = name;
  for (const b of document.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.tab === name);
  $('#panel').hidden = name === 'game';
  if (name !== 'game') renderPanel();
}

function renderPanel() {
  $('#panel-title').textContent = TITLES[tab];
  const body = $('#panel-body');
  const needsCampaign = (tab === 'sheet' || tab === 'memory') && !current;
  body.replaceChildren(...(needsCampaign
    ? [h('p', {}, 'Crie ou abra uma campanha em Mundos.')]
    : { sheet: sheetPanel, memory: memoryPanel, worlds: worldsPanel, config: configPanel }[tab]()));
  body.scrollTop = 0;
}

function bound(object, key, props = {}, tag = 'textarea') {
  return h(tag, { rows: tag === 'textarea' ? 3 : undefined, ...props, value: object[key] ?? '', oninput: (e) => { object[key] = e.target.value; saveSoon(); } });
}

function sheetPanel() {
  const c = current;
  return [
    h('div', { className: 'row' }, button('Carregar Andarilho dos 6 Reinos', () => {
      if (!confirm('Substituir a ficha atual pelo personagem padrão?')) return;
      c.sheet = { ...PRESET_SHEET };
      c.usesRealms = true;
      c.realm ||= 'humano';
      save();
      renderChrome();
      renderPanel();
    })),
    h('div', { className: 'row' },
      avatar(c, PLAYER, playerName(c)),
      button('Trocar retrato', () => pickAvatar(c, PLAYER)),
      button('Retrato padrão', () => { delete c.avatars?.[PLAYER]; save(); renderPanel(); renderChat(false); })),
    checkbox('Este personagem usa os 6 Reinos', c.usesRealms, (on) => {
      c.usesRealms = on;
      if (!on) c.realm = '';
      save();
      renderChrome();
      renderPanel();
    }),
    ...SHEET_FIELDS.map(([k, label]) => field(label, bound(c.sheet, k, k === 'nome' ? {} : {}, k === 'nome' ? 'input' : 'textarea'))),
    ...(c.usesRealms ? [h('h3', {}, 'Os 6 Reinos'), ...Object.entries(REALMS).map(([id, r]) =>
      h('div', { className: `card ${c.realm === id ? 'on' : ''}` },
        h('strong', {}, `${r.name} · ${r.tag}`), h('p', {}, r.desc),
        button(c.realm === id ? 'Ativo' : 'Invocar', () => { c.realm = id; save(); renderChrome(); renderPanel(); })))] : []),
  ];
}

function memoryPanel() {
  const c = current;
  const area = (key, label, rows) => field(label, bound(c.memory, key, { rows, disabled: !!abort }));
  return [
    h('p', { className: 'hint' }, `${c.summarized} de ${c.messages.length} mensagens já resumidas. A cada envio vão as últimas ${settings.lastN}, mais esta memória.`),
    c.messages.length - c.summarized > Number(settings.lastN)
      ? h('p', { className: 'warn' }, 'Há turnos antigos que não estão no resumo nem serão enviados. Toque em "Resumir agora".') : null,
    h('div', { className: 'row' },
      button('Resumir agora', async () => { const p = summarize(c); renderPanel(); await p; }, 'primary'),
      button('Refazer do zero', async () => {
        if (!c.messages.length || !confirm('Apagar a memória e resumir a campanha inteira de novo?')) return;
        const backup = { memory: c.memory, summarized: c.summarized };
        c.memory = { summary: '', facts: '', npcs: '' };
        c.summarized = 0;
        await summarize(c);
        if (c.summarized < c.messages.length) {
          Object.assign(c, backup);
          await save(c);
          if (tab === 'memory') renderPanel();
        }
      })),
    area('summary', 'Resumo de capítulos', 8),
    area('facts', 'Fatos e decisões importantes', 8),
    area('npcs', 'NPCs encontrados', 6),
  ].filter(Boolean);
}

function checkbox(label, checked, onchange) {
  return h('label', { className: 'check' }, h('input', { type: 'checkbox', checked, onchange: (e) => onchange(e.target.checked) }), label);
}

function download(name, type, content) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const fileName = (c, ext) => `${c.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'campanha'}.${ext}`;

function selectCampaign(c) {
  if (redoing) { input.value = ''; grow(); }
  redoing = null;
  current = c;
  editing = null;
  localStorage.setItem('current', c?.id ?? '');
  status();
  renderChrome();
  renderChat();
}

function worldsPanel() {
  const name = h('input', { placeholder: 'Ex.: A estrada de cinzas' });
  const world = h('select', {}, Object.entries(WORLDS).filter(([, w]) => !w.hidden).map(([id, w]) => h('option', { value: id }, w.name)));
  const blurb = h('p', { className: 'hint' });
  const prompt = h('textarea', { rows: 6 });
  const sheet = h('select', {},
    h('option', { value: 'preset' }, 'Andarilho dos 6 Reinos (padrão)'),
    current ? h('option', { value: 'copy' }, `Copiar ficha de "${current.name}"`) : null,
    h('option', { value: 'blank' }, 'Ficha em branco'));
  const syncWorld = () => {
    blurb.textContent = WORLDS[world.value].blurb;
    prompt.value = WORLDS[world.value].prompt;
    prompt.placeholder = 'Descreva tom, vocabulário, atmosfera e perigos do seu mundo.';
  };
  world.onchange = syncWorld;
  syncWorld();

  const create = button('Criar campanha', async () => {
    if (abort) return;
    if (!prompt.value.trim()) { alert('Descreva o mundo antes de criar.'); return; }
    const c = newCampaign({
      name: name.value.trim() || `${WORLDS[world.value].name} ${new Date().toLocaleDateString('pt-BR')}`,
      worldId: world.value,
      worldPrompt: prompt.value.trim(),
      sheet: sheet.value === 'preset' ? PRESET_SHEET : sheet.value === 'copy' ? current.sheet : emptySheet(),
      usesRealms: sheet.value === 'preset' || (sheet.value === 'copy' && current.usesRealms),
    });
    campaigns.unshift(c);
    await save(c);
    selectCampaign(c);
    openTab('game');
  }, 'primary');

  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async (e) => {
    const [f] = e.target.files;
    if (!f || abort) return;
    try {
      const c = importCampaign(JSON.parse(await f.text()));
      await putCampaign(c);
      campaigns.unshift(c);
      selectCampaign(c);
      openTab('game');
    } catch (err) {
      alert(`Não foi possível importar: ${err.message}`);
    }
  } });

  return [
    h('h3', {}, 'Nova campanha'),
    field('Nome', name), field('Mundo', world), blurb,
    field('Instruções do mundo (editáveis)', prompt),
    field('Personagem', sheet),
    h('div', { className: 'row' }, create),
    h('h3', {}, 'Suas campanhas'),
    h('div', { className: 'row' }, button('Importar campanha (JSON)', () => file.click()), file),
    ...campaigns.map((c) => h('div', { className: `card ${c === current ? 'on' : ''}` },
      h('strong', {}, c.name),
      h('p', {}, `${WORLDS[c.worldId].name} · ${c.messages.length} mensagens · ${new Date(c.updatedAt).toLocaleString('pt-BR')}`),
      h('div', { className: 'row' },
        button('Abrir', () => { if (!abort) { selectCampaign(c); openTab('game'); } }, 'primary'),
        button('JSON', () => download(fileName(c, 'json'), 'application/json', JSON.stringify(c, null, 2))),
        button('Markdown', () => download(fileName(c, 'md'), 'text/markdown', toMarkdown(c))),
        button('Excluir', async () => {
          if (abort || !confirm(`Excluir "${c.name}"? Isso não pode ser desfeito.`)) return;
          await deleteCampaign(c.id);
          campaigns = campaigns.filter((x) => x !== c);
          if (c === current) selectCampaign(campaigns[0] ?? null);
          renderPanel();
        }, 'danger')))),
  ];
}

function configPanel() {
  const set = (key, value) => { settings[key] = value; saveSettings(settings); renderChrome(); };
  const text = (key, props) => h('input', { ...props, value: settings[key], oninput: (e) => set(key, e.target.value) });
  const num = (key, min, max, step = 1) => h('input', {
    type: 'number', min, max, step, value: settings[key], inputMode: 'decimal',
    onchange: (e) => {
      const n = Number(e.target.value);
      const v = e.target.value === '' || Number.isNaN(n) ? settings[key] : Math.min(max, Math.max(min, n));
      e.target.value = v;
      set(key, v);
      if (key === 'lastN' || key === 'autoEvery') renderPanel();
    },
  });
  const reasoning = h('select', { onchange: (e) => set('reasoning', e.target.value) },
    [['off', 'Desligado (mais barato)'], ['auto', 'Padrão do modelo'], ['low', 'Baixo'], ['high', 'Alto']]
      .map(([v, l]) => h('option', { value: v }, l)));
  reasoning.value = settings.reasoning;

  return [
    field('API key da OpenRouter', text('apiKey', { type: 'password', placeholder: 'sk-or-...', autocomplete: 'off' })),
    h('p', { className: 'hint' }, 'A chave fica só neste navegador. Crie uma chave exclusiva para o jogo, com limite de gasto.'),
    field('Modelo (ID da OpenRouter)', text('model', { autocapitalize: 'off', spellcheck: false })),
    field('Temperature (0 a 2)', num('temperature', 0, 2, 0.1)),
    field('Tamanho máximo da resposta (tokens)', num('maxTokens', 200, 16000, 100)),
    field('Raciocínio do modelo', reasoning),
    h('h3', {}, 'Memória'),
    field('Mensagens recentes enviadas (N)', num('lastN', 4, 200)),
    checkbox('Resumir automaticamente', settings.autoSummary, (on) => { set('autoSummary', on); renderPanel(); }),
    field('Resumir a cada quantos turnos', num('autoEvery', 2, 50)),
    !settings.autoSummary || settings.autoEvery * 2 + 2 > settings.lastN
      ? h('p', { className: 'warn' }, `Atenção: para não haver esquecimento, deixe o resumo automático ligado e N de pelo menos ${settings.autoEvery * 2 + 2}.`) : null,
    h('h3', {}, 'Aparência'),
    field('Tamanho do texto da história', num('fontSize', 14, 28)),
  ].filter(Boolean);
}

// ---------- eventos ----------
function cancelRedo() {
  redoing = null;
  input.value = '';
  grow();
  status();
}

function redoAction() {
  const last = current.messages.findLast((m) => m.role === 'user');
  if (!last) { status('Ainda não há ação sua para refazer.'); return; }
  redoing = last.id;
  input.value = last.content;
  grow();
  input.focus();
  status('Refazendo sua última ação. Edite e envie.', false, button('Cancelar', cancelRedo));
}

// Um atalho enviado no meio de um "refazer" não deve apagar a ação antiga.
const quickSend = (text) => {
  if (redoing) cancelRedo();
  sendText(text);
};

const QUICK = [
  ['Continuar cena', () => quickSend('[Continue a cena.]')],
  ['Descrever ambiente', () => quickSend('[Descreva o ambiente ao meu redor com mais detalhes.]')],
  ['Refazer minha ação', redoAction],
  ['Refazer resposta do Mestre', () => {
    if (redoing) cancelRedo();
    if (current.messages.at(-1)?.role !== 'assistant') status('Não há resposta para refazer.');
    else generate({ redo: true });
  }],
];
$('#quick').append(...QUICK.map(([label, fn]) => button(label, fn)));

const grow = () => { input.style.height = 'auto'; input.style.height = `${input.scrollHeight + 2}px`; };
input.addEventListener('input', grow);
input.addEventListener('keydown', (e) => {
  // No computador, Enter envia; no celular, Enter quebra a linha.
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) {
    e.preventDefault();
    $('#form').requestSubmit();
  }
});
$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (abort) { abort.abort(); return; }
  const text = input.value.trim();
  if (text && await sendText(text)) { input.value = ''; grow(); }
});
$('#realm').addEventListener('change', (e) => { current.realm = e.target.value; save(); });
$('#toggle-quick').addEventListener('click', () => { settings.showQuick = !settings.showQuick; saveSettings(settings); renderChrome(); });
$('#panel-close').addEventListener('click', () => openTab('game'));
for (const b of document.querySelectorAll('nav button')) b.addEventListener('click', () => openTab(b.dataset.tab));

// ---------- início ----------
try {
  campaigns = await listCampaigns();
} catch {
  status('O navegador bloqueou o armazenamento local (modo anônimo?). As campanhas não serão salvas.', true);
}
current = campaigns.find((c) => c.id === localStorage.getItem('current')) ?? campaigns[0] ?? null;
renderChrome();
renderChat();
if (!current) openTab('worlds');
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
