#!/usr/bin/env node
/* Comment & presence/visit server for the deck. Node 18+, no dependencies.

   GET    …/api/comments          -> { comments: [{ id, cue, page, name, text, ts, resolved, mine }] }
   POST   …/api/comments          { cue, page, name, text }
   PATCH  …/api/comments/:id      { resolved }                       (admin only)
   DELETE …/api/comments/:id                                         (author or admin)

   GET    …/api/presence          -> { online, stats }
   POST   …/api/presence          { sid, page, cue, name, mode }     -> { online, stats }
   POST   …/api/presence/leave    { sid }                            -> { ok: true }
   GET    …/api/visits?limit=100  -> { online, stats, visits }

   Headers: X-Review-Client (random id kept in the viewer's browser), X-Review-Admin (REVIEW_ADMIN_TOKEN).
   Any path ending in /api/{comments,presence,visits} works, so the same server answers
   /talk/slides/api/… locally and /kotlin2026/api/… behind nginx.

   Env: PORT (4174) · HOST (127.0.0.1) · REVIEW_DATA (./data/comments.json) · VISITS_DATA · REVIEW_ADMIN_TOKEN
   --static <dir>: also serve static files from <dir> (local preview: the repository root). */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = +(process.env.PORT || 4174);
const HOST = process.env.HOST || '127.0.0.1';
const DATA = path.resolve(process.env.REVIEW_DATA || path.join(here, 'data', 'comments.json'));
const VISITS_DATA = path.resolve(process.env.VISITS_DATA || path.join(path.dirname(DATA), 'visits.json'));
const ADMIN = process.env.REVIEW_ADMIN_TOKEN || '';
const si = process.argv.indexOf('--static');
const STATIC = si > 0 ? path.resolve(process.argv[si + 1] || '.') : null;
const MAX_COMMENTS = 5000, MAX_TEXT = 2000, MAX_NAME = 24, MAX_BODY = 16 * 1024;
const MAX_VISITS = 2000, ONLINE_TTL = 45000;

// ---------- storage: JSON files, rewritten atomically ----------
let comments = [];
try { comments = JSON.parse(fs.readFileSync(DATA, 'utf8')).comments || []; } catch (e) { if (e.code !== 'ENOENT') throw e; }
fs.mkdirSync(path.dirname(DATA), { recursive: true });
let saving = Promise.resolve();
function save() {
  const body = JSON.stringify({ comments }, null, 1);
  saving = saving.then(async () => {
    const tmp = DATA + '.tmp';
    await fs.promises.writeFile(tmp, body);
    await fs.promises.rename(tmp, DATA);
  }).catch((e) => console.error('save failed', e));
  return saving;
}

let visitStore = { totalVisits: 0, uniqueClients: [], visits: [] };
try {
  const raw = JSON.parse(fs.readFileSync(VISITS_DATA, 'utf8'));
  visitStore = {
    totalVisits: raw.totalVisits || (raw.visits || []).length,
    uniqueClients: Array.isArray(raw.uniqueClients) ? raw.uniqueClients : [],
    visits: Array.isArray(raw.visits) ? raw.visits : [],
  };
} catch (e) { if (e.code !== 'ENOENT') throw e; }
const uniqueSet = new Set(visitStore.uniqueClients);
const visitBySid = new Map(visitStore.visits.map((v) => [v.sid, v]));
fs.mkdirSync(path.dirname(VISITS_DATA), { recursive: true });

let savingVisits = Promise.resolve(), visitSaveTimer = null;
function flushVisits() {
  if (visitSaveTimer) { clearTimeout(visitSaveTimer); visitSaveTimer = null; }
  visitStore.uniqueClients = [...uniqueSet];
  const body = JSON.stringify(visitStore);
  savingVisits = savingVisits.then(async () => {
    const tmp = VISITS_DATA + '.tmp';
    await fs.promises.writeFile(tmp, body);
    await fs.promises.rename(tmp, VISITS_DATA);
  }).catch((e) => console.error('save visits failed', e));
  return savingVisits;
}
function scheduleVisitsSave(immediate) {
  if (immediate) return flushVisits();
  if (!visitSaveTimer) visitSaveTimer = setTimeout(flushVisits, 5000);
}
process.on('SIGTERM', () => { flushVisits().finally(() => process.exit(0)); });
process.on('SIGINT', () => { flushVisits().finally(() => process.exit(0)); });

