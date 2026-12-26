// Every call to Roblox's web services. The account cookie is only ever sent to roblox.com hosts.
class RobloxError extends Error {
  constructor(code) {
    super(code);
    this.code = code; // network | login | link | generic
  }
}

function createApi({ fetch = globalThis.fetch } = {}) {
  async function request(url, { cookie, method = 'GET', body, headers = {}, csrf, onCookie } = {}) {
    const { hostname, protocol } = new URL(url);
    if (cookie && (protocol !== 'https:' || !hostname.endsWith('.roblox.com'))) throw new RobloxError('generic');
    let res;
    try {
      res = await fetch(url, {
        method,
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: cookie ? 'error' : 'follow',
        signal: AbortSignal.timeout(20000),
        headers: {
          ...(cookie ? { Cookie: `.ROBLOSECURITY=${cookie}` } : {}),
          ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
          ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
          ...headers,
        },
      });
    } catch {
      throw new RobloxError('network');
    }
    // Roblox sometimes rotates the session cookie; keep the fresh one.
    if (cookie && onCookie) {
      for (const line of res.headers.getSetCookie?.() ?? []) {
        const m = /^\.ROBLOSECURITY=([^;]+)/.exec(line);
        if (m && m[1].length > 100) onCookie(m[1]);
      }
    }
    // Any POST first answers 403 with the token to send back.
    const token = res.headers.get('x-csrf-token');
    if (res.status === 403 && token && !csrf) {
      return request(url, { cookie, method, body, headers, csrf: token, onCookie });
    }
    if (res.status === 401) throw new RobloxError('login');
    if (res.status >= 500 || res.status === 429) throw new RobloxError('network');
    if (!res.ok) throw new RobloxError('generic');
    return res;
  }

  const json = async (url, opts) => (await request(url, opts)).json();

  async function whoAmI(cookie, onCookie) {
    const me = await json('https://users.roblox.com/v1/users/authenticated', { cookie, onCookie });
    return { id: String(me.id), username: me.name, displayName: me.displayName };
  }

  async function authTicket(cookie, onCookie) {
    const res = await request('https://auth.roblox.com/v1/authentication-ticket/', {
      cookie, onCookie, method: 'POST', body: {}, headers: { Referer: 'https://www.roblox.com/' },
    });
    const ticket = res.headers.get('rbx-authentication-ticket');
    if (!ticket) throw new RobloxError('login');
    return ticket;
  }

  const logout = (cookie) =>
    request('https://auth.roblox.com/v2/logout', { cookie, method: 'POST', body: {} });

  // The full-body render is the account's skin, on a transparent background.
  async function avatarPng(userId) {
    const url = `https://thumbnails.roblox.com/v1/users/avatar?userIds=${userId}&size=420x420&format=Png&isCircular=false`;
    for (let attempt = 0; attempt < 4; attempt++) {
      const item = (await json(url)).data?.[0];
      if (item?.state === 'Completed' && item.imageUrl) {
        return Buffer.from(await (await request(item.imageUrl)).arrayBuffer());
      }
      await new Promise((r) => setTimeout(r, 1500)); // still rendering
    }
    throw new RobloxError('network');
  }

  async function icons(universeIds) {
    if (!universeIds.length) return {};
    const r = await json(`https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeIds.join(',')}&size=150x150&format=Png&isCircular=false`);
    return Object.fromEntries((r.data ?? []).map((d) => [String(d.targetId), d.imageUrl]));
  }

  async function searchGames(text) {
    const q = new URLSearchParams({ searchQuery: text, pageType: 'all', sessionId: crypto.randomUUID() });
    const r = await json(`https://apis.roblox.com/search-api/omni-search?${q}`);
    const found = (r.searchResults ?? [])
      .filter((g) => g.contentGroupType === 'Game')
      .flatMap((g) => g.contents ?? [])
      .filter((g) => g.rootPlaceId)
      .slice(0, 12);
    const pics = await icons(found.map((g) => g.universeId)).catch(() => ({}));
    return found.map((g) => ({ placeId: String(g.rootPlaceId), name: g.name, icon: pics[g.universeId] ?? null }));
  }

  async function gameFromPlace(placeId) {
    const { universeId } = await json(`https://apis.roblox.com/universes/v1/places/${placeId}/universe`);
    if (!universeId) throw new RobloxError('link');
    const info = (await json(`https://games.roblox.com/v1/games?universeIds=${universeId}`)).data?.[0];
    const pics = await icons([universeId]).catch(() => ({}));
    return { placeId: String(placeId), name: info?.name ?? `#${placeId}`, icon: pics[universeId] ?? null };
  }

  // Accepts game links, private server links and the newer roblox.com/share links.
  async function gameFromLink(text, cookie, onCookie) {
    const link = parseLink(text);
    if (!link) throw new RobloxError('link');
    if (link.shareCode) {
      const r = await json('https://apis.roblox.com/sharelinks/v1/resolve-link', {
        cookie, onCookie, method: 'POST', body: { linkId: link.shareCode, linkType: 'Server' },
      });
      const invite = r.privateServerInviteData;
      if (!invite?.placeId || !invite.linkCode) throw new RobloxError('link');
      return { ...(await gameFromPlace(invite.placeId)), linkCode: String(invite.linkCode) };
    }
    const game = await gameFromPlace(link.placeId);
    return link.linkCode ? { ...game, linkCode: link.linkCode } : game;
  }

  return { whoAmI, authTicket, logout, avatarPng, searchGames, gameFromLink };
}

function parseLink(text) {
  const t = String(text).trim();
  if (/^\d{4,20}$/.test(t)) return { placeId: t };
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
  } catch {
    return null;
  }
  if (!/(^|\.)roblox\.com$/i.test(url.hostname)) return null;
  const share = url.searchParams.get('code');
  if (/\/share(-links)?\/?$/.test(url.pathname) && share && /^\w+$/.test(share)) {
    return url.searchParams.get('type') === 'Server' ? { shareCode: share } : null;
  }
  const place = /\/games\/(\d+)/.exec(url.pathname)?.[1];
  if (!place) return null;
  const linkCode = url.searchParams.get('privateServerLinkCode');
  return linkCode && /^[\w-]+$/.test(linkCode) ? { placeId: place, linkCode } : { placeId: place };
}

// The same address the "Play" button on roblox.com hands to the Roblox player.
function buildLaunchUri({ ticket, game, trackerId, now = Date.now() }) {
  const head = ['roblox-player:1', `launchmode:${game ? 'play' : 'app'}`, `gameinfo:${ticket}`, `launchtime:${now}`];
  if (game) {
    const q = game.linkCode
      ? { request: 'RequestPrivateGame', browserTrackerId: trackerId, placeId: game.placeId, linkCode: game.linkCode }
      : { request: 'RequestGame', browserTrackerId: trackerId, placeId: game.placeId, isPlayTogetherGame: 'false' };
    const url = `https://assetgame.roblox.com/game/PlaceLauncher.ashx?${new URLSearchParams(q)}`;
    head.push(`placelauncherurl:${encodeURIComponent(url)}`);
  }
  head.push(`browsertrackerid:${trackerId}`, 'robloxLocale:en_us', 'gameLocale:en_us', 'channel:', 'LaunchExp:InApp');
  return head.join('+');
}

module.exports = { createApi, parseLink, buildLaunchUri, RobloxError };
