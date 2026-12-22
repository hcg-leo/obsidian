const { Plugin, MarkdownRenderChild, MarkdownView, Modal, Setting, Notice, Platform, TFile, FileView, Component, requestUrl } = require('obsidian');

const DASHBOARD = 'dashboard.md';
const LOG = 'dashboard/log.md';
const CALENDAR = 'dashboard/calendar.md';
const FRIENDS = 'dashboard/friends.json';
const QUOTES = 'notes/quotes.md';
const JOURNAL = 'notes/journal';
const TASKS = 'kanbans/tasks.md';
const TODO = 'to-do';
const INBOX = 'inbox';
const SANDBOX = 'sandbox';
const SCHOOL = 'school';
const MISTAKES = 'school/mistakes';
const TEMPLATE = 'templates/mistake.md';
const SKIP = ['templates', 'onenote', 'kanbans'];
const CHAT = ['quiz', 'mark', 'transcribe'];
const STUDY = 'study';
const RNOTE = 'rnote';
const RNOTE_APP = 'C:/Program Files/Rnote/bin/rnote.exe';
const REPLY = 'reply.rnote';
const GOAL = 30;
const FOCUS = 30;
const IDLE_GAP = 5 * 60000;
const INPUT_WINDOW = 2 * 60000;
const BEAT_EVERY = 15000;
const SYNC_EVERY = 5 * 60000;
const CHECK_EVERY = 20 * 60000;
const CHECK_END = 30 * 60000;
const REMEMBER = 30 * 86400000;
const GONE_FOR = 7 * 86400000;
const CELL = 12;
const SOON = 3;
const NEXT_WITHIN = 14;
const HUB = 'hub';
const COLOURS = [0xa3be8c, 0xebcb8b, 0x81a1c1, 0xd08770, 0xb48ead, 0xbf616a, 0x8fbcbb, 0x5e81ac, 0x88c0d0];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const NAMED = /^(?:\d+ cards?|notes|summaries|read|rnote|claude|focus): (.+)$/;
const LINE = /^- (\d\d)-(\d\d)-(\d{4})(?: (\d\d?):(\d\d)(?:-(\d\d?):(\d\d))?)?(?: (?:(\d+)h)?(?:(\d+)m)?)?/;
const inside = (path, dir) => (dir && path.startsWith(`${dir}/`) ? path.slice(dir.length + 1).split('/') : null);
const idle = (fn, ms = 0) => window.setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 1000 }) : fn()), ms);

