// The room ends at the door. Only the sleeping recess continues south past it.
// All offsets in this block are relative to the centre of the room's outer box.
export const nursery={x:8.15,z:-2.7,w:3.8,d:5.4};
export const door={x:-.92,width:1.02,z:1.34};
export const niche={left:-.22,right:1.85,partition:.12,back:2.65};
export const passageEdge=niche.left-niche.partition;
export const returnWidth=passageEdge+nursery.w/2;
export const returnX=nursery.x-nursery.w/2+returnWidth/2;
export const bunkX=(niche.left+niche.right)/2,bunkZ=niche.back-.53;
export const bedCentre={x:nursery.x+bunkX,z:nursery.z+bunkZ};
export function inReturn(x,z){
  return x>=nursery.x-nursery.w/2&&x<nursery.x+passageEdge&&z>nursery.z+door.z&&z<=0;
}
