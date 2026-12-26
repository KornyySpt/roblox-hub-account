// Accounts and settings, kept in one JSON file. Cookies are stored already encrypted.
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SETTINGS = {
  lang: 'en',
  theme: 'auto',
  tileSize: 190,
  animations: true,
  launchDelay: 5,
  separateAccounts: true,
  closeToTray: true,
};

const RULES = {
  lang: (v) => typeof v === 'string' && /^[a-zA-Z-]{2,8}$/.test(v),
  theme: (v) => typeof v === 'string' && /^[a-z]{2,20}$/.test(v),
  tileSize: (v) => Number.isFinite(v) && v >= 130 && v <= 280,
  animations: (v) => typeof v === 'boolean',
  launchDelay: (v) => Number.isFinite(v) && v >= 0 && v <= 30,
  separateAccounts: (v) => typeof v === 'boolean',
  closeToTray: (v) => typeof v === 'boolean',
};

function cleanSettings(input) {
  const out = {};
  for (const [key, ok] of Object.entries(RULES)) {
    if (input && key in input && ok(input[key])) out[key] = input[key];
  }
  return out;
}

class Store {
  constructor(dir) {
    this.file = path.join(dir, 'data.json');
    this.accounts = [];
    this.settings = { ...DEFAULT_SETTINGS };
    fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(this.file)) return;
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      this.accounts = Array.isArray(raw.accounts) ? raw.accounts : [];
      Object.assign(this.settings, cleanSettings(raw.settings));
    } catch {
      // Keep the unreadable file so nothing is lost silently.
      fs.copyFileSync(this.file, `${this.file}.broken`);
    }
  }

  get(id) {
    return this.accounts.find((a) => a.id === String(id));
  }

  updateSettings(patch) {
    Object.assign(this.settings, cleanSettings(patch));
    this.save();
  }

  save() {
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ accounts: this.accounts, settings: this.settings }, null, 2));
    fs.renameSync(tmp, this.file);
  }
}

module.exports = { Store, DEFAULT_SETTINGS, cleanSettings };
