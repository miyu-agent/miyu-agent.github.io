/* 首屏以下各板块的脚本：入场（标题解码、画面升起）、复制命令、预设、通讯平台、视频按需播放、首屏截图的大图。 */
(() => {
'use strict';
const root = document.documentElement;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GL = '{}[]<>/\\=+*#$%&;:?!~^|01';
const rnd = s => s[(Math.random() * s.length) | 0];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lang = () => root.dataset.lang === 'en' ? 'en' : 'zh';
const L = o => o[lang()];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const onLang = [];
const press = (all, b) => all.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
const tx = v => typeof v === 'string' ? v : L(v);
document.addEventListener('miyu:lang', () => onLang.forEach(f => f()));

/* ---------- reveal: headings decode once, the text follows, visuals rise and settle ---------- */
// a heading lives in one span per clause, so a narrow column breaks at the comma rather than mid-word
function clauses(s){
  if (s._ph) return s._ph;
  const final = s.textContent; s.textContent = '';
  return s._ph = final.split(/(?<=，)/).map(t => { const e = document.createElement('span'); e.className = 'ph'; e.textContent = t; s.appendChild(e); return { e, t: [...t] }; });
}
function decode(h){
  h.querySelectorAll('[lang]').forEach(s => {
    const ph = clauses(s), n = ph.reduce((a, p) => a + p.t.length, 0), t0 = performance.now(), dur = 700;
    let k = 0;
    ph.forEach(p => { p.at = p.t.map(() => 80 + (k++ / n) * dur * .7 + Math.random() * dur * .3); });
    (function tick(now){
      const t = now - t0; let done = true;
      ph.forEach(p => { p.e.textContent = p.t.map((c, i) => { if (t >= p.at[i] || c === ' ') return c; done = false; return rnd(GL); }).join(''); });
      if (!done) requestAnimationFrame(tick);
    })(t0);
  });
}
$$('.chap-t h2').forEach(h => h.querySelectorAll('[lang]').forEach(clauses));
if (!reduce){
  root.classList.add('js');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    const h = e.target.querySelector(':scope > h2'); if (h) decode(h);
  }), { threshold: .18, rootMargin: '0px 0px -8% 0px' });
  $$('.rise,.chap-t').forEach(el => io.observe(el));
}

/* ---------- copy a command ---------- */
$$('.cli').forEach(b => b.addEventListener('click', async () => {
  const cp = b.querySelector('.cp');
  try { await navigator.clipboard.writeText(b.querySelector('code').textContent); cp.textContent = 'copied'; }
  catch (e) { getSelection().selectAllChildren(b.querySelector('code')); cp.textContent = 'ctrl+c'; }
  setTimeout(() => { cp.textContent = 'copy'; }, 1600);
}));

/* ---------- LiteMiyu install tabs ---------- */
const LITE = { script: 'curl -fsSL https://shorin.xyz/litemiyusetup | sh', aur: 'paru -S litemiyu-bin', brew: 'brew install miyu-agent/tap/litemiyu' };
$$('.tabs[data-cmds="lite"]').forEach(tabs => {
  const box = tabs.closest('.install'), code = box.querySelector('code'), btns = [...tabs.querySelectorAll('button')];
  const pick = k => { btns.forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === k))); code.textContent = LITE[k]; code.scrollLeft = 0; };
  btns.forEach(b => b.addEventListener('click', () => pick(b.dataset.k)));
  pick('script');
  box.querySelector('.copybtn').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(code.textContent); b.textContent = 'copied'; }
    catch (err) { getSelection().selectAllChildren(code); b.textContent = 'ctrl+c'; }
    setTimeout(() => { b.textContent = 'copy'; }, 1600);
  });
});

