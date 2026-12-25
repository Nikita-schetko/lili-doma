// World origin matches the living room entrance. One metre spans 60 SVG units.
// Keep the floor, touch target and marker labels in agreement around the
// recess. Its partition spans x = 684.6 .. 691.8 in map coordinates.
const outlines = {
  playroom: {
    path: 'M591 128H819V452H691.8V370.4H591Z',
    contains: p => p.x>=591 && p.x<=819 && p.y>=128 && p.y<452 && (p.y<370.4 || p.x>=691.8)
  },
  passage: {
    path: 'M295.5 452H591V370.4H684.6V452H819V563H295.5Z',
    contains: p => (p.x>=295.5 && p.x<=819 && p.y>=452 && p.y<=563) ||
      (p.x>=591 && p.x<=684.6 && p.y>=370.4 && p.y<452)
  }
};

const plan = `<defs>
 <pattern id="liweave" width="10" height="16" patternUnits="userSpaceOnUse"><rect width="10" height="16" fill="#f5dec1"/><path stroke="#db8678" stroke-width="4" d="M0 2h10"/><path stroke="#789eac" stroke-width="3" d="M0 10h10"/></pattern>
 <pattern id="litile" width="17" height="17" patternUnits="userSpaceOnUse"><rect width="17" height="17" fill="#ddf0f3"/><path fill="none" stroke="#c7e2e6" d="M0 17V0H17"/></pattern>
 <pattern id="lifloral" width="23" height="23" patternUnits="userSpaceOnUse">
 <rect width="23" height="23" fill="#695962"/>
 <g fill="#f6dcb9"><ellipse cx="11.5" cy="11.5" rx="2.4" ry="9"/><ellipse cx="11.5" cy="11.5" rx="9" ry="2.4"/><ellipse cx="11.5" cy="11.5" rx="9" ry="2" transform="rotate(45 11.5 11.5)"/><ellipse cx="11.5" cy="11.5" rx="9" ry="2" transform="rotate(-45 11.5 11.5)"/></g>
 </pattern>
 <g id="lipaw" fill="#14816e"><ellipse cx="0" cy="4" rx="9" ry="7"/><ellipse cx="-10" cy="-3" rx="3.4" ry="4.1"/><ellipse cx="10" cy="-3" rx="3.4" ry="4.1"/><ellipse cx="-4" cy="-9" rx="3.4" ry="4.6"/><ellipse cx="4" cy="-9" rx="3.4" ry="4.6"/></g>
 <g id="liplant"><circle r="12" fill="#b9906c"/><g fill="#539777"><ellipse rx="15" ry="7"/><ellipse rx="7" ry="15"/></g><circle cx="-5" cy="-2" r="5" fill="#e75475"/><circle cx="4" cy="4" r="5" fill="#ef6a7c"/><circle cx="4" cy="-6" r="4" fill="#ffb9aa"/></g>
 <g id="liblock" stroke="#9e7062">
  <rect width="16" height="12" rx="2" fill="#e98772"/><rect x="-10" y="17" width="12" height="13" rx="2" fill="#79abba"/><rect x="12" y="22" width="14" height="12" rx="2" fill="#ffd16b"/>
 </g>
 <style>
 .lili-map text{font:900 25px Nunito,"Arial Rounded MT Bold",sans-serif;fill:#60392f}
 .lili-map .heading{font-size:37px;letter-spacing:-.8px}
 .lili-map .hint{font-size:25px;fill:#956043}
 .lili-map .wall{fill:none;stroke:#6b473d;stroke-width:7;stroke-linejoin:round}
 .lili-map .map-opening{fill:none;stroke:#1a9c8e;stroke-width:6;stroke-linecap:round}
 .lili-map .glass{fill:#a1e2ed;stroke:#4596ac;stroke-width:2}
 .lili-map .linen{stroke:#b1937c;stroke-width:1.6;fill:#fffaf1}
 .lili-map .wash{stroke:#82b0bc;stroke-width:1.7;fill:#fffef8}
 .lili-map .target{outline:none;cursor:pointer;touch-action:manipulation;touch-action:pan-y}
 .lili-map .target .area{fill:transparent;stroke:none;stroke-linejoin:round}
 .lili-map .target:focus .area,.lili-map .target:active .area{stroke:#118576;stroke-width:6;fill:#00ab93;fill-opacity:.12}
 @media(hover:hover){.lili-map .target:hover .area{fill:#fff3a1;fill-opacity:.28;stroke:#118576;stroke-width:4}}
 </style>
 <linearGradient id="liGold" x1="0" x2="0" y1="0" y2="1">
  <stop stop-color="#fffa9e"/><stop offset=".42" stop-color="#ffd04a"/><stop offset="1" stop-color="#ff961d"/>
 </linearGradient>
 <g id="liBone" stroke-linejoin="round" transform="rotate(-29)">
  <path d="M-13-7C-15-21-36-17-28-1C-41 10-23 23-14 8H14C24 23 41 8 28-1C37-17 15-21 13-7Z" stroke="#fffdf1" stroke-width="11" fill="#fffdf1"/>
  <path d="M-13-7C-15-21-36-17-28-1C-41 10-23 23-14 8H14C24 23 41 8 28-1C37-17 15-21 13-7Z" fill="url(#liGold)" stroke="#904528" stroke-width="3.3"/>
  <path d="M-24-9q3-3 6 0M-8-3H9M19-9q3-2 5 1" fill="none" stroke="#fff9b3" stroke-width="3.6" stroke-linecap="round"/>
 </g>
 <g id="liDog" stroke="#573932" stroke-width="2.2" stroke-linejoin="round">
  <circle cy="2" r="37" fill="#bf7043" stroke="none"/>
  <circle r="35" fill="#50c9bb" stroke="#fff8dc" stroke-width="6"/>
  <g transform="rotate(-9)">
   <path fill="#453641" d="M-17-15Q-26-16-27-6Q-36 0-28 9Q-28 19-15 14H17Q28 20 28 10Q38 3 28-7Q24-16 17-15Z"/>
   <ellipse cy="1" rx="21" ry="22" fill="#bbb0ad"/>
   <path d="M-21-8Q-29-16-19-22Q-17-30-8-26Q0-34 8-26Q19-30 20-21Q31-14 20-8Q14-4 8-8Q1-4-5-9Q-15-3-21-8Z" fill="#e3d4c2"/>
   <path d="M-15-18q5-5 9-1m5-3q4-4 8 0" stroke="#fff4d9" stroke-width="3.6" stroke-linecap="round" fill="none"/>
   <g stroke="none">
    <ellipse cx="-10" cy="0" rx="4.9" ry="5.6" fill="#35272a"/><ellipse cx="10" cy="0" rx="4.9" ry="5.6" fill="#35272a"/>
    <circle cx="-11.4" cy="-2" r="1.9" fill="white"/><circle cx="8.6" cy="-2" r="1.9" fill="white"/>
    <ellipse cx="-15" cy="7" rx="4.2" ry="2.7" fill="#f49e95"/><ellipse cx="15" cy="7" rx="4.2" ry="2.7" fill="#f49e95"/>
    <ellipse cy="11" rx="14" ry="10" fill="#ffe6c8"/>
   </g>
   <path d="M-4 14Q-5 26 1 24Q7 25 6 13" fill="#f7697e"/>
   <path d="M-9 12Q-5 17 0 12Q5 17 10 11M0 13V9" stroke-linecap="round" fill="none"/>
   <ellipse cy="7" rx="5" ry="3.3" fill="#3b2a2e"/>
  </g>
 </g>
</defs>
<g aria-hidden="true" pointer-events="none">
<rect width="880" height="825" rx="32" fill="#fff3d5"/>

<text x="56" y="100" class="hint">Нажми на комнату</text>
<!-- 60 px/m. Origin is the centre of the sitting room doorway (216,452). -->
<rect x="60" y="128" width="312" height="324" fill="#c3ebdf"/>
<rect x="372" y="47" width="219" height="111" fill="#e1f2d6"/>
<rect x="372" y="158" width="219" height="294" fill="#ffdfbf"/>
<path fill="#ffd7d2" d="${outlines.playroom.path}"/>
<path fill="#ffe2b5" d="M136.5 452H295.5V764H136.5Z ${outlines.passage.path}"/>
<path fill="url(#litile)" d="M295.5 563H532.5V695H295.5Z"/>
<g opacity=".88">
<!-- Living room, soft rug, right-facing wall with sofa, cabinet, pram. -->
<rect x="95" y="158" width="168" height="264" rx="11" fill="#f9eee4" stroke="#c8baac" stroke-width="1.6"/>
<path fill="#c3deea" d="M96 337q47-32 90 16t75 16v42q0 10-10 10H106q-10 0-10-10Z"/>
<path fill="#f7c9cb" d="M96 195q22 28 57 17t44-51h-92q-9 0-9 10ZM261 311q-20 3-37 22t37 20Z"/>
<use xlink:href="#liblock" transform="translate(147 173) rotate(-8)"/>
<use xlink:href="#liblock" transform="translate(179 209) rotate(19) scale(.73)"/>
<g stroke="#498c83" stroke-width="1.65">
 <rect x="304" y="171" width="64" height="192" rx="8" fill="#7fbdad"/>
 <rect x="307" y="180" width="46" height="84" rx="6" fill="#ace1ca"/>
 <rect x="307" y="268" width="46" height="84" rx="6" fill="#ace1ca"/>
 <rect x="352" y="177" width="13" height="179" rx="5" fill="#93cdb9"/>
</g>
<g transform="translate(331 313) rotate(-11)" stroke="#8d542f" stroke-width="1.4">
 <rect x="-2.7" y="-52" width="5.4" height="47" fill="#8d623f"/>
 <rect x="-4.6" y="-61" width="9.2" height="12" rx="3" fill="#c28051"/>
 <path d="M-9 -2C-3 -7-18 -19 0 -20C18 -19 3 -7 9 -2C21 9 10 18 0 18C-10 18-21 9-9-2Z" fill="#edac53"/>
 <circle cy="-5" r="4" fill="#57443d"/><path d="M-5 8h10"/>
</g>
<g class="linen"><rect x="326" y="372" width="42" height="65" rx="3"/><path d="M327 404h40M332 392v7m0 9v7"/></g>
<g transform="translate(295 406) rotate(-12)"><rect x="-13" y="-19" width="26" height="39" rx="9" fill="#f2a8b0" stroke="#b97679" stroke-width="2"/><rect x="-9" y="-12" width="18" height="27" rx="5" fill="#fff0d8"/><path d="M-13 -7q0-19 13-14Q13-26 13-7Z" fill="#eb95a1"/><path d="M-14 7v21h28V7" fill="none" stroke="#b97679" stroke-width="2"/></g>
<use xlink:href="#liplant" transform="translate(323 151) scale(.85)"/>
<!-- Kitchen, fitted cabinets, sink, cooker, table, refrigerator. -->
<g class="linen">
 <rect x="553" y="197" width="35" height="236" rx="2"/>
 <path d="M554 233h33M554 274h33M554 315h33M554 355h33M554 395h33"/>
 <rect x="555" y="236" width="30" height="36" rx="2" fill="#49414a"/>
 <g stroke="#e1c9a5" fill="none"><circle cx="563" cy="246" r="4.8"/><circle cx="577" cy="246" r="4.8"/><circle cx="563" cy="261" r="4.8"/><circle cx="577" cy="261" r="4.8"/></g>
 <rect x="558" y="323" width="22" height="27" rx="4" fill="#c2d4d8"/><path d="M584 343v-7h-10" stroke="#879795" fill="none"/>
 <rect x="375" y="310" width="39" height="41" rx="3"/><path d="M411 315v31"/>
</g>
<g stroke="#997466" stroke-width="1.6">
 <rect x="376" y="181" width="47" height="129" rx="8" fill="#9c8884"/>
 <rect x="385" y="187" width="35" height="56" rx="6" fill="#c6afaa"/>
 <rect x="385" y="247" width="35" height="56" rx="6" fill="#c6afaa"/>
 <circle cx="440" cy="265" r="27" fill="#fffaf0"/>
 <circle cx="446" cy="259" r="8" fill="#ffd276"/><circle cx="432" cy="270" r="4.5" fill="#e58663"/>
 <rect x="419" y="298" width="16" height="15" rx="3" fill="#fff8e5"/>
</g>
<use xlink:href="#liplant" transform="translate(572 418) scale(.72)"/>
<!-- Balcony. -->
<rect x="394" y="93" width="126" height="52" rx="4" fill="url(#liweave)" opacity=".74"/>
<use xlink:href="#liplant" transform="translate(487 61) scale(.85)"/>
<g transform="translate(563 86) rotate(-19)"><rect x="-17" y="-17" width="34" height="35" rx="6" fill="#92bdd7" stroke="#7191a8" stroke-width="2"/><rect x="-19" y="-20" width="38" height="6" rx="2" fill="#fff" stroke="#7191a8"/></g>
<!-- Children's room. -->
<rect x="728.4" y="179" width="73.2" height="126" rx="3" fill="url(#lifloral)" stroke="#765b5a" stroke-width="2"/>
<g class="linen">
 <rect x="594" y="168" width="36" height="81" rx="3"/>
 <rect x="637" y="194" width="28" height="29" rx="4"/>
 <rect x="661" y="193" width="6" height="32" rx="2" fill="#e97c86"/>
 <rect x="594" y="264" width="36" height="64" rx="2"/>
 <path d="M595 296h34M624 285v7m0 9v7"/>
 <rect x="785.4" y="135.8" width="31.8" height="75" rx="2"/>
 <path d="M786 173h29"/>
</g>
<g stroke-width="6">
 <path d="M789 143h20m-20 22h18m-18 15h18m-18 21h20" stroke="#ea8b65"/>
 <path d="M789 150h23m-23 37h21" stroke="#67a39d"/>
 <path d="M789 157h19m-19 37h23" stroke="#e4ba5c"/>
</g>
<g transform="translate(796.8 233)">
 <circle r="14" fill="#d3b091" stroke="#b49073" stroke-width="2"/>
 <circle cx="5" cy="-4" r="6" fill="#a881c3"/><circle cx="-5" cy="-1" r="6" fill="#fff3d6"/><circle cx="2" cy="6" r="5" fill="#ecaa5d"/>
</g>
<g transform="translate(787.2 281.6) rotate(13)" stroke="#b97167" stroke-width="1.8">
 <circle r="26" fill="#fca092"/>
 <rect x="-24" y="-16" width="39" height="32" rx="12" fill="#ffccad"/>
 <path d="M-18-18Q22-33 22 0T-18 18" fill="none" stroke="#ffbaa4" stroke-width="6" stroke-linecap="round"/>
 <path d="M-9-8Q-15 0-9 8" fill="none" stroke="#fff0cc" stroke-width="3" stroke-linecap="round"/>
</g>
<!-- Bed in the open recess. The pillow faces the entrance, ladder faces north. -->
<rect class="linen" x="693" y="386.6" width="121.2" height="60" rx="4"/>
<pattern id="liSprigs" width="22" height="21" patternUnits="userSpaceOnUse">
 <rect width="22" height="21" fill="#ffc098"/>
 <path d="M7 19Q12 13 13 6" fill="none" stroke="#71865d" stroke-width="1.5"/>
 <path d="M10 14Q3 14 4 6Q11 7 10 14M10 16Q12 9 20 11Q19 17 10 16" fill="#889d70"/>
 <circle cx="14" cy="5" r="3.5" fill="#e47465"/><circle cx="14" cy="5" r="1.5" fill="#fff6d5"/>
</pattern>
<rect x="697" y="390.6" width="113.2" height="52" rx="3" fill="url(#liSprigs)"/>
<path d="M765 391q5 12 2 26t2 25h-44q-4-12-2-26t-1-25Z" fill="#c4b9ad" stroke="#a39486" stroke-width="1.5"/>
<path d="M759 397h-20m19 12h-18m16 14h-17m21 12h-20" stroke="#ded5c8" stroke-width="2" stroke-linecap="round"/>
<path d="M732 391q-2 12 0 25t-1 26h-9q-4-13-2-27t-1-24Z" fill="#e1dbcf" stroke="#a9998c" stroke-width="1.4"/>
<rect x="700" y="397" width="17" height="39" rx="5" fill="#b1afb3" stroke="#8d8587" stroke-width="1.5"/>
<path d="M706 402q-3 2-2 6v18" stroke="#dcdada" stroke-width="2" stroke-linecap="round" fill="none"/>
<g fill="none" stroke-linecap="round" stroke="#9d8272" stroke-width="6">
 <path id="liLadder" d="M781 377h27m-27 14h27m-24-14v14m7-14v14m7-14v14m7-14v14"/>
 <use xlink:href="#liLadder" stroke="white" stroke-width="3.4"/>
</g>
<circle cx="605" cy="234" r="6" fill="#ee7883"/>
<path d="M604 216l21-2-2-18-22 2Z" fill="#fffdf0" stroke="#ccaf96"/>
<use xlink:href="#liblock" transform="translate(646 156) rotate(9) scale(.77)"/>
<!-- Hall. -->
<g class="linen">
 <rect x="140" y="460" width="29" height="200" rx="2" fill="#c7e1e6"/>
 <path d="M140 500h29m-29 40h29m-29 40h29m-29 40h29"/>
 <path d="M146 486l14-16m-14 58 14-16m-14 58 14-16m-14 58 14-16m-14 58 14-16" stroke="white" stroke-width="3"/>
 <rect x="140" y="663" width="29" height="57" rx="3" fill="#d7ac89"/>
 <rect x="144" y="666" width="21" height="50" rx="6" fill="#ffe0bc"/>
</g>
<rect x="256" y="598" width="35" height="49" rx="8" fill="#987768" stroke="#684e47" stroke-width="2"/>
<rect x="260" y="602" width="26" height="41" rx="6" fill="#ceb1a0"/>
<use xlink:href="#lipaw" transform="translate(273 624) rotate(-15) scale(.65)"/>
<g fill="#72b0c4" stroke="#548697"><circle cx="266" cy="668" r="6"/><circle cx="282" cy="668" r="6"/></g>
<!-- Bathroom and WC. -->
<g class="wash">
 <rect x="304" y="646" width="124" height="41" rx="5"/>
 <rect x="308" y="650" width="116" height="33" rx="14" fill="#e0f2f5"/>
 <circle cx="409" cy="666" r="3" fill="#80acbc"/>
 <rect x="305" y="613" width="29" height="25" rx="5"/><ellipse cx="319" cy="625" rx="10" ry="8" fill="#ddf0f3"/>
 <rect x="470" y="663" width="29" height="20" rx="5"/>
 <ellipse cx="484.5" cy="646" rx="15" ry="21"/><ellipse cx="484.5" cy="645" rx="9" ry="13" fill="#e0f2f5"/>
</g>
<rect x="400" y="566" width="33" height="28" rx="10" fill="#e6bd83" stroke="#a87b45" stroke-width="2"/><rect x="405" y="571" width="23" height="18" rx="8" fill="#fff5e2"/><circle cx="412" cy="581" r="5" fill="#f58377"/><circle cx="421" cy="579" r="5" fill="#8cc3dd"/>
<!-- Wall openings. -->
</g>
<g class="wall">
 <path d="M187 128H60V452H168M264 452H443.1M519.9 452H591M591 370.4H619.2M680.4 370.4H688.2V452H819V128H770M640 128H591M315 128H372"/>
 <path d="M372 452V47H591V452M372 158H404.25M449.55 158H453.27M517.29 158H591"/>
 <path d="M136.5 452V764H183M249 764H295.5V563H334.8M397.2 563H453.3M515.7 563H819V452M436.5 563V695M295.5 695H532.5V563"/>
</g>
<g class="glass">
 <rect x="187" y="124" width="128" height="8"/><path d="M251 124v8"/>
 <rect x="640" y="124" width="130" height="8"/><path d="M705 124v8"/>
 <rect x="404.25" y="154" width="45.3" height="8"/>
 <rect x="386" y="43" width="190" height="8"/><path d="M433 43v8m48-8v8m48-8v8"/>
</g>
<g class="map-opening">
 <path d="M168 452h96M443.1 452h76.8M619.2 370.4h61.2M453.27 158h64.02M334.8 563h62.4M453.3 563h62.4M183 764h66"/>
</g>
<text x="216" y="804" text-anchor="middle">Вход</text>
</g>`;

