import * as T from 'three';
import {plane,texture} from './kit.js';
import {tell} from './own.js';

// Localised in the kitchen: taps work both on the remote and on the lens.
const lens=new T.Vector3(2.897,1.748,-3.445);
const remote=new T.Vector3(3.168,.488,-2.724);
const path=[[5.04,-4.08],[4.15,-1.22],[5.19,-2.24]].map(([x,z])=>new T.Vector3(x,.034,z));
const up=new T.Vector3(0,1,0);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function light(world){
  const paw=texture(256,256,(c,w,h)=>{
    const halo=c.createRadialGradient(128,128,15,128,128,128);
    halo.addColorStop(0,'#00edffda');halo.addColorStop(.58,'#0bcfffad');halo.addColorStop(1,'#19cfff00');
    c.fillStyle=halo;c.fillRect(0,0,w,h);
    c.shadowColor='#00fffa';c.shadowBlur=18;c.lineJoin='round';
    c.strokeStyle='#fffde2';c.lineWidth=4;
    c.beginPath();c.arc(128,128,89,0,Math.PI*2);c.stroke();
    c.fillStyle='#fffce2';c.strokeStyle='#0aa0bb';c.lineWidth=3;
    for(const [x,y,a] of [[77,105,-.4],[110,80,-.2],[146,80,.2],[179,105,.4]]){
      c.beginPath();c.ellipse(x,y,12,18,a,0,Math.PI*2);c.stroke();c.fill();
    }
    c.beginPath();c.moveTo(128,115);c.bezierCurveTo(98,115,66,186,104,179);
    c.quadraticCurveTo(128,169,152,179);c.bezierCurveTo(190,186,158,115,128,115);c.closePath();c.stroke();c.fill();
  });
  const mark=plane(world.scene,new T.MeshBasicMaterial({map:paw,transparent:true,depthWrite:false}),0,0,0,.81,.81,0,-Math.PI/2);
  mark.renderOrder=4;
  const plume=texture(4,64,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#e4ffff97');g.addColorStop(.56,'#9eeaff25');g.addColorStop(1,'#afffff5d');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const beam=new T.Mesh(new T.CylinderGeometry(.016,.233,1,16,1,true),
    new T.MeshBasicMaterial({map:plume,opacity:.36,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  const glint=new T.Sprite(new T.SpriteMaterial({map:texture(64,64,(c)=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'white');g.addColorStop(.2,'#62ffffbb');g.addColorStop(1,'#00faff00');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  }),blending:T.AdditiveBlending,depthWrite:false}));
  glint.scale.setScalar(.26);glint.position.copy(lens);
  world.scene.add(beam,glint);
  return {mark,beam,glint};
}

export function projector(world,s,{sound,announce,burst,go,stop,ball}){
  const cursor=new T.Vector3(),axis=new T.Vector3();
  let fx,spots=[],elapsed=0;
  const active=()=>spots.length>0;
  function reset(){
    spots=[];elapsed=0;s.projecting=false;
    if(fx)fx.mark.visible=fx.beam.visible=fx.glint.visible=false;
  }
  function show(){
    if(!fx)fx=light(world);
    const {mark,beam,glint}=fx;
    const end=spots[0];
    mark.visible=beam.visible=glint.visible=true;
    mark.position.copy(end);
    beam.position.lerpVectors(lens,end,.5);
    axis.subVectors(lens,end);
    beam.scale.y=axis.length();beam.quaternion.setFromUnitVectors(up,axis.normalize());
    elapsed=0;s.projecting=true;
  }
  function chase(){
    if(!active())return false;
    go(spots[0]);return true;
  }
  function pick(x,y){
    // It has been carried into the nursery, see home/cinema.js.
    if(s.room!=='kitchen'||world.cinema)return false;
    const canvas=world.renderer.domElement;
    function tap(v,r){
      cursor.copy(v).project(world.camera);
      return cursor.z>=0&&cursor.z<1&&Math.hypot((cursor.x+1)*canvas.clientWidth/2-x,(1-cursor.y)*canvas.clientHeight/2-y)<r;
    }
    if(active()&&tap(spots[0],68))return chase();
    if(!tap(lens,45)&&!tap(remote,39))return false;
    stop();ball.reset();
    if(active()){reset();sound.play('tap');announce('Свет погас',1);return true}
    spots=path.slice();
    if(distance(spots[0],s.p)<1.06)spots.push(spots.shift());
    show();sound.play('hint');announce('Поймай три лапки! Нажми на свет.',3.5);
    return true;
  }
  function tick(dt){
    if(!active())return;
    if(s.room!=='kitchen'){reset();return}
    const aim=spots[0];
    elapsed+=dt;
    fx.mark.rotation.y=.095*Math.sin(elapsed*4);
    fx.mark.scale.setScalar((.96+.07*Math.sin(elapsed*5))*Math.min(1,elapsed*4));
    if(distance(s.p,aim)>.41||s.air||elapsed<.26)return;
    spots.shift();burst(s.p);sound.play(active()?'found':'win',3-spots.length);
    if(active()){
      announce(spots.length===2?'Есть! Ещё две!':'Осталась одна!',1.45);show();
    }else{
      reset();announce(tell('Ты поймала все три лапки!'),3);
    }
  }
  return {pick,tick,active,reset,chase};
}