const pad = (n) => String(n).padStart(2, '0');
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = (d) => `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
const time = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dur = (min) => {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h}h${m ? pad(m) + 'm' : ''}` : `${m}m`;
};
const clock = (ms) => {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return `${h ? h + ':' + pad(m) : m}:${pad(s % 60)}`;
};
const level = (v, top) => (v <= 0 ? 0 : Math.min(4, Math.ceil((4 * v) / Math.max(top, 120))));
const named = (t) => (t || '').replace(/[`#]/g, ' ').trim().toLowerCase().replace(/\s+/g, ' ');
const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const md = (f) => f instanceof TFile && f.extension === 'md';
const base = (path) => path.split('/').pop().replace(/\.(md|rnote)$/, '');
const hub = (path) => { const p = inside(path, SCHOOL) || []; return p.length === 2 && base(path) === p[0]; };
const studied = (path) => (inside(path, SCHOOL) || []).length > 1 && !hub(path);
const tagged = (fm) => [].concat(fm?.tags ?? []).flatMap((t) => String(t).split(/[\s,]+/)).some((t) => t.replace(/^#/, '') === HUB);
const grouped = (f) => (f.parent?.name === f.basename
  ? `path:"${f.basename}/"`
  : `file:/^${f.basename.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}( |\\.|$)/`);
const minutes = (ms) => Math.round(ms / 60000);
const entry = (a, b, done) => [`- ${day(new Date(a))} ${time(new Date(a))}-${time(new Date(b))} ${dur(minutes(b - a))}`, ...done].join(' · ');
const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
const monday = (at = new Date()) => {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};
const label = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1]}`;
};
const about = (text, subjects) => {
  const t = named(text), words = t.split(' ');
  return subjects.find((s) => {
    const n = named(s), first = n.split(' ').map((w) => w[0]).join('');
    return ` ${t} `.includes(` ${n} `) || words.some((w) => (w.length >= 3 && n.startsWith(w)) || (n.includes(' ') && w === first));
  });
};

const reviews = (t) => (t.match(/<!--SR:.*?-->/g) || []).join('').match(/!\d{4}-\d\d-\d\d,\d+,\d+/g) || [];
const clean = (t) => t.replace(/\s*<!--SR:.*?-->/g, '').split('\n').map((l) => l.trimEnd()).join('\n');
const parts = (t) => {
  const i = t.search(/^## summary$/im);
  if (i < 0) return [t.trim(), ''];
  return [t.slice(0, i).trim(), t.slice(i).replace(/^## (summary|cards)$/gim, '').trim()];
};
const notesOf = (t) => parts(clean(t))[0].replace(/\s+/g, ' ');

function work(before, after) {
  const old = reviews(before);
  let cards = 0;
  for (const r of reviews(after)) {
    const i = old.indexOf(r);
    if (i < 0) cards++;
    else old.splice(i, 1);
  }
  const [a, b] = parts(clean(before)), [c, d] = parts(clean(after));
  return { cards, notes: a !== c, summaries: b !== d };
}

const KINDS = ['reviewed', 'notes', 'summaries', 'rnote', 'read', 'claude'];
const empty = () => ({ cards: 0, ...Object.fromEntries(KINDS.map((k) => [k, []])) });
const list = (w) => {
  if (!w) return [];
  const read = (w.read || []).filter((n) => ![...w.notes, ...w.summaries, ...(w.rnote || [])].includes(n));
  return [
    w.cards && `${w.cards} card${w.cards === 1 ? '' : 's'}${w.reviewed?.length ? `: ${w.reviewed.join(', ')}` : ''}`,
    w.notes.length && `notes: ${w.notes.join(', ')}`,
    w.summaries.length && `summaries: ${w.summaries.join(', ')}`,
    w.rnote?.length && `rnote: ${w.rnote.join(', ')}`,
    read.length && `read: ${read.join(', ')}`,
    w.claude?.length && `claude: ${w.claude.join(', ')}`,
  ].filter(Boolean);
};

function heat(graph, months, width, value, picked, pick) {
  const weeks = Math.max(1, Math.min(53, Math.floor((width + 2) / CELL)));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = monday();
  d.setDate(d.getDate() - (weeks - 1) * 7);
  graph.empty();
  months.empty();
  const labels = [], shown = [];
  let col = -1, top = 0;
  for (; d <= today; d.setDate(d.getDate() + 1)) {
    if (d.getDay() === 1) {
      col++;
      if (labels[labels.length - 1]?.m !== d.getMonth()) labels.push({ col, m: d.getMonth() });
    }
    const k = key(d), v = value(k);
    top = Math.max(top, v);
    shown.push([k, v]);
  }
  for (const [k, v] of shown) {
    const c = graph.createDiv({ cls: `l${level(v, top)}` });
    c.toggleClass('is-picked', k === picked);
    c.addEventListener('click', (e) => { stop(e); pick(k); });
  }
  if (labels.length > 1 && labels[1].col - labels[0].col < 3) labels.shift();
  if (labels.length && labels[labels.length - 1].col === col) labels.pop();
  for (const l of labels) months.createSpan({ text: MONTHS[l.m] }).style.gridColumn = String(l.col + 1);
}

function minus(span, cuts) {
  let out = [span];
  for (const [c, d] of cuts) {
    out = out.flatMap(([a, b]) => (d <= a || c >= b ? [[a, b]] : [[a, c], [d, b]].filter(([x, y]) => y > x)));
  }
  return out;
}

const merge = (spans) => spans.sort((x, y) => x[0] - y[0]).reduce((out, [a, b]) => {
  const last = out[out.length - 1];
  if (last && a <= last[1]) last[1] = Math.max(last[1], b);
  else out.push([a, b]);
  return out;
}, []);

const whole = (times) => {
  let sum = 0;
  return [...times].map(([s, v]) => {
    const was = Math.round(sum);
    sum += v;
    return [s, Math.round(sum) - was];
  }).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
};

const streak = (get) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  let n = get(key(d)) >= GOAL ? 1 : 0;
  for (;; n++) {
    d.setDate(d.getDate() - 1);
    if (!(get(key(d)) >= GOAL)) return n;
  }
};

const topics = (parts) => parts.flatMap((x) => x.trim().match(NAMED)?.[1].split(', ') ?? []);
const how = (v) => [['notes', v.notes], ['timer', v.timer], ['by hand', v.hand]].filter(([, n]) => n > 0).map(([s, n]) => [s, dur(n)]);
const sums = (lines) => lines.reduce((v, l) => {
  v[l.signed ? (l.timer ? 'timer' : 'notes') : 'hand'] += l.min;
  return v;
}, { notes: 0, timer: 0, hand: 0 });

const split = (subjects, total) => {
  const other = subjects.reduce((n, [, v]) => n - v, total);
  return [...subjects, ['other', other]].filter(([, v]) => v > 0).map(([s, v]) => [s, dur(v)]);
};

const pair = (el, a, b) => {
  const r = el.createDiv('dashboard-row');
  r.createSpan({ text: a });
  r.createSpan({ cls: 'dashboard-side', text: b });
  return r;
};

function stats(el, k, total, groups) {
  el.empty();
  if (!k) return;
  pair(el, label(k), dur(total));
  for (const rows of groups.filter((g) => g.length)) {
    const all = el.createDiv();
    for (const [name, v] of rows) pair(all, name, v);
  }
}

function tidy(text) {
  const num = (v) => Math.min(1440, Math.max(0, Math.round(Number(v)) || 0));
  try {
    return Object.fromEntries(Object.entries(JSON.parse(text)).map(([name, f]) => [name, {
      joined: f.joined,
      days: Object.fromEntries(Object.entries(f.days || {}).filter(([k]) => /^\d{4}-\d\d-\d\d$/.test(k)).map(([k, v]) => [k, {
        ...Object.fromEntries(['min', 'notes', 'timer', 'hand', 'count'].map((n) => [n, num(v[n])])),
        subjects: Object.fromEntries(Object.entries(v.subjects || {}).map(([s, m]) => [s, num(m)])),
      }])),
    }]));
  } catch { return null; }
}

function insert(text, name, line) {
  const lines = text.replace(/\s*$/, '').split('\n');
  const i = lines.findIndex((l) => l.startsWith('## ') && named(l.slice(3)) === name);
  if (i < 0) return (text.trim() ? lines.join('\n') + '\n\n' : '') + `## ${name}\n${line}\n`;
  let j = i + 1;
  while (j < lines.length && !lines[j].startsWith('## ')) j++;
  while (j > i + 1 && !lines[j - 1].trim()) j--;
  lines.splice(j, 0, line);
  return lines.join('\n') + '\n';
}

class Study extends MarkdownRenderChild {
  constructor(plugin, el) { super(el); this.plugin = plugin; }

  onload() {
    const el = this.containerEl, p = this.plugin;
    el.addClass('study');
    const bar = el.createDiv('study-bar');
    this.status = bar.createSpan({ cls: 'study-status dashboard-link' });
    this.status.addEventListener('click', (e) => { stop(e); p.open(LOG); });
    this.streakEl = bar.createDiv('study-streak');
    this.months = el.createDiv('study-months');
    this.graph = el.createDiv('study-graph');
    this.info = el.createDiv('study-stats');
    const timer = el.createDiv('study-timer');
    this.clock = timer.createEl('b');
    this.mins = timer.createEl('input', { type: 'number', attr: { min: 1, max: 600 } });
    this.mins.value = String(p.data.focus);
    this.unit = timer.createSpan('dashboard-side');
    this.subject = timer.createEl('select', { cls: 'dropdown' });
    this.btn = timer.createEl('button');
    const go = (e) => { stop(e); if (p.asking) return p.yes(); p.setMins(this.mins.value); this.mins.value = String(p.data.focus); p.focus(this.subject.value); this.subject.value = ''; };
    this.btn.addEventListener('click', go);
    this.mins.addEventListener('change', () => { p.setMins(this.mins.value); this.mins.value = String(p.data.focus); });
    this.mins.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(e); });
    this.picked = null;
    this.width = 0;
    const ro = new ResizeObserver(() => { if (el.clientWidth !== this.width) this.draw(); });
    ro.observe(el);
    this.register(() => ro.disconnect());
    p.views.add(this);
    this.register(() => p.views.delete(this));
    this.draw();
    p.logged();
  }

  tick() {
    const p = this.plugin, m = p.data.sessions[STUDY], s = p.data.study, now = Date.now();
    this.status.setText(!m && s && now - s.last <= IDLE_GAP ? `${STUDY} · now ${dur(minutes(s.last - s.start))}` : STUDY);
    this.clock.setText(m ? clock(m.until ? Math.max(0, m.until - now) : now - m.start) : '');
    this.clock.toggle(!!m);
    this.mins.toggle(!m);
    this.unit.setText(m ? m.subject || '' : 'min');
    this.subject.toggle(!m && this.subject.options.length > 1);
    this.btn.setText(m ? (p.asking ? 'still studying?' : 'stop') : 'focus');
    this.btn.toggleClass('mod-cta', !m || !!p.asking);
    this.streak();
    if (this.picked === key(new Date())) this.detail();
  }

  detail() {
    const k = this.picked, p = this.plugin, v = (p.days.get(k) || 0) + (k === key(new Date()) ? p.live() : 0);
    if (this.detailed === `${k} ${v}`) return;
    this.detailed = `${k} ${v}`;
    stats(this.info, k, v, k ? p.stats(k) : []);
  }

  fill() {
    const had = this.subject.value, all = ['', ...this.plugin.subjects()];
    if ([...this.subject.options].map((o) => o.value).join('/') === all.join('/') && this.subject.options.length) return;
    this.subject.empty();
    for (const s of all) this.subject.createEl('option', { value: s, text: s || 'subject' });
    this.subject.value = all.includes(had) ? had : '';
  }

  draw() {
    this.fill();
    this.detailed = null;
    this.width = this.containerEl.clientWidth;
    heat(this.graph, this.months, this.width, (k) => this.plugin.days.get(k) || 0, this.picked, (k) => { this.picked = this.picked === k ? null : k; this.draw(); });
    this.shown = null;
    this.detail();
    this.tick();
  }

  streak() {
    const days = this.plugin.days, now = key(new Date()), today = (days.get(now) || 0) + this.plugin.live();
    const n = streak((k) => (k === now ? today : days.get(k)));
    const done = today >= GOAL, s = `${n} ${done} ${today}`;
    if (s === this.shown) return;
    this.shown = s;
    const el = this.streakEl;
    el.empty();
    el.toggleClass('is-done', done);
    el.createEl('b', { text: String(n) });
    el.createSpan({ text: ` day streak · ${done ? 'done today' : `${dur(GOAL - today)} to go`}` });
  }
}

class Journal extends MarkdownRenderChild {
  constructor(plugin, el) { super(el); this.plugin = plugin; }

  onload() {
    const el = this.containerEl, p = this.plugin;
    el.addClass('dashboard-tile');
    const bar = el.createDiv('study-bar');
    bar.createSpan({ cls: 'study-status', text: 'journal' });
    this.streak = bar.createDiv('study-streak');
    this.months = el.createDiv('study-months');
    this.graph = el.createDiv('study-graph');
    this.info = el.createDiv('study-info');
    const row = el.createDiv('study-timer');
    this.today = row.createSpan('dashboard-side');
    this.btn = row.createEl('button', { text: 'write' });
    this.btn.addEventListener('click', (e) => { stop(e); p.app.commands.executeCommandById('daily-notes'); });
    this.picked = null;
    this.width = 0;
    const ro = new ResizeObserver(() => { if (el.clientWidth !== this.width) this.draw(); });
    ro.observe(el);
    this.register(() => ro.disconnect());
    p.tiles.add(this);
    this.register(() => p.tiles.delete(this));
    this.draw();
  }

  async draw() {
    const p = this.plugin, words = await p.words(), today = key(new Date());
    const count = (n) => `${n} word${n === 1 ? '' : 's'}`;
    this.width = this.containerEl.clientWidth;
    this.today.setText(label(today));
    this.btn.toggleClass('mod-cta', !words.get(today));
    heat(this.graph, this.months, this.width, (k) => words.get(k) || 0, this.picked, (k) => { this.picked = this.picked === k ? null : k; this.draw(); });
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    if (!words.get(today)) d.setDate(d.getDate() - 1);
    let n = 0;
    for (; words.get(key(d)); d.setDate(d.getDate() - 1)) n++;
    this.streak.empty();
    this.streak.toggleClass('is-done', !!words.get(today));
    this.streak.createEl('b', { text: String(n) });
    this.streak.createSpan({ text: ` day streak · ${count(words.get(today) || 0)} today` });
    this.info.empty();
    const k = this.picked;
    if (!k) return;
    const [y, m, dd] = k.split('-'), w = words.get(k);
    this.info.createSpan({ cls: 'dashboard-side', text: label(k) });
    const s = this.info.createSpan({ text: w === undefined ? 'nothing' : count(w) });
    if (w === undefined) return;
    s.addClass('dashboard-link');
    s.addEventListener('click', (e) => { stop(e); p.open(`${JOURNAL}/${dd}-${m}-${y}.md`); });
  }
}

const plain = (t) => t.replace(/@\{([^}]*)\}/g, '$1').replace(/@?\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').trim();

class Quote extends MarkdownRenderChild {
  constructor(plugin, el) { super(el); this.plugin = plugin; }

  onload() {
    this.containerEl.addClass('dashboard-quote');
    this.plugin.tiles.add(this);
    this.register(() => this.plugin.tiles.delete(this));
    this.draw();
  }

  async draw() {
    const p = this.plugin, f = p.file(QUOTES), el = this.containerEl;
    const all = f ? (await p.app.vault.cachedRead(f)).split('\n').map((l) => l.match(/^- (.+)/)).filter(Boolean).map((m) => m[1]) : [];
    el.empty();
    if (!all.length) return el.setText(`add quotes to ${QUOTES}`);
    const q = all[dayNo() % all.length], i = q.lastIndexOf(' - ');
    el.createSpan({ text: i < 0 ? q : q.slice(0, i).trim() });
    if (i >= 0) el.createSpan({ cls: 'dashboard-side', text: ` - ${q.slice(i + 3).trim()}` });
  }
}

function todo(text) {
  const lines = text.split('\n'), i = lines.findIndex((l) => l.startsWith('## ') && named(l.slice(3)) === TODO);
  const out = [];
  if (i < 0) return out;
  for (const l of lines.slice(i + 1)) {
    if (/^(## |\*\*\*|%%)/.test(l)) break;
    const m = l.match(/^- \[ \] (.*)/);
    if (m) out.push(plain(m[1]));
  }
  return out;
}

function card(text, line) {
  const lines = text.split('\n');
  const i = lines.findIndex((l) => l.startsWith('## ') && named(l.slice(3)) === TODO);
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !/^(## |\*\*\*|%%)/.test(lines[j])) j++;
  while (j > i + 1 && !lines[j - 1].trim()) j--;
  lines.splice(j, 0, ...(j === i + 1 ? ['', line] : [line]));
  return lines.join('\n');
}

const EVENT = /^- (\d\d)-(\d\d)-(\d{4})\s+(.+)$/;
const at = (m) => new Date(+m[3], m[2] - 1, +m[1]).getTime();

function events(text) {
  const out = [];
  for (const l of text.split('\n')) {
    const m = l.trim().match(EVENT);
    if (m) out.push({ date: at(m), text: plain(m[4]).replace(/\s+/g, ' '), raw: m[4], line: l.trim() });
  }
  return out;
}

function due(text, today) {
  const lines = text.split('\n');
  let n = 0, fresh = 0, code = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], t = l.trim();
    if (t.startsWith('```')) { code = !code; continue; }
    if (code || t.startsWith('<!--SR:')) continue;
    let sides = 0, end = i;
    if (l.includes(':::')) sides = 2;
    else if (l.includes('::')) sides = 1;
    else if ((t === '?' || t === '??') && (lines[i - 1] || '').trim()) {
      sides = t.length;
      while (end + 1 < lines.length && lines[end + 1].trim() && !lines[end + 1].trim().startsWith('<!--SR:')) end++;
    }
    if (!sides) continue;
    const sr = (lines[end + 1] || '').match(/<!--SR:(.*?)-->/);
    const dates = (sr && sr[1].match(/\d{4}-\d\d-\d\d/g)) || [];
    if (dates.length) n += dates.filter((d) => d <= today).length;
    else fresh += sides;
    i = end;
  }
  return { due: n, fresh };
}

const until = (n) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

class Tile extends MarkdownRenderChild {
  constructor(plugin, el) { super(el); this.plugin = plugin; }

  onload() {
    const p = this.plugin;
    this.containerEl.addClass('dashboard-tile');
    this.head = this.containerEl.createDiv('dashboard-title');
    this.body = this.containerEl.createDiv();
    this.setup();
    p.tiles.add(this);
    this.register(() => p.tiles.delete(this));
    this.draw();
  }

  row(text, side, click) {
    const r = this.body.createDiv('dashboard-row');
    r.createSpan({ text });
    if (side) r.createSpan({ cls: 'dashboard-side', text: side });
    if (click) {
      r.addClass('dashboard-link');
      r.addEventListener('click', (e) => { stop(e); click(); });
    }
    return r;
  }
}

class Todo extends Tile {
  setup() {
    const p = this.plugin;
    this.head.setText('tasks');
    this.containerEl.addClass('dashboard-link');
    this.containerEl.addEventListener('click', (e) => { stop(e); p.open(TASKS); });
    const input = this.containerEl.createEl('input', { type: 'text', attr: { placeholder: 'add a task' } });
    input.addEventListener('click', (e) => e.stopPropagation());
    input.addEventListener('keydown', async (e) => {
      if (e.key === 'Escape') return input.blur();
      if (e.key !== 'Enter' || !input.value.trim()) return;
      e.preventDefault();
      const text = input.value.trim();
      input.value = '';
      await p.addTask(text);
      this.draw();
    });
  }

  async draw() {
    const f = this.plugin.file(TASKS), all = f ? todo(await this.plugin.app.vault.read(f)) : [];
    this.body.empty();
    if (!all.length) return this.row('nothing to do');
    for (const c of all) this.row(c);
  }
}

class Dates extends Tile {
  setup() {
    this.head.setText('calendar');
    this.head.addClass('dashboard-link');
    this.head.addEventListener('click', (e) => { stop(e); this.plugin.open(CALENDAR); });
    const [date, text] = this.form(this.containerEl, async (d, what) => {
      if (!what) return text.focus();
      text.value = '';
      date.value = '';
      date.focus();
      await this.plugin.addEvent(d, what);
      this.draw();
    }, () => document.activeElement.blur());
  }

  form(el, save, cancel) {
    const add = el.createDiv('dashboard-add');
    const date = add.createEl('input', { type: 'date' });
    const text = add.createEl('input', { type: 'text', attr: { placeholder: 'add an event' } });
    let typed = false;
    date.addEventListener('pointerdown', () => { typed = false; });
    date.addEventListener('keydown', () => { typed = true; });
    date.addEventListener('change', () => { if (date.value && !typed) text.focus(); });
    for (const i of [date, text]) {
      i.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') return cancel();
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (!date.value) return date.focus();
        const [y, m, d] = date.value.split('-');
        save(`${d}-${m}-${y}`, text.value.trim());
      });
    }
    return [date, text];
  }

  edit(r, x) {
    const done = () => { this.editing = false; this.draw(); };
    const [date, text] = this.form(this.body, async (d, what) => {
      await this.plugin.editEvent(x.line, d, what);
      done();
    }, done);
    const add = date.parentElement;
    add.addEventListener('focusout', (e) => { if (this.editing && !add.contains(e.relatedTarget)) done(); });
    this.editing = true;
    r.replaceWith(add);
    date.value = key(new Date(x.date));
    text.value = x.raw;
    text.placeholder = 'clear to delete';
    text.focus();
  }

  async draw() {
    if (this.editing) return;
    const f = this.plugin.file(CALENDAR), all = f ? events(await this.plugin.app.vault.cachedRead(f)) : [];
    if (this.editing) return;
    this.body.empty();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = (x) => Math.round((x.date - today) / 86400000);
    const next = all.filter((x) => days(x) >= 0).sort((a, b) => a.date - b.date);
    if (!next.length) return this.row('nothing coming up');
    for (const x of next) {
      const r = this.row(x.text, until(days(x)), () => this.edit(r, x));
      r.toggleClass('is-soon', days(x) <= SOON);
    }
  }
}