const boneLegend = `<use xlink:href="#liDog" transform="translate(608 623) scale(.9)"/>
<text x="661" y="632">Лили</text>
<use xlink:href="#liBone" transform="translate(608 702) scale(.83)"/>
<text x="661" y="711">Косточка</text>`;

const toyIcons = `<defs>
 <linearGradient id="liLavender" x1="0" y1="0" x2=".3" y2="1">
  <stop stop-color="#f5dbff"/><stop offset=".65" stop-color="#d7a4ef"/><stop offset="1" stop-color="#b77cd4"/>
 </linearGradient>
 <g id="liBunny" stroke-linejoin="round" stroke-linecap="round">
  <path fill="#fffdf1" stroke="#fffdf1" stroke-width="10" d="M-19-17C-35-39-9-48-5-20H4C5-46 34-39 18-15Q31-3 15 9C35 33 15 36 7 30H-8C-19 37-34 28-17 10Q-32-2-19-17Z"/>
  <g fill="url(#liLavender)" stroke="#694178" stroke-width="3">
   <ellipse cy="16" rx="16" ry="14"/>
   <ellipse cx="-14" cy="16" rx="7.5" ry="10" transform="rotate(20 -14 16)"/>
   <ellipse cx="14" cy="16" rx="7.5" ry="10" transform="rotate(-20 14 16)"/>
   <ellipse cx="-14" cy="25" rx="9" ry="7.5"/><ellipse cx="14" cy="25" rx="9" ry="7.5"/>
   <path d="M-18-15C-35-40-8-47-6-20Q0-21 5-20C8-48 34-38 18-15C32 5 14 12 0 12C-19 12-31 2-18-15Z"/>
  </g>
  <g fill="#fa8fb9">
   <ellipse cx="-14" cy="-25" rx="3.5" ry="8" transform="rotate(-20 -14 -25)"/>
   <ellipse cx="14" cy="-25" rx="3.5" ry="8" transform="rotate(20 14 -25)"/>
   <ellipse cx="-15" cy="25" rx="4.6" ry="3.8"/><ellipse cx="15" cy="25" rx="4.6" ry="3.8"/>
   <ellipse cx="-15" cy="2" rx="4" ry="2.4"/><ellipse cx="15" cy="2" rx="4" ry="2.4"/>
  </g>
  <g fill="#fff1dc"><ellipse cy="3" rx="9" ry="6"/><ellipse cy="22" rx="6" ry="5"/></g>
  <g fill="#4c2b49"><ellipse cx="-9" cy="-5" rx="3.5" ry="4.2"/><ellipse cx="9" cy="-5" rx="3.5" ry="4.2"/>
   <path d="M-3 0Q0-2 3 0Q0 6-3 0Z"/></g>
  <g fill="white"><circle cx="-10" cy="-6" r="1.3"/><circle cx="8" cy="-6" r="1.3"/></g>
  <path d="M-5 4Q-3 7 0 4Q3 7 5 4" fill="none" stroke="#532943" stroke-width="1.6"/>
  <path d="M0 13Q-12 4-10 17Q-9 21 0 16Q11 22 10 14Q10 7 0 13Z" fill="#54dcc9" stroke="#2d807e" stroke-width="2.3"/>
 </g>
 <g id="liDuck" stroke="#98511f" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-3-26C14-26 16-9 11-3Q23-2 29-9C39 8 27 27 3 27C-15 27-28 18-23 2Q-44-8-23-14Q-19-25-3-26Z" fill="#fffdf1" stroke="#fffdf1" stroke-width="11"/>
  <path d="M-18 0C-30-10-19-26-6-25Q-6-31-1-28C0-32 9-25 8-21C15-17 16-8 10-3Q23-2 29-9C38 6 26 26 5 26C-14 27-29 20-19 4Z" fill="url(#liGold)" stroke-width="3"/>
  <path d="M-21-9Q-26-7-32-9C-36 0-23 6-14-1Q-19-3-21-9Z" fill="#ff8b29" stroke-width="2.6"/>
  <path d="M-3 8C4 0 13 10 23 4C20 20 2 21-3 12" fill="#ffdb4d" stroke="#db8621" stroke-width="2.4"/>
  <ellipse cx="-12" cy="-12" rx="4.2" ry="5" fill="#42262e" stroke="none"/>
  <circle cx="-13" cy="-13" r="1.55" fill="white" stroke="none"/>
  <ellipse cx="-6" cy="-5" rx="4.4" ry="2.7" fill="#ff9760" stroke="none"/>
  <path d="M-11-19Q-6-22-2-20M-15 9Q-16 14-11 16" stroke="#fff7b0" stroke-width="3" fill="none"/>
 </g>
 <g id="liKnot" stroke="#753e37" stroke-width="2.5" stroke-linejoin="round">
  <path d="M-6-7L-20-12L-21-5L-9 0L-21 7L-16 12L-4 7Z" fill="#f46652"/>
  <path d="M-8-4H-23V3H-7" fill="#ffd456"/>
  <path d="M-8-11C-21-8-14 12-5 13L6 12Q16-1 7-10Z" fill="#30c6b9"/>
  <path d="M-7-11Q-2-1-9 11Q-5 15 2 13Q10 0 2-12Z" fill="#ff6554"/>
  <path d="M-11-4L-10 2" stroke="#fff7bc" stroke-width="2" stroke-linecap="round"/>
 </g>
 <g id="liRope" transform="rotate(-31)" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-39-10L-25-13H-13L-9-7H10L14-13H26L39-11L40 8L23 13H13L9 7H-11L-16 14L-40 9Z" fill="#fffdf1" stroke="#fffdf1" stroke-width="10"/>
  <rect x="-17" y="-8" width="34" height="16" rx="5" fill="#ffd04c" stroke="#713e35" stroke-width="3"/>
  <path d="M-16-7L-8 7H-1L-9-7ZM6-7L14 7H19L14-7Z" fill="#fc604e"/>
  <path d="M-9-7L-1 7H6L-2-7Z" fill="#23bdb7"/>
  <path d="M-11-4H8" stroke="#fff9cc" stroke-width="1.8"/>
  <use xlink:href="#liKnot" transform="translate(-17)"/>
  <use xlink:href="#liKnot" transform="translate(17) scale(-1 1)"/>
 </g>
 <g id="liBasket" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-21-14C-15-38 15-38 21-14M-29-14H29L24 23Q0 29-24 23Z" stroke="#fffdf1" stroke-width="13" fill="#fffdf1"/>
  <path d="M-20-9C-17-37 17-37 20-9" stroke="#266e6a" stroke-width="9" fill="none"/>
  <path d="M-20-9C-17-37 17-37 20-9" stroke="#83dac8" stroke-width="4" fill="none"/>
  <path d="M-28-10L-24 19Q-24 26 0 26Q24 26 24 19L28-10Z" fill="#43beb5" stroke="#236a6e" stroke-width="3.2"/>
  <path d="M-25 3Q0 7 25 3M-23 14Q0 19 23 14M-19-3L-16 21M-9-2L-7 23M9-2L7 23M19-3L16 21" stroke="#278e8b" stroke-width="2.4" fill="none"/>
  <path d="M-21-1L-21 1M-20 7L-19 10M21-1L21 1M20 7L19 10" stroke="#99f0dc" stroke-width="3.5" fill="none"/>
  <path d="M-29-16Q0-19 29-16Q34-9 29-5Q0-1-29-5Q-34-10-29-16Z" fill="#ffe5b6" stroke="#976143" stroke-width="3"/>
  <path d="M-24-13H18" stroke="#fffbed" stroke-width="3"/>
  <ellipse cy="10" rx="14.5" ry="13" fill="#ffedc7" stroke="#286f6d" stroke-width="2"/>
  <use xlink:href="#lipaw" transform="translate(0 11) scale(.76)"/>
 </g></defs>`;

