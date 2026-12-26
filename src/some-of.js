// Many things in one mesh cost one draw call, but all of them their triangles, also those nobody sees.
// `first[k]` tells where thing k begins in the list of corners of `g`, one number more is the end. Call the
// function with a list of 1 and 0: only the things with 1 go to the video card. The list of corners is
// written anew when that changes, not in every frame. No three in here.
export function someOf(g,first){
  const n=first.length-1,whole=g.index.array.slice(),was=new Uint8Array(n).fill(1);
  g.index.usage=35048;
  return drawn=>{
    let news=false,c=0;for(let k=0;k<n;k++)if(was[k]!==+!!drawn[k]){was[k]=+!!drawn[k];news=true}
    if(!news)return;
    for(let k=0;k<n;k++)if(was[k]){const own=whole.subarray(first[k],first[k+1]);g.index.array.set(own,c);c+=own.length}
    g.index.needsUpdate=true;g.setDrawRange(0,c)
  }
}
