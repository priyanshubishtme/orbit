import {valley} from "./valley.js";
const palettes = {
  sky:["#0b404d","#126977","#6ad7c9","#426ba0","#84a5dc","#fff096"],
  ember:["#783337","#c44937","#ff8b4c","#8d3046","#eb6242","#ffe78a"],
  nova: ["#18182f","#292948","#464669","#21223c","#383b60","#c48244"],
  sol: ["#642f2d","#984537","#ef8953","#a43551","#ee6571","#ffca68"],
  moss: ["#202536","#354543","#628875","#215456","#429782","#eee097"],
  iris: ["#432f63","#785092","#ce98db","#503679","#906ada","#fcb9cf"]
};
const hair = [
"      #######    #    ",
"    ##aaaaaaa####a#   ",
"  ##aabbbbaaaaaaaa#   ",
" #aaabbbbbaabbaaaa##  ",
" #aabccbbbbbbbcbbbaa# ",
"#aabbbbbbbaabbbbbbaa# ",
"#aacbbbaabbaabbbcbaaa#",
"#abbbbaabbaaaabbbbbaa#",
"#abbaaaabaaapaaabbbba#",
"#aaaaaaapaaapppaaaaaa#",
" #aaappppappppppaa#aa#",
" #aapp##pppppp##ppa## ",
"  #apw##ppppppw##pa#  ",
" #sppeeeppppppeeepps# ",
" #sspprrppppppprrpss# ",
"  ##sppppppmmpppps##  ",
"    ##ssppppppss##    ",
"      ##ssssss##      ",
"     #dbwwsswwbd#     ",
"    #dddbw##wbddd#    ",
"    #deddb##bddee#    ",
"    #de#ddb#bdd#e#    ",
"    #de#dddoddd#e#    ",
"    #dd#ddddddd#d#    ",
"    #dd#dddoddd#d#    ",
"    #ww#ddddddd#w#    ",
"    #sp########ps#    ",
"     ##dbb##bbd##     ",
"      #dbb##bbd#      ",
"      #dab##bad#      ",
"      #dab##bad#      ",
"      #baa##aab#      ",
"     #baa###aaab#     ",
"     #####  #####     "
];
export function sprite(c,id,x,y,k=1) {
  const [a,b,h,d,e,o]=palettes[id]||palettes.nova;
  const colors={'#':'#171424',a,b,c:h,d,e,o,p:'#ffdda9',s:'#df9777',r:'#f3917c',m:'#924f46',w:'#fff9de'};
  if(id==='moss') Object.assign(colors,{p:'#c88460',s:'#98593f',r:'#cb6955'});
  function stamp(rows,dx=0,dy=0) {
    rows.forEach((row,i)=>[...row].forEach((v,j)=>{
      if(colors[v]){ c.fillStyle=colors[v];c.fillRect(x+(j-11+dx)*k,y+(i-34+dy)*k,k,k); }
    }));
  }
  if(['sol','iris'].includes(id)){
    for(const i of [0,17]) stamp([' ### ','#aba#','#acb#','#aba#','#aba#','#abb#','#baa#','#aa# ',' ##  '],i,12);
  }
  stamp(hair);
  if(id==="sky"){
    stamp(["   ##########","  #eeeeeeeeee#"," #eeddeeeeeeee#","#ddddddeeeeeedd#","################"],3,0);
    stamp(["##","#o","#e","#e","##"],1,10);
    stamp(["##","o#","e#","e#","##"],19,10);
    stamp(["#wwwwwwww#"," #eeeeee#","  #eeee#","   #ee#","    ##"],6,18);
  }
  if(id==="ember"){
    stamp(["  ##    ##","#aab####bb#","#bbbcccccb#"," #bbbbbbb#"],5,-2);
    stamp(["###########","#eoooooooe#","##eeeeeee##","  #deee#","  #dee#","  #eee#","  #####"],5,17);
    stamp([" ####  #### ","#wwww##wwww#","#w##w##w##w#"," ####  #### "],5,11);
  }
  if(id==='moss')stamp(['  ###########',' #eedeeeeeeed#','#edddddddddddd#','#################'],3,2);
  if(id==='iris')stamp(['  o  ',' ooo ','oowoo',' ooo ','  o  '],16,5);
}
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
export function landscape(canvas,scene){
  const night=["night","train","observatory"].includes(scene);
  const c=canvas.getContext('2d'),r=random(91);
  if(scene==="loft")return valley(c,r);
  const sky=c.createLinearGradient(0,0,0,320);
  const colors=night?['#172046','#55558c','#eb98a0','#61619a','#1b2e5e']:['#7cb8e7','#b3def3','#ffebc9','#acd8df','#91b9db'];
  if(scene==="snow")colors.splice(0,5,"#738bbc","#b0d6ed","#ffe9f4","#c0deff","#f8fcff");
  if(scene==="tea")colors.splice(0,5,"#b589bc","#efa5a1","#ffd39a","#ffb586","#906694");
  if(scene==="garden")colors.splice(0,5,"#74bbba","#bdeed9","#ffecbd","#9cdcc5","#497f95");
  if(scene==="observatory")colors.splice(0,5,"#101638","#333369","#c589bb","#634e87","#20294c");
  if(scene==="harbor")colors.splice(0,5,"#548fc3","#a4e1e3","#ffe7bc","#72bfc9","#34799d");
  [0,.42,.72,.74,1].forEach((v,i)=>sky.addColorStop(v,colors[i]));
  c.fillStyle=sky;c.fillRect(0,0,600,320);
  if(night||scene==="tea"){
    c.fillStyle="#fff3bb";c.beginPath();c.arc(412,69,22,0,7);c.fill();
  }
  if(scene==="observatory"){
    c.fillStyle="#e3c3f1";c.beginPath();c.arc(128,70,13,0,7);c.fill();
    c.save();c.translate(128,70);c.rotate(-.25);c.strokeStyle="#f8d7b5";c.lineWidth=2;
    c.beginPath();c.ellipse(0,0,22,4,0,0,7);c.stroke();c.restore();
  }
  for(let i=0;i<65;i++){
    const x=r()*600,y=r()*195;
    if(night){c.fillStyle='#fff7cb';c.fillRect(x,y,1,1);continue;}
    for(let j=0;j<12;j++){
      const size=r()*17+4;
      c.fillStyle=j<7?'#fff7ec44':'#fff0de55';
      c.beginPath();c.ellipse(x+r()*88,y-size*.34,size*1.7,size*.72,0,0,7);c.fill();
    }
  }
  for(let layer=0;layer<3;layer++){
    let jitter=0;
    for(let x=0;x<600;x++){
      jitter=jitter*.94+r()*3-1.5;
      const y=Math.floor(164+layer*24+23*Math.sin(x/39+layer*3)+12*Math.sin(x/15)+jitter);
      c.fillStyle=(night?['#665582','#454571','#323960']:['#bdcfe0','#99bed2','#7ca9bd'])[layer];
      c.fillRect(x,y,1,234-y);
      c.fillStyle='#ffebdf77'; c.fillRect(x,y,1,Math.max(0,166-y)*r());
    }
  }
  for(let i=0;i<1000;i++){
    c.fillStyle=i%2?'#ffedd866':'#6183ac33';c.fillRect(r()*600,234+r()*86,2+r()*20,1);
  }
  if(scene==="harbor")for(const [x,y] of [[52,249],[476,258],[540,242]]){
    c.fillStyle="#644e54";c.fillRect(x,y,17,2);c.fillRect(x+8,y-13,1,13);
    c.fillStyle="#fff0cf";
    for(let j=0;j<10;j++)c.fillRect(x+9,y-12+j,j+1,1);
  }
  if(scene==="train"){
    for(let x=0;x<600;){
      const w=10+Math.floor(r()*18),h=34+Math.floor(r()*75);
      c.fillStyle="#28294d";c.fillRect(x,234-h,w,h);
      for(let i=3;i<w-2;i+=5)for(let j=4;j<h-3;j+=6){
        c.fillStyle=r()>.65?"#ffd282":"#524c76";c.fillRect(x+i,234-j,2,3);
      }
      x+=w+1;
    }
  }
  if(scene==="snow"||scene==="garden"){
    for(let n=0;n<75;n++){
      const x=r()*600,y=212+r()*50,h=14+r()*52;
      for(let i=0;i<h;i++){
        const w=i*.22-(i%12)*.15;
        c.fillStyle=scene==="snow"&&i%12<4?"#edfcff":n%2?"#356477":"#366958";
        c.fillRect(x-w,y-h+i,w*2,1);
      }
    }
    if(scene==="snow")for(let n=0;n<460;n++){c.fillStyle="white";c.fillRect(r()*600,r()*320,1.5,1.5)}
  }
}
const themes={
  loft:["#739384","#ffda96","#984724","#bb5e29","#dc813a","#e89b4f"],
  train:["#653947","#b66445","#542032","#642039","#7a3040","#8a454a"],
  snow:["#648aa6","#b9e4f5","#736490","#958ab3","#9baacf","#c5cbe5"],
  sunroom:['#a2a362','#ffe298','#a74d19','#c16521','#dc822b','#f29d38'],
  library:['#40616a','#88614a','#72412c','#83492c','#995934','#ab6739'],
  garden:['#84b999','#d3de82','#917949','#a58654','#b99459','#bfaa69'],
  night:['#414578','#69619c','#514064','#655080','#725682','#865f85'],
  dorm:['#8492aa','#e4d0b5','#975d40','#bd7951','#cf9360','#dc9c6b'],
  tea:['#748875','#eacb93','#baa168','#c4ab6b','#d2b272','#e3cc8c'],
  observatory:["#424876","#716197","#544573","#655180","#766194","#876ea2"],
  harbor:["#5b9eaa","#e5c396","#89644b","#a87d59","#bd926e","#cca580"]
};
export function draw(canvas,{room,character,position=[151,162],pet,item}){
  const c=canvas.getContext('2d'),r=random(42),t=themes[room],ink='#472834';
  c.clearRect(0,0,300,220);
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function iso(a,b,z=0){return [150+2*(a-b),87+a+b-z]}
  function plane(a,b,w,h,z,color){
    for(let i=0;i<w;i++){
      const [x,y]=iso(a+i,b,z);
      for(let j=0;j<h;j++)rect(x-2*j-2,y+j,4,1,color);
    }
  }
  function box(a,b,w,h,z,height,top,left,right){
    for(let i=0;i<w;i++)rect(...iso(a+i,b+h,z+height),2,height+1,left);
    for(let i=0;i<h;i++)rect(...iso(a+w,b+i+1,z+height),2,height+1,right);
    plane(a,b,w,h,z+height,top);
  }
  box(-1,-1,66,66,-7,7,ink,'#67351e','#40202a');
  for(let i=0;i<64;i+=4){
    for(let j=0;j<64;){
      const w=Math.min(j?24:8+Math.floor(r()*16),64-j);
      plane(j,i,w,4,0,'#703a29');
      plane(j,i,w-1,3,0,t[2+Math.floor(r()*4)]);
      for(let k=0;k<w;k++)rect(...iso(j+k,i),2,1,'#ffe9af55');
      j+=w;
    }
  }
  function wall(side,u,z,w,h,col){
    for(let i=u;i<u+w;i++)rect(150+(side===1?2*i:-2*i-2),87+i-z,2,h,col);
  }
  for(const side of [-1,1]){
    wall(side,0,78,65,80,ink);wall(side,0,76,64,74,t[side===1?1:0]);
    wall(side,0,76,64,2,'#ffedb6');wall(side,0,5,64,6,'#844326');
    wall(side,0,5,64,1,'#dd864b');
    for(let i=0;i<16;i++)wall(side,i,74,1,69,'rgba(50,23,33,'+(.22-i*.013)+')');
    for(let i=0;i<480;i++)wall(side,Math.floor(r()*64),7+Math.floor(r()*65),1,1,'#ffffff20');
  }
  for(let i=-12;i<=12;i++){
    const h=Math.floor(Math.sqrt(144-i*i));
    wall(1,31+i,51+h,1,34+h,'#79361b');
    if(Math.abs(i)<10&&i)wall(1,31+i,48+h,1,29+h,['night','train','observatory'].includes(room)?'#243366':'#fff6cd');
  }
  wall(1,20,40,22,3,'#994216');wall(1,17,19,29,5,'#813614');wall(1,17,20,29,2,'#cb6d24');
  if(room==="train"){
    for(const side of [-1,1])for(const x of [7,35]){
      wall(side,x,65,24,38,ink);wall(side,x+2,62,20,31,"#28375a");
      for(let j=0;j<24;j++)wall(side,x+2+Math.floor(r()*19),34+Math.floor(r()*24),1,1,"#ffda89");
      wall(side,x,29,24,2,"#f8b951");
    }
    for(const b of [12,42]){
      box(3,b,24,11,0,13,"#de834e","#803447","#993848");
      box(3,b,3,11,13,15,"#ed9949","#974347","#ad5061");
    }
  }else if(room==="snow"){
    wall(-1,12,38,32,38,"#5b5067");wall(-1,10,40,36,4,"#ccbfc6");
    wall(-1,17,30,22,29,"#231b36");
    for(let j=18;j<39;j++){
      wall(-1,j,9+Math.floor(r()*14),1,9,"#ed592e");
      wall(-1,j,6+Math.floor(r()*7),1,5,"#ffe585");
    }
  }else if(room==='library'||room==='tea'){
    for(let i=0;i<3;i++){
      for(let j=10;j<49;j+=3)wall(-1,j,24+i*16+Math.floor(r()*4),2,13,['#dc9855','#e7dca8','#934b3f','#809d99'][Math.floor(r()*4)]);
      wall(-1,8,15+i*16,44,4,'#5e3325');
    }
  }else{
    for(let i=2;i<63;i++){
      const z=70-Math.floor(12*Math.sin(i/20));
      wall(-1,i,z,1,1,ink);
      if(i%8===0){wall(-1,i,z-1,1,4,ink);wall(-1,i-1,z-4,3,4,'#ffce66');wall(-1,i,z-4,1,3,'#ffffeb')}
    }
  }
  plane(29,38,27,19,1,'#903937');plane(30,39,25,17,1,'#ffda90');plane(32,41,21,13,1,'#dc6544');
  for(let i=34;i<53;i+=5)plane(i,46,3,3,1,'#ffce89');
  function plant(a,b){
    box(a,b,7,7,0,10,'#61372a','#ae502b','#e4894a');
    for(let i=0;i<40;i++)rect(...iso(a+r()*9,b+r()*9,13+r()*15),5,6,['#225949','#518947','#90b642'][i%3]);
  }
  plant(49,3);
  if(room==='garden')for(let j=7;j<58;j+=11)plant(3,j);
  if(room==='observatory'){
    box(8,30,13,13,0,4,'#ad9cd1','#534573','#766297');
    box(13,35,3,3,4,16,'#d5c5ed','#655789','#8d7bb2');
    box(9,32,13,5,20,5,'#b3d5ec','#536294','#8296c7');
    wall(-1,10,60,1,9,'#f7d889');wall(-1,6,65,9,1,'#f7d889');
  }
  if(room==='harbor'){
    for(const b of [11,32]){
      box(3,b,11,16,0,8,'#87b8c1','#457482','#6798a1');
      box(3,b,3,16,8,10,'#d4b989','#856343','#b08b60');
    }
    wall(-1,13,30,34,3,'#805d43');
    for(let i=15;i<46;i+=4)wall(-1,i,40,2,8,'#478c9d');
  }
  if(room==='dorm'){
    box(2,8,17,40,0,9,'#eee1c6','#8a6a5a','#ccac85');
    box(2,22,17,26,9,3,'#689895','#326571','#527c83');
    box(5,10,11,8,9,3,'white','#d4bdae','#e8ddd4');
  }
  if(room==="loft"){
    // A reading nook with floor cushions, a book ledge and trailing ivy.
    for(let i=0;i<2;i++){
      const z=16+i*21;
      wall(-1,10,z,39,4,"#603434");
      wall(-1,10,z,39,1,"#ffcc82");
      for(let u=13;u<45;u+=3){
        const height=8+Math.floor(r()*7);
        wall(-1,u,z+height,2,height,["#edaf59","#484963","#bb4f41","#fff1c2","#32776d"][Math.floor(r()*5)]);
        wall(-1,u,z+3,2,1,"#ffdb8b");
      }
    }
    for(const [side,u] of [[-1,54],[-1,60],[1,6],[1,12],[1,53]]){
      const length=5+Math.floor(r()*11);
      for(let i=0;i<length;i++){
        const dx=u+Math.floor(Math.sin(i*.8)*1.5);
        wall(side,dx,74-i*3,1,4,"#395746");
        wall(side,dx+(i%2?-2:1),73-i*3,2,4,i%3?"#3e7759":"#659a4a");
        wall(side,dx+(i%2?-2:1),73-i*3,1,1,"#bbcf61");
      }
    }
    for(let i=0;i<2;i++){
      const a=5+i*7,b=32+i*10;
      box(a,b,13,12,0,7,"#fac787","#bb6444","#dc8352");
      box(a+1,b+1,11,10,7,2,i?"#ffb361":"#ffdda5","#d78259","#da704b");
      plane(a+5,b+5,2,2,10,"#c06546");
    }
    for(let i=0;i<4;i++)for(let j=0;j<2;j++)
      plane(31+i*6,12+j*8,5,7,1,"#ffdd8866");
  }
  if(item==='desk'||room==='library'||room==="loft"&&item!=="none"){
    for(const a of [11,32])box(a,6,2,10,0,14,ink,ink,'#99532c');
    box(9,4,27,14,14,3,'#ffc073','#67382a','#a35c31');
    box(15,7,11,7,17,2,'#fff8cb','#793635','#873e34');
  }
  if(room==="loft"&&item!=="none"){
    box(28,6,5,5,17,2,"#ffbc46","#89402c","#b75e32");
    rect(197,87,2,17,ink);
    for(let i=0;i<9;i++)rect(194-i/2,80+i,8+i,1,i===8?"#733a33":"#f7b139");
    rect(195,89,6,3,"#fff3a8");
    for(let i=0;i<3;i++)plane(17,8+i*2,7,1,19,"#c29982");
  }
  if(item==='fern')plant(8,52);
  box(53,33,7,7,0,5,'#f75b42','#b92026','#8a1b2b');
  rect(187,166,7,5,'#fff3ca');rect(181,161,20,4,'#96212b');rect(183,161,16,2,'#ff7760');
  if(pet==='cat'){
    rect(82,154,21,10,ink);rect(84,149,4,6,ink);rect(96,149,4,6,ink);
    rect(84,155,16,8,'#fda459');rect(86,156,2,3,ink);rect(96,156,2,3,ink);rect(101,160,9,3,ink);
  }
  if(character)drawActor(c,character,position);
}
export function drawActor(c,character,position=[151,162]){
    const [x,y]=position;
    c.fillStyle='#401c3266';c.beginPath();c.ellipse(x,y,20,5,0,0,7);c.fill();
    sprite(c,character,x,y,2);
}
