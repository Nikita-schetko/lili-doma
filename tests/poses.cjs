// A contact sheet of the poses for games with things, see src/yard/poses.js and docs-parts/poses.md.
// No game and no server: a small page with the models and a few sticks where a saddle or a rung is.
//   node tests/poses.cjs FOLDER [girl|girl-winter|dog|cat|red] [name of one pose, large]
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {chromium}=require('./browser.cjs'),{buildSync}=require('esbuild');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||path.join(root,'preview')),only=process.argv[3]||'',one=process.argv[4]||'';
const page=`
import * as T from 'three';
import {makeWalker} from './src/yard/walker.js';
import {makeLili} from './src/lili.js';
import {makeWinter} from './src/winter.js';
import {makeGinger} from './src/yard/ginger.js';
import {plain} from './src/yard/antics.js';
import * as P from './src/yard/poses.js';
const canvas=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
const scene=new T.Scene();scene.background=new T.Color(0xbfe0ea);
const sun=new T.DirectionalLight(0xfff0dc,1.9),fill=new T.DirectionalLight(0xfffaff,.8);sun.position.set(-3,6,4);fill.position.set(4,2,3);
scene.add(new T.HemisphereLight(0xfffcf7,0xd9e8c4,1.9),sun,fill);
const floor=new T.Mesh(new T.PlaneGeometry(9,9),new T.MeshLambertMaterial({color:0x9fcb7c}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const props=new T.Group();scene.add(props);const wood=new T.MeshLambertMaterial({color:0xc9874b}),steel=new T.MeshLambertMaterial({color:0xe2574c});
const stick=(a,b,r=.014,m=steel)=>{const d=new T.Vector3().subVectors(b,a),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),10),m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());props.add(o)};
const V=(x,y,z)=>new T.Vector3(x,y,z),bar=(y,z,w=.32,r)=>stick(V(-w,y,z),V(w,y,z),r),box=(w,h,d,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),wood);o.position.set(x,y,z);props.add(o)};
const seat=(y,z=0,w=.32,d=.26)=>box(w,.03,d,0,y-.015,z);
// name, what it writes, the things, more of the pose, how long, what else changes in time
const girl={
  stand:{},
  'chair .34':{f:f=>P.sit(f,{seat:.34}),p:()=>{seat(.34);box(.32,.32,.03,0,.5,-.16)}},
  'high chair .52':{f:f=>P.sit(f,{seat:.52,loose:1}),p:()=>seat(.52)},
  'sledge .10':{f:f=>P.sledge(f),p:()=>{seat(.10,.16,.34,.95);bar(.34,.34,.16)}},
  'desk':{f:f=>P.hands(P.sit(f,{seat:.34,lean:.12}),.12,.60,.27,0)&&Object.assign(f,{hx:.25}),p:()=>{seat(.34);box(.7,.025,.4,0,.575,.40)}},
  'cycle 0':{f:f=>P.cycle(f,{turn:0}),p:()=>cycle(0)},
  'cycle 90':{f:f=>P.cycle(f,{turn:1.57}),p:()=>cycle(1.57)},
  'cycle 180 whee':{f:f=>{P.cycle(f,{turn:3.14});f.whee=1},p:()=>cycle(3.14)},
  'swing back':{f:f=>P.swing(f,{pump:1}),p:swing},
  'swing in':{f:f=>P.swing(f,{pump:-1}),p:swing},
  hang:{f:f=>P.hang(f,{y:1.55}),p:()=>bar(1.55,0)},
  'monkey .12':{f:f=>P.monkey(f,{y:1.55,way:.12}),p:()=>{for(let i=-2;i<4;i++)bar(1.55,i*.3-.12)}},
  'monkey .30':{f:f=>P.monkey(f,{y:1.55,way:.30}),p:()=>{for(let i=-2;i<4;i++)bar(1.55,i*.3)}},
  'climb .60':{f:f=>P.climb(f,{way:.60}),p:()=>rungs(.60)},
  'climb .66':{f:f=>P.climb(f,{way:.66}),p:()=>rungs(.66)},
  'toss chest':{f:f=>P.toss(f,{t:0}),p:()=>ball(0)},
  'toss high':{f:f=>P.toss(f,{t:.4}),p:()=>ball(.4)},
  'toss away':{f:f=>P.toss(f,{t:.62}),p:()=>ball(.62)},
  kick:{f:f=>P.feet(f,.06,0,.045)&&Object.assign(f,{vy:.22,vz:.46,toe:-.25}),p:()=>{const o=new T.Mesh(new T.SphereGeometry(.11,20,14),steel);o.position.set(.06,.28,.62);props.add(o)}},
  yawn:{f:f=>{f.yawn=1}},
  whee:{f:f=>{f.whee=1}},
  'whee shut':{f:f=>{f.whee=1;f.shut=1}}
};
function cycle(a){seat(.50,-.01,.12,.2);bar(.78,.36,.2);stick(V(0,.21,.13),V(0,.49,0));stick(V(0,.21,.13),V(0,.78,.36));const c=.085;stick(V(-.12,.21+c*Math.cos(a),.13+c*Math.sin(a)),V(-.03,.21+c*Math.cos(a),.13+c*Math.sin(a)),.012,wood);stick(V(.03,.21-c*Math.cos(a),.13-c*Math.sin(a)),V(.12,.21-c*Math.cos(a),.13-c*Math.sin(a)),.012,wood)}
function swing(){seat(.40,0,.4,.17);for(const s of [-1,1])stick(V(s*.19,.4,0),V(s*.19,1.7,.05),.009)}
function rungs(w){for(let i=0;i<9;i++){const y=i*.24-w;if(y>-.7)bar(y,.27,.24)}for(const s of [-1,1])stick(V(s*.24,-.6,.27),V(s*.24,1.5,.27))}
function ball(t){const f={};P.toss(f,{t});const o=new T.Mesh(new T.SphereGeometry(.11,20,14),steel);o.position.set(f.ball.x,f.ball.y,f.ball.z+(t>.6?.04:0));props.add(o)}
const post=s=>()=>stick(V(s*.44,0,-.24),V(s*.44,.9,-.24),.035,wood);
const pet={
  stand:{},
  'hike 1':{f:f=>{f.hike=1},p:post(1)},'hike -1':{f:f=>{f.hike=-1},p:post(-1)},'hike .5':{f:f=>{f.hike=.5},p:post(1)},
  'groom right .8':{f:f=>{f.groom=1;f.groomAt=.8}},'groom right .95':{f:f=>{f.groom=1;f.groomAt=.95}},'groom left .8':{f:f=>{f.groom=1;f.groomSide=1;f.groomAt=.8}},
  'groom ear 1.9':{f:f=>{f.groom=1;f.groomAt=1.9}},'groom ear 2.3':{f:f=>{f.groom=1;f.groomAt=2.2}},
  'pull stand':{f:f=>{f.pull=1}},'pull walk':{f:f=>{f.pull=1},speed:.5},'pull gallop':{f:f=>{f.pull=1},speed:1,run:3.4},'pull gallop 2':{f:f=>{f.pull=1},speed:1,run:3.4,t:1.13},'gallop':{f:f=>{f.wind=.01},speed:1,run:3.4},
  yawn:{f:f=>{f.yawn=1}},whee:{f:f=>{f.whee=1}},'yawn sit':{f:f=>{f.yawn=1;f.sit=1}}
};
const models={};
function model(k){return models[k]||(models[k]=k==='girl'?makeWalker('summer'):k==='girl-winter'?makeWalker('winter'):k==='dog'?makeLili():k==='red'?makeGinger():makeWinter())}
window.sheet=(who,one)=>{
  const kid=who.startsWith('girl'),set=kid?girl:pet,names=Object.keys(set).filter(n=>!one||n===one),m=model(who),W=one?640:200,H=one?640:kid?270:200,cols=one?2:8,rows=Math.ceil(names.length*2/cols);
  for(const k in models)models[k].root.parent&&scene.remove(models[k].root);scene.add(m.root);
  renderer.setPixelRatio(1);renderer.setSize(W*cols,H*rows,false);renderer.setScissorTest(true);
  document.querySelectorAll('b').forEach(b=>b.remove());
  names.forEach((name,i)=>{
    const q=set[name],f=Object.assign({},plain,{k:1});props.clear();if(q.f)q.f(f);if(q.p)q.p();
    const step=()=>kid?m.update(1/30,{speed:q.speed||0,fun:q.f?f:undefined}):who==='dog'?m.update(1/30,q.speed||0,false,0,false,false,0,0,{run:q.run||0,fun:q.f?f:undefined}):m.update(1/30,q.speed||0,false,0,{run:q.run||0,fun:q.f?f:undefined});
    // From a stand, as softly as a game does it: thrown into a pose her hair would still fly about.
    if(q.f){f.k=0;for(let t=0;t<.3;t+=1/30)step()}
    for(let t=0;t<(q.t||1);t+=1/30){f.k=Math.min(1,t/.35);step()}f.k=1;step();
    [0,1].forEach(v=>{
      const n=i*2+v,x=n%cols*W,y=(rows-1-Math.floor(n/cols))*H,c=new T.PerspectiveCamera(kid?30:26,W/H,.05,60),a=v?1.45:.42,d=kid?3.15:2.6,h=kid?.82:.42;
      c.position.set(Math.sin(a)*d,h+(v?.12:.45),Math.cos(a)*d);c.lookAt(0,h,kid?.08:0);
      renderer.setViewport(x,y,W,H);renderer.setScissor(x,y,W,H);renderer.render(scene,c);
      if(!v){const b=document.createElement('b');b.textContent=name;b.style.cssText='position:absolute;font:13px sans-serif;left:'+(x+4)+'px;top:'+((rows-1)*H-y+2)+'px';document.body.appendChild(b)}
    })
  });
  return [W*cols,H*rows]
};
window.ready=true;`;
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'poses-'));
  buildSync({stdin:{contents:page,resolveDir:root},bundle:true,outfile:path.join(dir,'lab.js'),loader:{'.ulaw':'binary'},define:{DEBUG:'true',FAMILY:'{"child":"","houses":{}}'},nodePaths:[path.join(root,'node_modules')],logLevel:'error'});
  fs.writeFileSync(path.join(dir,'index.html'),'<!doctype html><meta charset="utf-8"><style>body{margin:0;position:relative}canvas{display:block}</style><canvas></canvas><script src="lab.js"></script>');
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--allow-file-access-from-files']});
  try{
    const tab=await browser.newPage({viewport:{width:1600,height:1000}});
    tab.on('pageerror',e=>{console.error('PAGE ERROR',e.stack||e.message);process.exitCode=1});
    await tab.goto('file://'+path.join(dir,'index.html'));await tab.waitForFunction(()=>window.ready,null,{timeout:60000});
    for(const who of only?[only]:['girl','girl-winter','dog','cat','red']){
      const [width,height]=await tab.evaluate(([w,o])=>sheet(w,o),[who,one]);await tab.setViewportSize({width,height});
      const name=path.join(out,who+(one?'-'+one.replace(/\W+/g,'-'):'')+'.jpg');await tab.screenshot({path:name,type:'jpeg',quality:86});console.log(name)
    }
  }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
