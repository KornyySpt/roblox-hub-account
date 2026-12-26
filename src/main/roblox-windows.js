// The Windows side: finding Roblox, letting several run at once, and watching their processes.
const { execFile, spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const PLAYER = 'RobloxPlayerBeta.exe';
const INVALID_HANDLE = -1;
let k32;

function kernel32() {
  if (k32) return k32;
  const koffi = require('koffi');
  const lib = koffi.load('kernel32.dll');
  const Entry = koffi.struct('PROCESSENTRY32W', {
    dwSize: 'uint32_t', cntUsage: 'uint32_t', th32ProcessID: 'uint32_t', th32DefaultHeapID: 'uintptr_t', th32ModuleID: 'uint32_t',
    cntThreads: 'uint32_t', th32ParentProcessID: 'uint32_t', pcPriClassBase: 'int32_t', dwFlags: 'uint32_t',
    szExeFile: koffi.array('char16_t', 260, 'String'),
  });
  k32 = {
    entrySize: koffi.sizeof(Entry),
    snapshot: lib.func('intptr_t __stdcall CreateToolhelp32Snapshot(uint32_t flags, uint32_t pid)'),
    firstProcess: lib.func('int __stdcall Process32FirstW(intptr_t snap, _Inout_ PROCESSENTRY32W *entry)'),
    nextProcess: lib.func('int __stdcall Process32NextW(intptr_t snap, _Inout_ PROCESSENTRY32W *entry)'),
    createMutex: lib.func('intptr_t __stdcall CreateMutexW(void *attrs, int owner, str16 name)'),
    createFile: lib.func('intptr_t __stdcall CreateFileW(str16 name, uint32_t access, uint32_t share, void *attrs, uint32_t mode, uint32_t flags, void *tpl)'),
    closeHandle: lib.func('int __stdcall CloseHandle(intptr_t h)'),
  };
  return k32;
}

// Roblox allows one client by creating a named object at start-up. When this app owns
// those names first, each client believes it is the only one. Roblox itself is untouched.
const NAMES = ['ROBLOX_singletonEvent', 'ROBLOX_singletonMutex'];
let singleton = [];

// Returns false when a Roblox client that is already open owns the name.
function holdSingleton() {
  if (singleton.length) return true;
  const handles = NAMES.map((n) => Number(kernel32().createMutex(null, 0, n)));
  if (!handles[0]) {
    handles.filter(Boolean).forEach((h) => kernel32().closeHandle(h));
    return false;
  }
  singleton = handles.filter(Boolean);
  return true;
}

// All clients share one cookie file, which mixes accounts up on teleport (error 773).
// Holding it open while instances run keeps each client on its own sign-in.
let cookieFile = 0;

function holdCookieFile() {
  if (cookieFile) return true;
  const dir = path.join(process.env.LOCALAPPDATA ?? '', 'Roblox', 'LocalStorage');
  if (!fs.existsSync(dir)) return false;
  const h = Number(kernel32().createFile(path.join(dir, 'RobloxCookies.dat'), 0xc0000000, 0, null, 4, 0x80, null));
  cookieFile = h === INVALID_HANDLE ? 0 : h;
  return cookieFile !== 0;
}

function releaseCookieFile() {
  if (cookieFile) kernel32().closeHandle(cookieFile);
  cookieFile = 0;
}

// Whatever Windows opens roblox-player: links with (Roblox itself, or Bloxstrap and friends).
async function findPlayer() {
  for (const root of ['HKCU\\Software\\Classes', 'HKCR']) {
    try {
      const { stdout } = await run('reg', ['query', `${root}\\roblox-player\\shell\\open\\command`, '/ve'], { windowsHide: true });
      const exe = /"([^"]+\.exe)"/i.exec(stdout)?.[1];
      if (exe && fs.existsSync(exe)) return exe;
    } catch { /* not registered here */ }
  }
  const versions = path.join(process.env.LOCALAPPDATA ?? '', 'Roblox', 'Versions');
  if (!fs.existsSync(versions)) return null;
  return fs.readdirSync(versions).map((v) => path.join(versions, v, PLAYER)).find((f) => fs.existsSync(f)) ?? null;
}

function startPlayer(exe, uri) {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, [uri], { cwd: path.dirname(exe), detached: true, stdio: 'ignore' });
    child.once('error', reject);
    child.once('spawn', () => { child.unref(); resolve(); });
  });
}

// Process ids of every open Roblox client
async function listPlayers() {
  const { snapshot, firstProcess, nextProcess, closeHandle, entrySize } = kernel32();
  const snap = Number(snapshot(0x2, 0)); // processes only
  if (snap === INVALID_HANDLE) return [];
  const pids = [];
  const entry = { dwSize: entrySize };
  for (let more = firstProcess(snap, entry); more; more = nextProcess(snap, entry)) {
    if (entry.szExeFile.toLowerCase() === PLAYER.toLowerCase()) pids.push(entry.th32ProcessID);
  }
  closeHandle(snap);
  return pids;
}

function stopPlayer(pid) {
  try { process.kill(pid); } catch { /* already closed */ }
}

module.exports = { holdSingleton, holdCookieFile, releaseCookieFile, findPlayer, startPlayer, listPlayers, stopPlayer };
