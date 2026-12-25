// The green part of the scale (gauge in play-ui.js) for a game of the right moment: every time in
// another place, now near the beginning, now in the middle, now at the end. Whoever misses three
// times running gets a little more room, whoever hits three times a little less; nobody is told.
const {min,max}=Math;
export function makeSkill({wide=.18,from=.12,to=.94,easy=1.5,hard=.72,random=Math.random}={}){
  let help=1,row=0,last=-1;
  return {
    get help(){return help},
    // `part` makes this one narrower or wider: far away .7, close by 1.3.
    zone(part=1){
      const w=min(to-from,wide*help*part),room=to-from-w;let place=Math.floor(random()*3);
      if(place===last)place=(place+1+Math.floor(random()*2))%3;
      last=place;const a=from+room*min(1,max(0,(place+random())/3));return {from:a,to:a+w,place}
    },
    // The orange part beside it: a near miss, funny but no hit.
    near:(z,edge=.07)=>[max(0,z.from-edge),min(1,z.to+edge)],
    done(hit){
      row=hit?max(1,row+1):min(-1,row-1);
      if(row<=-3)help=min(easy,help*1.14);else if(row>=3)help=max(hard,help*.92);return help
    }
  }
}
