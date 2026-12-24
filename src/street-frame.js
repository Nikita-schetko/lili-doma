// How the flat and the yard belong together, and the sheet of pictures for the windows.
// No page in here: scripts/street-photo.mjs and a Node test use these numbers too.
//   All windows look north in the flat (−z). In the yard that is the street side, −x:
//   flat +x = yard −z. The balcony is the one with the geraniums, see yard/houses.js.
// `x`: the front of the balcony in the yard, `z` the same plane in the flat; `yard`/`flat`: its
// middle. `high`: the floor of the flat, on the 4th storey as in yard/houses.js: base(3). One
// metre is one metre, nothing is brought nearer or lower.
export const anchor={x:-21.1,z:-6.9,yard:-10.25,flat:4.425,high:8};

// The sheet, and the strip at its lower edge that the page can paint itself, see `paintStrip`.
export const W=2048,H=1024,plain=80;
const y=H-plain;
export const cells={white:[6,y+8,24,24],flake:[38,y+6,32,32],glass:[78,y+4,128,72],clouds:[[214,y+4,160,72],[382,y+4,150,72],[540,y+4,120,72]]};

// Where the lens of the flat stands in the yard.
export function eyeOf(p,out={}){
  const a=anchor;out.x=a.x+p.z-a.z;out.y=a.high+p.y;out.z=a.yard-(p.x-a.flat);return out
}
// The only help: the picture is tilted, like a head that bends over the sill. The lens at home
// is low and looks nearly level: without help the horizon would lie in the lower third of every
// pane. So the horizon has its place on the panes of the rooms, about three quarters up: above
// it the storeys across and the sky, below it the playground and the lawn. That is what a taller
// person sees, so everything moves as in life when one walks. A lens near the floor finds more
// sky, a raised one looks farther down, and so does one that comes close to the glass: from the
// sill and from the balcony one sees the parked cars.
const soft=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
export const pane={z:-5.42,y:.85,h:1.71};
export function leanOf(p){
  const d=p.z-pane.z,aim=pane.y+.74*pane.h+.17*soft((3.9-d)/1.1)+.8*Math.min(0,p.y-1.43)+.5*Math.max(0,p.y-1.9);
  return Math.max(0,Math.min(.42,(aim-p.y)/Math.max(1.6,d)))
}
// Where the horizon lies on a pane of the rooms: 0 at the sill, 1 at the upper edge.
export const horizonOf=(p,lean=leanOf(p))=>(p.y+lean*(p.z-pane.z)-pane.y)/pane.h;
// A point of the yard as the lens at `p` must see it, in the space of the flat. Rows of a
// matrix, so that a video card can do the same: straight lines stay straight.
export function rows(p,lean=leanOf(p),out=[]){
  const a=anchor;out[0]=out[1]=out[6]=out[9]=out[10]=0;out[2]=-1;out[3]=a.flat+a.yard;
  out[4]=-lean;out[5]=1;out[7]=lean*(a.x+p.z-a.z)-a.high;out[8]=1;out[11]=a.z-a.x;return out
}
export function toFlat(m,x,y,z){return {x:m[0]*x+m[1]*y+m[2]*z+m[3],y:m[4]*x+m[5]*y+m[6]*z+m[7],z:m[8]*x+m[9]*y+m[10]*z+m[11]}}

// A soft round flake, three clouds, the gleam of a pane, and plain white. The picture sheet
// holds the same strip, so the sky is there before the pictures are.
export function paintStrip(c,veil,winter){
  const round=(x,y,r,color,alpha,edge=.55)=>{
    const g=veil.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,'+alpha+')');g.addColorStop(edge,'rgba(255,255,255,'+alpha*.9+')');g.addColorStop(1,'rgba(255,255,255,0)');
    veil.fillStyle=g;veil.fillRect(x-r,y-r,2*r,2*r);if(color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
  };
  veil.fillStyle='#000';veil.fillRect(0,y,W,plain);c.fillStyle='#ffffff';c.fillRect(0,y,W,plain);
  veil.fillStyle='#fff';let [a,b,w,h]=cells.white;veil.fillRect(a-4,b-4,w+8,h+8);
  [a,b,w,h]=cells.flake;round(a+w/2,b+h/2,w/2-1,'',1,.5);
  // Two slanting gleams on a breath of white.
  [a,b,w,h]=cells.glass;veil.save();veil.beginPath();veil.rect(a,b,w,h);veil.clip();veil.fillStyle='#0b0b0b';veil.fillRect(a,b,w,h);
  veil.transform(1,0,-.62,1,.62*(b+h),0);
  for(const [x,q,k] of [[14,15,40],[34,4,34],[70,24,32],[99,5,36]]){const g=veil.createLinearGradient(0,b,0,b+h),v=Math.round(k);g.addColorStop(0,'rgb('+[v,v,v]+')');g.addColorStop(1,'rgb('+[v>>1,v>>1,v>>1]+')');veil.fillStyle=g;veil.fillRect(a+x,b,q,h)}
  veil.restore();
  const heaps=[[[.2,.3],[.38,.46],[.6,.52],[.8,.3]],[[.17,.24],[.36,.5],[.56,.34],[.76,.42],[.88,.2]],[[.24,.36],[.5,.56],[.76,.34]]];
  cells.clouds.forEach(([a,b,w,h],i)=>{
    if(winter){veil.save();veil.translate(a+w/2,b+h/2);veil.scale(1,h/w);const g=veil.createRadialGradient(0,0,0,0,0,w/2);g.addColorStop(0,'rgba(255,255,255,.62)');g.addColorStop(.5,'rgba(255,255,255,.36)');g.addColorStop(1,'rgba(255,255,255,0)');veil.fillStyle=g;veil.fillRect(-w/2,-w/2,w,w);veil.restore();c.fillStyle=['#f6f8fc','#fdf6f0','#e6eef7'][i];c.fillRect(a,b,w,h);return}
    // Round heads on a flat foot that melts into the haze.
    c.fillStyle='#d3e8f4';c.fillRect(a,b,w,h);
    for(const [u,v] of heaps[i])for(const [dx,dy,k,color] of [[0,0,1,'#dcecf6'],[-.04,-.1,.9,'#f3fafd'],[-.09,-.2,.74,'#ffffff']]){
      const r=v*h*.62*k,x=a+u*w+dx*v*h,Y=b+h*.92-v*h*.52+dy*v*h;c.fillStyle=color;c.beginPath();c.arc(x,Y,r,0,7);c.fill()
    }
    veil.save();veil.beginPath();veil.rect(a,b,w,h*.9);veil.clip();veil.fillStyle='#fff';
    for(const [u,v] of heaps[i]){veil.beginPath();veil.arc(a+u*w,b+h*.92-v*h*.52,v*h*.6,0,7);veil.fill()}
    veil.fillRect(a+w*.16,b+h*.74,w*.68,h*.16);veil.restore();
    const g=veil.createLinearGradient(0,b+h*.62,0,b+h*.9);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,1)');veil.fillStyle=g;veil.fillRect(a,b+h*.62,w,h*.38)
  })
}