// Bounds, preferred label centre and fallback positions. Keep labels off the
// dog and visible treats, even when Lili is standing in the centre of a room.
const rooms = [
  ['hall',     'Прихожая', 136.5,452,159,312,     216,587,[693,495,650]],
  ['lounge',   'Гостиная', 60,128,312,324,        184,304,[381,206]],
  ['passage',  'Коридор', 295.5,452,523.5,111,   554,506,[506]],
  ['kitchen',  'Кухня',   372,158,219,294,       484,365,[205,310]],
  ['balcony',  'Балкон',  372,47,219,111,        515,123,[75]],
  ['playroom', 'Детская', 591,128,228,324,       700,334,[155,255]],
  ['bath',     'Ванная',   295.5,563,141,132,    366,594,[664]],
  ['wc',       'Туалет',  436.5,563,96,132,      484,594,[664]]
];

const toyTypes = {
  bunny: {icon:'liBunny', name:'Зайчик', scale:.83},
  duck: {icon:'liDuck', name:'Утёнок', scale:.85},
  rope: {icon:'liRope', name:'Канат', scale:.76},
  basket: {icon:'liBasket', name:'Корзинка', scale:.89}
};

function toyLegend(goals) {
  const rows = [{icon:'liDog',name:'Лили',scale:.9},...goals];
  const compact = rows.length>2;
  return rows.map(({icon,name,scale},i)=>{
    const y = compact ? 605 + 57*i : 623 + 79*i;
    return marker(icon,{x:608,y},scale*(compact ? .81 : 1))+
      '<text x="661" y="'+(y+9)+'">'+name+'</text>';
  }).join('');
}

