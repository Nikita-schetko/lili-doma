import * as T from 'three';
import {group,box,ball,cyl,rod} from '../kit.js';
import {home,front} from './layout.js';
import {forge,doorMaterial,lightPatches} from './door-mesh.js';
import {lay,faces} from './door-paint.js';
import {spot,glass,sill,knob} from './door.js';
import {light} from '../door-light.js';
import {stairPlan,floors} from '../stairs-paint.js';
import {below,cage} from '../stairs-parts.js';
import {hall} from '../stairs-hall.js';
import {makeLift} from '../lift.js';

// The front door of door.js: its leaf, the stairwell behind it with the lift, the sign with the
// little house, the faces of those who are at home, the mat, two signposts. One mesh and one draw
// call; while the door is open a second one for the lamplight that falls out of it. The frame, the
// canopy and the lanterns belong to the house, see `porch` in houses.js.
const PI=Math.PI,half=.43,top=2.02;
const plan={w:1024,h:1024,parts:[
  ...stairPlan(0,0),['girl',512,0,128,128],['dog',640,0,128,128],['cat',768,0,128,128],['red',896,0,128,128],
  ['sign',0,512,672,214],['paw',768,256,224,152],['plankR',0,728,512,146],['plankL',512,728,512,146],['mat',0,876,248,146],['white',990,990,32,32]
]};
export function doorParts({season,lightDevice,reduced}){
  const winter=season==='winter',{canvas,rects}=lay(plan,lightDevice?.5:1,winter),f=forge(rects);
  const W=(u,v,y)=>{const p=spot(u,v);return [p.x,y,p.z]};
  // A flat piece in front of the house, facing the yard.
  const board=(v0,v1,y0,y1,u,id,o)=>f.quad([W(u,v0,y0),W(u,v1,y0),W(u,v1,y1),W(u,v0,y1)],id,o);
  // The porch as houses.js sees it: x to the right along the wall, z towards the yard.
  const porch=()=>group(new T.Group(),home.x,0,home.z,home.side==='x'?PI/2:PI);

  // ---- The leaf: warm red wood with a window, hung on the left.
  const wood=0xd8604c,dark=0xb94a3a,pale=0xfff0d6,brass=0xf0bf52;
  {
    const g=porch(),z=glass+.035;
    for(const k of [-1,1])box(g,wood,k*(half-.055),(top+sill)/2+.01,z,.11,top-sill-.02,.05);
    for(const [a,b] of [[sill+.02,.34],[.86,1.0],[1.86,top]])box(g,wood,0,(a+b)/2,z,2*half-.2,b-a,.05);
    // Two panels below, four panes above.
    for(const k of [-1,1])box(g,dark,k*.165,.6,z,.29,.5,.034);box(g,wood,0,.6,z,.05,.54,.05);
    for(const k of [-1,1])box(g,wood,k*.165,.6,z+.022,.2,.4,.014);
    box(g,pale,0,1.43,z+.012,.034,.86,.034);box(g,pale,0,1.43,z+.012,.64,.034,.034);
    for(const k of [-1,1]){box(g,pale,k*.328,1.43,z+.01,.024,.88,.05);box(g,pale,0,1.43+k*.434,z+.01,.68,.024,.05)}
    // Seen from indoors it is as light as the hall.
    box(g,pale,0,(sill+1.02)/2,z-.03,2*half-.02,.92,.012);box(g,0xe9cfae,0,.52,z-.036,2*half-.26,.6,.012);box(g,pale,0,1.94,z-.03,2*half-.02,.15,.012);for(const k of [-1,1])box(g,pale,k*(half-.055),1.42,z-.03,.11,.9,.012);
    rod(g,brass,[half-.07,.86,z+.085],[half-.07,1.3,z+.085],.017);for(const y of [.9,1.26])rod(g,brass,[half-.07,y,z+.02],[half-.07,y,z+.085],.011);
    // A wreath: fir and berries in winter, daisies in summer.
    // Few corners are enough at this size.
    const n=winter?11:12,r=.2,cy=1.46,leafy=new T.SphereGeometry(1,8,5),berry=new T.IcosahedronGeometry(1,1),matte=new Map();
    const bead=(form,c,x,y,z,a,b=a,d=a)=>{if(!matte.has(c))matte.set(c,new T.MeshLambertMaterial({color:c}));const m=new T.Mesh(form,matte.get(c));m.position.set(x,y,z);m.scale.set(a,b,d);g.add(m)};
    for(let i=0;i<n;i++){const a=i*2*PI/n;bead(leafy,winter?i%2?0x3f8a52:0x55a05c:i%2?0x76b85a:0x5fa64c,r*Math.cos(a),cy+r*Math.sin(a),z+.055,.068,.068,.036)}
    if(winter){for(let i=0;i<5;i++)bead(berry,0xe8483f,r*Math.cos(i*1.257+.4),cy+r*Math.sin(i*1.257+.4),z+.09,.027);for(const k of [-1,1])ball(g,0xf6c24d,k*.055,cy-r,z+.085,.055,.034,.024)}
    else for(let i=0;i<6;i++){const a=i*1.047+.3,x=r*Math.cos(a),y=cy+r*Math.sin(a);cyl(g,0xfffdf6,x,y,z+.088,.036,.036,.012,8).rotation.x=PI/2;bead(berry,0xffc93c,x,y,z+.096,.014,.014,.01)}
    f.solid(g,1,0)
  }

  // ---- The sign on the canopy: a little house in relief, and the word beside it.
  const out=1.2,sy=2.6,sh=.86,sw=1.35;
  {
    const g=porch(),x=-.86,z=out+.1;
    box(g,0xdfe5e8,0,sy+sh/2,out+.045,2*sw+.05,sh+.05,.06,.01);
    for(const k of [-1.05,1.05])box(g,0x68737d,k,sy+.4,out-.01,.05,.5,.05);
    box(g,0xffedcb,x,sy+.36,z+.03,.72,.56,.1);box(g,0xe9d2a8,x,sy+.1,z+.035,.76,.05,.13);
    box(g,0xb0503f,x+.2,sy+.98,z+.02,.12,.3,.09);box(g,0xdfe5e8,x+.2,sy+1.14,z+.02,.16,.035,.12);
    const gable=new T.Shape();gable.moveTo(-.36,0);gable.lineTo(.36,0);gable.lineTo(0,.37);
    const m=new T.Mesh(new T.ExtrudeGeometry(gable,{depth:.1,bevelEnabled:false}),new T.MeshLambertMaterial({color:0xffedcb}));m.position.set(x,sy+.64,z-.02);g.add(m);
    for(const k of [-1,1]){const r=box(g,0xd2604c,x+k*.235,sy+.79,z+.04,.63,.085,.2,.012);r.rotation.z=-k*.8;if(winter){const s=box(g,0xfbfdff,x+k*.225,sy+.855,z+.04,.6,.07,.22,.03);s.rotation.z=-k*.8}}
    if(winter){box(g,0xfbfdff,.52,sy+sh+.05,out+.05,1.7,.075,.13,.035);ball(g,0xfbfdff,x,sy+1.07,z+.04,.09,.06,.11)}
    f.solid(g,0,.18);
    board(-sw,sw,sy,sy+sh,out+.078,'sign',{glow:.42});board(x-.335,x+.335,sy+.13,sy+.62,z+.083,'paw',{glow:.42})
  }
  // The mat: Lili wipes her paws here.
  {
    const g=porch();box(g,0x6d4a2c,0,.022,.66,1.36,.02,.8);f.solid(g);
    f.quad([W(1.06,-.68,.0345),W(1.06,.68,.0345),W(.26,.68,.0345),W(.26,-.68,.0345)],'mat',{glow:.12})
  }
  // ---- Signposts: the same house on a pole, and an arm that points the way.
  for(const {x,z,to} of front.waymarks){
    const n=Math.hypot(to[0],to[1]),dx=to[0]/n,dz=to[1]/n,g=group(new T.Group(),x,0,z,Math.atan2(-dz,dx)),oak=0x9a6a42;
    cyl(g,oak,0,.98,0,.05,.062,1.96,9);cyl(g,winter?0xfbfdff:0x8a8f86,0,.03,0,.17,.2,.08,10);
    // The board goes round the pole: nothing stands before the picture.
    box(g,0xdfe5e8,.36,1.56,0,1.36,.4,.13);
    // The little house on top, with a door for a titmouse.
    box(g,0xffedcb,0,2.1,0,.34,.3,.3);for(const k of [-1,1])cyl(g,0x6d4a2c,0,2.13,k*.151,.055,.055,.01,12).rotation.x=PI/2;
    const gable=new T.Shape();gable.moveTo(-.17,0);gable.lineTo(.17,0);gable.lineTo(0,.17);
    const m=new T.Mesh(new T.ExtrudeGeometry(gable,{depth:.3,bevelEnabled:false}),new T.MeshLambertMaterial({color:0xffedcb}));m.position.set(0,2.25,-.15);g.add(m);
    for(const k of [-1,1]){box(g,0xd2604c,k*.115,2.345,0,.33,.045,.42).rotation.z=-k*.785;if(winter)box(g,0xfbfdff,k*.108,2.385,0,.31,.05,.44,.022).rotation.z=-k*.785}
    if(winter)box(g,0xfbfdff,.36,1.785,0,1.37,.06,.15,.03);
    f.solid(g,0,.06);
    // One arm, two faces: the arrow points the same way on both.
    const P=(a,y,s)=>[x+dx*a-dz*s,y,z+dz*a+dx*s],a=-.32,b=1.04;
    f.quad([P(a,1.36,.067),P(b,1.36,.067),P(b,1.76,.067),P(a,1.76,.067)],'plankR',{glow:.3});
    f.quad([P(b,1.36,-.067),P(a,1.36,-.067),P(a,1.76,-.067),P(b,1.76,-.067)],'plankL',{glow:.3})
  }

  // ---- Who is at home looks over the sign. Down behind it nobody sees them.
  const heads={},ring=14;
  faces.forEach(h=>{
    heads[h]={from:-1,k:0,v:0,want:false};
    for(let j=0;j<ring;j++){
      const a=j*2*PI/ring,b=(j+1)*2*PI/ring,p=t=>[.5+.5*Math.sin(t),.5+.5*Math.cos(t)],list=[[.5,.5],p(b),p(a),[.5,.5]];let k=0;
      const at=f.quad(list.map(([s,t])=>W(out+.006,(s-.5)*.44,sy+.5+(t-.5)*.44)),h,{glow:.5,map:()=>list[k++]});if(!j)heads[h].from=at
    }
  });

  // ---- What is behind the door: the hall of an ordinary house, dusky and homely, with the lift at
  // the far end, see ../stairs-parts.js. The glass left and right of the door is left out here; the
  // gleam on it is in houses.js. From the far side of the house none of it is drawn.
  const outside=f.triangles*3;below(f,porch(),{winter,front:glass+.02,floor:sill});

  const root=new T.Group(),hinge=spot(glass+.035,-half),material=doorMaterial(new T.CanvasTexture(canvas),hinge,{along:home.side==='x'?[0,-1]:[-1,0],strip:rects.digits.w/floors}),mesh=f.build(material);
  material.map.anisotropy=4;mesh.name='FrontDoor';mesh.receiveShadow=true;root.name='DoorParts';root.add(mesh);
  // Which way the leaf swings: out, and it stands beside the opening.
  const wideOpen=(home.side==='x'?-1:1)*1.8;
  const beam=lightPatches([
    // On the ground: broad and soft, longest in the middle of the door.
    {n:10,m:9,shape:(s,t)=>W(.16+3.5*t,(s-.5)*(1.1+2.5*t),.036),light:(s,t)=>(winter?.2:.17)*Math.sin(PI*s)**1.4*(1-t)**1.5*Math.min(1,.45+t*4)},
    // On the step in the niche, and round the lamp in the hall.
    {n:6,m:2,shape:(s,t)=>W(-.84+1.1*t,(s-.5)*(.86+.5*t),sill+.012),light:(s,t)=>.17*Math.sin(PI*s)},
    {n:10,m:3,shape:(s,t)=>W(-1.9,.62*(t+.02)*Math.cos(s*2*PI),2.72+.62*(t+.02)*Math.sin(s*2*PI)),light:(s,t)=>.2*(1-t)**2}
  ],0xffb865);
  root.add(beam);

  const homeAt=mesh.geometry.attributes.position,base=homeAt.array.slice();
  // Only the four small discs move, and only when somebody comes or goes.
  function peek(dt,list){
    let moved=false;const shown=faces.filter(h=>heads[h].want||heads[h].k>0);
    for(const h of faces){
      const q=heads[h];q.want=list.indexOf(h)>=0;
      const n=shown.indexOf(h),v=n<0?q.v:1.2-(shown.length-1-n)*.42,to=q.want?1:0;
      const k=reduced?to:q.k+(to-q.k)*(1-Math.exp(-dt*7));
      const next=Math.abs(k-to)<.004?to:k,side=q.k===0?v:q.v+(v-q.v)*(1-Math.exp(-dt*7));
      if(next===q.k&&Math.abs(side-q.v)<1e-3)continue;
      q.k=next;q.v=side;moved=true;
      const up=.56*q.k*(1+.22*Math.sin(PI*Math.min(1,q.k))),d=spot(0,q.v),o=spot(0,0);
      for(let i=q.from;i<q.from+ring*4;i++)homeAt.setXYZ(i,base[3*i]+d.x-o.x,base[3*i+1]+up,base[3*i+2]+d.z-o.z)
    }
    if(moved)homeAt.needsUpdate=true
  }
  let asked=0,list=[],kit=null,film='',shown=true;
  const said={click:['lamp-click',.5],hum:['lift-hum',.42],ding:['lift-ding',.6]};
  const ride=makeLift({at:1,reduced,play:n=>{if(kit)kit.play(said[n][0],knob,said[n][1])}}),{shine,slide,digit}=material.userData;
  const v3=new T.Vector3();let lens=null;
  return {root,
    update(dt,t,game,walk,camera){
      lens=camera;if(!game)return;
      const view=(home.side==='x'?camera.position.x-home.x:home.z-camera.position.z)>-.6;
      if(view!==shown){shown=view;mesh.geometry.setDrawRange(0,view?Infinity:outside)}
      const k=game.open();material.userData.swing.value=wideOpen*k;
      beam.visible=k>.02;beam.material.opacity=k*(reduced?1:.95+.05*Math.sin(t*2.3));
      if(game.phase()==='out'&&film!=='out')ride.here();film=game.phase();
      const q=ride.update(dt,{near:k>.02,call:game.rides()});
      shine.value.set(q.lamp,q.cabin);slide.value=q.open*cage.go;digit.value=q.digit;
      if((asked-=dt)<=0){asked=.25;list=game.faces()}
      peek(dt,list)
    },
    event(what,d,tools){
      kit=tools;
      if(what==='open')tools.play('door',d,.5);
      else if(what==='shut')tools.play('door',d,.3);
      else if(what==='paws'){tools.burst('snow',d.x,.16,d.z,.9);tools.play('flaps',d,.45)}
      else if(what==='mew'){if(tools.meow)tools.meow(d.h,.7)}
      else if(what==='light'){
        // It is the light of the lift: there it begins on the screen.
        const p=spot(hall.back,0);v3.set(p.x,sill+hall.rise+1.05,p.z);if(lens)v3.project(lens);
        light.fill({x:.5+.5*v3.x,y:.5-.5*v3.y,seconds:d.seconds})
      }else if(what==='dark')light.drop()
    }}
}
