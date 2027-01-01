import {createHash} from 'node:crypto';
import {next} from '@vercel/functions';
import {authorized,configured,loginError,privateHeaders,resident,trial,trialPlay,trialRoom,viewerRoom} from './lib/access.js';

// No matcher exclusions. Assets, API calls and future routes stay private.
export const config = {runtime:'nodejs'};
// What a viewer and the open trial may load. /api/yard is left out on purpose:
// the shared yard is for the family. So are parent.html, parent.js, parent.css and /api/parent.
const viewerPaths = new Set([
  '/', '/index.html', '/game.js', '/game.js.LEGAL.txt', '/style.css', '/races.css', '/icon.png', '/street-summer.jpg', '/street-winter.jpg',
  '/CREDITS.txt', '/LICENSE-three.txt', '/robots.txt', '/fonts/OFL.txt',
  '/fonts/nunito-cyrillic-900-normal.woff2', '/fonts/nunito-latin-900-normal.woff2',
  '/api/home', '/api/duo'
]);

const style = `
*{box-sizing:border-box}
body{margin:0;min-height:100vh;padding:24px 16px;display:flex;background:#ffebcc;background-image:radial-gradient(ellipse at 14% 10%,#fff9da,transparent 60%),linear-gradient(155deg,#ffedc8,#ffd2ad);font:700 18px/1.35 'Arial Rounded MT Bold',system-ui,sans-serif;color:#63362c}
main{margin:auto;width:100%;max-width:422px;padding:26px 30px 30px;text-align:center;background:#fff9e5;border:3px solid #aa5737;border-radius:34px;box-shadow:0 6px #b76643,0 15px 30px #a859332b,inset 0 0 0 5px #ffedbd}
svg{display:block;width:103px;margin:0 auto;transform:rotate(-9deg)}
h1{font-size:31px;line-height:1.16;margin:8px 0 12px;font-weight:900}
p{margin:0 auto;max-width:255px}
form{text-align:left;margin-top:24px}
label{display:block;margin-bottom:6px;font-weight:800}
input,button{display:block;font:inherit;color:inherit;width:100%;min-height:54px;-webkit-appearance:none;appearance:none}
input{border:2px solid #ac704e;border-radius:15px;padding:8px 12px;background:white;font-size:20px}
button{cursor:pointer;margin-top:18px;border:3px solid #af5429;border-radius:28px;background:linear-gradient(#ffe577,#ffb029);font-size:22px;font-weight:900;box-shadow:0 4px #af5429,inset 0 3px #fff2a3;touch-action:manipulation}
button:active{transform:translateY(2px)}
button:disabled{opacity:.65}
input:focus,button:focus{outline:3px solid #138575;outline-offset:3px}
#note:not(:empty){max-width:none;padding-top:15px;color:#a4372c;font-size:16px}
@media(max-height:520px){body{padding-top:10px}main{padding:15px 22px 20px}svg{width:60px}h1{font-size:25px}form{margin-top:14px}}
`;

