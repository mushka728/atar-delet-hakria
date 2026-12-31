// דלת הקריאה — server API
// Access:  the site is closed — visitors need a valid access link
//          (POST /api/access exchanges ?k= token for a cookie).
// Reads:   GET /api/files, GET /api/file/:id, GET /api/logo (access or admin)
// Admin:   POST /api/login, POST /api/logout, POST /api/files,
//          DELETE /api/files/:id, POST /api/logo,
//          GET/POST /api/links, DELETE /api/links/:id (issue/revoke links)
// Storage: Netlify Blobs (metadata index + file blobs). No database needed.
// Required env var: ADMIN_PASSWORD  (set in Netlify, never in code)

import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';

const STORE_NAME = 'delet-hakria';
const INDEX_KEY = 'index.json';
const LOGO_KEY = 'logo.json';
const LINKS_KEY = 'links.json'; const VIS_KEY='visibility.json'; const VIS_DEFAULTS={'cat:assessments':true,'cat-title:מבדקים':true,'file:builtin-assessment':true,'file:builtin-big-hat':true}; let VIS_CACHE=Object.assign({},VIS_DEFAULTS); async function getVisibility(){try{const v=await store().get(VIS_KEY,{type:'json'});VIS_CACHE=Object.assign({},VIS_DEFAULTS,v||{});}catch{VIS_CACHE=Object.assign({},VIS_DEFAULTS);}return VIS_CACHE;} function fileHidden(f,vis){if(!f)return false;if(vis['file:'+f.id]||vis['file-title:'+(f.title||'')])return true;const cats=[];const cmap={interactive:'פעילויות אינטראקטיביות','reading-general':'קריאה, כללי',pyramid:'פירמידת הקריאה',assessments:'מבדקים',generator:'תרגול קריאה לפי ימים','reading-generator':'תרגול קריאה לפי ימים'};if(f.categoryId&&cmap[f.categoryId])cats.push(cmap[f.categoryId]);if(f.categoryId==='interactive'||f.categoryId==='assessments'||f.categoryId==='generator')cats.push('קריאה, כללי');if(f.categoryId==='assessments')cats.push('מבדקים');if(f.vowelId){cats.push('לפי תנועות');cats.push('תנועות וניקוד');cats.push('קריאה לפי תנועות');const vmap={'kamatz-patach':'קמץ ופתח',shva:'שווא','shuruk-kubutz':'שורוק וקובוץ','tzere-segol':'צירה וסגול',cholam:'חולם',chirik:'חיריק'};if(vmap[f.vowelId])cats.push(vmap[f.vowelId]);cats.push(String(f.vowelId));}if(f.letterChar){cats.push('לפי אותיות');cats.push('אותיות האלף-בית');cats.push('קריאה לפי אותיות');cats.push(String(f.letterChar));cats.push('אות '+f.letterChar);cats.push('האות '+f.letterChar);}return cats.some(c=>vis['cat-title:'+c]||vis['cat:'+c]);}
const STATS_PREFIX = 'stats-events/';const LINK_CLICKS_PREFIX = 'stats-link-clicks/';
const ACCESS_COOKIE = 'dh_access';
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const SESSION_COOKIE = 'delet_admin_session';
const SESSION_DAYS = 30;

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',   'application/vnd.ms-powerpoint',   'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'video/mp4', 'video/webm', 'video/quicktime', 'video/3gpp',
]);

function store() {
  return getStore(STORE_NAME);
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders },
  });
}

function error(message, status = 400) {
  return json({ error: message }, status);
}

async function readIndex() {
  const data = await store().get(INDEX_KEY, { type: 'json' });
  if (!data || !Array.isArray(data.files)) {
    return { files: [], deletedBuiltinIds: [] };
  }
  return { files: data.files, deletedBuiltinIds: data.deletedBuiltinIds || [] };
}

async function writeIndex(index) {
  await store().setJSON(INDEX_KEY, index);
}

function publicRecord(record) {
  const { fileKey, ...rest } = record;
  return { ...rest, dataUrl: fileKey ? `/api/file/${encodeURIComponent(record.id)}` : '' };
}

