// The sketchbook theatre in isolation. No accounts, network or live artwork.
// ENGINE=webkit SHOTS=/folder node tests/art-magic.cjs
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),esbuild=require('esbuild');
const root=path.join(__dirname,'..'),{webkit,chromium}=require('./browser.cjs');
const bundle=esbuild.buildSync({entryPoints:[path.join(root,'src/home/art-magic.js')],bundle:true,write:false,format:'iife',target:'safari11',globalName:'Magic'}).outputFiles[0].text;
const shots=process.env.SHOTS;
(async()=>{
  // With the cinema locked, the album supplies its own optics. A rug show and
  // the real projector still take precedence when another player takes either.
  const {makePaint}=await import('../src/home/paint.js');
  const slide={version:1},w={me:()=>'girl',artPicture:()=>slide};
  const {book}=makePaint({w,tell(){},emit(){}});
  assert.equal(w.picture(),slide);assert(!w.albumOnWall());
  book.n.mode=1;book.n.wall=true;assert(w.albumOnWall());assert.equal(w.picture(),book.n);
  w.projectorTaken=()=>true;assert.equal(w.picture(),null);
  book.n.wall=false;assert.equal(w.picture(),null);w.projectorTaken=()=>false;assert.equal(w.picture(),slide);
  const browser=await (process.env.ENGINE==='chromium'?chromium:webkit).launch(),errors=[];
  try{
    const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(6500);
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',route=>{
      const pathname=new URL(route.request().url()).pathname;
      if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><button id="start">Начать</button>'});
      if(pathname==='/style.css'||/^\/fonts\/[a-z0-9-]+\.woff2$/.test(pathname))
        return route.fulfill({body:fs.readFileSync(path.join(root,'public',pathname)),contentType:pathname==='/style.css'?'text/css':'font/woff2'});
      return route.fulfill({status:404})
    });
    const load=async mode=>{
      await p.goto('https://art.example.test/');await p.addScriptTag({content:bundle});await p.evaluate(setup,mode)
    };
    function setup(mode){
      const items=[];
      for(let i=0;i<12;i++){
        const lines=[];
        for(let n=0;n<5;n++){
          const l=[0,0,n,32];
          for(let t=0;t<=80;t++){
            const a=t*Math.PI/80,r=294-n*45;
            l.push(480+Math.round(r*Math.cos(a)),480-Math.round(r*Math.sin(a)),50)
          }
          lines.push(l)
        }
        if(!i)lines.push([0,4,1,46,320,540,100,640,540,100]);
        items.push({id:'page'+i,lines})
      }
      function draw(c,item,{paper,secret,limit=Infinity}){
        c.save();c.clearRect(0,0,c.canvas.width,c.canvas.height);
        c.scale(c.canvas.width/960,c.canvas.height/720);
        if(paper){c.fillStyle='#fffcf2';c.fillRect(0,0,960,720)}
        for(const line of item.lines){
          if(!secret&&line[1]===4)continue;
          c.strokeStyle=['#f76078','#f9a53a','#ffd958','#40c8aa','#5e94ee'][(line[2]+items.findIndex(p=>p.id===item.id))%5];
          c.lineWidth=line[3];c.lineCap='round';c.beginPath();
          for(let j=4;j<line.length&&limit-->0;j+=3)c.lineTo(line[j],line[j+1]);
          c.stroke()
        }
        c.restore()
      }
      window.closedMagic=0;window.cheers=0;
      window.projecting=null;window.releases=0;window.busyLamp=false;
      function project(slide){
        if(!slide){window.releases++;window.projecting=null;return true}
        if(window.busyLamp)return false;
        window.projecting=slide;return true
      }
      window.showMagic=(mode='watch',i=0)=>{window.magic=Magic.openMagic({item:items[i],items,mode,draw,project,play:id=>{if(id==='found')window.cheers++},close:()=>window.closedMagic++})};
      document.getElementById('start').focus();
      showMagic(mode)
    }
    await load('watch');
    const tap=key=>p.tap('#art-magic [data-magic="'+key+'"]');
    const shot=name=>shots&&p.screenshot({path:shots+'/magic-'+name+'.png'});
    const board=p.locator('#art-magic .sheet>canvas');
    async function dot(x,y){
      const b=await board.boundingBox();await p.touchscreen.tap(b.x+x*b.width/960,b.y+y*b.height/720)
    }
    async function fit(){
      const bad=await p.evaluate(()=>{
        const misses=[];
        for(const b of document.querySelectorAll('#art-magic button,#art-magic .sheet,#art-magic input')){
          if(!b.getClientRects().length)continue;
          const r=b.getBoundingClientRect(),hot=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
          if(r.x<0||r.y<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.width<42||r.height<42||!b.contains(hot))
            misses.push((b.getAttribute('aria-label')||b.tagName)+' '+[r.x,r.y,r.width,r.height].map(Math.round).join(','))
        }
        return misses
      });
      assert.deepEqual(bad,[],JSON.stringify(p.viewportSize())+' '+bad.join(' | '))
    }
    await fit();
    await p.waitForSelector('[aria-label="Дальше"]');await shot('guess');await tap('play');await tap('play');
    await tap('secret');await fit();await dot(480,540);await tap('radius');await shot('secret');
    const pixel=(x,y)=>board.evaluate((b,[x,y])=>Array.from(b.getContext('2d').getImageData(x,y,1,1).data),[x,y]);
    assert.deepEqual(await pixel(480,540),[249,165,58,255]);
    await tap('puppet');await fit();await shot('theatre');await dot(766,297);await dot(70,655);
    await p.waitForFunction(()=>cheers===1);await tap('swap');await tap('jump');await p.waitForFunction(()=>cheers===2);
    await tap('gift');await fit();await shot('gift');await tap('open');await p.waitForSelector('[aria-label="Закрыть конверт"]');
    await tap('book');await fit();
    await p.evaluate(()=>window.busyLamp=true);await tap('project');
    assert(!await p.isVisible('[data-magic=return]'));assert.equal(await p.evaluate(()=>releases),0);
    await p.evaluate(()=>window.busyLamp=false);await tap('project');
    await p.waitForFunction(()=>projecting&&projecting.version>1);
    assert.equal(await p.locator('#art-magic button:visible').count(),1);
    await tap('return');assert.equal(await p.evaluate(()=>releases),1);
    await tap('project');await p.evaluate(()=>window.dispatchEvent(new Event('orientationchange')));
    assert.equal(await p.evaluate(()=>releases),2);
    await tap('project');await p.evaluate(()=>window.busyLamp=true);
    await p.waitForFunction(()=>releases===3&&!projecting);
    await p.evaluate(()=>window.busyLamp=false);await tap('project');await p.keyboard.press('Escape');
    assert.equal(await p.evaluate(()=>releases),4);
    await tap('add');await fit();await shot('picker');
    await tap('later');await p.tap('[data-pick="11"]');
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lili.3d.art-book')));
    const ids=await read();assert(ids.includes('page11'));const startAt=ids.indexOf('page0')+1;
    await tap('back');await tap('next');await tap('movie');await p.waitForTimeout(460);await tap('movie');await tap('pace');
    await p.keyboard.press('Escape');assert.equal(await p.locator('#art-magic').count(),0);
    await p.evaluate(()=>magic.close());
    assert.equal(await p.evaluate(()=>closedMagic),1);
    await load('book');assert.deepEqual(await read(),ids);
    assert.equal(await p.textContent('.magic-number'),startAt+' / 9');await tap('take');assert.equal((await read()).length,8);
    for(const [width,height] of [[390,844],[667,375],[320,568],[568,320],[820,720]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(110);
      for(const key of ['watch','secret','puppet','gift','book','add']){
        await tap(key);await fit();
        if(width===390&&(key==='puppet'||key==='book'))await shot('small-'+key)
      }
      await p.keyboard.press('Escape');assert.equal(await p.locator('.patches').count(),0)
    }
    await tap('close');await p.evaluate(()=>showMagic('secret',1));await dot(766,297);
    await p.waitForFunction(()=>cheers===1);
    await tap('close');assert.equal(await p.evaluate(()=>closedMagic),2);
    assert.deepEqual(errors,[]);console.log('PASS · replay, a hidden mark, puppet jumps, opening a gift, book, film, projector priority and cleanup')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
