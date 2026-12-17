const SITE='LinkPro',K='lk_key',$=s=>document.querySelector(s);
const key=()=>localStorage.getItem(K);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function ensureKey(){let k=key();if(k)return k;
  const r=await(await fetch('/api/register',{method:'POST',body:JSON.stringify({name:'guest'})})).json();
  localStorage.setItem(K,r.key);return r.key;}
async function shorten(url,alias){const k=await ensureKey();
  return(await fetch('/api?api='+k+'&url='+encodeURIComponent(url)+(alias?'&alias='+encodeURIComponent(alias):''))).json();}
const copy=t=>navigator.clipboard.writeText(t);
document.body.insertAdjacentHTML('afterbegin',`<header><a class="logo" href="/">🔗 ${SITE}</a><nav><a href="/">Home</a><a href="/dashboard">Dashboard</a><a href="/tools">Tools</a></nav></header>`);
document.body.insertAdjacentHTML('beforeend',`<footer>© ${new Date().getFullYear()} ${SITE} · <a href="/legal">Privacy &amp; Terms</a></footer>`);
