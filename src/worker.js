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
  const z = env.ZONE_ID || '';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(env.SITE_NAME)} - Continue</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
${z ? `<script src="https://libtl.com/sdk.js" data-zone="${esc(z)}" data-sdk="show_${esc(z)}"></script>` : ''}
${env.AD_HTML || ''}
<style>[hidden]{display:none!important}body{font-family:system-ui,sans-serif;background:var(--tg-theme-bg-color,#f8fafc);color:var(--tg-theme-text-color,#0f172a);margin:0}
.c{max-width:360px;margin:18vh auto;text-align:center;padding:20px}
#go{display:inline-block;padding:13px 26px;background:#2563eb;color:#fff;border-radius:10px;text-decoration:none;font-weight:600}
.s{font-size:13px;opacity:.7;margin-top:30px}.s a{color:inherit}</style></head>
<body><div class="c"><h2>Your link is almost ready</h2><p id="w">Please wait <b id="t">8</b> seconds...</p>
<a id="go" href="${esc(link)}" rel="nofollow noopener" hidden>Continue &rarr;</a>
<p class="s">${esc(env.SITE_NAME)} &middot; <a href="/legal">Privacy &amp; Terms</a></p></div>
<script>
var tg=window.Telegram&&Telegram.WebApp;if(tg){tg.ready();tg.expand();}
var z=${JSON.stringify(z)},n=8;
if(z&&window['show_'+z]){try{window['show_'+z]({type:'inApp',inAppSettings:{frequency:2,capping:0.1,interval:30,timeout:5,everyPage:false}});}catch(e){}}
var i=setInterval(function(){n--;document.getElementById('t').textContent=n;if(n<=0){clearInterval(i);document.getElementById('w').hidden=true;document.getElementById('go').hidden=false;}},1000);
<\/script></body></html>`;
}

export default {
  async fetch(req, env) {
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
        const l = await env.DB.prepare('SELECT url FROM links WHERE code=?').bind(m[1]).first();
        if (l) {
          await env.DB.prepare('UPDATE links SET views=views+1 WHERE code=?').bind(m[1]).run();
          return new Response(page(l.url, env), { headers: { 'content-type': 'text/html;charset=utf-8' } });
        }
      }
    } catch (e) {
      return J({ status: 'error', message: 'Server error' }, 500);
    }
    return env.ASSETS.fetch(req);
  }
};