/* ---------- 01 lightweight: resources while working (benchmark "light use": the same 30-minute real session replayed, fake model, mean of 2 runs) ---------- */
const RUNS = [
  { n: 'LiteMiyu', cpu: 15.0, mem: 4.7, me: 1 },
  { n: 'Miyu', cpu: 24.6, mem: 24.2, me: 1 },
  { n: 'pi', cpu: 41.3, mem: 140.1 },
  { n: 'jcode', cpu: 42.7, mem: 97.0 },
  { n: 'Claude Code', cpu: 40.3, mem: 294.9 },
  { n: 'Kimi Code', cpu: 52.6, mem: 372.4 },
  { n: 'opencode', cpu: 70.3, mem: 461.4 },
  { n: 'codex', cpu: 118.4, mem: 487.3 },
  { n: 'hermes agent', cpu: 102.2, mem: 488.8 },
  { n: 'qwen-code', cpu: 129.2, mem: 643.4 },
  { n: 'dsh', cpu: 172.1, mem: 966.0 },
  { n: 'cline', cpu: 197.5, mem: 611.3 },
  { n: 'ZCode', cpu: 277.8, mem: 2314.5 },
];
const METRICS = {
  mem: { max: 2400, ticks: [0, 500, 1000, 1500, 2000], unit: ' MiB', note: { zh: 'MiB · 干活半小时里内存（PSS）的中位数', en: 'MiB · median memory (PSS) over 30 minutes of work' } },
  cpu: { max: 290, ticks: [0, 50, 100, 150, 200, 250], unit: ' s', note: { zh: '秒 · 干活半小时用掉的 CPU 时间', en: 'seconds · CPU time used over 30 minutes of work' } },
};
let metric = 'mem', chartShown = reduce;
const bars = $('#bars');
// leave room for the widest value label after the bar
const barSpan = () => { const t = bars.querySelector('.track'); return Math.max(40, t.clientWidth - Math.max(...[...bars.querySelectorAll('.val')].map(v => v.offsetWidth)) - 12); };
function renderChart(){
  const m = METRICS[metric];
  $('#unit').textContent = L(m.note);
  bars.innerHTML = [...RUNS].sort((a, b) => a[metric] - b[metric]).map((r, i) => `<div class="bar-row${r.me ? ' me' : ''}"><span class="nm">${esc(r.n)}</span><span class="track"><span class="bar" data-f="${r[metric] / m.max}" style="--d:${(i * .06).toFixed(2)}s"></span><span class="val">${r[metric].toFixed(1)}${m.unit}</span></span></div>`).join('');
  const s = barSpan();
  // thin the ticks out on narrow screens so the labels never touch
  const step = m.ticks[1] / m.max * s < 36 ? 2 : 1;
  $('#axis div').innerHTML = m.ticks.filter((v, i) => i % step === 0).map(v => `<span style="left:${(v / m.max * s).toFixed(1)}px">${v}</span>`).join('');
  growBars();
}
function growBars(){
  if (!chartShown) return;
  const s = barSpan();
  requestAnimationFrame(() => requestAnimationFrame(() => bars.querySelectorAll('.bar').forEach(b => b.style.width = Math.max(2, b.dataset.f * s).toFixed(1) + 'px')));
}
const mBtns = $$('#metric button');
mBtns.forEach(b => b.addEventListener('click', () => { metric = b.dataset.m; press(mBtns, b); renderChart(); }));
onLang.push(renderChart);
new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting){ o.disconnect(); chartShown = true; growBars(); } }), { threshold: .3 }).observe(bars);
let chartW = 0;
new ResizeObserver(es => { const w = Math.round(es[0].contentRect.width); if (w !== chartW){ chartW = w; renderChart(); } }).observe(bars);

/* ---------- 02 under load: five harnesses, same fake model and standard turn ----------
   line charts over load level; null = no data, 'x' = never came up, { v, est } = estimate */
