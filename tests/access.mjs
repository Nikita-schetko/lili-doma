// Run with node tests/access.mjs. No deployment, credentials or existing DB.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {existsSync,readFileSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {parseEnv} from 'node:util';
import {runInNewContext} from 'node:vm';
import Redis from 'ioredis';
import middleware, {config} from '../middleware.js';
import family from '../api/family.js';
import parent from '../api/parent.js';
import {authorized,makeTicket,matchesTicket,sessionCookie,ticketExpiry,viewerCookie,viewerRoom} from '../lib/access.js';
import {family as own} from '../build.mjs';

const origin='https://family.example.test';
// Whoever makes a preview of a link must not learn whose game it is. The words stand in the private files.
const secrets=[own().child].concat((existsSync('.env.work')&&parseEnv(readFileSync('.env.work','utf8')).PRIVATE_WORDS||'').split(',')).map(w=>w.trim().replace(/\*$/,'').toLowerCase()).filter(Boolean);
const fake='только-для-теста-01';
const path='/api/family';
const url=origin+path;
const headers={'Content-Type':'application/json', Origin:origin, 'x-real-ip':'192.0.2.42'};
const submit=(password=fake, options={})=>new Request(url,{
  method:'POST', headers, body:JSON.stringify({password}), ...options
});
const get=(resource,cookie)=>new Request(origin+resource,{headers:cookie?{cookie}:{}});
const pass = r=>assert.equal(r.headers.get('x-middleware-next'),'1');
function denied(r,status) {
  assert.equal(r.status,status);
  assert.equal(r.headers.has('set-cookie'),false);
  assert.equal(r.headers.has('x-middleware-next'),false);
  assert.match(r.headers.get('cache-control'),/no-store/);
}
async function checkGate() {
  assert.equal(config.runtime,'nodejs');
  assert.equal(config.matcher,undefined);
  for (const password of [undefined,'','short',' '.repeat(19),'😺'.repeat(8)]) {
    if (password===undefined) delete process.env.FAMILY_PASSWORD;
    else process.env.FAMILY_PASSWORD=password;
    denied(await middleware(get('/')),503);
    denied(await middleware(submit()),503);
    denied(await family.fetch(submit()),503);
    assert.equal(await authorized(null,password),false);
  }
  process.env.FAMILY_PASSWORD=fake;
  delete process.env.REDIS_URL;
  denied(await family.fetch(submit()),503);
  process.env.REDIS_URL='invalid';
  denied(await family.fetch(submit()),503);
  for (const resource of ['/','/index.html','/game.js','/api/duo','/api/yard','/icon.png','/fonts/some.woff2','/robots.txt','/new.file',
    '/parent.html','/parent.js','/parent.css','/api/parent']) {
    const r=await middleware(get(resource));
    denied(r,401);
    if (!['/','/index.html','/parent.html'].includes(resource)) assert.equal(await r.text(),'');
  }
  // The page of the grown up answers a stranger with the ordinary login, not with a line of its own.
  assert.equal(await (await middleware(get('/parent.html'))).text(),await (await middleware(get('/'))).text());
  for (const room of ['/api/duo','/api/yard']) denied(await middleware(new Request(origin+room,{headers:{upgrade:'websocket'}})),401);
  denied(await middleware(new Request(origin+'/game.js',{method:'HEAD'})),401);
  denied(await middleware(new Request(origin+'/api/other',{method:'POST'})),405);
  denied(await middleware(get(path)),405);
  pass(await middleware(submit()));
  console.log('Closed defaults, protected files and upgrade OK');
}

