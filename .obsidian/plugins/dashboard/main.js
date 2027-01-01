const { Plugin, MarkdownRenderChild, MarkdownView, Modal, Setting, Notice, Platform, TFile, FileView, requestUrl, editorInfoField, editorLivePreviewField } = require('obsidian');
const { StateField } = require('@codemirror/state');
const { EditorView, Decoration, WidgetType } = require('@codemirror/view');

const DASHBOARD = 'dashboard.md';
const LOG = 'dashboard/log.md';
const CALENDAR = 'dashboard/calendar.md';
const FRIENDS = 'dashboard/friends.json';
const QUOTES = 'notes/quotes.md';
const JOURNAL = 'notes/journal';
const TASKS = 'kanbans/tasks.md';
const TODO = 'to-do';
const DONE = 'completed';
const INBOX = 'inbox';
const ONENOTE = 'onenote';
const SCHOOL = 'school';
const MISTAKES = 'school/mistakes';
const TEMPLATE = 'templates/mistake.md';
const HUBS = 'templates/hub.md';
const SKIP = ['templates', 'onenote', 'kanbans'];
const CHAT = ['quiz', 'mark', 'transcribe'];
const STUDY = 'study';
const RNOTE = 'rnote';
const RNOTE_LINK = /^\[\[([^[\]|#]+\.rnote)(?:\|[^[\]]*)?\]\][ \t]*$/gm;
const RNOTE_APP = 'C:/Program Files/Rnote/bin/rnote.exe';
const REPO = 'https://forgejo.hcg-leo.duckdns.org/hcg-leo/obsidian';
const REPLY = 'reply.rnote';
const QUESTION = 'reply.md';
const GOAL = 30;
const FOCUS = 30;
const IDLE_GAP = 5 * 60000;
const READ_LEAST = 3 * 60000;
const READ_GAP = 2 * 60000;
const LEAST = 2 * 60000;
const JUST_NOW = 15000;
const BEAT_EVERY = 15000;
const SYNC_EVERY = 5 * 60000;
const CHECK_EVERY = 20 * 60000;
const CHECK_END = 30 * 60000;
const REMEMBER = 30 * 86400000;
const GONE_FOR = 7 * 86400000;
const CELL = 12;
const SOON = 3;
const NEXT_WITHIN = 14;
const REST = 3;
const HUB = 'hub';
const TILES = ['quotes', 'tasks', 'calendar', 'school', 'friends', 'journal', 'claude'];
const LATER = ['obsidian-kanban', 'obsidian-spaced-repetition', 'various-complements', 'remotely-save'];
const COLOURS = [0xa3be8c, 0xebcb8b, 0x81a1c1, 0xd08770, 0xb48ead, 0xbf616a, 0x8fbcbb, 0x5e81ac, 0x88c0d0];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const NAMED = /^(?:\d+ cards?|notes|summaries|read|rnote|claude|focus): (.+)$/;
const NONE = `make a folder in ${SCHOOL} for each subject`;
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
const CANVAS = 'canvas';
const READABLE = ['md', RNOTE, CANVAS, 'pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'avif', 'bmp'];
const INPUTS = ['keydown', 'beforeinput', 'paste', 'cut', 'drop', 'pointerdown', 'touchstart', 'wheel'];
const TYPING = INPUTS.slice(0, 5);
const readable = (f) => f instanceof TFile && READABLE.includes(f.extension);
const flat = (t) => t.replace(/[,·:]/g, ' ').replace(/\s+/g, ' ').trim();
const plural = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;
const base = (path) => path.split('/').pop().replace(/\.(md|rnote)$/, '');
const hub = (path) => { const p = inside(path, SCHOOL) || []; return p.length === 2 && base(path) === p[0]; };
const studied = (path) => (inside(path, SCHOOL) || []).length > 1 && !hub(path);
const learnt = (path) => studied(path) || !!inside(path, ONENOTE) || path === REPLY || path === QUESTION;
const tagged = (fm) => [].concat(fm?.tags ?? []).flatMap((t) => String(t).split(/[\s,]+/)).some((t) => t.replace(/^#/, '') === HUB);
const grouped = (f) => (f.parent?.name === f.basename
  ? `path:"${f.basename}/"`
  : `file:/^${f.basename.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}( |\\.|$)/`);
const minutes = (ms) => Math.round(ms / 60000);
const entry = (a, b, done) => [`- ${day(new Date(a))} ${time(new Date(a))}-${time(new Date(b))} ${dur(minutes(b - a))}`, ...done].join(' · ');
const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
const link = (el, go) => {
  el.addClass('dashboard-link');
  el.tabIndex = 0;
  el.addEventListener('click', (e) => { stop(e); go(); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === el) { stop(e); go(); } });
  return el;
};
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
const wordsIn = (...all) => all.join(' ').split(/\s+/).filter(Boolean).length;
const written = (f, t) => {
  if (f.extension !== CANVAS) return t;
  try { return JSON.parse(t).nodes.map((n) => n.text || '').filter(Boolean).join('\n\n'); } catch { return ''; }
};

function work(before, after) {
  const old = reviews(before);
  let cards = 0;
  for (const r of reviews(after)) {
    const i = old.indexOf(r);
    if (i < 0) cards++;
    else old.splice(i, 1);
  }
  const [a, b] = parts(clean(before)), [c, d] = parts(clean(after));
  return { cards, notes: a !== c, summaries: b !== d, words: wordsIn(c, d) - wordsIn(a, b) };
}

const KINDS = ['reviewed', 'notes', 'summaries', 'rnote', 'read', 'claude'];
const empty = () => ({ cards: 0, words: 0, strokes: 0, ...Object.fromEntries(KINDS.map((k) => [k, []])) });
const list = (w) => {
  const seen = [...w.notes, ...w.summaries, ...w.rnote], { notes, summaries, rnote, claude } = w, read = w.read.filter((n) => !seen.includes(n));
  const cards = w.cards && `${plural(w.cards, 'card')}${w.reviewed.length ? `: ${w.reviewed.join(', ')}` : ''}`;
  return [cards, w.words > 0 && plural(w.words, 'word'), w.strokes > 0 && plural(w.strokes, 'stroke'), ...Object.entries({ notes, summaries, rnote, read, claude }).map(([k, v]) => v.length && `${k}: ${v.join(', ')}`)].filter(Boolean);
};

function heat(box, value, picked, pick, say = dur) {
  const weeks = Math.max(1, Math.min(53, Math.floor((box.parentElement.clientWidth + 2) / CELL)));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = monday();
  d.setDate(d.getDate() - (weeks - 1) * 7);
  box.empty();
  const months = box.createDiv('study-months'), graph = box.createDiv('study-graph');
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
    const c = graph.createDiv({ cls: `l${level(v, top)}`, attr: { 'aria-label': `${label(k)} · ${say(v)}`, 'data-tooltip-position': 'top' } });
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

const whole = (times) => {
  let sum = 0;
  return [...times].map(([s, v]) => {
    const was = Math.round(sum);
    sum += v;
    return [s, Math.round(sum) - was];
  }).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
};

const streak = (get, goal = GOAL) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  let n = get(key(d)) >= goal ? 1 : 0;
  for (;; n++) {
    d.setDate(d.getDate() - 1);
    if (!(get(key(d)) >= goal)) return n;
  }
};

const topics = (parts) => parts.flatMap((x) => x.trim().match(NAMED)?.[1].split(', ') ?? []);
const inline = (all) => all.filter(Boolean).map((t) => t.replace(/ /g, ' ')).join(' · ');
const did = (parts) => Object.fromEntries(parts.map((x) => x.trim().match(/^(?:(\d+) (card|word|stroke)s?\b|(notes|summaries|rnote|read|claude): (.+)$)/)).filter(Boolean)
  .map(([, n, what, kind, names]) => (kind ? [kind, names.split(', ').length] : [`${what}s`, +n])));
const says = ({ how, did: d = {} }) => {
  const all = [
    d.cards && plural(d.cards, 'card'),
    d.words ? `wrote ${plural(d.words, 'word')}` : (d.notes || d.summaries) && 'edited notes',
    d.strokes ? plural(d.strokes, 'pen stroke') : d.rnote && 'wrote in rnote',
    d.read && `read ${plural(d.read, 'note')}`,
    d.claude && 'claude',
  ].filter(Boolean);
  if (how === 'timer') all.unshift(all.length ? 'timer' : 'timer only');
  return all;
};
const uncounted = ({ notes = 0, timer = 0, hand = 0, count = 0 }) => Math.min(hand, Math.max(0, notes + timer + hand - count));
const how = (v) => [['in notes', v.notes], ['on the timer', v.timer], ['typed in', v.hand - uncounted(v)], ['typed in, not counted', uncounted(v)], ['before joining, not counted', v.old]].filter(([, n]) => n > 0).map(([s, n]) => [s, dur(n)]);
const sums = (lines) => lines.reduce((v, l) => {
  v[l.signed ? (l.timer ? 'timer' : 'notes') : 'hand'] += l.min;
  return v;
}, { notes: 0, timer: 0, hand: 0 });

const enough = (s) => s.last - s.start >= (s.work.cards ? 30000 : LEAST);

const split = (subjects, total) => {
  const other = subjects.reduce((n, [, v]) => n - v, total);
  return [...subjects, ['no subject', other]].filter(([, v]) => v > 0).map(([s, v]) => [s, dur(v)]);
};

const pair = (el, a, b) => {
  const r = el.createDiv('dashboard-row');
  r.createSpan({ text: a });
  if (b) r.createSpan({ cls: 'dashboard-side', text: b });
  return r;
};

function stats(el, title, total, groups) {
  el.empty();
  if (title) pair(el, title, dur(total)).addClass('study-head');
  for (const rows of groups.filter((g) => g.length)) {
    const all = el.createDiv('study-group');
    for (const [name, v] of rows) pair(all, name, v);
  }
}

function title(head, name, n, done, text) {
  head.empty();
  head.createSpan({ text: name });
  const s = head.createSpan('study-streak');
  s.createSpan({ cls: done ? 'study-first' : '', text: String(n) });
  s.appendText(` day streak · ${text}`);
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

class Tile extends MarkdownRenderChild {
  constructor(plugin, el) { super(el); this.plugin = plugin; this.picked = null; this.width = 0; }

  onload() {
    const p = this.plugin, el = this.containerEl;
    el.addClass('dashboard-tile');
    this.head = el.createDiv('dashboard-title');
    this.body = el.createDiv();
    this.setup();
    p.tiles.add(this);
    this.register(() => p.tiles.delete(this));
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === this.width) return;
      this.width = el.clientWidth;
      this.draw();
    });
    ro.observe(el);
    this.register(() => ro.disconnect());
    this.draw();
  }

  pick(k) {
    this.picked = this.picked === k ? null : k;
    this.draw();
  }

  row(text, side, click) {
    const r = pair(this.body, text, side);
    return click ? link(r, click) : r;
  }
}

class Study extends Tile {
  setup() {
    const p = this.plugin, timer = this.containerEl.createDiv('study-timer');
    link(this.head, () => p.open(LOG));
    this.heat = this.body.createDiv();
    this.info = this.body.createDiv('study-stats');
    this.clock = timer.createEl('b');
    this.mins = timer.createEl('input', { type: 'number', attr: { min: 1, max: 600 } });
    this.unit = timer.createSpan('dashboard-side');
    this.subject = timer.createEl('select', { cls: 'dropdown' });
    this.btn = timer.createEl('button');
    const set = () => { p.setMins(this.mins.value); this.mins.value = String(p.data.focus); };
    const go = (e) => {
      stop(e);
      if (p.asking) return p.yes();
      set();
      p.focus(this.subject.value);
      this.subject.value = '';
    };
    set();
    this.btn.addEventListener('click', go);
    this.mins.addEventListener('change', set);
    this.mins.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(e); });
    p.logged();
  }

  tick() {
    const p = this.plugin, m = p.data.session, now = [p.live(), !!m, !!p.asking].join();
    if (m) this.clock.setText(clock(Math.max(0, m.until - Date.now())));
    if (now === this.now) return;
    this.now = now;
    this.draw();
  }

  draw() {
    const p = this.plugin, m = p.data.session, k = this.picked, today = key(new Date()), live = p.live();
    const of = (d) => (p.days.get(d) || 0) + (d === today ? live : 0), done = of(today) >= GOAL;
    title(this.head, !m && live ? `${STUDY} · now ${dur(live)}` : STUDY, streak(of), done, done ? 'done today' : `${dur(GOAL - of(today))} to go`);
    heat(this.heat, of, k, (d) => this.pick(d));
    stats(this.info, k && label(k), of(k), k ? p.stats(k) : []);
    const all = ['', ...p.subjects()];
    if ([...this.subject.options].map((o) => o.value).join('/') !== all.join('/') || !this.subject.options.length) {
      this.subject.empty();
      for (const s of all) this.subject.createEl('option', { value: s, text: s || 'subject' });
    }
    this.clock.toggle(!!m);
    this.mins.toggle(!m);
    this.unit.setText(m ? m.subject : 'min');
    this.subject.toggle(!m && all.length > 1);
    this.btn.setText(m ? (p.asking ? 'still studying?' : 'stop') : 'focus');
    this.btn.toggleClass('mod-cta', !m || !!p.asking);
  }
}

class Journal extends Tile {
  setup() {
    this.heat = this.body.createDiv();
    this.btn = this.containerEl.createEl('button', { text: 'write' });
    this.btn.addEventListener('click', (e) => { stop(e); this.plugin.app.commands.executeCommandById('daily-notes'); });
  }

  async draw() {
    const words = await this.plugin.words(), today = key(new Date()), of = (d) => words.get(d) || 0;
    const say = (n) => `${n} word${n === 1 ? '' : 's'}`;
    const open = (d) => { if (words.has(d)) this.plugin.open(`${JOURNAL}/${d.split('-').reverse().join('-')}.md`); };
    title(this.head, 'journal', streak(of, 1), of(today) > 0, say(of(today)));
    this.btn.toggleClass('mod-cta', !of(today));
    heat(this.heat, of, null, open, say);
  }
}

const plain = (t) => t.replace(/@\{([^}]*)\}/g, '$1').replace(/@?\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').trim();

class Quote extends Tile {
  setup() {
    this.head.remove();
    link(this.containerEl, () => this.plugin.open(QUOTES)).addClass('dashboard-quote');
  }

  async draw() {
    const p = this.plugin, f = p.file(QUOTES), el = this.body;
    const all = f ? [...(await p.app.vault.cachedRead(f)).matchAll(/^- (.+)$/gm)].map((m) => m[1]) : [];
    el.empty();
    if (!all.length) return el.setText(`add quotes to ${QUOTES}`);
    const [, q, by] = all[dayNo() % all.length].match(/^(.+?)(?: - ((?:(?! - ).)+))?$/);
    el.createDiv({ text: q });
    if (by) el.createDiv({ cls: 'dashboard-side', text: `- ${by}` });
  }
}

const lane = (lines, name) => {
  const i = lines.findIndex((l) => l.startsWith('## ') && named(l.slice(3)) === name);
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !/^(## |\*\*\*|%%)/.test(lines[j])) j++;
  return [i + 1, j];
};

const shown = (n) => n?.type === 'leaf' ? [n.state?.type] : (n?.type === 'tabs' ? [n.children?.[n.currentTab || 0]] : n?.children || []).flatMap(shown);

const URGENT = /^!+(?!\[)\s*(?=\S)/;

const todo = (text) => {
  const lines = text.split('\n'), at = lane(lines, TODO);
  return at ? lines.slice(...at).flatMap((l) => l.match(/^- \[ \] (.*)/)?.[1] ?? []) : [];
};

function card(text, name, add) {
  const lines = text.split('\n'), at = lane(lines, name);
  if (!at) return null;
  let [i, j] = at;
  while (j > i && !lines[j - 1].trim()) j--;
  lines.splice(j, 0, ...(j === i ? ['', ...add] : add));
  return lines.join('\n');
}

function shift(text, raw, done) {
  const lines = text.split('\n'), at = lane(lines, done ? TODO : DONE), line = `- [${done ? ' ' : 'x'}] ${raw}`.trimEnd();
  const i = at ? lines.slice(...at).findIndex((l) => l.trimEnd() === line) : -1;
  if (i < 0) return text;
  let n = 1;
  while (/^(\t| {4})/.test(lines[at[0] + i + n] ?? '')) n++;
  const moved = lines.splice(at[0] + i, n);
  moved[0] = `- [${done ? 'x' : ' '}] ${raw}`;
  return card(lines.join('\n'), done ? DONE : TODO, moved);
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

class Todo extends Tile {
  setup() {
    const p = this.plugin;
    this.head.setText('tasks');
    this.done = [];
    link(this.head, () => p.open(TASKS));
    const input = this.input = this.containerEl.createEl('input', { type: 'text', attr: { placeholder: 'add a task' } });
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
    const f = this.plugin.file(TASKS), all = f ? todo(await this.plugin.app.vault.read(f)) : [], today = dayNo();
    this.done = this.done.filter((x) => x.day === today);
    this.body.empty();
    if (!all.length && !this.done.length) return this.row('nothing to do');
    for (const raw of [...all.filter((t) => URGENT.test(t)), ...all.filter((t) => !URGENT.test(t))]) this.task(raw, null);
    for (const x of this.done) this.task(x.raw, x);
  }

  task(raw, was) {
    const p = this.plugin, r = this.row(plain(raw.replace(URGENT, '')), '', () => p.open(TASKS)), box = r.createEl('input', { type: 'checkbox', cls: 'task-list-item-checkbox' });
    r.prepend(box);
    r.toggleClass('is-done', !!was);
    r.toggleClass('is-bad', URGENT.test(raw));
    box.checked = !!was;
    box.addEventListener('click', (e) => e.stopPropagation());
    box.addEventListener('change', async () => {
      const ok = await p.moveTask(raw, !was);
      if (was) this.done.remove(was);
      else if (ok) this.done.push({ raw, day: dayNo() });
      this.draw();
    });
  }
}

class Dates extends Tile {
  setup() {
    this.head.setText('calendar');
    link(this.head, () => this.plugin.open(CALENDAR));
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
    const date = add.createEl('input', { type: 'date', attr: { required: true } });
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
    this.head.remove();
    link(this.containerEl, async () => {
      await this.plugin.later();
      this.plugin.app.commands.executeCommandById('obsidian-spaced-repetition:srs-review-flashcards');
    });
  }

  async draw() {
    const c = await this.plugin.decks();
    this.body.empty();
    this.row('cards', [c.due && `${c.due} due`, c.fresh && `${c.fresh} new`].filter(Boolean).join(' · ') || 'nothing due').addClass('study-head');
  }
}

class Claude extends Tile {
  setup() {
    this.head.setText('claude');
    if (!Platform.isDesktopApp || !Platform.isWin) return this.row('opens on windows');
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
const change = (tests) => {
  const [now, was] = [...new Set(tests.map((t) => t.at))].sort((a, b) => b - a).map((at) => tests.filter((t) => t.at === at));
  return was && { by: avg(now) - avg(was), since: was[0].term || day(new Date(was[0].at)) };
};
const shade = (pct) => ({ 9: 'is-good', 8: 'is-ok', 7: 'is-low' })[grade(pct)] || 'is-bad';

class AddTest extends Modal {
  constructor(plugin) { super(plugin.app); this.plugin = plugin; }

  onOpen() {
    const p = this.plugin, el = this.contentEl, subjects = p.subjects();
    this.titleEl.setText('add test');
    if (!subjects.length) return el.setText(NONE);
    const v = { subject: subjects.includes(p.data.subject) ? p.data.subject : subjects[0], topic: '', score: '', date: new Date(), term: '' };
    const topics = el.createEl('datalist', { attr: { id: 'dashboard-test-topics' } });
    const fill = () => {
      topics.empty();
      for (const x of p.topics(v.subject)) topics.createEl('option', { attr: { value: x.basename } });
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
      const topic = v.topic.replace(/[\\/:*?"<>|#^[\]]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!topic) return fields.topic.focus();
      const got = v.score.replace(/\s+/g, '');
      if (score(got) === null) return fields.score.focus();
      this.close();
      p.addTest(v.subject, topic, got, v.date, v.term);
    };
    new Setting(el).addButton((b) => b.setButtonText('add').setCta().onClick(go));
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
    const c = change(all);
    if (c) this.contentEl.createDiv({ cls: c.by ? (c.by > 0 ? 'is-good' : 'is-bad') : 'dashboard-side', text: c.by ? `${c.by > 0 ? 'up' : 'down'} ${Math.abs(c.by)}% since ${c.since}` : `same as ${c.since}` });
    const table = this.contentEl.createEl('table');
    for (const t of all) {
      const tr = link(table.createEl('tr'), () => { this.close(); p.app.workspace.getLeaf(false).openFile(t.file); });
      tr.createEl('td', { text: t.file.basename });
      tr.createEl('td', { cls: 'dashboard-side', text: t.term || day(new Date(t.at)) });
      tr.createEl('td', { cls: shade(t.pct), text: `${Math.round(t.pct)}%` });
      tr.createEl('td', { cls: shade(t.pct), text: String(grade(t.pct)) });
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
    const subjects = p.subjects(), week = p.week(), now = latest(p.tests().filter((t) => subjects.includes(t.subject)));
    const pct = new Map([...new Set(now.map((t) => t.subject))].map((s) => [s, avg(now.filter((t) => t.subject === s))]));
    const rows = [...new Set([...pct.keys(), ...[...week].filter(([s, v]) => v >= 0.5 && subjects.includes(s)).map(([s]) => s)])]
      .sort((a, b) => (pct.get(a) ?? 101) - (pct.get(b) ?? 101) || a.localeCompare(b));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const ev = all.map((x) => ({ s: about(x.text, subjects), n: Math.round((x.date - today) / 86400000) }))
      .filter((x) => x.s && x.n >= 0 && x.n <= NEXT_WITHIN).sort((a, b) => a.n - b.n)[0];
    const next = p.revise(now, ev?.s), least = ev?.s ?? subjects.reduce((a, s) => (a === null || (week.get(s) || 0) < (week.get(a) || 0) ? s : a), null);
    const hubOf = (s) => async () => p.open((await p.hub(s)).path);
    this.head.setText(now.length ? `subjects · ${avg(now)}%` : 'subjects');
    this.body.empty();
    const side = ev ? `test ${until(ev.n)}` : next && (next.pct === undefined ? next.subject : `${Math.round(next.pct)}%`);
    if (next) this.row(`revise · ${next.name}`, side, () => p.open(next.file.path));
    else if (least) this.row(`revise · ${least}`, side, hubOf(least));
    if (!rows.length) return this.row(subjects.length ? 'no tests yet' : NONE);
    for (const s of rows) {
      const has = pct.has(s), t = Math.round(week.get(s) || 0);
      this.row(s, t ? dur(t) : '-', has ? () => new Subject(p, s).open() : hubOf(s))
        .createSpan({ cls: `dashboard-pct ${has ? shade(pct.get(s)) : 'dashboard-side'}`, text: has ? `${pct.get(s)}%` : '-' });
    }
  }
}

class Choose extends Modal {
  constructor(plugin) { super(plugin.app); this.plugin = plugin; }

  onOpen() {
    const p = this.plugin;
    this.titleEl.setText('tiles');
    for (const name of TILES) {
      new Setting(this.contentEl).setName(name).addToggle((t) => t.setValue(!p.data.hidden.includes(name)).onChange((on) => {
        p.data.hidden = TILES.filter((x) => (x === name ? !on : p.data.hidden.includes(x)));
        p.save();
        p.hide();
      }));
    }
  }

  onClose() { this.contentEl.empty(); }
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
    this.open = null;
    this.box = el.createEl('input', { type: 'text' });
    this.box.addEventListener('keydown', async (e) => {
      if (e.key === 'Escape') return this.box.blur();
      if (e.key !== 'Enter' || !this.box.value.trim()) return;
      e.preventDefault();
      if (await p.join(this.box.value.trim())) this.box.value = '';
    });
    p.sync(Date.now() - p.met > 60000);
  }

  draw() {
    const p = this.plugin, me = p.server()?.username, all = me ? Object.entries(p.friends) : [], others = all.filter(([name]) => name !== me);
    this.box.toggle(!p.data.invite || p.refused);
    this.box.placeholder = p.refused ? 'invite stopped working, paste a new one' : 'paste an invite';
    this.body.empty();
    this.head.empty();
    this.head.toggleClass('study-row', !!others.length);
    for (const text of others.length ? ['friends', 'streak', 'today', 'week'] : ['friends']) this.head.createSpan({ text });
    if (me && !p.refused && !others.length) this.row('no friends yet');
    if (others.length) this.board(all);
  }

  board(all) {
    const weeks = new Map(), now = key(monday()), wins = {};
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
    const week = weeks.get(now) || {}, today = key(new Date());
    all.map(([name, f]) => [name, week[name] || 0, f.days])
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .forEach(([name, min, days], i) => {
        const open = this.open === name, run = streak((d) => (days[d] ? days[d].min - (days[d].hand || 0) : 0)), now = days[today]?.count;
        const r = this.row(name, run ? `${run}d` : '-', () => { this.open = open ? null : name; this.picked = null; this.draw(); });
        r.addClass('study-row');
        r.createSpan({ cls: 'dashboard-side', text: now ? dur(now) : '-' });
        r.createSpan({ cls: min ? (i ? '' : 'study-first') : 'dashboard-side', text: min ? dur(min) : '-' });
        if (open) this.friend(days, wins[name] || 0);
      });
    const [names, top] = won(key(monday(monday() - 86400000)));
    if (top) this.body.createDiv({ cls: 'dashboard-side study-won', text: `${names.join(' and ')} won last week with ${dur(top)}` });
  }

  friend(days, wins) {
    const el = this.body.createDiv('study-friend'), k = this.picked, from = key(monday()), sum = (n, all) => all.reduce((a, v) => a + (v[n] || 0), 0);
    heat(el.createDiv(), (d) => days[d]?.min || 0, k, (d) => this.pick(d));
    const info = el.createDiv('study-stats'), some = Object.entries(days).filter(([d]) => (k ? d === k : d >= from)).sort(([a], [b]) => b.localeCompare(a)), all = some.map(([, v]) => v);
    const [total, notes, timer, hand] = ['min', 'notes', 'timer', 'hand'].map((n) => sum(n, all)), log = k && days[k]?.log;
    const head = pair(info, k ? `week › ${label(k)}` : 'this week', dur(total));
    head.addClass('study-head');
    if (k) link(head, () => this.pick(k));
    const rows = (list) => {
      const box = list.length && info.createDiv('study-group');
      return list.map(([a, b]) => pair(box, a, b));
    };
    if (log?.length) this.sessions(info.createDiv('study-group'), log);
    else {
      const subjects = {};
      for (const v of all) for (const [s, n] of Object.entries(v.subjects)) subjects[named(s)] = (subjects[named(s)] || 0) + n;
      rows(split(Object.entries(subjects).sort((a, b) => b[1] - a[1]), total));
    }
    if (!k) {
      const active = some.filter(([, v]) => v.min);
      rows(active.map(([d, v]) => [label(d), dur(v.min)])).forEach((r, i) => link(r, () => this.pick(active[i][0])));
    }
    const foot = info.createDiv('study-group study-foot');
    for (const [n, text] of [[all.reduce((n, v) => n + uncounted(v), 0), 'typed in, not counted'], [total - notes - timer - hand, 'before joining, not counted']]) {
      if (n > 0) foot.createDiv({ cls: 'is-low', text: `${dur(n)} ${text}` });
    }
    if (!log?.length) {
      const cards = sum('cards', all);
      for (const text of [
        inline([notes > 0 && `${dur(notes)} notes`, timer > 0 && `${dur(timer)} timer`]),
        inline([cards && plural(cards, 'card'), !k && plural(wins, 'win'), !k && `${dur(sum('min', Object.values(days)))} total`]),
      ]) if (text) foot.createDiv({ text });
    }
    if (!foot.childElementCount) foot.remove();
  }

  sessions(box, log) {
    for (const s of [...log].sort((a, b) => a.at.localeCompare(b.at))) {
      const el = box.createDiv('study-session');
      pair(el, s.subjects.map(named).join(', ') || 'no subject', dur(s.min));
      const line = el.createDiv({ cls: 'study-foot', text: inline([s.at && (s.to ? `${s.at}-${s.to}` : s.at), ...says(s)]) });
      if (s.how === 'hand') line.createSpan({ cls: 'is-low', text: `${line.textContent ? ' · ' : ''}typed in` });
    }
  }
}

const run = (cmd, args, opts) => new Promise((done) => {
  const cp = require('electron').remote?.require('child_process') ?? require('child_process');
  const p = cp.spawn(cmd, args, { detached: true, stdio: 'ignore', ...opts });
  p.once('error', () => done(false));
  p.once('spawn', () => { p.unref(); done(true); });
});

async function adopt(cwd, git) {
  const fs = require('fs'), dir = `${cwd}/.update`, at = (...args) => git(`--git-dir=${dir}/.git`, '--work-tree=.', ...args);
  const clear = () => fs.rmSync(dir, { recursive: true, force: true });
  clear();
  try {
    await git('clone', '-q', '-n', REPO, dir);
    await at('add', '-A', '--', '.', ':!.update');
    let base, least = Infinity;
    for (const c of (await at('rev-list', 'HEAD')).split('\n')) {
      const n = (await at('diff', '--cached', '--name-only', c)).split('\n').filter(Boolean).length;
      if (n < least) [base, least] = [c, n];
    }
    await at('reset', '-q', base);
    fs.renameSync(`${dir}/.git`, `${cwd}/.git`);
  } finally {
    clear();
  }
  await git('checkout', '-q', '--', '.obsidian/plugins/dashboard', '.obsidian/plugins/lock');
}

async function pull(cwd) {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  const git = (...args) => new Promise((done, fail) => require('child_process').execFile('git', args, { cwd, env, windowsHide: true },
    (e, out, err) => (e ? fail(new Error(e.code === 'ENOENT' ? 'install git from git-scm.com, then restart obsidian' : err.trim() || e.message)) : done(out.trim()))));
  if (!require('fs').existsSync(`${cwd}/.git`)) await adopt(cwd, git);
  const upstream = await git('rev-parse', '--symbolic-full-name', '@{u}'), old = await git('rev-parse', upstream);
  await git('fetch');
  if (await git('rev-list', '--count', `HEAD..${upstream}`) === '0') return false;
  const from = await git('merge-base', '--fork-point', upstream, 'HEAD').catch(() => old);
  await git('rebase', '--autostash', '--onto', upstream, from).catch(async (e) => {
    await git('rebase', '--abort').catch(() => {});
    throw e;
  });
  const clash = (await git('diff', '--name-only', '--diff-filter=U')).split('\n').filter(Boolean);
  if (clash.length) {
    await git('checkout', 'stash@{0}', '--', ...clash);
    await git('reset', '-q');
    await git('stash', 'drop');
  }
  return true;
}

const rgb = (c) => `rgb(${[c.r, c.g, c.b].map((v) => Math.round(v * 255)).join(' ')})`;
const grey = (c) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 0.15;
const tone = (c, bg) => {
  if (!grey(c)) {
    const light = 0.21 * c.r + 0.72 * c.g + 0.07 * c.b, lift = (v) => v + (1 - v) * Math.max(0, (0.5 - light) / (1 - light));
    return rgb({ r: lift(c.r), g: lift(c.g), b: lift(c.b) });
  }
  const [a, b] = [c, bg].map((v) => (v.r + v.g + v.b) / 3);
  return `color-mix(in srgb, var(--text-normal) ${Math.round((Math.abs(a - b) / Math.max(b, 1 - b)) * 100)}%, var(--background-primary))`;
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

const page = ({ svg_data, intrinsic_size: [w, h] }) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${svg_data}</svg>`)}`;

const LAYERS = ['document', 'image', 'highlighter'];
const CURVES = { const: () => 1, linear: (p) => p, sqrt: Math.sqrt, cbrt: Math.cbrt, pow2: (p) => p ** 2, pow3: (p) => p ** 3 };
const DASHES = { dotted: [0, 0], dashed_narrow: [1, 0.618], dashed_equidistant: [1, 1], dashed_wide: [1, 1.618] };
const place = (a) => ([x, y]) => [a[0] * x + a[3] * y + a[6], a[1] * x + a[4] * y + a[7]];
const matrix = (a) => `matrix(${[0, 1, 3, 4, 6, 7].map((i) => a[i]).join(' ')})`;
const corners = (l, t, r, b) => [[l, t], [r, t], [r, b], [l, b], [l, t]];
const bounds = (pts, pad = 0) => pts.reduce(([l, t, r, b], [x, y]) => [Math.min(l, x - pad), Math.min(t, y - pad), Math.max(r, x + pad), Math.max(b, y + pad)], [Infinity, Infinity, -Infinity, -Infinity]);
const bend = (...p) => Array.from({ length: 33 }, (_, i) => {
  let q = p;
  while (q.length > 1) q = q.slice(1).map((to, k) => to.map((v, n) => q[k][n] + ((v - q[k][n]) * i) / 32));
  return q[0];
});

const SHAPES = {
  line: (s) => [[s.start, s.end]],
  arrow: ({ start, tip }, width) => {
    const at = Math.atan2(tip[1] - start[1], tip[0] - start[0]), size = 10 + 1.8 * width;
    const wing = (turn) => [tip[0] + size * Math.cos(at + turn), tip[1] + size * Math.sin(at + turn)];
    return [[start, tip], [wing((13 / 16) * Math.PI), tip, wing((-13 / 16) * Math.PI)]];
  },
  polyline: (s) => [[s.start, ...s.path]],
  polygon: (s) => [[s.start, ...s.path, s.start]],
  rect: ({ cuboid: { half_extents: [w, h] }, transform }) => [corners(-w, -h, w, h).map(place(transform.affine))],
  ellipse: ({ radii: [w, h], transform }) => [Array.from({ length: 73 }, (_, i) => [w * Math.cos((i * Math.PI) / 36), h * Math.sin((i * Math.PI) / 36)]).map(place(transform.affine))],
  quadbez: (s) => [bend(s.start, s.cp, s.end)],
  cubbez: (s) => [bend(s.start, s.cp1, s.cp2, s.end)],
};
const UNFILLED = ['line', 'arrow', 'polyline'];

function penned({ start, segments }, st) {
  const curve = CURVES[st.pressure_curve] ?? CURVES.const, lines = [];
  const add = (pt) => {
    const width = Math.max(1, Math.round((st.stroke_width * curve(pt[2]) * 4) / curve(0.5)) / 4), last = lines.at(-1);
    if (last?.[1] === width) last[0].push(pt);
    else lines.push([last ? [last[0].at(-1), pt] : [pt], width]);
  };
  let from = [...start.pos, start.pressure];
  add(from);
  for (const s of segments.map((g) => Object.values(g)[0])) {
    const to = [...s.end.pos, s.end.pressure], via = [s.cp, s.cp1, s.cp2].filter(Boolean).map((c) => [...c, s.end.pressure]);
    if (via.length) bend(from, ...via, to).slice(1).forEach(add);
    else add(to);
    from = to;
  }
  return lines;
}

function typed({ text, text_style: s }, color) {
  const el = document.body.createDiv('rnote-text'), bytes = new TextEncoder().encode(text);
  const look = (el, o) => el.setCssStyles({
    ...(o.color && { color: color(o.color) }),
    ...(o.font_size && { fontSize: `${o.font_size}px` }),
    ...(o.font_weight && { fontWeight: o.font_weight < 600 ? 'normal' : String(o.font_weight) }),
    ...(o.font_style && { fontStyle: o.font_style === 'italic' ? 'italic' : 'normal' }),
    textDecoration: [o.underline && 'underline', o.strikethrough && 'line-through'].filter(Boolean).join(' '),
  });
  look(el, s);
  if (s.max_width) el.setCssStyles({ [s.alignment === 'start' ? 'maxWidth' : 'width']: `${s.max_width}px`, textAlign: s.alignment === 'fill' ? 'justify' : s.alignment });
  const marks = s.ranged_text_attributes.map(({ range, attribute }) => [range.start, Math.min(range.end, bytes.length), attribute]);
  const cuts = [...new Set([0, bytes.length, ...marks.flatMap(([a, b]) => [Math.min(a, b), b])])].sort((a, b) => a - b);
  cuts.slice(1).forEach((end, i) => {
    const { text_color, ...o } = Object.assign({}, ...marks.filter(([a, b]) => a <= cuts[i] && b >= end).map(([, , attribute]) => attribute));
    look(el.createSpan({ text: new TextDecoder().decode(bytes.subarray(cuts[i], end)) }), { ...o, color: text_color });
  });
  const size = [el.offsetWidth + 1, el.offsetHeight];
  el.remove();
  return [el, size];
}

async function snapshot(buf) {
  const raw = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(raw).text()).data.engine_snapshot;
}

async function penwork(buf) {
  const all = (await snapshot(buf)).stroke_components.map((s) => s?.value).filter((v) => v && !Object.values(v)[0]?.rectangle);
  return [all.length, JSON.stringify(all).length];
}

const rnoteOpen = () => new Promise((done) => {
  const win = process.platform === 'win32';
  require('child_process').execFile(win ? 'tasklist' : 'pgrep', win ? ['/fi', 'imagename eq rnote.exe', '/nh'] : ['-xi', RNOTE], { windowsHide: true }, (_, out) => done(win ? /rnote/i.test(out) : !!out?.trim()));
});

const sent = (line) => {
  try {
    const { type, isMeta, isSidechain, timestamp, message } = JSON.parse(line), c = message?.content;
    if (type !== 'user' || isMeta || isSidechain || (Array.isArray(c) && c.some((x) => x.type === 'tool_result'))) return 0;
    const text = typeof c === 'string' ? c : c.find((x) => x.type === 'text')?.text ?? '';
    return /^(<(local-command|task-notification|bash-)|\[SYSTEM)/.test(text) ? 0 : Date.parse(timestamp) || 0;
  } catch { return 0; }
};

const cells = (from, to, size) => {
  const slack = Math.min(20, (to - from) / 2), first = Math.floor((from + slack) / size);
  return Array.from({ length: Math.floor((to - slack) / size) - first + 1 }, (_, i) => first + i);
};

async function sketch(buf) {
  const doc = await snapshot(buf);
  const { background: { color: bg }, format: { width: wide, height: tall } } = doc.document.config, drawn = [], sheets = [];
  const rank = (l) => (l?.user_layer === undefined ? LAYERS.indexOf(l) : LAYERS.length + l.user_layer);
  const all = doc.stroke_components.map((s, i) => [s?.value, doc.chrono_components[i]?.value]).filter(([v]) => v)
    .sort(([, a], [, b]) => rank(a?.layer) - rank(b?.layer) || (a?.t ?? 0) - (b?.t ?? 0));
  const cover = (pts, pad) => {
    const b = bounds(pts, pad);
    drawn.at(-1)[1].push([b[0], b[1]], [b[2], b[3]]);
    return b;
  };
  const over = (l, t, r, b) => sheets.some((s) => l + r >= 2 * s[0] && l + r <= 2 * s[2] && t + b >= 2 * s[1] && t + b <= 2 * s[3]);
  for (const [value, chrono] of all) {
    const [kind, v] = Object.entries(value)[0], item = createSvg('g');
    drawn.push([item, []]);
    if (v.rectangle) {
      const { transform: { affine }, cuboid: { half_extents: [w, h] } } = v.rectangle;
      const at = { x: -w, y: -h, width: 2 * w, height: 2 * h, transform: matrix(affine) };
      item.createSvg('rect', { attr: { ...at, fill: rgb(bg) } });
      item.createSvg('image', { attr: { ...at, href: v.image ? picture(v.image) : page(v), preserveAspectRatio: 'none' } });
      sheets.push(cover(corners(-w, -h, w, h).map(place(affine))));
      continue;
    }
    if (kind === 'textstroke') {
      const a = v.transform.affine, line = v.text_style.font_size, on = over(...bounds([[0, 0], [line, line]].map(place(a))));
      const [el, [width, height]] = typed(v, (c) => (on ? rgb(c) : tone(c, bg)));
      item.createSvg('foreignObject', { attr: { width, height, transform: matrix(a) } }).append(el);
      cover(corners(0, 0, width, height).map(place(a)));
      continue;
    }
    const [style, st] = Object.entries(v.style ?? {})[0] ?? [], shape = Object.keys(v.shape ?? {})[0], width = Math.max(1, st?.stroke_width);
    const lines = v.path ? penned(v.path, st) : SHAPES[shape]?.(v.shape[shape], st.stroke_width).map((pts) => [pts, width]);
    if (!lines) continue;
    const area = cover(lines.flatMap(([pts]) => pts), width / 2), on = over(...area), color = (c) => (on ? rgb(c) : tone(c, bg));
    const d = (pts) => `M${(pts.length > 1 ? pts : [pts[0], pts[0]]).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
    const { fill_color: fill, stroke_color: stroke } = st;
    if (fill?.a && shape && !UNFILLED.includes(shape)) {
      const alpha = fill.a * (style === 'rough' && st.fill_style !== 'solid' ? 0.4 : 1);
      item.createSvg('path', { attr: { d: d(lines[0][0]), style: `fill: ${grey(fill) ? color(fill) : rgb(fill)}; fill-opacity: ${alpha}` } });
      if (alpha > 0.5 && !grey(fill)) sheets.push(area);
    }
    if (!stroke?.a) continue;
    const g = item.createSvg('g', { attr: { stroke: color(stroke), opacity: stroke.a * (chrono?.layer === 'highlighter' && !on ? 0.4 : 1) } });
    const dash = shape && DASHES[st.line_style]?.map((v, i) => width * (v * Math.E + 2 * i)).join(' ');
    const fixed = chrono?.layer !== 'highlighter' && { 'vector-effect': 'non-scaling-stroke' };
    for (const [pts, w] of lines) g.createSvg('path', { attr: { d: d(pts), 'stroke-width': w, ...fixed, ...(dash && { 'stroke-dasharray': dash }) } });
  }
  const parts = drawn.filter(([, reach]) => reach.length).map(([item, reach]) => [item, bounds(reach)]);
  if (!parts.length) return null;
  const used = new Map();
  for (const [, [l, t, r, b]] of parts) {
    for (const row of cells(t, b, tall)) {
      for (const col of cells(l, r, wide)) {
        const key = `${row} ${col}`;
        if (!used.has(key)) used.set(key, [row, col, []]);
        used.get(key)[2].push([l, t], [r, b]);
      }
    }
  }
  const pages = createDiv();
  for (const [row, col, reach] of [...used.values()].sort(([a, c], [b, d]) => a - b || c - d)) {
    const x = col * wide, y = row * tall, [l, t, r, b] = bounds(reach, 20), left = Math.max(x, l), top = Math.max(y, t);
    const svg = pages.createSvg('svg', { attr: { viewBox: `${left} ${top} ${Math.max(Math.min(x + wide, r) - left, wide / 4)} ${Math.min(y + tall, b) - top}` } });
    svg.style.maxWidth = `${wide * 1.25}px`;
    svg.append(...parts.filter(([, [l, t, r, b]]) => l < x + wide && r > x && t < y + tall && b > y).map(([item]) => item.cloneNode(true)));
  }
  return pages;
}

const drawing = new WeakMap(), drawn = new WeakMap();
async function ink(app, el, file) {
  const me = {}, at = file.stat.mtime, had = drawn.get(file);
  drawing.set(el, me);
  let svg = had?.at === at ? had.svg : undefined;
  if (svg === undefined) {
    svg = await app.vault.readBinary(file).then(sketch).catch(() => undefined);
    if (svg !== undefined) drawn.set(file, { at, svg });
    if (drawing.get(el) !== me) return;
  }
  if (svg) return el.replaceChildren(svg.cloneNode(true));
  if (svg === null) return el.setText(`${file.basename} is empty`);
  if (!el.querySelector('svg')) el.setText(`can't read ${file.name}`);
}

const rnote = async (app, file) => {
  if (!Platform.isDesktopApp) return;
  if (!await run(RNOTE_APP, [require('path').join(app.vault.adapter.getBasePath(), file.path)])) app.openWithDefaultApp(file.path);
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

class InkEmbed extends MarkdownRenderChild {
  constructor(app, ctx, file) { super(ctx.containerEl); this.app = app; this.el = ctx.containerEl; this.file = file; }

  onload() {
    this.el.addClass('rnote-ink');
    this.registerDomEvent(this.el, 'click', (e) => { stop(e); rnote(this.app, this.file); });
    for (const ev of ['modify', 'create']) {
      this.registerEvent(this.app.vault.on(ev, (f) => { if (f.path === this.file.path) { this.file = f; this.loadFile(); } }));
    }
  }

  loadFile() { return ink(this.app, this.el, this.file); }
}

class InkWidget extends WidgetType {
  constructor(app, file) { super(); this.app = app; this.file = file; }
  eq(o) { return o.file === this.file; }

  toDOM() {
    const el = createDiv('internal-embed');
    el.ink = new InkEmbed(this.app, { containerEl: el }, this.file);
    el.ink.load();
    el.ink.loadFile();
    return el;
  }

  destroy(el) { el.ink.unload(); }
}

const inkLinks = (app) => {
  const live = (state) => state.field(editorLivePreviewField, false);
  const find = (state) => {
    if (!live(state)) return Decoration.none;
    const from = state.field(editorInfoField, false)?.file?.path ?? '', found = [];
    for (const m of state.doc.toString().matchAll(RNOTE_LINK)) {
      const file = app.metadataCache.getFirstLinkpathDest(m[1], from), end = m.index + m[0].length;
      if (!file) continue;
      const widget = new InkWidget(app, file), on = state.selection.ranges.some((r) => r.to >= m.index && r.from <= end);
      found.push(on ? Decoration.widget({ widget, block: true, side: 1 }).range(end) : Decoration.replace({ widget, block: true }).range(m.index, end));
    }
    return Decoration.set(found);
  };
  return StateField.define({
    create: find,
    update: (v, tr) => (tr.docChanged || tr.selection || tr.reconfigured || live(tr.startState) !== live(tr.state) ? find(tr.state) : v),
    provide: (f) => EditorView.decorations.from(f),
  });
};

const inkParagraph = (app) => (el, ctx) => Promise.all([...el.querySelectorAll('p > a.internal-link[data-href$=".rnote"]')].map((a) => {
  const edge = (to, n = a[to]) => !n || n.nodeName === 'BR' || (n.nodeName === '#text' && !n.data.trim() && edge(to, n[to]));
  const file = app.metadataCache.getFirstLinkpathDest(a.dataset.href, ctx.sourcePath);
  if (!file || a.closest('li') || !edge('previousSibling') || !edge('nextSibling')) return;
  const span = createSpan('internal-embed'), child = new InkEmbed(app, { containerEl: span }, file);
  a.replaceWith(span);
  ctx.addChild(child);
  return child.loadFile();
}));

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
    await this.hold();
    this.data = Object.assign({ session: null, study: null, pending: {}, gone: [], done: [], inks: {}, hidden: [], focus: FOCUS }, await this.loadData());
    this.data.gone = this.data.gone.filter((g) => Date.now() - g.at < GONE_FOR);
    this.days = new Map();
    this.lines = [];
    this.tiles = new Set();
    this.packs = new Map();
    this.snap = new Map();
    this.chats = new Set();
    this.touched = 0;
    this.typed = new Map();
    this.reads = new Map();
    this.synced = 0;
    this.met = 0;
    this.refused = false;
    this.asking = null;
    this.friends = await this.app.vault.adapter.read(FRIENDS).then((t) => JSON.parse(t)).catch(() => ({}));
    this.addCommand({ id: 'open-dashboard', name: 'open dashboard', callback: () => this.goDashboard() });
    this.addCommand({ id: 'add-task', name: 'add task', callback: () => this.goTask() });
    this.addCommand({ id: 'import-notes', name: 'import notes', callback: async () => {
      await this.app.plugins.enablePlugin('obsidian-importer');
      this.app.commands.executeCommandById('obsidian-importer:open-modal');
    } });
    this.addCommand({ id: 'choose-tiles', name: 'choose tiles', callback: () => new Choose(this).open() });
    this.addCommand({ id: 'update-vault', name: 'update vault', callback: () => this.update() });
    this.registerObsidianProtocolHandler('task', () => this.app.workspace.onLayoutReady(() => this.goTask()));
    this.registerObsidianProtocolHandler('focus', () => this.app.workspace.onLayoutReady(() => (this.asking ? this.yes() : this.focus(''))));
    this.registerObsidianProtocolHandler('sync', async () => {
      await this.later();
      this.app.commands.executeCommandById('remotely-save:start-sync');
    });
    this.hide();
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
    this.registerEditorExtension(inkLinks(this.app));
    this.registerMarkdownPostProcessor(inkParagraph(this.app));
    this.registerInterval(window.setInterval(() => { this.ticks(); this.finish(); }, 1000));
    this.registerInterval(window.setInterval(() => { this.idle(); this.sync(); }, 30000));
    const watch = (doc) => {
      for (const type of INPUTS) this.registerDomEvent(doc, type, (e) => this.input(e, doc), { capture: true, passive: true });
      this.registerDomEvent(doc.defaultView, 'focus', () => this.paste?.());
      if (Platform.isDesktopApp) this.registerDomEvent(doc.defaultView.navigator.clipboard, 'clipboardchange', () => this.paste?.());
    };
    watch(document);
    this.app.workspace.onLayoutReady(async () => {
      const v = this.app.vault;
      delete this.app.plugins.enablePlugin;
      idle(() => this.later(), 200);
      this.yank();
      this.byDate();
      this.registerEvent(this.app.workspace.on('file-open', (f) => { this.read(); this.mark(); if (f) this.stretch(f.path, Date.now()); }));
      this.registerEvent(this.app.workspace.on('window-open', (w, win) => watch(win.document)));
      for (const w of this.app.workspace.floatingSplit?.children || []) if (w.doc) watch(w.doc);
      this.registerEvent(this.app.workspace.on('layout-change', () => this.mark()));
      this.read();
      this.mark();
      let used = false;
      this.app.workspace.iterateRootLeaves((l) => { used = used || l.getViewState().type !== 'empty'; });
      if (!used) this.goDashboard();
      await this.logged();
      const files = v.getFiles().filter((f) => (md(f) || f.extension === CANVAS) && (studied(f.path) || inside(f.path, INBOX)));
      const texts = await Promise.all(files.map((f) => v.cachedRead(f)));
      files.forEach((f, i) => this.snap.set(f.path, written(f, texts[i])));
      for (const path of Object.keys(this.data.pending)) if (!v.getAbstractFileByPath(path)) await this.lost(path);
      this.registerEvent(v.on('modify', (f) => this.changed(f, false)));
      this.registerEvent(v.on('create', (f) => this.changed(f, true)));
      this.registerEvent(v.on('delete', (f) => this.deleted(f)));
      this.registerEvent(v.on('rename', (f, old) => this.renamed(f, old)));
      for (const ev of ['modify', 'create', 'delete', 'rename']) this.registerEvent(v.on(ev, () => this.soon()));
      for (const ev of ['create', 'delete', 'rename']) this.registerEvent(v.on(ev, (f) => { if (f.extension === RNOTE) this.app.workspace.updateOptions(); }));
      this.registerEvent(this.app.metadataCache.on('changed', () => this.soon()));
      this.registerEvent(this.app.metadataCache.on('changed', (f, _, c) => { if (tagged(c?.frontmatter)) this.hubs(); }));
      this.hubs();
      this.ready = true;
      this.soon();
      await this.idle();
      this.sync(true);
      idle(() => this.warm(), 500);
    });
  }

  later() {
    const { plugins } = this.app;
    return this.loading || (this.loading = (async () => {
      for (const id of LATER) {
        if (plugins.plugins[id] || !plugins.enabledPlugins.has(id)) continue;
        await new Promise((r) => idle(r));
        await plugins.enablePlugin(id).catch(() => {});
      }
    })());
  }

  byDate() {
    const day = (i) => i.file?.basename?.match(/^(\d\d)-(\d\d)-(\d{4})$/)?.slice(1).reverse().join('');
    const patch = () => {
      const view = this.app.workspace.getLeavesOfType('file-explorer')[0]?.view;
      if (this.dated || !view?.getSortedFolderItems) return;
      const proto = Object.getPrototypeOf(view), sorted = proto.getSortedFolderItems;
      proto.getSortedFolderItems = function (...args) {
        const items = sorted.apply(this, args);
        if (!this.sortOrder.startsWith('alphabetical')) return items;
        const way = this.sortOrder === 'alphabetical' ? 1 : -1;
        const dated = items.filter(day).sort((a, b) => way * day(a).localeCompare(day(b)));
        return items.map((i) => (day(i) ? dated.shift() : i));
      };
      this.dated = true;
      view.requestSort();
      this.register(() => { proto.getSortedFolderItems = sorted; this.dated = false; view.requestSort(); });
    };
    this.registerEvent(this.app.workspace.on('layout-change', patch));
    patch();
  }

  yank() {
    const last = window.CodeMirrorAdapter?.Vim?.getRegisterController().unnamedRegister;
    if (!last || !Platform.isDesktopApp) return;
    const { setText } = last;
    last.setText = function (text, ...how) {
      setText.call(this, text, ...how);
      if (text) activeWindow.navigator.clipboard.writeText(text).catch(() => {});
    };
    this.register(() => delete last.setText);
    this.paste = async () => {
      const text = (await activeWindow.navigator.clipboard.readText().catch(() => '')).replace(/\r\n/g, '\n');
      if (text && text !== last.toString()) setText.call(last, text);
    };
    this.paste();
  }

  async hold() {
    const { plugins, workspace } = this.app, { enablePlugin } = plugins;
    if (workspace.layoutReady) return;
    const layout = await workspace.readWorkspaceFile?.().catch(() => null), board = shown(layout?.main).includes('kanban');
    for (const id of LATER) if (plugins.enabledPlugins.delete(id)) plugins.enabledPlugins.add(id);
    plugins.enablePlugin = (id, ...rest) => LATER.includes(id) && !(board && id === 'obsidian-kanban') ? Promise.resolve(true) : enablePlugin.call(plugins, id, ...rest);
    this.register(() => delete plugins.enablePlugin);
  }

  logged() {
    return this.reading || (this.reading = this.refresh());
  }

  async graph(edit) {
    const g = this.app.internalPlugins?.getPluginById?.('graph')?.instance;
    const a = this.app.vault.adapter, path = `${this.app.vault.configDir}/graph.json`;
    const opts = g?.options || (await a.exists(path) ? JSON.parse(await a.read(path)) : {});
    if (!edit(opts.colorGroups || (opts.colorGroups = []))) return;
    this.save();
    if (g?.saveOptions) await g.saveOptions();
    else await a.write(path, JSON.stringify(opts, null, 2));
  }

  hubs() {
    return this.graph((groups) => {
      const had = this.data.hubs || (this.data.hubs = groups.map((x) => x.query)), n = had.length;
      for (const f of this.app.vault.getMarkdownFiles()) {
        if (SKIP.some((d) => inside(f.path, d)) || !tagged(this.app.metadataCache.getFileCache(f)?.frontmatter)) continue;
        const query = grouped(f), used = groups.map((x) => x.color?.rgb);
        if (had.includes(query)) continue;
        had.push(query);
        groups.push({ query, color: { a: 1, rgb: COLOURS.find((c) => !used.includes(c)) ?? COLOURS[groups.length % COLOURS.length] } });
      }
      return had.length > n;
    });
  }

  async moved(was, now) {
    const v = this.app.vault, query = (s) => `path:"${s}/"`;
    const move = async (from, to) => {
      const f = v.getAbstractFileByPath(from);
      if (f && !v.getAbstractFileByPath(to)) await this.app.fileManager.renameFile(f, to);
    };
    if (now) {
      await sleep(100);
      await move(`${SCHOOL}/${now}/${was}.md`, `${SCHOOL}/${now}/${now}.md`);
      await move(`${MISTAKES}/${was}`, `${MISTAKES}/${now}`);
    }
    await this.graph((groups) => {
      const i = groups.findIndex((x) => x.query === query(was));
      this.data.hubs = (this.data.hubs || []).filter((q) => q !== query(was));
      if (i < 0) return false;
      if (!now) return groups.splice(i, 1);
      groups[i].query = query(now);
      return this.data.hubs.push(query(now));
    });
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
    for (const t of TILES) document.body.removeClass(`dashboard-no-${t}`);
    this.app.workspace.iterateAllLeaves((l) => l.view?.containerEl?.removeClass('dashboard-page'));
    this.packs.forEach((stop) => stop());
  }

  hide() {
    for (const t of TILES) document.body.toggleClass(`dashboard-no-${t}`, this.data.hidden.includes(t));
  }

  async update() {
    if (!Platform.isDesktopApp) return new Notice('updates on desktop only');
    if (this.updating) return;
    this.updating = true;
    new Notice('checking for updates');
    try {
      if (!await pull(this.app.vault.adapter.getBasePath())) return new Notice('already up to date');
      await this.saveData(this.data);
      this.app.commands.executeCommandById('app:reload');
    } catch (e) {
      new Notice(`couldn't update\n${e.message}`, 0);
    } finally {
      this.updating = false;
    }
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

  async show(path) {
    const ws = this.app.workspace;
    let open = null;
    ws.iterateAllLeaves((l) => { if (!open && (l.view?.file?.path ?? l.getViewState().state?.file) === path) open = l; });
    if (!open) return false;
    await ws.revealLeaf(open);
    ws.setActiveLeaf(open, { focus: true });
    return true;
  }

  async open(path) {
    const f = this.file(path);
    if (!f) return new Notice(`no ${path}`);
    if (!await this.show(path)) await this.app.workspace.getLeaf(false).openFile(f);
  }

  goDashboard() {
    return this.goTab(DASHBOARD, { mode: 'preview' });
  }

  async goTab(path, state) {
    const ws = this.app.workspace, f = this.file(path);
    if (!f || await this.show(path)) return;
    const blank = ws.getLeavesOfType('empty').find((l) => l.getRoot() === ws.rootSplit);
    await (blank || ws.getLeaf('tab')).openFile(f, { active: true, state });
  }

  async goTask() {
    await this.later();
    await this.goTab(TASKS);
    for (let i = 0; i < 60; i++) {
      const board = this.app.workspace.getLeavesOfType('kanban').find((l) => l.view.file?.path === TASKS)?.view.containerEl;
      const list = [...board?.querySelectorAll('.kanban-plugin__lane') || []].find((el) => el.querySelector('.kanban-plugin__lane-title-text')?.textContent.trim().toLowerCase() === TODO);
      const box = list?.querySelector('.kanban-plugin__item-form .cm-content');
      if (box) return box.focus();
      list?.querySelector('.kanban-plugin__new-item-button')?.click();
      await sleep(50);
    }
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

  async hub(subject) {
    const path = `${SCHOOL}/${subject}/${subject}.md`, tpl = this.file(HUBS);
    return this.file(path) || this.make(path, tpl ? await this.app.vault.read(tpl) : '## topics\n- \n');
  }

  revise(tests, subject) {
    const seen = new Map(), all = new Map(), d = new Date();
    d.setDate(d.getDate() - REST);
    for (const l of this.lines) for (const n of l.names) for (const x of [n, n.replace(/^\S+ /, '')]) if (!(seen.get(x) > l.k)) seen.set(x, l.k);
    const last = (...names) => names.map((n) => seen.get(n) || '').sort().pop();
    for (const s of this.subjects()) for (const f of this.topics(s)) all.set(`${s}/${f.basename}`, { subject: s, name: f.basename, file: f, seen: last(flat(f.basename)) });
    for (const t of tests) {
      const k = `${t.subject}/${t.topic}`;
      all.set(k, { subject: t.subject, name: t.topic, file: t.file, ...all.get(k), pct: t.pct, seen: last(flat(t.topic), flat(t.file.basename)) });
    }
    const rested = (t) => t.seen < key(d), weak = (t) => t.pct !== undefined && grade(t.pct) < 9;
    return [...all.values()].filter((t) => !subject || t.subject === subject)
      .sort((a, b) => rested(b) - rested(a) || weak(b) - weak(a) || (weak(a) && a.pct - b.pct) || a.seen.localeCompare(b.seen) || a.name.localeCompare(b.name))[0];
  }

  owners() {
    const subjects = this.subjects(), owner = new Map(), rank = (f) => (inside(f.path, SCHOOL) ? 1 + md(f) : 0);
    for (const f of this.app.vault.getFiles().filter(readable).sort((a, b) => rank(a) - rank(b))) {
      const p = inside(f.path, MISTAKES) || inside(f.path, SCHOOL), s = p ? p.length > 1 && p[0] : inside(f.path, ONENOTE) && about(f.path.replace(/\//g, ' '), subjects);
      if (s) owner.set(flat(f.basename), s);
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
    const cards = lines.reduce((n, l) => n + l.cards, 0);
    return [
      split(whole(this.times(lines)), this.days.get(k) || 0),
      how(this.friends[this.server()?.username]?.days[k] || {}),
      [
        now && ['studying now', dur(now)],
        cards && ['cards reviewed', String(cards)],
      ].filter(Boolean),
    ];
  }

  server(invite = this.data.invite) {
    try {
      const { protocol, origin, username, password, searchParams } = new URL(invite), [name, pass] = username ? [username, password] : atob(searchParams.get('key')).split(':');
      return protocol === 'https:' && name && pass ? { origin, username: name, password: pass } : null;
    } catch { return null; }
  }

  async mac() {
    const u = this.server(), enc = new TextEncoder();
    if (!u) return null;
    const secret = await crypto.subtle.importKey('raw', enc.encode(u.password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return async (line) => [...new Uint8Array(await crypto.subtle.sign('HMAC', secret, enc.encode(line)))].slice(0, 4).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  going() {
    const m = this.data.session, s = m || this.data.study;
    if (!s) return null;
    const end = m ? Math.min(m.yes, m.until) : s.last;
    if (!m && !enough(s)) return null;
    const min = minus([s.start, end], this.data.done).reduce((n, [a, b]) => n + minutes(b - a), 0), parts = [`focus: ${m?.subject || ''}`, ...list(s.work)];
    return min > 0 ? { k: key(new Date(s.start)), at: time(new Date(s.start)), to: time(new Date(end)), min, cards: s.work.cards, names: topics(parts), did: did(parts), timer: !!m, signed: true } : null;
  }

  async call(u, method, path = '', body = undefined) {
    const headers = { Authorization: `Basic ${btoa(`${u.username}:${u.password}`)}`, 'Cache-Control': 'no-cache', Accept: 'application/json' };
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
    for (const [k, lines] of by) days[k] = { ...sums(lines), cards: lines.reduce((n, l) => n + (l.signed ? l.cards : 0), 0), subjects: Object.fromEntries(whole(this.times(lines, of))), log: lines.filter((l) => l.min > 0).map((l) => ({
      at: l.at, to: l.to, min: l.min, subjects: [...new Set(l.names.map(of).filter(Boolean))], how: l.signed ? (l.timer ? 'timer' : 'notes') : 'hand', did: l.did,
    })) };
    const r = await this.call(u, 'PUT', `${u.username}.json`, JSON.stringify({ days }));
    if (r?.status !== 200 || JSON.parse(r.text).held) this.data.unsent = true;
    this.save();
  }

  async meet() {
    const u = this.server(), r = await this.call(u, 'GET');
    this.met = Date.now();
    if (r) this.refused = r.status === 401;
    if (r?.status === 200) {
      this.friends = JSON.parse(r.text);
      await this.app.vault.adapter.write(FRIENDS, r.text);
      if (!this.friends[u.username]?.joined && !this.data.unsent) {
        this.data.unsent = true;
        this.synced = 0;
      }
    }
    this.draw();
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
    return (f?.children || []).filter((c) => md(c) && !hub(c.path)).sort((a, b) => a.basename.localeCompare(b.basename));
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
    await this.app.vault.process(await this.hub(subject), (s) => {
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

  async board(edit, name) {
    const f = this.file(TASKS);
    if (!f) return void new Notice(`no ${TASKS}`);
    let out;
    await this.app.vault.process(f, (t) => (out = edit(t)) ?? t);
    if (out === null) new Notice(`no ${name} list in ${TASKS}`);
    return out !== null;
  }

  addTask(text) { return this.board((t) => card(t, TODO, [`- [ ] ${text}`]), TODO); }

  moveTask(raw, done) { return this.board((t) => shift(t, raw, done), done ? DONE : TODO); }

  save() {
    window.clearTimeout(this.saving);
    this.saving = window.setTimeout(() => this.saveData(this.data), 5000);
  }

  input(e, doc) {
    const t = Date.now(), ws = this.app.workspace;
    if ((!Platform.isMobile && !doc.hasFocus()) || doc.visibilityState !== 'visible') return;
    if (e.type !== 'wheel') this.touched = t;
    let f = null;
    ws.iterateAllLeaves((l) => { if (l.view?.containerEl?.contains(e.target)) f = l.view.file; });
    if (!f && e.type === 'keydown' && e.target === doc.body && !doc.querySelector('.modal-container')) f = ws.getActiveFile();
    if (!f) return;
    if (TYPING.includes(e.type) || (f.extension === CANVAS && e.type === 'pointerdown')) this.typed.set(f.path, t);
    this.look(f, t);
  }

  stretch(path, t) {
    let r = this.reads.get(path);
    if (!r || t - r.last > READ_GAP) this.reads.set(path, r = { from: t, beat: 0 });
    r.last = t;
    return r;
  }

  async look(f, t) {
    const inbox = inside(f.path, INBOX);
    if (!readable(f) || (!inbox && !learnt(f.path)) || (inside(f.path, ONENOTE) && !about(f.path.replace(/\//g, ' '), this.subjects()))) return;
    this.here(t);
    const r = this.stretch(f.path, t), from = r.from;
    if (t - from < READ_LEAST || t - r.beat < BEAT_EVERY) return;
    r.beat = t;
    if (inbox) this.pend(f.path, t, { from });
    else await this.beat(t, { read: [await this.called(f)] }, from);
  }

  async called(f) {
    const q = (f.path === REPLY || f.path === QUESTION) && this.file(QUESTION);
    return flat((q && (await this.app.vault.cachedRead(q)).match(/^# (.+)$/m)?.[1]) || f.basename);
  }

  async beat(t, w, since = t) {
    let into = this.data.session?.work;
    this.here(t);
    if (!into) {
      const from = Math.min(t, Math.max(since, ...this.data.done.map(([, b]) => b)));
      if (this.data.study && from - this.data.study.last > (since < t ? READ_GAP : IDLE_GAP)) await this.flush();
      const s = this.data.study || (this.data.study = { start: from, last: t, work: empty() });
      s.start = Math.min(s.start, from);
      s.last = Math.max(s.last, t);
      into = s.work;
    }
    for (const k of ['cards', 'words', 'strokes']) into[k] = (into[k] || 0) + (w[k] || 0);
    for (const k of KINDS) for (const n of w[k] || []) if (!into[k].includes(n)) into[k].push(n);
    this.save();
  }

  here(t) {
    const m = this.data.session;
    if (!m) return;
    m.yes = Math.max(m.yes, t);
    this.hush();
  }

  pend(path, t, { from = t, text, words = 0, strokes = 0, wrote = false }) {
    const p = this.data.pending[path] || (this.data.pending[path] = { spans: [], text: '' });
    const last = p.spans[p.spans.length - 1];
    this.here(t);
    if (last && from - last[1] <= (from < t ? READ_GAP : IDLE_GAP)) last[1] = t;
    else p.spans.push([from, t]);
    if (text !== undefined) p.text = notesOf(text);
    p.words = (p.words || 0) + words;
    p.strokes = (p.strokes || 0) + strokes;
    p.wrote = p.wrote || wrote;
    this.save();
  }

  async idle() {
    if (this.data.study && Date.now() - this.data.study.last > IDLE_GAP) await this.flush();
  }

  async flush() {
    const s = this.data.study;
    this.data.study = null;
    this.save();
    if (!enough(s)) return;
    this.remember([s.start, s.last]);
    await this.append([entry(s.start, s.last, list(s.work))]);
  }

  remember(span) {
    this.data.done = this.data.done.filter(([, b]) => Date.now() - b < REMEMBER).concat([span]);
  }

  async credit(p, path) {
    const cuts = this.data.study ? this.data.done.concat([[this.data.study.start, this.data.study.last]]) : this.data.done;
    const lines = [], kind = p.wrote ? (path.endsWith(`.${RNOTE}`) ? 'rnote' : 'notes') : 'read', w = { ...empty(), words: p.words, strokes: p.strokes, [kind]: [flat(base(path))] };
    for (const span of p.spans) {
      for (const [a, b] of minus(span, cuts)) {
        if (b - a < LEAST) continue;
        this.remember([a, b]);
        lines.push(entry(a, b, list(w)));
        w.words = w.strokes = 0;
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
    const t = Date.now(), inbox = inside(f.path, INBOX);
    if (!inbox && !studied(f.path) && f.path !== REPLY) return;
    const now = await this.app.vault.readBinary(f).then(penwork).catch(() => null), had = this.data.inks[f.path] || (created ? [0, 0] : null);
    if (!now) return;
    this.data.inks[f.path] = now;
    this.save();
    if (!now[0] || String(now) === String(had) || !await rnoteOpen()) return;
    const strokes = had ? Math.max(0, now[0] - had[0]) : 0;
    if (inbox) this.pend(f.path, t, { strokes, wrote: true });
    else await this.beat(t, { strokes, rnote: [await this.called(f)] });
  }

  async changed(f, created) {
    if (f.path === LOG) return this.refresh();
    const school = studied(f.path), inbox = inside(f.path, INBOX);
    if (created && school && readable(f) && !md(f)) {
      const i = this.data.gone.findIndex((g) => g.text === f.name);
      if (i >= 0) return this.credit(this.data.gone.splice(i, 1)[0], f.path);
    }
    if (f.extension === RNOTE) return this.inked(f, created);
    if (!md(f) && f.extension !== CANVAS) return;
    if (!school && !inbox) return;
    const text = written(f, await this.app.vault.read(f));
    const before = this.snap.has(f.path) ? this.snap.get(f.path) : created ? '' : null;
    this.snap.set(f.path, text);
    const t = Date.now(), typed = t - (this.typed.get(f.path) || 0) < JUST_NOW;
    if (school && md(f)) await this.match(f.path, text);
    if (before === null || before === text) return;
    const w = work(before, text);
    if (inbox) {
      if (typed) this.pend(f.path, t, { text, words: w.words, wrote: true });
      else if (this.data.pending[f.path]) this.data.pending[f.path].text = notesOf(text);
      return;
    }
    const cards = !created && t - this.touched < JUST_NOW ? w.cards : 0, notes = typed && w.notes, summaries = typed && w.summaries, name = [flat(f.basename)];
    if (!cards && !notes && !summaries) return;
    await this.beat(t, { cards, words: typed ? w.words : 0, reviewed: cards ? name : [], notes: notes ? name : [], summaries: summaries ? name : [] });
  }

  async deleted(f) {
    const text = this.snap.get(f.path);
    this.snap.delete(f.path);
    if (f.path === LOG) return this.refresh();
    if (f.children && inside(f.path, SCHOOL)?.length === 1) return this.moved(f.name);
    if (this.data.pending[f.path]) await this.lost(f.path, text);
  }

  lost(path, text) {
    const p = this.data.pending[path];
    delete this.data.pending[path];
    this.save();
    if (!path.endsWith('.md')) {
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
    if (this.data.inks[old]) {
      this.data.inks[f.path] = this.data.inks[old];
      delete this.data.inks[old];
    }
    if ((md(f) || f.extension === CANVAS) && (studied(f.path) || inside(f.path, INBOX))) this.snap.set(f.path, text ?? written(f, await this.app.vault.cachedRead(f)));
    if (f.path === LOG || old === LOG) this.refresh();
    const was = inside(old, SCHOOL), now = inside(f.path, SCHOOL);
    if (f.children && was?.length === 1 && old !== MISTAKES) return this.moved(was[0], now?.length === 1 && now[0]);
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
      const s = this.data.session, now = Date.now();
      if (s) {
        this.data.session = null;
        this.hush();
        const over = Math.min(now, s.until), end = over - s.yes > CHECK_END ? s.yes : over;
        const pieces = minus([s.start, end], this.data.done).filter(([a, b]) => minutes(b - a) >= 1);
        pieces.forEach((x) => this.remember(x));
        if (pieces.length) await this.append(pieces.map(([a, b]) => entry(a, b, [s.subject ? `focus: ${s.subject}` : 'focus', ...list(s.work)])));
      } else {
        if (this.data.study) await this.flush();
        this.data.session = { start: now, yes: now, until: now + this.data.focus * 60000, subject, work: empty() };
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
    const f = this.data.session;
    if (!this.ready || this.busy || !f) return;
    const now = Date.now(), check = f.until - f.yes > CHECK_END;
    if (check && now - f.yes >= CHECK_END) new Notice('no answer, focus stopped');
    else if (now >= f.until) new Notice('focus done');
    else return check && now - f.yes >= CHECK_EVERY && this.ask();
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
    this.here(Date.now());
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
    if (this.day && this.day !== day) this.soon();
    this.day = day;
    this.tiles.forEach((t) => t.tick?.());
    this.tell();
  }

  tell() {
    if (!Platform.isWin || !this.ready) return;
    const today = key(new Date()), m = this.data.session, of = (d) => (this.days.get(d) || 0) + (d === today ? this.live() : 0);
    const text = [today, of(today), m ? m.until : 0, this.asking ? 1 : 0, m ? m.start : 0, streak(of)].join(' ');
    if (text === this.told) return;
    this.told = text;
    require('fs').writeFile(require('path').join(process.env.LOCALAPPDATA, 'wm', 'study.txt'), text, () => {});
  }

  live() {
    const now = Date.now(), m = this.data.session, s = this.data.study;
    if (m) return minutes(Math.min(now, m.until) - m.start);
    return s && enough(s) && now - s.last <= IDLE_GAP ? minutes(s.last - s.start) : 0;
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
      this.draw();
    }, 1000);
  }

  draw() {
    this.tiles.forEach((t) => t.draw());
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
        const parts = l.split(' · ').slice(1), at = (h, n) => (h ? `${h.padStart(2, '0')}:${n}` : '');
        lines.push({ k, at: at(m[4], m[5]), to: at(m[6], m[7]), min, did: did(parts), cards: +(l.match(/ · (\d+) cards?\b/)?.[1] || 0), names: topics(parts), timer: / · focus\b/.test(l), signed: !!code && !!mac && k >= recent && code === await mac(l) });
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
    this.draw();
  }

  async claude(prompt) {
    const dir = this.app.vault.adapter.getBasePath();
    const text = prompt.replace(/"/g, '\'').replace(/\\+$/, '');
    const ok = await run('wt.exe', ['-d', dir, 'claude', ...(text ? [text.replace(/;/g, '\\;')] : [])], { cwd: dir })
      || await run('cmd.exe', [`/d /c start "" claude${text ? ` "${text}"` : ''}`], { cwd: dir, windowsVerbatimArguments: true });
    if (!ok) return new Notice('couldn\'t open a terminal');
    const skill = (text.match(/^\/([\w-]+)/) || [])[1];
    if (CHAT.includes(skill)) this.follow(text.slice(1).replace(/[,·]/g, ' ').replace(/\s+/g, ' ').trim(), Date.now());
  }

  follow(what, at) {
    const path = require('path'), fs = require('fs').promises;
    const root = process.env.CLAUDE_CONFIG_DIR || path.join(require('os').homedir(), '.claude');
    const dir = path.join(root, 'projects', this.app.vault.adapter.getBasePath().replace(/[^a-zA-Z0-9]/g, '-'));
    let file = null, pos = 0;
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
      const { size, mtimeMs } = await fs.stat(file);
      if (size > pos) {
        const h = await fs.open(file), buf = Buffer.alloc(size - pos);
        await h.read(buf, 0, buf.length, pos).finally(() => h.close());
        const end = buf.lastIndexOf(10) + 1;
        pos += end;
        for (const t of buf.toString('utf8', 0, end).split('\n').map(sent)) if (t >= at - 5000) await this.beat(t, { claude: [what] });
      }
      return Date.now() - mtimeMs > 60 * 60000;
    };
    const id = window.setInterval(() => check().catch(() => true).then((done) => {
      if (!done) return;
      window.clearInterval(id);
      this.chats.delete(file);
    }), BEAT_EVERY);
    this.registerInterval(id);
  }
};