function project(point) {
  return {x:216+60*point.x, y:452+60*point.z};
}

function marker(id,point,scale) {
  return '<use xlink:href="#'+id+'" transform="translate('+point.x+' '+point.y+') scale('+scale+')"/>';
}

const activities = {
  bath:{icon:'foam',title:'Мыльные пузыри',fill:'#e2ffff',rim:'#308388'},
  wc:{icon:'paper',title:'Рулон бумаги',fill:'#ffde94',rim:'#b96536'}
};

function medallion({icon,fill,rim,id},x,y,r) {
  return `<g transform="translate(${x} ${y})">
    <circle r="${r+2}" cy="1" fill="#fff8e6"/>
    <circle r="${r}" stroke-width="3" stroke="${rim}" fill="${fill}"/>
    <use xlink:href="#${id||icon+'-icon'}" x="${2-r}" y="${2-r}" width="${2*r-4}" height="${2*r-4}"/>
  </g>`;
}

function companions(dog,cat,localCat) {
  const pets=[
    {icon:'lili',name:'Лили',at:dog,fill:'#93e5d8',rim:'#1e8679'},
    {icon:'winter',name:'Винтер',at:cat,fill:'#dadcff',rim:'#6251a0'}
  ];
  // When the two players meet, separate the faces around their shared midpoint.
  // Keep the original coordinates for room membership and accessible labels.
  const dx=cat.x-dog.x,dy=cat.y-dog.y,d=Math.hypot(dx,dy);
  const r=d<58?21:26, offset=Math.max(0,(2*r+6-d)/2);
  let markers='',legend='';
  const points=pets.map((pet,i)=>{
    const side=i?1:-1;
    const x=pet.at.x+side*offset*(d?dx/d:1), y=pet.at.y+side*offset*(d?dy/d:0);
    markers+=medallion(pet,x,y,r);
    const row=622+i*68;
    legend+=medallion(pet,605,row,26)+
      `<text x="646" y="${row+9}">${pet.name}${i===Number(localCat)?' (ты)':''}</text>`;
    return {x,y}
  });
  return {points,markers,legend}
}

