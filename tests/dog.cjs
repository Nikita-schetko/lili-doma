// NODE_PATH=… node tests/dog.cjs
// No game server or prebuilt game.js required. This always reads src/lili.js.
const esbuild = require('esbuild');
const { webkit } = require('./browser.cjs');
const fs = require('node:fs/promises');
const path = require('node:path');
const project = path.resolve(__dirname, '..');

function studio(T, makeLili) {
  const dog = makeLili();
  dog.update(1 / 60, 0, false, 0);
  const model = dog.root;
  const scene = new T.Scene();
  scene.add(model);
  model.updateWorldMatrix(true, true);
  const bounds = new T.Box3().setFromObject(model, true);
  if (bounds.isEmpty() || !Number.isFinite(bounds.max.y)) throw Error('Invalid Lili geometry');
  const size = bounds.getSize(new T.Vector3());
  const H = size.y;
  const ground = Math.min(0, bounds.min.y) - H * .002;

  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});
  const renderer=new T.WebGLRenderer({canvas,context});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  // One pose, so only the first render needs a light-space depth pass.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  // Same colours, strengths and world-space light vectors as stage.js.
  const hemi = new T.HemisphereLight(0xfffcf7, 0xfedce1, 1.9);
  const sun = new T.DirectionalLight(0xfff0dc, 1.93);
  sun.position.set(-6.1, 9, -5.7);
  const fill = new T.DirectionalLight(0xfffaff, .89);
  fill.position.set(3, 2.2, 5);
  scene.add(hemi, sun, sun.target, fill);
  sun.castShadow = true;
  sun.shadow.mapSize.set(256, 256);
  const extent = Math.max(H, size.z, size.x) * 1.4;
  Object.assign(sun.shadow.camera, {
    left: -extent, right: extent, top: extent, bottom: -extent, near: .7, far: 26
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.00026;
  sun.shadow.normalBias = .015;

  const backdrop = 0xe6e1da;
  scene.background = new T.Color(backdrop);
  scene.fog = new T.Fog(backdrop, 3.7 * H, 10 * H);
  const floor = new T.Mesh(new T.PlaneGeometry(H * 45, H * 45),
    new T.MeshLambertMaterial({ color: 0xd6d6d9 }));
  floor.position.y = ground;
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Feather the key light's distant shadow into the matte floor. Keep each
  // shadow inside its own tile, including the camera looking into the light.
  const maskEdge = document.createElement('canvas');
  maskEdge.width = maskEdge.height = 256;
  const pen = maskEdge.getContext('2d');
  const fade = pen.createRadialGradient(128,128,0,128,128,128);
  fade.addColorStop(0,'#777');
  fade.addColorStop(.085,'#aaa');
  fade.addColorStop(.16,'#eee');
  fade.addColorStop(.205,'#fff');
  fade.addColorStop(1,'#fff');
  pen.fillStyle = fade;
  pen.fillRect(0,0,256,256);
  const diffused = new T.Mesh(new T.PlaneGeometry(6*H,6*H),new T.MeshLambertMaterial({
    color:floor.material.color,alphaMap:new T.CanvasTexture(maskEdge),transparent:true,depthWrite:false
  }));
  diffused.position.y = ground + .0004*H;
  diffused.rotation.x = -Math.PI / 2;
  diffused.renderOrder = -1;
  scene.add(diffused);

  // Soft ambient contact at the body and the actual feet of the current rig.
  const mask = document.createElement('canvas');
  mask.width = mask.height = 128;
  const shade = mask.getContext('2d');
  const grad = shade.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(.4, 'rgba(255,255,255,.62)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  shade.fillStyle = grad;
  shade.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(mask);
  function contact(x,z,w,d,opacity) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w,d), new T.MeshBasicMaterial({
      map: tex, color: 0x4d3b40, transparent: true, depthWrite: false, opacity
    }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x,ground + .001 * H,z);
    scene.add(mesh);
  }
  contact(0,0,.98 * H,1.2 * size.z,.34);

  const points = [];
  const p = new T.Vector3();
  model.traverseVisible(node => {
    if (!node.isMesh) return;
    node.castShadow = true;
    if (/paw|foot/i.test(node.name)) {
      const c = new T.Box3().setFromObject(node,true).getCenter(p);
      contact(c.x,c.z,.27 * H,.32 * H,.49);
    }
    const n = node.geometry.attributes.position.count;
    for(let i=0;i<n;i++) {
      node.getVertexPosition(i,p).applyMatrix4(node.matrixWorld);
      points.push(p.x,p.y,p.z);
    }
  });
  if (!points.length) throw Error('Lili has no visible vertices');

  // Measure the silhouette rather than the projected AABB. The widest pose
  // fixes one common focal distance for all four full-body views.
  function view(yaw, pitch, aspect, portrait=false) {
    const camera = new T.PerspectiveCamera(24, aspect, .015 * H, 35 * H);
    const direction = new T.Vector3().setFromSphericalCoords(1,
      Math.PI / 2 - T.MathUtils.degToRad(pitch), T.MathUtils.degToRad(yaw));
    const right = new T.Vector3(direction.z,0,-direction.x).normalize();
    const up = new T.Vector3().crossVectors(direction,right);
    const center = bounds.getCenter(new T.Vector3());
    if (portrait) {
      center.y = bounds.max.y - .282 * H;
      center.z = bounds.max.z - .24 * H;
    }
    const tan = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const margin = portrait ? .895 : .822;
    let distance = 0;
    for(let i=0;i<points.length;i+=3) {
      p.fromArray(points,i).sub(center);
      if (portrait && (p.y < -.265 * H || p.z < -.42 * H)) continue;
      const x = Math.abs(right.dot(p)) / aspect;
      const y = Math.abs(up.dot(p));
      distance = Math.max(distance,direction.dot(p) + Math.max(x,y) / (tan*margin));
    }
    return {camera, direction, center, distance};
  }

  const tileW=700, tileH=525;
  const views=[0,43,90,139].map(yaw => view(yaw,11,tileW/tileH));
  const distance = Math.max(...views.map(v=>v.distance));
  function draw(view,w,h,d=view.distance) {
    const { camera, center, direction } = view;
    camera.position.copy(center).addScaledVector(direction,d);
    camera.lookAt(center);
    renderer.setSize(w,h,false);
    renderer.render(scene,camera);
    return renderer.domElement;
  }
  const sheet=document.createElement('canvas');
  sheet.width=2*tileW;
  sheet.height=2*tileH;
  const out=sheet.getContext('2d');
  views.forEach((v,i)=>{
    out.drawImage(draw(v,tileW,tileH,distance), i%2*tileW, (i>>1)*tileH);
  });
  const face = draw(view(6,5,1,true),1024,1024).toDataURL('image/jpeg',.96);
  // Render the app icon from the current head instead of the former mascot.
  const closeup = new T.PerspectiveCamera(26,1,.01,10);
  scene.background=new T.Color(0xffe1ae);
  floor.visible=diffused.visible=false;
  closeup.position.set(.087,.735,1.23);
  closeup.lookAt(0,.612,.248);
  renderer.setSize(180,180,false);renderer.render(scene,closeup);
  const icon=renderer.domElement.toDataURL('image/png');
  const info = {height:H, vertices:points.length/3, triangles:renderer.info.render.triangles};
  renderer.dispose();
  return {icon,sheet:sheet.toDataURL('image/jpeg',.96),face,info};
}

(async()=>{
  const {outputFiles} = await esbuild.build({
    stdin: {
      contents: `import * as T from 'three'; import {makeLili} from './src/lili.js';
                 window.turnaround = () => (${studio.toString()})(T,makeLili);`,
      resolveDir:project
    },
    bundle:true, write:false, minify:true, format:'iife', define:{DEBUG:'false'}
  });
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage({viewport:{width:1400,height:1050}});
    page.on('pageerror',e=>console.error(e));
    const js = outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
    await page.setContent('<!doctype html><meta charset="utf-8"><script>'+js+'</script>');
    const result=await page.evaluate(()=>window.turnaround());
    const dir=path.join(project,'preview');
    await fs.mkdir(dir,{recursive:true});
    for (const name of ['sheet','face']) {
      if (!result[name].startsWith('data:image/jpeg;base64,')) throw Error('JPEG rendering failed');
      const dst = path.join(dir,'dog-'+name+'.jpg');
      await fs.writeFile(dst,Buffer.from(result[name].split(',')[1],'base64'));
      console.log(dst);
    }
    if(process.argv.includes('--icon')){
      await fs.writeFile(path.join(project,'public','icon.png'),Buffer.from(result.icon.split(',')[1],'base64'));
    }
    console.log(result.info);
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
