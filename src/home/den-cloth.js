// Stitched cloth, stars and soft toys. Coordinates in the frame of the fort.
// Only the two cloth edges need moving vertices while a corner is pulled.
import * as T from 'three';
import {group,box,ball,cyl,rod,torus,bake,texture,seed} from '../kit.js';
const {PI,sin,cos,min,max,abs,pow}=Math,tau=PI*2;
const ivory=0xffeec7,cocoa=0x674451,wood=0xbf714d,oak=0xf1ae73,rose=0xf87983,blue=0x61c8c5;
export function batch(g){const m=bake(g);if(m)m.castShadow=false;return g}
function circle(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function star(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();
  for(let i=0;i<=10;i++){const t=i*PI/5,a=i%2?r*.5:r;c.lineTo(x+sin(t)*a,y-cos(t)*a)}
  c.fill()
}
function weave(c,w,h){
  const r=seed(7992);
  c.fillStyle='rgba(255,245,212,.13)';
  for(let i=0;i<12000;i++)c.fillRect(r()*w,r()*h,1+r()*4,.75);
  c.fillStyle='rgba(80,35,38,.05)';
  for(let i=0;i<w;i+=3)c.fillRect(i,0,1,h)
}
function hem(c,x,y,w,h){
  c.setLineDash([6,5]);c.lineWidth=2;c.strokeStyle='#fff1c6';c.strokeRect(x,y,w,h);c.setLineDash([])
}
function canopy(c,w,h){
  const paint=['#de566a','#ffc585','#ffefd7','#ffb877','#db6070','#a73855'];
  for(let i=0;i<24;i++){c.fillStyle=paint[i%6];c.fillRect(0,Math.floor(i*h/24),w,h/24+1)}
  for(let i=0;i<8;i++)for(let j=0;j<4;j++)star(c,75+i*62,70+j*128,12,'#fff0cf');
  c.fillStyle='#cf5268';c.fillRect(0,0,26,h);c.fillRect(w-26,0,26,h);
  c.fillStyle='#8c3851';c.fillRect(0,h-35,w,35);c.fillRect(0,0,w,35);
  weave(c,w,h);hem(c,12,16,w-24,h-32)
}
function sky(c,w,h){
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#282052');shade.addColorStop(.65,'#595391');shade.addColorStop(1,'#9f7cb6');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  const r=seed(442);for(let j=0;j<140;j++){
    const x=r()*w,y=r()*h;
    if(j%5)circle(c,x,y,r()*2.6+.75,'#fff4cea9');else star(c,x,y,7+8*r(),'#ffe5a4')
  }
  // An embroidered moon above a couple of distant hills.
  c.save();c.translate(188,205);c.rotate(-.35);
  c.beginPath();c.arc(0,0,57,-1.32,1.33,true);c.bezierCurveTo(-34,33,-34,-34,14,-55);c.fillStyle='#ffeab0';c.fill();
  c.strokeStyle='#582e50';c.lineWidth=4;c.beginPath();c.arc(-34,4,7,.2,2.94);c.stroke();
  circle(c,-37,16,5,'#ffb19c');c.restore();
  for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(0,h);
    for(let x=0;x<=w;x+=4)c.lineTo(x,h*(.64+.11*j)+43*cos(x*.013+j*3)+15*sin(.03*x));
    c.lineTo(w,h);c.closePath();c.fillStyle=['#706dad','#555694','#484073'][j];c.fill()
  }
  weave(c,w,h);hem(c,16,16,w-32,h-32)
}
function quilt(c,w,h){
  const palette=['#f6b989','#d5777c','#ffdfa9','#de8581','#ffdcb0','#e9a892'];
  for(let y=0;y<8;y++)for(let x=0;x<10;x++){
    const i=(x+y*3)%6,px=x*w/10,py=y*h/8;
    c.fillStyle=palette[i];c.fillRect(px,py,w/10+1,h/8+1);
    if(i%2)star(c,px+w/20,py+h/16,10,'#ffdb9d');
    else for(let j=0;j<4;j++)circle(c,px+13+24*(j%2),py+13+24*(j>>1),3,'#fff0cc');
    hem(c,px+4,py+4,w/10-8,h/8-8)
  }
  c.strokeStyle='#ce5f6b';c.lineWidth=32;c.strokeRect(0,0,w,h);
  weave(c,w,h);hem(c,8,8,w-16,h-16)
}
function cloth(g,mat,n,m){
  const geo=new T.PlaneGeometry(1,1,n,m),points=geo.attributes.position;
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;g.add(mesh);
  return map=>{
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const p=map(i/n,j/m);points.setXYZ(i+j*(n+1),p[0],p[1],p[2])
    }
    points.needsUpdate=true;geo.computeVertexNormals()
  }
}
function linen(map,glow=0x110607){
  return new T.MeshLambertMaterial({side:T.DoubleSide,map,emissive:glow})
}
function chair(g,i){
  const s=i?1:-1,x=s*1.08,d=.70,m=group(g,x,0,d,-s*.16);
  const a=i?blue:rose;
  for(const u of [-1,1])for(const v of [-1,1]){
    rod(m,wood,[u*.17,.03,v*.17],[u*.136,.48,v*.14],.032);
    ball(m,cocoa,.17*u,.043,.17*v,.036)
  }
  box(m,oak,0,.49,0,.4,.077,.39,.027);
  box(m,a,0,.544,-.023,.392,.072,.32,.033);
  for(const u of [-1,1]){
    rod(m,oak,[u*.15,.51,.15],[u*.16,1.13,.186],.035);
    ball(m,wood,u*.16,1.14,.186,.045)
  }
  box(m,oak,0,1.035,.182,.38,.15,.046,.022);
  box(m,wood,0,.814,.182,.34,.068,.035,.014);
  for(const u of [-1,1])ball(m,wood,u*.115,1.047,.21,.022,.022,.01);
  ball(m,a,0,1.036,.211,.065,.043,.015);
  box(m,ivory,0,1.152,.176,.077,.11,.067,.014).rotation.z=s*.09
}
function pillow(g,x,z,w,angle,tint){
  const a=group(g,x,.24,z,angle);a.rotation.x=-.28;a.rotation.z=.22*x;
  box(a,tint,0,0,0,w,.41,.19,.09);
  ball(a,tint,0,0,0,w*.47,.20,.114);
  for(const i of [-1,1])for(const j of [-1,1]){
    ball(a,tint,w*.44*i,.168*j,0,.05,.05,.048);
    ball(a,ivory,w*.50*i,.217*j,0,.028)
  }
  ball(a,ivory,0,0,.117,.03,.03,.014)
}
export function sew(root){
  const fixed=group(root);
  box(fixed,0xc05468,0,.045,-.09,2.06,.061,1.98,.03);
  const sheet=linen(texture(512,384,quilt));
  cloth(fixed,sheet,32,28)((u,v)=>[(u-.5)*2.04,.081+.009*cos(u*31)*sin(22*v),1.96*v-1.07]);
  chair(fixed,0);chair(fixed,1);
  for(let n=-15;n<=15;n++)ball(fixed,ivory,n*.064,.052,.908,.022,.022,.052);
  pillow(fixed,-.71,-.72,.57,.4,blue);pillow(fixed,-.36,-.84,.51,.1,0xff936e);
  pillow(fixed,.43,-.85,.5,-.14,0xf3a3ad);pillow(fixed,.76,-.61,.48,-.4,0xfabc50);
  // A little bedside lantern.
  const light=group(fixed,-.758,.081,.37,-.1);
  cyl(light,0x43637b,0,.03,0,.084,.088,.052);
  cyl(light,0xffc356,0,.128,0,.078,.076,.16);
  for(const i of [-1,1])rod(light,0x43637b,[i*.07,.03,.03],[i*.07,.22,.03],.008);
  cyl(light,0x43637b,0,.23,0,.058,.099,.05);ball(light,ivory,0,.267,0,.025);
  torus(light,0x43637b,0,.30,0,.046,.009);
  batch(fixed);
  const supports=group(root);
  for(const i of [-1,1]){
    rod(supports,wood,[i*.99,.08,-.93],[-i*.07,1.69,-.93],.025);
    rod(supports,oak,[i*1.04,.08,.81],[i*1.04,1.08,.81],.022)
  }
  rod(supports,wood,[0,1.57,-.93],[0,1.55,.81],.024);
  batch(supports);
  const outside=linen(texture(512,512,canopy)),night=linen(texture(768,512,sky),0x0d0917);
  const back=cloth(root,night,38,22);
  const walls=[-1,1].map(sign=>({
    shade:cloth(root,night,15,16),
    roof:cloth(root,outside,20,22),
    flap:cloth(root,outside,14,22),bow:group(root),
    cover:cloth(root,night,20,20)
  }));
  for(const w of walls){
    for(const i of [-1,1]){
      const b=ball(w.bow,0xffc765,i*.052,0,0,.079,.048,.027);b.rotation.z=.31*i;
      box(w.bow,rose,i*.029,-.081,0,.05,.14,.015,.006).rotation.z=i*.35
    }
    ball(w.bow,ivory,0,0,.034,.044);batch(w.bow)
  }
  const prev=[-1,-1];
  return (l,r)=>{
    if(abs(l-prev[0])+abs(r-prev[1])<.002)return;
    prev[0]=l;prev[1]=r;
    const peak=.23+.69*(l+r);
    supports.visible=peak>1.56;
    const edge=k=>.195+.936*k;
    const roof=(u,v,s,k)=>{
      const ripple=.015*sin(v*37+u*4)*(.3+.7*u)+.024*sin(u*19+v*2)*sin(PI*u);
      const y=(1-u)*peak+u*edge(k)-.075*sin(PI*v)*k+ripple;
      return [s*u*(.36+.70*k),y,-1.01+1.89*v+.075*(1-k)+.013*sin(19*u)*v]
    };
    back((u,v)=>{
      const a=u*2-1,t=abs(a),k=a<0?l:r;
      return [a*(.36+.70*k),.072+(1-v)*(.01+peak*(1-t)+edge(k)*t-.072),-.956+.021*cos(41*u)]
    });
    for(let i=0;i<2;i++){
      const k=i?r:l,sign=i?1:-1,w=walls[i];
      w.roof((u,v)=>roof(u,v,sign,k));
      w.cover((u,v)=>{const a=roof(u,v,sign,k);a[1]-=.019;a[2]-=.014;return a});
      w.shade((u,v)=>[sign*(.36+.71*k-.014*cos(v*17)+.036*sin(23*u)),.079+(edge(k)-.05)*(1-v),-.963+1.74*u]);
      w.flap((u,v)=>{
        const m=.22+.085*(1-v)-.196*sin(v*PI*.85),f=.36+.70*k;
        const x=f+(u*m-.105)*(.16+.84*k)+.025*sin(v*8);
        return [sign*x,.079+(edge(k)+.105*(1-u)-.083)*(1-v),.966+.013*sin(v*10)+.018*cos(19*u)]
      });
      w.bow.visible=k>.7;w.bow.position.set(sign*(.39+.70*k),.54,1.011)
    }
  }
}
export function makeFriend(g,i){
  const p=group(g),tint=[0xffebcf,0xd48851,0xffc765][i],bunny=i===0,duck=i===2;
  ball(p,tint,0,.082,0,.091,.086,.071);
  ball(p,tint,0,.18,0,.106,.098,.082);
  ball(p,ivory,0,.084,.041,.066,.067,.04);
  for(const k of [-1,1]){
    if(!duck){
      const ear=bunny?.099:.046,y=bunny?.289:.242;
      ball(p,tint,k*.066,y,0,.042,ear,.036).rotation.z=-k*(bunny?.22:0);
      ball(p,bunny?0xf6a6a6:0xe7ad72,k*.066,y,.017,.026,ear*.79,.021).rotation.z=-k*(bunny?.22:0)
    }
    ball(p,cocoa,.041*k,.19,.076,.013,.015,.009);
    ball(p,0xffffff,k*.041-.003,.196,.085,.004);
    ball(p,0xf69794,k*.067,.163,.061,.016,.01,.005);
    ball(p,tint,.083*k,.092,.02,.039,.049,.035).rotation.z=k*.56;
    ball(p,tint,.063*k,.034,.045,.037)
  }
  ball(p,duck?0xee8533:0xd46f72,0,.162,.086,duck?.046:.019,.014,.016);
  box(p,blue,0,.117,.013,.157,.03,.125,.014);
  return batch(p)
}
export function wrap(g){
  const a=group(g);
  const mat=linen(texture(256,256,(c,w,h)=>{
    c.fillStyle='#6bb5b6';c.fillRect(0,0,w,h);
    for(let i=0;i<9;i++)for(let j=0;j<9;j++){
      if((i+j)%2){star(c,14+28*i,14+28*j,7,'#ffe6a9')}else circle(c,14+28*i,14+28*j,2,'#d5ecde')
    }
    c.fillStyle='#fff2d8';c.fillRect(0,0,w,28);weave(c,w,h);hem(c,8,7,w-16,h-14)
  }));
  cloth(a,mat,22,17)((u,v)=>[(u-.5)*.62,.018+(.365+.013*cos(v*21))*pow(max(0,sin(PI*u)),.55)*(1-pow(v,3)),v*.56+.017*sin(22*u)]);
  return a
}