class Cards extends Tile {
  setup() {
    this.head.setText('cards');
    this.containerEl.addClass('dashboard-link');
    this.containerEl.addEventListener('click', (e) => {
      stop(e);
      this.plugin.app.commands.executeCommandById('obsidian-spaced-repetition:srs-review-flashcards');
    });
  }

  async draw() {
    const c = await this.plugin.decks();
    this.body.empty();
    this.row([c.due && `${c.due} due`, c.fresh && `${c.fresh} new`].filter(Boolean).join(' · ') || 'nothing due');
  }
}

class Claude extends Tile {
  setup() {
    this.head.setText('claude');
    if (!Platform.isDesktopApp) return this.row('opens on desktop');
    const input = this.containerEl.createEl('input', { type: 'text', attr: { placeholder: '/summarise /quiz /mark /transcribe' } });
    for (const ev of ['click', 'pointerdown']) input.addEventListener(ev, (e) => e.stopPropagation());
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return input.blur();
      if (e.key !== 'Enter') return;
      stop(e);
      this.plugin.claude(input.value.trim());
      input.value = '';
    });
  }

  draw() {}
}

const score = (v) => {
  const t = String(v ?? '').trim(), m = t.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/), c = t.match(/^(\d+(?:\.\d+)?)\s*%$/);
  if (m && +m[2] > 0) return 100 * m[1] / m[2];
  return c ? +c[1] : null;
};
const when = (v) => {
  const m = String(v ?? '').match(/^(\d\d)-(\d\d)-(\d{4})$/);
  return m ? new Date(+m[3], m[2] - 1, +m[1]).getTime() : null;
};
const TERMS = { autumn: [9, 21], winter: [0, 20], spring: [3, 15], summer: [5, 15] };
const termAt = (v) => {
  const m = String(v ?? '').match(/^(autumn|winter|spring|summer) (\d{4})$/);
  return m ? new Date(+m[2], TERMS[m[1]][0], TERMS[m[1]][1]).getTime() : null;
};
const lastTerm = (name) => {
  let y = new Date().getFullYear();
  if (termAt(`${name} ${y}`) > Date.now()) y--;
  return `${name} ${y}`;
};
const avg = (xs) => Math.round(xs.reduce((a, t) => a + t.pct, 0) / xs.length);
const latest = (tests) => {
  const m = new Map();
  for (const t of tests) {
    const k = `${t.subject}/${t.topic}`;
    if (!m.has(k) || m.get(k).at < t.at) m.set(k, t);
  }
  return [...m.values()];
};
const GRADES = [[9, 80], [8, 70], [7, 60], [6, 50], [5, 40], [4, 30], [3, 22], [2, 14], [1, 6]];
const grade = (pct) => (GRADES.find(([, min]) => pct >= min) || [0])[0];
const shade = (pct) => (pct >= 85 ? 'is-best' : pct >= 80 ? 'is-good' : pct >= 75 ? 'is-ok' : 'is-bad');

class AddTest extends Modal {
  constructor(plugin) { super(plugin.app); this.plugin = plugin; }

  onOpen() {
    const p = this.plugin, el = this.contentEl, subjects = p.subjects();
    this.titleEl.setText('add test');
    if (!subjects.length) return el.setText(`no subject folders in ${SCHOOL}`);
    const v = { subject: subjects.includes(p.data.subject) ? p.data.subject : subjects[0], topic: '', score: '', date: new Date(), term: '' };
    const topics = el.createEl('datalist', { attr: { id: 'dashboard-test-topics' } });
    const fill = () => {
      topics.empty();
      for (const x of p.topics(v.subject)) topics.createEl('option', { attr: { value: x } });
    };
    const fields = {};
    new Setting(el).setName('subject').addDropdown((d) => {
      for (const s of subjects) d.addOption(s, s);
      d.setValue(v.subject).onChange((s) => { v.subject = s; fill(); });
    });
    new Setting(el).setName('topic').addText((t) => { fields.topic = t.inputEl; t.inputEl.setAttr('list', 'dashboard-test-topics'); t.onChange((x) => { v.topic = x; }); });
    new Setting(el).setName('score').addText((t) => { fields.score = t.inputEl; t.setPlaceholder('14/20 or 70%').onChange((x) => { v.score = x; }); });
    new Setting(el).setName('taken').addText((t) => {
      fields.date = t;
      t.inputEl.type = 'date';
      t.setValue(key(v.date)).onChange((x) => {
        const [y, m, d] = x.split('-').map(Number);
        v.date = y ? new Date(y, m - 1, d) : null;
        if (v.date) { v.term = ''; fields.term.setValue(''); }
      });
    }).addDropdown((d) => {
      fields.term = d;
      d.addOption('', 'term');
      for (const t of Object.keys(TERMS)) d.addOption(t, t);
      d.setValue('').onChange((t) => {
        v.term = t;
        if (t) { v.date = null; fields.date.setValue(''); }
      });
    });
    fill();
    const go = () => {
      if (!v.topic.trim()) return fields.topic.focus();
      const got = v.score.replace(/\s+/g, '');
      if (score(got) === null) return fields.score.focus();
      this.close();
      p.addTest(v.subject, v.topic.trim(), got, v.date, v.term);
    };
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(); } });
    window.setTimeout(() => fields.topic.focus(), 0);
  }

  onClose() { this.contentEl.empty(); }
}

