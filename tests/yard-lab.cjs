// A photo booth for one part of the yard. Builds a tiny page around the given
// modules and takes a few pictures, without starting the game or a server.
//   node tests/yard-lab.cjs <recipe.mjs> <out-prefix>
// The recipe exports: default async ({T,scene,season,layout,add}) => ({update?})
// and shots=[{name,from:[x,y,z],to:[x,y,z],fov?,t?,season?,width?,height?}].
// Absolute imports of project files are fine inside a recipe.
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {chromium}=require('./browser.cjs');
const {buildSync}=require('esbuild');
const root=path.resolve(__dirname,'..'),src=path.join(root,'src');
(async()=>{
  const recipe=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'yard-lab-'));
  const entry=`
    import * as T from 'three';
    import * as layout from ${JSON.stringify(src+'/yard/layout.js')};
    import make,{shots} from ${JSON.stringify(recipe)};
    window.shots=shots;
    const canvas=document.querySelector('canvas');
    const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    const made={};
    async function world(season){
      if(made[season])return made[season];
      const scene=new T.Scene(),winter=season==='winter';
      scene.background=new T.Color(winter?0xcfe3f2:0xa9ddf3);
      scene.fog=new T.Fog(winter?0xdce9f3:0xd9eef0,38,135);
      const hemi=new T.HemisphereLight(winter?0xf4f8ff:0xfffcf7,winter?0xdfe6f5:0xd9e8c4,winter?2:1.9);
      const sun=new T.DirectionalLight(winter?0xffeedd:0xfff0dc,winter?1.6:1.93);
      sun.position.set(-24.4,36,-22.8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
      Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:110});
      sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
      const fill=new T.DirectionalLight(0xfffaff,.8);fill.position.set(12,9,20);
      scene.add(hemi,sun,sun.target,fill);
      const plain=new T.Mesh(new T.PlaneGeometry(260,260),new T.MeshLambertMaterial({color:winter?0xf3f6fb:0x8fc46a}));
      plain.rotation.x=-Math.PI/2;plain.position.y=-.02;plain.receiveShadow=true;plain.name='plain';scene.add(plain);
      const result=await make({T,scene,season,layout,add:o=>(scene.add(o),o),plain})||{};
      return made[season]={scene,update:result.update}
    }
    window.shoot=async o=>{
      const w=o.width||1024,h=o.height||768;
      renderer.setPixelRatio(1);renderer.setSize(w,h,false);
      const {scene,update}=await world(o.season||'summer');
      const camera=new T.PerspectiveCamera(o.fov||55,w/h,.05,190);
      camera.position.set(...o.from);camera.lookAt(...o.to);
      const end=o.t||0;for(let t=0;t<end;t+=1/30)update&&update(1/30,t,camera);
      update&&update(1/30,end,camera);
      renderer.shadowMap.needsUpdate=true;renderer.info.reset();renderer.render(scene,camera);
      return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
    };
    window.ready=true;`;
  const file=path.join(dir,'entry.js');fs.writeFileSync(file,entry);
  buildSync({entryPoints:[file],bundle:true,outfile:path.join(dir,'lab.js'),loader:{'.ulaw':'binary'},
    define:{DEBUG:'true'},nodePaths:[path.join(root,'node_modules')],logLevel:'error'});
  fs.writeFileSync(path.join(dir,'index.html'),'<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><canvas></canvas><script src="lab.js"></script>');
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--allow-file-access-from-files']});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768}});
    page.on('pageerror',e=>{console.error('PAGE ERROR',e.stack||e.message);process.exitCode=1});
    page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader|WebGL/i.test(m.text()))console.log(m.type(),m.text())});
    await page.goto('file://'+path.join(dir,'index.html'));
    await page.waitForFunction(()=>window.ready,null,{timeout:30000});
    for(const shot of await page.evaluate(()=>shots)){
      await page.setViewportSize({width:shot.width||1024,height:shot.height||768});
      const info=await page.evaluate(o=>shoot(o),shot);
      const name=out+'-'+shot.name+'.jpg';
      await page.screenshot({path:name,quality:86,type:'jpeg'});
      console.log(name,JSON.stringify(info))
    }
  }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