// ---------- helpers ----------
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 24);
const isAdmin = (req) => {
  const t = req.headers['x-review-admin'];
  return !!ADMIN && typeof t === 'string' && t.length === ADMIN.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(ADMIN));
};
const clientOf = (req) => { const c = req.headers['x-review-client']; return typeof c === 'string' && c.length >= 8 && c.length <= 64 ? hash(c) : ''; };
const ipOf = (req) => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n);

function send(res, code, obj) {
  const b = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(b);
}
function readBody(req) {
  return new Promise((ok, fail) => {
    let n = 0; const chunks = [];
    req.on('data', (c) => { n += c.length; if (n > MAX_BODY) { fail(Object.assign(new Error('too large'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (_) { fail(Object.assign(new Error('bad json'), { code: 400 })); } });
    req.on('error', fail);
  });
}
// 20 comments per 10 minutes per IP
const hits = new Map();
function limited(ip) {
  const now = Date.now(), w = (hits.get(ip) || []).filter((t) => now - t < 600000);
  w.push(now); hits.set(ip, w);
  return w.length > 20;
}
const view = (c, me) => ({ id: c.id, cue: c.cue, page: c.page, name: c.name, text: c.text, ts: c.ts, resolved: !!c.resolved, mine: !!me && c.client === me });

// ---------- api ----------
async function api(req, res, rest) {
  const me = clientOf(req);
  if (rest === '' && req.method === 'GET') return send(res, 200, { comments: comments.map((c) => view(c, me)) });
  if (rest === '' && req.method === 'POST') {
    const b = await readBody(req);
    const c = { id: crypto.randomUUID(), cue: clean(b.cue, 40), page: Math.max(1, Math.min(999, parseInt(b.page, 10) || 1)),
      name: clean(b.name, MAX_NAME), text: clean(b.text, MAX_TEXT), ts: Date.now(), resolved: false, client: me, ip: hash(ipOf(req)) };
    if (!c.name || !c.text) return send(res, 400, { error: '昵称和内容都不能为空' });
    if (!me) return send(res, 400, { error: '缺少客户端标识' });
    if (limited(ipOf(req))) return send(res, 429, { error: '留言太频繁了，稍后再试' });
    if (comments.length >= MAX_COMMENTS) return send(res, 507, { error: '留言数量已达上限' });
    comments.push(c);
    await save();
    return send(res, 201, { comment: view(c, me) });
  }
  const id = decodeURIComponent(rest.replace(/^\//, ''));
  const k = comments.findIndex((c) => c.id === id);
  if (!id || rest.indexOf('/', 1) !== -1) return send(res, 404, { error: 'not found' });
  if (k < 0) return send(res, 404, { error: '留言不存在' });
  if (req.method === 'DELETE') {
    if (!isAdmin(req) && !(me && comments[k].client === me)) return send(res, 403, { error: '只能删除自己的留言' });
    comments.splice(k, 1);
    await save();
    return send(res, 200, { ok: true });
  }
  if (req.method === 'PATCH') {
    if (!isAdmin(req)) return send(res, 403, { error: '需要管理员权限' });
    const b = await readBody(req);
    comments[k].resolved = !!b.resolved;
    await save();
    return send(res, 200, { comment: view(comments[k], me) });
  }
  return send(res, 405, { error: 'method not allowed' });
}

// ---------- presence & visit history ----------
function parseUA(uaRaw) {
  const ua = String(uaRaw || '');
  let os = 'Unknown', kind = 'desktop';
  if (/OpenHarmony|HarmonyOS/i.test(ua)) { os = '鸿蒙'; kind = /Tablet|Pad/i.test(ua) ? 'tablet' : 'mobile'; }
  else if (/iPhone/i.test(ua)) { os = 'iPhone'; kind = 'mobile'; }
  else if (/iPad/i.test(ua)) { os = 'iPad'; kind = 'tablet'; }
  else if (/Android/i.test(ua)) { os = 'Android'; kind = /Mobile/i.test(ua) ? 'mobile' : 'tablet'; }
  else if (/Macintosh|Mac OS X/i.test(ua)) { os = 'macOS'; }
  else if (/Windows/i.test(ua)) { os = 'Windows'; }
  else if (/Linux/i.test(ua)) { os = 'Linux'; }

  let app = '';
  if (/MicroMessenger/i.test(ua)) app = '微信';
  else if (/DingTalk/i.test(ua)) app = '钉钉';
  else if (/Lark|Feishu/i.test(ua)) app = '飞书';
  else if (/\bQQ\//i.test(ua)) app = 'QQ';
  else if (/EdgA?\/|EdgiOS\//i.test(ua)) app = 'Edge';
  else if (/Firefox\/|FxiOS\//i.test(ua)) app = 'Firefox';
  else if (/Chrome\/|CriOS\//i.test(ua)) app = 'Chrome';
  else if (/Safari\//i.test(ua)) app = 'Safari';
  else if (/curl\//i.test(ua)) app = 'curl';

  const device = app ? `${os} · ${app}` : os;
  return { device, kind };
}

function maskIp(ip) {
  const s = String(ip || '').replace(/^::ffff:/, '');
  if (!s || s === '127.0.0.1' || s === '::1') return 'localhost';
  const v4 = s.match(/^(\d+)\.(\d+)\.\d+\.\d+$/);
  if (v4) return `${v4[1]}.${v4[2]}.*.*`;
  const v6 = s.split(':');
  if (v6.length >= 3) return `${v6[0]}:${v6[1]}::*`;
  return s.slice(0, 12);
}

const online = new Map();
function pruneOnline(now = Date.now()) {
  for (const [sid, o] of online) {
    if (now - o.lastSeen > ONLINE_TTL) online.delete(sid);
  }
}
function onlineList(meCid, meSid) {
  pruneOnline();
  return [...online.values()]
    .sort((a, b) => b.lastSeen - a.lastSeen)
    .map((o) => ({
      sid: o.sid,
      label: o.name || `访客·${o.cid.slice(0, 4)}`,
      named: !!o.name,
      device: o.device,
      kind: o.kind,
      page: o.page,
      cue: o.cue,
      ip: o.ipMask,
      firstSeen: o.firstSeen,
      lastSeen: o.lastSeen,
      mode: o.mode,
      me: (!!meSid && o.sid === meSid) || (!meSid && !!meCid && o.cid === meCid),
    }));
}
function visitStats() {
  pruneOnline();
  return {
    onlineCount: online.size,
    totalVisits: visitStore.totalVisits,
    uniqueVisitors: uniqueSet.size,
  };
}

async function apiPresence(req, res, rest) {
  const me = clientOf(req);
  if (rest === '' && req.method === 'GET') {
    return send(res, 200, { online: onlineList(me, ''), stats: visitStats() });
  }
  if (rest === '' && req.method === 'POST') {
    const b = await readBody(req);
    const sid = clean(b.sid, 64);
    if (!sid || sid.length < 6) return send(res, 400, { error: 'missing sid' });
    const cid = me || hash(ipOf(req) + '|' + (req.headers['user-agent'] || ''));
    const name = clean(b.name, MAX_NAME);
    const page = Math.max(1, Math.min(999, parseInt(b.page, 10) || 1));
    const cue = clean(b.cue, 40);
    const mode = b.mode === 'review' ? 'review' : 'view';
    const { device, kind } = parseUA(req.headers['user-agent']);
    const ipMask = maskIp(ipOf(req));
    const now = Date.now();

    const prev = online.get(sid);
    const entry = {
      sid, cid, name, device, kind, page, cue, ipMask, mode,
      firstSeen: prev ? prev.firstSeen : now,
      lastSeen: now,
    };
    online.set(sid, entry);

    let v = visitBySid.get(sid);
    let isNew = false;
    if (!v) {
      isNew = true;
      v = {
        sid, cid, name, device, kind, ip: ipMask, mode,
        startTs: now, lastTs: now, lastPage: page, maxPage: page,
      };
      visitBySid.set(sid, v);
      visitStore.visits.push(v);
      visitStore.totalVisits += 1;
      if (visitStore.visits.length > MAX_VISITS) {
        const drop = visitStore.visits.splice(0, visitStore.visits.length - MAX_VISITS);
        drop.forEach((d) => visitBySid.delete(d.sid));
      }
    } else {
      if (name) v.name = name;
      v.lastTs = now;
      v.lastPage = page;
      if (page > v.maxPage) v.maxPage = page;
      if (mode === 'review') v.mode = 'review';
    }
    uniqueSet.add(cid);
    scheduleVisitsSave(isNew);

    return send(res, 200, { online: onlineList(cid, sid), stats: visitStats() });
  }
  if (rest === '/leave' && req.method === 'POST') {
    const b = await readBody(req).catch(() => ({}));
    const sid = clean(b.sid, 64);
    if (sid) {
      online.delete(sid);
      const v = visitBySid.get(sid);
      if (v) { v.lastTs = Date.now(); scheduleVisitsSave(false); }
    }
    return send(res, 200, { ok: true });
  }
  return send(res, 405, { error: 'method not allowed' });
}

async function apiVisits(req, res, url) {
  if (req.method !== 'GET') return send(res, 405, { error: 'method not allowed' });
  const me = clientOf(req);
  const limit = Math.max(1, Math.min(500, parseInt(url.searchParams.get('limit') || '100', 10) || 100));
  const onlineSids = new Set(onlineList(me, '').map((o) => o.sid));
  const list = visitStore.visits
    .slice()
    .sort((a, b) => b.lastTs - a.lastTs)
    .slice(0, limit)
    .map((v) => ({
      sid: v.sid,
      label: v.name || `访客·${v.cid.slice(0, 4)}`,
      named: !!v.name,
      device: v.device,
      kind: v.kind,
      ip: v.ip,
      mode: v.mode || 'view',
      startTs: v.startTs,
      lastTs: v.lastTs,
      lastPage: v.lastPage,
      maxPage: v.maxPage,
      online: onlineSids.has(v.sid),
      me: !!me && v.cid === me,
    }));
  return send(res, 200, { online: onlineList(me, ''), stats: visitStats(), visits: list });
}

// ---------- static (local preview only) ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.wasm': 'application/wasm', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
function serveStatic(req, res, pathname) {
  let p = path.join(STATIC, decodeURIComponent(pathname));
  if (p !== STATIC && !p.startsWith(STATIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(p, (e, st) => {
    if (!e && st.isDirectory()) {
      if (!pathname.endsWith('/')) { res.writeHead(301, { Location: pathname + '/' }); return res.end(); }
      p = path.join(p, 'index.html');
    }
    fs.readFile(p, (e2, buf) => {
      if (e2) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(buf);
    });
  });
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const { pathname } = url;
    const mc = pathname.match(/\/api\/comments(\/.*)?$/);
    if (mc) return await api(req, res, mc[1] || '');
    const mp = pathname.match(/\/api\/presence(\/.*)?$/);
    if (mp) return await apiPresence(req, res, mp[1] || '');
    if (/\/api\/visits\/?$/.test(pathname)) return await apiVisits(req, res, url);
    if (STATIC && (req.method === 'GET' || req.method === 'HEAD')) return serveStatic(req, res, pathname);
    send(res, 404, { error: 'not found' });
  } catch (e) {
    if (!res.headersSent) send(res, e.code >= 400 && e.code < 600 ? e.code : 500, { error: e.code ? e.message : 'server error' });
    if (!e.code) console.error(e);
  }
}).listen(PORT, HOST, () => {
  console.log(`review server on http://${HOST}:${PORT}  data: ${DATA}  visits: ${VISITS_DATA}${ADMIN ? '  (admin token set)' : ''}`);
  if (STATIC) console.log(`static: ${STATIC}  ->  open http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/talk/slides/?review`);
});