// Everybody from the common yard who is at home, up to four. `all` comes from
// home-visit.js: {name,x,z,icon,me}, the player of this screen last.
const rings={'girl-icon':['#ffe0ec','#b8567f'],'lili-icon':['#93e5d8','#1e8679'],'winter-icon':['#dadcff','#6251a0'],'cat-ryzhik':['#ffdcae','#b9641f']};
function company(all) {
  const r=all.length>2?21:24,points=all.map(q=>project(q));
  // Faces that would cover each other move apart, a little at a time.
  for(let n=0;n<14;n++)for(let i=0;i<points.length;i++)for(let k=0;k<i;k++){
    const a=points[i],b=points[k],dx=a.x-b.x||.01*(i-k),dy=a.y-b.y,d=Math.hypot(dx,dy),push=(2*r+5-d)/2;
    if(push>0){const x=dx/d*push,y=dy/d*push;a.x+=x;a.y+=y;b.x-=x;b.y-=y}
  }
  let markers='',legend='';
  all.forEach((q,i)=>{const [fill,rim]=rings[q.icon];markers+=medallion({id:q.icon,fill,rim},points[i].x,points[i].y,r)});
  all.slice().reverse().forEach((q,i)=>{
    const [fill,rim]=rings[q.icon],row=604+i*55;
    legend+=medallion({id:q.icon,fill,rim},605,row,22)+`<text x="642" y="${row+9}">${q.name}${q.me?' (ты)':''}</text>`
  });
  return {points,markers,legend}
}

