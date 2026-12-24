// What one hears in our stairwell, see ../lift.js: the switch of the lamp, the lift on its way
// and the bell with which it says that it is here. Cooked in the kitchen of yard-sounds.js.
export const liftGaps={'lamp-click':.6,'lift-hum':2,'lift-ding':1.2};
export function liftRecipes({tone,puff,chime}){return {
  'lamp-click'(t,g){puff(t,3100,.03,.26*g,{q:2.4});tone(t,420,.045,.1*g,{to:260,type:'triangle'});puff(t+.055,1900,.03,.12*g,{q:2})},
  // The motor far above, and the cabin that comes softly to rest.
  'lift-hum'(t,g){tone(t,74,1.5,.17*g,{to:88,type:'triangle',attack:.3});tone(t,148.6,1.4,.06*g,{to:177,attack:.35});tone(t,297,1.2,.022*g,{to:354,type:'triangle',attack:.4});puff(t,240,1.4,.09*g,{to:330,attack:.4});puff(t+1.3,190,.2,.2*g)},
  // Two notes going down, and the doors roll aside.
  'lift-ding'(t,g){chime(t,1319,.7,.15*g);chime(t+.17,1047,.95,.14*g);puff(t+.3,620,.5,.1*g,{to:980,attack:.16});puff(t+.86,300,.1,.16*g)}
}}