// Ordinary match codes stay local. Only a signed invitation is exchanged
// for a cookie by a same-origin POST. No credentials in request URLs.
// It then leaves the address, except yard=: that link is copied from the address
// and put on the home screen, so it must keep its signature.
// Override no-referrer for the login fetch only. In same-origin mode it can
// otherwise turn a legitimate POST's Origin into "null" (Fetch §3.2).
const script = `
(function(){
  var form=document.querySelector('form'), input=document.getElementById('key');
  var submit=document.querySelector('button'), note=document.getElementById('note');
  function retry(text){
    note.textContent=text;
    submit.disabled=false;
    input.focus();
  }
  function login(invite){
    submit.disabled=true;
    note.textContent=invite?'Открываем игру…':'Проверяем…';
    var payload=JSON.stringify(invite?{ticket:invite}:{password:input.value});
    input.value='';
    var later='Не получилось войти. Попробуй чуть позже.';
    fetch('/api/family',{
      method:'POST',headers:{'Content-Type':'application/json'},
      credentials:'same-origin',mode:'same-origin',referrerPolicy:'origin',redirect:'error',cache:'no-store',
      body:payload
    }).then(function(response){
      if(response.status===204){
        if(invite&&invite.indexOf('yard=')!==0)history.replaceState(null,'',location.pathname+location.search+'#'+invite.split('.')[0]);
        // A browser that keeps no cookies would come back here for ever.
        try{if(invite)sessionStorage.setItem('lili.door',Date.now()+' '+invite);}catch(e){}
        location.reload();return;
      }
      if(invite)form.hidden=false;
      if(response.status===401)retry(invite?'Эта ссылка устарела. Попроси новую.':'Пароль не подошёл. Попробуй ещё раз.');
      else if(response.status===429)retry('Много попыток подряд. Попробуй снова через '+Math.ceil(Number(response.headers.get('Retry-After'))/60)+' мин.');
      else retry(later);
    }).catch(function(){form.hidden=false;retry(later);});
  }
  form.addEventListener('submit',function(event){
    event.preventDefault();
    if(!submit.disabled)login('');
  });
  submit.disabled=false;
  var ticket=(location.hash||'').slice(1);
  if(/^(lili|winter|yard)=[a-f0-9]{32}[.][a-f0-9]{32}$/.test(ticket) ||
     /^(?:(?:lili|winter|watch|yard)=[a-f0-9]{32}|duo=[a-f0-9]{32}(?:&hide)?)[.][1-9][0-9]{9}[.][a-f0-9]{32}$/.test(ticket)){
    var last='';
    try{last=sessionStorage.getItem('lili.door')||'';sessionStorage.removeItem('lili.door');}catch(e){if(typeof navigator==='object'&&navigator.cookieEnabled===false)last='0 '+ticket;}
    if(last.split(' ')[1]===ticket&&(last.charAt(0)==='0'||Date.now()-parseInt(last,10)<60000)){
      note.textContent='Разреши cookie для этой страницы и открой ссылку ещё раз.';
    }else{
      document.querySelector('main p').textContent='Входим по приглашению…';
      form.hidden=true;
      login(ticket);
    }
  }
})();
`;

const paw = `<svg viewBox="0 0 116 100" aria-hidden="true">
 <circle cx="58" cy="51" r="45" fill="#55d1bb" stroke="#26786e" stroke-width="3"/>
 <g fill="#fff8da">
  <ellipse cx="30" cy="47" rx="7.7" ry="10" transform="rotate(-28 30 47)"/>
  <ellipse cx="47" cy="31" rx="8" ry="11" transform="rotate(-10 47 31)"/>
  <ellipse cx="69" cy="31" rx="8" ry="11" transform="rotate(10 69 31)"/>
  <ellipse cx="86" cy="47" rx="7.7" ry="10" transform="rotate(28 86 47)"/>
  <path d="M58 47C47 47 35 62 35 70C35 84 51 76 58 76C65 76 81 84 81 70C81 62 69 47 58 47Z"/>
 </g>
 <path fill="#ffc339" stroke="#ad5726" stroke-width="2" stroke-linejoin="round" d="M101 7Q103 19 113 20Q103 22 101 33Q99 22 89 20Q99 19 101 7Z"/>
</svg>`;
const form = `<h1>Давай играть!</h1><p>Попроси взрослого ввести пароль.</p>
<form method="post" action="/api/family">
  <label for="key">Семейный пароль</label>
  <input id="key" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required>
  <button type="submit" disabled>Войти</button>
  <p id="note" role="status" aria-live="polite"></p>
  <noscript>Для входа нужно включить JavaScript.</noscript>
</form><script>${script}</script>`;
const closed = '<h1>Игра пока закрыта</h1><p>Попробуй зайти позже.</p>';
const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
const policy = "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'; style-src " +
  hash(style) + '; script-src ' + hash(script);

function locked(request,status) {
  const page=request.method==='GET' && ['/','/index.html','/parent.html'].includes(new URL(request.url).pathname);
  if (!page) return new Response(null,{status,headers:privateHeaders});
  return new Response(`<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Семейный вход</title><style>${style}</style></head>
<body><main>${paw}${status===401 ? form : closed}</main></body></html>`, {
    status, headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':policy}
  });
}

