import * as T from 'three';
import {texture} from './kit.js';

let material;

function garden(c, side) {
  const paper='#e3ddd2', ink='#988e83';
  c.fillStyle=paper;
  c.fillRect(0,0,side,side);
  c.strokeStyle=ink;
  c.lineCap=c.lineJoin='round';

  function draw(d, width=1.15, fill=false) {
    const path=new Path2D(d);
    if(fill) c.fill(path);
    c.lineWidth=width;
    c.stroke(path);
  }

  // Repeat each plant before adding the next one, preserving the stacking
  // order of the opaque paper cutouts even where two edges meet.
  function plant(shape,x,y,angle,size,mirror=1) {
    const extent=196*size;
    for (let u=x-side;u<=x+side;u+=side) for (let v=y-side;v<=y+side;v+=side) {
      if(u < -extent || u > side+extent || v < -extent || v > side+extent) continue;
      c.save();
      c.translate(u,v);
      c.rotate(angle);
      c.scale(size*mirror,size);
      shape();
      c.restore();
    }
  }

  function banana() {
    draw('M0 0 Q-10 -18 -28 -30 C-48 -50 -44 -81 -40 -96 Q-38 -101 -29 -105 L-40 -101 C-43 -140 -13 -148 -9 -179 C7 -153 30 -143 31 -119 L27 -120 Q40 -104 39 -81 L22 -90 L38 -75 Q39 -22 0 0Z',1.65,true);
    draw('M4 14 C-9 -29 6 -60 -6 -105 Q-15 -138 -9 -175 M2 14 Q-6 -18 -2 -45 T-8 -105',1.5);
    draw('M-3 -20 Q-34 -39 -40 -51 M-1 -36 Q-33 -49 -42 -62 M-1 -47 C-23 -60 -34 -58 -42 -74 M-2 -66 Q-32 -71 -42 -88 M-4 -84 Q-24 -87 -34 -98 M-6 -99 Q-27 -102 -39 -115 M-10 -112 Q-31 -118 -34 -130 M-11 -129 Q-23 -132 -26 -144 M-11 -141 L-20 -152');
    draw('M-1 -15 Q24 -35 29 -39 M-1 -31 Q21 -48 35 -50 M1 -47 Q26 -64 37 -63 M0 -60 Q15 -71 36 -75 M-3 -79 Q9 -89 34 -93 M-4 -96 Q18 -108 31 -102 M-9 -108 Q11 -116 30 -111 M-9 -123 Q9 -130 29 -125 M-11 -137 Q-1 -141 20 -139 M-11 -151 Q-1 -156 7 -152');
  }

  function splitLeaf() {
    draw('M0 0 C-13 7 -27 28 -53 12 Q-62 5 -64 -9 Q-52 -4 -36 -14 Q-67 -7 -72 -30 Q-77 -52 -68 -60 Q-51 -38 -32 -40 Q-68 -56 -62 -76 Q-58 -85 -53 -86 Q-38 -66 -24 -65 C-48 -82 -52 -101 -39 -108 L-23 -90 C-32 -111 -24 -125 2 -146 Q4 -129 26 -115 Q37 -103 18 -82 Q35 -92 38 -103 C62 -83 42 -63 28 -51 Q50 -58 58 -76 C74 -59 64 -33 38 -28 Q55 -28 70 -41 C75 -10 62 -4 40 -5 L60 1 C43 35 8 5 0 0Z',1.7,true);
    draw('M6 30 C-15 -26 15 -90 2 -141 M4 30 Q-3 8 -2 -22',1.55);
    draw('M-1 -13 Q-42 25 -58 2 M-1 -28 Q-48 -4 -69 -31 M-1 -45 Q-11 -38 -31 -40 M1 -57 Q-38 -49 -61 -68 M3 -77 Q-22 -75 -45 -96 M3 -103 Q-9 -105 -24 -117');
    draw('M-2 -15 Q22 10 55 5 M-2 -33 Q29 -8 62 -20 M0 -46 Q13 -35 41 -43 M3 -66 Q30 -58 47 -80 M4 -95 Q22 -95 27 -110 M4 -111 L12 -119');
    draw('M-20 -24 Q-36 -16 -39 -21 Q-38 -27 -20 -24Z M14 -22 Q19 -25 27 -18 Q16 -16 14 -22Z M-6 -97 Q-19 -99 -16 -104 Q-10 -106 -6 -97Z');
  }

  function fern() {
    draw('M0 9 Q28 -58 -9 -157 M-3 10 Q14 -39 4 -97',1.5);
    for(let i=0;i<6;i++) for(const s of [-1,1]) {
      const t=(i+(s>0 ? .36 : 0))/6;
      c.save();
      c.translate(35*t*(1-t)-5*t, -15-116*t);
      c.rotate(s*(1.24-.57*t)-t*.25);
      c.scale(s*(1-.35*t),1-.33*t);
      draw('M0 0 C-29 -26 6 -40 -7 -71 C8 -62 17 -15 0 0Z',1.6,true);
      draw('M0 0 Q-6 -19 -1 -34 T-6 -68 M-2 -19 L-10 -27 M-1 -26 L6 -36');
      c.restore();
    }
  }

  function bloom(petals=5) {
    for(let i=0;i<petals;i++) {
      c.save();
      c.rotate(i*Math.PI*2/petals);
      c.scale(5/petals,1+.11*Math.sin(i*4));
      draw('M-2 2 C-4 -13 -44 -40 -28 -54 Q-23 -62 -16 -59 Q-6 -71 6 -60 Q17 -65 21 -57 C43 -52 23 -20 -2 2Z',1.65,true);
      draw('M-3 -3 Q4 -30 -16 -48 M2 -6 Q14 -29 13 -46 M-7 -15 L-20 -34 M1 -26 Q0 -43 -6 -51 M18 -48 Q21 -45 19 -39');
      c.restore();
    }
    draw('M-13 -2 Q-12 -12 -3 -12 Q5 -16 13 -6 Q18 4 9 11 Q-2 17 -11 9Z',1.5,true);
    for(let i=0;i<17;i++) {
      c.save();
      c.rotate(i*2.4);
      c.translate(Math.sqrt(i)*2.55,0);
      draw('M-1 0 Q1 -3 1 1',1.4);
      c.restore();
    }
  }

  function twig() {
    draw('M0 0 C-21 30 38 49 -2 109 M-1 31 Q15 37 34 35 M10 56 L-5 54 M7 61 L12 61 M12 69 L-11 81',1.5);
    draw('M-1 55 Q-45 63 -46 24 C-34 39 -10 29 -1 55Z M-5 53 Q-23 50 -34 40',1.55,true);
    draw('M32 36 Q30 4 70 8 C53 32 63 35 32 36Z M32 35 Q45 25 52 19',1.55,true);
    draw('M-8 79 C-24 82 -36 63 -46 84 Q-19 100 -8 79Z M-8 79 L-28 81',1.55,true);
    draw('M8 61 Q25 45 59 64 Q37 85 8 61Z M9 61 Q31 62 44 65',1.55,true);
  }

  function spray() {
    draw('M0 0 Q-3 -57 -34 -107 M-8 -48 Q9 -69 6 -99 M-21 -82 Q-25 -92 -60 -93 M5 -87 L26 -109 M-3 -25 L-40 -58',1.3);
    for(const [x,y,a] of [[-34,-107,-.32],[6,-99,.32],[-60,-93,-1],[26,-109,1.12],[-40,-58,-.95]]) {
      c.save();
      c.translate(x,y);
      c.rotate(a);
      draw('M0 0 C-15 -4 -11 -17 -3 -20 Q8 -23 10 -12 Q10 -3 0 0Z',1.55,true);
      draw('M-4 -17 Q-8 -14 -6 -9 M-7 -4 L0 -7 L6 -4');
      c.restore();
    }
  }

  for(const args of [
    [31,193,-.32,1.16], [140,158,.52,1.2,-1], [258,64,-.68,1.07],
    [381,148,.52,1.1], [450,323,-.18,1.35,-1], [91,334,.88,1.27],
    [354,305,-.9,1.28], [232,457,-.44,1.13], [42,501,.14,1.11,-1],
    [376,487,-.21,1.2], [396,414,1.22,1.04,-1]
  ]) plant(banana,...args);

  for(const args of [
    [91,102,-.79,.99], [304,159,1.22,1.17,-1], [78,318,-.82,1.12],
    [219,267,.44,1.01,-1], [249,459,.38,1.08], [453,13,-.91,.88,-1]
  ]) plant(fern,...args);

  for(const args of [
    [121,185,-.22,.9], [61,462,-.62,1.04,-1], [331,363,.5,1.25,-1],
    [313,133,-.61,.95], [223,280,-.24,.87]
  ]) plant(twig,...args);

  for(const args of [
    [121,185,-.22,1.03], [379,60,.97,1.05], [331,363,.5,1.18,-1],
    [61,462,-.62,1.07,-1], [421,279,1.27,.99]
  ]) plant(splitLeaf,...args);

  for(const args of [
    [156,151,.59,.93], [341,197,-.54,.97,-1], [88,330,.55,.96],
    [479,398,.11,.96,-1], [193,491,-.48,.88]
  ]) plant(spray,...args);

  for(const args of [
    [41,62,.61,.9], [287,94,-.28,1.16,-1], [101,362,-.71,.94]
  ]) plant(bloom,...args);
  const daisy=()=>bloom(8);
  plant(daisy,403,300,.48,.81);
  plant(daisy,251,460,-.06,.71,-1);
}

export function leaves() {
  if (!material) {
    const map=texture(512,512,garden);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    material=new T.MeshLambertMaterial({map});
  }
  return material;
}
