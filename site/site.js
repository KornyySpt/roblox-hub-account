import { THEMES, eventOn } from './app/themes.js';
import { logo, prop, fly, backdrop, asUrl } from './app/art.js';
import { Particles } from './app/particles.js';

const $ = (s) => document.querySelector(s);
const words = await (await fetch('words.json')).json();
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const particles = new Particles($('#particles'));
let theme = eventOn(new Date()).theme;
let app; // the app's own texts, for the theme names

// On GitHub Pages the address says which repository holds the installer.
const owner = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : null;
const repo = owner && `https://github.com/${owner}/${location.pathname.split('/')[1]}`;
if (repo) {
  $('#download').href = `${repo}/releases/latest/download/RHA-Setup.exe`;
  $('#code').href = repo;
}

$('.friends').innerHTML = [['156', 'mint'], ['261', 'galaxy'], ['314', 'sky'], ['427', 'berry']]
  .map(([id, bg]) => `<div style="background-image:url('${asUrl(backdrop(bg)).replaceAll("'", '%27')}')"><img alt="" src="avatars/${id}.png"></div>`).join('');

function paint() {
  const root = document.documentElement.style;
  const vars = { sky1: theme.sky[0], sky2: theme.sky[1], hill1: theme.hill[0], hill2: theme.hill[1], a: theme.a, b: theme.b, ink: theme.ink };
  for (const [k, v] of Object.entries(vars)) root.setProperty(`--${k}`, v);
  $('.logo').innerHTML = logo(theme);
  $('.fly').className = `fly ${theme.fly ?? ''}`;
  $('.fly').innerHTML = fly(theme.fly, theme.ink);
  $('.props').innerHTML = theme.props.map(([name, x, s]) => `<div style="left:calc(${x}% - 46px);scale:${s}">${prop(name, theme.ink)}</div>`).join('');
  particles.set(theme.fall, { on: !still, fireworks: theme.fly === 'fireworks' });
  $('#event').textContent = app.themes[theme.id];
  $('#themes').replaceChildren(...THEMES.map((th) => {
    const b = document.createElement('button');
    b.innerHTML = logo(th);
    b.append(app.themes[th.id]);
    b.setAttribute('aria-pressed', th === theme);
    b.onclick = () => { theme = th; paint(); };
    return b;
  }));
}

async function speak(lang) {
  app = await (await fetch(`app/locales/${lang}.json`)).json();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = words[lang][n.dataset.t]; });
  $('#unofficial').textContent = app.unofficial;
  paint();
}

const names = await Promise.all(Object.keys(words).map(async (l) => [l, (await (await fetch(`app/locales/${l}.json`)).json())._name]));
$('#lang').append(...names.map(([l, name]) => new Option(name, l)));
$('#lang').onchange = (e) => {
  try { localStorage.lang = e.target.value; } catch { /* storage switched off */ }
  speak(e.target.value);
};
let first = 'en';
try { if (words[localStorage.lang]) first = localStorage.lang; } catch { /* storage switched off */ }
$('#lang').value = first;
await speak(first);