// A badge belongs to its room's touch target. Move it just below the tiles
// when a pet or the room name needs the space above the bottom wall.
function activityBadge(activity,x,cy,occupied) {
  const y=[665,724,778].find(row=>Math.abs(row-cy)>43&&
    !occupied.some(p=>Math.hypot(x-p.x,row-p.y)<59))||778;
  return `<g class="activity"><title>${activity.title}</title>
    ${medallion(activity,x,y,22)}
  </g>`;
}

function roomButton(room,dog,cat,goals,free,points,all) {
  const [id,title,x,y,w,h,initialX,initialY,backup] = room;
  const outline=outlines[id],activity=activities[id];
  const inside = outline ? outline.contains : p => p.x >= x && p.x <= x+w && p.y >= y && p.y <= y+h;
  const here=goals.filter(inside);
  const items=free ? here.map(p=>', '+p.name).join('') : here.length?', есть косточка':'';
  const names=[];
  if(all)all.forEach(q=>{if(inside(project(q)))names.push(q.name)});
  else if(inside(dog))names.push('Лили');
  if(cat&&inside(cat))names.push('Винтер');
  const aria=title+(names.length?', здесь '+names.join(' и '):'')+items+(activity?', '+activity.title:'');
  const font=id==='wc'?21:id==='hall'||id==='balcony'?23:25;
  const halfWidth=title.length*font*.31+7;
  const candidates=[[initialX,initialY]];
  if (id==='passage') candidates.push([409,506],[698,506]);
  for(const row of backup) candidates.push([initialX,row]);
  if(activity)candidates.push([initialX,580],[initialX,675],[initialX,723]);
  const occupied = [...points,...goals];
  const [cx,cy] = candidates.find(([tx,ty])=>{
    return !occupied.some(p=>Math.abs(tx-p.x)<halfWidth+27 && Math.abs(ty-p.y)<(points.includes(p) ? 49:37));
  }) || (activity?candidates[candidates.length-1]:candidates[0]);

  return `<g class="target" data-room="${id}" role="button" aria-label="${aria}" focusable="true" tabindex="0">
    ${outline ? `<path class="area" d="${outline.path}"/>` :
      `<rect class="area" x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="6"/>`}
    <text x="${cx}" y="${cy+font*.34}" text-anchor="middle" pointer-events="none" stroke="#fff8df" stroke-width="8" stroke-linejoin="round" paint-order="stroke" style="font-size:${font}px">${title}</text>
    ${activity?activityBadge(activity,initialX,cy,occupied):''}
  </g>`;
}