// --- Admin session (signed cookie; password lives only in Netlify env) ---

function sessionSecret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || '';
}

function sign(value) {
  return crypto.createHmac('sha256', sessionSecret()).update(value).digest('hex');
}

function makeSessionCookie() {
  const expiry = String(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const token = `${expiry}.${sign(expiry)}`;
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 60 * 60}`;
}

function isAdmin(req) {
  if (!sessionSecret()) return false;
  const cookie = req.headers.get('cookie') || '';
  const match = cookie.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`));
  if (!match) return false;
  const [expiry, signature] = match[1].split('.');
  if (!expiry || !signature || Number(expiry) < Date.now()) return false;
  const expected = sign(expiry);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function passwordMatches(candidate) {
  const expected = process.env.ADMIN_PASSWORD || '';
  if (!expected || !candidate) return false;
  const a = crypto.createHash('sha256').update(String(candidate)).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function sanitizeId(id) {
  if (typeof id !== 'string') return null;
  // Built-in ids contain Hebrew letters (e.g. builtin_א_0).
  return /^[\p{L}\p{M}\p{N}_-]{1,80}$/u.test(id) ? id : null;
}

// --- Access links (time-limited entry links issued by the admin) ---

function tokenHash(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

async function readLinks() {
  const data = await store().get(LINKS_KEY, { type: 'json' });
  return Array.isArray(data) ? data : [];
}

async function writeLinks(links) {
  await store().setJSON(LINKS_KEY, links);
}

function linkIsValid(link) {
  if (!link || link.revoked) return false;
  if (link.expiresAt && Date.now() > link.expiresAt) return false;
  return true;
}

async function hasAccess(req) {
  if (isAdmin(req)) return true;
  const cookie = req.headers.get('cookie') || '';
  const match = cookie.match(new RegExp(`${ACCESS_COOKIE}=([^;]+)`));
  if (!match) return false;
  const hash = tokenHash(match[1]);
  const links = await readLinks();
  return links.some((l) => l.tokenHash === hash && linkIsValid(l));
}

function locked() {
  return json({ error: 'locked', locked: true }, 401);
}


const EVENT_LABELS = { entry: 'כניסה לאתר', print: 'הדפסה', download: 'הורדה', pdf: 'לחיצת PDF', link: 'כניסה לקישור', share: 'שיתוף', game: 'פתיחת משחק' };

// Sends one notification email per counted event, when the admin configured
// RESEND_API_KEY and NOTIFY_EMAIL in Netlify. No user details are included.
async function notifyByEmail(event) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL || 'delethakria@gmail.com';
  if (!apiKey || !to) return;
  const label = EVENT_LABELS[event.type] || event.type;
  const when = new Date(event.at).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' });
  const subject = event.title ? `דלת הקריאה: ${label} — ${event.title}` : `דלת הקריאה: ${label}`;
  const text = [`פעולה באתר דלת הקריאה: ${label}`,
    event.title ? `דף: ${event.title}` : null,
    `שעה: ${when}`,
    '',
    'התראה זו כוללת רק את סוג הפעולה, בלי שום פרטים על המשתמשת.'].filter(Boolean).join('\n');
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'דלת הקריאה <onboarding@resend.dev>', to: [to], subject, text }),
    });
    if (!res.ok) console.error('Resend notification failed', res.status, await res.text().catch(() => ''));
  } catch (err) { console.error('Resend notification error', err && err.message); }
}

