// 그리기: 색, 생물 모습·아이콘, 고해상도 행성 지도, 항성
'use strict';
(function(){
const E=window.EVO, D={};
const clamp=E.clamp;
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- 색 ---------- */
D.hsl=(h,s,l,a)=>a==null?`hsl(${h},${s}%,${l}%)`:`hsla(${h},${s}%,${l}%,${a})`;
D.wlRGB=function(l){let r=0,g=0,b=0;
 if(l<440){r=-(l-440)/60;b=1;}else if(l<490){g=(l-440)/50;b=1;}else if(l<510){g=1;b=-(l-510)/20;}else if(l<580){r=(l-510)/70;g=1;}else if(l<645){r=1;g=-(l-645)/65;}else r=1;
 let f=l<420?0.3+0.7*(l-380)/40:l>700?Math.max(0,0.3+0.7*(780-l)/80):1;f=clamp(f,0,1);
 return [r*f*255,g*f*255,b*f*255];};
D.wlName=l=>l<420?'violet':l<480?'blue':l<520?'cyan':l<565?'green':l<590?'yellow':l<625?'orange':l<700?'red':l<760?'deep red':'infrared';
D.bbRGB=function(T){T=clamp(T,1000,40000)/100;let r,g,b;
 if(T<=66){r=255;g=99.47*Math.log(T)-161.12;b=T<=19?0:138.52*Math.log(T-10)-305.04;}
 else{r=329.7*Math.pow(T-60,-0.1332);g=288.12*Math.pow(T-60,-0.0755);b=255;}
 return [clamp(r,0,255),clamp(g,0,255),clamp(b,0,255)];};
D.rgb=(a,al)=>al==null?`rgb(${a[0]|0},${a[1]|0},${a[2]|0})`:`rgba(${a[0]|0},${a[1]|0},${a[2]|0},${al})`;
function hslRGB(h,s,l){const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return [f(0)*255,f(8)*255,f(4)*255];}
D.hslRGB=hslRGB;
D.plantRGB=function(l){
 if(l>740){const k=clamp((l-740)/200,0,1);return [lerp(60,26,k),lerp(30,18,k),lerp(50,34,k)];}
 const h=l<450?260-(l-380)*0.6:l<490?218-(l-450)*1.5:l<580?158-(l-490)*1.1:l<640?60-(l-580)*0.5:Math.max(0,30-(l-640)*0.5);
 return hslRGB((h+150)%360,0.55,0.42);};
D.bodyRGB=function(V){
 if(V.photo>0.45)return D.plantRGB(V.pigment);
 let s=0.45,l=0.5;if(V.toxin>0.45){s=0.85;l=0.55;}if(V.camo>0.5){s=0.18;l=0.38;}
 if(V.chemo>0.5&&V.multicell<0.4){s=0.55;l=0.6;}
 return hslRGB(V.hue,s,l);};
const shade=(c,k)=>k>0?c.map(v=>v+(255-v)*k):c.map(v=>v*(1+k));
D.shade=shade;

/* ---------- 간단한 아이콘(목록용) ---------- */
D.icon=function(ctx,V,W,H){
 ctx.clearRect(0,0,W,H);const col=D.bodyRGB(V),dk=shade(col,-0.45);const cx=W/2,cy=H/2,R=Math.min(W,H)*0.3;
 const kind=E.kindOf(V);ctx.lineCap='round';ctx.lineJoin='round';
 ctx.fillStyle=D.rgb(col);ctx.strokeStyle=D.rgb(dk);ctx.lineWidth=Math.max(1.5,R*0.12);
 if(kind==='micro'){
  if(V.motility>0.3){ctx.beginPath();ctx.moveTo(cx-R*1.1,cy);ctx.quadraticCurveTo(cx-R*1.5,cy-R*0.4,cx-R*1.9,cy);ctx.stroke();}
  ctx.beginPath();if(V.cell_i===0)roundRect(ctx,cx-R*1.05,cy-R*0.55,R*2.1,R*1.1,R*0.55);else ctx.arc(cx,cy,R*0.85,0,7);ctx.fill();ctx.stroke();
  if(V.cell_i===1){ctx.fillStyle=D.rgb(dk,0.7);ctx.beginPath();ctx.arc(cx+R*0.15,cy,R*0.28,0,7);ctx.fill();}
  if(V.multicell>0.15){ctx.fillStyle=D.rgb(col,0.6);for(const a of [0.6,2.6,4.6]){ctx.beginPath();ctx.arc(cx+Math.cos(a)*R*1.15,cy+Math.sin(a)*R*0.9,R*0.35,0,7);ctx.fill();}}
 }else if(kind==='plant'){
  if(V.habitat>0.5){ctx.strokeStyle=D.rgb([110,80,55]);ctx.lineWidth=R*0.22;ctx.beginPath();ctx.moveTo(cx,cy+R*1.2);ctx.lineTo(cx,cy);ctx.stroke();ctx.fillStyle=D.rgb(col);ctx.beginPath();ctx.arc(cx,cy-R*0.25,R*0.85,0,7);ctx.fill();}
  else{ctx.lineWidth=R*0.25;ctx.strokeStyle=D.rgb(col);for(const dx of [-0.6,0,0.6]){ctx.beginPath();ctx.moveTo(cx+dx*R,cy+R*1.2);ctx.quadraticCurveTo(cx+dx*R+R*0.5,cy,cx+dx*R,cy-R*1.1);ctx.stroke();}}
 }else if(kind==='colony'){for(let k=0;k<6;k++){const a=k/6*7;ctx.beginPath();ctx.arc(cx+Math.cos(a)*R*0.7,cy+Math.sin(a)*R*0.7,R*0.42,0,7);ctx.fill();}}
 else{
  const sym=V.symmetry_i;
  if(sym===1){const n=5;ctx.beginPath();for(let k=0;k<=n*2;k++){const a=k/(n*2)*Math.PI*2-Math.PI/2;const r=k%2?R*0.4:R*1.15;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;k?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();}
  else if(sym===0){ctx.beginPath();ctx.moveTo(cx-R,cy+R);ctx.quadraticCurveTo(cx-R*1.2,cy-R,cx-R*0.2,cy-R*1.1);ctx.quadraticCurveTo(cx+R*1.3,cy-R*0.8,cx+R,cy+R);ctx.closePath();ctx.fill();ctx.stroke();}
  else{const land=V.habitat>0.5;const L=R*1.5,h=R*0.6;
   if(land&&V.skeleton_i>=2){ctx.lineWidth=R*0.14;for(const fx of (V.skeleton_i===2?[-0.6,-0.2,0.2,0.6]:[-0.55,0.55])){ctx.beginPath();ctx.moveTo(cx+fx*L*0.8,cy+h*0.5);ctx.lineTo(cx+fx*L*0.8,cy+h*1.7);ctx.stroke();}}
   if(!land){ctx.beginPath();ctx.moveTo(cx-L*0.85,cy);ctx.lineTo(cx-L*1.25,cy-h*0.9);ctx.lineTo(cx-L*1.25,cy+h*0.9);ctx.closePath();ctx.fill();}
   ctx.lineWidth=Math.max(1.5,R*0.12);ctx.beginPath();ctx.ellipse(cx-R*0.1,cy,L*0.9,h,0,0,7);ctx.fill();ctx.stroke();
   ctx.beginPath();ctx.arc(cx+L*0.8,cy-h*0.2,h*(0.6+0.5*V.neural),0,7);ctx.fill();ctx.stroke();
   if(V.sensing>0.15){ctx.fillStyle='#0b1218';ctx.beginPath();ctx.arc(cx+L*0.95,cy-h*0.35,Math.max(1.5,h*0.2),0,7);ctx.fill();}
   if(V.skeleton_i===2){ctx.strokeStyle=D.rgb(dk,0.8);ctx.lineWidth=1;for(let k=-2;k<=2;k++){ctx.beginPath();ctx.moveTo(cx+k*L*0.3,cy-h*0.9);ctx.lineTo(cx+k*L*0.3,cy+h*0.9);ctx.stroke();}}}
 }
};
function roundRect(ctx,x,y,w,h,r){ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
const _ic=new Map();
D.iconURL=function(key,V){if(_ic.has(key))return _ic.get(key);const c=document.createElement('canvas');c.width=72;c.height=56;D.icon(c.getContext('2d'),V,72,56);const u=c.toDataURL();_ic.set(key,u);return u;};
D.clearThumbs=()=>_ic.clear();

/* ---------- 자세한 생물 그림 ---------- */
D.creature=function(ctx,V,W,H,seed){
 ctx.clearRect(0,0,W,H);
 let rs=seed||7;const rnd=()=>{rs=(rs*16807)%2147483647;return rs/2147483647;};
 const wP=V.photo,wH=V.hetero;
 const col=D.bodyRGB(V),dk=shade(col,-0.45),lt=shade(col,0.35);
 const S=Math.min(W,H*1.6);
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 const kind=E.kindOf(V);
 if(kind==='micro')cell();else if(kind==='plant')plant();else if(kind==='colony')colony();else animal();
 ctx.restore();
 function cell(){
  const cx=W/2,cy=H/2,R=Math.min(W,H)*0.27;const pro=V.cell_i===0;const el=pro?1.7:1+0.4*V.motility*(V.symmetry_i===2?1:0);
  const draw1=(x,y,r,main)=>{
   if(main){const nf=Math.round(V.motility*3.4);ctx.strokeStyle=D.rgb(lt,0.8);ctx.lineWidth=Math.max(1,r*0.05);
    for(let k=0;k<nf;k++){const a=Math.PI+(k-(nf-1)/2)*0.45;ctx.beginPath();let px=x+Math.cos(a)*r*el,py=y+Math.sin(a)*r;ctx.moveTo(px,py);
     for(let t=1;t<=12;t++){const d=r*0.12*t;px=x+Math.cos(a)*(r*el+d);py=y+Math.sin(a)*(r+d*0.3)+Math.sin(t*1.3+k)*r*0.12;ctx.lineTo(px,py);}ctx.stroke();}}
   if(main&&V.motility>0.6){ctx.strokeStyle=D.rgb(lt,0.55);ctx.lineWidth=1;for(let k=0;k<36;k++){const a=k/36*Math.PI*2;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*el,y+Math.sin(a)*r);ctx.lineTo(x+Math.cos(a)*(r*el+r*0.13),y+Math.sin(a)*(r+r*0.13));ctx.stroke();}}
   if(V.toxin>0.4||V.armor>0.65){ctx.fillStyle=D.rgb(dk);const n=14;for(let k=0;k<n;k++){const a=k/n*Math.PI*2;const l=r*(0.12+0.2*Math.max(V.toxin,V.armor-0.4));ctx.beginPath();ctx.moveTo(x+Math.cos(a-0.12)*r*el,y+Math.sin(a-0.12)*r);ctx.lineTo(x+Math.cos(a)*(r*el+l),y+Math.sin(a)*(r+l));ctx.lineTo(x+Math.cos(a+0.12)*r*el,y+Math.sin(a+0.12)*r);ctx.fill();}}
   ctx.beginPath();
   if(pro){roundRect(ctx,x-r*el,y-r*0.62,r*el*2,r*1.24,r*0.6);}
   else for(let k=0;k<=48;k++){const a=k/48*Math.PI*2;const w=1+0.05*Math.sin(a*5+seed)+0.03*Math.sin(a*3);const px=x+Math.cos(a)*r*el*w,py=y+Math.sin(a)*r*w;k?ctx.lineTo(px,py):ctx.moveTo(px,py);}
   ctx.closePath();
   const g=ctx.createRadialGradient(x-r*0.3,y-r*0.3,r*0.1,x,y,r*1.2);g.addColorStop(0,D.rgb(lt,0.95));g.addColorStop(1,D.rgb(col,0.85));ctx.fillStyle=g;ctx.fill();
   ctx.lineWidth=1+V.armor*r*0.16;ctx.strokeStyle=D.rgb(dk);ctx.stroke();
   if(!main)return;
   if(!pro){ctx.fillStyle=D.rgb(dk,0.7);ctx.beginPath();ctx.ellipse(x+r*0.1,y,r*0.26,r*0.22,0,0,7);ctx.fill();}
   else{ctx.strokeStyle=D.rgb(dk,0.5);ctx.lineWidth=1.5;ctx.beginPath();for(let t=0;t<=20;t++){const px=x-r*0.8+t/20*r*1.6,py=y+Math.sin(t*1.2)*r*0.15;t?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.stroke();}
   if(wP>0.2){const pc=D.plantRGB(V.pigment);ctx.fillStyle=D.rgb(shade(pc,-0.1),0.9);const n=3+Math.round(wP*7);for(let k=0;k<n;k++){const a=rnd()*7,d=rnd()*r*0.5;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*d*el,y+Math.sin(a)*d*(pro?0.6:1),r*0.12,r*0.07,a,0,7);ctx.fill();}}
   if(V.storage>0.4){ctx.fillStyle='rgba(255,240,200,.55)';for(let k=0;k<Math.round(V.storage*6);k++){const a=rnd()*7,d=rnd()*r*0.5;ctx.beginPath();ctx.arc(x+Math.cos(a)*d*el,y+Math.sin(a)*d*(pro?0.6:1),r*0.06,0,7);ctx.fill();}}
   if(V.sensing>0.25){ctx.fillStyle='#ff4d3d';ctx.beginPath();ctx.arc(x+r*el*0.72,y-r*0.2,r*(0.06+0.08*V.sensing),0,7);ctx.fill();}
   if(V.dormancy>0.6){ctx.setLineDash([2,3]);ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y,r*el*1.18,r*(pro?0.8:1.18),0,0,7);ctx.stroke();ctx.setLineDash([]);}
  };
  if(V.multicell>0.15){const n=3+Math.round(V.multicell*8);for(let k=0;k<n;k++){const a=k/n*Math.PI*2;draw1(cx+Math.cos(a)*R*0.95,cy+Math.sin(a)*R*0.8,R*0.42,false);}draw1(cx,cy,R*0.62,true);}
  else draw1(cx,cy,R,true);
 }
 function colony(){const cx=W/2,base=H*0.88;ctx.fillStyle='rgba(60,90,110,.5)';ctx.beginPath();ctx.ellipse(cx,base+4,W*0.38,8,0,0,7);ctx.fill();
  for(let k=0;k<7;k++){const x=cx+(k-3)*W*0.06,h=H*(0.25+rnd()*0.35);ctx.strokeStyle=D.rgb([230,230,220]);ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x,base);ctx.lineTo(x+(rnd()-0.5)*8,base-h);ctx.stroke();ctx.fillStyle=D.rgb(col);ctx.beginPath();ctx.ellipse(x,base-h,9,6,0,0,7);ctx.fill();}}
 function plant(){
  const land=V.habitat>0.5;const base=H*0.9;const cx=W/2;
  ctx.fillStyle=land?'rgba(120,96,70,.55)':'rgba(60,90,110,.5)';ctx.beginPath();ctx.ellipse(cx,base+4,W*0.4,8,0,0,7);ctx.fill();
  const leaf=D.plantRGB(V.pigment),leafL=shade(leaf,0.25),stem=land?[110,80,55]:shade(leaf,-0.3);
  const hgt=H*(0.35+0.45*clamp((Math.log10(V.size)+4)/5,0,1));
  if(land&&V.size<0.05){for(let k=0;k<26;k++){const x=cx+(rnd()-0.5)*W*0.5,y=base-rnd()*hgt*0.25;ctx.fillStyle=D.rgb(rnd()<0.5?leaf:leafL);ctx.beginPath();ctx.arc(x,y,4+rnd()*6,0,7);ctx.fill();}return;}
  if(!land){const n=3+Math.round(V.photo*4);for(let k=0;k<n;k++){const x0=cx+(k-(n-1)/2)*W*0.07;ctx.strokeStyle=D.rgb(stem);ctx.lineWidth=2+V.skeleton*3;ctx.beginPath();ctx.moveTo(x0,base);
    for(let t=1;t<=10;t++){const y=base-hgt*t/10,x=x0+Math.sin(t*0.8+k)*W*0.03;ctx.lineTo(x,y);}ctx.stroke();
    for(let t=2;t<=10;t++){const y=base-hgt*t/10,x=x0+Math.sin(t*0.8+k)*W*0.03;ctx.fillStyle=D.rgb(t%2?leaf:leafL,0.9);ctx.beginPath();ctx.ellipse(x+(t%2?8:-8),y,10,4,t%2?0.5:-0.5,0,7);ctx.fill();}}return;}
  const depth=2+Math.round(V.skeleton*3);
  const br=(x,y,a,len,w,d)=>{const x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len;ctx.strokeStyle=D.rgb(stem);ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
   if(d<=0){ctx.fillStyle=D.rgb(rnd()<0.5?leaf:leafL,0.92);ctx.beginPath();ctx.arc(x2,y2,6+V.photo*8,0,7);ctx.fill();return;}
   const sp=0.45;br(x2,y2,a-sp-rnd()*0.2,len*0.72,w*0.68,d-1);br(x2,y2,a+sp+rnd()*0.2,len*0.72,w*0.68,d-1);if(rnd()<0.4)br(x2,y2,a+(rnd()-0.5)*0.3,len*0.6,w*0.6,d-1);};
  br(cx,base,-Math.PI/2,hgt*0.42,3+V.skeleton*7,depth);
 }
 function animal(){
  const land=V.habitat>0.5;const cx=W/2,cy=H*0.52;const sym=V.symmetry_i,sk=V.skeleton_i;
  if(sym===0){ // 해면형
   const R=S*0.2;ctx.fillStyle=D.rgb(col);ctx.beginPath();ctx.moveTo(cx-R,cy+R*1.1);ctx.quadraticCurveTo(cx-R*1.4,cy-R*0.6,cx-R*0.3,cy-R*1.2);ctx.quadraticCurveTo(cx+R*1.5,cy-R*1.1,cx+R,cy+R*1.1);ctx.closePath();ctx.fill();ctx.strokeStyle=D.rgb(dk);ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle=D.rgb(dk,0.6);for(let k=0;k<14;k++){ctx.beginPath();ctx.arc(cx+(rnd()-0.5)*R*1.5,cy+(rnd()-0.5)*R*1.6,2+rnd()*3,0,7);ctx.fill();}return;}
  if(sym===1){
   if(V.motility>0.3&&!land){const R=S*0.2;const tn=6+Math.round(V.aggress*6);ctx.strokeStyle=D.rgb(lt,0.7);ctx.lineWidth=1.5;
    for(let k=0;k<tn;k++){const x0=cx-R*0.85+k/(tn-1)*R*1.7;ctx.beginPath();ctx.moveTo(x0,cy);for(let t=1;t<=10;t++)ctx.lineTo(x0+Math.sin(t*0.9+k)*5,cy+t*R*(0.08+0.1*V.aggress));ctx.stroke();}
    const g=ctx.createRadialGradient(cx,cy-R*0.5,R*0.1,cx,cy-R*0.2,R*1.2);g.addColorStop(0,D.rgb(lt,0.9));g.addColorStop(1,D.rgb(col,0.6));
    ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(cx,cy,R,R*0.75,0,Math.PI,0);ctx.quadraticCurveTo(cx,cy+R*0.25,cx-R,cy);ctx.fill();ctx.strokeStyle=D.rgb(dk);ctx.lineWidth=1+V.armor*3;ctx.stroke();}
   else{const R=S*0.22,arms=5+Math.round(V.motility*3);ctx.beginPath();
    for(let k=0;k<=arms*2;k++){const a=k/(arms*2)*Math.PI*2-Math.PI/2;const r=k%2?R*0.35:R;const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r*0.8;k?ctx.lineTo(px,py):ctx.moveTo(px,py);}
    ctx.closePath();ctx.fillStyle=D.rgb(col);ctx.fill();ctx.strokeStyle=D.rgb(dk);ctx.lineWidth=1.5+V.armor*3;ctx.stroke();}
   return;}
  const L=S*(0.32+0.16*V.motility),bh=S*(0.1+0.05*V.armor+0.03*(1-V.motility));
  const arth=sk===2,worm=sk<=1&&V.motility>0.2;
  const x0=cx-L/2,x1=cx+L/2;
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(cx,cy+bh+(land?S*0.11:S*0.05),L*0.5,4,0,0,7);ctx.fill();
  if(land&&!worm){ctx.strokeStyle=D.rgb(dk);
   if(arth){ctx.lineWidth=2;for(let k=0;k<6;k++){const x=x0+L*(0.25+k*0.1);ctx.beginPath();ctx.moveTo(x,cy+bh*0.4);ctx.lineTo(x+(k<3?-8:8),cy+bh+S*0.03);ctx.lineTo(x+(k<3?-12:12),cy+bh+S*0.11);ctx.stroke();}}
   else if(sk===3){ctx.lineWidth=3+V.skeleton*5;const lg=S*0.1+V.skeleton*S*0.05;for(const fx of [0.22,0.3,0.7,0.78]){const x=x0+L*fx;ctx.beginPath();ctx.moveTo(x,cy+bh*0.5);ctx.lineTo(x+3,cy+bh+lg*0.55);ctx.lineTo(x-2,cy+bh+lg);ctx.stroke();}}}
  ctx.fillStyle=D.rgb(shade(col,-0.15));
  if(!land&&!worm){ctx.beginPath();ctx.moveTo(x0+4,cy);ctx.lineTo(x0-L*0.22,cy-bh*1.1);ctx.lineTo(x0-L*0.16,cy);ctx.lineTo(x0-L*0.22,cy+bh*1.1);ctx.closePath();ctx.fill();
   if(V.motility>0.35){ctx.beginPath();ctx.moveTo(cx-L*0.1,cy-bh*0.9);ctx.lineTo(cx,cy-bh*1.9);ctx.lineTo(cx+L*0.12,cy-bh*0.9);ctx.fill();}}
  else if(land&&sk===3){ctx.strokeStyle=D.rgb(shade(col,-0.15));ctx.lineWidth=bh*0.4;ctx.beginPath();ctx.moveTo(x0+6,cy);ctx.quadraticCurveTo(x0-L*0.15,cy-bh*0.2,x0-L*0.28,cy+bh*0.6);ctx.stroke();}
  const g=ctx.createLinearGradient(0,cy-bh,0,cy+bh);g.addColorStop(0,D.rgb(lt));g.addColorStop(1,D.rgb(shade(col,-0.2)));
  ctx.fillStyle=g;ctx.beginPath();if(worm){ctx.ellipse(cx,cy,L/2,bh*0.55,0,0,7);}else ctx.ellipse(cx,cy,L/2,bh,0,0,7);ctx.fill();ctx.strokeStyle=D.rgb(dk);ctx.lineWidth=1.2+V.armor*2.5;ctx.stroke();
  if(arth||worm){ctx.lineWidth=1.2;const n=worm?10:7;const hh=worm?bh*0.55:bh;for(let k=1;k<n;k++){const x=x0+L*k/n;const h=hh*Math.sqrt(1-Math.pow((x-cx)/(L/2),2));ctx.beginPath();ctx.moveTo(x,cy-h);ctx.lineTo(x,cy+h);ctx.stroke();}}
  else if(V.armor>0.35){ctx.fillStyle=D.rgb(dk,0.7);for(let k=0;k<6;k++){const x=x0+L*(0.2+k*0.11);ctx.beginPath();ctx.moveTo(x-6,cy-bh*0.85);ctx.lineTo(x,cy-bh*(1.2+V.armor*0.4));ctx.lineTo(x+6,cy-bh*0.85);ctx.fill();}}
  if(V.toxin>0.45){ctx.fillStyle=D.rgb(hslRGB((V.hue+180)%360,0.9,0.55));for(let k=0;k<7;k++){ctx.beginPath();ctx.arc(x0+L*(0.2+rnd()*0.6),cy+(rnd()-0.5)*bh*1.1,2+rnd()*3,0,7);ctx.fill();}}
  if(V.camo>0.45){ctx.strokeStyle=D.rgb(dk,0.5);ctx.lineWidth=3;for(let k=0;k<5;k++){const x=x0+L*(0.25+k*0.12);ctx.beginPath();ctx.moveTo(x,cy-bh*0.9);ctx.lineTo(x-5,cy+bh*0.6);ctx.stroke();}}
  if(V.thermo_i===2&&V.size>1e-3){ctx.strokeStyle=D.rgb(lt,0.6);ctx.lineWidth=1;for(let k=0;k<30;k++){const t=k/30;const x=x0+L*(0.1+t*0.8);const h=bh*Math.sqrt(Math.max(0,1-Math.pow((x-cx)/(L/2),2)));ctx.beginPath();ctx.moveTo(x,cy-h);ctx.lineTo(x-3,cy-h-4);ctx.stroke();}}
  if(wP>0.2){ctx.fillStyle=D.rgb(D.plantRGB(V.pigment),0.7);for(let k=0;k<9;k++){ctx.beginPath();ctx.arc(x0+L*(0.25+rnd()*0.5),cy-bh*0.3+(rnd()-0.5)*bh*0.6,2.5,0,7);ctx.fill();}}
  const hr=(worm?bh*0.55:bh)*(0.55+0.7*Math.min(V.neural,V.multicell));const hx=x1-hr*0.4,hy=cy-(worm?0:bh*0.2);
  ctx.fillStyle=D.rgb(lt);ctx.beginPath();ctx.arc(hx,hy,hr,0,7);ctx.fill();ctx.strokeStyle=D.rgb(dk);ctx.lineWidth=1.2;ctx.stroke();
  if(wH>0.3){ctx.strokeStyle=D.rgb(dk);ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(hx+hr*0.2,hy+hr*0.45);ctx.lineTo(hx+hr*0.95,hy+hr*0.3);ctx.stroke();
   if(V.aggress>0.5){ctx.fillStyle='#f4f1e6';for(let k=0;k<4;k++){const x=hx+hr*(0.3+k*0.17);ctx.beginPath();ctx.moveTo(x,hy+hr*0.42);ctx.lineTo(x+2.5,hy+hr*0.42+4);ctx.lineTo(x+5,hy+hr*0.42);ctx.fill();}}}
  if(V.sensing>0.15){const er=hr*(0.16+0.3*V.sensing);ctx.fillStyle='#f3f6ee';ctx.beginPath();ctx.arc(hx+hr*0.35,hy-hr*0.2,er,0,7);ctx.fill();ctx.fillStyle='#0b1218';ctx.beginPath();ctx.arc(hx+hr*0.42,hy-hr*0.2,er*0.55,0,7);ctx.fill();}
  if(arth&&V.sensing>0.3){ctx.strokeStyle=D.rgb(dk);ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(hx+hr*0.3,hy-hr*0.8);ctx.quadraticCurveTo(hx+hr*1.2,hy-hr*2.2,hx+hr*2,hy-hr*1.8);ctx.stroke();}
  if(V.social>0.6){ctx.fillStyle=D.rgb(col,0.25);ctx.beginPath();ctx.ellipse(cx-L*0.45,cy-bh*1.6,L*0.28,bh*0.55,0,0,7);ctx.fill();}
 }
};

/* ---------- 고해상도 지도 ---------- */
function ramp(stops,t){t=clamp(t,0,1);for(let i=1;i<stops.length;i++){if(t<=stops[i][0]){const a=stops[i-1],b=stops[i];const k=(t-a[0])/(b[0]-a[0]);return [lerp(a[1][0],b[1][0],k),lerp(a[1][1],b[1][1],k),lerp(a[1][2],b[1][2],k)];}}return stops[stops.length-1][1];}
function lut(stops,n){const o=new Uint8ClampedArray(n*3);for(let i=0;i<n;i++){const c=ramp(stops,i/(n-1));o[i*3]=c[0];o[i*3+1]=c[1];o[i*3+2]=c[2];}return o;}
const TEMP=[[0,[40,40,140]],[0.3,[60,120,220]],[0.45,[150,210,235]],[0.55,[240,235,190]],[0.7,[250,170,80]],[0.85,[220,70,50]],[1,[120,20,40]]];
D.tempRamp=TEMP;D.ramp=ramp;
const L_TEMP=lut(TEMP,256);
const L_OCEAN=lut([[0,[70,160,170]],[0.08,[40,120,150]],[0.35,[22,74,120]],[1,[7,24,56]]],256); // 0=얕음 → 1=깊음(5km)
const L_LAND=lut([[0,[232,238,244]],[0.2,[214,220,226]],[0.3,[150,148,138]],[0.45,[118,104,82]],[0.62,[140,116,82]],[0.78,[184,148,98]],[0.9,[176,110,72]],[1,[140,70,50]]],256); // T 220→380K
const L_LIGHT=lut([[0,[5,5,15]],[0.5,[150,110,30]],[1,[255,240,170]]],256);
const L_CHEM=lut([[0,[8,12,24]],[0.08,[24,34,54]],[0.45,[200,90,30]],[1,[255,220,120]]],256);
const L_UV=lut([[0,[8,6,20]],[0.4,[90,40,160]],[1,[230,150,255]]],256);
function prep(s){
 if(s._tx)return s._tx;
 const {W:HW,H:HH,e,sea}=s.hi;const n=HW*HH;
 const land=new Uint8Array(n),km=new Float32Array(n),sh=new Float32Array(n),edge=new Uint8Array(n);
 for(let i=0;i<n;i++){const v=e[i];if(v>=sea){land[i]=1;km[i]=(v-sea)/Math.max(0.05,1-sea)*5;}else km[i]=-(sea-v)/Math.max(0.05,sea)*5;}
 for(let y=0;y<HH;y++)for(let x=0;x<HW;x++){const i=y*HW+x;const xl=y*HW+(x-1+HW)%HW,xr=y*HW+(x+1)%HW,yu=Math.max(0,y-1)*HW+x,yd=Math.min(HH-1,y+1)*HW+x;
  const dx=km[xr]-km[xl],dy=km[yd]-km[yu];const k=land[i]?0.55:0.12;sh[i]=clamp(1+(-dx*0.7-dy*0.7)*k,0.55,1.4);
  if(land[i]!==land[xl]||land[i]!==land[xr]||land[i]!==land[yu]||land[i]!==land[yd])edge[i]=1;}
 // 열 단위 쌍선형 보간 표
 const W=s.W,H=s.H;const cx0=new Int16Array(HW),cx1=new Int16Array(HW),wx=new Float32Array(HW),cy0=new Int16Array(HH),cy1=new Int16Array(HH),wy=new Float32Array(HH);
 for(let x=0;x<HW;x++){const f=(x+0.5)/HW*W-0.5;const f0=Math.floor(f);cx0[x]=(f0+W)%W;cx1[x]=(f0+1)%W;wx[x]=f-f0;}
 for(let y=0;y<HH;y++){const f=clamp((y+0.5)/HH*H-0.5,0,H-1.0001);const f0=Math.floor(f);cy0[y]=f0;cy1[y]=Math.min(H-1,f0+1);wy[y]=f-f0;}
 return s._tx={land,km,sh,edge,cx0,cx1,wx,cy0,cy1,wy,img:null};
}
function blur4(arr,W,H){const t=new Float32Array(arr.length);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=(y*W+x)*4;for(let dy=-1;dy<=1;dy++){const yy=Math.min(H-1,Math.max(0,y+dy));for(let dx=-1;dx<=1;dx++){const q=(yy*W+(x+dx+W)%W)*4;const w=(dx===0&&dy===0)?4:(dx===0||dy===0)?2:1;t[o]+=arr[q]*w;t[o+1]+=arr[q+1]*w;t[o+2]+=arr[q+2]*w;t[o+3]+=arr[q+3]*w;}}for(let k=0;k<4;k++)t[o+k]/=16;}arr.set(t);}
D.texture=function(s,layer,cv){
 const P=prep(s);const {W:HW,H:HH}=s.hi;const W=s.W,H=s.H,N=W*H,C=s.cell;
 if(cv.width!==HW||cv.height!==HH){cv.width=HW;cv.height=HH;}
 const ctx=cv.getContext('2d');if(!P.img||P.img.width!==HW)P.img=ctx.createImageData(HW,HH);const d=P.img.data;
 // 칸 단위 값
 const Tsl=new Float32Array(N),val=new Float32Array(N);
 const vL=new Float32Array(N*4),vO=new Float32Array(N*4); // [biomass,r,g,b]
 for(let c=0;c<N;c++)Tsl[c]=C.T[c]+6.5*Math.max(0,C.elev[c]);
 if(layer==='light')for(let c=0;c<N;c++)val[c]=C.light[c]/1.3;
 else if(layer==='chem')for(let c=0;c<N;c++)val[c]=C.chem[c]/1.2;
 if(layer==='terrain')for(const a of s.agents){if(a.ph.wP<0.3)continue;const w=a.B*a.ph.wP;const rgb=a.rgbP||(a.rgbP=D.plantRGB(a.ph.V.pigment));const arr=C.ocean[a.c]?vO:vL;const o=a.c*4;arr[o]+=w;arr[o+1]+=rgb[0]*w;arr[o+2]+=rgb[1]*w;arr[o+3]+=rgb[2]*w;}
 if(layer==='terrain'){blur4(vL,W,H);blur4(vL,W,H);blur4(vO,W,H);blur4(vO,W,H);}
 const evap=s.evap,uvL=s.rad.uv;
 const {land,km,sh,edge,cx0,cx1,wx,cy0,cy1,wy}=P;
 const bil=(arr,a,b,c2,dd,tx,ty)=>(arr[a]*(1-tx)+arr[b]*tx)*(1-ty)+(arr[c2]*(1-tx)+arr[dd]*tx)*ty;
 for(let y=0;y<HH;y++){const r0=cy0[y]*W,r1=cy1[y]*W,ty=wy[y];
  for(let x=0;x<HW;x++){const i=y*HW+x,o=i*4;const a=r0+cx0[x],b=r0+cx1[x],c2=r1+cx0[x],dd=r1+cx1[x],tx=wx[x];
   const isL=land[i]||evap;const k=km[i];let R,G,B;
   const T=bil(Tsl,a,b,c2,dd,tx,ty)-(isL&&k>0?6.5*k:0);
   if(layer==='terrain'){
    if(!isL){const q=Math.min(255,(-k/5)*255|0)*3;R=L_OCEAN[q];G=L_OCEAN[q+1];B=L_OCEAN[q+2];
     const vb=vO[a*4]*(1-tx)*(1-ty)+vO[b*4]*tx*(1-ty)+vO[c2*4]*(1-tx)*ty+vO[dd*4]*tx*ty;
     if(vb>0.03){const kk=Math.min(0.42,vb/2.4);const cc=[a,b,c2,dd],ww=[(1-tx)*(1-ty),tx*(1-ty),(1-tx)*ty,tx*ty];let sr=0,sg=0,sb=0,sw=0;for(let j=0;j<4;j++){const m=vO[cc[j]*4];if(m>0){sr+=vO[cc[j]*4+1]*ww[j];sg+=vO[cc[j]*4+2]*ww[j];sb+=vO[cc[j]*4+3]*ww[j];sw+=m*ww[j];}}if(sw>0){R+=(sr/sw-R)*kk;G+=(sg/sw-G)*kk;B+=(sb/sw-B)*kk;}}
     if(T<273){const ic=clamp((273-T)/5,0,1);R+=(212-R)*ic;G+=(228-G)*ic;B+=(238-B)*ic;}
     const f=sh[i];R*=f;G*=f;B*=f;}
    else{
     if(evap&&!land[i]){R=150;G=124;B=96;}
     else{const q=clamp((T-220)/160*255,0,255)|0;R=L_LAND[q*3];G=L_LAND[q*3+1];B=L_LAND[q*3+2];}
     const vb=vL[a*4]*(1-tx)*(1-ty)+vL[b*4]*tx*(1-ty)+vL[c2*4]*(1-tx)*ty+vL[dd*4]*tx*ty;
     if(vb>0.02){const kk=Math.min(0.85,vb/0.9);const cc=[a,b,c2,dd],ww=[(1-tx)*(1-ty),tx*(1-ty),(1-tx)*ty,tx*ty];let sr=0,sg=0,sb=0,sw=0;for(let j=0;j<4;j++){const m=vL[cc[j]*4];if(m>0){sr+=vL[cc[j]*4+1]*ww[j];sg+=vL[cc[j]*4+2]*ww[j];sb+=vL[cc[j]*4+3]*ww[j];sw+=m*ww[j];}}if(sw>0){R+=(sr/sw-R)*kk;G+=(sg/sw-G)*kk;B+=(sb/sw-B)*kk;}}
     if(T<265){const sn=clamp((265-T)/6,0,1);R+=(240-R)*sn;G+=(244-G)*sn;B+=(248-B)*sn;}
     const f=sh[i];R*=f;G*=f;B*=f;}
   }else{
    let q;
    if(layer==='temp'){q=clamp((T-210)/160*255,0,255)|0;R=L_TEMP[q*3];G=L_TEMP[q*3+1];B=L_TEMP[q*3+2];}
    else if(layer==='light'){q=clamp(bil(val,a,b,c2,dd,tx,ty)*255,0,255)|0;R=L_LIGHT[q*3];G=L_LIGHT[q*3+1];B=L_LIGHT[q*3+2];}
    else if(layer==='chem'){q=clamp(bil(val,a,b,c2,dd,tx,ty)*255,0,255)|0;if(isL&&!evap)q=Math.min(q,40);R=L_CHEM[q*3];G=L_CHEM[q*3+1];B=L_CHEM[q*3+2];}
    else{q=clamp(uvL*(isL?1:0.2)/1.2*255,0,255)|0;R=L_UV[q*3];G=L_UV[q*3+1];B=L_UV[q*3+2];}
    const f=0.85+0.15*sh[i];R*=f;G*=f;B*=f;
    if(edge[i]){R*=0.55;G*=0.55;B*=0.55;}
   }
   d[o]=R;d[o+1]=G;d[o+2]=B;d[o+3]=255;}}
 ctx.putImageData(P.img,0,0);
 D.lastTex={s,layer,t:s.t,cv,at:performance.now()}; // 같은 장면을 다른 곳(타임랩스 기록)이 다시 굽지 않도록
 return cv;
};
D.agentRGB=function(a,s,mode){
 if(mode==='troph'){const p=a.ph;return [60*p.wP+255*p.wC+240*p.wH,220*p.wP+150*p.wC+70*p.wH,90*p.wP+40*p.wC+120*p.wH];}
 return hslRGB(s.species[a.sp].hue,0.75,0.62);
};
D.starGlow=function(ctx,x,y,r,T){const c=D.bbRGB(T);const g=ctx.createRadialGradient(x,y,0,x,y,r*3);g.addColorStop(0,D.rgb([255,255,255]));g.addColorStop(0.25,D.rgb(c));g.addColorStop(0.45,D.rgb(c,0.35));g.addColorStop(1,D.rgb(c,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3,0,7);ctx.fill();};

window.DRAW=D;
})();
