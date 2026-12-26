// All drawings, as SVG text. K is replaced by the outline colour of the theme.
const O = 'stroke="K" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const p = (d, fill, extra = O) => `<path d="${d}" fill="${fill}" ${extra}/>`;
const c = (x, y, r, fill, extra = O) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const r = (x, y, w, h, rx, fill, extra = O) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const line = (d, col = 'K', w = 5) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flower = (x, y, s, petal, heart = '#ffd23f') => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-11" r="9" fill="${petal}" stroke="K" stroke-width="4" transform="rotate(${a})"/>`).join('')}<circle r="8" fill="${heart}" stroke="K" stroke-width="3"/></g>`;
const HEART = 'M0 16C-34-6-20-34 0-16C20-34 34-6 0 16Z';
const STAR = 'M0-18L5-6 18-5 8 4 11 17 0 10-11 17-8 4-18-5-5-6Z';
const at = (x, y, s, inner, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${inner}</g>`;
const RAINBOW = ['#ff5a5a', '#ff9f43', '#ffd93d', '#4cd37a', '#4aa8ff', '#9b6bf2'];
const arcs = (R, w) => RAINBOW.map((col, i) => { const q = R - i * w; return line(`M${-q} 0A${q} ${q} 0 0 1 ${q} 0`, col, w + 0.5); }).join('');

// Hats sit on a head whose top middle is 0,0 and which is 120 wide.
const HATS = {
  santa: p('M-52 0C-50-50-18-84 22-78C54-72 78-44 78-14C64-32 52-34 44-30C50-18 52-8 52 0Z', '#e23b3b') + r(-66, -14, 132, 30, 15, '#fff') + c(78, -6, 16, '#fff'),
  party: p('M-36 4L0-86L36 4Z', '#ff4f8b') + line('M-24-26L16-46M-34 0L29-20', '#ffd447', 9) + p('M-36 4L0-86L36 4Z', 'none') + c(0, -88, 14, '#ffd447'),
  lunar: p('M-62 2Q0-26 62 2L46 12H-46Z', '#ffcf4a') + p('M-44-6Q-40-52 0-54Q40-52 44-6Q0-22-44-6Z', '#d92b2b') + c(0, -58, 9, '#ffcf4a'),
  hearts: line('M-56 14Q-54-22 0-22T56 14', 'K', 13) + line('M-56 14Q-54-22 0-22T56 14', '#ff9ec0', 5) + line('M-28-18L-36-48M28-18L36-48') + at(-38, -56, 1.05, p(HEART, '#f0386b'), -10) + at(38, -56, 1.05, p(HEART, '#f0386b'), 10),
  jester: p('M-54 8Q-92-20-72-60Q-44-60-24-26Q-20-68 0-84Q20-68 24-26Q44-60 72-60Q92-20 54 8Z', '#7a45d0') + p('M-24-26Q-20-68 0-84Q20-68 24-26L14 6H-14Z', '#18a884') + c(-76, -58, 10, '#ffcf3d') + c(0, -86, 10, '#ffcf3d') + c(76, -58, 10, '#ffcf3d') + r(-60, -2, 120, 16, 8, '#ffcf3d'),
  flower: flower(-36, -4, 1.1, '#ff8fc0') + flower(34, -2, 1, '#ffb35c', '#fff') + flower(0, -14, 1.4, '#ff5fa0'),
  leprechaun: r(-70, -8, 140, 20, 10, '#1e9a4b') + p('M-42-8L-48-74Q0-86 48-74L42-8Z', '#27b35b') + r(-44, -28, 88, 20, 2, '#173f2a') + r(-15, -33, 30, 28, 4, '#ffc933') + r(-6, -25, 12, 12, 2, '#173f2a', ''),
  crescent: p('M16-92A38 38 0 1 0 38-34A32 32 0 1 1 16-92Z', '#ffd25c') + at(30, -64, 0.8, p(STAR, '#ffd25c')),
  propeller: p('M-56 6Q-54-52 0-52T56 6Z', '#ffcf33') + p('M-20 6Q-22-48 0-52Q22-48 20 6Z', '#3f8df5') + r(-62, -4, 124, 16, 8, '#f04f3e') + line('M0-52V-70') + p('M0-70Q-40-92-52-72Q-40-58 0-70Q40-92 52-72Q40-58 0-70Z', '#f04f3e') + c(0, -70, 7, '#fff'),
  bunny: p('M-40 6Q-62-88-34-90Q-8-86-14 2Z', '#fff') + p('M-33-6Q-46-70-32-72Q-18-70-22-6Z', '#ff9ec0', '') + p('M40 6Q62-88 34-90Q8-86 14 2Z', '#fff') + p('M33-6Q46-70 32-72Q18-70 22-6Z', '#ff9ec0', ''),
  sprout: line('M0 4Q-2-24 0-38', 'K', 13) + line('M0 4Q-2-24 0-38', '#4bb35a', 5) + p('M0-36Q-50-28-56-70Q-6-78 0-36Z', '#6cd06a') + p('M0-36Q46-38 48-82Q0-82 0-36Z', '#4bb35a'),
  snorkel: line('M64 66V-40Q64-62 82-62', 'K', 18) + line('M64 66V-40Q64-62 82-62', '#ff7a59', 9) + r(-54, 18, 108, 44, 20, '#a8ecff') + line('M-34 32L-20 26', '#fff', 6),
  headphones: line('M-64 50V20A64 64 0 0 1 64 20V50', 'K', 20) + line('M-64 50V20A64 64 0 0 1 64 20V50', '#3fe0d0', 10) + r(-82, 34, 30, 52, 12, '#ff5a7a') + r(52, 34, 30, 52, 12, '#ff5a7a'),
  rainbow: at(0, 6, 1, line('M-51 0A51 51 0 0 1 51 0', 'K', 48) + arcs(68, 7)) + c(-50, 4, 15, '#fff') + c(-66, 8, 12, '#fff') + c(50, 4, 15, '#fff') + c(66, 8, 12, '#fff'),
  astronaut: `<circle cx="0" cy="56" r="92" fill="#cfefff" fill-opacity=".35" stroke="K" stroke-width="16"/><circle cx="0" cy="56" r="92" fill="none" stroke="#f4f6ff" stroke-width="8"/>` + line('M-58 8Q-42-14-18-20', '#fff', 9),
  cat: p('M-58 14L-56-46L-10-4Z', '#ff9d4d') + p('M-48-2L-47-26L-28-8Z', '#ffc7d6', '') + p('M58 14L56-46L10-4Z', '#ff9d4d') + p('M48-2L47-26L28-8Z', '#ffc7d6', ''),
  shades: p('M-66 34H66L60 62Q36 78 12 50H-12Q-36 78-60 62Z', '#23263f') + line('M-46 46L-34 42M20 46L32 42', '#7fd8ff', 6) + p('M-60 4Q-50-46 0-46T60 4Z', '#ffd33d') + r(-78, -6, 156, 16, 8, '#ffe58a') + line('M-52-8H52', '#ff7043', 9),
  grad: p('M-40-16V8Q0 24 40 8V-16Z', '#2e3f73') + p('M0-62L78-30L0 0L-78-30Z', '#3b5196') + line('M0-31L56-26V6', '#ffcd3c', 6) + c(56, 10, 7, '#ffcd3c'),
  pirate: p('M-74 6Q-64-58 0-66Q64-58 74 6Q0-24-74 6Z', '#2a2f4f') + c(0, -36, 13, '#fff', '') + r(-8, -28, 16, 12, 3, '#fff', '') + c(-5, -37, 3.5, '#2a2f4f', '') + c(5, -37, 3.5, '#2a2f4f', '') + line('M-66 0Q0-28 66 0', '#ffc93f', 5),
  leaf: p('M0 2L-8-16L-44-6L-34-24L-58-42L-34-46L-36-66L-14-54L0-88L14-54L36-66L34-46L58-42L34-24L44-6L8-16Z', '#ee6a2c') + line('M0 6V-54', '#a83a17', 5),
  witch: p('M-84 4Q0-26 84 4Q0 30-84 4Z', '#5b2f96') + p('M-46-2Q-24-50-6-96Q22-92 44-72Q18-72 24-52L46-2Q0-20-46-2Z', '#6f3cb4') + p('M-41-13Q0-30 41-13L46-1Q0-18-46-1Z', '#f57a1f'),
  marigold: flower(-44, 2, 1.1, '#ffb020', '#e8641b') + flower(44, 2, 1.1, '#ffb020', '#e8641b') + flower(-20, -14, 1.2, '#f0801f', '#ffd23f') + flower(22, -14, 1.2, '#ff5f9e', '#ffd23f'),
  star: at(0, -34, 2.3, p('M0-20L17 10H-17Z', '#ffd45e', 'stroke="K" stroke-width="3" stroke-linejoin="round"') + `<path d="M0 20L17-10H-17Z" fill="#ffd45e" fill-opacity=".9" stroke="K" stroke-width="2.4" stroke-linejoin="round"/>`),
  beanie: p('M-58 4Q-56-62 0-62T58 4Z', '#2f7fd6') + line('M-30-10Q-30-44-12-56M30-10Q30-44 12-56M0-10V-58', '#8cc4ff', 6) + r(-66, -12, 132, 28, 14, '#ff9f5a') + c(0, -68, 17, '#fff'),
};

function head(x, y, s, fill, face = true) {
  const eyes = face
    ? c(-24, 54, 7.5, 'K', '') + c(24, 54, 7.5, 'K', '') + p('M-26 72Q0 104 26 72Q0 80-26 72Z', '#fff') + c(-42, 72, 8, '#ff9f7a', 'opacity=".7"') + c(42, 72, 8, '#ff9f7a', 'opacity=".7"')
    : c(-20, 52, 7, 'K', '') + c(20, 52, 7, 'K', '') + line('M-14 74Q0 84 14 74', 'K', 6);
  return at(x, y, s, r(-60, 0, 120, 116, 30, fill, O.replace('"5"', '"8"')) + p('M-44 22Q-42 10-28 10H4', 'none', 'stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"') + eyes);
}

// The hub's logo: three block friends in one frame, dressed for the event.
export function logo(theme, size = 256) {
  const hat = HATS[theme.hat] ?? '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="${size}" height="${size}">
<defs><linearGradient id="lg-${theme.id}" x2="0" y2="1"><stop stop-color="${theme.sky[0]}"/><stop offset="1" stop-color="${theme.sky[1]}"/></linearGradient><clipPath id="lc"><rect x="14" y="14" width="228" height="228" rx="58"/></clipPath></defs>
<rect x="14" y="14" width="228" height="228" rx="58" fill="url(#lg-${theme.id})"/>
<g clip-path="url(#lc)"><path d="M0 190Q70 158 128 184T256 172V256H0Z" fill="${theme.hill[1]}"/>
${head(62, 122, 0.68, theme.a, false)}${head(194, 122, 0.68, theme.b, false)}</g>
<rect x="14" y="14" width="228" height="228" rx="58" fill="none" stroke="K" stroke-width="11"/>
${at(128, 108, 1, head(0, 0, 1, '#ffd98a') + hat, -4)}</svg>`.replaceAll('"K"', `"${theme.ink}"`);
}