class Subject extends Modal {
  constructor(plugin, subject) { super(plugin.app); this.plugin = plugin; this.subject = subject; }

  onOpen() {
    const p = this.plugin, all = p.tests().filter((t) => t.subject === this.subject).sort((a, b) => b.at - a.at);
    this.modalEl.addClass('dashboard-subject-page');
    this.titleEl.setText(this.subject);
    const table = this.contentEl.createEl('table');
    for (const t of all) {
      const tr = table.createEl('tr', { cls: 'dashboard-link' }), g = grade(t.pct);
      tr.createEl('td', { text: t.file.basename });
      tr.createEl('td', { cls: 'dashboard-side', text: t.term || day(new Date(t.at)) });
      tr.createEl('td', { cls: shade(t.pct), text: `${Math.round(t.pct)}%` });
      tr.createEl('td', { cls: shade(t.pct), text: String(g) });
      tr.addEventListener('click', () => { this.close(); p.app.workspace.getLeaf(false).openFile(t.file); });
    }
  }

  onClose() { this.contentEl.empty(); }
}

class Subjects extends Tile {
  setup() {
    this.containerEl.createEl('button', { text: 'add test' })
      .addEventListener('click', (e) => { stop(e); new AddTest(this.plugin).open(); });
  }

  async draw() {
    const p = this.plugin, f = p.file(CALENDAR);
    await p.logged();
    const all = f ? events(await p.app.vault.cachedRead(f)) : [];
    const subjects = p.subjects(), week = p.week(), now = latest(p.tests().filter((t) => t.subject));
    const pct = new Map([...new Set(now.map((t) => t.subject))].map((s) => [s, avg(now.filter((t) => t.subject === s))]));
    const rows = [...new Set([...pct.keys(), ...[...week].filter(([, v]) => v >= 0.5).map(([s]) => s)])]
      .sort((a, b) => (pct.get(a) ?? 101) - (pct.get(b) ?? 101) || a.localeCompare(b));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const ev = all.map((x) => ({ s: about(x.text, subjects), n: Math.round((x.date - today) / 86400000) }))
      .filter((x) => x.s && x.n >= 0 && x.n <= NEXT_WITHIN).sort((a, b) => a.n - b.n)[0];
    const next = ev ? ev.s : subjects.reduce((a, s) => (a === null || (week.get(s) || 0) < (week.get(a) || 0) ? s : a), null);
    const hubOf = (s) => () => p.open(`${SCHOOL}/${s}/${s}.md`);
    this.head.setText(now.length ? `subjects · ${avg(now)}%` : 'subjects');
    this.body.empty();
    if (next) this.row(`revise · ${next}`, ev && `test ${until(ev.n)}`, hubOf(next));
    if (!rows.length) return this.row('no tests yet');
    for (const s of rows) {
      const has = pct.has(s), t = Math.round(week.get(s) || 0);
      this.row(s, t ? dur(t) : '-', has ? () => new Subject(p, s).open() : hubOf(s))
        .createSpan({ cls: `dashboard-pct ${has ? shade(pct.get(s)) : 'dashboard-side'}`, text: has ? `${pct.get(s)}%` : '-' });
    }
  }
}

class School extends MarkdownRenderChild {
  constructor(plugin, el) { super(el); this.plugin = plugin; }

  onload() {
    this.containerEl.addClass('dashboard-school');
    for (const T of [Study, Cards, Subjects]) this.addChild(new T(this.plugin, this.containerEl.createDiv()));
  }
}

class Friends extends Tile {
  setup() {
    const p = this.plugin, el = this.containerEl;
    this.head.setText('friends');
    this.picked = {};
    this.width = 0;
    this.box = el.createEl('input', { type: 'text' });
    this.box.addEventListener('click', (e) => e.stopPropagation());
    this.box.addEventListener('keydown', async (e) => {
      if (e.key === 'Escape') return this.box.blur();
      if (e.key !== 'Enter' || !this.box.value.trim()) return;
      e.preventDefault();
      if (await p.join(this.box.value.trim())) this.box.value = '';
    });
    const ro = new ResizeObserver(() => { if (el.clientWidth !== this.width) this.draw(); });
    ro.observe(el);
    this.register(() => ro.disconnect());
    p.sync(Date.now() - p.met > 60000);
  }

  draw() {
    const p = this.plugin, me = p.server()?.username, all = me ? Object.entries(p.friends) : [], others = all.filter(([name]) => name !== me);
    this.width = this.containerEl.clientWidth;
    this.box.toggle(!p.data.invite || p.refused);
    this.box.placeholder = p.refused ? 'invite stopped working, paste a new one' : 'paste an invite';
    this.body.empty();
    if (me && !p.refused && !others.length) this.row('no friends yet');
    if (others.length) this.board(all, me);
    for (const [name, f] of others) this.friend(name, f.days);
  }

  board(all, me) {
    const weeks = new Map(), now = key(monday()), last = new Date(monday().setDate(monday().getDate() - 7)), wins = {};
    for (const [name, f] of all) {
      for (const [k, v] of Object.entries(f.days)) {
        if (!v.count) continue;
        const w = key(monday(`${k}T12:00`)), sum = weeks.get(w) || weeks.set(w, {}).get(w);
        sum[name] = (sum[name] || 0) + v.count;
      }
    }
    const won = (w) => {
      const sum = weeks.get(w) || {}, top = Math.max(0, ...Object.values(sum));
      return [Object.keys(sum).filter((n) => sum[n] === top), top];
    };
    for (const w of weeks.keys()) if (w < now) for (const n of won(w)[0]) wins[n] = (wins[n] || 0) + 1;
    const left = 7 - ((new Date().getDay() + 6) % 7), el = this.body.createDiv('study-board'), week = weeks.get(now) || {};
    pair(el, 'this week', left === 1 ? 'last day' : `${left} days left`);
    all.map(([name, f]) => [name, week[name] || 0, streak((k) => (f.days[k] ? f.days[k].min - f.days[k].hand : 0))])
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .forEach(([name, min, days], i) => {
        const r = pair(el, `${i + 1} ${name}`, days ? `${days} day streak` : '');
        r.createSpan({ cls: 'study-time', text: dur(min) });
        r.toggleClass('is-me', name === me);
      });
    const [names, top] = won(key(last));
    const list = Object.entries(wins).sort((a, b) => b[1] - a[1]).map((x) => x.join(' ')).join(' · ');
    for (const line of [top && `last week ${names.join(' and ')} ${dur(top)}`, list && `weeks won ${list}`]) if (line) el.createDiv({ cls: 'dashboard-side study-today', text: line });
  }

  friend(name, days) {
    const el = this.body.createDiv('study-friend'), today = key(new Date()), from = key(monday()), k = this.picked[name];
    const sum = (since) => Object.entries(days).reduce((n, [d, v]) => n + (d >= since ? v.min : 0), 0);
    const of = (d) => split(Object.entries(days[d]?.subjects || {}).sort((a, b) => b[1] - a[1]), days[d]?.min || 0), text = (rows) => rows.map((x) => x.join(' ')).join(' · ');
    const bar = el.createDiv('study-bar'), now = days[today]?.min || 0;
    bar.createSpan({ cls: 'study-status', text: name });
    const side = bar.createDiv('study-streak');
    side.toggleClass('is-done', now >= GOAL);
    side.createEl('b', { text: dur(now) });
    side.createSpan({ text: ' today' });
    const months = el.createDiv('study-months'), graph = el.createDiv('study-graph'), info = el.createDiv('study-stats');
    heat(graph, months, this.width, (d) => days[d]?.min || 0, k, (d) => { this.picked[name] = k === d ? null : d; this.draw(); });
    if (k) {
      const v = days[k] || {}, late = (v.notes || 0) + (v.timer || 0) - (v.count || 0);
      return stats(info, k, v.min || 0, [of(k), how(v), late > 0 ? [['not counted yet', dur(late)]] : []]);
    }
    pair(info, `week ${dur(sum(from))}`, `total ${dur(sum(''))}`);
    const week = Object.entries(days).filter(([d]) => d >= from).map(([, v]) => v), all = {};
    for (const n of ['notes', 'timer', 'hand']) all[n] = week.reduce((a, v) => a + v[n], 0);
    for (const line of [text(how(all)), now && `today ${text(of(today))}`]) if (line) info.createDiv({ cls: 'dashboard-side study-today', text: line });
  }
}

const run = (cmd, args, opts) => new Promise((done) => {
  const cp = require('electron').remote?.require('child_process') ?? require('child_process');
  const p = cp.spawn(cmd, args, { detached: true, stdio: 'ignore', ...opts });
  p.once('error', () => done(false));
  p.once('spawn', () => { p.unref(); done(true); });
});

const tone = (c, bg) => {
  if (Math.abs(c.r - bg.r) + Math.abs(c.g - bg.g) + Math.abs(c.b - bg.b) < 0.3) return 'var(--background-primary)';
  if (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 0.15) return 'var(--text-normal)';
  return `rgb(${[c.r, c.g, c.b].map((v) => Math.round(v * 255)).join(' ')})`;
};

function picture(img) {
  const bin = atob(img.data), px = new Uint8ClampedArray(bin.length);
  for (let i = 0; i < bin.length; i++) px[i] = bin.charCodeAt(i);
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    if (a && a < 255) for (let j = i; j < i + 3; j++) px[j] = (px[j] * 255) / a;
  }
  const c = document.createElement('canvas');
  c.width = img.pixel_width;
  c.height = img.pixel_height;
  c.getContext('2d').putImageData(new ImageData(px, c.width, c.height), 0, 0);
  return c.toDataURL();
}

