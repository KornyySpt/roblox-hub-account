// Starts instances one after the other and remembers which process belongs to which account.
const { EventEmitter } = require('node:events');
const { buildLaunchUri, RobloxError } = require('./roblox-api');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

class Launcher extends EventEmitter {
  constructor({ system, getTicket, getAccount, getSettings, pollMs = 2000, openTimeoutMs = 120000 }) {
    super();
    Object.assign(this, { system, getTicket, getAccount, getSettings, pollMs, openTimeoutMs });
    this.instances = new Map(); // account id -> { status, pid, since }
    this.queue = [];
    this.busy = false;
  }

  status() {
    return Object.fromEntries(this.instances);
  }

  #set(id, value) {
    if (value) this.instances.set(id, value);
    else this.instances.delete(id);
    this.emit('change');
  }

  launch(ids) {
    for (const id of ids) {
      if (!this.getAccount(id) || this.instances.has(id)) continue;
      this.queue.push(id);
      this.#set(id, { status: 'queued' });
    }
    this.#work();
  }

  async #work() {
    if (this.busy) return;
    this.busy = true;
    let first = true;
    while (this.queue.length) {
      if (!first) await wait(this.getSettings().launchDelay * 1000);
      const id = this.queue.shift();
      if (!this.instances.has(id)) continue; // cancelled while waiting
      first = false;
      try {
        await this.#open(id);
      } catch (err) {
        this.#set(id, null);
        const code = err instanceof RobloxError ? err.code : 'generic';
        this.emit('failed', { id, code });
        // These would fail for every other account too.
        if (['blocked', 'install', 'windows', 'network'].includes(code)) {
          this.queue.splice(0).forEach((other) => this.#set(other, null));
        }
      }
    }
    this.busy = false;
    this.#watch();
  }

  async #open(id) {
    const { system } = this;
    const exe = await system.findPlayer();
    if (!exe) throw new RobloxError('install');
    if (!system.holdSingleton()) throw new RobloxError('blocked');
    if (this.getSettings().separateAccounts) system.holdCookieFile();

    const job = { status: 'starting' };
    this.#set(id, job);
    const before = new Set(await system.listPlayers());
    const ticket = await this.getTicket(id);
    if (this.instances.get(id) !== job) return; // cancelled
    const trackerId = String(Math.floor(1e11 + Math.random() * 9e11));
    await system.startPlayer(exe, buildLaunchUri({ ticket, game: this.getAccount(id).game, trackerId }));

    // Roblox may update itself and restart first, so wait for a process that stays.
    let seen = null;
    for (const end = Date.now() + this.openTimeoutMs; Date.now() < end;) {
      await wait(this.pollMs);
      const now = await system.listPlayers();
      const fresh = now.filter((pid) => !before.has(pid));
      const pid = fresh.at(-1);
      if (this.instances.get(id) !== job) { // stopped while starting
        fresh.forEach((p) => system.stopPlayer(p));
        return;
      }
      if (pid && pid === seen) {
        this.#set(id, { status: 'running', pid, since: Date.now() });
        return;
      }
      seen = pid ?? null;
    }
    throw new RobloxError('timeout');
  }

  async #watch() {
    if (this.watching) return;
    this.watching = true;
    while (this.instances.size) {
      await wait(this.pollMs);
      const now = await this.system.listPlayers().catch(() => null);
      if (!now) continue;
      for (const [id, inst] of this.instances) {
        if (inst.status === 'running' && !now.includes(inst.pid)) this.#set(id, null);
      }
    }
    this.watching = false;
    if (!this.busy) this.system.releaseCookieFile();
  }

  stop(ids) {
    for (const id of ids) {
      const inst = this.instances.get(id);
      if (!inst) continue;
      if (inst.pid) this.system.stopPlayer(inst.pid);
      this.queue = this.queue.filter((q) => q !== id);
      this.#set(id, null);
    }
  }

  // Only used when a Roblox opened outside the hub blocks the others.
  async closeForeign() {
    const mine = new Set([...this.instances.values()].map((i) => i.pid));
    for (const pid of await this.system.listPlayers()) if (!mine.has(pid)) this.system.stopPlayer(pid);
    for (let i = 0; i < 20 && !this.system.holdSingleton(); i++) await wait(250);
  }
}

module.exports = { Launcher };