const EST = { zh: '内存不足 · 推算', en: 'out of memory · est.' };
const DOWN = { zh: '没起来', en: 'didn’t start' };
const REF = { zh: '参照', en: 'ref' };
const ms = v => (v < 10 ? +v.toFixed(1) : Math.round(v)) + '';
const DUEL = [
  { t: { zh: '交互速度', en: 'Interaction speed' }, s: { zh: '四种压力下按键到字上屏，毫秒 · 越低越好', en: 'keypress to screen under four loads, ms · lower is better' },
    x: [{ zh: '空载', en: 'Idle' }, { zh: 'CPU 超订', en: 'CPU ×16' }, { zh: '2000 线程', en: '2k threads' }, { zh: '全叠加', en: 'All at once' }],
    xs: [{ zh: '空载', en: 'Idle' }, { zh: 'CPU', en: 'CPU' }, { zh: '线程', en: 'Thr' }, { zh: '叠加', en: 'All' }],
    y: { log: 1, min: .05, max: 2500, ticks: [.1, 1, 10, 100, 1000] }, f: ms, ref: 'cat',
    ser: { cat: [.1, 1.6, 72, .7], codex: [28, 503, 169, 203], opencode: [15, 90, 'x', 1314], dsh: [14, 39, 'x', 'x'], pi: [.8, 13, 93, 15], Miyu: [.7, 13, 77, 10] } },
  { t: { zh: '多会话吞吐量', en: 'Multi-session throughput' }, s: { zh: '每秒完成几轮 · 越高越好', en: 'turns per second · higher is better' },
    x: [{ zh: '50 个会话', en: '50 sessions' }, { zh: '200 个会话', en: '200 sessions' }],
    xs: [{ zh: '50 个', en: '50' }, { zh: '200 个', en: '200' }],
    y: { log: 1, min: 1, max: 400, ticks: [1, 10, 100] }, f: ms,
    ser: { opencode: [2.6, 2.7], dsh: [16.7, 14.6], codex: [18.2, 16.7], pi: [117, { v: 120, est: 1 }], Miyu: [112, 165] } },
  { t: { zh: '并行会话的内存占用', en: 'Memory with parallel sessions' }, s: { zh: '跑完歇着时 · 越少越好', en: 'idle after the run · lower is better' },
    x: [{ zh: '50 个会话', en: '50 sessions' }, { zh: '200 个会话', en: '200 sessions' }],
    xs: [{ zh: '50 个', en: '50' }, { zh: '200 个', en: '200' }],
    y: { log: 1, min: 50, max: 25000, ticks: [100, 1000, 10000] }, f: v => v >= 1000 ? +(v / 1000).toFixed(1) + ' GB' : Math.round(v) + ' MB',
    ser: { opencode: [692, 894], codex: [668, 965], dsh: [532, 762], pi: [3647, { v: 14588, est: 1 }], Miyu: [77, 219] } },
  { t: { zh: '万轮会话处理速度', en: '10,000-turn session' }, s: { zh: '一个会话连跑 1 万轮，每步耗时，毫秒 · 越短越好', en: 'time per step, ms · lower is better' },
    x: [{ zh: '开始', en: 'Start' }, { zh: '10 万', en: '100k' }, { zh: '17 万 token', en: '170k tokens' }],
    xs: [{ zh: '开始', en: 'Start' }, { zh: '10 万', en: '100k' }, { zh: '17 万', en: '170k' }],
    y: { min: 0, max: 100, ticks: [0, 25, 50, 75, 100] }, f: ms,
    ser: { codex: [86, 83, 92], dsh: [27, 52, null], opencode: [26, 44, 64], pi: [5.6, 24, 30], Miyu: [3.3, 6.4, 12] } },
];
let duelShown = reduce;
const mctx = document.createElement('canvas').getContext('2d');
function textW(t, bold){ mctx.font = `${bold ? 700 : 500} 10.5px "Martian Mono", ui-monospace, monospace`; return mctx.measureText(t).width; }
function lineChart(m, W){
  const H = W < 440 ? 220 : 236, n = m.x.length;
  const endTxt = (name, vals) => { const k = vals.findLastIndex(v => v != null); const v = vals[k];
    return `${name === m.ref ? `${name} ${tx(REF)}` : name} ${v === 'x' ? tx(DOWN) : m.f(v.v ?? v)}`; };
  const need = Math.max(...Object.entries(m.ser).map(([k, v]) => textW(endTxt(k, v), k === 'Miyu')), textW(tx(EST)));
  const L = 34, Rg = Math.min(Math.ceil(need * 1.05) + 18, W * .5), T = 16, B = 30, pw = W - L - Rg, ph = H - T - B;
  const inset = n > 2 ? 12 : 0;
  const xl = m.xs && m.x.reduce((w, x) => w + textW(x[lang()]) * 1.1 + 16, 0) > pw - 2 * inset ? m.xs : m.x;
  const X = i => L + (n === 1 ? pw / 2 : inset + i * (pw - 2 * inset) / (n - 1));
  const lg = Math.log10, Y = v => T + ph * (1 - (m.y.log ? (lg(v) - lg(m.y.min)) / (lg(m.y.max) - lg(m.y.min)) : (v - m.y.min) / (m.y.max - m.y.min)));
  const tick = v => m.y.log && v >= 1000 ? v / 1000 + 'k' : v;
  let g = `<g class="grid">${m.y.ticks.map(v => `<line x1="${L}" x2="${L + pw}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="tk" x="${L - 7}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end">${tick(v)}</text>`).join('')}`;
  g += xl.map((x, i) => `<text class="tk" x="${X(i).toFixed(1)}" y="${H - 8}" text-anchor="${inset || n === 1 ? 'middle' : i === 0 ? 'start' : 'end'}">${esc(x[lang()])}</text>`).join('') + '</g>';
  const labs = [];
  const sers = Object.entries(m.ser).map(([name, vals]) => {
    const pts = vals.map((v, i) => v == null || v === 'x' ? null : { i, x: X(i), y: Y(v.v ?? v), v: v.v ?? v, est: !!v.est });
    let path = '', est = '', prev = null;
    pts.forEach(p => {
      if (!p){ prev = null; return; }
      if (prev){ const seg = `M${prev.x.toFixed(1)},${prev.y.toFixed(1)}L${p.x.toFixed(1)},${p.y.toFixed(1)}`; if (p.est) est += seg; else path += seg; }
      prev = p;
    });
    const real = pts.filter(Boolean), last = real[real.length - 1];
    const downs = vals.map((v, i) => v === 'x' ? i : -1).filter(i => i >= 0);
    let body = `<path class="hit" d="${path}${est}"/><path class="ln" d="${path}"/>${est ? `<path class="ln est" d="${est}"/>` : ''}`;
    body += real.map(p => `<circle class="pt${p.est ? ' est' : ''}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${name === 'Miyu' ? 3.4 : 2.6}"/><text class="pv" x="${p.x.toFixed(1)}" y="${(p.y - 7).toFixed(1)}" text-anchor="${n > 1 && p.i === n - 1 ? 'end' : n > 1 && p.i === 0 ? 'start' : 'middle'}">${esc(m.f(p.v))}</text>`).join('');
    body += downs.map(i => `<text class="x" x="${X(i).toFixed(1)}" y="${T + 2}" text-anchor="middle">×</text>`).join('');
    const endDown = downs.length && downs[downs.length - 1] > (last ? last.i : -1);
    labs.push({ name, y: endDown ? T : last.y, from: endDown ? { x: X(downs[downs.length - 1]), y: T } : last, txt: endDown ? tx(DOWN) : m.f(last.v), note: last && last.est && !endDown });
    return { name, body };
  });
  // end labels in the right gutter, nudged apart
  const sorted = [...labs].sort((a, b) => a.y - b.y), gap = 13;
  sorted.forEach((l, k) => { l.h = l.note ? gap * 2 - 2 : gap; if (k) l.y = Math.max(l.y, sorted[k - 1].y + sorted[k - 1].h); });
  const over = sorted.length ? sorted[sorted.length - 1].y + sorted[sorted.length - 1].h - gap - (H - B) : 0;
  if (over > 0) for (let k = sorted.length - 1; k >= 0; k--){ const lim = k === sorted.length - 1 ? H - B : sorted[k + 1].y - sorted[k].h; sorted[k].y = Math.min(sorted[k].y, lim); }
  const lx = L + pw + 10;
  const out = sers.map(sr => {
    const l = labs.find(x => x.name === sr.name);
    const lead = l.from && (Math.abs(l.from.y - l.y) > 1 || l.from.x < L + pw - 1) ? `<path class="lead" d="M${(l.from.x + 4).toFixed(1)},${l.from.y.toFixed(1)}L${(lx - 3).toFixed(1)},${l.y.toFixed(1)}"/>` : '';
    const lab = `<text class="lab" x="${lx}" y="${(l.y + 3.5).toFixed(1)}">${esc(sr.name === m.ref ? `${sr.name} ${tx(REF)}` : sr.name)} ${esc(l.txt)}${l.note ? `<tspan class="nt" x="${lx}" dy="12">${esc(tx(EST))}</tspan>` : ''}</text>`;
    return `<g class="ser${sr.name === 'Miyu' ? ' me' : sr.name === m.ref ? ' ref' : ''}" data-s="${esc(sr.name)}"><g class="plot">${sr.body}</g><g class="labs">${lead}${lab}</g></g>`;
  }).join('');
  return `<svg class="lc${duelShown ? ' shown' : ''}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(m.t[lang()])}">${g}${out}</svg>`;
}
function renderDuel(){
  const box = $('#duel');
  if (!box.children.length || box.dataset.lang !== lang()){
    box.dataset.lang = lang();
    box.innerHTML = DUEL.map((m, i) => `<div class="mt"><h4>${esc(m.t[lang()])}<small>${esc(m.s[lang()])}</small></h4><div class="lcw" data-i="${i}"></div></div>`).join('');
  }
  $$('#duel .lcw').forEach(w => { const W = Math.round(w.clientWidth); if (W && +w.dataset.w !== W){ w.dataset.w = W; w.innerHTML = lineChart(DUEL[+w.dataset.i], W); } });
}
function growDuel(){ if (duelShown) requestAnimationFrame(() => requestAnimationFrame(() => $$('#duel .lc').forEach(c => c.classList.add('shown')))); }
// point at a line or its label to pick it out; tap on touch
$('#duel').addEventListener('pointerover', e => {
  const sv = e.target.closest('.lc'); if (!sv) return;
  const sr = e.target.closest('.ser');
  sv.classList.toggle('hl', !!sr); sv.querySelectorAll('.ser').forEach(x => x.classList.toggle('on', x === sr));
});
$('#duel').addEventListener('pointerleave', () => $$('#duel .lc').forEach(sv => { sv.classList.remove('hl'); sv.querySelectorAll('.ser.on').forEach(x => x.classList.remove('on')); }), true);
onLang.push(renderDuel);
new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting){ o.disconnect(); duelShown = true; growDuel(); } }), { threshold: .2 }).observe($('#duel'));
new ResizeObserver(renderDuel).observe($('#duel'));
// label widths are measured in the web font, so redraw once it has loaded
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { $$('#duel .lcw').forEach(w => delete w.dataset.w); renderDuel(); growDuel(); }).catch(() => {});