const pine = (body, snow) => r(50, 112, 20, 28, 3, '#8a5a3a') + p('M60 60L104 116Q60 128 16 116Z', body) + p('M60 34L96 84Q60 96 24 84Z', body) + p('M60 6L86 52Q60 62 34 52Z', body) + (snow ? p('M60 6L74 30Q66 26 60 34Q52 26 46 30Z', '#fff') : '');
const box = (main, rib) => r(14, 56, 92, 78, 8, main) + r(6, 38, 108, 28, 8, main) + r(50, 38, 20, 96, 0, rib) + p('M60 38Q22 40 24 18Q40 4 60 38Q80 4 96 18Q98 40 60 38Z', rib);
const egg = (main, band) => p('M60 24C94 24 104 78 102 98C100 124 82 138 60 138S20 124 18 98C16 78 26 24 60 24Z', main) + line('M22 78L36 66L48 78L60 66L72 78L84 66L98 78', band, 8) + c(40, 106, 7, band, '') + c(60, 112, 7, band, '') + c(80, 106, 7, band, '');
const crown = (col, dots) => r(52, 78, 16, 62, 4, '#8a5a3a') + p('M60 8Q88 4 94 28Q116 38 106 62Q100 90 60 88Q20 90 14 62Q4 38 26 28Q32 4 60 8Z', col) + (dots ? [[38, 34], [74, 28], [88, 58], [54, 60], [30, 62]].map(([x, y]) => c(x, y, 6, dots, '')).join('') : '');

