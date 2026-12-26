// An old tablet as far as a computer can play one: WebKit with WebGL 1, two cores and without the methods that came after Safari 11.
// Yard in both seasons and the flat: they open, nothing goes wrong, and no two materials share a key with different shaders: three
// would draw both with the first one, and a child of the yard lay in rags all over the snow. A debug build; BASE, SHOTS=/folder.
const assert=require('node:assert/strict'),{webkit}=require('./browser.cjs'),base=process.env.BASE||'http://127.0.0.1:4175/';
const late=[['Array.prototype',['at','flat','flatMap','findLast','findLastIndex','toSorted','toReversed','toSpliced']],['String.prototype',['at','replaceAll','matchAll','trimStart','trimEnd']],['Object',['fromEntries','hasOwn']],['Promise',['allSettled','any']],['Promise.prototype',['finally']],
  ['Element.prototype',['replaceChildren','toggleAttribute','animate']],['window',['structuredClone','queueMicrotask','ResizeObserver','IntersectionObserver','WebGL2RenderingContext','OffscreenCanvas','createImageBitmap','BigInt']]];
(async()=>{
  const T=await import('three'),lib={},b=await webkit.launch();for(const [t,k] of [['MeshLambertMaterial','lambert'],['MeshBasicMaterial','basic'],['MeshStandardMaterial','standard'],['PointsMaterial','points']])lib[t]=[T.ShaderLib[k].vertexShader,T.ShaderLib[k].fragmentShader];
  try{
    for(const [name,q,width,height] of [['winter','?yard=1&season=winter',1024,768],['summer','?yard=1&season=summer&who=cat',390,844],['flat','?room=kitchen',844,390]]){
      const c=await b.newContext({viewport:{width,height},hasTouch:true}),p=await c.newPage(),bad=[];p.setDefaultTimeout(+process.env.LIMIT||120000);
      p.on('pageerror',e=>bad.push(e.message));p.on('console',m=>{if(m.type()==='error')bad.push(m.text().slice(0,300))});
      await p.addInitScript(late=>{for(const [o,l] of late){const q=o.split('.').reduce((a,k)=>a[k],window);for(const n of l)try{delete q[n]}catch(e){}}
        const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...a){return kind==='webgl2'?null:get.call(this,kind,...a)};Object.defineProperty(navigator,'hardwareConcurrency',{value:2})},late);
      await p.goto(base+q);await p.waitForFunction(yard=>window.liliTest&&document.getElementById('loading').hidden&&(!yard||document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')),/yard/.test(q));
      await p.keyboard.down('KeyW');await p.waitForTimeout(2500);await p.keyboard.up('KeyW');
      if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/old-tablet-'+name+'.jpg',type:'jpeg',quality:80});
      const r=await p.evaluate(async lib=>{
        const R=liliTest.world.renderer,draw=R.render,by=new Map(),same=[];let scene;await new Promise(done=>{R.render=function(s,c){scene=s;draw.call(R,s,c);R.render=draw;done()}});
        scene.traverse(m=>{for(const q of [].concat(m.material||[])){const l=lib[q.type];if(!l)continue;
          const s={vertexShader:l[0],fragmentShader:l[1],uniforms:{},defines:{}};q.onBeforeCompile(s,R);const k=q.type+q.customProgramCacheKey(),v=s.vertexShader+s.fragmentShader;if(!by.has(k))by.set(k,new Map());if(!by.get(k).has(v))by.get(k).set(v,m.name||m.parent&&m.parent.name||m.type)}});
        by.forEach(g=>{if(g.size>1)same.push([...g.values()].join(' and '))});return {gl2:R.capabilities.isWebGL2,same,keys:by.size}},lib);
      assert(!r.gl2,'that was WebGL 2');assert.deepEqual(r.same,[],name+': one key, two shaders. Give the material a customProgramCacheKey');assert.deepEqual(bad,[],name);
      console.log('ok '+name+', '+r.keys+' kinds of shaders');await c.close()
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