/* ---------- presets: the real four, grouped the way the settings tree groups them ---------- */
const GROUPS = [
  ['base', { zh: '基础系统', en: 'Base system' }, [['read', '读文件', 'Read files'], ['write', '新建文件', 'Write files'], ['edit', '编辑文件', 'Edit files'], ['grep', '搜内容', 'Search contents'], ['shell', '运行命令', 'Run commands'], ['subagent', '子代理', 'Subagents']]],
  ['tasks', { zh: '任务和定时', en: 'Tasks and schedules' }, [['todowrite', '待办清单', 'To-do list'], ['cron_create', '定时任务', 'Scheduled tasks']]],
  ['persona', { zh: '人格', en: 'Persona' }, [['remember', '人格记忆', 'Persona memory'], ['roleplay', '人设遵循提醒', 'Roleplay reminders']]],
  ['research', { zh: '查资料', en: 'Research' }, [['web_search', '网络搜索', 'Web search'], ['web_fetch', '抓取网页', 'Fetch web pages'], ['kb_search', '知识库', 'Knowledge base']]],
];
const ALL = GROUPS.flatMap(g => g[2].map(t => t[0]));
const PRESETS = [
  ['full', { zh: '全部功能', en: 'Everything' }, ALL],
  ['dev', { zh: '常规开发', en: 'Development' }, ALL.filter(k => k !== 'roleplay' && k !== 'kb_search')],
  ['minimal', { zh: '极简开发', en: 'Minimal' }, ['read', 'write', 'edit', 'shell']],
  ['none', { zh: '无功能', en: 'Nothing' }, []],
];
let pre = 'dev', on = new Set(PRESETS[1][2]);
function renderPreset(focusSel){
  $('#presets').innerHTML = PRESETS.map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === pre}">${esc(L(n))}</button>`).join('')
    + `<button data-k="custom" aria-pressed="${pre === 'custom'}">${L({ zh: '自定义', en: 'Custom' })}</button>`;
  $('#presets').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    const p = PRESETS.find(x => x[0] === b.dataset.k); pre = b.dataset.k; if (p) on = new Set(p[2]); renderPreset();
  }));
  $('#tools').innerHTML = GROUPS.map(([g, gn, ts]) => {
    const n = ts.filter(t => on.has(t[0])).length, st = n === ts.length ? 'true' : n ? 'mixed' : 'false';
    return `<div class="grp"><div class="grp-h"><span>${esc(L(gn))}</span><button class="tg" role="switch" data-g="${g}" aria-checked="${st}" aria-label="${esc(L(gn))}"></button></div><div class="tools">`
      + ts.map(([k, zh, en]) => `<div class="tool"><span>${esc(lang() === 'zh' ? zh : en)}</span><button class="tg" role="switch" data-k="${k}" aria-checked="${on.has(k)}" aria-label="${esc(lang() === 'zh' ? zh : en)}"></button></div>`).join('') + '</div></div>';
  }).join('');
  $('#tools').querySelectorAll('.tg').forEach(t => t.addEventListener('click', () => {
    if (t.dataset.g){ const ts = GROUPS.find(g => g[0] === t.dataset.g)[2].map(x => x[0]), all = ts.every(k => on.has(k)); ts.forEach(k => all ? on.delete(k) : on.add(k)); }
    else { const k = t.dataset.k; on.has(k) ? on.delete(k) : on.add(k); }
    pre = 'custom'; renderPreset(`#tools .tg[data-${t.dataset.g ? 'g' : 'k'}="${t.dataset.g || t.dataset.k}"]`);
  }));
  $('#loadtxt').textContent = L({ zh: `开了 ${on.size} / ${ALL.length} 项`, en: `${on.size} / ${ALL.length} on` });
  if (focusSel) $(focusSel).focus();
}
renderPreset(); onLang.push(() => renderPreset());

