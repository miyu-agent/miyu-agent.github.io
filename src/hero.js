/* 首屏原型的脚本：语言、桌面版下载菜单、终端版安装页签、两张预览图互换、开场动画、滚动联动。
   开场：打出「$ miyu」→ 字符画圆盘从圆心一圈圈解码 → 圆盘缩小飞进左上角 logo，同时主界面淡入。
   圆盘只在开场出现，结束后隐藏、停止绘制，不再响应鼠标。 */
(() => {
'use strict';
const root = document.documentElement;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SYMS = '{}[]<>/\\=+*#$%&;:?!~^|01';
const rnd = s => s[(Math.random() * s.length) | 0];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ICONS = window.OS_ICONS || {};
const icon = (k, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k] || ''}"/></svg>`;
$$('path[data-icon]').forEach(p => p.setAttribute('d', ICONS[p.dataset.icon] || ''));

/* ---------- colors ---------- */
const col = {};
function readColors(){ const cs = getComputedStyle(root); for (const k of ['ink', 'mute', 'faint', 'paper']) col[k] = cs.getPropertyValue('--' + k).trim(); }
readColors();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readColors);

/* ---------- language ---------- */
const langBtns = $$('.nav .seg button');
const onLang = [];
function setLang(l, chosen){
  root.dataset.lang = l; root.lang = l === 'zh' ? 'zh-CN' : 'en';
  langBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $$('[data-href-en]').forEach(a => { if (!a.dataset.hrefZh) a.dataset.hrefZh = a.getAttribute('href'); a.href = l === 'en' ? a.dataset.hrefEn : a.dataset.hrefZh; });
  if (chosen) { try { localStorage.setItem('miyu-lang-chosen', l); } catch (e) {} }
  onLang.forEach(f => f());
  document.dispatchEvent(new Event('miyu:lang'));
}
langBtns.forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang, true)));

/* ---------- the visitor's system ---------- */
const ua = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent;
const os = /win/i.test(ua) ? 'windows' : /mac|iphone|ipad/i.test(ua) ? 'macos' : 'linux';
const OS_NAME = { linux: 'Linux', macos: 'macOS', windows: 'Windows' }, OS_ICON = { linux: 'linux', macos: 'apple', windows: 'windows' };
$$('[data-os-name]').forEach(e => { e.textContent = OS_NAME[os]; });
$('#dl-os-icon').setAttribute('d', ICONS[OS_ICON[os]] || '');

/* ---------- desktop download ----------
   Release assets: miyu-agent-desktop-<ver>-<os>-<arch>.<ext>. macOS ships Apple silicon only, Windows x86_64 only,
   Linux both arches in three package formats. A browser reports "Linux" but not the distro, so on Linux the
   button opens the menu instead of guessing; a distro word in the UA, when there is one, only marks a row.
   正式版：VER 由 build.py 在生成页面时从最新发行版填进来。 */