async function sketch(buf) {
  const raw = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  const doc = JSON.parse(await new Response(raw).text()).data.engine_snapshot;
  const bg = doc.document.config.background.color, box = [Infinity, Infinity, -Infinity, -Infinity];
  const grow = (x, y) => { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); };
  const all = doc.stroke_components.map((s, i) => [doc.chrono_components[i]?.value?.t ?? 0, s?.value])
    .filter(([, v]) => v).sort((a, b) => a[0] - b[0]).map(([, v]) => Object.entries(v)[0]);
  const svg = createSvg('svg'), lines = [];
  for (const [kind, v] of all) {
    if (kind === 'bitmapimage') {
      const a = v.rectangle.transform.affine, [hw, hh] = v.rectangle.cuboid.half_extents;
      const x = a[6] - hw * a[0], y = a[7] - hh * a[4], w = 2 * hw * a[0], h = 2 * hh * a[4];
      svg.createSvg('image', { attr: { href: picture(v.image), x, y, width: w, height: h, preserveAspectRatio: 'none' } });
      grow(x, y);
      grow(x + w, y + h);
      continue;
    }
    const pts = kind === 'brushstroke' ? [v.path.start.pos, ...v.path.segments.map((g) => Object.values(g)[0].end.pos)]
      : kind === 'shapestroke' && v.shape.line ? [v.shape.line.start, v.shape.line.end] : null;
    if (!pts) continue;
    pts.forEach(([x, y]) => grow(x, y));
    lines.push([pts.length > 1 ? pts : [pts[0], pts[0]], Object.values(v.style)[0]]);
  }
  if (box[0] === Infinity) return null;
  for (const [pts, st] of lines) {
    svg.createSvg('path', { attr: {
      d: `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`,
      'stroke-width': Math.max(1, st.stroke_width),
      style: `stroke: ${tone(st.stroke_color, bg)}; stroke-opacity: ${st.stroke_color.a}`,
    } });
  }
  const w = box[2] - box[0] + 20;
  svg.setAttr('viewBox', `${box[0] - 10} ${box[1] - 10} ${w} ${box[3] - box[1] + 20}`);
  svg.style.maxWidth = `${w}px`;
  return svg;
}

const drawing = new WeakMap();
async function ink(app, el, file) {
  const me = {};
  drawing.set(el, me);
  const svg = await app.vault.readBinary(file).then(sketch).catch(() => undefined);
  if (drawing.get(el) !== me) return;
  if (svg) return el.replaceChildren(svg);
  if (svg === null) return el.setText(`${file.basename} is empty`);
  if (!el.querySelector('svg')) el.setText(`can't read ${file.name}`);
}

const rnote = (app, file) => {
  if (!Platform.isDesktopApp) return;
  run(RNOTE_APP, [require('path').join(app.vault.adapter.getBasePath(), file.path)])
    .then((ok) => { if (!ok) new Notice(`no rnote at ${RNOTE_APP}`); });
};

class InkView extends FileView {
  getViewType() { return RNOTE; }
  getDisplayText() { return this.file?.basename ?? RNOTE; }
  getIcon() { return 'pen-tool'; }
  canAcceptExtension(ext) { return ext === RNOTE; }

  onload() {
    super.onload();
    this.contentEl.addClass('rnote-ink');
    this.registerDomEvent(this.contentEl, 'click', () => { if (this.file) rnote(this.app, this.file); });
    for (const ev of ['modify', 'create']) {
      this.registerEvent(this.app.vault.on(ev, (f) => { if (f.path === this.file?.path) ink(this.app, this.contentEl, f); }));
    }
  }

  onLoadFile(file) { return ink(this.app, this.contentEl, file); }
  onUnloadFile() { drawing.delete(this.contentEl); this.contentEl.empty(); }
}

class InkEmbed extends Component {
  constructor(app, ctx, file) { super(); this.app = app; this.el = ctx.containerEl; this.file = file; }

  onload() {
    this.el.addClass('rnote-ink');
    this.registerDomEvent(this.el, 'click', (e) => { stop(e); rnote(this.app, this.file); });
    for (const ev of ['modify', 'create']) {
      this.registerEvent(this.app.vault.on(ev, (f) => { if (f.path === this.file.path) { this.file = f; this.loadFile(); } }));
    }
  }

  loadFile() { return ink(this.app, this.el, this.file); }
}

function pack(sizer, renderer) {
  const extra = renderer?.renderExtraMinPx;
  if (typeof extra === 'number') {
    renderer.renderExtraMinPx = 1e6;
    renderer.updateVirtualDisplay?.();
  }
  const fit = (el) => {
    const cs = getComputedStyle(el);
    const h = el.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
    el.style.gridRowEnd = `span ${Math.max(1, Math.ceil(h))}`;
  };
  const ro = new ResizeObserver((es) => es.forEach((e) => fit(e.target)));
  const watch = () => [...sizer.children].forEach((c) => ro.observe(c));
  const mo = new MutationObserver(watch);
  mo.observe(sizer, { childList: true });
  watch();
  sizer.addClass('dashboard-packed');
  return () => {
    ro.disconnect();
    mo.disconnect();
    sizer.removeClass('dashboard-packed');
    [...sizer.children].forEach((c) => c.style.removeProperty('grid-row-end'));
    if (typeof extra === 'number') renderer.renderExtraMinPx = extra;
  };
}

