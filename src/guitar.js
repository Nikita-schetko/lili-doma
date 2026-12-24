import * as T from 'three';
import {texture} from './kit.js';

// Four strokes per part. The second player comes in on the nearest eighth
// note without having to start a new countdown or share a wall clock.
export const beat=.42, firstStroke=.315;
function ease(x){
  const t=Math.max(0,Math.min(1,x));
  return t*t*(3-2*t)
}
function atEdge(age){
  return ease((age+firstStroke)/.29)*ease((2-firstStroke-age)/.30)
}

function makeNotes(parent){
  // Two tiny painted sprites per part, reused on alternating beats.
  const notes=[];
  for(const fill of ['#ff7351','#22c9cc']){
    const map=texture(64,64,c=>{
      c.lineCap=c.lineJoin='round';
      c.beginPath();
      c.moveTo(26,44);c.lineTo(26,15);c.lineTo(51,9);c.lineTo(51,36);
      c.bezierCurveTo(51,45,35,50,35,40);
      c.bezierCurveTo(35,34,42,32,46,33);
      c.lineTo(46,20);c.lineTo(31,24);c.lineTo(31,45);
      c.bezierCurveTo(31,55,12,60,12,50);
      c.bezierCurveTo(12,44,20,41,26,44);c.closePath();
      c.strokeStyle='#683449';c.lineWidth=8;c.stroke();
      c.strokeStyle='#fff2d7';c.lineWidth=4;c.stroke();
      c.fillStyle=fill;c.fill()
    });
    for(let i=0;i<2;i++){
      const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
      sprite.visible=false;parent.add(sprite);notes.push(sprite)
    }
  }
  return notes
}

export function guitarFX(scene){
  const body=scene.getObjectByName('Guitar'),home=body.position.clone(),rest=body.rotation.clone();
  const points=Array.from({length:12},()=>new T.Vector3());
  function samples(){
    // The neck changes height as well as depth. Project the *current*
    // strings when a second player taps to join the moving instrument.
    body.updateWorldMatrix(true,false);
    for(let i=0;i<points.length;i++)points[i].set(.22-.096*i,0,.085).applyMatrix4(body.matrixWorld);
    return points
  }
  let notes,playing=false;
  function reset(){
    if(!playing)return;
    playing=false;
    body.position.copy(home);body.rotation.copy(rest);body.updateMatrix();
    for(const n of notes)n.visible=false
  }
  function update(low,high){
    if(low===-1&&high===-1){reset();return}
    if(!notes)notes=makeNotes(body.parent);
    playing=true;
    // Slide across the cushion first, then lower the neck over the lip.
    // Both pets hold it there until the last part finishes ringing.
    const slide=Math.max(atEdge(low),atEdge(high)),drop=slide**4;
    let lift=0,tilt=0;
    for(let side=0;side<2;side++){
      const age=side?high:low,dir=side?-1:1;
      const index=Math.floor(age/beat),t=age-index*beat;
      if(age>=0){
        const kick=Math.sin(t/beat*Math.PI)*Math.exp(-t*4);
        lift=Math.max(lift,kick);
        tilt+=dir*kick*(index%2?-.8:1)
      }
      for(let i=0;i<2;i++){
        const n=notes[2*side+i],p=(t+i*beat)/.69;
        n.visible=age>=0&&index>=i&&p<1;
        if(!n.visible)continue;
        const wave=Math.sin(6*p+2.7*(index-i));
        n.position.set(home.x-.22+dir*(.23+.26*p)+.076*wave,
          home.y+.11+.83*p-.10*drop,home.z+.19+.09*p+.41*slide);
        n.scale.setScalar(.24+.072*Math.sin(p*Math.PI));
        n.material.rotation=.22*wave;
        n.material.opacity=Math.min(1,p*9,(1-p)*4,Math.max(0,(2-firstStroke-age)*7))
      }
    }
    body.position.y=home.y-.157*drop+.055*lift;
    body.position.z=home.z+.412*slide+.032*lift;
    body.rotation.x=rest.x+.36*drop+.12*lift;
    body.rotation.y=rest.y+.05*drop;
    body.rotation.z=rest.z+.099*drop+.105*tilt;
    body.updateMatrix()
  }
  return {samples,update,reset}
}