// A messenger gets a card and its picture, locked or not. Nobody gets the game that way.
async function checkCard() {
  const bot=(resource,agent='TelegramBot (like TwitterBot)',method='GET')=>new Request(origin+resource,{method,headers:{'user-agent':agent}});
  for (const password of [fake,undefined]) {
    if (password) process.env.FAMILY_PASSWORD=password; else delete process.env.FAMILY_PASSWORD;
    const status=password?401:503;
    for (const agent of ['TelegramBot (like TwitterBot)','WhatsApp/2.23','facebookexternalhit/1.1 Facebot Twitterbot/1.0']) {
      const r=await middleware(bot('/',agent)),html=await r.text();
      assert.equal(r.status,200);assert.match(html,/og:title" content="Лили дома"/);
      assert(html.includes('og:image" content="'+origin+'/og.jpg"'));
      assert(!/<script|game\.js|[a-f0-9]{32}/i.test(html));for (const w of secrets) assert(!html.toLowerCase().includes(w),'the preview says a private word');assert.equal(r.headers.has('set-cookie'),false);
      for (const resource of ['/game.js','/api/home','/api/duo','/api/yard','/style.css']) denied(await middleware(bot(resource,agent)),status);
    }
    pass(await middleware(get('/og.jpg')));
    denied(await middleware(bot('/og.jpg','TelegramBot','POST')),password?405:503);
    denied(await middleware(get('/')),status);
  }
  process.env.FAMILY_PASSWORD=fake;
  console.log('Card for messengers: a title and a picture, nothing of the game');
}

// The trial switch opens the game files of a Preview and nothing else, never Production.
async function checkTrial() {
  const stage=process.env.VERCEL_ENV;
  try {
    for (const [env,flag] of [['production','open'],['production','play'],[undefined,'open'],[undefined,'play'],['development','play'],['development','open'],['preview',undefined],['preview','1'],['preview','']]) {
      for (const [k,v] of [['VERCEL_ENV',env],['FAMILY_TRIAL',flag]]) if (v===undefined) delete process.env[k]; else process.env[k]=v;
      process.env.FAMILY_PASSWORD=fake;
      for (const resource of ['/','/game.js','/api/home','/api/duo','/api/yard']) denied(await middleware(get(resource)),401);
      delete process.env.FAMILY_PASSWORD;
      denied(await middleware(get('/')),503);
    }
    process.env.VERCEL_ENV='preview';process.env.FAMILY_TRIAL='open';process.env.FAMILY_ROOM='a'.repeat(32);
    for (const resource of ['/','/index.html','/game.js','/style.css','/races.css','/icon.png','/fonts/nunito-latin-900-normal.woff2']) {
      const r=await middleware(get(resource));pass(r);assert.match(r.headers.get('x-robots-tag'),/noindex/);
    }
    // The room of the family is never told, two players and the sign-in stay closed.
    assert.deepEqual(await (await middleware(get('/api/home'))).json(),{room:null});
    for (const resource of ['/api/duo','/api/yard','/api/other','/package.json','/lib/access.js','/.env','/api/family']) denied(await middleware(get(resource)),404);
    denied(await middleware(submit()),405);
    denied(await middleware(new Request('http://family.example.test/')),503);
    // With the network: a room of its own, not the one of the family, and still no sign-in.
    process.env.FAMILY_TRIAL='play';
    const {room:meeting}=await (await middleware(get('/api/home'))).json();
    assert.match(meeting,/^[a-f0-9]{32}$/);assert.notEqual(meeting,process.env.FAMILY_ROOM);
    for (const resource of ['/','/game.js','/api/duo','/api/yard']) pass(await middleware(get(resource)));
    for (const resource of ['/api/other','/package.json','/lib/access.js','/.env','/api/family']) denied(await middleware(get(resource)),404);
    denied(await middleware(submit()),405);
    process.env.FAMILY_TRIAL='open';
    // The picture of a trial may come from the share link of an earlier one, and from nowhere else.
    const picture=async()=>/og:image" content="([^"]*)"/.exec(await (await middleware(new Request(origin+'/',{headers:{'user-agent':'TelegramBot'}}))).text())[1];
    const shared='https://trial-1.vercel.app/og.jpg?_vercel_share='+'Ab1'.repeat(8),own=origin+'/og.jpg';
    for (const [value,seen] of [[shared,shared],[shared+'"><script>',own],['https://example.test/og.jpg?_vercel_share='+'a'.repeat(32),own],[shared.replace('og.jpg','game.js'),own],['',own],[undefined,own]]) {
      if (value===undefined) delete process.env.TRIAL_PICTURE; else process.env.TRIAL_PICTURE=value;
      assert.equal(await picture(),seen);
    }
    process.env.TRIAL_PICTURE=shared;process.env.VERCEL_ENV='production';
    assert.equal(await picture(),origin+'/og.jpg');
  } finally {
    delete process.env.FAMILY_TRIAL;delete process.env.FAMILY_ROOM;delete process.env.TRIAL_PICTURE;
    if (stage===undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV=stage;
    process.env.FAMILY_PASSWORD=fake;
  }
  console.log('Trial switch: Preview only, no family room, no duo');
}

async function checkPage() {
  const target='lili='+'2'.repeat(32);
  const code=await makeTicket(fake,target);
  assert.ok(await matchesTicket(code,fake));
  for(const t of [code.replace('lili','winter'),code+'a',target,null])assert(!await matchesTicket(t,fake));
  assert(!await matchesTicket(code,fake+'0'));
  const fragment='#duo='+'a'.repeat(32)+'&hide';
  const page=await middleware(get('/'+fragment));
  const html=await page.text();
  assert.equal(html.includes(fake),false);
  assert.doesNotMatch(html,/Лили|Винтер|[a-f0-9]{32}|<script[^>]+src=|document\.cookie/);
  const policy=page.headers.get('content-security-policy');
  assert.ok(policy.includes("default-src 'none'")&&policy.includes("frame-ancestors 'none'"));
  for(const tag of ['style','script']){
    const content=html.split('<'+tag+'>')[1].split('</'+tag+'>')[0];
    assert.ok(policy.includes("'sha256-"+createHash('sha256').update(content).digest('base64')+"'"));
  }
  let handler, reloads=0, payload;
  const button={},note={},input={value:fake,focus(){}};
  const form={addEventListener(type,callback){assert.equal(type,'submit');handler=callback}};
  const location={href:origin+'/'+fragment,hash:fragment,reload(){reloads++}};
  const document={querySelector:q=>q==='form'?form:button,getElementById:id=>id==='key'?input:note};
  const fetch=async (endpoint,init)=>{
    assert.equal(endpoint,path);
    assert.equal(init.method,'POST');
    assert.equal(init.credentials,'same-origin');
    assert.equal(init.redirect,'error');
    assert.equal(init.mode,'same-origin');
    assert.equal(init.referrerPolicy,'origin');
    payload=init.body;
    return {status:204};
  };
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  runInNewContext(script,{document,location,fetch});
  let prevented=false;
  handler({preventDefault(){prevented=true}});
  await delay(0);
  assert.ok(prevented);
  assert.equal(input.value,'');
  assert.equal(payload,JSON.stringify({password:fake}));
  assert.equal(location.href,origin+'/'+fragment);
  assert.equal(reloads,1);
  for (const ticket of [code,target+'.1900000000.'+'a'.repeat(32),fragment.slice(1)+'.1900000000.'+'b'.repeat(32),
    'watch='+'3'.repeat(32)+'.1900000000.'+'c'.repeat(32)]) {
    const loc={...location,pathname:'/',search:'',hash:'#'+ticket};
    const history={replaceState(_,title,url){loc.hash=new URL(url,origin).hash}};
    const before=reloads;
    runInNewContext(script,{document,location:loc,fetch,history});
    await delay(0);
    assert.equal(payload,JSON.stringify({ticket}));
    assert.equal(loc.hash,'#'+ticket.split('.')[0]);
    assert.equal(reloads,before+1);
    assert.equal(form.hidden,true);
  }
  // The yard link is a bookmark: after the login the address still has its signature.
  const yard='yard='+'5'.repeat(32), bookmark=await makeTicket(fake,yard);
  for (const ticket of [bookmark,yard+'.1900000000.'+'d'.repeat(32)]) {
    const loc={...location,pathname:'/',search:'',hash:'#'+ticket};
    const history={replaceState(){assert.fail('The yard link must not change')}};
    const before=reloads;
    payload=undefined;
    runInNewContext(script,{document,location:loc,fetch,history});
    await delay(0);
    assert.equal(payload,JSON.stringify({ticket}));
    assert.equal(loc.hash,'#'+ticket);
    assert.equal(reloads,before+1);
  }
  // Anything else after # is not sent anywhere and leaves the password form alone.
  for (const hash of [yard,bookmark+'0',bookmark.replace('yard','garden'),bookmark.replace('.','&hide.')]) {
    payload=undefined;form.hidden=false;
    runInNewContext(script,{document,location:{...location,pathname:'/',search:'',hash:'#'+hash},fetch,history:{}});
    await delay(0);
    assert.equal(payload,undefined);
    assert.equal(form.hidden,false);
  }
  console.log('Isolated form, CSP and invitation fragment OK');
}

async function checkApi(db) {
  const post={method:'POST',headers,body:JSON.stringify({password:fake})};
  for(const [request,status] of [
    [new Request(url),405],
    [new Request(url,{method:'OPTIONS'}),405],
    [new Request(url+'?register=1',post),404],
    [new Request(url+'/',post),404],
    [new Request(origin+'/api/register',post),404],
    [new Request('http://family.example.test'+path,post),403],
    [submit(fake,{headers:{'Content-Type':'application/json'}}),403],
    [submit(fake,{headers:{...headers,Origin:'https://other.example.test'}}),403],
    [submit(fake,{headers:{...headers,Origin:'null'}}),403],
    [submit(fake,{headers:{...headers,Host:'other.example.test'}}),403],
    [submit(fake,{headers:{...headers,'sec-fetch-site':'cross-site'}}),403],
    [submit(fake,{headers:{...headers,'Content-Type':'text/plain'}}),415],
    [submit(fake,{body:'[]'}),400],
    [submit(fake,{body:'{'}),400],
    [submit(fake,{body:JSON.stringify({password:fake,register:true})}),400],
    [submit(fake,{body:'{"password":42}'}),400],
    [submit(fake,{body:'a'.repeat(4097)}),413],
    [submit(fake,{headers:{...headers,'Content-Length':'6000'}}),413],
  ]) denied(await family.fetch(request),status);
  assert.equal(await db.dbsize(),0);
  denied(await family.fetch(submit('incorrect')),401);
  const response=await family.fetch(submit());
  assert.equal(response.status,204);
  assert.equal(await response.text(),'');
  const raw=response.headers.get('set-cookie');
  for(const item of ['HttpOnly','Secure','Max-Age=604800','SameSite=Lax','Path=/']) {
    assert.ok(raw.split('; ').includes(item));
  }
  assert.doesNotMatch(raw,/Domain=/i);
  const cookie=raw.split(';')[0];
  assert.match(cookie,/^__Host-family=v1\.\d+\.[a-f0-9]{64}$/);
  assert.ok(await authorized('other=ok; '+cookie+'; foo=bar',fake));
  denied(await middleware(get('/api/home')),401);
  process.env.FAMILY_ROOM='9'.repeat(32);
  const home=await middleware(get('/api/home',cookie));
  assert.match(home.headers.get('cache-control'),/no-store/);
  assert.deepEqual(await home.json(),{room:process.env.FAMILY_ROOM});
  delete process.env.FAMILY_ROOM;
  assert.deepEqual(await (await middleware(get('/api/home',cookie))).json(),{room:null});
  for(const bad of [null,'',cookie+'; '+cookie,'x'+cookie,cookie.slice(0,-1),
    cookie.slice(0,-1)+(cookie.endsWith('0')?'1':'0'),cookie.replace(/\d{10}/,t=>String(Number(t)-10))]) {
    assert.equal(await authorized(bad,fake),false);
  }
  assert.equal(await authorized(cookie,fake+'-rotated'),false);
  const now=Date.now;
  try {
    const expiry=Number(cookie.split('.')[1])*1000;
    Date.now=()=>expiry-1000;
    assert.ok(await authorized(cookie,fake));
    Date.now=()=>expiry;
    assert.equal(await authorized(cookie,fake),false);
  } finally {Date.now=now}
  for (const route of ['/','/index.html','/game.js','/api/duo','/api/yard','/icon.png']) {
    const r=await middleware(get(route,cookie));
    pass(r);
    assert.match(r.headers.get('cache-control'),/no-store/);
  }
  console.log('Strict POST, cookie flags, rotation, expiry and validation OK');

  const keys=await db.keys('*');
  assert.equal(keys.length,1);
  assert.match(keys[0],/^family:v1:[a-f0-9]{64}$/);
  assert.equal(await db.get(keys[0]),'2');
  const ttl=await db.ttl(keys[0]);
  assert.ok(ttl>570 && ttl<=600);
  const attempts=await Promise.all(Array.from({length:8},()=>family.fetch(submit('incorrect'))));
  assert.equal(attempts.filter(r=>r.status===401).length,6);
  assert.equal(attempts.filter(r=>r.status===429).length,2);
  await db.pexpire(keys[0],900);
  const busy=await family.fetch(submit(fake,{headers:{...headers,'x-forwarded-for':'192.0.2.55'}}));
  denied(busy,429);
  assert.equal(busy.headers.get('retry-after'),'1');
  const separate=await family.fetch(submit(fake,{headers:{...headers,'x-real-ip':'192.0.2.43'}}));
  assert.equal(separate.status,204);
  await delay(1000);
  assert.equal(await db.exists(keys[0]),0);
  assert.equal((await family.fetch(submit())).status,204);
  console.log('Concurrent limit, anonymous counters and automatic expiry OK');
}

async function checkInvites(db) {
  const savedNow=Date.now;
  let now=1900000000;
  Date.now=()=>1000*now;
  const call=(body,cookie,extra={})=>family.fetch(submit(fake,{
    body:JSON.stringify(body),headers:{...headers,'x-real-ip':'192.0.2.80',...(cookie?{cookie}:{}),...extra}
  }));
  const room='a'.repeat(32),invite='lili='+room;
  async function issue(target,cookie) {
    const r=await call({invite:target},cookie);
    assert.equal(r.status,200);
    assert.match(r.headers.get('content-type'),/^application\/json/);
    assert.match(r.headers.get('cache-control'),/no-store/);
    assert(!r.headers.has('set-cookie'));
    const body=await r.json();
    assert.deepEqual(Object.keys(body),['ticket']);
    assert.equal(body.ticket.split('.')[0],target);
    assert.match(body.ticket,/\.\d{10}\.[0-9a-f]{32}$/);
    assert.ok(await matchesTicket(body.ticket,fake));
    return body.ticket;
  }
  try {
    const root=await call({ticket:await makeTicket(fake,'winter='+room)});
    assert.equal(root.status,204);
    const raw=root.headers.get('set-cookie');
    assert.match(raw,/Max-Age=604800/);
    const cookie=raw.split(';')[0];
    const counts=async()=>Promise.all((await db.keys('*')).sort().map(k=>db.get(k)));
    const before=await counts();
    denied(await call({invite}),401);
    denied(await call({invite},cookie+'a'),401);
    denied(await call({invite},cookie,{Origin:'https://other.example.test'}),403);
    denied(await call({invite,password:fake},cookie),400);
    for(const target of [invite+'&hide',invite+'.123','winter=abc','dog='+room,'duo='+room+'&bad',null]){
      denied(await call({invite:target},cookie),400);
    }
    const ticket=await issue(invite,cookie),deadline=now+86400;
    assert.equal(Number(ticket.split('.')[1]),deadline);
    await issue('winter='+room,cookie);
    await issue('duo='+room,cookie);
    const hide=await issue('duo='+room+'&hide',cookie);
    assert.deepEqual(await counts(),before,'Issuing a ticket must not consume login attempts');
    assert(!await matchesTicket(ticket,fake+'-rotated'));
    for (const changed of [ticket.replace('lili','winter'),ticket.replace(room,'b'.repeat(32)),
      ticket.replace(String(deadline),String(deadline-1)),hide.replace('&hide','')]) {
      assert(!await matchesTicket(changed,fake));
    }
    denied(await call({ticket:ticket.replace('lili','winter')}),401);
    now=deadline-40;
    const login=await call({ticket});
    assert.equal(login.status,204);
    const session=login.headers.get('set-cookie');
    assert.match(session,/Max-Age=40;/);
    const guest=session.split(';')[0];
    assert.ok(await authorized(guest,fake));
    const chained=await issue('winter='+room,guest);
    assert.equal(Number(chained.split('.')[1]),deadline);
    now=deadline;
    denied(await call({ticket}),401);
    denied(await call({ticket:chained}),401);
    denied(await call({invite},guest),401);
    assert(!await authorized(guest,fake));
    assert.ok(await authorized(cookie,fake));
    console.log('Private waiting invites, role, room, mode, signature and session deadlines OK');
  } finally {Date.now=savedNow}
}

// The yard: a permanent link from those who know the password or have a permanent
// link, a link for the rest of the day from a guest. Nobody gets more than he had.
async function checkYard() {
  const savedNow=Date.now;
  let now=1900000000;
  Date.now=()=>1000*now;
  const target='yard='+'6'.repeat(32);
  const call=(body,cookie,ip='192.0.2.82')=>family.fetch(submit(fake,{
    body:JSON.stringify(body),headers:{...headers,'x-real-ip':ip,...(cookie?{cookie}:{})}
  }));
  const cookieOf=r=>r.headers.get('set-cookie').split(';')[0];
  const issue=async cookie=>{
    const r=await call({invite:target},cookie);
    assert.equal(r.status,200);
    const body=await r.json();
    assert.deepEqual(Object.keys(body),['ticket']);
    return body.ticket;
  };
  const permanent=/^yard=6{32}\.[0-9a-f]{32}$/, temporary=/^yard=6{32}\.(\d{10})\.[0-9a-f]{32}$/;
  try {
    denied(await call({invite:target}),401);
    const parent=cookieOf(await call({password:fake})), end=now+604800;
    const link=await issue(parent);
    assert.match(link,permanent);
    assert.equal(link,await makeTicket(fake,target));
    assert.equal(await ticketExpiry(link,fake),Infinity);
    denied(await call({invite:target+'&hide'},parent),400);
    denied(await call({invite:link},parent),400);
    for (const bad of [link.replace('yard','lili'),link.replace('6','7'),link+'0',target,
      link.slice(0,-1)+(link.endsWith('0')?'1':'0')]) {
      assert(!await matchesTicket(bad,fake));
      denied(await call({ticket:bad},null,'192.0.2.83'),401);
    }
    assert(!await matchesTicket(link,fake+'-rotated'));
    now+=100;
    // The link opens a full session, and that one may hand the same link on.
    const login=await call({ticket:link});
    assert.equal(login.status,204);
    assert.match(login.headers.get('set-cookie'),/^__Host-family=.*Max-Age=604800;/);
    assert.equal(await issue(cookieOf(login)),link);
    // Near the end of a session a parent looks like a guest and gets the short form.
    now=end-86400-61;
    assert.match(await issue(parent),permanent);
    now++;
    const short=await issue(parent);
    assert.equal(Number(temporary.exec(short)[1]),now+86400);
    assert.equal(await ticketExpiry(short,fake),now+86400);
    now+=1000;
    const guest=await call({ticket:short});
    assert.equal(guest.status,204);
    assert.match(guest.headers.get('set-cookie'),/^__Host-family=.*Max-Age=85400;/);
    const next=await issue(cookieOf(guest));
    assert.equal(temporary.exec(next)[1],temporary.exec(short)[1],'a guest passes on only what is left of his day');
    pass(await middleware(get('/api/yard',cookieOf(guest))));
    now=Number(temporary.exec(short)[1]);
    denied(await call({ticket:short}),401);
    denied(await call({ticket:next}),401);
    denied(await middleware(get('/api/yard',cookieOf(guest))),401);
    assert.ok(await matchesTicket(link,fake));
    console.log('Yard links: permanent for the family, the rest of the day for a guest');
  } finally {Date.now=savedNow}
}

async function checkViewers() {
  const savedNow=Date.now;
  let now=1900000000;
  Date.now=()=>1000*now;
  const room='7'.repeat(32),invite='watch='+room;
  const call=(body,cookie)=>family.fetch(submit(fake,{
    body:JSON.stringify(body),headers:{...headers,'x-real-ip':'192.0.2.81',...(cookie?{cookie}:{})}
  }));
  const cookieOf=r=>r.headers.get('set-cookie').split(';')[0];
  try {
    process.env.FAMILY_ROOM='8'.repeat(32);
    const host=cookieOf(await call({password:fake}));
    await assert.rejects(makeTicket(fake,invite),'no permanent viewer tickets');
    denied(await call({invite}),401);
    denied(await call({invite:invite+'&hide'},host),400);
    const r=await call({invite},host);
    assert.equal(r.status,200);
    const {ticket}=await r.json();
    const deadline=now+86400;
    assert(ticket.startsWith(invite+'.'+deadline+'.'));
    for(const altered of [ticket.replace('watch','lili'),ticket.replace(room,'4'.repeat(32)),
      ticket.replace(String(deadline),String(deadline-1))])denied(await call({ticket:altered}),401);

    now+=30;
    const login=await call({ticket},host);
    assert.equal(login.status,204);
    const raw=login.headers.get('set-cookie'), viewer=cookieOf(login);
    assert(raw.startsWith('__Host-viewer=')&&!raw.includes('__Host-family'));
    for (const item of ['HttpOnly','Secure','Max-Age=86370','SameSite=Lax','Path=/'])assert(raw.split('; ').includes(item));
    assert(!raw.includes(room)&&!raw.includes(ticket)&&!raw.includes('Domain='));
    assert(!await authorized(viewer,fake));
    assert(await viewerRoom(viewer,fake)===room);
    assert(await viewerRoom(viewer,fake+'-rotated')===null);
    for(const bad of [null,host,viewer+'; '+viewer,'x'+viewer,viewer.slice(0,-1),
      viewer.slice(0,-1)+(viewer.endsWith('0')?'1':'0'),viewer.replace(String(deadline),String(deadline-1))]){
      assert(await viewerRoom(bad,fake)===null);
    }
    for(const target of [invite,'winter='+room,'lili='+room,'duo='+room,'yard='+room]){
      denied(await call({invite:target},viewer),401);
    }
    for(const resource of ['/','/index.html','/game.js?v=3','/icon.png','/style.css','/races.css',
      '/fonts/nunito-cyrillic-900-normal.woff2','/fonts/nunito-latin-900-normal.woff2','/api/duo']){
      pass(await middleware(get(resource,viewer)));
    }
    denied(await middleware(get('/api/other',viewer)),401);
    denied(await middleware(get('/api/yard',viewer)),401);
    denied(await middleware(get('/other.js',viewer)),401);
    const home=await middleware(get('/api/home',viewer));
    assert.match(home.headers.get('cache-control'),/no-store/);
    for(const value of home.headers.values())assert(!value.includes(room)&&!value.includes(viewer));
    assert.deepEqual(await home.json(),{room,viewer:true});
    const both=viewer+'; '+host;
    assert(await authorized(both,fake));
    assert.deepEqual(await (await middleware(get('/api/home',both))).json(),{room:process.env.FAMILY_ROOM});
    now=deadline;
    assert(await viewerRoom(viewer,fake)===null);
    denied(await middleware(get('/api/home',viewer)),401);
    denied(await middleware(get('/api/duo',viewer)),401);
    denied(await call({ticket}),401);
    assert(await authorized(both,fake));
    console.log('Room-only viewer sessions, invitation restrictions, coexistence and expiry OK');
  } finally {
    Date.now=savedNow;
    delete process.env.FAMILY_ROOM;
  }
}

// The settings of the grown up may be posted, by the family and from its own page only. What the function
// itself does with them: tests/parent.mjs.
async function checkParent() {
  process.env.FAMILY_PASSWORD=fake;
  const cookie=(await sessionCookie(fake)).split(';')[0], address=origin+'/api/parent';
  const post=(more={},to=address,body='{"enter":"0000"}')=>new Request(to,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,...more},body});
  for (const resource of ['/parent.html','/parent.js','/parent.css','/api/parent']) pass(await middleware(get(resource,cookie)));
  pass(await middleware(post({cookie})));
  denied(await middleware(post()),401);
  denied(await middleware(post({cookie:'__Host-family=v1.9999999999.'+'0'.repeat(64)})),401);
  denied(await middleware(post({cookie,Origin:'https://evil.example.test'})),403);
  denied(await middleware(post({cookie,'sec-fetch-site':'cross-site'})),403);
  denied(await middleware(post({cookie,'Content-Type':'text/plain'})),415);
  denied(await middleware(post({cookie},address+'?code=0000')),404);
  for (const method of ['PUT','DELETE']) denied(await middleware(new Request(address,{method,headers:{cookie}})),405);
  for (const to of ['/parent.html','/api/yard','/api/home']) denied(await middleware(post({cookie},origin+to)),405);
  // A spectator holds a cookie too. It opens the game, not this.
  const viewer=(await viewerCookie(fake,'c'.repeat(32))).split(';')[0];
  pass(await middleware(get('/game.js',viewer)));
  for (const resource of ['/parent.html','/parent.js','/parent.css','/api/parent']) denied(await middleware(get(resource,viewer)),401);
  denied(await middleware(post({cookie:viewer})),401);
  // The function does not rely on the gate, and says nothing about a base it cannot reach.
  for (const cookies of ['',viewer]) denied(await parent.fetch(post({cookie:cookies})),401);
  denied(await parent.fetch(post({cookie})),503);
  // An open trial knows no family: neither page nor settings.
  Object.assign(process.env,{VERCEL_ENV:'preview',FAMILY_TRIAL:'play'});
  try {
    for (const resource of ['/parent.html','/parent.js','/api/parent']) denied(await middleware(get(resource)),404);
    denied(await middleware(post()),405);
  } finally { delete process.env.VERCEL_ENV; delete process.env.FAMILY_TRIAL; }
  console.log('Page of the grown up: family only, no viewer, no trial OK');
}

async function run() {
  delete process.env.REDIS_URL;
  await checkGate();
  await checkCard();
  await checkTrial();
  await checkPage();
  await checkParent();
  const probe=createServer();
  probe.listen(0,'127.0.0.1');
  await once(probe,'listening');
  const {port}=probe.address();
  await new Promise(resolve=>probe.close(resolve));
  const dir=await mkdtemp(join(tmpdir(),'family-redis-'));
  const child=spawn('redis-server',['--port',String(port),'--bind','127.0.0.1','--protected-mode','yes',
    '--dir',dir,'--save','','--appendonly','no','--daemonize','no'],
    {env:{PATH:process.env.PATH},stdio:['ignore','pipe','ignore']});
  const stopped=once(child,'close');
  let db;
  try {
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Test Redis failed to start')),5000);
      child.once('error',reject);
      child.once('exit',()=>{clearTimeout(timer);reject(new Error('Test Redis exited'))});
      child.stdout.on('data',chunk=>{
        if(/ready to accept connections/i.test(String(chunk))) {clearTimeout(timer);resolve()}
      });
    });
    process.env.REDIS_URL='redis://127.0.0.1:'+port;
    db=new Redis(process.env.REDIS_URL,{retryStrategy:()=>null});
    await checkApi(db);
    await checkInvites(db);
    await checkYard();
    await checkViewers();
  } finally {
    db?.disconnect();
    child.kill('SIGTERM');
    await stopped;
    await rm(dir,{force:true,recursive:true});
  }
  denied(await family.fetch(submit()),503);
  console.log('Redis outage prevents new sessions');
}

await run();
