#!/usr/bin/env node
/* Comment server for the deck's review mode (?review). Node 18+, no dependencies.

   GET    …/api/comments          -> { comments: [{ id, cue, page, name, text, ts, resolved, mine }] }
   POST   …/api/comments          { cue, page, name, text }
   PATCH  …/api/comments/:id      { resolved }                       (admin only)
   DELETE …/api/comments/:id                                         (author or admin)

   Headers: X-Review-Client (random id kept in the reviewer's browser), X-Review-Admin (REVIEW_ADMIN_TOKEN).
   Any path ending in /api/comments works, so the same server answers /talk/slides/api/… locally and
   /kotlin2026/api/… behind nginx.

   Env: PORT (4174) · HOST (127.0.0.1) · REVIEW_DATA (./data/comments.json) · REVIEW_ADMIN_TOKEN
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
const ADMIN = process.env.REVIEW_ADMIN_TOKEN || '';
const si = process.argv.indexOf('--static');
const STATIC = si > 0 ? path.resolve(process.argv[si + 1] || '.') : null;
const MAX_COMMENTS = 5000, MAX_TEXT = 2000, MAX_NAME = 24, MAX_BODY = 16 * 1024;

// ---------- storage: one JSON file, rewritten atomically ----------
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
    const { pathname } = new URL(req.url, 'http://x');
    const m = pathname.match(/\/api\/comments(\/.*)?$/);
    if (m) return await api(req, res, m[1] || '');
    if (STATIC && (req.method === 'GET' || req.method === 'HEAD')) return serveStatic(req, res, pathname);
    send(res, 404, { error: 'not found' });
  } catch (e) {
    if (!res.headersSent) send(res, e.code >= 400 && e.code < 600 ? e.code : 500, { error: e.code ? e.message : 'server error' });
    if (!e.code) console.error(e);
  }
}).listen(PORT, HOST, () => {
  console.log(`review server on http://${HOST}:${PORT}  data: ${DATA}${ADMIN ? '  (admin token set)' : ''}`);
  if (STATIC) console.log(`static: ${STATIC}  ->  open http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/talk/slides/?review`);
});
