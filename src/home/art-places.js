// Walk targets leave space for the chair, armchair, ladder and fridge.
// Each lens stays in the same room as the picture, in front of whoever walked there.
const place=(x,z,tx,ty,tz,cx,cy,cz,fov)=>({x,z,look:{x:tx,z:tz},view:{x:cx,y:cy,z:cz,tx,ty,tz,fov}});
const closet={x:7.38,z:-2.55,look:{x:6.75,z:-2.60}};
export const artPlaces={
  frame:place(7.74,-3.62,6.34,1.81,-4.05,7.45,1.72,-3.98,54),
  fridge:place(4.10,-1.95,3.31,1.28,-2.026,3.96,1.26,-1.98,48),
  bed:place(8.96,-1.69,9.03,.64,-.60,8.94,1.39,-1.20,45),
  rug:place(8.19,-3.53,9.04,.025,-3.62,8.98,1.52,-3.21,44),
  shirt:closet,scarf:closet,
  toy:place(7.48,-1.94,6.82,.23,-1.80,7.43,.45,-1.66,54),
  postcard:place(8.17,.96,8.17,1.40,1.69,8.20,1.37,1.10,48)
};
