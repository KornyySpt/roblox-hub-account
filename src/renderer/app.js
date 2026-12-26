import { THEMES, themeById, eventOn } from './themes.js';
import { logo, prop, fly, backdrop, backdropFor, asUrl, BACKDROPS } from './art.js';
import { Particles } from './particles.js';

const $ = (sel, root = document) => root.querySelector(sel);
const LANGS = { en: 'English', fr: 'Français', es: 'Español', pt: 'Português', de: 'Deutsch', it: 'Italiano', nl: 'Nederlands', pl: 'Polski', ro: 'Română', sv: 'Svenska', tr: 'Türkçe', ru: 'Русский', uk: 'Українська', ar: 'العربية', hi: 'हिन्दी', id: 'Bahasa Indonesia', vi: 'Tiếng Việt', th: 'ไทย', ja: '日本語', ko: '한국어', 'zh-CN': '简体中文', 'zh-TW': '繁體中文' };
const ICON = {
  check: '<svg viewBox="0 0 24 24"><path d="M5 13L10 18L19 7"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path d="M5 19L6 14L16 4L20 8L10 18Z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 4V20M4 12H20"/></svg>',
  home: '<svg class="home" viewBox="0 0 24 24"><path d="M3 12L12 4L21 12M6 10V20H18V10"/></svg>',
};

let state, words, theme;
const tiles = new Map();
const selected = new Set();
const particles = new Particles($('#particles'));
const calmSystem = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- talking to the app ----------

async function call(name, ...args) {
  const { value, error } = await window.rha[name](...args);
  if (error) throw Object.assign(new Error(error), { code: error });
  return value;
}