// Scenery, drawn in a 120 x 140 box standing on its bottom edge.
const PROPS = {
  tree: pine('#1f8a5b') + [[44, 48, '#ffc845'], [72, 80, '#e23b3b'], [44, 84, '#5cc8ff'], [34, 110, '#e23b3b'], [64, 112, '#ffc845'], [88, 108, '#5cc8ff']].map(([x, y, f]) => c(x, y, 6, f, 'stroke="K" stroke-width="3"')).join('') + at(60, 6, 0.9, p(STAR, '#ffc845')),
  snowtree: pine('#3b8f8a', true),
  snowman: c(60, 104, 34, '#fff') + c(60, 52, 25, '#fff') + line('M27 92L6 74M93 92L114 74') + c(52, 48, 3.5, 'K', '') + c(68, 48, 3.5, 'K', '') + p('M60 54L82 60L60 62Z', '#ff8b3d', 'stroke="K" stroke-width="3" stroke-linejoin="round"') + line('M38 72Q60 84 82 72', '#e23b3b', 11) + r(38, 22, 44, 8, 3, '#2b3358') + r(45, 0, 30, 24, 3, '#2b3358'),
  gift: box('#e23b3b', '#ffd45e'), gift2: box('#2fa36b', '#ffe9b0'),
  balloons: line('M34 60Q44 100 60 138M62 48V138M90 66Q78 104 60 138', 'K', 3) + c(32, 42, 24, '#ff5f7e') + c(90, 46, 22, '#4ab8ff') + c(62, 28, 26, '#ffd23f') + line('M50 18Q54 10 62 10', '#fff', 5),
  cake: r(12, 84, 96, 54, 10, '#ff9ec0') + r(26, 50, 68, 40, 10, '#fff2d6') + p('M26 62Q36 78 46 64Q58 82 70 64Q82 78 94 62V54Q60 44 26 54Z', '#ff5f8f') + r(55, 22, 10, 28, 3, '#4ab8ff') + p('M60 4Q70 16 60 22Q50 16 60 4Z', '#ffc42e'),
  blossom: line('M60 138Q54 98 60 70M58 96L30 66M60 82L90 56', 'K', 16) + line('M60 138Q54 98 60 70M58 96L30 66M60 82L90 56', '#8a5340', 8) + p('M60 6Q88 2 94 26Q118 36 106 60Q90 78 60 70Q30 80 14 60Q4 36 26 26Q32 2 60 6Z', '#ffb3cf') + flower(38, 34, 0.7, '#ff7fb0') + flower(80, 30, 0.6, '#fff') + flower(62, 52, 0.7, '#ff7fb0') + flower(90, 56, 0.5, '#fff'),
  envelope: r(14, 50, 92, 84, 8, '#d92b2b') + p('M14 58L60 98L106 58V50H14Z', '#ef4b43') + c(60, 94, 13, '#ffcf4a'),
  heart: at(60, 92, 3, p(HEART, '#f0386b', 'stroke="K" stroke-width="1.8" stroke-linejoin="round"') + line('M-15-14Q-11-20-6-17', '#ffb3c9', 3)),
  flowers: line('M28 138V92M60 138V70M92 138V96', 'K', 11) + line('M28 138V92M60 138V70M92 138V96', '#3f9b4f', 5) + flower(28, 86, 1, '#ff7fae') + flower(60, 58, 1.2, '#ffa94d', '#fff') + flower(92, 88, 1, '#b28cf0'),
  mask: p('M8 60Q60 34 112 60Q112 112 78 110Q66 106 60 92Q54 106 42 110Q8 112 8 60Z', '#ffcf3d') + p('M24 74Q38 64 50 80Q36 92 24 74Z', 'K', '') + p('M96 74Q82 64 70 80Q84 92 96 74Z', 'K', '') + p('M60 48Q42 20 58 4Q78 20 60 48Z', '#e0559f') + p('M56 48Q26 38 28 16Q52 18 56 48Z', '#18a884') + p('M64 48Q94 38 92 16Q68 18 64 48Z', '#4aa8ff') + line('M98 104V138'),
  powder: p('M30 84Q60 10 90 84Z', '#ff4fa3') + p('M4 92Q30 36 58 92Z', '#ffd23f') + p('M62 92Q90 40 116 92Z', '#36c2ce') + p('M2 90H118Q114 136 60 138Q6 136 2 90Z', '#c47a3f'),
  clover: line('M60 138Q64 104 60 78', 'K', 13) + line('M60 138Q64 104 60 78', '#1e8a44', 5) + [0, 90, 180, 270].map((a) => `<g transform="translate(60 66) rotate(${a + 45}) translate(0 -26) scale(1.35)">${p(HEART, '#35bd5f', 'stroke="K" stroke-width="3.6" stroke-linejoin="round"')}</g>`).join(''),
  pot: [[36, 66], [60, 58], [84, 66], [48, 54], [72, 52]].map(([x, y]) => c(x, y, 13, '#ffc933')).join('') + p('M14 78Q-2 138 60 138T106 78Z', '#33384f') + r(8, 68, 104, 16, 8, '#4a5070'),
  dome: r(20, 82, 80, 56, 4, '#f5e6c4') + p('M22 84Q18 50 60 30Q102 50 98 84Z', '#ffd25c') + p('M48 138V112Q60 96 72 112V138Z', '#5a4a9a') + line('M60 30V18') + c(60, 14, 5, '#ffd25c', 'stroke="K" stroke-width="3"') + r(2, 50, 16, 88, 4, '#fff3d8') + p('M0 52L10 28L20 52Z', '#ffd25c') + r(102, 50, 16, 88, 4, '#fff3d8') + p('M100 52L110 28L120 52Z', '#ffd25c'),
  fanous: c(60, 14, 9, 'none') + p('M34 48L60 22L86 48Z', '#e0a52e') + p('M34 48H86L96 80L84 114H36L24 80Z', '#ff8a4a') + p('M52 48L46 80L52 114H68L74 80L68 48Z', '#ffe58a') + r(30, 114, 60, 20, 5, '#e0a52e'),
  fish: p('M88 76L118 48V108Z', '#ff9f43') + p('M4 80Q42 30 96 80Q42 130 4 80Z', '#ff7a59') + p('M44 58Q58 80 44 103M64 62Q74 80 64 98', 'none') + c(26, 74, 6, 'K', ''),
  egg: egg('#ff9ec4', '#fff'), egg2: egg('#7fd0f5', '#ffe37a'),
  roundtree: crown('#55b858', '#86d86f'), falltree: crown('#ee7d33', '#ffc247'),
  coral: line('M60 138V60M60 110Q26 104 26 66M60 96Q96 92 96 50M26 84L10 66M96 72L110 58', 'K', 21) + line('M60 138V60M60 110Q26 104 26 66M60 96Q96 92 96 50M26 84L10 66M96 72L110 58', '#ff7fa8', 12),
  speaker: r(18, 8, 84, 130, 14, '#4b3b8f') + c(60, 40, 17, '#3fe0d0') + c(60, 96, 29, '#ff5a7a') + c(60, 96, 11, '#ffe07a'),
  rainbow: `<g transform="translate(60 128) scale(.86)">${line('M-46 0A46 46 0 0 1 46 0', 'K', 56)}${arcs(68, 8.6)}</g>` + c(12, 122, 16, '#fff') + c(30, 126, 12, '#fff') + c(108, 122, 16, '#fff') + c(90, 126, 12, '#fff'),
  planet: c(60, 72, 36, '#ff9f6b') + line('M30 60Q56 70 90 54M28 82Q60 96 92 80', '#ffc79e', 7) + `<ellipse cx="60" cy="74" rx="58" ry="14" fill="none" stroke="K" stroke-width="13" transform="rotate(-16 60 74)" stroke-dasharray="134 74" stroke-dashoffset="-18"/><ellipse cx="60" cy="74" rx="58" ry="14" fill="none" stroke="#ffe07a" stroke-width="6" transform="rotate(-16 60 74)" stroke-dasharray="134 74" stroke-dashoffset="-18"/>`,
  rocket: p('M48 112Q60 150 72 112Z', '#ffc42e') + p('M36 72L14 104L38 108ZM84 72L106 104L82 108Z', '#ff6a3d') + p('M60 4Q96 40 82 112H38Q24 40 60 4Z', '#f6f8ff') + p('M60 4Q76 20 82 40H38Q44 20 60 4Z', '#ff6a3d') + c(60, 64, 13, '#6fd3ff'),
  cat: line('M96 116Q122 110 112 78', 'K', 17) + line('M96 116Q122 110 112 78', '#ff9d4d', 8) + p('M28 138Q22 84 60 82T94 138Z', '#ff9d4d') + p('M24 24L42 36H76L94 24L96 62Q94 88 60 88T22 62Z', '#ff9d4d') + c(46, 58, 5, 'K', '') + c(74, 58, 5, 'K', '') + p('M55 66H65L60 72Z', '#ff6f8f', '') + line('M50 76Q56 80 60 73Q64 80 70 76', 'K', 4),
  yarn: c(60, 98, 38, '#f0699a') + line('M34 82Q64 84 82 126M28 100Q50 100 64 134M50 66Q80 74 94 108', '#ffb3cf', 6) + line('M92 124Q104 142 118 130', 'K', 5),
  palm: line('M58 138Q46 92 64 52', 'K', 19) + line('M58 138Q46 92 64 52', '#b9804c', 10) + p('M64 50Q30 22 4 58Q34 48 64 50Z', '#3fb868') + p('M64 50Q98 22 118 62Q92 48 64 50Z', '#3fb868') + p('M64 50Q40 4 16 18Q44 26 64 50Z', '#56cf7c') + p('M64 50Q80 2 106 16Q80 24 64 50Z', '#56cf7c') + c(58, 56, 8, '#8a5a3a') + c(72, 58, 8, '#8a5a3a'),
  umbrella: line('M60 30V138', 'K', 7) + p('M4 74Q10 16 60 16T116 74Q100 62 88 74Q74 62 60 74Q46 62 32 74Q20 62 4 74Z', '#ff5f5f') + p('M32 74Q34 24 60 16Q86 24 88 74Q74 62 60 74Q46 62 32 74Z', '#fff'),
  icecream: p('M34 70H86L60 138Z', '#eba85c') + line('M46 84L68 116M74 84L52 116', '#c07f38', 4) + c(42, 56, 21, '#ff9ec4') + c(78, 56, 21, '#a5e6d2') + c(60, 34, 23, '#fff2cf') + c(60, 10, 8, '#e23b3b'),
  books: r(10, 114, 100, 24, 5, '#e8593f') + r(18, 90, 88, 24, 5, '#3f8df5') + r(12, 66, 84, 24, 5, '#ffcd3c') + line('M22 126H40M30 102H48M24 78H42', '#fff', 5) + p('M56 64Q32 66 34 42Q46 32 56 42Q68 32 80 42Q82 66 56 64Z', '#ff5a5a') + line('M56 40Q56 30 64 24'),
  pencil: r(42, 34, 36, 78, 3, '#ffcd3c') + r(54, 34, 12, 78, 0, '#ffe189', '') + p('M42 112H78L60 140Z', '#ffe3c0') + r(42, 22, 36, 14, 2, '#c5cbe0') + r(42, 6, 36, 18, 7, '#ff8fae'),
  chest: p('M10 86Q10 50 40 50H80Q110 50 110 86Z', '#a8632f') + p('M20 88L32 74L46 86L60 72L76 86L90 74L102 88Z', '#ffc93f') + r(10, 86, 100, 52, 5, '#8a4e26') + r(50, 80, 20, 26, 4, '#ffc93f'),
  ship: line('M60 100V8', 'K', 7) + p('M60 14Q104 40 62 78Z', '#fff') + p('M58 20Q18 44 56 76Z', '#ffe3b8') + p('M4 96H116Q108 138 60 138T4 96Z', '#a8552f') + c(38, 114, 6, '#ffc93f') + c(60, 114, 6, '#ffc93f') + c(82, 114, 6, '#ffc93f') + p('M60 8L84 16L60 24Z', '#2a2f4f'),
  mooncake: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<circle cx="60" cy="56" r="15" fill="#e8a04a" stroke="K" stroke-width="5" transform="rotate(${a} 60 88)"/>`).join('') + c(60, 88, 34, '#f5bd68', '') + c(60, 88, 24, 'none', 'stroke="#b8702a" stroke-width="5"') + flower(60, 88, 0.8, '#ffd98a', '#e8a04a'),
  diya: p('M60 22Q88 60 60 82Q32 60 60 22Z', '#ffc42e') + p('M60 46Q72 64 60 78Q48 64 60 46Z', '#fff2b0', '') + p('M6 88Q60 70 114 88Q104 138 60 138T6 88Z', '#d8582c') + line('M26 108L38 118L50 108L60 118L70 108L82 118L94 108', '#ffd34d', 6),
  mushroom: p('M42 78Q38 138 60 138T78 78Z', '#fff2dc') + p('M8 82Q10 24 60 24T112 82Q60 98 8 82Z', '#e2452f') + c(40, 56, 9, '#fff', '') + c(72, 46, 10, '#fff', '') + c(88, 70, 7, '#fff', ''),
  pumpkin: line('M60 58Q58 38 74 32', 'K', 15) + line('M60 58Q58 38 74 32', '#4d9a44', 7) + p('M60 58Q18 42 8 90Q8 138 60 136Q112 138 112 90Q102 42 60 58Z', '#ff8a2b') + line('M40 58Q26 96 42 134M80 58Q94 96 78 134', '#d9661a', 5) + p('M34 86L46 72L54 88ZM86 86L74 72L66 88Z', 'K', '') + p('M30 102Q60 116 90 102Q80 128 60 126Q40 128 30 102Z', 'K', ''),
  ghost: p('M16 138V66Q16 16 60 16T104 66V138L89 122L75 138L60 122L45 138L31 122Z', '#fff') + `<ellipse cx="46" cy="64" rx="7" ry="10" fill="K"/><ellipse cx="74" cy="64" rx="7" ry="10" fill="K"/>`.replaceAll('"K"', '"K"') + c(60, 88, 9, 'K', '') + c(34, 80, 6, '#ffb3cf', '') + c(86, 80, 6, '#ffb3cf', ''),
  deadtree: line('M60 140Q54 96 62 60M58 98L26 66L12 70M30 70L28 42M62 72L92 44L108 48M88 48L90 20M62 60L52 28L40 20M56 38L68 12', 'K', 11),
  skull: p('M12 70Q12 20 60 20T108 70Q108 98 86 104V130Q60 142 34 130V104Q12 98 12 70Z', '#fff') + flower(40, 72, 0.95, '#ff5f9e', '#2b1450') + flower(80, 72, 0.95, '#2fd0c0', '#2b1450') + at(60, 94, 0.5, p(HEART, '#f0801f', '')) + line('M42 116H78M52 110V122M60 110V122M68 110V122', 'K', 4) + flower(60, 32, 0.5, '#ffb020'),
  marigolds: line('M34 138V100M66 138V74M94 138V104', 'K', 11) + line('M34 138V100M66 138V74M94 138V104', '#3f9b4f', 5) + flower(34, 92, 1.2, '#ffb020', '#e8641b') + flower(66, 60, 1.4, '#f0801f') + flower(94, 96, 1.1, '#ffb020', '#e8641b'),
  pie: p('M8 96H112L96 136H24Z', '#c9d0dd') + p('M4 98Q10 62 60 62T116 98Z', '#e8a44e') + line('M30 90L46 68M52 94L70 66M78 94L92 74M28 74L54 94M56 66L88 94', '#b8702a', 5),
  menorah: line('M60 138V46M14 48Q14 100 60 100T106 48M30 48Q30 84 60 84T90 48M46 48Q46 68 60 68T74 48M36 138H84', 'K', 12) + line('M60 138V46M14 48Q14 100 60 100T106 48M30 48Q30 84 60 84T90 48M46 48Q46 68 60 68T74 48M36 138H84', '#ffd45e', 6) + [14, 30, 46, 60, 74, 90, 106].map((x) => p(`M${x} ${x === 60 ? 16 : 24}Q${x + 9} 38 ${x} 44Q${x - 9} 38 ${x} ${x === 60 ? 16 : 24}Z`, '#ff9a3d', 'stroke="K" stroke-width="3"')).join(''),
  dreidel: r(53, 10, 14, 36, 4, '#ffd45e') + p('M22 46H98V96L60 138L22 96Z', '#4b86f0') + at(60, 78, 1.1, p(STAR, '#ffd45e', '')),
};

export function prop(name, ink) {
  return `<svg viewBox="-4 -14 128 156" aria-hidden="true">${PROPS[name] ?? ''}</svg>`.replaceAll('"K"', `"${ink}"`);
}
export const propNames = Object.keys(PROPS);
export const hatNames = Object.keys(HATS);

export const FLY = {
  sleigh: '<svg viewBox="0 0 330 90" aria-hidden="true"><g fill="K"><path d="M10 40Q0 62 24 66H84Q104 66 104 38L92 44Q90 30 78 40H40Q30 20 10 40Z"/><path d="M8 78H100Q118 78 112 66" fill="none" stroke="K" stroke-width="5" stroke-linecap="round"/><circle cx="62" cy="20" r="10"/><path d="M46 44Q48 26 62 28T80 44ZM54 14Q62-6 78 8L72 16Z"/><path d="M22 42Q8 16 34 14T44 40Z"/></g><path d="M100 44Q150 30 186 42T272 40" fill="none" stroke="K" stroke-width="2.5"/><g fill="K" id="d"><path d="M168 40Q188 34 206 38L216 20L230 24L228 34L218 36L212 52L220 70L214 72L202 54L184 54L170 72L165 69L172 52Z"/><path d="M218 22L212 6M215 13L206 8M221 21L228 6M225 13L234 9" stroke="K" stroke-width="3" stroke-linecap="round"/></g><g transform="translate(82 -2)" fill="K"><path d="M168 40Q188 34 206 38L216 20L230 24L228 34L218 36L212 52L220 70L214 72L202 54L184 54L170 72L165 69L172 52Z"/><path d="M218 22L212 6M215 13L206 8M221 21L228 6M225 13L234 9" stroke="K" stroke-width="3" stroke-linecap="round"/><circle cx="231" cy="27" r="4" fill="#ff5a4a"/></g></svg>',
  rocket: `<svg viewBox="-20 -14 160 170" aria-hidden="true"><g transform="rotate(80 60 70)">${PROPS.rocket}</g></svg>`,
};
export const fly = (name, ink) => (FLY[name] ?? '').replaceAll('"K"', `"${ink}"`);

// Backgrounds shared by the home tiles and the desktop icons.
export const BACKDROPS = {
  sunset: ['#ff9a5a', '#ff5f8f', 'rays'], mint: ['#8df0c8', '#2fb8a0', 'dots'], sky: ['#8fdcff', '#3f8df5', 'clouds'],
  grape: ['#b993ff', '#6a3fd0', 'stars'], lemon: ['#ffe873', '#ffb52e', 'rays'], berry: ['#ff8fb8', '#d92f6f', 'hearts'],
  lime: ['#d2f36b', '#63b838', 'stripes'], frost: ['#d8f3ff', '#79b8ea', 'snow'], lava: ['#ff8a4a', '#c9283a', 'stripes'],
  galaxy: ['#5a4ad0', '#1c1656', 'stars'], candy: ['#ffc2e2', '#a88bff', 'checks'], slate: ['#8fa3c4', '#4a5b80', 'dots'],
};
const spread = (draw) => [[30, 34], [92, 20], [158, 44], [222, 24], [58, 96], [196, 100], [24, 160], [232, 164], [70, 214], [190, 222], [128, 78]].map(([x, y], i) => draw(x, y, i)).join('');
const W = 'fill="#fff" fill-opacity=".34"';
const PATTERNS = {
  dots: () => spread((x, y, i) => `<circle cx="${x}" cy="${y}" r="${8 + (i % 3) * 5}" ${W}/>`),
  stars: () => spread((x, y, i) => `<path d="${STAR}" transform="translate(${x} ${y}) rotate(${i * 23}) scale(${0.5 + (i % 3) * 0.3})" ${W}/>`),
  hearts: () => spread((x, y, i) => `<path d="${HEART}" transform="translate(${x} ${y}) rotate(${(i % 5) * 12 - 24}) scale(${0.5 + (i % 3) * 0.25})" ${W}/>`),
  snow: () => spread((x, y, i) => `<g transform="translate(${x} ${y}) scale(${0.7 + (i % 3) * 0.3})" stroke="#fff" stroke-opacity=".8" stroke-width="4" stroke-linecap="round"><path d="M0-14V14M-12-7L12 7M12-7L-12 7"/></g>`),
  clouds: () => [[50, 60, 1], [190, 40, 0.8], [220, 130, 1], [30, 150, 0.8]].map(([x, y, s]) => `<path d="M-34 14A15 15 0 0 1-28-14A22 22 0 0 1 14-18A17 17 0 0 1 34 14Z" transform="translate(${x} ${y}) scale(${s})" fill="#fff" fill-opacity=".6"/>`).join(''),
  stripes: () => [-60, 10, 80, 150, 220, 290].map((x) => `<path d="M${x} 256L${x + 90} 0H${x + 124}L${x + 34} 256Z" fill="#fff" fill-opacity=".2"/>`).join(''),
  rays: () => Array.from({ length: 12 }, (_, i) => `<path d="M128 150L104-120H152Z" transform="rotate(${i * 30} 128 150)" fill="#fff" fill-opacity=".22"/>`).join(''),
  checks: () => Array.from({ length: 32 }, (_, i) => `<rect x="${(i % 4) * 64 + (Math.floor(i / 4) % 2) * 32}" y="${Math.floor(i / 4) * 32}" width="32" height="32" fill="#fff" fill-opacity=".22"/>`).join(''),
};
export function backdrop(name) {
  const [from, to, pattern] = BACKDROPS[name] ?? BACKDROPS.sky;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="256" height="256" fill="url(#g)"/>${PATTERNS[pattern]()}</svg>`;
}
export const backdropFor = (account) => account.bg ?? Object.keys(BACKDROPS)[Number(BigInt(account.id) % 10n)];
export const asUrl = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