// Messengers draw a card under a link. They get the title and one picture without
// names or places, and nothing else of the game. Everybody may see these two.
const messenger = /TelegramBot|WhatsApp|facebookexternalhit|Twitterbot|Viber|vkShare|Slackbot|Discordbot|SkypeUriPreview/i;
function card(request,url) {
  if (request.method!=='GET' && request.method!=='HEAD') return null;
  if (url.pathname==='/og.jpg') return next({headers:{...privateHeaders,'Content-Type':'image/jpeg'}});
  if (!['/','/index.html'].includes(url.pathname) || !messenger.test(request.headers.get('user-agent')||'')) return null;
  // Messengers fetch the picture on its own, without the cookie of the page. In a
  // trial it comes from the share link of an earlier trial, see DUO.md.
  const shared=/^https:\/\/[a-z0-9-]+\.vercel\.app\/og\.jpg\?_vercel_share=[A-Za-z0-9]{16,64}$/;
  const picture=trial() && shared.test(process.env.TRIAL_PICTURE||'') ? process.env.TRIAL_PICTURE : url.origin+'/og.jpg';
  const title='Лили дома', text='Гуляй с Лили, дружи с собаками и котами, катайся на машине!', tag=(k,v)=>`<meta property="${k}" content="${v}">`;
  return new Response(request.method==='HEAD'?null:`<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${title}</title>
<meta name="description" content="${text}"><meta name="twitter:card" content="summary_large_image">
${tag('og:type','website')}${tag('og:title',title)}${tag('og:description',text)}${tag('og:locale','ru_RU')}
${tag('og:image',picture)}${tag('og:image:type','image/jpeg')}${tag('og:image:width','1200')}${tag('og:image:height','630')}${tag('og:image:alt','Лили в розовых очках за рулём, утята переходят дорогу')}
</head><body></body></html>`,{headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'"}});
}

// A trial for the family may open without the password. Only a Preview, and only
// when that one deployment was told so: vercel deploy -e FAMILY_TRIAL=open, or =play
// with the network. Production ignores the switch, see trial() in lib/access.js.
function visit(request,url) {
  if (request.method!=='GET' && request.method!=='HEAD') {
    return new Response(null,{status:405,headers:{...privateHeaders,Allow:'GET, HEAD'}});
  }
  if (url.pathname==='/api/home') {
    return new Response(request.method==='HEAD'?null:JSON.stringify({room:trialPlay()?trialRoom(url.host):null}),{
      headers:{...privateHeaders,'Content-Type':'application/json; charset=utf-8'}
    });
  }
  const network=['/api/duo','/api/yard'].includes(url.pathname);
  if (network ? !trialPlay() : !viewerPaths.has(url.pathname)) return new Response(null,{status:404,headers:privateHeaders});
  return next({headers:privateHeaders});
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const shown = url.protocol==='https:' ? card(request,url) : null;
  if (shown) return shown;
  if (trial() && url.protocol==='https:') return visit(request,url);
  const password = process.env.FAMILY_PASSWORD;
  if (!configured(password) || url.protocol !== 'https:') return locked(request,503);
  if (url.pathname==='/api/family') {
    const status = loginError(request);
    if (status) return new Response(null,{status,headers:privateHeaders});
    return next({headers:privateHeaders});
  }
  // Neither the parent's settings nor the drawings are available to spectators.
  const art = url.pathname==='/api/art';
  if ((art || url.pathname==='/api/parent') && request.method==='POST') {
    const status = loginError(request,url.pathname);
    if (status) return new Response(null,{status,headers:privateHeaders});
  } else if (request.method!=='GET' && request.method!=='HEAD') {
    return new Response(null,{status:405,headers:{...privateHeaders,Allow:'GET, HEAD'}});
  }
  const cookies=request.headers.get('cookie');
  let watched=null;
  if (!await authorized(cookies,password)) {
    if (!viewerPaths.has(url.pathname)) return locked(request,401);
    watched=await viewerRoom(cookies,password);
    if (!watched) return locked(request,401);
  }
  if (art && !await resident(cookies,password)) return locked(request,403);
  if (url.pathname==='/api/home') {
    // The family room is deployment-specific. Never include its code in the build.
    const room=process.env.FAMILY_ROOM?.trim();
    const data=watched?{room:watched,viewer:true}:{room:/^[a-f0-9]{32}$/.test(room||'')?room:null};
    return new Response(request.method==='HEAD'?null:JSON.stringify(data),{
      headers:{...privateHeaders,'Content-Type':'application/json; charset=utf-8',
        ...(!watched && await resident(cookies,password) ? {'X-Lili-Art':'1'} : {})}
    });
  }
  return next({headers:privateHeaders});
}