const t = (key, vars = {}) => (words[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const nameOf = (a) => a.nickname || a.displayName || a.username;
const account = (id) => state.accounts.find((a) => a.id === id);
const avatarUrl = (a) => `/avatar/${a.id}?${a.avatarAt ?? 0}`;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function toast(text, action) {
  const box = el('div', { className: 'toast' }, el('span', { textContent: text }));
  const close = () => { box.classList.add('bye'); setTimeout(() => box.remove(), 250); };
  if (action) box.append(el('button', { className: 'btn main', textContent: action.label, onclick: () => { close(); action.run(); } }));
  const host = $('#toasts');
  while (host.children.length > 2) host.firstChild.remove();
  // An open dialog covers the page, so the message has to go inside it.
  ($('dialog[open]') ?? document.body).append(host);
  host.append(box);
  setTimeout(close, action ? 12000 : 5000);
}

function showError(code, id) {
  const name = id && account(id) ? nameOf(account(id)) : '';
  const map = {
    blocked: ['errBlocked', { label: t('closeRoblox'), run: () => guard(call('closeRoblox')) }],
    install: ['errInstall', { label: t('getRoblox'), run: () => call('getRoblox') }],
    login: [name ? 'errLogin' : 'errGeneric', name && { label: t('expired'), run: addAccount }],
    network: ['errNetwork'], timeout: ['errTimeout'], link: ['errLink'], windows: ['errWindows'],
  };
  const [key, action] = map[code] ?? ['errGeneric'];
  toast(t(key, { name }), action || undefined);
}

const guard = (promise, id) => promise.catch((err) => showError(err.code, id));

// ---------- language ----------

async function loadLanguage() {
  const lang = LANGS[state.settings.lang] ? state.settings.lang : 'en';
  words = await (await fetch(`locales/${lang}.json`)).json();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
  $('#gameSearch').placeholder = t('searchGame');
  $('#langName').textContent = LANGS[lang];
}

function openLanguages() {
  $('#langs').replaceChildren(...Object.entries(LANGS).map(([code, label]) => {
    const b = el('button', { textContent: label, lang: code });
    b.setAttribute('aria-pressed', code === document.documentElement.lang);
    b.onclick = () => { $('#langDialog').close(); save({ lang: code }); };
    return b;
  }));
  $('#langDialog').showModal();
}

// ---------- theme ----------

const params = new URLSearchParams(location.search);
const today = () => (params.has('date') ? new Date(`${params.get('date')}T12:00`) : new Date());
const calm = () => !state.settings.animations || calmSystem.matches;

function garland(th) {
  const colors = [th.a, th.b, '#5cc8ff', '#7bd86f'];
  const cord = `<path d="M0 4Q60 26 120 4T240 4" transform="scale(1 1)" fill="none" stroke="${th.ink}" stroke-width="3"/>`.replace('T240 4', 'Q180 26 240 4');
  const spots = [[20, 10], [50, 15], [80, 14], [108, 8], [140, 11], [170, 15], [200, 13], [228, 7]];
  const piece = {
    lights: (x, y, i) => `<path class="bulb" d="M${x} ${y}Q${x + 9} ${y + 12} ${x} ${y + 17}Q${x - 9} ${y + 12} ${x} ${y}Z" fill="${colors[i % 4]}" stroke="${th.ink}" stroke-width="2.5"/>`,
    bunting: (x, y, i) => `<path class="swing" d="M${x - 11} ${y - 2}H${x + 11}L${x} ${y + 17}Z" fill="${colors[i % 4]}" stroke="${th.ink}" stroke-width="2.5" stroke-linejoin="round"/>`,
    lanterns: (x, y, i) => (i % 2 ? `<g class="swing"><path d="M${x} ${y}V${y + 4}" stroke="${th.ink}" stroke-width="2.5"/><ellipse cx="${x}" cy="${y + 11}" rx="11" ry="8" fill="${i % 4 === 1 ? th.a : th.b}" stroke="${th.ink}" stroke-width="2.5"/></g>` : ''),
  }[th.top];
  if (!piece) return '';
  return `<svg viewBox="0 0 240 34">${cord}${spots.map(([x, y], i) => piece(x, y, i)).join('')}</svg>`.repeat(Math.ceil(screen.width / 240) + 1);
}

function applyTheme(force) {
  const found = eventOn(today());
  const auto = state.settings.theme === 'auto';
  const next = auto ? found.theme : themeById(state.settings.theme);
  const until = next === found.theme ? found.until : null;
  $('#event').textContent = next.id === 'classic' ? '' : [
    words.themes[next.id],
    until && t('until', { date: until.toLocaleDateString(document.documentElement.lang, { day: 'numeric', month: 'long' }) }),
  ].filter(Boolean).join(' · ');
  document.body.classList.toggle('calm', calm());
  particles.set(next.fall, { on: !calm(), fireworks: next.fly === 'fireworks' });
  if (next === theme && !force) return;

  theme = next;
  const root = document.documentElement.style;
  const vars = { sky1: next.sky[0], sky2: next.sky[1], hill1: next.hill[0], hill2: next.hill[1], a: next.a, b: next.b, ink: next.ink };
  for (const [k, v] of Object.entries(vars)) root.setProperty(`--${k}`, v);
  document.querySelectorAll('.logo').forEach((n) => { n.innerHTML = logo(next); });
  $('.garland').innerHTML = garland(next);
  $('.fly').className = `fly ${next.fly ?? ''}`;
  $('.fly').innerHTML = fly(next.fly, next.ink);
  $('.props').innerHTML = next.props.map(([name, x, s], i) => `<div style="left:calc(${x}% - 46px);scale:${s};z-index:${i % 2}">${prop(name, next.ink)}</div>`).join('');
  tiles.forEach(({ node }) => { $('.cap', node).innerHTML = snowCap(); });
  picture(logo(next)).then((png) => call('setAppIcon', png)).catch(() => {});
}

const snowCap = () => (theme?.cap
  ? `<svg viewBox="0 0 200 34"><path d="M8 30Q-4 12 14 8Q30 0 50 6Q80-1 104 6Q134-1 156 6Q180 0 190 9Q204 16 191 28Q184 34 178 24Q172 14 164 22Q156 34 146 22Q136 12 124 20Q112 30 100 18Q88 10 76 20Q66 34 54 22Q46 12 36 22Q22 38 8 30Z" fill="#fff" stroke="${theme.ink}" stroke-width="3.5" stroke-linejoin="round"/></svg>` : '');

// ---------- pictures ----------

const loadImage = async (src) => { const img = new Image(); img.src = src; await img.decode(); return img; };

async function picture(svg) {
  const canvas = el('canvas', { width: 256, height: 256 });
  canvas.getContext('2d').drawImage(await loadImage(asUrl(svg)), 0, 0, 256, 256);
  return canvas.toDataURL('image/png');
}

// The desktop icon: the account's skin in front of its background.
async function accountIcon(a) {
  const canvas = el('canvas', { width: 256, height: 256 });
  const g = canvas.getContext('2d');
  g.beginPath();
  g.roundRect(6, 6, 244, 244, 58);
  g.save();
  g.clip();
  g.drawImage(await loadImage(asUrl(backdrop(backdropFor(a)))), 0, 0, 256, 256);
  const skin = await loadImage(avatarUrl(a)).catch(() => null);
  if (skin) {
    g.shadowColor = 'rgba(20,20,50,.45)';
    g.shadowOffsetY = 6;
    g.shadowBlur = 10;
    g.drawImage(skin, -4, 4, 264, 264);
  }
  g.restore();
  g.lineWidth = 11;
  g.strokeStyle = '#17203f';
  g.stroke();
  return canvas.toDataURL('image/png');
}

const setShortcut = async (a, on) => call('setShortcut', a.id, on ? await accountIcon(a) : null);

// ---------- home ----------

function makeTile(a) {
  const node = el('div', { className: 'tile' });
  node.innerHTML = `<div class="card"><div class="cap">${snowCap()}</div><button class="corner pick">${ICON.check}</button><button class="corner edit-btn">${ICON.pen}</button>
    <div class="photo"><img alt="" draggable="false"><div class="status"></div></div>
    <div class="who"><div class="name"></div><div class="where"></div></div><button class="btn main go"><span></span></button></div>`;
  $('img', node).onerror = (e) => { e.target.hidden = true; };
  $('img', node).onload = (e) => { e.target.hidden = false; };
  $('.pick', node).onclick = () => { if (!selected.delete(a.id)) selected.add(a.id); render(); };
  $('.edit-btn', node).onclick = () => openEditor(a.id);
  $('.go', node).onclick = () => {
    if (state.instances[a.id]) guard(call('stop', [a.id]));
    else if (account(a.id).expired) addAccount();
    else launch([a.id]);
  };
  return { node, shown: {} };
}

// Only touches what changed, so running animations are never restarted.
function put(tile, key, value, apply) {
  if (tile.shown[key] === value) return;
  tile.shown[key] = value;
  apply(value);
}

function updateTile(tile, a, i) {
  const { node } = tile;
  const status = state.instances[a.id]?.status ?? (a.expired ? 'expired' : '');
  put(tile, 'index', i, (v) => node.style.setProperty('--i', v));
  put(tile, 'bg', backdropFor(a), (v) => { $('.photo', node).style.backgroundImage = `url("${asUrl(backdrop(v))}")`; });
  put(tile, 'avatar', avatarUrl(a), (v) => { $('img', node).src = v; });
  put(tile, 'class', `tile ${status} ${selected.has(a.id) ? 'selected' : ''}`, (v) => { node.className = v; });
  put(tile, 'name', nameOf(a), (v) => { $('.name', node).textContent = v; });
  put(tile, 'where', a.game?.name ?? t('robloxHome'), (v) => { $('.where', node).textContent = v; });
  put(tile, 'go', state.instances[a.id] ? t('stop') : a.expired ? t('expired') : t('launch'), (v) => { $('.go span', node).textContent = v; });
  put(tile, 'labels', `${nameOf(a)}/${document.documentElement.lang}/${selected.has(a.id)}`, () => {
    $('.pick', node).setAttribute('aria-label', t('select', { name: nameOf(a) }));
    $('.pick', node).setAttribute('aria-pressed', selected.has(a.id));
    $('.edit-btn', node).setAttribute('aria-label', `${t('customize')}: ${nameOf(a)}`);
    $('.edit-btn', node).title = t('customize');
  });
  put(tile, 'status', statusText(a.id), (v) => { $('.status', node).textContent = v; });
}

function statusText(id) {
  const inst = state.instances[id];
  if (!inst) return '';
  if (inst.status !== 'running') return t(inst.status);
  const min = Math.floor((Date.now() - inst.since) / 60000);
  return `${t('running')} ${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
}

function render() {
  const { accounts, instances } = state;
  const grid = $('#grid');
  for (const [id, { node }] of tiles) if (!account(id)) { node.remove(); tiles.delete(id); selected.delete(id); }
  accounts.forEach((a, i) => {
    if (!tiles.has(a.id)) {
      tiles.set(a.id, makeTile(a));
      grid.insertBefore(tiles.get(a.id).node, $('.add', grid));
    }
    updateTile(tiles.get(a.id), a, i);
  });
  if (!$('.add', grid)) {
    grid.append(el('button', { className: 'tile add', innerHTML: `${ICON.plus}<span></span>`, onclick: addAccount }));
  }
  $('.add span', grid).textContent = t('addAccount');
  $('.add', grid).style.setProperty('--i', accounts.length);
  document.documentElement.style.setProperty('--tile', `${state.settings.tileSize}px`);

  grid.hidden = !accounts.length;
  $('#empty').hidden = accounts.length > 0;
  const inSettings = !$('#settings').hidden;
  $('#home').hidden = inSettings;
  $('#dock').hidden = inSettings || !accounts.length;
  $('#settingsBtn span').textContent = inSettings ? t('back') : t('settings');
  $('#settingsBtn').title = $('#settingsBtn span').textContent;
  const ready = launchable();
  $('#launchAll').textContent = selected.size ? t('launchSome', { n: selected.size }) : t('launchAll');
  $('#launchAll').disabled = !ready.length;
  $('#stopAll').hidden = !Object.keys(instances).length;
}

const launchable = () => state.accounts
  .filter((a) => (!selected.size || selected.has(a.id)) && !state.instances[a.id] && !a.expired).map((a) => a.id);

function launch(ids) {
  for (const id of ids) {
    const box = tiles.get(id)?.node.getBoundingClientRect();
    if (box) particles.burst(box.x + box.width / 2, box.y + box.height / 2, [theme.a, theme.b, '#ffffff']);
  }
  selected.clear();
  render();
  guard(call('launch', ids));
}

let adding = false;
async function addAccount() {
  if (adding) return;
  adding = true;
  try {
    const added = await call('addAccount');
    if (!added) return;
    const a = account(added.id);
    toast(t(added.known ? 'refreshed' : 'joined', { name: nameOf(a) }));
    particles.burst(innerWidth / 2, innerHeight / 2, [theme.a, theme.b, '#ffffff'], 60);
  } catch (err) {
    showError(err.code);
  } finally {
    adding = false;
  }
}

// ---------- editor ----------

let editing = null;
let searchTimer;

function openEditor(id) {
  editing = id;
  $('#nickname').value = account(id).nickname;
  $('#nickname').placeholder = account(id).displayName;
  $('#gameSearch').value = '';
  $('#results').replaceChildren();
  drawEditor();
  $('#editor').showModal();
}

function drawEditor() {
  const a = account(editing);
  if (!a) return;
  $('#preview').style.backgroundImage = `url("${asUrl(backdrop(backdropFor(a)))}")`;
  if (!$('#preview img').src.endsWith(avatarUrl(a))) $('#preview img').src = avatarUrl(a);
  $('#swatches').replaceChildren(...Object.keys(BACKDROPS).map((key) => {
    const b = el('button', { onclick: () => change({ bg: key }) });
    b.style.backgroundImage = `url("${asUrl(backdrop(key))}")`;
    b.setAttribute('aria-pressed', key === backdropFor(a));
    b.setAttribute('aria-label', `${t('background')}: ${key}`);
    return b;
  }));
  $('#currentGame').replaceChildren(...gameContent(a.game));
}

function gameContent(game) {
  const icon = game ? el('img', { alt: '', src: game.icon ?? asUrl(backdrop('sky')) }) : el('template', { innerHTML: ICON.home }).content;
  return [icon, el('span', { textContent: game?.name ?? t('robloxHome') })];
}

const change = (patch) => guard(call('updateAccount', editing, patch).then(drawEditor));

async function search() {
  const text = $('#gameSearch').value.trim();
  const list = $('#results');
  if (text.length < 2) return list.replaceChildren();
  let found = [], message = t('noGames');
  try {
    found = await call('searchGames', text, editing);
  } catch (err) {
    message = t(err.code === 'link' ? 'errLink' : err.code === 'network' ? 'errNetwork' : 'errGeneric');
  }
  if (text !== $('#gameSearch').value.trim()) return; // typed further meanwhile
  const options = found.map((game) => pickGame(game));
  if (account(editing)?.game) options.push(pickGame(null));
  list.replaceChildren(...(found.length ? [] : [el('p', { textContent: message })]), ...options);
}

function pickGame(game) {
  return el('button', {
    className: 'game',
    onclick: () => { change({ game }); $('#gameSearch').value = ''; $('#results').replaceChildren(); },
  }, ...gameContent(game));
}

async function closeEditor() {
  const id = editing;
  const nickname = $('#nickname').value.trim();
  if (account(id) && nickname !== account(id).nickname) await guard(call('updateAccount', id, { nickname }));
  editing = null;
  if (account(id)?.shortcut) guard(setShortcut(account(id), true)); // new name or background
}

function askRemove() {
  const a = account(editing);
  $('#confirmText').textContent = t('removeAsk', { name: nameOf(a) });
  $('#confirmYes').onclick = () => { $('#confirm').close(); $('#editor').close(); guard(call('removeAccount', a.id)); };
  $('#confirm').showModal();
}

// ---------- settings ----------

const save = (patch) => guard(call('updateSettings', patch));

let settingsShown = '';
function renderSettings() {
  if ($('#settings').hidden) { settingsShown = ''; return; }
  const s = state.settings;
  for (const id of ['animations', 'separateAccounts', 'closeToTray']) $(`#${id}`).checked = s[id];
  if (document.activeElement !== $('#tileSize')) $('#tileSize').value = s.tileSize;
  $('#launchDelay').value = s.launchDelay;
  $('#delayOut').textContent = t('seconds', { n: s.launchDelay });
  $('#version').textContent = `v${state.version}`;
  const key = JSON.stringify([s.theme, s.lang, eventOn(today()).theme.id, state.accounts]);
  if (key === settingsShown) return;
  settingsShown = key;

  const first = state.accounts[0];
  $('#sizePreview').innerHTML = first ? `<div><img alt="" src="${avatarUrl(first)}"></div>` : `<div>${logo(theme)}</div>`;
  if (first) $('#sizePreview div').style.backgroundImage = `url("${asUrl(backdrop(backdropFor(first)))}")`;

  const button = (value, th, ...text) => {
    const b = el('button', { innerHTML: logo(th), onclick: () => save({ theme: value }) }, el('span', {}, ...text));
    b.setAttribute('aria-pressed', s.theme === value);
    return b;
  };
  const auto = button('auto', eventOn(today()).theme, t('themeAuto'), el('small', { textContent: t('themeAutoHint') }));
  auto.className = 'auto';
  $('#themes').replaceChildren(auto, ...THEMES.map((th) => button(th.id, th, words.themes[th.id])));

  $('#shortcutsHint').textContent = t(state.accounts.length ? 'shortcutsHint' : 'noAccounts');
  $('#shortcutList').replaceChildren(...state.accounts.map((a) => {
    const img = el('img', { className: 'ico', alt: '' });
    accountIcon(a).then((src) => { img.src = src; });
    const box = el('input', { type: 'checkbox', className: 'switch', checked: a.shortcut });
    box.onchange = () => setShortcut(a, box.checked).catch((err) => { box.checked = !box.checked; showError(err.code); });
    return el('li', {}, el('label', { className: 'row' }, img, el('span', { textContent: nameOf(a) }), box));
  }));
}

function toggleSettings() {
  $('#settings').hidden = !$('#settings').hidden;
  render();
  renderSettings();
}

// ---------- start ----------

async function onState(next) {
  const before = state?.settings;
  state = next;
  if (!before || before.lang !== next.settings.lang) {
    await loadLanguage();
    applyTheme();
  } else if (before.theme !== next.settings.theme || before.animations !== next.settings.animations) {
    applyTheme();
  }
  if (!before || before.lang !== next.settings.lang || before.theme !== next.settings.theme) {
    call('setChrome', { color: theme.sky[0], symbol: '#ffffff', open: t('open'), quit: t('quit') });
  }
  render();
  renderSettings();
}

// States are handled one at a time: a language change has to finish loading first.
let queue = Promise.resolve();
const receive = (next) => { queue = queue.then(() => onState(next)).catch(console.error); return queue; };

$('#langBtn').onclick = openLanguages;
$('#settingsBtn').onclick = toggleSettings;
$('#empty [data-add]').onclick = addAccount;
$('#launchAll').onclick = () => launch(launchable());
$('#stopAll').onclick = () => guard(call('stop', Object.keys(state.instances)));
$('#removeBtn').onclick = askRemove;
$('#editorDone').onclick = () => $('#editor').close();
$('#editor').addEventListener('close', closeEditor);
$('#confirm [value=no]').onclick = () => $('#confirm').close();
$('#gameSearch').oninput = () => { clearTimeout(searchTimer); searchTimer = setTimeout(search, 350); };
$('#tileSize').oninput = (e) => document.documentElement.style.setProperty('--tile', `${e.target.value}px`);
$('#tileSize').onchange = (e) => save({ tileSize: Number(e.target.value) });
$('#launchDelay').oninput = (e) => { $('#delayOut').textContent = t('seconds', { n: e.target.value }); };
$('#launchDelay').onchange = (e) => save({ launchDelay: Number(e.target.value) });
for (const id of ['animations', 'separateAccounts', 'closeToTray']) $(`#${id}`).onchange = (e) => save({ [id]: e.target.checked });
document.querySelectorAll('dialog').forEach((d) => {
  d.addEventListener('mousedown', (e) => { if (e.target === d) { const b = d.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close(); } });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#settings').hidden && !$('dialog[open]')) toggleSettings(); });
calmSystem.addEventListener('change', () => applyTheme());

window.rha.on('state', receive);
window.rha.on('failed', ({ id, code }) => showError(code, id));
await receive(await call('getState'));

// The date may change while the hub stays open, and play time moves on.
let shownDay = today().toDateString();
setInterval(() => {
  if (shownDay !== today().toDateString()) { shownDay = today().toDateString(); applyTheme(); renderSettings(); }
  render();
}, 20000);

// Skins follow what people wear on Roblox; their desktop icons too.
for (const { id } of state.accounts) {
  const before = account(id)?.avatarAt;
  await call('refreshAccount', id).catch(() => {});
  await queue;
  if (account(id)?.shortcut && account(id).avatarAt !== before) await setShortcut(account(id), true).catch(() => {});
}
