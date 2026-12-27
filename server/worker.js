/* 로그인과 기록 동기화 서버 (Cloudflare Worker + D1). 세우는 방법은 README.md.
   비밀 값은 이 파일에 적지 않고 Cloudflare 의 환경 변수로만 넣는다.
     SITE                      https://scientia3logica.github.io/universe-sim/
     SESSION_KEY               아무도 모르는 긴 무작위 글자 (로그인 도중의 state 서명)
     GOOGLE_ID, GOOGLE_SECRET  구글 OAuth 클라이언트
     NAVER_ID, NAVER_SECRET    네이버 로그인 애플리케이션
     ADMIN_EMAIL               관리자로 지정할 구글 계정 주소
   저장하는 것: 로그인 회사와 그 회사가 준 사용자 번호, 표시 이름, 기록. 이메일은 관리자인지 비교만 하고 저장하지 않는다. */
const DAY = 86400e3, SESSION = 180 * DAY, MAX_SEG = 1.5e6, MAX_META = 4e5, MAX_USER = 40e6, MAX_RECS = 400;
const te = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const sha = async s => b64(await crypto.subtle.digest('SHA-256', te.encode(s)));
const rnd = n => b64(crypto.getRandomValues(new Uint8Array(n)));
const hkey = env => crypto.subtle.importKey('raw', te.encode(env.SESSION_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
class Err extends Error { constructor(s) { super('HTTP ' + s); this.status = s; } }

async function sign(env, o) { const p = b64(te.encode(JSON.stringify(o))); return p + '.' + b64(await crypto.subtle.sign('HMAC', await hkey(env), te.encode(p))); }
async function unsign(env, s) {
  try {
    const [p, g] = String(s).split('.'); if (!await crypto.subtle.verify('HMAC', await hkey(env), unb64(g), te.encode(p))) return null;
    const o = JSON.parse(new TextDecoder().decode(unb64(p))); return o.exp > Date.now() ? o : null;
  } catch { return null; }
}

const PROV = {
  google: {
    auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', id: 'GOOGLE_ID', secret: 'GOOGLE_SECRET', extra: { scope: 'openid email profile', prompt: 'select_account' },
    async who(t, env) { // id_token 은 구글 서버에서 TLS 로 직접 받은 것이라 서명 대신 발급자와 대상만 확인한다
      const c = JSON.parse(new TextDecoder().decode(unb64(t.id_token.split('.')[1])));
      if (c.aud !== env.GOOGLE_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(c.iss) || !c.sub) throw new Err(502);
      const norm = s => String(s || '').trim().toLowerCase();
      return { sub: c.sub, name: c.name, admin: c.email_verified === true && !!norm(env.ADMIN_EMAIL) && norm(c.email) === norm(env.ADMIN_EMAIL) };
    }
  },
  naver: {
    auth: 'https://nid.naver.com/oauth2.0/authorize', token: 'https://nid.naver.com/oauth2.0/token', id: 'NAVER_ID', secret: 'NAVER_SECRET', extra: {},
    async who(t) {
      const j = await (await fetch('https://openapi.naver.com/v1/nid/me', { headers: { Authorization: 'Bearer ' + t.access_token } })).json();
      if (j.resultcode !== '00' || !j.response || !j.response.id) throw new Err(502);
      return { sub: j.response.id, name: j.response.nickname || j.response.name, admin: false };
    }
  }
};

async function auth(req, env, url, prov, step) {
  const P = PROV[prov], cb = url.origin + '/auth/' + prov + '/cb', q = url.searchParams;
  if (!P || !env[P.id]) throw new Err(404);
  if (step === 'start') {
    const ret = q.get('ret') || env.SITE, ch = q.get('ch') || '';
    if (!ret.startsWith(env.SITE) || /[#?]/.test(ret) || !/^[\w-]{43}$/.test(ch)) throw new Err(400);
    const state = await sign(env, { p: prov, ch, ret, exp: Date.now() + 600e3 });
    return Response.redirect(P.auth + '?' + new URLSearchParams({ response_type: 'code', client_id: env[P.id], redirect_uri: cb, state, ...P.extra }), 302);
  }
  const st = await unsign(env, q.get('state')); if (!st || st.p !== prov) throw new Err(400);
  const back = h => Response.redirect(st.ret + '#' + h, 302);
  if (!q.get('code')) return back('accterr=cancel');
  try {
    const r = await fetch(P.token, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', client_id: env[P.id], client_secret: env[P.secret], code: q.get('code'), redirect_uri: cb, state: q.get('state') }) });
    const t = await r.json(); if (!r.ok || !t.access_token) throw new Err(502);
    const w = await P.who(t, env), name = String(w.name || (prov === 'naver' ? '네이버 사용자' : 'Google user')).slice(0, 40), now = Date.now();
    const u = await env.DB.prepare('INSERT INTO users(id,prov,sub,name,admin,at) VALUES(?,?,?,?,?,?) ON CONFLICT(prov,sub) DO UPDATE SET name=excluded.name,admin=excluded.admin RETURNING id').bind(rnd(12), prov, w.sub, name, w.admin ? 1 : 0, now).first();
    const ticket = rnd(24);
    await env.DB.batch([env.DB.prepare('DELETE FROM tickets WHERE exp<?').bind(now), env.DB.prepare('DELETE FROM sessions WHERE exp<?').bind(now), env.DB.prepare('INSERT INTO tickets(t,uid,ch,exp) VALUES(?,?,?,?)').bind(await sha(ticket), u.id, st.ch, now + 120e3)]);
    return back('acct=' + ticket);
  } catch (e) { console.error('login', prov, e.message); return back('accterr=fail'); }
}

async function readBody(req, max) { const b = await req.arrayBuffer(); if (b.byteLength > max) throw new Err(413); return b; }

async function api(req, env, url) {
  const p = url.pathname, m = req.method, D = env.DB, json = o => Response.json(o);
  if (p === '/auth/exchange' && m === 'POST') { // 되돌아온 일회용 표 + 처음 누른 브라우저만 아는 값 → 로그인 토큰
    const b = JSON.parse(new TextDecoder().decode(await readBody(req, 2000)));
    const t = await D.prepare('DELETE FROM tickets WHERE t=? RETURNING uid,ch,exp').bind(await sha(String(b.t))).first();
    if (!t || t.exp < Date.now() || t.ch !== await sha(String(b.v))) throw new Err(403);
    const token = rnd(32), u = await D.prepare('SELECT id,prov,name,admin FROM users WHERE id=?').bind(t.uid).first();
    await D.prepare('INSERT INTO sessions(t,uid,exp) VALUES(?,?,?)').bind(await sha(token), t.uid, Date.now() + SESSION).run();
    return json({ token, uid: u.id, prov: u.prov, name: u.name, admin: !!u.admin });
  }
  const tok = (/^Bearer ([\w-]{43})$/.exec(req.headers.get('Authorization') || '') || [])[1]; if (!tok) throw new Err(401);
  const th = await sha(tok), s = await D.prepare('SELECT uid FROM sessions WHERE t=? AND exp>?').bind(th, Date.now()).first(); if (!s) throw new Err(401);
  const uid = s.uid;
  if (p === '/auth/logout' && m === 'POST') { await D.prepare('DELETE FROM sessions WHERE t=?').bind(th).run(); return json({ ok: 1 }); }
  if (p === '/me' && m === 'DELETE') { await D.batch(['segs', 'recs', 'sessions', 'tickets'].map(t => D.prepare(`DELETE FROM ${t} WHERE uid=?`).bind(uid)).concat(D.prepare('DELETE FROM users WHERE id=?').bind(uid))); return json({ ok: 1 }); }
  if (p === '/recs' && m === 'GET') {
    // seq 는 서버가 매기는 번호라 기기마다 시계가 달라도 빠뜨리지 않는다
    const N = 25, r = await D.prepare('SELECT id,upd,seq,deleted,meta FROM recs WHERE uid=? AND seq>? ORDER BY seq LIMIT ?').bind(uid, +url.searchParams.get('since') || 0, N).all();
    const a = r.results.filter(x => x.deleted || x.meta);
    return json({ recs: a.map(x => ({ id: x.id, upd: x.upd, deleted: !!x.deleted, meta: x.deleted ? null : JSON.parse(x.meta) })), cur: r.results.length ? r.results[r.results.length - 1].seq : +url.searchParams.get('since') || 0, more: r.results.length === N });
  }
  const g = /^\/recs\/([0-9a-f]{24}|d\d{13})(?:\/(\d{1,4}))?$/.exec(p); if (!g) throw new Err(404);
  const id = g[1], i = g[2];
  if (i != null && m === 'GET') { const r = await D.prepare('SELECT z FROM segs WHERE uid=? AND id=? AND i=?').bind(uid, id, +i).first(); if (!r) throw new Err(404); return new Response(new Uint8Array(r.z), { headers: { 'Content-Type': 'application/octet-stream' } }); }
  if (i != null && m === 'PUT') {
    const z = await readBody(req, MAX_SEG), u = await D.prepare('SELECT COALESCE(SUM(size),0) n FROM segs WHERE uid=?').bind(uid).first(); if (u.n + z.byteLength > MAX_USER) throw new Err(413);
    await D.prepare('INSERT INTO segs(uid,id,i,size,z) VALUES(?,?,?,?,?) ON CONFLICT(uid,id,i) DO UPDATE SET size=excluded.size,z=excluded.z').bind(uid, id, +i, z.byteLength, z).run(); return json({ ok: 1 });
  }
  const seq = '(SELECT COALESCE(MAX(seq),0)+1 FROM recs WHERE uid=?1)';
  if (i == null && m === 'PUT') {
    const b = JSON.parse(new TextDecoder().decode(await readBody(req, MAX_META))); if (!b.meta || typeof b.meta !== 'object') throw new Err(400);
    const n = await D.prepare('SELECT COUNT(*) n FROM recs WHERE uid=? AND deleted=0 AND id<>?').bind(uid, id).first(); if (n.n >= MAX_RECS) throw new Err(413);
    const w = await D.prepare(`INSERT INTO recs(uid,id,upd,seq,deleted,meta) VALUES(?1,?2,?3,${seq},0,?4) ON CONFLICT(uid,id) DO UPDATE SET upd=excluded.upd,seq=excluded.seq,meta=excluded.meta WHERE deleted=0`).bind(uid, id, +b.upd || Date.now(), JSON.stringify(b.meta)).run();
    if (!w.meta.changes) await D.prepare('DELETE FROM segs WHERE uid=? AND id=?').bind(uid, id).run(); // 다른 기기에서 이미 지운 기록
    return json({ ok: 1 });
  }
  if (i == null && m === 'DELETE') {
    await D.batch([D.prepare('DELETE FROM segs WHERE uid=? AND id=?').bind(uid, id), D.prepare(`INSERT INTO recs(uid,id,upd,seq,deleted,meta) VALUES(?1,?2,?3,${seq},1,NULL) ON CONFLICT(uid,id) DO UPDATE SET upd=excluded.upd,seq=excluded.seq,deleted=1,meta=NULL`).bind(uid, id, Date.now())]); return json({ ok: 1 });
  }
  throw new Err(405);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = new URL(env.SITE).origin, a = /^\/auth\/(\w+)\/(start|cb)$/.exec(url.pathname);
    const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    try {
      if (a && req.method === 'GET') return await auth(req, env, url, a[1], a[2]);
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (url.pathname === '/health') return Response.json({ google: !!env.GOOGLE_ID, naver: !!env.NAVER_ID }, { headers: cors });
      const r = await api(req, env, url), h = new Headers(r.headers); for (const k in cors) h.set(k, cors[k]); h.set('Cache-Control', 'no-store'); return new Response(r.body, { status: r.status, headers: h });
    } catch (e) {
      const s = e.status || (e instanceof SyntaxError ? 400 : 500); if (s === 500) console.error(e.stack || e);
      return new Response(JSON.stringify({ error: s }), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
    }
  }
};
