// The way of a child from the first screen to what one plays alone: «Играть вместе», «Играть одному»,
// one of the three cards. Not a test. `card`: 'yard-start' the yard, 'start' the bones, 'free' the flat.
// The window may be open already, and while the common yard does not answer it shows the cards at once.
async function openAlone(p,how='tap'){
  await p.waitForFunction(()=>document.getElementById('loading').hidden);
  if(!await p.isVisible('#lobby'))await p[how]('#duo');
  await p.waitForSelector('#lobby-alone:visible, #solo:visible');
  if(!await p.isVisible('#solo'))await p[how]('#lobby-alone');
  await p.waitForSelector('#solo:visible')
}
async function alone(p,card,how='tap'){
  if(['yard-start','start','free'].indexOf(card)<0)throw Error('no such card: '+card);
  await openAlone(p,how);await p[how]('#'+card);
  await p.waitForSelector('#lobby',{state:'hidden'})
}
module.exports={openAlone,alone};
