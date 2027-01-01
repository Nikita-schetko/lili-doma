import * as T from 'three';
import {door,niche,bunkX as cx,bunkZ as cz} from './nursery-layout.js';
import {group,box,cyl,solid,seed,texture} from './kit.js';
import {leaves} from './leaves.js';

const pi=Math.PI,half=pi/2,white=0xfffdf9,shade=0xe1dcd7;
const R=(niche.right-niche.left)/2,D=niche.back-cz,H=2.85;
const {sin,cos,abs}=Math;
const round=x=>Math.sign(x)*Math.abs(x)**.54;

// From the window the entire bed sits beyond the plane of the doorway.
// Its left end meets the existing east wall. The opposite end shares a
// partition with the corridor. Local +X runs towards the door, +Z into the room.
function alcove(g,b){
  const front=cz-door.z,depth=front+D,centre=(front-D)/2;
  const width=2*R;
  const part=niche.partition;
  const jamb=R+part/2;
  box(b,0xffebd1,jamb,H/2,centre-.025,part,H,depth+.05);
  solid(g,niche.left-part/2,(door.z+2.7)/2,part,2.7-door.z,H);
  box(b,0xfff4e5,jamb+part/2,.063,centre,.048,.126,depth,.005);
  // The shallow head and the plaster reveals show where the room ends.
  box(b,0xffdab4,0,H-.112,front-.065,width,.224,.198);
  box(b,0xfff2d9,0,H-.041,front+.032,width,.082,.084);
  box(b,0xf2e8dc,0,H-.232,front-.065,width,.016,.198);
  box(b,0xfff1de,R-.007,(H-.224)/2,front-.071,.024,H-.224,.209,.003);
  box(b,0xfff1de,-R+.007,(H-.224)/2,front-.071,.024,H-.224,.209,.003);
  // Bake a soft falloff into the wallpaper vertices, including the pocket
  // of shade below the slats. No extra lights or dynamic shadow passes.
  const paper=leaves();paper.vertexColors=true;
  function line(x,z,w,angle,side){
    const geom=new T.PlaneGeometry(w,H,12,22);
    const uv=geom.attributes.uv,colors=[];
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i),y=v*H;
      const inward=side===0?1:side===1?u:1-u;
      const edge=side?1:Math.min(1,5*Math.min(u,1-u));
      const shade=(1-.39*inward)*(.84+.16*edge)*(.99-.38*Math.exp(-((y-1.47)**2)/.085))*(1-.25*v**8);
      colors.push(shade,shade,shade);
      uv.setXY(i,u*w/1.12,y/1.12);
    }
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.Mesh(geom,paper);mesh.position.set(x,H/2,z);mesh.rotation.y=angle;b.add(mesh);
  }
  line(0,-D+.003,width,0,0);
  for(const side of [-1,1]){
    line(side*(R-.003),centre,depth,-side*half,-side);
    box(b,white,side*(R-.015),H-.026,centre,.031,.052,depth,.003);
  }
  box(b,white,0,H-.026,-D+.021,width,.052,.036,.002);
  box(b,0xfbf8f6,0,.092,-.007,1.988,.18,.95,.011);
  for(const s of [-1,1]){
    box(b,0xfaf5ef,s*.494,.103,.471,.985,.172,.033,.006);
    box(b,0xdcd1c4,s*.494,.18,.488,.217,.016,.008,.005);
  }
}

// Soft closed form for pillows, with a pinched seam and a rumpled ridge.
function pillow(g,x,y,z,w,h,d,roll,yaw,tint){
  const geo=new T.SphereGeometry(1,20,13);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=round(p.getX(i)),v=round(p.getY(i)),c=round(p.getZ(i));
    const fold=sin(a*10+c)*.017+sin(a*18+c*4)*.013;
    const corner=.034*sin(c*5+a*2);
    p.setXYZ(i,a*w*.5*(1+corner),h*.5*(v*(1+fold)+.13*a*a+.09*c*c),c*d*.5*(1+fold));
  }
  geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:tint}));
  m.rotation.order='YXZ';m.rotation.set(.07,yaw,roll);m.position.set(x,y,z);g.add(m)
}

