// The lie of the land: how high the earth is at (x,z), for everybody. No three and no page in
// here: the walk, the lens, the map and a test ask the very triangles that ground.js draws.
//
// How the hill gets into the game. For the logic the whole world is flat: `a.y` of a body is how
// high it is ABOVE THE GROUND UNDER IT (floorY when it stands), in walk.js, in every game and on the
// way to the other players. So a leap, a film or a game needs not know where it plays. Whoever
// draws adds heightAt(x,z) as the very last thing: put() for bodies, `project` for the page, the
// one place where an effect writes its points. And whoever reads a place off a model (a nose, a
// palm) takes it away again. Off the hill it is exactly 0, there everything is as it always was.
const {sin,min,max,floor,hypot}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),ease=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
// From 0 to 1 with soft ends and an even middle: nowhere steeper than 1/(1-a).
const even=(u,a=.15)=>u<=0?0:u>=1?1:u<a?u*u/(2*a*(1-a)):u>1-a?1-(1-u)*(1-u)/(2*a*(1-a)):(u-a/2)/(1-a);

// Half a metre from post to post where one can walk, two metres where one only looks. Beside the
// new path along the end wall it begins two metres later: `cut`.
export const bank={x0:18,x1:46,z0:-36,z1:40,cut:{x:20,z:23}};
const line=(from,...parts)=>{const l=[from];for(const [to,by] of parts)while(l[l.length-1]<to-1e-6)l.push(l[l.length-1]+by);return l};
export const xs=line(bank.x0,[30,.5],[34,1],[bank.x1,2]),zs=line(bank.z0,[2,2],[30,.5],[bank.z1,1]);
// Which square of the mesh a place is in: a table of half metres, so nobody has to search.
const table=l=>{const t=[];for(let v=l[0],i=0;v<l[l.length-1];v+=.5){while(l[i+1]<=v+1e-6)i++;t.push(i)}return t};
const nx=xs.length,nz=zs.length,inX=table(xs),inZ=table(zs),ix=x=>inX[floor((x-bank.x0)*2)],iz=z=>inZ[floor((z-bank.z0)*2)];