async function notifyMessageByEmail(entry) { const apiKey = process.env.RESEND_API_KEY; const to = process.env.NOTIFY_EMAIL || 'delethakria@gmail.com'; if (!apiKey || !to || !entry) return; const when = new Date(entry.at || entry.createdAt || entry.date || Date.now()).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' }); const subject = 'דלת הקריאה: הודעה חדשה מטופס יצירת הקשר'; const text = ['התקבלה הודעה חדשה מטופס יצירת הקשר באתר דלת הקריאה.', '', 'שם: ' + (entry.name || ''), 'פרטי חזרה: ' + (entry.contact || ''), 'תאריך: ' + when, '', 'ההודעה:', String(entry.message || ''), '', 'ההודעה נשמרה גם בתיבת ההודעות במצב מנהלת באתר.'].join(String.fromCharCode(10)); try { const res = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: 'דלת הקריאה <onboarding@resend.dev>', to: [to], subject, text }) }); if (!res.ok) console.error('Resend message notification failed', res.status, await res.text().catch(() => '')); } catch (err) { console.error('Resend message notification error', err && err.message); } } export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = req.method;

  try {
    /* ---------- Messages to the site admin ---------- */   const MESSAGES_KEY = 'messages.json';   const readMessages = async () => { const data = await store().get(MESSAGES_KEY, { type: 'json' }); return data && Array.isArray(data.messages) ? data.messages : []; };   const writeMessages = async (messages) => { await store().setJSON(MESSAGES_KEY, { messages }); };   const cleanMsgText = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');   if (path === '/api/messages' && req.method === 'GET') {     if (!isAdmin(req)) return error('unauthorized', 401);     const messages = await readMessages();     return json({ messages: [...messages].reverse() }, 200, { 'Cache-Control': 'no-store' });   }   if (path === '/api/messages' && req.method === 'POST') {     const body = await req.json().catch(() => ({}));     if (body.website) return json({ ok: true });     const rawName = typeof body.name === 'string' ? body.name.trim() : '';     const rawContact = typeof body.contact === 'string' ? body.contact.trim() : '';     const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';     if (rawName.length > 80 || rawContact.length > 120 || rawMessage.length > 1000) return error('ההודעה ארוכה מדי.', 400);     if (!rawMessage) return error('יש לכתוב הודעה.', 400);     const messages = await readMessages();     if (messages.length >= 200) return error('תיבת ההודעות מלאה כרגע. נסו שוב מאוחר יותר.', 429);     const hourAgo = Date.now() - 60 * 60 * 1000;     const recent = messages.filter((m) => Date.parse(m.createdAt) > hourAgo).length;     if (recent >= 20) return error('נשלחו הודעות רבות לאחרונה. נסו שוב מאוחר יותר.', 429);     messages.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), name: cleanMsgText(rawName, 80), contact: cleanMsgText(rawContact, 120), message: cleanMsgText(rawMessage, 1000), createdAt: new Date().toISOString() });     await writeMessages(messages); await notifyMessageByEmail(messages[messages.length - 1]);     return json({ ok: true });   }   if (path === '/api/messages/delete' && req.method === 'POST') {     if (!isAdmin(req)) return error('unauthorized', 401);     const body = await req.json().catch(() => ({}));     const messages = await readMessages();     const kept = messages.filter((m) => m.id !== body.id);     if (kept.length === messages.length) return error('ההודעה לא נמצאה.', 404);     await writeMessages(kept);     return json({ ok: true, messages: [...kept].reverse() }, 200, { 'Cache-Control': 'no-store' });   }    // ---------- Session ----------
    if (path === '/api/session' && method === 'GET') {
      const admin = isAdmin(req);
      return json({ admin, access: admin || (await hasAccess(req)) });
    }

    if (path === '/api/access' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const token = String(body.token || '');
      if (!token) return locked();
      const hash = tokenHash(token);
      const links = await readLinks();
      const link = links.find((l) => l.tokenHash === hash);
      if (!linkIsValid(link)) return locked();
      const maxAge = link.expiresAt
        ? Math.max(0, Math.floor((link.expiresAt - Date.now()) / 1000))
        : 365 * 24 * 60 * 60;
      return json({ ok: true, expiresAt: link.expiresAt || null }, 200, {
        'Set-Cookie': `${ACCESS_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`,
      });
    }

    if (path === '/api/login' && method === 'POST') {
      if (!process.env.ADMIN_PASSWORD) {
        return error('האתר עדיין לא הוגדר: חסרה סיסמת מנהלת בשרת (ADMIN_PASSWORD).', 500);
      }
      const body = await req.json().catch(() => ({}));
      if (!passwordMatches(body.password)) {
        return error('הסיסמה שהוזנה שגויה, נסי שנית.', 401);
      }
      return json({ ok: true }, 200, { 'Set-Cookie': makeSessionCookie() });
    }

    if (path === '/api/logout' && method === 'POST') {
      return json({ ok: true }, 200, {
        'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
      });
    }


    // ---------- Anonymous counts (admin sees totals only) ----------
    // Link clicks store only the link id/title (quantity only, no time or visitor details).
    // No user details of any kind are recorded.
    if (path === '/api/stats/event' && method === 'POST') {
      if (!(await hasAccess(req))) return locked();
      if (isAdmin(req)) return json({ ok: true, counted: false });
      const body = await req.json().catch(() => ({}));
      const type = String(body.type || '');
      if (!['entry', 'print', 'download', 'pdf', 'link', 'share', 'game'].includes(type)) return error('סוג ספירה לא תקין.');
      const fileId = type === 'entry' ? '' : (sanitizeId(String(body.fileId || '')) || '');
      const title = type === 'entry' ? '' : String(body.title || '').trim().slice(0, 120);
      if (type === 'link') { const linkEvent = { type, fileId, title, at: Date.now() }; await store().setJSON(`${LINK_CLICKS_PREFIX}${crypto.randomBytes(9).toString('hex')}.json`, linkEvent); await notifyByEmail(linkEvent); return json({ ok: true, counted: true }); } const key = `${STATS_PREFIX}${Date.now()}-${crypto.randomBytes(6).toString('hex')}.json`;
      const event = { type, fileId, title, at: Date.now() };
      await store().setJSON(key, event);
      await notifyByEmail(event);
      return json({ ok: true, counted: true });
    }

    if (path === '/api/stats' && method === 'GET') {
      if (!isAdmin(req)) return error('נדרשת כניסת מנהלת.', 401);
      const totals = { entry: 0, print: 0, download: 0, pdf: 0, link: 0, share: 0, game: 0 };
      const pages = new Map();
      let since = null;
      const listing = { blobs: [...((await store().list({ prefix: STATS_PREFIX })).blobs || []), ...((await store().list({ prefix: LINK_CLICKS_PREFIX })).blobs || [])] };
      for (const blob of listing.blobs || []) {
        const event = await store().get(blob.key, { type: 'json' }).catch(() => null);
        if (!event || !(event.type in totals)) continue;
        totals[event.type] += 1;
        if (event.at && (!since || event.at < since)) since = event.at;
        if (event.type !== 'entry') {
          const key = event.fileId || event.title || 'unknown';
          const page = pages.get(key) || { fileId: key, title: event.title || key, print: 0, download: 0, pdf: 0, link: 0, share: 0, game: 0 };
          if (event.title) page.title = event.title;
          page[event.type] += 1;
          pages.set(key, page);
        }
      }
      return json({
        totals,
        since,
        pages: [...pages.values()].sort((a, b) => (b.print + b.download + b.pdf + b.link + (b.share || 0) + (b.game || 0)) - (a.print + a.download + a.pdf + a.link + (a.share || 0) + (a.game || 0))),
      });
    }

    // ---------- Protected interactive games ----------
    if ((path === '/api/game/alef' || path === '/api/game/reading-generator' || path === '/api/game/assessment' || path === '/api/game/big-hat' || path === '/api/game/pyramid-practice') && method === 'GET') { const _vis = await getVisibility(); if (!isAdmin(req)) { if (path.endsWith('big-hat')) return error('לא נמצא.', 404); if (path.endsWith('assessment') && (_vis['cat:assessments'] || _vis['cat-title:מבדקים'] || _vis['file:builtin-assessment'] || _vis['cat-title:קריאה, כללי'])) return error('לא נמצא.', 404); if (path.endsWith('alef') && (_vis['cat-title:פעילויות אינטראקטיביות'] || _vis['cat-title:קריאה, כללי'] || _vis['file-title:משחק האות א'])) return error('לא נמצא.', 404); if (path.endsWith('reading-generator') && (_vis['cat-title:תרגול קריאה לפי ימים'] || _vis['cat-title:קריאה, כללי'] || _vis['file-title:תרגול קריאה לפי ימים'])) return error('לא נמצא.', 404); }
      if (!(await hasAccess(req))) return locked();
      if (!isAdmin(req)) { if (path.endsWith('big-hat')) return error('לא נמצא.', 404); const vis = await getVisibility(); const gk = path.endsWith('assessment') ? 'file:builtin-assessment' : path.endsWith('alef') ? 'file-title:משחק האות א' : 'file-title:מחולל דפי קריאה'; if ((!path.endsWith('pyramid-practice') && vis[gk]) || (path.endsWith('assessment') && (vis['cat:assessments'] || vis['cat-title:מבדקים']))) return error('לא נמצא.', 404); } const gameFile = path.endsWith('big-hat') ? 'big-hat.html' : path.endsWith('assessment') ? 'assessment.html' : path.endsWith('pyramid-practice') ? 'pyramid-practice.html' : path.endsWith('reading-generator') ? 'reading-generator.html' : 'alef.html'; const candidates = [
        `${process.cwd()}/games/${gameFile}`,
        `/var/task/games/${gameFile}`,
        new URL(`../../games/${gameFile}`, import.meta.url).pathname,
      ];
      for (const candidate of candidates) {
        try {
          const html = await readFile(candidate, 'utf8');
          return new Response(html, {
            status: 200,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': 'no-store',
              'X-Content-Type-Options': 'nosniff',
              'Content-Security-Policy': gameFile !== 'alef.html' ? 'sandbox allow-scripts allow-same-origin allow-modals allow-downloads' : 'sandbox allow-scripts allow-same-origin allow-modals', ...(gameFile !== 'alef.html' ? { 'Permissions-Policy': 'web-share=(self)' } : {}),
            },
          });
        } catch { /* try next candidate */ }
      }
      return error('המשחק לא נמצא.', 404);
    }

    if (path === '/api/personal' && method === 'GET') { if (!isAdmin(req)) return error('נדרשת כניסת מנהלת.', 401); try { return json(await store().get('personal.json', { type: 'json' }) || { folders: [] }); } catch { return json({ folders: [] }); } } if (path === '/api/personal' && method === 'POST') { if (!isAdmin(req)) return error('נדרשת כניסת מנהלת.', 401); const body = await req.json().catch(() => null); if (!body || !Array.isArray(body.folders) || JSON.stringify(body).length > 2000000) return error('נתונים לא תקינים.', 400); await store().setJSON('personal.json', body); return json({ ok: true }); } if (path === '/api/visibility' && method === 'GET') { if (!(await hasAccess(req))) return locked(); return json({ admin: isAdmin(req), hidden: await getVisibility() }); } if (path === '/api/visibility' && method === 'POST') { if (!isAdmin(req)) return error('נדרשת כניסת מנהלת.', 401); const body = await req.json().catch(() => null); const key = body && typeof body.key === 'string' ? body.key.slice(0, 200) : ''; if (!key || !/^(cat:|cat-title:|file:|file-title:)/.test(key)) return error('מפתח לא תקין.', 400); const vis = await getVisibility(); vis[key] = !!body.hidden; if (key === 'cat:assessments') vis['cat-title:מבדקים'] = !!body.hidden; if (key === 'cat-title:מבדקים') vis['cat:assessments'] = !!body.hidden; await store().setJSON(VIS_KEY, vis); VIS_CACHE = vis; return json({ admin: true, hidden: vis }); } // ---------- Reads (valid access link or admin) ----------
    if (path === '/api/files' && method === 'GET') { await getVisibility();
      if (!(await hasAccess(req))) return locked();
      const index = await readIndex();
      return json({
        files: index.files.filter((f) => isAdmin(req) || !fileHidden(f, VIS_CACHE)).map(publicRecord),
        deletedBuiltinIds: index.deletedBuiltinIds,
      });
    }

    const fileMatch = path.match(/^\/api\/file\/(.+)$/);
    if (fileMatch && method === 'GET') {
      if (!(await hasAccess(req))) return locked();
      const id = sanitizeId(decodeURIComponent(fileMatch[1]));
      if (!id) return error('קובץ לא נמצא.', 404);
      const index = await readIndex();
      const record = index.files.find((f) => f.id === id);
      if (!record || !record.fileKey) return error('קובץ לא נמצא.', 404); if (!isAdmin(req) && fileHidden(record, await getVisibility())) return error('קובץ לא נמצא.', 404);
      const blob = await store().get(record.fileKey, { type: 'arrayBuffer' });
      if (!blob) return error('קובץ לא נמצא.', 404);
      const head = new Uint8Array(blob.slice(0, 16)); const ascii = (a, b) => String.fromCharCode(...head.slice(a, b)); let realType = null, realExt = null; if (head[0] === 0x89 && head[1] === 0x50) { realType = 'image/png'; realExt = '.png'; } else if (head[0] === 0xff && head[1] === 0xd8) { realType = 'image/jpeg'; realExt = '.jpg'; } else if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') { realType = 'image/webp'; realExt = '.webp'; } else if (ascii(0, 3) === 'GIF') { realType = 'image/gif'; realExt = '.gif'; } else if (ascii(0, 4) === '%PDF') { realType = 'application/pdf'; realExt = '.pdf'; } const baseName = (record.fileName || 'file').replace(/\.[a-z0-9]+$/i, ''); const fileName = encodeURIComponent(realExt ? baseName + realExt : (record.fileName || 'file'));
      return new Response(blob, {
        status: 200,
        headers: {
          'Content-Type': realType || record.fileType || 'application/octet-stream',
          'Content-Disposition': `inline; filename*=UTF-8''${fileName}`,
          'Cache-Control': 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': 'sandbox',
        },
      });
    }

    if (path === '/api/logo' && method === 'GET') {
      if (!(await hasAccess(req))) return locked();
      const logo = await store().get(LOGO_KEY, { type: 'json' });
      return json({ dataUrl: logo?.dataUrl || '' });
    }

    // ---------- Admin writes ----------
    const isWrite =
      (path === '/api/files' && method === 'POST') ||
      (path === '/api/logo' && method === 'POST') ||
      (path === '/api/links' && (method === 'GET' || method === 'POST')) ||
      (/^\/api\/links\/.+$/.test(path) && method === 'DELETE') ||
      (/^\/api\/files\/.+$/.test(path) && method === 'DELETE');

    if (isWrite && !isAdmin(req)) {
      return error('נדרשת כניסת מנהלת.', 401);
    }

    if (path === '/api/links' && method === 'GET') {
      const links = await readLinks();
      return json({
        links: links.map((l) => ({
          id: l.id,
          label: l.label,
          createdAt: l.createdAt,
          expiresAt: l.expiresAt || null,
          revoked: !!l.revoked,
          valid: linkIsValid(l),
        })),
      });
    }

    if (path === '/api/links' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const label = String(body.label || '').trim().slice(0, 120) || 'קישור כניסה';
      const days = body.days === null || body.days === undefined ? null : Number(body.days);
      if (days !== null && (!Number.isFinite(days) || days <= 0 || days > 3650)) {
        return error('תוקף לא תקין.');
      }
      const token = crypto.randomBytes(32).toString('base64url');
      const link = {
        id: crypto.randomUUID(),
        label,
        tokenHash: tokenHash(token),
        createdAt: Date.now(),
        expiresAt: days === null ? null : Date.now() + days * 24 * 60 * 60 * 1000,
        revoked: false,
      };
      const links = await readLinks();
      links.push(link);
      await writeLinks(links);
      return json({
        ok: true,
        id: link.id,
        label: link.label,
        expiresAt: link.expiresAt,
        url: `${url.origin}/?k=${token}`,
      });
    }

    const linkDeleteMatch = path.match(/^\/api\/links\/(.+)$/);
    if (linkDeleteMatch && method === 'DELETE') {
      const id = decodeURIComponent(linkDeleteMatch[1]);
      const links = await readLinks();
      const link = links.find((l) => l.id === id);
      if (!link) return error('הקישור לא נמצא.', 404);
      link.revoked = true;
      await writeLinks(links);
      return json({ ok: true });
    }

    if (path === '/api/logo' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      if (!body.dataUrl || !String(body.dataUrl).startsWith('data:image/')) {
        return error('לוגו לא תקין.');
      }
      if (String(body.dataUrl).length > 2_000_000) return error('הלוגו גדול מדי.');
      await store().setJSON(LOGO_KEY, { dataUrl: body.dataUrl, updatedAtMs: Date.now() });
      return json({ ok: true });
    }

    if (path === '/api/files' && method === 'POST') {
      const form = await req.formData();
      let metadata;
      try {
        metadata = JSON.parse(form.get('metadata') || '{}');
      } catch {
        return error('נתוני קובץ לא תקינים.');
      }
      const title = String(metadata.title || '').trim();
      if (!title) return error('חסר שם לקובץ.');

      const index = await readIndex();
      const id =
        sanitizeId(metadata.id) ||
        `ws_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const existing = index.files.find((f) => f.id === id);

      const uploaded = form.get('file');
      let fileKey = existing?.fileKey || '';
      let fileName = existing?.fileName || metadata.fileName || '';
      let fileType = existing?.fileType || metadata.fileType || '';

      if (uploaded && typeof uploaded.arrayBuffer === 'function' && uploaded.size > 0) {
        if (uploaded.size > MAX_UPLOAD_BYTES) {
          return error('הקובץ גדול מדי (מקסימום כ־5.5MB).', 413);
        }
        const type = metadata.fileType || uploaded.type || 'application/octet-stream';
        if (!ALLOWED_TYPES.has(type)) {
          return error('סוג קובץ לא נתמך. אפשר להעלות תמונות, סרטונים, PDF, מסמכי Word או PowerPoint.');
        }
        fileKey = `files/${id}`;
        fileName = metadata.fileName || uploaded.name || fileName || 'קובץ';
        fileType = type;
        await store().set(fileKey, await uploaded.arrayBuffer(), {
          metadata: { fileName, fileType },
        });
      }

      const externalLink = String(metadata.externalLink || '').trim();
      if (externalLink && !/^https?:\/\//i.test(externalLink)) {
        return error('הקישור חייב להתחיל ב־https://');
      }
      if (!fileKey && !externalLink) {
        return error('לא נבחר קובץ ולא הוזן קישור.');
      }

      const record = {
        id,
        title,
        vowelId: String(metadata.vowelId || ''),
        letterChar: String(metadata.letterChar || ''),
        categoryId: String(metadata.categoryId || ''),
        fileName: fileKey ? fileName : 'קישור חיצוני',
        fileType: fileKey ? fileType : 'link',
        externalLink,
        fileKey,
        createdAtMs: Number(metadata.createdAtMs) || existing?.createdAtMs || Date.now(),
        updatedAtMs: Date.now(),
      };

      const pos = index.files.findIndex((f) => f.id === id);
      if (pos >= 0) index.files[pos] = record;
      else index.files.unshift(record);
      index.deletedBuiltinIds = index.deletedBuiltinIds.filter((x) => x !== id);
      await writeIndex(index);

      return json({ ok: true, file: publicRecord(record) });
    }

    const deleteMatch = path.match(/^\/api\/files\/(.+)$/);
    if (deleteMatch && method === 'DELETE') {
      const id = sanitizeId(decodeURIComponent(deleteMatch[1]));
      if (!id) return error('קובץ לא נמצא.', 404);
      const index = await readIndex();
      const existing = index.files.find((f) => f.id === id);
      index.files = index.files.filter((f) => f.id !== id);
      if (id.startsWith('builtin_') && !index.deletedBuiltinIds.includes(id)) {
        index.deletedBuiltinIds.push(id);
      }
      await writeIndex(index);
      if (existing?.fileKey) {
        await store().delete(existing.fileKey).catch(() => {});
      }
      return json({ ok: true });
    }

    return error('לא נמצא.', 404);
  } catch (e) {
    console.error(e);
    return error('שגיאת שרת. נסי שוב בעוד רגע.', 500);
  }
};

export const config = { path: '/api/*' };