// Hand-drawn stems on salmon cotton, with a little woven variation.
function linen(){
  const map=texture(512,256,(c,w,h)=>{
    const rnd=seed(2901);
    c.fillStyle='#f3aa90';c.fillRect(0,0,w,h);
    for(let j=0;j<3;j++)for(let i=0;i<6;i++){
      c.save();c.translate(45+i*85+(rnd()-.5)*13,46+j*84);c.rotate((rnd()-.5)*2.25);
      c.strokeStyle='#805b557d';c.lineWidth=1.4;
      c.beginPath();c.moveTo(-9,32);c.quadraticCurveTo(13,5,-5,-33);c.stroke();
      for(let k=0;k<5;k++){
        const dir=k%2?1:-1;
        c.fillStyle=['#76525c96','#ae675e7b','#8c535055'][Math.floor(rnd()*3)];
        c.beginPath();c.ellipse(dir*(6+5*rnd()),17-10*k,4+rnd()*3,10+rnd()*5,dir*.86,0,2*pi);c.fill();
      }
      c.restore();
    }
    for(let j=0;j<6400;j++){
      c.fillStyle=j%2?'#ffffff1a':'#ac625610';
      c.fillRect(rnd()*w,rnd()*h,1+2*rnd(),1)
    }
  });
  return new T.MeshLambertMaterial({map,side:T.DoubleSide});
}
function sheet(b,mat,y,upper){
  const g=new T.PlaneGeometry(1,1,80,9);
  const {position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
    const a=uv.getX(i),t=uv.getY(i);
    const x=(a-.5)*1.945;
    const hem=upper?.036:.042+.098*Math.min(1,Math.max(0,(.74-a)*3.2));
    const fold=.004*sin(34*x+t*3)+.002*cos(85*x-t);
    p.setXYZ(i,x,y+.107-(1-t)*(.075+hem)+fold+.007*cos(7*x),.445+.028*sin(pi*(1-t))+.011*(1-t)+fold);
    uv.setXY(i,a,(upper?.14:.22)*t+.09);
  }
  g.computeVertexNormals();
  const m=new T.Mesh(g,mat);b.add(m)
}
// A point of the blanket: x and z from -1 to 1 along and across, u from -1 (below) to 1 (on top).
// The one that somebody creeps under is cut from the same pattern, see nook-bed.js.
export function quilt(to,x,z,u,y,upper){
  const wave=sin(x*14+z*2.1)*.013+cos(x*22-z*7)*.009+sin(x*9-z*4)*.012;
  const loft=.014*cos(z*10)+.009*sin(z*11+x*6)+.011*sin(x*28+z*.4);
  const end=upper?.39:.72,mid=upper?.145:-.123;
  to[0]=mid+x*end+.03*sin(z*6);to[1]=y+.173+.08*u+wave+loft*(.54+.45*u);to[2]=(upper?-.03:0)+z*.437+.014*sin(x*15+z*2);return to
}
export const quiltTint=[0x8d7c79,0x918083],lowBed=.357;
export function duvetGeometry(y,upper){
  const geo=new T.SphereGeometry(1,54,23),p=geo.attributes.position,to=[0,0,0];
  for(let i=0;i<p.count;i++){
    const a=p.getX(i),h=p.getY(i),v=p.getZ(i);
    const x=Math.sign(a)*abs(a)**.32;
    const z=Math.sign(v)*abs(v)**.31;
    const u=Math.sign(h)*abs(h)**.44;
    quilt(to,x,z,u,y,upper);p.setXYZ(i,to[0],to[1],to[2]);
  }
  geo.computeVertexNormals();return geo
}
function duvet(b,y,upper){
  const m=new T.Mesh(duvetGeometry(y,upper),new T.MeshLambertMaterial({color:quiltTint[upper?1:0]}));b.add(m)
}