/* ---------- messaging: QQ and Telegram, a direct chat and a group ---------- */
const CHATS = [
  { title: { zh: '和 Miyu 私聊', en: 'Miyu' }, sub: { zh: '你是管理员', en: "you're the owner" }, hint: { zh: '你发给它：', en: 'You send:' },
    seed: [['me', '', { zh: '在吗', en: 'You there?' }], ['bot', '', { zh: '在。', en: 'Here.' }]],
    acts: [
      [{ zh: '帮我看看电脑现在怎么样', en: "How's my computer doing?" }, [['me'], ['wait', 1300], ['bot', '', { zh: '整体不错，内存 39/61G，磁盘 89%。N 卡驱动没加载上，回电脑前再修。', en: 'Solid: 39/61G RAM, disk 89%. The NVIDIA driver never loaded; fix it when you are back.' }]]],
      [{ zh: '讲讲这个仓库的结构', en: 'Walk me through this repo' }, [['me'], ['wait', 1500], ['img']]],
      [{ zh: '每天 9 点提醒我站会', en: 'Remind me of standup at 9 daily' }, [['me'], ['wait', 900], ['bot', '', { zh: '好，每天 9:00 在这里提醒你。', en: "OK, I'll ping you here every day at 9:00." }]]],
      ['/clear', [['me'], ['wait', 500], ['sys', '', { zh: '上下文已清空，接下来是新的对话', en: 'Context cleared; a fresh conversation starts here' }]]],
    ] },
  { title: { zh: '技术交流群', en: 'Dev group' }, sub: { zh: '128 人', en: '128 members' }, hint: { zh: '在群里发生点什么：', en: 'Make something happen:' },
    seed: [['other', { zh: '哲', en: 'Z' }, { zh: '周末有人去看展吗', en: 'Anyone going to the expo this weekend?' }]],
    acts: [
      [{ zh: '有人 @ 它问问题', en: 'Someone @-mentions it' }, [['other', { zh: '林', en: 'L' }, { zh: '@Miyu Rust 里 String 和 &str 有啥区别？', en: '@Miyu What is the difference between String and &str in Rust?' }], ['wait', 1300], ['bot', '', { zh: 'String 自己拥有一块堆内存，能改能变长；&str 只是借来看一段字符串。函数参数一般收 &str。', en: 'String owns its heap buffer and can grow; &str just borrows a view of some text. Functions usually take &str.' }]]],
      [{ zh: '群友闲聊，没叫它', en: 'Small talk, nobody asks it' }, [['other', { zh: '哲', en: 'Z' }, { zh: '今晚谁来开黑', en: 'Who is up for a game tonight?' }], ['other', { zh: '宁', en: 'N' }, { zh: '我我我', en: 'Me!' }], ['wait', 900], ['sys', '', { zh: '判官：没人叫它，也不用插话。Miyu 保持安静', en: 'Judge: nobody asked and nothing to add. Miyu stays quiet' }]]],
      [{ zh: '有人发广告', en: 'Someone posts spam' }, [['other', '?', { zh: '低价出售课程，加微信 xxxx', en: 'Cheap courses, DM me on xxxx' }], ['wait', 900], ['sys', '', { zh: 'Miyu 撤回了这条广告，并禁言发送者 10 分钟', en: 'Miyu removed the ad and muted the sender for 10 min' }]]],
    ] },
];
const feed = $('#feed'), chatTabs = $$('#chat-tabs button'), platBtns = $$('#plat button');
let chatI = 0, plat = 'qq', chatBusy = false, chatTouched = false;
const face = who => who === 'bot' ? '<span class="face"><img src="../assets/logo/old-disc-128.png" alt=""></span>' : `<span class="face">${esc(who)}</span>`;
const RIMG = { zh: '<b>仓库结构</b><span>src/ · 核心代码，按模块分</span><span>docs/ · 设计文档和蓝图</span><span>resources/ · 提示词、预设</span><span>tests/ · 端到端测试</span>', en: '<b>Repo layout</b><span>src/ · core code, one dir per module</span><span>docs/ · designs and blueprints</span><span>resources/ · prompts, presets</span><span>tests/ · end-to-end tests</span>' };
function rowHTML(k, who, t){
  if (k === 'img'){
    if (plat === 'tg') return `<div class="row bot">${face('bot')}<div class="bub"><small>Miyu</small><p>${esc(L({ zh: '分四块：src 是核心代码，docs 放设计文档，resources 放提示词和预设，tests 是端到端测试。', en: 'Four parts: src is the core, docs holds designs, resources holds prompts and presets, tests is end-to-end.' }))}</p></div></div>`;
    return `<div class="row bot">${face('bot')}<div class="bub"><small>Miyu</small><div class="rimg">${RIMG[lang()]}</div></div></div>`;
  }
  t = esc(t);
  if (k === 'sys') return `<div class="sys">${t}</div>`;
  if (k === 'bot') return `<div class="row bot">${face('bot')}<div class="bub"><small>Miyu</small><p>${t}</p></div></div>`;
  if (k === 'me') return `<div class="row me">${face(L({ zh: '我', en: 'me' }))}<div class="bub"><p>${t}</p></div></div>`;
  return `<div class="row other">${face(who)}<div class="bub"><p>${t}</p></div></div>`;
}
function renderChat(){
  const c = CHATS[chatI];
  $('#chat-title').textContent = tx(c.title); $('#chat-sub').textContent = tx(c.sub); $('#chat-hint').textContent = tx(c.hint);
  $('#chat-plat').textContent = plat === 'tg' ? 'Telegram' : 'QQ';
  chatTabs[1].hidden = plat === 'tg';
  feed.innerHTML = c.seed.map(([k, w, t]) => rowHTML(k, tx(w), tx(t))).join('');
  $('#chat-chips').innerHTML = c.acts.map(([label], i) => `<button class="chip${tx(label)[0] === '/' ? ' mono' : ''}" data-i="${i}">${esc(tx(label))}</button>`).join('');
  $('#chat-chips').querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => { chatTouched = true; playAct(+b.dataset.i); }));
}
async function playAct(i){
  if (chatBusy) return; chatBusy = true;
  const [label, steps] = CHATS[chatI].acts[i];
  for (const s of steps){
    if (s[0] === 'wait'){
      const d = document.createElement('div'); d.className = 'row bot';
      d.innerHTML = `${face('bot')}<div class="bub"><span class="dots"><i></i><i></i><i></i></span></div>`;
      feed.appendChild(d); await sleep(reduce ? 0 : s[1]); d.remove(); continue;
    }
    const text = s[0] === 'me' && !s[2] ? tx(label) : s[2] ? tx(s[2]) : '';
    feed.insertAdjacentHTML('beforeend', rowHTML(s[0], s[1] ? tx(s[1]) : '', text));
    while (feed.children.length > 9) feed.firstElementChild.remove();
    await sleep(reduce ? 0 : 500);
  }
  chatBusy = false;
}
chatTabs.forEach(b => b.addEventListener('click', () => { if (chatBusy) return; chatI = +b.dataset.c; press(chatTabs, b); renderChat(); }));
platBtns.forEach(b => b.addEventListener('click', () => {
  if (chatBusy) return; plat = b.dataset.p; press(platBtns, b);
  if (plat === 'tg' && chatI){ chatI = 0; press(chatTabs, chatTabs[0]); }
  renderChat();
}));
renderChat(); onLang.push(() => { if (!chatBusy) renderChat(); });
new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting){ o.disconnect(); setTimeout(() => { if (!chatTouched) playAct(0); }, 900); } }), { threshold: .4 }).observe(feed);

