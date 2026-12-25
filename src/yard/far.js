// The backdrop: whatever one sees from the yard and never reaches. The houses all round, the school
// over the road, the lawn of the house across, the red pitch, the double road in the north.
// All of it is invented and stands here only to look good, so it may be moved about freely: nobody
// walks there, no test and no game knows these places. A family may have a backdrop of its own in
// private/street/far.json, the same keys and all of them, see build.mjs. The pictures for the
// windows of the flat show it, too: after a change run scripts/street-photo.mjs.
const made={
  // [x0,x1,z0,z1] of each wing, the one that runs along z first. The knee of a house with two wings
  // is higher. The ids are made-up numbers, number() in own.js tells what is painted.
  neighbours:[
    {id:'3',levels:10,wings:[[-80,-71.8,-36,27],[-71.8,-42.8,.6,9]]},
    {id:'10',levels:10,wings:[[-64,-55,-84,-50.8]]},
    {id:'12',levels:12,wings:[[3.4,12.6,-86,-55.2],[-27,3.4,-86,-77.6]]},
    {id:'7',levels:10,wings:[[55,63.8,50.2,65],[23.4,55,55.6,63.8]]},
    {id:'14',levels:9,wings:[[33,42,-90,-58.4],[42,61,-68,-59.6]]},
    {id:'olive',levels:9,wings:[[102,115,-30,16]]},
    {id:'tall',levels:16,wings:[[110,124,34,54]]}
  ],
  // The two that come close to the path are built like our own house. `wall`: [axis, which way it
  // looks, where], then its columns as in facade(), the third number is 1 for the bright paint and
  // 0 for grey; `gates` are doors. `end`: the blank wall with the address, `plate` is its middle.
  near:{seed:1207,houses:[
    {id:'3',wall:['z',1,9],gates:[-66.6,-50.2],cols:[
      [-71.8,-69.6,1,'win','-w--d--'],[-69.6,-67.7,1,'balk'],[-67.7,-65.5,1,'win','w--w-d-'],[-65.5,-63.3,1,'win','--d--w-','',.9],[-63.3,-61.4,1,'bay'],[-61.4,-59.5,1,'balk'],
      [-59.5,-57.6,0,'balk'],[-57.6,-55.4,0,'win','d--w--w'],[-55.4,-53.2,0,'win','-------'],[-53.2,-51.3,0,'bay'],[-51.3,-49.1,0,'win','-w-d---','',.9],[-49.1,-46.9,0,'win','w--d-w-'],[-46.9,-44.7,0,'win','--w----'],[-44.7,-42.8,0,'balk']
    ],end:{wall:['x',1,-42.8],from:.6,to:9,plate:7.3}},
    {id:'7',end:{wall:['x',-1,23.4],from:55.6,to:63.8,plate:57.4}}
  ]},
  // Simpler walls, for a look over a lawn. t: the paint of the house, p: pale, c: the white stairs
  // that stand out, with a porch and its number.
  walls:{seed:1409,list:[
    {id:'3',wall:['x',1,-71.8],cols:[
      [-3.4,.6,'c','stairs',4],[-5.3,-3.4,'p','log'],[-7.7,-5.3,'t'],[-10.1,-7.7,'t'],[-12.5,-10.1,'p'],[-14.9,-12.5,'p'],[-16.8,-14.9,'p','log'],[-20.8,-16.8,'c','stairs',5],
      [-23.2,-20.8,'t'],[-25.6,-23.2,'t'],[-27.5,-25.6,'t','log'],[-29.9,-27.5,'p'],[-32.3,-29.9,'p'],[-34.2,-32.3,'p','log'],[-36,-34.2,'t'],
      [9,11.4,'t'],[11.4,13.3,'t','log'],[13.3,15.7,'p'],[15.7,18.1,'p'],[18.1,20,'p','log'],[20,22.4,'t'],[22.4,24.8,'t'],[24.8,27,'t']
    ]},
    {id:'3',wall:['z',-1,.6],cols:[
      [-45.1,-42.8,'t'],[-47.4,-45.1,'t'],[-51.4,-47.4,'c','stairs',2],[-53.3,-51.4,'p','log'],[-55.7,-53.3,'p'],[-58.1,-55.7,'p'],[-60,-58.1,'t','log'],
      [-62.4,-60,'t'],[-64.7,-62.4,'t'],[-68.7,-64.7,'c','stairs',3],[-71.8,-68.7,'p']
    ]},
    {id:'7',wall:['z',-1,55.6],cols:[
      [23.4,25.7,'t'],[25.7,28,'t'],[28,29.9,'t','log'],[29.9,33.9,'c','stairs',2],[33.9,36.3,'p'],[36.3,38.7,'p'],[38.7,40.6,'p','log'],[40.6,43,'t'],
      [43,45.4,'t'],[45.4,49.4,'c','stairs',3],[49.4,51.3,'p','log'],[51.3,53.2,'p'],[53.2,55,'p']
    ]}
  ]},
  // The lawn of the house across: its paths, where cards may grow on it, bushes by the walls, the
  // playground, the arbour, the shed, the lamps, the trees [picture, x, z, how high].
  lawn:{
    area:[-71.8,-41.2,-27,.6],beds:[[-71.8,-68.4,-27,-21.4],[-71.8,-68.4,-16.2,-4],[-62.4,-52,-1.1,.6],[-46.8,-41.2,-1.1,.6]],
    ways:[[-66.6,-63.9,-34,-1.7],[-63.9,-36.7,-4.2,-1.9],[-52.3,-50.6,-21.2,-4.2],[-70.4,-66.6,-20.4,-17.2],[-70.4,-66.6,-3,.2],[-51,-47.8,-1.9,-.9],[-68.3,-65.1,-1.9,-.9]],
    play:[-57.6,-15.9],arbour:[-48.2,-10],shed:[-44.4,-6.8],lamps:[[-50.1,-20.6],[-59,-4.8],[-63.2,-12.4],[-43.5,-4.8]],
    trees:[['round',-61.8,-25,3.3],['slim',-69.4,-25.4,3.9],['round',-69.6,-10.6,3.4],['round',-60.6,-7.2,3.2],['slim',-54.4,-6.8,3.6],['round',-42.9,-19,3.2],['fir',-69.2,-7.4,2.6],
      ['shrub',-62.8,-22.4,1.1],['shrub',-49.4,-17.8,1.05],['shrub',-46.4,-15.4,1.1],['shrub',-57,-6.6,1],['shrub',-44.4,-12.2,1]]
  },
  // The red pitch beyond the drive, and the road in the north: its lanes, and the bushes along it.
  pitch:{x0:-43,x1:-29.2,z0:-33.2,z1:-25},
  road:{lanes:[[-44.2,-38.6]],hedge:[-46,-46.4]},
  // The school from left to right: red classrooms, the long cream block (`rooms`: how many windows
  // each has), the stair tower with the clock, the glazed hall and the gym take what is left.
  school:{x0:-52.6,x1:17,z0:89.5,z1:102.5,h:13,at:[-40,-16],rooms:[4,8]},
  // The street goes on: houses in the haze. How many storeys, colours below and above.
  haze:[[-102,-76,93,104,9,'w','r'],[-150,-122,84,95,11,'r','w'],[-130,-106,12,22,10,'p','d'],[48,80,92,102,9,'r','w']]
};
export const backdrop=typeof FAMILY!=='undefined'&&FAMILY.far||made;
export const parts=Object.keys(made)
