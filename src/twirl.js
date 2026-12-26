// A finger that draws circles, anywhere on the picture, big or small, round or crooked. What counts is how much the
// direction of its way turns: so nobody has to hit the middle of anything. To and fro, or a straight line, is nothing.
//
// down(x,y), then move(x,y) for every new place in pixels: the angle turned since the last one in radians, on the screen
// clockwise is positive. `turns` is what has come together since down().
const {PI,atan2,hypot,abs}=Math;
export function makeTwirl({grain=7}={}){
  let x0=0,y0=0,way=null;
  const q={turns:0,on:false,
    down(x,y){x0=x;y0=y;way=null;q.turns=0;q.on=true},
    move(x,y){
      if(!q.on)return 0;const dx=x-x0,dy=y-y0;if(hypot(dx,dy)<grain)return 0;
      const a=atan2(dy,dx);x0=x;y0=y;if(way===null){way=a;return 0}
      let d=a-way;d-=2*PI*Math.round(d/(2*PI));way=a;
      // Straight back again: that is a scratch, not a circle.
      if(abs(d)>2.2)return 0;q.turns+=d;return d
    },
    up(){q.on=false;way=null}};
  return q
}