function deck(b,y,upper,cloth){
  for(const z of [-.452,.452]){
    box(b,white,0,y-.073,z,1.99,.123,.052,.009);
    box(b,shade,0,y-.139,z,1.99,.012,.051);
  }
  // Natural wood battens remain visible from Lili's low viewpoint.
  for(let j=0;j<17;j++)box(b,j%3===1?0xb98761:0xd2a27b,-.919+j*.115,y-.045,0,.086,.04,.877,.003);
  box(b,0xe7d6bd,0,y+.064,0,1.969,.17,.89,.042);
  box(b,0xfff4dc,0,y+.124,0,1.952,.088,.894,.03);
  for(let j=0;j<2;j++)box(b,0xd9c3a6,0,y+.018+.043*j,.447,1.906,.005,.003);
  box(b,0xf1ab91,0,y+.152,-.002,1.95,.058,.904,.023);
  sheet(b,cloth,y+.069,upper);
  duvet(b,y+.065,upper);
  if(upper){
    pillow(b,-.692,y+.227,-.062,.497,.137,.69,.06,.04,0xd99077);
    pillow(b,.69,y+.268,-.062,.567,.214,.649,-.23,-.08,0xd3b987);
    pillow(b,.758,y+.33,-.145,.469,.172,.527,.18,.064,0xf0d8a5);
  }else{
    pillow(b,.707,y+.277,-.021,.52,.213,.712,-.12,.13,0x786863);
    pillow(b,.72,y+.438,-.17,.567,.254,.61,.68,.12,0x7d6e69);
    pillow(b,-.696,y+.246,-.062,.494,.175,.723,.1,-.09,0x82706e);
  }
}

export function bunk(g){
  const b=group(g,cx,0,cz,pi);alcove(g,b);
  const cloth=linen();
  const low=.292,high=1.604;
  deck(b,low,false,cloth);deck(b,high,true,cloth);
  for(const end of [-1,1]){
    for(const z of [-.46,.46]){
      box(b,white,end*.987,1.034,z,.062,2.066,.064,.009);
      for(const y of [.267,.638,1.594,1.977]){
        cyl(b,0xbca889,end*.987,y,z+.033,.009,.009,.004,10).rotation.x=half;
      }
    }
    for(const y of [.231,.651,1.531,1.974])box(b,white,end*.982,y,0,.043,.107,.889,.005);
  }
  // Back rails, full upper guard except the ladder opening and short lower guard at the pillow.
  for(const y of [.645,1.833,2.002])box(b,white,0,y,-.463,1.918,.11,.036,.007);
  for(const y of [1.812,1.998])box(b,white,.215,y,.476,1.547,.11,.039,.006);
  box(b,white,-.554,1.787,.475,.035,.544,.052,.006);
  for(const y of [.463,.672])box(b,white,.737,y,.48,.495,.101,.043,.006);
  box(b,white,.493,.458,.49,.047,.556,.057,.006);
  // The ladder is at the far end from the door, on the left when facing the bunks.
  const stepX=-.766,lean=-.045;
  for(const dir of [-1,1]){
    const x=stepX+.222*dir;
    box(b,white,x,.917,.521,.045,1.528,.054,.006).rotation.x=lean;
    for(const y of [.257,.57,.878,1.187,1.493]){
      cyl(b,0xc0aa8b,x,y,.549+(y-.92)*lean,.006,.006,.003,8).rotation.x=half;
    }
  }
  for(const y of [.283,.58,.883,1.186,1.488])
    box(b,white,stepX,y,.525+(y-.92)*lean,.435,.038,.105,.006);
  // Model the front opening independently. The ladder and guard block a jump.
  solid(g,cx,cz,2.02,.97,.62);
  solid(g,cx-stepX,cz-.495,.494,.15,2.059);
  solid(g,cx-.748,cz-.472,.55,.076,.92);
  solid(g,cx,cz+.386,2.005,.21,2.08);
}
