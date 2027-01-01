import {makeArchive} from './art-archive.js';
import {draw,sheet} from './art-ink.js';

// A single private album survives trips in and out. Mount at most one
// texture source per displayed original, never a texture for the whole album.
let album=null,canvases=Object.create(null),mounted={},revision=0;
function changed(){
  const pins=album.pins(),next=Object.create(null);
  mounted={};
  for(const key in pins){
    const id=pins[key],item=album.items().find(p=>p.id===id);if(!item)continue;
    if(!canvases[id]){
      const c=sheet(512);draw(c.getContext('2d'),item);canvases[id]=c
    }
    next[id]=mounted[key]=canvases[id]
  }
  canvases=next;revision++
}
export function initOutfit(shared){
  if(!album){album=makeArchive({shared,change:changed});album.load()}
  return album
}
export const outfit=slot=>mounted[slot]||null;
export const artRevision=()=>revision;