const VER = '2026.11.0-rc.8';
const asset = (o, arch, ext) => `https://github.com/miyu-agent/miyu/releases/download/v${VER}/miyu-agent-desktop-${VER}-${o}-${arch}.${ext}`;
const rawUA = navigator.userAgent;
let arch = /aarch64|arm64|armv8/i.test(rawUA) ? 'aarch64' : 'x86_64';
const distro = /ubuntu|debian|mint|pop!?_os|elementary|deepin|kali/i.test(rawUA) ? 'deb' : /fedora|suse|red ?hat|centos|rocky|alma/i.test(rawUA) ? 'rpm' : /arch|manjaro|endeavour|cachyos/i.test(rawUA) ? 'pkg.tar.zst' : '';
const dl = $('#dl'), dlMain = $('#dl-main'), dlMore = $('#dl-more'), menu = $('#dl-menu');
const t2 = (zh, en) => `<span lang="zh">${zh}</span><span lang="en">${en}</span>`;
const LINUX = [
  ['deb', ['debian', 'ubuntu'], 'Debian / Ubuntu', 'Debian / Ubuntu'],
  ['rpm', ['fedora', 'opensuse'], 'Fedora / openSUSE', 'Fedora / openSUSE'],
  ['pkg.tar.zst', ['archlinux'], 'Arch Linux', 'Arch Linux'],
];
function menuHTML(){
  const linux = `<h4>${icon('linux')}Linux<span class="sub">${t2('选你的发行版', 'pick your distro')}</span><span class="arch" role="group" aria-label="CPU">${['x86_64', 'aarch64'].map(a => `<button data-arch="${a}" aria-pressed="${a === arch}">${a}</button>`).join('')}</span></h4>`
    + LINUX.map(([ext, icons, zh, en]) => `<a href="${asset('linux', arch, ext)}">${icon(icons[0])}${t2(zh, en)}${ext === distro ? `<span class="hint">${t2('可能是你的', 'likely yours')}</span>` : ''}<small>.${ext}</small></a>`).join('');
  const mac = `<h4>${icon('apple')}macOS</h4><a href="${asset('macos', 'aarch64', 'dmg')}">${t2('Apple 芯片（M1 及以后）', 'Apple silicon (M1 and later)')}<small>.dmg</small></a>`;
  const win = `<h4>${icon('windows')}Windows</h4><a href="${asset('windows', 'x86_64', 'msi')}">Windows 10 / 11 · x64<small>.msi</small></a>`;
  const groups = os === 'linux' ? [linux, mac, win] : os === 'macos' ? [mac, win, linux] : [win, mac, linux];
  return groups.join('<hr>') + `<hr><a class="all" href="https://github.com/miyu-agent/miyu/releases">${t2('全部版本和单独的组件', 'All releases and components')}<small>↗</small></a>`;
}
function openMenu(trigger){
  menu.innerHTML = menuHTML(); menu.hidden = false; trigger.setAttribute('aria-expanded', 'true');
  menu.querySelectorAll('.arch button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); arch = b.dataset.arch; openMenu(trigger); }));
}
function closeMenu(){ menu.hidden = true; dlMain.setAttribute('aria-expanded', 'false'); dlMore.setAttribute('aria-expanded', 'false'); }
const toggle = trigger => e => { e.preventDefault(); e.stopPropagation(); menu.hidden ? openMenu(trigger) : closeMenu(); };
if (os === 'linux'){
  dl.classList.add('ask'); dlMain.setAttribute('aria-haspopup', 'true'); dlMain.setAttribute('aria-expanded', 'false');
  dlMain.addEventListener('click', toggle(dlMain));
} else {
  dlMain.href = os === 'macos' ? asset('macos', 'aarch64', 'dmg') : asset('windows', 'x86_64', 'msi');
  dlMore.addEventListener('click', toggle(dlMore));
}
document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden){ closeMenu(); (os === 'linux' ? dlMain : dlMore).focus(); } });

/* ---------- terminal edition: one-liners ---------- */
const CMDS = {
  script: 'curl -fsSL https://shorin.xyz/miyusetup | sh',
  win: '& ([scriptblock]::Create((irm https://shorin.xyz/miyusetupforwindows)))',
  aur: 'paru -S miyu-agent',
  brew: 'brew install miyu-agent/tap/miyu-agent',
};
const tabs = $$('.copy .tabs button'), cmd = $('#cmd');
function pick(k){ tabs.forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === k))); cmd.textContent = CMDS[k]; cmd.classList.toggle('ps', k === 'win'); cmd.scrollLeft = 0; }
tabs.forEach(b => b.addEventListener('click', () => pick(b.dataset.k)));
pick(os === 'windows' ? 'win' : 'script');
$('#copy').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(cmd.textContent); b.textContent = 'copied'; }
  catch (err) { getSelection().selectAllChildren(cmd); b.textContent = 'ctrl+c'; }
  setTimeout(() => { b.textContent = 'copy'; }, 1600);
});

