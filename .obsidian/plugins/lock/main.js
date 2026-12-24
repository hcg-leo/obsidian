const { Plugin, Modal, Notice, PluginSettingTab, Setting } = require('obsidian');

const ITER = 600000;
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(pw, salt, iter) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}

async function hash(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: b64(salt), iter: ITER, key: await derive(pw, salt, ITER) };
}

async function check(pw, h) {
  return !!h && pw !== null && (await derive(pw, unb64(h.salt), h.iter)) === h.key;
}

class Ask extends Modal {
  constructor(app, done, title) { super(app); this.done = done; this.title = title || 'password'; this.value = null; }
  onOpen() {
    this.containerEl.addClass('lock');
    this.titleEl.setText(this.title);
    const input = this.contentEl.createEl('input', { type: 'password' });
    input.style.width = '100%';
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { this.value = input.value; this.close(); }
    });
    setTimeout(() => input.focus(), 0);
  }
  onClose() { this.done(this.value); }
}

class Settings extends PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin; }
  display() {
    const { containerEl: el, plugin: p } = this;
    let next = '';
    el.empty();
    new Setting(el).setName('password')
      .setDesc(p.data.hash ? 'on. type a new one and press change, or leave it empty to turn the lock off' : 'off. type one and press change to turn the lock on')
      .addText((t) => {
        t.inputEl.type = 'password';
        t.onChange((v) => { next = v; });
      })
      .addButton((b) => b.setButtonText('change').onClick(async () => {
        if (p.data.hash) {
          const old = await new Promise((r) => new Ask(this.app, r, 'current password').open());
          if (old === null) return;
          if (!(await check(old, p.data.hash))) return new Notice('wrong password');
        }
        p.data.hash = next ? await hash(next) : null;
        await p.saveData(p.data);
        new Notice(next ? 'password changed' : 'lock turned off');
        this.display();
      }));
    new Setting(el).setName('folders').setDesc('one per line').addTextArea((t) =>
      t.setValue(p.data.paths.join('\n')).onChange((v) => {
        p.data.paths = v.split('\n').map((x) => x.trim()).filter(Boolean);
        p.saveData(p.data);
      }));
  }
}

module.exports = class Lock extends Plugin {
  async onload() {
    this.data = Object.assign({ hash: null, paths: ['notes/journal'] }, await this.loadData());
    if ('password' in this.data) {
      this.data.hash = this.data.password ? await hash(this.data.password) : null;
      delete this.data.password;
      await this.saveData(this.data);
    }
    this.unlocked = false;
    this.hidden = new Map();
    this.before = new WeakMap();
    this.addSettingTab(new Settings(this.app, this));
    this.addCommand({ id: 'lock', name: 'lock', callback: () => { this.unlocked = false; this.guardAll(); } });
    this.app.workspace.onLayoutReady(() => {
      this.note(this.app.workspace.activeLeaf);
      this.registerEvent(this.app.workspace.on('active-leaf-change', (l) => this.note(l)));
      this.guardAll();
      this.registerEvent(this.app.workspace.on('file-open', () => this.guardAll()));
      this.registerEvent(this.app.workspace.on('layout-change', () => this.guardAll()));
    });
  }

  note(leaf) {
    if (!leaf || [this.app.workspace.leftSplit, this.app.workspace.rightSplit].includes(leaf.getRoot())) return;
    const state = leaf.getViewState();
    if (state.type !== 'empty' && !this.covers(state.state?.file)) this.last = leaf;
  }

  async back() {
    const ws = this.app.workspace;
    const to = this.last;
    for (const leaf of this.hidden.keys()) {
      if (!ws.getLeafById(leaf.id)) continue;
      const state = this.before.get(leaf);
      if (state && state.type !== 'empty') await leaf.setViewState(state);
      else leaf.detach();
    }
    if (to && ws.getLeafById(to.id)) ws.setActiveLeaf(to, { focus: true });
  }

  guardAll() {
    const leaves = [];
    this.app.workspace.iterateAllLeaves((leaf) => { leaves.push(leaf); });
    if (this.unlocked && !this.restoring && !leaves.some((l) => this.covers(l.getViewState().state?.file))) this.unlocked = false;
    for (const l of leaves) {
      const state = l.getViewState();
      if (!this.hidden.has(l) && !this.covers(state.state?.file)) this.before.set(l, state);
    }
    leaves.forEach((l) => this.guard(l));
  }

  isLocked(path) {
    return !this.unlocked && this.covers(path);
  }

  covers(path) {
    if (!this.data.hash || !path) return false;
    return this.data.paths.some((x) => {
      x = x.replace(/^\/+|\/+$/g, '');
      return x && (path === x || path.startsWith(x + '/'));
    });
  }

  async guard(leaf) {
    const state = leaf.getViewState();
    if (!this.isLocked(state.state?.file)) return;
    this.hidden.set(leaf, state);
    await leaf.setViewState({ type: 'empty' });
    if (this.asking) return;
    this.asking = true;
    const pw = await new Promise((r) => new Ask(this.app, r).open());
    const ok = await check(pw, this.data.hash);
    this.asking = false;
    if (ok) {
      this.unlocked = true;
      this.restoring = true;
      const { activeLeaf } = this.app.workspace;
      await Promise.allSettled([...this.hidden].map(([l, s]) => this.app.workspace.getLeafById(l.id) && l.setViewState({ ...s, state: { ...s.state, mode: 'source' }, active: l === activeLeaf })));
      this.restoring = false;
    } else {
      if (pw !== null) new Notice('wrong password');
      await this.back();
    }
    this.hidden.clear();
    if (ok) this.guardAll();
  }
};
