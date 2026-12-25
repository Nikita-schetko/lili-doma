// Ten tunes of the toy speaker. All of them were made up for this game, the notation is that of src/jukebox.js.
// `st`: which of the four bands plays it. Their order goes over the network: new ones go to the end.
export const tracks=[
  // Disco
  {st:'party',bpm:120,g:2,key:'Am',c:'Am F C G',d:'koXokoXo',p:{A:{t:'A2cAe2dc|A2cAf2ed|G2cGe2dc|B2dBg2fd'},B:{t:'e2e2dcA2|f2f2edc2|e2g2edc2|d2B2G4'}},f:'AABBA'},
  // Polka: Winter and Lili sing it
  {st:'paws',bpm:112,m:2,g:4,key:'C',p:{A:{t:'c2e2g2e2|f2e2d4|B2d2g2d2|e2d2c4',c:'C G G C'},B:{t:'a2gfe2a2|g2feg4|f2edf2a2|g2f2e4',c:'F C Dm C'}},f:'AABBAABB'},
  // An old video game
  {st:'chip',bpm:140,g:4,key:'C',c:'C Am F G',p:{A:{t:"c2g2e2g2c'2g2e2g2|c2a2e2a2c'2a2e2a2|f2a2c'2a2f2a2c'4|g2b2d'2b2g4z4"},B:{t:"e'4d'4c'4g4|a6g2e8|f4a4c'4a4|g12z4"}},f:'AABAAB'},
  // Reggae
  {st:'party',bpm:76,g:2,key:'G',c:'G C D G',r:'zBzBzBzB|zczczczc|z^FzAz^FzA|zBzBzBzB',b:'G,3B,2D3|C3E2G3|D3^F2A3|G,3B,2D3',d:'h.hhX.hh',
    p:{A:{t:'z2B2d2B2|c3BA2G2|A2^F2D2^F2|G6z2'},B:{t:'d2dBd4|e2ecG4|d2^FAd4|B2A2G4'}},f:'ABA'},
  // Waltz: a musical box
  {st:'box',bpm:138,m:3,g:2,key:'F',c:'F Dm Gm C F Bb C F',p:{A:{t:'A4c2|f4d2|_B4d2|g6|a4f2|d4_b2|g4e2|f6'},B:{t:"c'2a2f2|d4a2|_b2g2d2|e6|f2a2c'2|_b4d2|c2e2g2|f6"}},f:'ABAB'},
  // Rock
  {st:'chip',bpm:132,g:2,key:'Em',c:'Em C D Em',d:'K.hKS.hh',p:{A:{t:'e2dBe2dB|c2cdG4|A2^FAd2cA|B2GBe4'},B:{t:'g2^fge2B2|c2e2g4|^f2efd2A2|e6z2'}},f:'AABBA'},
  // Lullaby
  {st:'box',bpm:72,m:3,g:2,key:'G',p:{A:{t:'B4A2|G6|E4G2|A6|B4d2|c4A2|^F4A2|G6',c:'G Em C D G Am D G'},B:{t:'d4c2|B4G2|c4B2|A6|G4B2|E4c2|A4^F2|G6',c:'G G Am D G C D G'}},f:'AB'},
  // Latin
  {st:'party',bpm:126,g:2,key:'Dm',c:'Dm Gm A7 Dm',d:'KhoCKhCh',p:{A:{t:'A2AfzAd2|G2GdzG_B2|A2AezA^c2|d4z2A2'},B:{t:'f2edf2a2|g2fdG4|e2^cAe2g2|f2e2d4'}},f:'AABBA'},
  // Techno of paws and claws
  {st:'paws',bpm:128,g:4,key:'Am',c:'Am Am F G',p:{A:{t:'A4A2z2c4A4|A4A2z2e4c4|A4A2z2f4c4|B4B2z2d4B4'},B:{t:'a2z2a2z2e4c4|a2z2a2z2g4e4|f2z2f2z2c4A4|g2z2g2z2d4B4'}},f:'AABBA'},
  // Somebody runs after somebody
  {st:'chip',bpm:176,g:2,key:'Cm',c:'Cm Cm G7 G7 Cm Fm G7 Cm',p:{A:{t:'C_EGcG_ECz|C_EGcG_ECz|B,DGBGDB,z|B,DGBd4|_e2c2G2c2|f2c2_A2c2|G2B2d2f2|_e2d2c4'}},f:'AA+2A'}
];