/* ---------- colours: one real screenshot per colour source ---------- */
const cBtns = $$('.csrc button');
cBtns.forEach(b => b.addEventListener('click', () => {
  press(cBtns, b);
  $$('#cframe > div').forEach(d => { d.hidden = d.dataset.c !== b.dataset.c; });
}));

/* ---------- videos play only while on screen ---------- */
const vio = new IntersectionObserver(es => es.forEach(e => {
  const v = e.target;
  if (e.isIntersecting && !reduce){ if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
}), { threshold: .35 });
$$('video.autoplay').forEach(v => vio.observe(v));

/* ---------- hero previews: click the front one for full size, then ← → through all five ---------- */
const SHOTS = [
  ['../assets/web-use.webp', { zh: '网页 · 对话中', en: 'Web · in a conversation' }],
  ['../assets/web-new.webp', { zh: '网页 · 新会话', en: 'Web · new session' }],
  ['../assets/web-settings.webp', { zh: '网页 · 设置', en: 'Web · settings' }],
  ['../assets/tui-use.webp', { zh: '终端 · 对话中', en: 'Terminal · in a conversation' }],
  ['../assets/tui-new.webp', { zh: '终端 · 新会话', en: 'Terminal · new session' }],
];
const lb = $('#lightbox'), lbImg = $('#lb-img');
let lbI = 0;
function lbShow(i){ lbI = (i + SHOTS.length) % SHOTS.length; lbImg.src = SHOTS[lbI][0]; lbImg.alt = L(SHOTS[lbI][1]); $('#lb-cap').textContent = `${lbI + 1} / ${SHOTS.length} · ${L(SHOTS[lbI][1])}`; }
$$('.shot-wrap').forEach(s => s.addEventListener('click', () => {
  if (!s.classList.contains('front')) return;      // the one behind swaps (hero.js); the one in front opens
  lbShow(s.dataset.k === 'tui' ? 3 : 0); lb.showModal();
}, { capture: true }));   // capture: runs before hero.js swaps the classes
$('#lb-prev').addEventListener('click', () => lbShow(lbI - 1));
$('#lb-next').addEventListener('click', () => lbShow(lbI + 1));
$('#lb-close').addEventListener('click', () => lb.close());
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') lbShow(lbI - 1); if (e.key === 'ArrowRight') lbShow(lbI + 1); });
})();
