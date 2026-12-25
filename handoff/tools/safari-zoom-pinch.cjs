// pinch.cjs PORT: a real two-finger pinch in Chromium that may zoom the page as Safari does (Safari ignores user-scalable=no,
// so it is taken out of the page here). For every place: pinch out there, then try to pinch back on the canvas and on the place itself.
const {chromium}=require('../../tests/browser.cjs');const port=process.argv[2]||4423,only=process.argv[3]||'';
const base='http://127.0.0.1:'+port+'/';setTimeout(()=>{console.log('GUARD');process.exit(2)},100000);
(async()=>{const b=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
 async function page(url){const c=await b.newContext({viewport:{width:1024,height:768},isMobile:true,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
  await p.route(u=>u.pathname==='/',async r=>{const a=await r.fetch();r.fulfill({response:a,body:(await a.text()).replace(',maximum-scale=1,user-scalable=no','')})});
  await p.goto(base+url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden,null,{timeout:40000});await p.waitForTimeout(500);const cdp=await c.newCDPSession(p);
  p.pinch=async(x,y,f)=>{await cdp.send('Input.synthesizePinchGesture',{x:Math.round(x),y:Math.round(y),scaleFactor:f,relativeSpeed:900,gestureSourceType:'touch'});await p.waitForTimeout(150);return +(await p.evaluate(()=>visualViewport.scale)).toFixed(2)};return p}
 async function place(name,p,sel,n=0){const r=await p.evaluate(([s,n])=>{const e=document.querySelectorAll(s)[n];if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,ta:getComputedStyle(e).touchAction}},[sel,n]);
  if(!r||!r.w){console.log(name,'NOT SEEN',sel);return}const a=await p.pinch(r.x,r.y,2.2);let back='';if(a>1.02){const c=await p.pinch(300,560,.4),d=c>1.02?await p.pinch(500,380,.4):c;back=' then a pinch back: '+c+' / '+d}
  console.log((a>1.02?'ZOOMS ':'steady')+' '+name+' '+r.ta+' ('+Math.round(r.w)+'x'+Math.round(r.h)+') scale '+a+back);return a}
 const jobs={
  async home(){const p=await page('?room=playroom');await place('home canvas',p,'#world');await place('home button',p,'#woof');await place('home stick',p,'#stick');await p.tap('#map-button').catch(()=>{});await p.waitForTimeout(500);await place('home map, a room',p,'#map-view .target');await p.context().close()},
  async yard(){const p=await page('?yard=1&season=summer');await p.waitForTimeout(5000);await place('yard canvas',p,'#world');await place('yard button',p,'#woof');await p.tap('#map-button').catch(()=>{});await p.waitForTimeout(700);await place('yard map, a place',p,'.yard-map .ym-target');await p.context().close()},
  async lobby(){const p=await page('');if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');await p.waitForTimeout(600);await place('lobby, a hero',p,'.lobby-seat');if(await p.locator('#lobby-ask').isHidden())await p.tap('#lobby-me');await p.waitForTimeout(400);await place('lobby, name field',p,'#lobby-name');await p.context().close()},
  async menu(){const p=await page('');await p.evaluate(()=>{const x=document.querySelector('#lobby .round,#lobby-close');if(x)x.click()});await p.waitForTimeout(300);await place('menu, start',p,'#start');await p.context().close()}};
 await Promise.all(Object.keys(jobs).filter(k=>!only||k===only).map(k=>jobs[k]().catch(e=>console.log('FAIL',k,e.message.split('\n')[0]))));await b.close();process.exit()})();