/* ---------- two previews: click (or Enter on) the one behind to bring it forward ---------- */
const shots = $$('.shot-wrap');
let swapT = 0;
function swap(){
  root.classList.add('swapping'); clearTimeout(swapT);
  shots.forEach(s => {
    const front = s.classList.contains('back');
    s.classList.toggle('front', front); s.classList.toggle('back', !front);
    s.tabIndex = front ? -1 : 0;
    if (front){ s.removeAttribute('role'); s.removeAttribute('aria-label'); }
    else { s.setAttribute('role', 'button'); s.setAttribute('aria-label', s.dataset.k === 'tui' ? '切到终端界面 / Show the terminal UI' : '切到网页界面 / Show the web UI'); }
  });
  swapT = setTimeout(() => root.classList.remove('swapping'), 750);
}
shots.forEach(s => {
  s.addEventListener('click', () => { if (s.classList.contains('back') && !playing) swap(); });
  s.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && s.classList.contains('back')){ e.preventDefault(); swap(); } });
});

/* ---------- glyph disc (intro only) ---------- */
// 220×220, one bit a cell: the old black-disc logo (src/make_mask.sh)
const N = 220, raw = atob(window.MIYU_MASK), bits = new Uint8Array(N * N);
for (let i = 0; i < N * N; i++) bits[i] = (raw.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
const cv = $('#disc'), ctx = cv.getContext('2d');
const COLS = 72;
const D = { S: 0, cw: 0, chh: 0, rows: 0, cells: [], anim: null, on: false, hold: true };
const introSize = () => Math.round(Math.min(innerHeight * .62, innerWidth * .86, 540));

function setFont(){ ctx.font = `500 ${(D.cw * 1.32).toFixed(2)}px "Martian Mono", ui-monospace, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; }
function layoutDisc(){
  const S = introSize(), dpr = Math.min(2, devicePixelRatio || 1);
  D.S = S; cv.style.width = cv.style.height = S + 'px';
  cv.width = S * dpr; cv.height = S * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  D.cw = S / COLS; D.chh = D.cw * 1.5;
  const rows = Math.floor(S / D.chh), oy = (S - rows * D.chh) / 2; D.rows = rows;
  D.cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++){
    let s = 0;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++){
      const u = Math.min(N - 1, ((x + (i + .5) / 3) / COLS * N) | 0), v = Math.min(N - 1, (((oy + (y + (j + .5) / 3) * D.chh) / S) * N) | 0);
      s += bits[v * N + u];
    }
    const cov = s / 9, kind = cov >= .5 ? 2 : cov > .12 ? 1 : 0;
    const px = (x + .5) * D.cw, py = oy + (y + .5) * D.chh, dx = px / S - .5, dy = py / S - .5;
    if (kind === 0 && dx * dx + dy * dy >= .25) continue;
    D.cells.push({ x, y, px, py, kind, r: Math.hypot(dx, dy) * 2, base: kind === 2 ? 'miyu'[(x + y * 3) % 4] : '·', g: rnd(SYMS), heat: 0, a0: 0, a1: 0 });
  }
  setFont();
  if (D.anim) D.anim.end = plan();
}
// decode from the centre outwards: each cell scrambles for a moment, then settles on its letter
function plan(){
  let end = 0;
  for (const c of D.cells){ c.a0 = c.r * 850 + Math.random() * 140; c.a1 = c.a0 + 260 + Math.random() * 300; if (c.kind > 0) end = Math.max(end, c.a1); }
  return end + 80;
}
function playDisc(){ return new Promise(resolve => { D.hold = false; D.anim = { t0: performance.now(), end: plan(), resolve }; }); }
function finishDisc(){ D.hold = false; if (!D.anim) return; const r = D.anim.resolve; D.anim = null; r(); }
function draw(now){
  if (!D.on) return;
  requestAnimationFrame(draw);
  ctx.clearRect(0, 0, D.S, D.S);
  if (D.hold || !D.S) return;
  const A = D.anim, t = A ? now - A.t0 : Infinity;
  if (A && t > A.end) finishDisc();
  for (const c of D.cells){
    let ch, a = 1, color = col.ink;
    if (t < c.a0) continue;
    if (t < c.a1){ if (Math.random() < .3) c.g = rnd(SYMS); ch = c.g; color = col.faint; a = c.kind === 0 ? .7 : 1; }
    else if (c.kind === 0) continue;
    else { ch = c.base; if (c.kind === 1) a = .4; }
    ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fillText(ch, c.px, c.py);
  }
  ctx.globalAlpha = 1;
}
function discCenter(){ cv.style.transform = `translate(${(innerWidth - D.S) / 2}px,${innerHeight * .48 - D.S / 2}px)`; }
// fly into the nav logo; the logo image fades in underneath as the glyphs fade out
function discToLogo(){
  const r = $('#brand-logo').getBoundingClientRect(), k = r.width / D.S;
  cv.style.transform = `translate(${r.left}px,${r.top}px) scale(${k})`;
}
function stopDisc(){ D.on = false; D.anim = null; cv.style.transform = ''; }

/* ---------- intro ---------- */
let playing = false, skipped = false;
const timers = [];
const wait = ms => new Promise(r => timers.push(setTimeout(r, ms)));
const bootline = $('#bootline');
const SKIP_EVENTS = ['keydown', 'pointerdown', 'wheel', 'touchstart'];

async function typeCommand(){
  bootline.style.top = Math.max(12, innerHeight * .48 - D.S / 2 - 46) + 'px';
  bootline.classList.add('on');
  await wait(380); if (skipped) return;
  const txt = $('#boottxt');
  for (const ch of 'miyu'){ txt.textContent += ch; await wait(85 + Math.random() * 50); if (skipped) return; }
  await wait(300);
}
async function intro(){
  if (!root.classList.contains('pre')){ done(); return; }
  playing = true;
  SKIP_EVENTS.forEach(ev => addEventListener(ev, skip, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', onHidden);
  layoutDisc(); discCenter(); D.on = true; requestAnimationFrame(draw);
  // wait for the mono font so the glyphs come out in the right face (but never long)
  await Promise.race([document.fonts.ready, wait(700)]); setFont(); if (skipped) return;
  await wait(60); if (skipped) return;
  await typeCommand(); if (skipped) return;
  await playDisc(); if (skipped) return;
  await wait(260); if (skipped) return;
  root.classList.add('flying'); bootline.classList.remove('on');
  void root.offsetWidth; discToLogo();   // the disc leaves first ...
  await wait(380); if (skipped) return;
  root.classList.remove('pre');          // ... then nav, copy and previews come in behind it
  await wait(700); if (skipped) return;
  root.classList.remove('flying'); stopDisc();
  await wait(700); if (skipped) return;
  done();
}
function onHidden(){ if (document.hidden) skip(); }
function skip(e){
  if (!playing || skipped) return;
  if (e && e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
  skipped = true; timers.forEach(clearTimeout); finishDisc(); stopDisc();
  root.classList.add('instant'); root.classList.remove('pre', 'flying'); bootline.classList.remove('on');
  void root.offsetWidth;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('instant')));
  done();
}
function done(){
  playing = false; root.classList.add('settled');
  SKIP_EVENTS.forEach(ev => removeEventListener(ev, skip, { capture: true }));
  document.removeEventListener('visibilitychange', onHidden);
  try { sessionStorage.setItem('miyu-intro-seen', '1'); } catch (e) {}
}
addEventListener('resize', () => { if (playing && root.classList.contains('pre')){ layoutDisc(); discCenter(); } });
document.fonts.ready.then(() => { if (D.on) setFont(); });

/* ---------- scroll: the previews straighten and drift apart, the next section fades in ---------- */
let sTick = false;
addEventListener('scroll', () => {
  if (sTick) return; sTick = true;
  requestAnimationFrame(() => { sTick = false; root.style.setProperty('--sp', clamp(scrollY / 320, 0, 1).toFixed(4)); });
}, { passive: true });
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .2 });
$$('.fadein').forEach(el => io.observe(el));

setLang(root.dataset.lang === 'en' ? 'en' : 'zh');
if (reduce) root.classList.remove('pre');
intro();
})();
