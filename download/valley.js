// A small, deterministic mural. Render once per backdrop change.
export function valley(c,r){
  const block=(x,y,w,h,color)=>{
    c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));
  };
  const sky=c.createLinearGradient(0,0,0,320);
  for(const [at,color] of [[0,"#80b9e8"],[.35,"#c4e3f4"],[.61,"#fff0d4"],[.7,"#ffd3b7"],[.71,"#c3d9e6"],[1,"#6eabcd"]])sky.addColorStop(at,color);
  block(0,0,600,320,sky);
  // Sculpt cloud banks with a bright rim, shaded base and wind streaks.
  for(let i=0;i<26;i++){
    const x=r()*670-90,y=18+r()*130,size=r()*22+7;
    for(let j=0;j<16;j++){
      const dx=r()*4-2,h=size*(1-Math.abs(dx)*.37)*(.4+r()*.6);
      for(let k=0;k<h;k++){
        const w=Math.sqrt(h*h-k*k)*1.4;
        block(x+dx*size-w,y-k,w*2,1,k>h-2?"#fffcf0bb":k>h*.35?"#fff5ec88":"#ffdfeb55");
      }
    }
    for(let j=0;j<9;j++)block(x+(r()-.5)*120,y+r()*6,10+r()*60,1,"#fffdf688");
  }
  for(let i=0;i<11;i++){
    const x=180+r()*245,y=23+r()*53;
    block(x,y,2,1,"#677ca2");block(x+2,y+1,2,1,"#677ca2");block(x+4,y,2,1,"#677ca2");
  }
  // Mountain ridges, snow fields and reflected silhouettes.
  for(let n=0;n<4;n++){
    const colors=["#c0cfdf","#abbdd6","#8daac6","#6896b5"];
    let v=0;
    for(let x=0;x<600;x++){
      v=.91*v+(r()-.5)*3;
      const ridge=131+24*n+Math.sin(x/43+n*3)*22+Math.sin(x/18+n)*10+v;
      const y=Math.min(224,Math.round(ridge));
      block(x,y,1,226-y,colors[n]);
      if(n===0)block(x,y,1,Math.max(0,139-y+6*Math.sin(x/4))*.65,"#fff5ecbb");
      if(n===3&&r()>.54){
        const h=3+r()*12;
        for(let j=0;j<h;j++)block(x-j*.16,y-h+j,j*.34,1,"#6896b5");
      }
    }
  }
  c.globalAlpha=.48;
  for(let i=0;i<86;i++)c.drawImage(c.canvas,0,224-i,600,1,(r()-.5)*(3+i/5),226+i,600,1);
  c.globalAlpha=1;
  for(let i=0;i<1450;i++){
    const x=r()*600,y=226+r()*94;
    block(x,y,1+r()*17,1,i%3?"#fbf3ec55":"#478eb544");
  }
  for(const side of [0,1]){
    for(let i=0;i<650;i++){
      const d=r()*210,x=side?600-d:d,y=267+d*.26+r()*37;
      const h=4+r()*15;
      block(x,y-h,1,h,["#305e68","#407574","#619185"][i%3]);
      if(i%3===0){
        block(x-1,y-h,3,3,["#ffbc9e","#fff2cb","#f58fab","#ffc95a"][i%4]);
        block(x,y-h,1,1,"#fff2cc");
      }
    }
  }
}