// The top: flat, with a bench. The even run for sledges leads from it down to a flat landing.
export const crest={x:31.2,z:12.4,r:2.6};
export const run={from:{x:31,z:15.4},to:{x:24.8,z:36.6},half:1.7};
// Where feet have worn the grass away. `gully` is a
// groove full of pale sand, which widens into a fan below, right behind the bench at the path.
// `steps` goes straight up from the playground, `foot` from the landing over to the end of the path.
export const tracks={
  gully:[[20.6,26.1],[22.3,25.6],[24,24.2],[25.5,21.9],[26.8,19.2],[27.9,16.6],[28.9,14.3]],
  steps:[[15.7,9.05],[18.2,9.05],[20.6,9.4],[23.4,10.1],[26.4,11.2],[29,12]],
  foot:[[24.9,37.4],[23.4,39.6],[21.6,41.6],[20.1,43.4]]
};
export const fan={x:21,z:26.1,r:1.75};
// How far from a track, and how far along it (0 below, 1 at the top).
const beside={d:0,u:0};
export function nearTrack(list,x,z){
  let best=1e9,at=0;
  for(let i=1;i<list.length;i++){
    const [ax,az]=list[i-1],[bx,bz]=list[i],vx=bx-ax,vz=bz-az,u=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz)),d=hypot(x-ax-vx*u,z-az-vz*u);
    if(d<best){best=d;at=(i-1+u)/(list.length-1)}
  }
  beside.d=best;beside.u=at;return beside
}
const HIGH=4,long=hypot(run.to.x-run.from.x,run.to.z-run.from.z),ux=(run.to.x-run.from.x)/long,uz=(run.to.z-run.from.z)/long,bend=-ux/uz;
// The middle of the ridge. South of the top it leans over towards the house, with the run.
const middle=z=>{const v=z-run.from.z+1.5;return v<=0?31.35:31.35-bend*(v<3?v*v/6:v-1.5)};
// The run: it tips over softly, goes down evenly and takes its time to end.
const slip=u=>{const a=.14,b=.34,k=1/(1-(a+b)/2);return u<=0?0:u>=1?1:u<a?k*u*u/(2*a):u>1-b?1-k*(1-u)*(1-u)/(2*b):k*(u-a/2)};
// How high the ridge is along its length: a wavy bank in the north, the top, then the run. That one
// is level across, so nothing on it slides off to the side.
function ridge(x,z){
  if(z>8.6)return HIGH*(1-slip(((x-run.from.x)*ux+(z-run.from.z)*uz+1)/(long+1)));
  const old=3.8*(.84+.1*sin(z*.19+x*.12)+.06*sin(z*.43-x*.31))*ease(bank.z0,-23,z);
  return old+(HIGH-old)*ease(1,8.6,z)
}
export function swell(x,z){
  const c=middle(z),h=ridge(x,z);if(!(h>0))return 0;
  const west=18.05+(20.15-18.05)*ease(18,23,z),east=45.8-7*ease(14,34,z),flat=2.35-.45*ease(15,20,z);
  const d=x<c?c-flat-x:x-c-flat,y=d<=0?h:h*(1-even(d/(x<c?c-flat-west:east-c-flat)));if(!(y>0))return 0;
  // Nobody has ever rolled this earth: humps and hollows, but not where one slides or sits.
  const t=(x-run.from.x)*uz-(z-run.from.z)*ux,wild=ease(.1,.9,y)*(z>13?ease(run.half,run.half+1.6,t<0?-t:t):1)*ease(crest.r,crest.r+2,hypot(x-crest.x,z-crest.z));
  const q=nearTrack(tracks.gully,x,z),groove=(1-ease(.2,1.45,q.d))*ease(0,.2,q.u)*(1-ease(.8,1.02,q.u));
  return max(0,y+wild*(.075*sin(x*1.35+z*.6)*sin(z*1.1-x*.35+1)+.03*sin(x*2.3-z*1.7))-.22*groove)
}
// The posts are asked for a few hundred times in every frame, so they are worked out once.
const posts=new Float32Array(nx*nz);
export const rim=(i,j)=>i<=0||j<=0||i>=nx-1||j>=nz-1||zs[j]>=bank.cut.z&&xs[i]<=bank.cut.x;
for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)posts[j*nx+i]=rim(i,j)?0:swell(xs[i],zs[j]);
export const post=(i,j)=>posts[j*nx+i];
export function heightAt(x,z){
  if(!(x>bank.x0&&z>bank.z0&&x<bank.x1&&z<bank.z1))return 0;
  const i=ix(x),j=iz(z),k=j*nx+i,u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]),a=posts[k],d=posts[k+nx+1];
  return u>v?a+(posts[k+1]-a)*(u-v)+(d-a)*v:a+(posts[k+nx]-a)*(v-u)+(d-a)*u
}
// Which way it goes up here and how steeply, in metres per metre: over the length of a body, so
// that nobody nods from one triangle to the next. The same object every time.
const up={x:0,z:0};
export function gradeAt(x,z,r=.36){
  if(x<bank.x0-r||z>bank.z1+r||x>bank.x1+r||z<bank.z0-r){up.x=up.z=0;return up}
  up.x=(heightAt(x+r,z)-heightAt(x-r,z))/(2*r);up.z=(heightAt(x,z+r)-heightAt(x,z-r))/(2*r);return up
}
// For a thing that belongs to the scene itself: its `position` stays metres over the ground, only
// its matrix goes up with the hill. `tilt` 1: it lies along the slope as well. Call it every frame.
export function raise(o,tilt=0){
  const p=o.position,h=heightAt(p.x,p.z);
  if(!h){o.matrixAutoUpdate=true;return}
  o.matrixAutoUpdate=false;o.updateMatrix();const m=o.matrix.elements;
  if(tilt){const g=gradeAt(p.x,p.z);for(let i=0;i<12;i+=4)m[i+1]+=tilt*(g.x*m[i]+g.z*m[i+2])}
  m[13]+=h;o.matrixWorldNeedsUpdate=true
}
// How steep it is on the way (dx,dz), a direction of length 1: above 0 it goes uphill.
export const climb=(x,z,dx,dz)=>{const g=gradeAt(x,z);return g.x*dx+g.z*dz};
export const steep=(x,z)=>{const g=gradeAt(x,z);return hypot(g.x,g.z)};
// Uphill one is a little slower, downhill a little faster.
export const stride=k=>k>0?1-min(.26,k*.6):1+min(.12,-k*.28);
// How much a lens at `a` has to rise so that no earth lies between it and `b`, both in the world.
export function hidden(ax,ay,az,bx,by,bz,gap=.12){
  let most=0;if(max(ax,bx)<bank.x0)return 0;
  for(let i=0;i<9;i++){const u=i/10,k=heightAt(ax+(bx-ax)*u,az+(bz-az)*u)+gap-(ay+(by-ay)*u);if(k>0)most=max(most,k/(1-u))}
  return most
}
