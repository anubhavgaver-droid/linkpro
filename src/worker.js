const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*' };
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: H });
const RES = ['api', 'dashboard', 'tools', 'legal', 'index', 'style', 'app'];
const rnd = (n, c = 'abcdefghjkmnpqrstuvwxyz23456789') =>
  [...crypto.getRandomValues(new Uint8Array(n))].map(b => c[b % c.length]).join('');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const userBy = (env, k) => k ? env.DB.prepare('SELECT * FROM users WHERE api_key=?').bind(k).first() : null;

async function shorten(env, u, origin, url, alias) {
  let t;
  try { t = new URL(url); } catch { return J({ status: 'error', message: 'Invalid URL' }, 400); }
  if (!/^https?:$/.test(t.protocol) || t.host === new URL(origin).host)
    return J({ status: 'error', message: 'URL not allowed' }, 400);
  let code = alias;
  if (code) {
    if (!/^[a-z0-9_-]{3,30}$/i.test(code) || RES.includes(code.toLowerCase()))
      return J({ status: 'error', message: 'Invalid alias' }, 400);
    if (await env.DB.prepare('SELECT 1 FROM links WHERE code=?').bind(code).first())
      return J({ status: 'error', message: 'Alias already taken' }, 409);
  } else code = rnd(6);
  await env.DB.prepare('INSERT INTO links(code,url,user_id,created) VALUES(?,?,?,?)')
    .bind(code, t.href, u.id, Date.now()).run();
  return J({ status: 'success', shortenedUrl: `${origin}/${code}`, code });
}

function page(link, env) {
  const z = env.ZONE_ID || '', S = esc(env.SITE_NAME);
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${S} - Continue</title>
<link rel="icon" href="/logo.svg"><link rel="preconnect" href="https://libtl.com"><link rel="preconnect" href="https://telegram.org">
<script async src="https://telegram.org/js/telegram-web-app.js"></script>
${z ? `<script async src="https://libtl.com/sdk.js" data-zone="${esc(z)}" data-sdk="show_${esc(z)}"></script>` : ''}
${env.AD_HTML || ''}
<style>[hidden]{display:none!important}*{box-sizing:border-box}
body{margin:0;min-height:100vh;font-family:system-ui,sans-serif;color:#e2e8f0;background:linear-gradient(160deg,#0b1120,#1e3a8a)}
.c{max-width:380px;margin:0 auto;padding:36px 20px;text-align:center}
.card{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);border-radius:16px;padding:20px;margin-top:20px}
.btn{display:block;width:100%;padding:14px;border:0;border-radius:12px;background:linear-gradient(90deg,#2563eb,#7c3aed);color:#fff;font-size:16px;font-weight:600;text-decoration:none;margin-top:12px}
.btn:disabled{opacity:.45}.d span{display:inline-block;width:10px;height:10px;border-radius:50%;background:#475569;margin:0 4px}.d .on{background:#22c55e}
.s{font-size:13px;opacity:.7;margin-top:26px}.s a{color:inherit}</style></head>
<body><div class="c"><h2><img src="/logo.svg" width="30" height="30" alt="" style="vertical-align:middle;border-radius:8px"> ${S}</h2><p id="m">Your link is ready. Watch 2 short ads to continue.</p>
<div class="card"><div class="d"><span id="d1"></span><span id="d2"></span></div>
<button class="btn" id="b1">▶ Watch Ad 1 of 2</button><button class="btn" id="b2" disabled>▶ Watch Ad 2 of 2</button>
<a class="btn" id="go" href="${esc(link)}" rel="nofollow noopener" hidden>Continue &rarr;</a></div>
<p class="s">${S} &middot; <a href="/legal">Privacy &amp; Terms</a> &middot; <a href="https://t.me/kcxry">Support</a></p></div>
<script>
var z=${JSON.stringify(z)},n=0,$=function(i){return document.getElementById(i)};
addEventListener('load',function(){try{Telegram.WebApp.ready();Telegram.WebApp.expand();}catch(e){}});
function sdk(){return z&&window['show_'+z];}
function wait(cb){var t=Date.now();(function p(){if(sdk()||Date.now()-t>5000)cb();else setTimeout(p,120);})();}
function done(){n++;$('d'+n).className='on';if(n==1)$('b2').disabled=false;else{$('b1').hidden=$('b2').hidden=true;$('go').hidden=false;$('m').textContent='All set! Tap Continue.';}}
function run(b,mode){b.disabled=true;b.textContent='Loading ad...';
wait(function(){var f=sdk(),p;if(f){try{p=mode?f(mode):f();}catch(e){}}else p=new Promise(function(r){setTimeout(r,4000)});
Promise.resolve(p).then(fin,fin);});
function fin(){b.textContent='✅ Done';done();}}
$('b1').onclick=function(){run(this)};$('b2').onclick=function(){run(this)};
<\/script></body></html>`;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname, o = url.origin, q = url.searchParams;
    if (req.method === 'OPTIONS')
      return new Response(null, { headers: { ...H, 'access-control-allow-headers': '*' } });
    try {
      if (p === '/api/register' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const key = rnd(32);
        await env.DB.prepare('INSERT INTO users(name,api_key,created) VALUES(?,?,?)')
          .bind(String(b.name || 'guest').slice(0, 40), key, Date.now()).run();
        return J({ status: 'success', key });
      }
      if (p === '/api' || p === '/api/shorten') {
        const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
        const u = await userBy(env, q.get('api') || b.api);
        if (!u) return J({ status: 'error', message: 'Invalid API key' }, 401);
        return shorten(env, u, o, q.get('url') || b.url, q.get('alias') || b.alias);
      }
      if (p === '/api/stats') {
        const u = await userBy(env, q.get('api'));
        if (!u) return J({ status: 'error', message: 'Invalid API key' }, 401);
        const { results } = await env.DB.prepare(
          'SELECT code,url,views,created FROM links WHERE user_id=? ORDER BY created DESC LIMIT 200').bind(u.id).all();
        const t = await env.DB.prepare(
          'SELECT COUNT(*) c, COALESCE(SUM(views),0) v FROM links WHERE user_id=?').bind(u.id).first();
        return J({ status: 'success', name: u.name, links: t.c, views: t.v, list: results });
      }
      const m = p.match(/^\/([A-Za-z0-9_-]{3,30})$/);
      if (m) {
        const ck = new Request(o + '/__c/' + m[1]);
        let to = await caches.default.match(ck).then(r => r && r.text());
        if (!to) {
          const l = await env.DB.prepare('SELECT url FROM links WHERE code=?').bind(m[1]).first();
          if (l) { to = l.url; ctx.waitUntil(caches.default.put(ck, new Response(to, { headers: { 'cache-control': 'max-age=600' } }))); }
        }
        if (to) {
          ctx.waitUntil(env.DB.prepare('UPDATE links SET views=views+1 WHERE code=?').bind(m[1]).run());
          return new Response(page(to, env), { headers: { 'content-type': 'text/html;charset=utf-8' } });
        }
      }
    } catch (e) {
      return J({ status: 'error', message: 'Server error' }, 500);
    }
    const r = await env.ASSETS.fetch(req);
    if (env.SITE_HEAD && (r.headers.get('content-type') || '').includes('text/html'))
      return new HTMLRewriter().on('head', { element(e) { e.append(env.SITE_HEAD, { html: true }); } }).transform(r);
    return r;
  }
};
