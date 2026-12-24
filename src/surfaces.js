import * as T from 'three';
import {texture,seed,plane} from './kit.js';
const PI=Math.PI;

function wood(c,w,d,rnd,patio,kitchen){
  c.fillStyle='#916044';c.fillRect(0,0,w,d);
  const plank=(x,y,angle)=>{
    c.save();c.translate(x,y);c.rotate(angle);
    const v=patio?1.7:1.04,b=patio?.185:.148;
    const l=(patio?73:60)+rnd()*12;
    const tint=(v,l)=>'hsl('+(patio?33:28+v*7)+', '+(patio?13:kitchen?26:55)+'%, '+l+'%)';
    const grad=c.createLinearGradient(0,0,0,b),k=rnd();
    grad.addColorStop(0,tint(k,l+6));grad.addColorStop(.045,tint(k,l));grad.addColorStop(.91,tint(k,l-2));grad.addColorStop(.98,tint(k,l-7));
    c.fillStyle=grad;c.fillRect(-.001,-.001,v+.002,b+.002);
    for(let j=0;j<11;j++){
      c.fillStyle=rnd()<.5?'rgba(114,64,38,.064)':'rgba(255,255,245,.11)';
      c.fillRect(rnd()*.54,.013+rnd()*(b-.031),.08+rnd()*.42,.001+rnd()*.007);
    }
    c.restore();
  };
  if (patio){for(let y=0;y<d;y+=.185)for(let x=-rnd()*1.7;x<w;x+=1.7)plank(x,y,0);return}
  c.save();c.translate(w/2,d/2);c.rotate(PI/4);
  // A repeat consists of two perpendicular planks and two diagonal offsets.
  const unit=.148, length=1.04;
  for(let j=-6;j<=6;j++)for(let i=-52;i<=52;i++){
    const x=j*length+i*unit,y=j*length-i*unit;
    if(Math.abs((x-y)*.707)>w*.5+1.55||Math.abs((x+y)*.707)>d*.5+1.65)continue;
    plank(x,y,0);plank(x+length+unit,y,PI/2);
  }
  c.restore();
}
export function floor(g,r,blocks){
  const w=r.w,d=r.d,patio=r.id==='balcony',tiles=['wc','bath'].includes(r.id);
  const map=texture(w>2.9?1024:512,d>2.9?1024:512,(c,W,H)=>{
    c.scale(W/w,H/d);
    if(r.id==='bath'){
      // Satin stone with narrow, slightly recessed seams.
      const rnd=seed(479);
      c.fillStyle='#a69b90';c.fillRect(0,0,w,d);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const x=i*.6,y=j*.6,slab=c.createLinearGradient(x,y,x+.6,y+.54);
        const light=79+rnd()*3;
        slab.addColorStop(0,'hsl(35, 16%, '+(light+5)+'%)');
        slab.addColorStop(.61,'hsl(34, 15%, '+(light+2)+'%)');
        slab.addColorStop(1,'hsl(35, 12%, '+light+'%)');
        c.fillStyle=slab;c.fillRect(x+.003,y+.003,.595,.595);
        c.fillStyle='#f7f5e799';c.fillRect(x+.003,y+.003,.593,.004)
      }
      for(let i=0;i<9200;i++){
        c.fillStyle=i%2?'#755d5010':'#fffdea24';
        c.fillRect(rnd()*w,rnd()*d,.006+.011*rnd(),.003+.002*rnd())
      }
    }else if(tiles){
      c.fillStyle='#d3e2df';c.fillRect(0,0,w,d);
      for(let x=0;x<w;x+=.32)for(let y=0;y<d;y+=.32){
        c.fillStyle=(Math.round((x+y)/.32)%2)?'#a2d2cd':'#f5f0dc';
        c.fillRect(x,y,.316,.316);
      }
    }else wood(c,w,d,seed(173),patio,r.id==='kitchen');
    c.translate(w/2,d/2);
    const dark=(x,z,width,depth,blur,alpha)=>{
      c.save();
      c.shadowColor='rgba(74,33,27,'+alpha+')';c.shadowBlur=blur*W/w;
      c.shadowOffsetX=W*2;c.fillStyle='#191319';
      c.fillRect(x-width/2-w*2,z-depth/2,width,depth);c.restore();
    };
    for(let b of blocks){
      dark(b.x,b.z,b.w,b.d,.19,.33);
      dark(b.x,b.z,b.w,b.d,.052,.36);
    }
    for(const k of [-1,1]){
      dark(0,k*(d/2+.075),w,.15,.22,.58);
      dark(k*(w/2+.075),0,.15,d,.22,.58);
    }
  });
  const p=plane(g,new T.MeshLambertMaterial({map}),0,0,0,w+.001,d+.001,0,-PI/2);
  p.receiveShadow=true;
  // Window-shaped bands of sun across the floor and low rugs.
  if(!r.sun)return;
  const [cx,cz,ry,sx,sz]=r.sun;
  const light=texture(256,256,(c)=>{
    c.save(); c.transform(.82,0,.16,1,0,0);
    c.shadowBlur=6;c.shadowColor='rgba(255,237,138,.9)';c.shadowOffsetX=500;c.fillStyle='#fff';
    for(let j=0;j<2;j++)for(let i=0;i<3;i++)c.fillRect(i*82-491,j*116+13,74,107);
    c.restore();
    const grad=c.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#fff');grad.addColorStop(.78,'#ffffffa0');grad.addColorStop(1,'#fff0');
    c.globalCompositeOperation='destination-in';c.fillStyle=grad;c.fillRect(0,0,256,256)
  });
  const shaft=plane(g,new T.MeshBasicMaterial({map:light,color:0xffdc83,transparent:true,opacity:.30,blending:T.AdditiveBlending,depthWrite:false}),cx,.020,cz,sx,sz,ry,-PI/2);
  shaft.renderOrder=1;
}
export function shadowMap(){
  return texture(64,64,(c)=>{
    const grad=c.createRadialGradient(32,32,1,32,32,32);
    grad.addColorStop(0,'#fff');grad.addColorStop(.44,'rgba(255,255,255,.62)');grad.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=grad;c.fillRect(0,0,64,64)
  })
}

// Soft meadow print on the wall facing the mirrors, and opposite the sofa.
export function meadow(g,mid,length,base){
  const map=texture(512,512,(c,W,H)=>{
    const rnd=seed(382);
    c.fillStyle='#'+base.toString(16);c.fillRect(0,0,W,H);
    c.lineWidth=1.65;
    for(let y=0;y<3;y++)for(let i=0;i<6;i++){
      c.save();c.translate(40+82*i+(rnd()-.5)*22,155+171*y);c.rotate((rnd()-.5)*.29);
      c.strokeStyle='#9a726343';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-11,-68,0,-121);c.stroke();
      for(let k=0;k<7;k++){
        c.fillStyle=k%3?'#98705429':'#b6696038';
        c.beginPath();c.ellipse(-4+(k%2?9:-9),-28-13*k,4,13,k%2?.82:-.82,0,Math.PI*2);c.fill()
      }
      for(let k=0;k<8;k++){
        const a=k*2.4;c.fillStyle='#bc645535';
        c.beginPath();c.ellipse(9*Math.cos(a),-126+9*Math.sin(a),3.7,6.1,a+1.5,0,7);c.fill()
      }
      c.restore()
    }
  });
  map.wrapS=T.RepeatWrapping;map.repeat.x=Math.max(1,Math.round(length/2.42));
  const p=plane(g,new T.MeshLambertMaterial({map}),mid,1.425,.0355,length,2.84);
  p.receiveShadow=true
}