export function showMap(holder, position, bones, onSelect, toys = null, buddy = null) {
  const all=buddy&&buddy.all;
  // Lili at home with the girl alone has toys as well, see `leisure` in main.js.
  const dog=project(buddy?.cat?buddy.other:position), free=(!buddy||!!all)&&toys!==null;
  const cat=buddy&&!all?project(buddy.cat?position:buddy.other):null;
  const pair=all?company(all):buddy?companions(dog,cat,buddy.cat):null;
  const goals=buddy&&!free?[]:free ? toys.map(t=>({...project(t),...toyTypes[t.id]}))
                   : bones.map(b=>({...project(b),icon:'liBone',scale:.79}));
  const carrying=free && goals.some(g=>g.icon==='liBasket');
  const findingToys=free && goals.length>0;
  const heading=carrying ? 'Где корзинка?' : findingToys ? (goals.length===1 ? 'Где игрушка?' : 'Где игрушки?') : 'Куда бежим?';
  const label=carrying ? 'Выбери комнату с корзинкой' : findingToys ? 'Выбери комнату с игрушкой' : 'Выбери комнату';
  holder.innerHTML=`<svg class="lili-map" xmlns="http://www.w3.org/2000/svg"
    xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 880 825"
    style="width:100%;height:auto;display:block" role="group" aria-label="${heading} ${label}">
    ${plan}
    ${free?toyIcons:''}
    <g pointer-events="none" aria-hidden="true">
      <text x="55" y="63" class="heading">${heading}</text>
      ${pair?pair.legend:free?toyLegend(goals):boneLegend}
    </g>
    ${rooms.map(r=>roomButton(r,dog,cat,goals,free,pair?pair.points:[dog],all)).join('')}
    <g pointer-events="none" aria-hidden="true">
      ${goals.map(t=>marker(t.icon,t,t.scale)).join('')}
      ${pair?pair.markers:marker('liDog',dog,.86)}
    </g>
  </svg>`;
  holder.querySelectorAll('[data-room]').forEach(target=>{
    const id=target.getAttribute('data-room');
    target.addEventListener('click',e=>{
      e.stopPropagation();
      onSelect(id);
    });
    target.addEventListener('keydown',e=>{
      if (e.key!=='Enter' && e.key!==' ' && e.key!=='Spacebar') return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) onSelect(id);
    });
  });
}
