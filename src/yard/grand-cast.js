import {makeMegane} from './megane.js';
import {makeGrand} from './grandfolk.js';

// The car and the two people of grand.js as models. Everything that knows how they are built is in
// this one file.
//   castCar(season)      the car of the contract. `shadow`: a mesh of it that throws the still shadow
//   castFolk(id,season)  {root,update(dt,p),hand:{l,r},head,sitting,book?,settle?}: `p` as in grand.js.
//                        sitting {y,z}: its root seen from the top of the cushion, up and ahead
export function castCar(season){const car=makeMegane(season);return Object.assign(car,{shadow:car.root.getObjectByName('Megane body')})}

// In the car her hands hold the book higher than her own `read` does: so one sees it from outside.
export function castFolk(id,season){
  const m=makeGrand(id,season),q={},tune=p=>{Object.assign(q,p);q.read=0;return q};
  return Object.assign({},m,{book:null,update:(dt,p)=>m.update(dt,tune(p)),settle:p=>m.settle(tune(p))})
}
// A place on a model, see `rough` in grand-kit.js for the names. Of two the right one comes first.
export function point(m,part,n,out){
  const o=m.points[part]||m.points.chest;return (Array.isArray(o)?o[n<0?0:1]:o).getWorldPosition(out)
}