module.exports = class Dashboard extends Plugin {
  async onload() {
    this.data = Object.assign({ sessions: {}, study: null, pending: {}, gone: [], done: [], focus: FOCUS }, await this.loadData());
    for (const k of ['session', 'settings', 'timer']) delete this.data[k];
    this.data.gone = this.data.gone.filter((g) => Date.now() - g.at < GONE_FOR);
    this.days = new Map();
    this.lines = [];
    this.views = new Set();
    this.tiles = new Set();
    this.packs = new Map();
    this.snap = new Map();
    this.chats = new Set();
    this.touched = 0;
    this.beatAt = 0;
    this.synced = 0;
    this.met = 0;
    this.refused = false;
    this.asking = null;
    this.friends = await this.app.vault.adapter.read(FRIENDS).then(tidy).catch(() => null) || {};
    this.addCommand({ id: 'open-dashboard', name: 'open dashboard', callback: () => this.goDashboard() });
    this.addCommand({ id: 'import-notes', name: 'import notes', callback: async () => {
      await this.app.plugins.enablePlugin('obsidian-importer');
      this.app.commands.executeCommandById('obsidian-importer:open-modal');
    } });
    const box = this.app.commands.commands['app:open-sandbox-vault'];
    if (box) {
      const own = box.callback;
      box.callback = () => { try { this.sandbox(); } catch { own(); } };
      this.register(() => { box.callback = own; });
    }
    const block = (type, make) => this.registerMarkdownCodeBlockProcessor(type, (_, el, ctx) => {
      if (ctx.sourcePath !== DASHBOARD) return ctx.addChild(make(el));
      if (ctx.containerEl?.closest('.cm-editor')) return;
      this.markSoon();
      ctx.addChild(make(el));
    });
    for (const [type, T] of Object.entries({ quotes: Quote, tasks: Todo, calendar: Dates, school: School, friends: Friends, journal: Journal, claude: Claude })) block(type, (el) => new T(this, el));
    this.registerView(RNOTE, (leaf) => new InkView(leaf));
    this.registerExtensions([RNOTE], RNOTE);
    try {
      this.app.embedRegistry.registerExtension(RNOTE, (ctx, file) => new InkEmbed(this.app, ctx, file));
      this.register(() => this.app.embedRegistry.unregisterExtension(RNOTE));
    } catch {}
    this.registerInterval(window.setInterval(() => { this.ticks(); this.finish(); }, 1000));
    this.registerInterval(window.setInterval(() => { this.idle(); this.sync(); }, 30000));
    for (const type of ['keydown', 'pointerdown', 'mousemove', 'wheel', 'touchstart', 'scroll']) {
      this.registerDomEvent(document, type, () => this.input(), { capture: true, passive: true });
    }
    this.app.workspace.onLayoutReady(async () => {
      const v = this.app.vault;
      this.registerEvent(this.app.workspace.on('file-open', () => { this.read(); this.mark(); }));
      this.registerEvent(this.app.workspace.on('layout-change', () => this.mark()));
      this.read();
      this.mark();
      this.decks();
      await this.logged();
      const files = v.getMarkdownFiles().filter((f) => studied(f.path) || inside(f.path, INBOX));
      const texts = await Promise.all(files.map((f) => v.cachedRead(f)));
      files.forEach((f, i) => this.snap.set(f.path, texts[i]));
      for (const path of Object.keys(this.data.pending)) if (!v.getAbstractFileByPath(path)) await this.lost(path);
      this.registerEvent(v.on('modify', (f) => this.changed(f, false)));
      this.registerEvent(v.on('create', (f) => this.changed(f, true)));
      this.registerEvent(v.on('delete', (f) => this.deleted(f)));
      this.registerEvent(v.on('rename', (f, old) => this.renamed(f, old)));
      for (const ev of ['modify', 'create', 'delete', 'rename']) this.registerEvent(v.on(ev, () => this.soon()));
      this.registerEvent(this.app.metadataCache.on('changed', () => this.soon()));
      this.registerEvent(this.app.metadataCache.on('changed', (f, _, c) => { if (tagged(c?.frontmatter)) this.hubs(); }));
      this.hubs();
      this.ready = true;
      await this.idle();
      this.sync(true);
      idle(() => this.warm(), 500);
    });
  }

  logged() {
    return this.reading || (this.reading = this.refresh());
  }

  async hubs() {
    const g = this.app.internalPlugins?.getPluginById?.('graph')?.instance;
    const a = this.app.vault.adapter, path = `${this.app.vault.configDir}/graph.json`;
    const opts = g?.options || (await a.exists(path) ? JSON.parse(await a.read(path)) : {});
    const groups = opts.colorGroups || (opts.colorGroups = []);
    let added = false;
    for (const f of this.app.vault.getMarkdownFiles()) {
      if (SKIP.concat(SANDBOX).some((d) => inside(f.path, d))) continue;
      if (!tagged(this.app.metadataCache.getFileCache(f)?.frontmatter)) continue;
      const query = grouped(f);
      if (groups.some((x) => x.query === query)) continue;
      const used = groups.map((x) => x.color?.rgb);
      groups.push({ query, color: { a: 1, rgb: COLOURS.find((c) => !used.includes(c)) ?? COLOURS[groups.length % COLOURS.length] } });
      added = true;
    }
    if (!added) return;
    if (g?.saveOptions) await g.saveOptions();
    else await a.write(path, JSON.stringify(opts, null, 2));
  }

  warm() {
    this.app.workspace.iterateAllLeaves((l) => {
      if (l.isDeferred && l.getViewState().state?.file === DASHBOARD) l.loadIfDeferred();
    });
  }

  markSoon() {
    if (!this.marking) this.marking = window.requestAnimationFrame(() => { this.marking = 0; this.mark(); });
  }

  onunload() {
    window.cancelAnimationFrame(this.marking);
    window.clearTimeout(this.redraw);
    window.clearTimeout(this.saving);
    window.clearTimeout(this.sharing);
    this.hush();
    this.saveData(this.data);
    this.app.workspace.iterateAllLeaves((l) => l.view?.containerEl?.removeClass('dashboard-page'));
    this.packs.forEach((stop) => stop());
  }

  mark() {
    const live = new Set();
    this.app.workspace.iterateAllLeaves((l) => {
      const el = l.view?.containerEl, home = l.view?.file?.path === DASHBOARD;
      if (!el) return;
      el.toggleClass('dashboard-page', home);
      const sizer = home && el.querySelector('.markdown-preview-sizer');
      if (!sizer) return;
      live.add(sizer);
      if (!this.packs.has(sizer)) this.packs.set(sizer, pack(sizer, l.view.previewMode?.renderer));
    });
    for (const [sizer, stop] of this.packs) if (!live.has(sizer)) { stop(); this.packs.delete(sizer); }
  }

  file(path) {
    const f = this.app.vault.getAbstractFileByPath(path);
    return md(f) ? f : null;
  }

  async make(path, text) {
    const dir = path.split('/').slice(0, -1).join('/');
    if (dir && !this.app.vault.getAbstractFileByPath(dir)) await this.app.vault.createFolder(dir);
    return this.app.vault.create(path, text);
  }

  async open(path) {
    const ws = this.app.workspace, f = this.file(path);
    if (!f) return new Notice(`no ${path}`);
    let open = null;
    ws.iterateAllLeaves((l) => { if (!open && l.view?.file?.path === f.path) open = l; });
    if (!open) return ws.getLeaf(false).openFile(f);
    await ws.revealLeaf(open);
    ws.setActiveLeaf(open, { focus: true });
  }

  async goDashboard() {
    const ws = this.app.workspace, f = this.file(DASHBOARD);
    if (!f) return;
    let open = null;
    ws.iterateAllLeaves((l) => { if (!open && (l.view?.file?.path === DASHBOARD || l.getViewState().state?.file === DASHBOARD)) open = l; });
    if (open) {
      await ws.revealLeaf(open);
      return ws.setActiveLeaf(open, { focus: true });
    }
    const blank = ws.getLeavesOfType('empty').find((l) => l.getRoot() === ws.rootSplit);
    await (blank || ws.getLeaf('tab')).openFile(f, { active: true, state: { mode: 'preview' } });
  }

  read() {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view?.file) return;
    this.seen = this.seen || new WeakMap();
    const path = view.file.path, prev = this.seen.get(view.leaf);
    this.seen.set(view.leaf, path);
    const want = path === DASHBOARD ? 'preview' : prev !== path && 'source';
    if (!want || view.getMode() === want) return;
    view.setState({ ...view.getState(), mode: want }, { history: false });
  }

  subjects() {
    const f = this.app.vault.getAbstractFileByPath(SCHOOL);
    return (f?.children || []).filter((c) => c.children && c.path !== MISTAKES).map((c) => c.name).sort();
  }

  owners() {
    const subjects = this.subjects(), owner = new Map();
    for (const f of this.app.vault.getFiles()) {
      const p = inside(f.path, MISTAKES) || inside(f.path, SCHOOL);
      if (p?.length > 1 && (md(f) || f.extension === RNOTE)) owner.set(f.basename, p[0]);
    }
    return (n) => owner.get(n) ?? owner.get(n.replace(/^\S+ /, '')) ?? about(n, subjects);
  }

  times(lines, of = this.owners()) {
    const out = new Map();
    for (const l of lines) {
      const got = [...new Set(l.names.map(of).filter(Boolean))];
      for (const s of got) out.set(s, (out.get(s) || 0) + l.min / got.length);
    }
    return out;
  }

  week() {
    const from = key(monday());
    return this.times(this.lines.filter((l) => l.k >= from));
  }

  stats(k) {
    const lines = this.lines.filter((l) => l.k === k), now = k === key(new Date()) ? this.live() : 0;
    const timed = merge(lines.filter((l) => l.span).map((l) => [...l.span])).map(([a, b]) => b - a);
    const lengths = [...timed, ...lines.filter((l) => !l.span).map((l) => l.min)];
    const cards = lines.reduce((n, l) => n + l.cards, 0);
    return [
      split(whole(this.times(lines)), this.days.get(k) || 0),
      how(this.friends[this.server()?.username]?.days[k] || {}),
      [
        now && ['now', dur(now)],
        lengths.length && ['sessions', String(lengths.length)],
        lengths.length > 1 && ['longest', dur(Math.max(...lengths))],
        cards && ['cards', String(cards)],
      ].filter(Boolean),
    ];
  }

  server(invite = this.data.invite) {
    try {
      const u = new URL(invite);
      return u.protocol === 'https:' && u.username && u.password ? u : null;
    } catch { return null; }
  }

  async mac() {
    const u = this.server(), enc = new TextEncoder();
    if (!u) return null;
    const secret = await crypto.subtle.importKey('raw', enc.encode(u.password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return async (line) => [...new Uint8Array(await crypto.subtle.sign('HMAC', secret, enc.encode(line)))].slice(0, 4).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  going() {
    const m = this.data.sessions[STUDY], s = m || this.data.study;
    if (!s) return null;
    const end = m ? Math.min(m.yes ?? m.start, m.until ?? Infinity) : s.last;
    const min = minus([s.start, end], this.data.done).reduce((n, [a, b]) => n + minutes(b - a), 0);
    return min > 0 ? { k: key(new Date(s.start)), min, names: topics([`focus: ${m?.subject || ''}`, ...list(s.work)]), timer: !!m, signed: true } : null;
  }

  async call(u, method, path = '', body = undefined) {
    const headers = { Authorization: `Basic ${btoa(`${u.username}:${u.password}`)}`, 'Cache-Control': 'no-cache' };
    try {
      return await requestUrl({ url: `${u.origin}/${path}`, method, headers, body, throw: false });
    } catch { return null; }
  }

  async join(invite) {
    const u = this.server(invite);
    if (!u) return void new Notice('that isn\'t an invite');
    const r = await this.call(u, 'GET');
    if (r?.status !== 200) return void new Notice(r?.status === 401 ? 'that invite doesn\'t work' : 'can\'t reach the server');
    Object.assign(this.data, { invite, unsent: true });
    await this.saveData(this.data);
    await this.sync(true);
    return true;
  }

  async sync(now) {
    if (!this.server() || (!now && Date.now() - this.synced < SYNC_EVERY)) return;
    this.synced = Date.now();
    if (this.going()) this.data.unsent = true;
    await this.share();
    if (document.visibilityState === 'visible' && [...this.tiles].some((t) => t instanceof Friends)) await this.meet();
  }

  async share() {
    const u = this.server();
    if (!u || !this.ready || !this.data.unsent) return;
    this.data.unsent = false;
    const of = this.owners(), by = new Map(), days = {};
    for (const l of this.lines.concat(this.going() ?? [])) by.set(l.k, [...(by.get(l.k) || []), l]);
    for (const [k, lines] of by) days[k] = { min: lines.reduce((n, l) => n + l.min, 0), ...sums(lines), subjects: Object.fromEntries(whole(this.times(lines, of))) };
    const r = await this.call(u, 'PUT', `${u.username}.json`, JSON.stringify({ days }));
    if (r?.status !== 200 || JSON.parse(r.text).held) this.data.unsent = true;
    this.save();
  }

  async meet() {
    const u = this.server(), r = await this.call(u, 'GET'), all = r?.status === 200 && tidy(r.text);
    this.met = Date.now();
    if (r) this.refused = r.status === 401;
    if (all && JSON.stringify(all) !== JSON.stringify(this.friends)) {
      this.friends = all;
      await this.app.vault.adapter.write(FRIENDS, JSON.stringify(all));
      this.views.forEach((v) => v.draw());
    }
    if (all && !all[u.username]?.joined && !this.data.unsent) {
      this.data.unsent = true;
      this.synced = 0;
    }
    this.tiles.forEach((t) => { if (t instanceof Friends) t.draw(); });
  }

  async words() {
    const out = new Map(), dir = this.app.vault.getAbstractFileByPath(JOURNAL);
    const files = (dir?.children || []).filter((f) => md(f) && /^\d\d-\d\d-\d{4}$/.test(f.basename));
    const texts = await Promise.all(files.map((f) => this.app.vault.cachedRead(f)));
    files.forEach((f, i) => {
      const [d, m, y] = f.basename.split('-');
      const body = texts[i].replace(/^---\r?\n[\s\S]*?\r?\n---(\r?\n|$)/, '').split('\n').filter((l) => !/^#{1,6} /.test(l)).join(' ');
      out.set(`${y}-${m}-${d}`, body.split(/\s+/).filter(Boolean).length);
    });
    return out;
  }

  topics(subject) {
    const f = this.app.vault.getAbstractFileByPath(`${SCHOOL}/${subject}`);
    return (f?.children || []).filter((c) => md(c) && !hub(c.path)).map((c) => c.basename).sort();
  }

  tests() {
    const mc = this.app.metadataCache;
    return this.app.vault.getMarkdownFiles().map((f) => {
      const p = inside(f.path, MISTAKES), fm = p && (mc.getFileCache(f)?.frontmatter || {}), pct = p && score(fm.score);
      if (!p || pct === null) return null;
      return { file: f, subject: p.length > 1 ? p[0] : '', topic: plain(String(fm.topic || '')) || f.basename, pct, at: when(fm.date) ?? termAt(fm.term) ?? f.stat.ctime, term: when(fm.date) === null && termAt(fm.term) !== null ? String(fm.term) : '' };
    }).filter(Boolean);
  }

  async addTest(subject, topic, got, taken, term) {
    const v = this.app.vault, dir = `${MISTAKES}/${subject}`, link = this.app.metadataCache.getFirstLinkpathDest(topic, DASHBOARD);
    if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir);
    let name = `${topic} test`, n = 1;
    while (this.app.metadataCache.getFirstLinkpathDest(name, DASHBOARD)) name = `${topic} test ${++n}`;
    const tpl = this.file(TEMPLATE);
    const body = tpl ? await v.read(tpl) : '## q\n\n?\n';
    const f = await v.create(`${dir}/${name}.md`, `---\ntopic: "[[${link ? link.basename : topic}]]"\nscore: ${got}\n${taken ? `date: ${day(taken)}\n` : term ? `term: ${lastTerm(term)}\n` : ''}---\n\n${body}`);
    await this.listMistake(subject, name);
    this.data.subject = subject;
    this.save();
    await this.app.workspace.getLeaf(false).openFile(f, { state: { mode: 'source' } });
  }

  async listMistake(subject, name) {
    const f = this.file(`${SCHOOL}/${subject}/${subject}.md`);
    if (!f) return;
    await this.app.vault.process(f, (s) => {
      const lines = s.replace(/\n+$/, '').split('\n'), h = lines.findIndex((l) => l.trim() === '## mistakes');
      if (h < 0) return `${lines.join('\n')}\n\n## mistakes\n- [[${name}]]\n`;
      let i = h + 1;
      while (i < lines.length && !/^#{1,6} /.test(lines[i])) i++;
      while (i > h + 1 && !lines[i - 1].trim()) i--;
      lines.splice(i, 0, `- [[${name}]]`);
      return `${lines.join('\n')}\n`;
    });
  }

  async addEvent(date, text) {
    const f = this.file(CALENDAR);
    if (!f) return this.make(CALENDAR, `- ${date} ${text}\n`);
    await this.editEvent(null, date, text);
  }

  async editEvent(old, date, text) {
    const f = this.file(CALENDAR);
    if (!f) return;
    await this.app.vault.process(f, (s) => {
      const lines = s.split('\n');
      if (old !== null) {
        const o = lines.findIndex((l) => l.trim() === old);
        if (o < 0) return s;
        lines.splice(o, 1);
      }
      if (text) {
        const t = when(date);
        let i = lines.findIndex((l) => { const m = l.trim().match(EVENT); return m && at(m) > t; });
        if (i < 0) {
          i = lines.length;
          while (i > 0 && !lines[i - 1].trim()) i--;
        }
        lines.splice(i, 0, `- ${date} ${text}`);
      }
      return lines.join('\n').replace(/\n*$/, '\n');
    });
  }

  async addTask(text) {
    const f = this.file(TASKS);
    if (!f) return new Notice(`no ${TASKS}`);
    let found = true;
    await this.app.vault.process(f, (t) => {
      const out = card(t, `- [ ] ${text}`);
      found = out !== null;
      return found ? out : t;
    });
    if (!found) new Notice(`no ${TODO} list in ${TASKS}`);
  }

  save() {
    window.clearTimeout(this.saving);
    this.saving = window.setTimeout(() => this.saveData(this.data), 5000);
  }

  input() {
    const t = Date.now();
    if ((!Platform.isMobile && !document.hasFocus()) || document.visibilityState !== 'visible') return;
    this.touched = t;
    if (t - this.beatAt < BEAT_EVERY) return;
    this.beatAt = t;
    const f = this.app.workspace.getActiveFile();
    if (!md(f) && f?.extension !== RNOTE) return;
    if (studied(f.path)) this.beat(t, { read: [f.basename] });
    else if (inside(f.path, INBOX)) this.pend(f.path, t);
  }

  async beat(t, w) {
    const m = this.data.sessions[STUDY];
    let into = m?.work;
    if (m) {
      m.yes = Math.max(m.yes ?? 0, t);
      this.hush();
    }
    if (!into) {
      if (this.data.study && t - this.data.study.last > IDLE_GAP) await this.flush();
      const s = this.data.study || (this.data.study = { start: t, last: t, work: empty() });
      s.last = Math.max(s.last, t);
      into = s.work;
    }
    into.cards += w.cards || 0;
    for (const k of KINDS) {
      into[k] = into[k] || [];
      for (const n of w[k] || []) if (!into[k].includes(n)) into[k].push(n);
    }
    this.save();
  }

  pend(path, t, text) {
    const p = this.data.pending[path] || (this.data.pending[path] = { spans: [], text: '' });
    const last = p.spans[p.spans.length - 1];
    if (last && t - last[1] <= IDLE_GAP) last[1] = t;
    else p.spans.push([t, t]);
    if (text !== undefined) p.text = notesOf(text);
    this.save();
  }

  async idle() {
    if (this.data.study && Date.now() - this.data.study.last > IDLE_GAP) await this.flush();
  }

  async flush() {
    const s = this.data.study;
    this.data.study = null;
    this.save();
    if (minutes(s.last - s.start) < 1) return;
    this.remember([s.start, s.last]);
    await this.append([entry(s.start, s.last, list(s.work))]);
  }

  remember(span) {
    this.data.done = this.data.done.filter(([, b]) => Date.now() - b < REMEMBER).concat([span]);
  }

  async credit(p, path) {
    const cuts = this.data.study ? this.data.done.concat([[this.data.study.start, this.data.study.last]]) : this.data.done;
    const lines = [], what = `${path.endsWith(`.${RNOTE}`) ? RNOTE : 'notes'}: ${base(path)}`;
    for (const span of p.spans) {
      for (const [a, b] of minus(span, cuts)) {
        if (minutes(b - a) < 1) continue;
        this.remember([a, b]);
        lines.push(entry(a, b, [what]));
      }
    }
    this.save();
    if (lines.length) await this.append(lines);
  }

  async match(path, text) {
    const notes = notesOf(text);
    if (notes.length < 20) return;
    const i = this.data.gone.findIndex((g) => g.text === notes);
    if (i < 0) return;
    const [g] = this.data.gone.splice(i, 1);
    await this.credit(g, path);
  }

  async inked(f, created) {
    if (!Platform.isDesktopApp) return;
    const t = Date.now();
    if (inside(f.path, INBOX)) return this.pend(f.path, t);
    if (!studied(f.path) && f.path !== REPLY) return;
    const i = created ? this.data.gone.findIndex((g) => g.text === f.name) : -1;
    if (i >= 0) return this.credit(this.data.gone.splice(i, 1)[0], f.path);
    await this.beat(t, { rnote: [f.basename] });
  }

  async changed(f, created) {
    if (f.path === LOG) return this.refresh();
    if (f.extension === RNOTE) return this.inked(f, created);
    if (!md(f)) return;
    const school = studied(f.path), inbox = inside(f.path, INBOX);
    if (!school && !inbox) return;
    const text = await this.app.vault.read(f);
    const before = this.snap.has(f.path) ? this.snap.get(f.path) : created ? '' : null;
    this.snap.set(f.path, text);
    const t = Date.now(), mine = t - this.touched < INPUT_WINDOW;
    if (school) await this.match(f.path, text);
    if (before === null || before === text) return;
    if (inbox) {
      if (mine) this.pend(f.path, t, text);
      else if (this.data.pending[f.path]) this.data.pending[f.path].text = notesOf(text);
      return;
    }
    if (!mine) return;
    const w = work(before, text);
    if (!w.cards && !w.notes && !w.summaries) return;
    await this.beat(t, { cards: w.cards, reviewed: w.cards ? [f.basename] : [], notes: w.notes ? [f.basename] : [], summaries: w.summaries ? [f.basename] : [] });
  }

  async deleted(f) {
    const text = this.snap.get(f.path);
    this.snap.delete(f.path);
    if (f.path === LOG) return this.refresh();
    if (this.data.pending[f.path]) await this.lost(f.path, text);
  }

  lost(path, text) {
    const p = this.data.pending[path];
    delete this.data.pending[path];
    this.save();
    if (path.endsWith(`.${RNOTE}`)) {
      const name = path.split('/').pop(), f = this.app.vault.getFiles().find((x) => x.name === name && studied(x.path));
      if (f) return this.credit(p, f.path);
      return void this.data.gone.push({ ...p, text: name, at: Date.now() });
    }
    if (text !== undefined) p.text = notesOf(text);
    if (p.text.length < 20) return;
    for (const [s, t] of this.snap) {
      if (studied(s) && notesOf(t) === p.text) return this.credit(p, s);
    }
    this.data.gone.push({ ...p, at: Date.now() });
  }

  async renamed(f, old) {
    const text = this.snap.get(old);
    this.snap.delete(old);
    if (md(f) && (studied(f.path) || inside(f.path, INBOX))) this.snap.set(f.path, text ?? await this.app.vault.cachedRead(f));
    if (f.path === LOG || old === LOG) this.refresh();
    const p = this.data.pending[old];
    if (!p) return;
    delete this.data.pending[old];
    if (inside(f.path, INBOX)) this.data.pending[f.path] = p;
    else if (studied(f.path)) await this.credit(p, f.path);
    this.save();
  }

  async focus(subject) {
    if (this.busy) return;
    this.busy = true;
    try {
      const s = this.data.sessions[STUDY], now = Date.now();
      if (!s) {
        if (this.data.study) await this.flush();
        this.data.sessions[STUDY] = { start: now, work: empty(), until: now + this.data.focus * 60000, subject };
      } else {
        delete this.data.sessions[STUDY];
        this.hush();
        const yes = s.yes ?? s.start, over = s.until ? Math.min(now, s.until) : now, end = over - yes > CHECK_END ? yes : over;
        const pieces = minus([s.start, end], this.data.done).filter(([a, b]) => minutes(b - a) >= 1);
        pieces.forEach((x) => this.remember(x));
        if (pieces.length) await this.append(pieces.map(([a, b]) => entry(a, b, [s.subject ? `focus: ${s.subject}` : s.until ? 'focus' : 'stopwatch', ...list(s.work)])));
      }
      await this.saveData(this.data);
    } finally {
      this.busy = false;
    }
    this.ticks();
  }

  setMins(v) {
    const n = Math.round(Number(v));
    if (n >= 1 && n <= 600 && n !== this.data.focus) {
      this.data.focus = n;
      this.save();
    }
  }

  finish() {
    const f = this.data.sessions[STUDY];
    if (!this.ready || this.busy || !f?.until) return;
    const now = Date.now(), yes = f.yes ?? f.start, check = f.until - yes > CHECK_END;
    if (check && now - yes >= CHECK_END) new Notice('no answer, focus stopped');
    else if (now >= f.until) new Notice('focus done');
    else return check && now - yes >= CHECK_EVERY && this.ask();
    this.focus();
  }

  ask() {
    if (this.asking) return;
    const text = 'still studying?', note = new Notice(`${text} click for yes`, 0);
    note.containerEl.addEventListener('click', () => this.yes());
    const alert = Platform.isDesktopApp && new Notification(text, { body: 'click for yes', requireInteraction: true });
    if (alert) alert.onclick = () => this.yes();
    this.asking = () => { note.hide(); if (alert) alert.close(); };
  }

  yes() {
    const m = this.data.sessions[STUDY];
    if (!m || !this.asking) return;
    m.yes = Date.now();
    this.hush();
    this.save();
    this.ticks();
  }

  hush() {
    const done = this.asking;
    this.asking = null;
    if (done) done();
  }

  ticks() {
    const day = dayNo();
    if (this.day && this.day !== day) {
      this.views.forEach((v) => v.draw());
      this.soon();
    }
    this.day = day;
    this.views.forEach((v) => v.tick());
  }

  live() {
    const now = Date.now(), m = this.data.sessions[STUDY], s = this.data.study;
    if (m) return minutes((m.until ? Math.min(now, m.until) : now) - m.start);
    return s && now - s.last <= IDLE_GAP ? minutes(s.last - s.start) : 0;
  }

  decks() {
    const today = key(new Date());
    if (!this.scanning || this.scanDay !== today) {
      this.scanDay = today;
      this.scanning = this.scan(today);
    }
    return this.scanning;
  }

  async scan(today) {
    const mc = this.app.metadataCache;
    if (this.dueDay !== today) {
      this.dueDay = today;
      this.dues = new Map();
    }
    const files = this.app.vault.getMarkdownFiles()
      .filter((f) => f.path.includes('/') && !SKIP.some((d) => inside(f.path, d)) && !mc.isUserIgnored?.(f.path));
    const all = await Promise.all(files.map(async (f) => {
      const was = this.dues.get(f.path), at = `${f.stat.mtime} ${f.stat.size}`;
      if (was?.at === at) return was.c;
      const c = due(await this.app.vault.cachedRead(f), today);
      this.dues.set(f.path, { at, c });
      return c;
    }));
    return all.reduce((a, c) => ({ due: a.due + c.due, fresh: a.fresh + c.fresh }), { due: 0, fresh: 0 });
  }

  soon() {
    window.clearTimeout(this.redraw);
    this.redraw = window.setTimeout(() => {
      this.scanning = null;
      this.decks();
      this.tiles.forEach((t) => t.draw());
      this.views.forEach((v) => v.fill());
    }, 1000);
  }

  async append(lines) {
    const f = this.file(LOG), mac = await this.mac();
    if (mac) lines = await Promise.all(lines.map(async (l) => `${l} %%${await mac(l)}%%`));
    const add = (t) => lines.reduce((acc, l) => insert(acc, STUDY, l), t);
    if (f) await this.app.vault.process(f, add);
    else await this.make(LOG, add(''));
    await this.refresh();
  }

  async refresh() {
    const days = new Map(), lines = [], spans = new Map(), f = this.file(LOG), text = f ? await this.app.vault.read(f) : '';
    if (f) {
      const d = new Date(), mac = await this.mac();
      d.setDate(d.getDate() - 1);
      const recent = key(d);
      let on = true;
      for (const raw of text.split('\n')) {
        const [, l, code] = raw.match(/^([^]*?)(?: %%(\w+)%%)?\s*$/);
        if (l.startsWith('## ')) { on = named(l.slice(3)) === STUDY; continue; }
        const m = on && l.match(LINE);
        if (!m) continue;
        const k = `${m[3]}-${m[2]}-${m[1]}`, a = m[4] * 60 + +m[5], long = m[6] ? (m[6] * 60 + +m[7] - a + 1440) % 1440 : 0;
        const span = m[6] ? [a, a + long] : null;
        let min = m[8] || m[9] ? (+m[8] || 0) * 60 + (+m[9] || 0) : long;
        if (span) {
          const had = spans.get(k) || [];
          min = Math.max(0, minus(span, had).reduce((n, [x, y]) => n + y - x, min - long));
          spans.set(k, [...had, span]);
        }
        days.set(k, (days.get(k) || 0) + min);
        lines.push({ k, min, span, cards: +(l.match(/ · (\d+) cards?\b/)?.[1] || 0), names: topics(l.split(' · ').slice(1)), timer: / · (focus|stopwatch)\b/.test(l), signed: !!code && !!mac && k >= recent && code === await mac(l) });
      }
    }
    this.days = days;
    this.lines = lines;
    if (this.data.invite && this.text !== undefined && this.text !== text) {
      this.data.unsent = true;
      this.save();
      window.clearTimeout(this.sharing);
      this.sharing = window.setTimeout(() => this.sync(true), 5000);
    }
    this.text = text;
    this.views.forEach((v) => v.draw());
  }

  async claude(prompt) {
    if (!Platform.isDesktopApp || !Platform.isWin) return new Notice('claude opens on windows only');
    const dir = this.app.vault.adapter.getBasePath();
    const text = prompt.replace(/"/g, '\'').replace(/\\+$/, '');
    const ok = await run('wt.exe', ['-d', dir, 'claude', ...(text ? [text.replace(/;/g, '\\;')] : [])], { cwd: dir })
      || await run('cmd.exe', [`/d /c start "" claude${text ? ` "${text}"` : ''}`], { cwd: dir, windowsVerbatimArguments: true });
    if (!ok) return new Notice('couldn\'t open a terminal');
    const skill = (text.match(/^\/([\w-]+)/) || [])[1];
    if (CHAT.includes(skill)) this.follow(text.slice(1).replace(/[,·]/g, ' ').replace(/\s+/g, ' ').trim(), Date.now());
  }

  sandbox() {
    const { ipcRenderer } = require('electron'), cp = require('child_process'), fs = require('fs'), path = require('path');
    const dir = this.app.vault.adapter.getBasePath(), box = path.join(dir, SANDBOX);
    if (!Object.values(ipcRenderer.sendSync('vault-list')).some((v) => v.path === box && v.open)) {
      const cfg = this.app.vault.configDir, id = 'obsidian-importer', mine = `${cfg}/plugins/${id}/`;
      const files = cp.execFileSync('git', ['ls-files', '-z', '--', cfg], { cwd: dir, windowsHide: true }).toString().split('\0')
        .filter((f) => f && (!f.startsWith(`${cfg}/plugins/`) || f.startsWith(mine)));
      fs.rmSync(box, { recursive: true, force: true });
      fs.mkdirSync(path.join(box, cfg), { recursive: true });
      for (const f of [...files, `${mine}data.json`]) {
        const from = path.join(dir, f), to = path.join(box, f);
        if (!fs.existsSync(from)) continue;
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(from, to);
      }
      fs.writeFileSync(path.join(box, cfg, 'community-plugins.json'), JSON.stringify([id]));
    }
    ipcRenderer.sendSync('vault-open', box, false);
  }

  follow(what, at) {
    const path = require('path'), fs = require('fs').promises;
    const root = process.env.CLAUDE_CONFIG_DIR || path.join(require('os').homedir(), '.claude');
    const dir = path.join(root, 'projects', this.app.vault.adapter.getBasePath().replace(/[^a-zA-Z0-9]/g, '-'));
    let file = null, seen = at;
    const find = async () => {
      let first = Infinity, out = null;
      for (const n of await fs.readdir(dir)) {
        const p = path.join(dir, n);
        if (!n.endsWith('.jsonl') || this.chats.has(p)) continue;
        const born = (await fs.stat(p)).birthtimeMs;
        if (born >= at - 5000 && born < first) { first = born; out = p; }
      }
      return out;
    };
    const check = async () => {
      if (!file) {
        file = await find().catch(() => null);
        if (!file) return Date.now() - at > IDLE_GAP;
        this.chats.add(file);
      }
      const t = (await fs.stat(file)).mtimeMs;
      if (t > seen) { seen = t; await this.beat(t, { claude: [what] }); }
      return Date.now() - seen > 60 * 60000;
    };
    const id = window.setInterval(() => check().catch(() => true).then((done) => {
      if (!done) return;
      window.clearInterval(id);
      this.chats.delete(file);
    }), BEAT_EVERY);
    this.registerInterval(id);
  }
};
