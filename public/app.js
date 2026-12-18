const SITE='LinkPro',SUP='kcxry',$=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy=t=>navigator.clipboard.writeText(t);
document.head.insertAdjacentHTML('beforeend','<link rel="icon" href="/logo.svg">');
document.body.insertAdjacentHTML('afterbegin',`<header><a class="logo" href="/"><img src="/logo.svg" width="30" height="30" alt=""> ${SITE}</a><button class="mb" id="mb" aria-label="Menu"><i></i><i></i><i></i></button></header>
<div class="ov" id="ov"></div><aside class="dr"><div class="dh"><span><img src="/logo.svg" width="30" height="30" alt=""> ${SITE}</span><button class="mb" id="cx">✕</button></div>
<a href="/">🏠 Home</a><a href="/blog.html">📝 Blog</a><a href="https://t.me/${SUP}" target="_blank" rel="noopener">💬 Support @${SUP}</a><a href="/legal">📄 Privacy &amp; Terms</a></aside>`);
const tgl=()=>document.body.classList.toggle('open');
$('#mb').onclick=$('#cx').onclick=$('#ov').onclick=tgl;
document.body.insertAdjacentHTML('beforeend',`<footer>© ${new Date().getFullYear()} ${SITE} · <a href="/legal">Privacy &amp; Terms</a> · <a href="https://t.me/${SUP}">Support @${SUP}</a></footer>`);
