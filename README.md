# Roblox Hub Account (RHA)

Sign in to several Roblox accounts and run them side by side on Windows. Unofficial, not affiliated with Roblox.

## Use it
Run `RHA-Setup.exe`, add your accounts, press **Launch**. Close any Roblox window opened outside the hub first.

## Work on it
```bash
npm install
npm run demo      # fake accounts, works on any system
npm test          # logic
npm run test:ui   # drives the window (needs Playwright)
npm run dist      # builds dist/RHA-Setup.exe
```
To try a date in the demo, set `RHA_DATE=2026-10-31`.

## Where things are
- `src/main/roblox-windows.js`: several clients at once. The hub owns the `ROBLOX_singletonEvent` name before Roblox starts, and holds the shared cookie file while instances run. Roblox itself is never modified.
- `src/main/roblox-api.js`: sign-in tickets, skins, game search.
- `src/main/launcher.js`: launch queue and running instances.
- `src/renderer/themes.js`: event calendar and colours. Holi and Diwali dates are listed up to 2030.
- `src/renderer/art.js`: logo, hats, scenery, backgrounds.
- `src/renderer/locales/`: one file per language.

## Accounts
Sign-in happens on roblox.com in a separate window; the hub never sees the password. The session cookie is encrypted with Windows' own data protection, stays on the PC and is only sent to roblox.com.
