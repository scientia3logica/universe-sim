/* 생명 진화 시뮬 물리 모듈 (언어 공통). engine.js / engine.en.js 가 window.EVO_PHYS 로 쓴다.
   ① 항성 진화: Hurley, Pols & Tout (2000, MNRAS 315, 543)의 SSE 맞춤식 + Tout 외 (1996, MNRAS 281, 257)의 영년 주계열식.
      계수는 두 논문이 공표한 값. 질량·금속 함량·나이 → 광도·반지름·온도·수명.
   ② 복사: HEXTOR(Blue Marble Space, MIT License, Haqq-Misra 외 2016·2022)의 복사-대류 계산표를 줄여서 넣은 것.
      나가는 적외선(기압 9단 × CO2 8단 × 온도 19단)과 행성 반사율(지표 반사율에 대한 3계수 식, 원표와의 오차 0.003 이하).
   ③ 기후: 위도 32칸 에너지 균형 모형(North 1975; Williams & Kasting 1997). 얼음-반사율 되먹임과 눈덩이 상태의 이력 현상이 저절로 나온다.
      조석 고정 행성은 별을 바로 받는 점에서 잰 각도로 같은 식을 푼다.
   Copyright (c) 2020 Blue Marble Space (HEXTOR tables): permission is granted under the MIT License, provided "as is" without warranty. */
'use strict';
(function(){
const PH={};
const clamp=(x,a,b)=>x<a?a:x>b?b:x,SB=5.670374e-8;PH.SB=SB;
/* ---------- ① 항성 ---------- */
const CO={xz:[0.3970417,-0.32913574,0.34776688,0.37470851,0.09011915,8.527626,-24.41225973,56.43597107,37.06152575,5.4562406,0.00025546,-0.00123461,-0.00023246,0.00045519,0.00016176,5.432889,-8.62157806,13.44202049,14.51584135,3.39793084,5.563579,-10.32345224,19.4432298,18.97361347,4.16903097,0.7886606,-2.90870942,6.54713531,4.05606657,0.53287322,0.00586685,-0.01704237,0.03872348,0.02570041,0.00383376,1.715359,0.62246212,-0.92557761,-1.16996966,-0.30631491,6.597788,-0.42450044,-12.13339427,-10.73509484,-2.51487077,10.08855,-7.11727086,-31.67119479,-24.24848322,-5.33608972,1.012495,0.3269969,-0.00923418,-0.03876858,-0.0041275,0.07490166,0.02410413,0.07233664,0.03040467,0.00197741,0.01077422,3.082234,0.9447205,-2.15200882,-2.49219496,-0.63848738,17.84778,-7.4534569,-48.96066856,-40.05386135,-9.09331816,0.00022582,-0.00186899,0.00388783,0.00142402,-7.671e-05],xt:[1593.89,2053.038,1231.226,232.7785,2706.708,1483.131,577.2723,74.1123,146.6143,-104.8442,-67.95374,-13.91127,0.0414196,0.04564888,0.02958542,0.005571483,0.3426349,19.49814,1.758178,-6.008212,-4.470533,4.90383,0.05212154,0.03166411,-0.002750074,-0.002271549,1.312179,-0.3294936,0.0923186,0.02610989,0.8073972],xl:[1.031538,-0.243448,7.732821,6.460705,1.374484,1.043715,-1.577474,-5.168234,-5.596506,-1.299394,785.9573,-8.542048,-26.42511,-9.585707,3858.911,2459.681,-76.30093,-348.6057,-48.61703,288.872,295.2979,185.0341,37.97254,7.19658,0.5613746,0.3805871,0.08398728,0.23214,0.001828075,-0.02232007,-0.003378734,0.01163659,0.003427682,0.001421393,-0.003710666,0.0104802,-0.01231921,-0.0168686,-0.004234354,1.55559,-0.3223927,-0.5197429,-0.1066441,0.3855707,-0.6104166,5.676742,10.60894,5.284014,0.3579064,-0.6442936,5.494644,10.54952,5.280991,0.9587587,0.8777464,0.2017321,0.1910302,0.1158624,0.0334899,0.002599706,0.3931056,0.07277637,-0.1366593,-0.04508946,0.3267776,0.1204424,0.09988332,0.02455361,0.5990212,0.05570264,0.06207626,0.01777283],xr:[0.2187715,-2.154437,-3.768678,-1.975518,-0.3021475,1.46644,1.839725,6.442199,4.023635,0.6957529,26.52091,81.78458,115.6058,76.33811,19.50698,1.472103,-2.947609,-3.312828,-0.9945065,3.071048,-5.679941,-9.745523,-3.594543,-0.08672073,2.61789,1.019135,-0.03292551,-0.07445123,0.01075567,0.01773287,0.009610479,0.001732469,1.476246,1.899331,1.19501,0.3035051,5.502535,-0.06601663,0.09968707,0.03599801,0.4907546,-0.1683928,-0.3108742,-0.07202918,4.53707,-4.465455,-1.61269,-1.623246,1.79622,0.281402,1.423325,0.3421036,2.256216,0.37734,1.537867,0.4396373,0.001564231,0.001653042,-0.004439786,-0.004951011,-0.00121653,5.210157,-4.143695,-2.12087,1.071489,-0.1164852,-0.08623831,-0.01582349,0.7108492,0.7935927,0.3926983,0.03622146,3.478514,-0.02585474,-0.01512955,-0.002833691,0.003969331,0.004539076,0.001720906,0.0001897857,0.9132108,-0.1653695,0.03636784,0.01192334,0.01083057,1.230969,1.551656,-0.1668868,0.5818123,-11.05027,-16.6807,0.7615495,0.1068243,-0.2011333,-0.09371415,-0.1015564,-0.2161264,-0.05182516,-0.3868776,-0.5457078,-0.1463472,9.409838,1.522928,0.7330122,0.5192827,0.2316416,0.008346941,1.172768,-0.1209262,-0.1193023,-0.02859837,0.3982622,-0.2296279,-0.2262539,-0.05219837,3.571038,-0.02223625,-0.02611794,-0.006359648],xg:[95.11033,68.19618,-10.45625,-14.74939,31.13458,10.12033,-4.650511,-2.463185,1.413057,0.4578814,-0.06850581,-0.05588658,39.10862,51.96646,22.6497,2.87368,4.597479,-0.2855179,0.2709724,6.682518,0.2827718,-0.07294429,4.637345,9.301992,162.6062,-11.68838,-5.498343,0.3336833,-0.1458043,-0.02011751,74.25137,17.90236,30.3391,10.18259,926.8325,-97.39859,-77.02152,-31.58268,11.27018,1.622158,-1.443664,-0.9474699,2.474401,0.3892972,0.9960283,0.8164393,2.38383,2.223436,0.8638115,0.1231572,0.2561062,0.07072646,-0.05444596,-0.05798167,-0.01349129,1.157338,1.467883,4.299661,3.1305,0.699208,0.01640687,0.4022765,0.305001,0.9962137,0.7914079,0.1728098,1.125124,1.306486,3.622359,2.601976,0.303127,-0.1343798,0.3349489,0.004531269,0.1131793,0.2300156,0.07632745,1.467794,2.798142,9.45558,8.963904,3.339719,0.4426929,0.4658512,0.2597451,0.9048179,0.7394505,0.1607092,1.110866,0.9623856,2.735487,2.445602,0.8826352,0.1140142,-0.1584333,-0.1728865,-0.4461431,-0.3925259,-0.1276203,-0.01308728,0.09796164,1.350554,0.1445216,-0.06180219,0.03093878,0.0156709,1.304129,0.1395919,0.004142455,-0.009732503,0.5114149,-0.0116085],xh:[2751.631,355.7098,-0.03820831,0.05872664,15.0,107.1738,-89.70339,-39.49739,734.8793,-153.102,-37.937,9.219293,-2.005865,-0.5561309,2.917412,1.57529,0.5751814,0.637176,0.3880523,4.916389,2.862149,0.784485,3.629118,-0.9112722,1.042291,16.09901,7.391573,22.7701,8.334227,0.17475,0.06271202,-0.02324229,-0.01844559,2.752869,0.02729201,0.4996927,0.2496551,-0.09138012,-0.3671407,3.518506,1.11244,-0.4556216,-0.2179426,131.4955,20.09258,-0.5143082,-1.37914,18.23973,-3.074559,-4.307878,15.0,2.327037,2.403445,1.208407,0.2087263,0.1079113,0.01762409,0.01096601,0.003058818,2.327409,0.6901582,-0.2158431,-0.1084117,1.997378,-0.8126205,2.214315,-1.975747,0.4805428,2.47162,-5.401682,3.247361,5.072525,11.46189,6.961724,1.316965,5.13974,1.127733,0.2344416,-0.3793726,54.96045,-12.89968,6.385758,1.832694,-0.05766608,0.05696128,121.1104,1.647903,2.063983,0.7363827,0.2654323,-0.06140719,221.4088,218.7113,11.70177,-26.3534,2.00316,0.9388871,0.965645,0.2362266]};
const lg=Math.log10,pw=Math.pow,mx=Math.max,mn=Math.min;
const _zc={};
function zconst(feh){
 const z=clamp(0.02*pw(10,feh||0),1e-4,0.03),key=z.toFixed(6);if(_zc[key])return _zc[key];
 const x=lg(z/0.02),lz=lg(z);
 const P=(a,i,n)=>{let v=0;for(let k=n-1;k>=0;k--)v=v*x+a[i-1+k];return v;}; // a(i)+x·a(i+1)+…
 const {xz,xt,xl,xr,xg,xh}=CO,a=[],g=[];
 for(let i=0;i<7;i++)a[1+i]=P(xz,1+5*i,5);
 for(let i=0;i<5;i++)a[8+i]=P(xz,36+5*i,5);
 a[13]=xz[60];for(let i=0;i<3;i++)a[14+i]=P(xz,62+5*i,5);
 for(let i=0;i<4;i++)a[17+i]=P(xt,1+4*i,4);a[21]=xt[16];
 a[22]=P(xt,18,4);a[23]=xt[21];a[24]=P(xt,23,4);a[25]=P(xt,27,4);a[26]=xt[30];
 a[30]=P(xl,15,5);a[27]=P(xl,1,5)*a[30];a[28]=P(xl,6,5)*a[30];a[29]=P(xl,11,4);a[31]=P(xl,20,4);a[32]=P(xl,24,4);
 for(let i=0;i<4;i++)a[33+i]=P(xl,28+4*i,4);
 a[37]=mx(0.9,1.1064+x*(0.415+0.18*x));a[38]=mx(1,1.19+x*(0.377+0.176*x));if(z>0.01){a[37]=mn(a[37],1);a[38]=mn(a[38],1.1);}
 a[39]=mx(0.145,0.0977-x*(0.231+0.0753*x));a[40]=mn(0.24+x*(0.18+0.595*x),0.306+0.053*x);a[41]=mn(0.33+x*(0.132+0.218*x),0.3625+0.062*x);
 a[42]=(a[33]+a[34]*pw(2,a[36]))/(pw(2,0.4)+a[35]*pw(2,1.9));
 a[43]=P(xl,44,5);a[44]=P(xl,49,5);a[45]=P(xl,54,3);a[46]=mx(0.6355-0.4192*x,mx(1.25,mn(1.4,1.5135+0.3769*x)));
 for(let i=0;i<4;i++)a[47+i]=P(xl,57+4*i,4);a[51]=a[46];
 a[54]=P(xr,11,5);a[52]=P(xr,1,5)*a[54];a[53]=P(xr,6,5)*a[54];a[55]=P(xr,16,4);a[56]=P(xr,20,4);a[57]=xr[23];
 for(let i=0;i<4;i++)a[58+i]=P(xr,25+4*i,4);
 a[62]=pw(10,mx(0.097-0.1072*(lz+3),mx(0.097,mn(0.1461,0.1461+0.1237*(lz+2)))));
 {const m2=a[62]+0.1;a[63]=(a[52]+a[53]*pw(a[62],a[55]))/(a[54]+pw(a[62],a[56]));a[64]=(a[57]*pw(m2,3)+a[58]*pw(m2,a[61])+a[59]*pw(m2,a[61]+1.5))/(a[60]+pw(m2,5));}
 for(let i=0;i<4;i++)a[65+i]=P(xr,41+4*i,4);a[69]=P(xr,57,5);a[70]=mx(0.9,mn(1,1.116+0.166*x));
 a[71]=mx(0.8,mn(0.8-2*x,mx(1.477+0.296*x,mn(1.6,-0.308-1.046*x))));a[72]=P(xr,62,3);a[73]=mx(0.065,0.0843-x*(0.0475+0.0352*x));a[74]=0.0736+x*(0.0749+0.04426*x);if(z<0.004)a[74]=mn(0.055,a[74]);
 a[75]=mx(0.091,mn(0.121,0.136+0.0352*x));a[76]=a[65]*pw(a[71],a[67])/(a[66]+pw(a[71],a[68]));if(a[70]>a[71]){a[70]=a[71];a[75]=a[76];}
 for(let i=0;i<4;i++)a[77+i]=P(xr,65+4*i,4);a[81]=xr[80]+x*(xr[81]+x*x*xr[82]);if(z>0.01)a[81]=mx(a[81],0.95);a[82]=mx(1.4,mn(1.6,1.6+x*(0.764+0.3322*x)));
 a[83]=mx(P(xr,84,4),P(xr,96,3));a[84]=mx(mn(0,P(xr,88,4)),P(xr,99,3));a[85]=mx(0,mn(P(xr,92,4),7.454+9.046*x));a[86]=mn(xr[101]+x*xr[102],mx(2,-13.3-18.6*x));
 a[87]=mn(1.5,mx(0.4,2.493+1.1475*x));a[88]=mx(mx(1,mn(1.27,0.8109-0.6282*x)),0.6355-0.4192*x);a[89]=mx(5.85542e-2,-0.2711-x*(0.5756+0.0838*x));
 for(let i=0;i<4;i++)a[90+i]=P(xr,104+4*i,4);a[94]=mn(1.25,mx(1.1,1.9848+x*(1.1386+0.3564*x)));a[95]=0.063+x*(0.0481+0.00984*x);a[96]=mn(1.3,mx(0.45,1.2+2.45*x));a[97]=z>0.0009?10:20;
 // 거성 가지
 for(let i=0;i<4;i++)g[1+i]=P(xg,1+4*i,4);g[5]=P(xg,17,3);g[6]=P(xg,20,3);g[3]=pw(g[3],g[6]);g[7]=xg[22];g[8]=xg[23];
 g[17]=mn(mx(pw(10,-4.6739-0.9394*lz),-0.04167+55.67*z),0.4771-9329.21*pw(z,2.94));g[18]=mn(0.54,0.397+x*(0.28826+0.5293*x));
 g[19]=pw(10,mx(-0.1451,-2.2794-lz*(1.5175+0.254*lz)));if(z>0.004)g[19]=mx(g[19],0.7307+14265.1*pw(z,3.395));
 g[20]=P(xg,45,6);g[21]=P(xg,51,5);g[22]=P(xg,56,6);g[23]=P(xg,62,5);
 g[38]=xh[0]+x*xh[1];g[39]=xh[2]+x*xh[3];g[40]=xh[4];g[42]=pw(P(xh,6,3),2);g[43]=P(xh,9,3);g[44]=pw(P(xh,12,3),2);
 const c={z,a,g,mhook:1.0185+x*(0.16015+0.0892*x),mhef:1.995+x*(0.25+0.087*x),tx:mx(0.95,mx(0.95-10/3*(z-0.01),mn(0.99,0.98-100/7*(z-0.001)))),lD:5.37+0.135*x};
 {const l0=(g[42]+g[43]*pw(c.mhef,3.8))/(g[44]+c.mhef*c.mhef);g[41]=(g[38]*pw(c.mhef,g[39])-l0)/(Math.exp(c.mhef*g[40])*l0);}
 return _zc[key]=c;
}
function lzams(m,a){return (a[1]*pw(m,5.5)+a[2]*pw(m,11))/(a[3]+pw(m,3)+a[4]*pw(m,5)+a[5]*pw(m,7)+a[6]*pw(m,8)+a[7]*pw(m,9.5));}
function rzams(m,a){return (a[8]*pw(m,2.5)+a[9]*pw(m,6.5)+a[10]*pw(m,11)+a[11]*pw(m,19)+a[12]*pw(m,19.5))/(a[13]+a[14]*m*m+a[15]*pw(m,8.5)+pw(m,18.5)+a[16]*pw(m,19.5));}
const lin=(m,m0,y0,m1,y1)=>y0+(y1-y0)*(m-m0)/(m1-m0);
function msCoef(m,c){const a=c.a,o={};
 o.tb=(a[17]+a[18]*pw(m,4)+a[19]*pw(m,5.5)+pw(m,7))/(a[20]*m*m+a[21]*pw(m,7));                      // 거성 가지 바닥까지(백만 년)
 o.fh=mx(0.5,1-0.01*mx(a[22]/pw(m,a[23]),a[24]+a[25]/pw(m,a[26])));o.th=o.fh*o.tb;o.tm=mx(c.tx,o.fh)*o.tb;
 o.L0=lzams(m,a);o.R0=rzams(m,a);
 o.L1=(a[27]*pw(m,3)+a[28]*pw(m,4)+a[29]*pw(m,a[32]+1.8))/(a[30]+a[31]*pw(m,5)+pw(m,a[32]));
 const m2=a[62]+0.1,rl=mm=>(a[52]+a[53]*pw(mm,a[55]))/(a[54]+pw(mm,a[56]));
 o.R1=m<=a[62]?mx(1.5*o.R0,rl(m)):m>=m2?(a[57]*pw(m,3)+a[58]*pw(m,a[61])+a[59]*pw(m,a[61]+1.5))/(a[60]+pw(m,5)):a[63]+(a[64]-a[63])/0.1*(m-a[62]);
 o.la=m>=2?(a[33]+a[34]*pw(m,a[36]))/(pw(m,0.4)+a[35]*pw(m,1.9)):m<=0.5?a[39]:m<=0.7?lin(m,0.5,a[39],0.7,0.3):m<=a[37]?lin(m,0.7,0.3,a[37],a[40]):m<=a[38]?lin(m,a[37],a[40],a[38],a[41]):lin(m,a[38],a[41],2,a[42]);
 o.lb=mx(0,a[43]-a[44]*pw(m,a[45]));if(m>a[46]&&o.lb>0){const a1=a[43]-a[44]*pw(a[46],a[45]);o.lb=mx(0,a1-10*a1*(m-a[46]));}
 o.le=mn(a[97],m<=1?10:m>=1.1?20:10+100*(m-1));
 const lh=mm=>mn(a[47]/pw(mm,a[48]),a[49]/pw(mm,a[50]));o.lh=m<=c.mhook?0:m>=a[51]?lh(m):lh(a[51])*pw((m-c.mhook)/(a[51]-c.mhook),0.4);
 const ra=mm=>a[65]*pw(mm,a[67])/(a[66]+pw(mm,a[68]));o.ra=m<=0.5?a[73]:m<=0.65?lin(m,0.5,a[73],0.65,a[74]):m<=a[70]?lin(m,0.65,a[74],a[70],a[75]):m<=a[71]?lin(m,a[70],a[75],a[71],a[76]):m<=a[72]?ra(m):ra(a[72])+a[69]*(m-a[72]);
 const rb=mm=>a[77]*pw(mm,3.5)/(a[78]+pw(mm,a[79]));o.rb=(m<=1?1.06:m<=a[82]?lin(m,1,1.06,a[82],a[81]):m<=2?lin(m,a[82],a[81],2,rb(2)):m<=16?rb(m):rb(16)+a[80]*(m-16))-1;
 if(m>a[88]+0.1)o.rg=0;else{let b1=mx(0,a[83]+a[84]*pw(1-a[85],a[86]));if(m<=1)o.rg=a[83]+a[84]*pw(Math.abs(m-a[85]),a[86]);else if(m<=a[88])o.rg=b1+(a[89]-b1)*pw((m-1)/(a[88]-1),a[87]);else{if(a[88]>1)b1=a[89];o.rg=b1-10*b1*(m-a[88]);}o.rg=mx(0,o.rg);}
 const rh=mm=>(a[90]+a[91]*pw(mm,3.5))/(a[92]*pw(mm,3)+pw(mm,a[93]))-1;o.rh=m<=c.mhook?0:m<=a[94]?a[95]*Math.sqrt((m-c.mhook)/(a[94]-c.mhook)):m<=2?a[95]+(rh(2)-a[95])*pw((m-a[94])/(2-a[94]),a[96]):rh(m);
 return o;}
// 주계열의 한 순간: f = 나이/주계열 수명
function msAt(o,f){const t=f*o.tm,t1=mn(1,t/o.th),t2=mx(0,mn(1,(t-0.99*o.th)/(0.01*o.th)));
 const lx=lg(o.L1/o.L0),rx=lg(o.R1/o.R0);
 return {L:o.L0*pw(10,o.la*f+o.lb*pw(f,o.le)+(lx-o.la-o.lb)*f*f-o.lh*(t1*t1-t2*t2)),R:o.R0*pw(10,o.ra*f+o.rb*pw(f,10)+o.rg*pw(f,40)+(rx-o.ra-o.rb-o.rg)*f*f*f-o.rh*(t1*t1*t1-t2*t2*t2))};}
const tOf=(L,R)=>5772*pw(L/(R*R),0.25);
const _sc={};
/* 붉은 별 보정(0.10~0.75 M☉, 0.05 간격): 항성 모형은 M형 별의 반지름을 5% 남짓 작게, 온도를 높게 잡습니다. 관측값(Mann 외 2015; Pecaut & Mamajek 2013)에 맞춥니다 */
const ML=[1.06,1.0,0.8,0.79,0.77,0.81,0.9,0.95,0.96,0.95,0.95,0.99,1.03,1],MR=[0.95,0.9,0.95,0.98,0.985,0.99,1,1.01,1.02,1.03,1.02,1,1,1];
PH.star=function(M,feh){
 const key=M+'|'+(feh||0);if(_sc[key])return _sc[key];
 const c=zconst(feh),m=clamp(M,0.08,100),o=msCoef(m,c),g=c.g;
 const sun=PH._sun||(PH._sun=(function(){const cc=zconst(0),oo=msCoef(1,cc),q=msAt(oo,4567/oo.tm);return {l:1/q.L,r:1/q.R};})()); // 45.67억 살 태양 = 1 L☉, 1 R☉
 let kL=sun.l,kR=sun.r;
 if(M>100){kL*=M/100;kR*=pw(M/100,0.55);} // 100 M☉ 위는 에딩턴 한계(L∝M)로 이어 붙임
 {const x=clamp((m-0.1)/0.65,0,1)*13,i=mn(12,x|0),f=x-i;kL*=ML[i]*(1-f)+ML[i+1]*f;kR*=MR[i]*(1-f)+MR[i+1]*f;}
 if(m<0.2){const w=clamp(Math.log(0.2/m)/Math.log(0.2/0.09),0,1.13);kL*=pw(PH.LMK,w);kR*=pw(PH.RMK,w);}
 const b={M,feh:feh||0,o,kL,kR,tau:o.tm/1000};
 if(M<0.08)b.tau*=pw(0.08/M,2.5);
 // 거성 단계(8 M☉ 이하): 거성 가지 바닥 광도, 헬륨 점화 광도와 시각
 b.Lbgb=(g[1]*pw(m,g[5])+g[2]*pw(m,g[8]))/(g[3]+g[4]*pw(m,g[7])+pw(m,g[6]));
 b.LHe=m<c.mhef?g[38]*pw(m,g[39])/(1+g[41]*Math.exp(m*g[40])):(g[42]+g[43]*pw(m,3.8))/(g[44]+m*m);
 b.rg=L=>mn(g[20]/pw(m,g[21]),g[22]/pw(m,g[23]))*(pw(L,g[18])+g[17]*pw(L,g[19]));
 const D=pw(10,m<=2?c.lD:mx(mx(-1,0.5*c.lD-0.06*m),0.975*c.lD-0.18*m)),p=m<=2?6:5,AH=pw(10,mx(-4.8,mn(-5.7+0.8*m,-4.1+0.14*m)));
 b.gb={D,p,AH,ti:o.tb+pw(D/b.Lbgb,(p-1)/p)/((p-1)*AH*D)};
 b.tHe=mx(o.tb*1.0001,b.gb.ti-pw(D/mx(b.LHe,b.Lbgb*1.01),(p-1)/p)/((p-1)*AH*D));
 b.tCHe=0.12*o.tb*(m<2?1:1.6);b.tEnd=b.tHe+b.tCHe*1.15;
 const now=PH.starAt(b,0.45*b.tau);b.L=now.L;b.R=now.R;b.T=now.T;
 return _sc[key]=b;};
PH.LMK=0.735;PH.RMK=1.055; // 트라피스트-1(0.0898 M☉, 5.5×10⁻⁴ L☉)과 프록시마에 맞춘 저질량 끝 보정
/* 단계 이름은 엔진의 표기를 그대로 쓴다 */
PH.starAt=function(b,age){const f=mx(0,age/b.tau),o=b.o,ms=f*o.tm;let L,R,phase;
 if(f<=1){const q=msAt(o,f*clamp((b.M-0.15)/0.3,0,1));/* 0.45 M☉ 미만은 속까지 섞여 아주 천천히 변한다(맞춤식의 저질량 끝은 쓰지 않음) */L=q.L*b.kL;R=q.R*b.kR;return {L,R,T:tOf(L,R),phase:'주계열',f};}
 if(b.M>8)return {L:1e-7,T:3000,R:1e-5,phase:b.M>25?'블랙홀':'중성자별',sn:true,f};
 if(ms<o.tb){const x=(ms-o.tm)/(o.tb-o.tm);L=o.L1*pw(b.Lbgb/o.L1,x);const r1=b.rg(b.Lbgb);R=o.R1*pw(r1/o.R1,x);L*=b.kL;R*=b.kR;return {L,R,T:tOf(L,R),phase:'준거성',f};}
 const G=b.gb,rgb=t=>G.D*pw((G.p-1)*G.AH*G.D*mx(1e-9,G.ti-t),G.p/(1-G.p));
 if(ms<b.tHe){L=mn(rgb(ms),b.LHe*1.02);R=b.rg(L);phase='적색거성';}
 else if(ms<b.tHe+b.tCHe){L=b.M<2?50:mx(b.Lbgb,0.6*b.LHe);R=b.rg(L)*0.85;phase='적색거성';}
 else if(ms<b.tEnd){const x=(ms-b.tHe-b.tCHe)/(b.tEnd-b.tHe-b.tCHe);const L0=b.M<2?50:mx(b.Lbgb,0.6*b.LHe);L=L0*pw(mx(3000,b.LHe*1.6)/L0,x);R=b.rg(L)*1.1;phase='적색거성';}
 else{const dt=mx(1,ms-b.tEnd);L=mx(1e-6,635*0.6*pw(b.o.z||0.02,0.4)/pw(4*(dt+0.1),1.4));R=0.012;phase='백색왜성';return {L,R,T:tOf(L,R),phase,f};}
 L*=b.kL;R*=b.kR;return {L,R,T:tOf(L,R),phase,f};};
/* 별의 X선·극자외선(지구가 지금 받는 양 = 1, 1 AU 기준): 포화 뒤 t^-1.23 (Ribas 외 2005; 가벼운 별은 포화가 길다) */
PH.xuv=function(M,L,age){const ts=M>=0.9?0.045:0.045+1.45*clamp((0.9-M)/0.75,0,1);const lsat=1e-3/3.4e-6*L; // 태양 L_XUV/L ≈ 3.4e-6
 const l=lsat*pw(mx(1,age/ts),-1.23);return M>1.5?l*0.05:l;};
/* ---------- ② 복사 ---------- */
const TAB={"O":{"P":[0.05,0.1,0.35,1.0,2.0,5.0,10.0,20.0],"F":[1e-06,2.067e-05,0.0001557,0.001173,0.008834,0.06654,0.1826,0.5012],"T":[180.0,200.0,220.0,240.0,250.0,260.0,270.0,280.0,290.0,300.0,310.0,320.0,340.0,360.0,390.0,420.0,470.0,540.0,620.0],"o":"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","d":"AAABBAgQJEl0kpyfoJ2bmpmZmQAAAQQIEiVEbYyYnJ6bmZmZmJgAAAEECBImRGuJkpWYmJeXl5eXAAABBQgRJEFmhZGVlJGQkpOUlAAAAQUKEiE7YH+MkJGQj42LjY0AAAEFCREhOlp2gYeMjYuMjY6OAAABBAkQHzhZcn6Dh4mKioqMjAAAAQQIDx00VnOAg4aFhoiJiooAAAEFCRAgP2qLmZ6ioJybmpmZAAABBQkRITxjg5KZn52bmZmYmAAAAQUJESA6YYKPlJiYmJeXl5cAAAEGCRAeN1t7ipGXlJCRk5OUAAABBQoRHTJTc4OLkpGQjoyLjAAAAQUJEBswT2t4gIqMjIuMjY0AAAEFCQ8aLUxoeH2FiImKiouLAAABBQkOGClGZXd/hoaFh4iJiQAAAgcLERwxU3aJkp+ioZ6bmpkAAAIHCxEcLk5wgouYnp6cmZmYAAACBwsQGitIan2IlZeYmJeXlwAAAgcLERknQmJ2gZCWlZGQk5MAAAIHCxAYJj5ba3WIkZKQj4yLAAACBwsPFiE3UGFtfIeMjYuMjQAAAgcKDxQeMUpcaHqDh4mKiooAAAIGCg4TGipBVWV7g4aFhoiJAAADCAwTHCtEZHiAkJyioZ2bmgAAAwgMEhonPl5yeoqUnp+bmZkAAAMIDBEYJDlXa3OFkpeYmJeXAAADCAwRGCI1UGJqfYyWlpCRkwAAAwgMEBYfMEdXX3GDkZKQjosAAAMICw8TGSY4R1Fnd4aLjIuMAAACBwoOERYgLz1JYnaCh4mKigAAAgcJDA4SGSUzQF11g4WFh4gAAAMJDRMbKD1bcHeCkZ+in5yaAAADCA0SGSQ3U2lwfIqXnp2amQAAAwgNEhchM01iaXWFlZeYl5cAAAMIDBEWHy9HWWBrfZCXlJCSAAADCAwQFBonOklRYHGIkZGQjQAAAwgLDREVHSo2PlJnfIeMjIsAAAMHCgwOERchKzRJYnuDh4mKAAACBggKDA4RFyApQF17g4WFhwAAAwkOExolN1FmbnV9kJ2inpsAAAMJDRIXIDFJXmZtdomWn5yZAAADCA0RFh4tRFhfZm+Ek5eXlwAAAggMEBQbJzpKUltlfI6XkZAAAAIHCg0RFR4rNj1JWHCGkpCOAAACBggKDA4TGyIoNUdleYmMiwAAAgUGCAkLDhIYHSo9YXmFiIkAAAIFBgcICQsNERUfM1x4hYSFAAACCA0TGSM0S19nbXN+kaGgmwAAAggMERYeLkNXX2RqeIqbnpoAAAIIDA8UGyo9T1ddZHCGlpeXAAACBwoNERciMT5FTVdnfpOUjwAAAgYICw0RGCEpLzdDWnGNkI4AAAEEBQYHCQwRFRkiL0pogYqLAAABAwQFBgcJCw8RFyNBY36GhwAAAQMDBAUFBgcJChAZN1+AhIMAAAIIDRIYIjJGWGBkaXJ+maGcAAACBwsPFB0rP1BYXGBqd5GdmgAAAgcKDREZJTZGTVNYY3CPlpYAAAIGCAsOExwnMTc9RVZniJWQAAABAwUHCQwSGB4iJy9BWn2QjQAAAQECAwQFBwoNDhMaLUl1hokAAAABAQICAwQFBwkMEiFAcIKEAAACAgICAgMDBAQFBwsZN2+CgQ=="},"M":{"P":[0.05,0.35,1.0,3.0,10.0,20.0],"F":[1e-06,0.0001557,0.003219,0.02424,0.1826,0.5012],"T":[200.0,240.0,260.0,280.0,300.0,320.0,360.0,420.0],"Z":[0.0,49.46,65.17,79.05,87.13],"v":["AAAAAAIAAAAAAgAAAAACAAAAAQIAAAABAgAAAQEDAQECAwcDBAUHCgAAAAACAAAAAAIAAAAAAgAAAAECAAAAAQIAAAEBAwEBAgMHAwQFBwoAAAAAAgAAAAACAAAAAAIAAAABAgAAAAECAAABAQMBAQIDBwMEBQcKAAAAAAIAAAAAAgAAAAACAAAAAQIAAAABAgAAAQEDAQECAwcDBAUHCgAAAAECAAAAAQIAAAABAgAAAAECAAAAAQIAAAEBBAEBAgMHAwQFBwoAAAABAgAAAAECAAAAAQIAAAABAgAAAAEDAAABAQQBAQIDBwMEBQcKAQEBAwkBAQEDCQEBAQMJAQEBAwkBAQEDCAEBAQMIAQICBAkDBAUHCgEBAQMJAQEBAwkBAQEDCQEBAQMJAQEBAwgBAQEDCAECAgQJAwQFBwoBAQEDCQEBAQMJAQEBAwkBAQEDCQEBAQMIAQEBAwgBAgIECQMEBQcKAQEBAwkBAQEDCQEBAQMJAQEBAwkBAQEDCAEBAQMIAQICBAkDBAUHCgEBAgMKAQECAwoBAQIDCgEBAgMJAQECAwkBAQIDCAECAwUJAwQFBwoBAQIECwEBAgQLAQECBAsBAQIECwEBAgQKAQECBAkBAgMFCgMEBQcLAgIEBxQCAgQHEwICBAcTAgIEBxICAgMHEQICAwYOAgMEBgwDBAUICwICBAcUAgIEBxMCAgQHEwICBAcSAgIDBxECAgMGDgIDBAYMAwQFCAsCAgQHEwICBAcTAgIEBxMCAgQHEgICAwcRAgIDBg4CAwQGDAMEBQgLAgMEBxQCAwQHEwICBAcTAgIEBxICAgQHEQICAwYOAgMEBgwDBAUICwIDBAgVAgMECBUCAwQIFAIDBAgTAgMEBxICAwQHDwIDBAcMAwQGCAsCAwUJFwIDBQkXAgMFCRYCAwUJFQIDBAgTAgMECBECAwQHDQMFBggMBQcJESYFBwkRJQUHCREkBAYJECMEBgkQIAQGCA4cBAUHCxIEBQcJDQUHCRElBQcJESUFBwkRJAQGCRAjBAYJECAEBggOHAQFBwsSBAUHCQ0FBwkRJQUHCREkBQcJESQEBgkQIgQGCQ8gBAYIDhwEBQcLEgQFBwkNBQcKESUFBwkRJAUHCREjBQcJECIEBgkQHwQGCA4bBAUHCxIEBQcJDQUHChImBQcKEiUFBwoSJAUHChEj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"]},"S":{"C":[9.996e-05,0.0009997,0.009995,0.09996,0.4999,1.999,4.999,9.996],"T":[200.0,240.0,260.0,280.0,300.0,320.0,340.0,370.0],"Z":[0.0,30.0,60.0,90.0],"v":["DQ8WiQ0PFogNDxaIDQ8WiA4PFogOEBeIDxEZiBQWHosNDxaJDQ8WiA0PFogNDxaIDg8WiA4QF4cPERmHFBYeiQ4PFokODxaIDg8WiA4PFogODxeIDhAXhxARGYYUFh+IDxEYiQ8RGYkPERmJDxEZiA8RGYgQEhmHERMbhRYYIYYVFyGJFhghiRYYIokWGCKJFhgiiBYZIogYGiSJHB4oiScqOJEnKziSKCs4kigrOJIoKziSKCs4kigrN5IqLTmSPEBPnTxAT508QE+dPEBPnTxATp07P02cOj5MnDo9SptQVGSnUFRkp1BUZKdQVGSnT1Njp05SYaZNUV+lSk5aow==","3NrVa9HQyWXEwrtesbCoVZqYj0h/fHM7ZWNbL0VDOx/a2dNqz87HZcPBul6wrqZUmZeOSH58cjtlY1suRUM7H9bVz2nMy8RjwL62XK2so1OXlYxHfXtxOmVjWi5EQzoezczGZMTDu1+4tq5YpqScT5COhUR3dWs3YF5VLEE/Nx27urNasrCpVaaknE+WlIpGgH50O2dlWy9SUUglNjQtF5ORiEWMioFCg4F3PXRyaDZiYFYsTkxCIjw6MhonJR8QbGphMmhmXS9gXlUsVVNJJkdFOx83NS0XKighEhsaFQtJRz8hSUc/IUVDOh48OjEaMS8nFSUkHQ8cGxYLEhEOBw==","FhYUFRgXFRYZGBcXGxoZGR4dHB0jIyEiKyspKj8+PD0XFhQVGBcVFhkYFxcbGhkZHh4cHSMjIiIrKykqPz48PRcWFRUYGBYWGRkXGBsbGRoeHh0dJCQiIiwrKio/Pz09GhoXGBsaGRkcHBoaHx4cHSIiICAoJyYmMDAuLkREQUIjIyAhJiUiIycnJCQrKicoLy4sLTY2MzRAPzw8VFRRUj07Njg/PTk6QkA8PUZFQEFMS0dIVVRRUmBeW1xycW5vWFZQUlpYUlRdW1ZXYmFcXWloZGVzcm5vfnx5eoyLiYl0cmxudHJsbnd1cHF8e3Z3hIJ+f46NiYqYlpSUo6KhoA=="]}};
const b64=s=>{const t=typeof atob==='function'?atob(s):Buffer.from(s,'base64').toString('binary');const u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u;};
const OT=(function(){const u=b64(TAB.O.o),n=u.length/2,o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=(u[2*i]+256*u[2*i+1])/150;const e=b64(TAB.O.d),d=new Float32Array(n);for(let i=0;i<n;i++)d[i]=e[i]/10;return {o,d};})();
const al=k=>TAB[k].v.map((s,j)=>{const u=b64(s),f=new Float32Array(u.length);for(let i=0;i<f.length;i++)f[i]=u[i]/255*(j===2?0.9:1);return f;});
const AS=al('S'),AM=al('M');
function brk(ax,v,log){const n=ax.length;if(v<=ax[0])return [0,0];if(v>=ax[n-1])return [n-2,1];let i=0;while(v>ax[i+1])i++;return [i,log?Math.log(v/ax[i])/Math.log(ax[i+1]/ax[i]):(v-ax[i])/(ax[i+1]-ax[i])];}
/* CH4가 줄이는 적외선(W/m²). 100 ppm까지는 흡수선이 포화되지 않아 농도의 제곱근을 따르고(0.036√ppb: IPCC, Etminan 외 2016), 그 위는 HEXTOR/ExoRT 계산값(1 bar·CO2 400 ppm·280 K) */
const CH4X=[-8,-7.5,-7,-6.5,-6,-5.5,-5,-4.5,-4,-3,-2],CH4Y=[0.11,0.2,0.36,0.64,1.14,2.02,3.6,6.6,12.28,17.8,22.7];
PH.ch4F=function(p){const x=lg(mx(p,1e-8));const [i,f]=brk(CH4X,x);return CH4Y[i]+(CH4Y[i+1]-CH4Y[i])*(x>-2?1+(x+2)*0.9:f);};
const NT=341,T0=120,DT=2; // 120–800 K
/* 나가는 적외선 표(온도만의 함수)를 지금 대기에 맞춰 만든다. rh: 유효 상대습도 */
/* 복사 표의 CO₂ 강제력은 280→560 ppm에서 4.6 W/m²로 조금 셉니다. 선별 계산(Etminan 외 2016)의 약 3.9 W/m²에 맞게 지금 농도 둘레의 기울기만 줄입니다. 농도가 몇 배로 벌어지면 원래 표로 돌아갑니다 */
const co2Eff=c=>{const y=Math.log(mx(c,1e-9)/2.8e-4);return 2.8e-4*Math.exp(y-0.14*y*Math.exp(-y*y/4));};
/* gr: 중력(지구 = 1). 표는 지구 중력에서 계산한 값입니다. 압력이 같아도 중력이 세면 위에 얹힌 기체의 양(압력 ÷ 중력)이 적어서 온실 효과가 약해집니다. 그래서 무거운 행성은 별에 더 가까워도 바다가 끓지 않습니다(Kopparapu 외 2014) */
/* 온도에만 달린 값(흑체 복사, 표에서의 자리)과 습도에만 달린 값은 한 번 구해 두고 다시 씁니다 */
let OB=null,OJ=null,OF=null,OW=null,_wr=-1,_w1=-1,_wg=-1;
PH.olrTab=function(P,pC0,pM,pW,rh,gr){gr=gr||1;const pC=pC0>1e-5&&pC0<0.05?co2Eff(pC0):pC0,fg=pC/mx(P,1e-6)/gr,fC=mn(1,fg);
 const A=TAB.O,nF=A.F.length,nT=A.T.length,Pd=mx(P,1e-6);const [ip,fp]=brk(A.P,gr!==1&&fg>1?Pd*Math.sqrt(fg):Pd,1),[ic,fc]=brk(A.F,mx(fC,1e-9),1);
 const ex=fC>0.5?1-0.18*lg(fC/0.5)/0.301:1; // 표는 CO2 50%까지: 그 위는 마지막 기울기로
 const row=(arr,k)=>{const at=(i,j)=>arr[(i*nF+j)*nT+k];return (at(ip,ic)*(1-fc)+at(ip,ic+1)*fc)*(1-fp)+(at(ip+1,ic)*(1-fc)+at(ip+1,ic+1)*fc)*fp;};
 const o=new Float64Array(nT),d=new Float64Array(nT);for(let k=0;k<nT;k++){o[k]=row(OT.o,k)*ex;d[k]=row(OT.d,k);}
 const k220=A.T.indexOf(220);let rd=mn(1,o[k220]/(SB*pw(220,4)));
 if(pC>10)rd=Math.exp(Math.log(rd)+(Math.log(PH.VEN)-Math.log(rd))*mn(1.25,Math.log(pC/10)/Math.log(8.88))); // 금성(92 bar)까지 창이 모두 닫힘
 const rh1=rh>0.1?mx(rh,PH.K.rhHot*mn(1,rh/PH.K.rh)):rh; // 더워질수록 대기가 습기로 채워진다
 const haze=pC>0?clamp((pM/pC-0.1)/0.4,0,1)*clamp(lg(mx(pM,1e-9)/2e-4)/0.7,0,1):0,fm=PH.ch4F(pM/gr)*(1-1.2*haze)/(1+pC/gr/0.3)*mn(1,Pd/0.3);
 const st=pW>0.5?pw(0.1*gr/pW,0.68):1; // 바다가 모두 증발한 수증기 대기
 if(!OB){OB=new Float64Array(NT);OJ=new Uint8Array(NT);OF=new Float64Array(NT);OW=new Float64Array(NT);for(let i=0;i<NT;i++){const T=T0+i*DT,q=brk(A.T,T);OB[i]=SB*pw(T,4);OJ[i]=q[0];OF[i]=q[1];}}
 if(rh!==_wr||rh1!==_w1||gr!==_wg){_wr=rh;_w1=rh1;_wg=gr;for(let i=0;i<NT;i++){const T=T0+i*DT;OW[i]=Math.log(0.8/clamp((rh+(rh1-rh)*clamp((T-298)/40,0,1))/(gr===1?1:pw(gr,1-0.5*clamp((T-290)/40,0,1))),0.02,gr<1?2:1))/Math.log(1.25);}}
 const tab=new Float64Array(NT),b180=SB*pw(180,4),cs=PH.cold(pC/gr,pM),lo=pC>10;
 for(let i=0;i<NT;i++){const T=T0+i*DT,bb=OB[i],wl=OW[i];/* 추우면 수증기의 흡수선(양 ∝ 1/중력)이, 더우면 수증기끼리 부딪쳐 생기는 연속 흡수(양 ∝ 수증기²/중력)가 이끕니다 */let v;
  if(T<=180)v=bb*o[0]/b180;else{const j=OJ[i],f=OF[i];v=mn(o[j]*(1-f)+o[j+1]*f+wl*(d[j]*(1-f)+d[j+1]*f),bb*rd);}
  v-=fm*mn(1.3,v/240)+cs*clamp((T-200)/40,0,1)*clamp((420-T)/60,0,1);if(lo)v=mx(v,mn(bb*0.9,72+0.19*mx(0,T-273)));/* CO₂가 10 bar를 넘으면 더 늘려도 약 72 W/m²에서 멈춥니다(지표 273 K. ExoColumn 2026, Kopparapu 외 2013) */if(st<1)v=mn(v,bb*st);if(st<1&&T>600)v=bb*st;
  if(Pd<0.05)v=bb+(v-bb)*Pd/0.05;
  tab[i]=mx(v,bb*0.0005);}
 return tab;};
PH.VEN=0.0118;
/* 표는 성층권을 200 K로 못박고 계산했습니다. 그런데 오존이 없고 CO₂가 많은 공기에서는 성층권이 약 150 K까지 식어서, CO₂가 막는 파장으로 나가는 적외선이 더 적습니다. 같은 저자들이 성층권까지 풀어 본 값과, 154 K로 둔 이전 표(Kopparapu 외 2013)와의 차이를 CO₂ 양에 따라 적었습니다(W/m²). 메탄이 많으면 성층권이 햇빛에 데워져 이 몫이 사라집니다 */
const CSX=[-2.3,-2,-1.3,-1,-0.7,-0.3,0,0.3,0.7,1,1.2],CSY=[0,2,4.5,9,15,26,32,28,22,14,12];
PH.cold=(pC,pM)=>{const [i,f]=brk(CSX,lg(mx(pC,1e-6)));return PH.K.cs*(CSY[i]*(1-f)+CSY[i+1]*f)*(1-mn(1,pw(pM/mx(pC,1e-6)/0.2,0.62)));};
let _ok=null,_ot=null;function olrTab1(a,b,c,d,e,f){const k=_ok;if(k&&k[0]===a&&k[1]===b&&k[2]===c&&k[3]===d&&k[4]===e&&k[5]===f&&k[6]===PH.VEN)return _ot;_ok=[a,b,c,d,e,f,PH.VEN];return _ot=PH.olrTab(a,b,c,d,e,f);}
const olrAt=(tab,T)=>{const x=(T-T0)/DT;if(x<=0)return tab[0]*pw(T/T0,4);if(x>=NT-1)return tab[NT-1]*pw(T/(T0+(NT-1)*DT),4);const i=x|0,f=x-i;return tab[i]*(1-f)+tab[i+1]*f;};
PH.olrAt=olrAt;
/* 행성 반사율 a(As) = a0 + b·As/(1 − c·As): 태양형 표와 3000 K 표를 별 온도로 섞는다. 온도 8단에 대해 [a0,b,c] */
const AT=[200,240,260,280,300,320,340,370];PH.AT=AT;
const AK=AT.map(t=>brk(TAB.M.T,t)),AW=new Float64Array(64),AI=new Int32Array(64),AN=new Uint8Array(9);
function albRow(P,pC,Ts){const w=clamp((Ts>5772?(5772-Ts)/1260:1.4*pw((5772-Ts)/2772,0.7)),-1,1.5)/* 푸른빛이 많은 별일수록 공기가 빛을 더 튕겨 냅니다. 바다가 끓는 햇빛이 별 온도에 따라 달라지는 정도(태양의 3000 K 0.83배, 6800 K 1.13배: Kopparapu 외 2014)에 맞췄습니다 */;
 const S=TAB.S,M=TAB.M,[sc,sf]=brk(S.C,mx(pC,1e-6),1),nz=S.Z.length,[mp,mpf]=brk(M.P,P,1),[mc,mcf]=brk(M.F,mx(pC/P,1e-9),1),nc=M.F.length,nt=M.T.length,nzm=M.Z.length,n2=mn(40,P-pC-1);
 // 압력·CO₂·온도 쪽의 가중치는 모든 위도가 함께 씁니다. 0인 것은 건너뜁니다
 let n=0;for(let k=0;k<8;k++){const mt=AK[k][0],mtf=AK[k][1];AN[k]=n;for(let i=0;i<8;i++){const wt=(i&1?mpf:1-mpf)*(i&2?mcf:1-mcf)*(i&4?mtf:1-mtf);if(wt){AW[n]=wt;AI[n++]=(((mp+(i&1?1:0))*nc+mc+(i&2?1:0))*nt+mt+(i&4?1:0))*nzm;}}}AN[8]=n;
 AB.sc=sc;AB.sf=sf;AB.n2=n2;AB.d=layD(n2);AB.x=mx(0,1.6*(mn(pC,60)-10));AB.ln=PH.K.nir*Math.log(mx(0.05,P/(1+pC)));AB.w=w;AB.nz=nz;
 return mu=>{const th=Math.acos(clamp(mu,0,1))*180/Math.PI,[sz,szf]=brk(S.Z,th),[mz,mzf]=brk(M.Z,th);return {mu,sz,szf,mz,mzf,ok:0,r:AB.x>0?1-(1-layR(n2,mu))*(1-layR(16+AB.x,mu))/(1-layR(16,mu)):layR(n2,mu),o:new Float64Array(24)};};}
const AZ=new Float64Array(3);
/* 표의 온도 8단 가운데 그 위도에 필요한 단만, 필요할 때 채웁니다 */
const AB={sc:0,sf:0,n2:0,w:0,nz:0,ln:0};
/* 표는 질소 1 bar에서 계산한 값입니다. 그보다 많거나 적은 공기(n2 bar)는 빛을 흩뜨리는 층으로 얹거나 걷어 냅니다. r은 곧은 햇빛, d는 흩어진 빛을 되쏘는 몫입니다. 레일리 산란을 파장마다 푼 값(Hansen & Travis 1974의 두께, 태양 스펙트럼)에 맞춘 식으로, 1.95~20 bar에서 평균 오차가 0.002입니다. 푸른빛이 먼저 바닥나므로 공기가 늘수록 더디게 늘고, 구름처럼 밝은 바닥 위에서는 거의 늘지 않습니다 */
const layR=(n,m)=>{const x=n>0?0.0857*n/(0.588+m)*pw(1+0.4943*n,-0.3813):0.0351*n/(0.1988+m)*(1-0.8217*n);return x/(1+x);},layD=n=>{const y=n>0?0.0597*n*pw(1+0.4943*n,-0.5093):0.0403*n*(1-0.8217*n);return y/(1+y);};
function albFill(R,k){R.ok|=1<<k;const {sc,sf,d,ln,w,nz}=AB,{r,sz,szf,mz,mzf,o}=R,z0=1-mzf,c0=(sc*8+k)*nz+sz,c1=((sc+1)*8+k)*nz+sz,n0=AN[k],n1=AN[k+1];
 for(let q=0;q<3;q++){const a=AS[q];AZ[q]=(a[c0]*(1-szf)+a[c0+1]*szf)*(1-sf)+(a[c1]*(1-szf)+a[c1+1]*szf)*sf;}
 {const p=AZ[0],c=AZ[2],b=AZ[1]*(1-ln*clamp((AT[k]-220)/60,0,1))/* 공기가 두꺼우면 수증기와 CO₂가 근적외선을 더 넓게 빨아들입니다(3000 K 별의 표에서 읽은 비율 × 햇빛의 근적외선 몫) */,g=b-p*c,N=1/(1-d*p);AZ[0]=mx(0,(r+(1-r-d)*p)*N);AZ[2]=(c+d*g)*N;AZ[1]=((1-r-d)*g-r*c)*N+AZ[0]*AZ[2];}
 for(let q=0;q<3;q++){const s=AZ[q];let m=0;const b=AM[q];if(z0)for(let i=n0;i<n1;i++)m+=AW[i]*z0*b[AI[i]+mz];if(mzf)for(let i=n0;i<n1;i++)m+=AW[i]*mzf*b[AI[i]+mz+1];
  o[k*3+q]=clamp(s+(m-s)*w,0,q===2?0.9:1);}}
const palb=(R,T,As)=>{let k=0;if(T>=370)k=6;else while(k<6&&T>AT[k+1])k++;if((R.ok>>k&3)!==3){if(!(R.ok>>k&1))albFill(R,k);if(!(R.ok>>k+1&1))albFill(R,k+1);}const r=R.o,f=clamp((T-AT[k])/(AT[k+1]-AT[k]),0,1),j=k*3;
 const a=r[j]*(1-f)+r[j+3]*f,b=r[j+1]*(1-f)+r[j+4]*f,c=r[j+2]*(1-f)+r[j+5]*f;return mn(0.98,a+b*As/(1-c*As));};
/* ---------- ③ 위도별 에너지 균형 ---------- */
const NB=32;PH.NB=NB;
const XE=[],XM=[],WB=[];for(let i=0;i<=NB;i++)XE.push(Math.sin((90-i*180/NB)*Math.PI/180));for(let i=0;i<NB;i++){XM.push(Math.sin((90-(i+0.5)*180/NB)*Math.PI/180));WB.push((XE[i]-XE[i+1])/2);}
PH.WB=WB;
const _ins={};
/* 위도별 일사(전 지구 평균 = 1/√(1−e²)), 빛 무게 평균 태양 고도, 계절 1차 조화(시간 기준) */
PH.insol=function(tiltDeg,ecc,lock){const key=tiltDeg.toFixed(2)+'|'+ecc.toFixed(4)+'|'+(lock?1:0);if(_ins[key])return _ins[key];
 const q=new Float64Array(NB),mu=new Float64Array(NB),c1=new Float64Array(NB),s1=new Float64Array(NB),mxq=new Float64Array(NB),mnq=new Float64Array(NB).fill(1e9),fe=1/Math.sqrt(1-ecc*ecc);
 if(lock){for(let i=0;i<NB;i++){let s=0,m=0;for(let k=0;k<8;k++){const x=XE[i+1]+(k+0.5)/8*(XE[i]-XE[i+1]);if(x>0){s+=4*x/8;m+=4*x*x/8;}}q[i]=s*fe;mu[i]=s>0?m/s:0.02;mxq[i]=mnq[i]=q[i];}}
 else{const K=48,ob=tiltDeg*Math.PI/180;
  for(let k=0;k<K;k++){const Ma=(k+0.5)/K*2*Math.PI;let Ea=Ma;for(let it=0;it<12;it++)Ea-=(Ea-ecc*Math.sin(Ea)-Ma)/(1-ecc*Math.cos(Ea));
   const nu=2*Math.atan2(Math.sqrt(1+ecc)*Math.sin(Ea/2),Math.sqrt(1-ecc)*Math.cos(Ea/2)),r=1-ecc*Math.cos(Ea),sd=Math.sin(ob)*Math.sin(nu),cd=Math.sqrt(1-sd*sd);
   for(let i=0;i<NB;i++){const sp=XM[i],cp=Math.sqrt(1-sp*sp),t=-sp*sd/mx(1e-9,cp*cd),h=t>=1?0:t<=-1?Math.PI:Math.acos(t);
    const Q=h>0?4/Math.PI*(h*sp*sd+cp*cd*Math.sin(h))/(r*r):0;q[i]+=Q/K;
    if(h>0){const m2=(h*(sp*sp*sd*sd+cp*cp*cd*cd/2)+2*sp*sd*cp*cd*Math.sin(h)+cp*cp*cd*cd*Math.sin(2*h)/4)/mx(1e-9,h*sp*sd+cp*cd*Math.sin(h));mu[i]+=Q/K*m2;}
    c1[i]+=2*Q*Math.cos(Ma)/K;s1[i]+=2*Q*Math.sin(Ma)/K;if(Q>mxq[i])mxq[i]=Q;if(Q<mnq[i])mnq[i]=Q;}}
  for(let i=0;i<NB;i++)mu[i]=q[i]>0?mu[i]/q[i]:0.02;}
 const ks=Object.keys(_ins);if(ks.length>40)delete _ins[ks[0]];
 return _ins[key]={q,mu,c1,s1,mxq,mnq};};
PH.K={nir:0.054,cs:1,rh:0.4,cl0:-0.078,cl1:0.535,clw:49,D0:0.6,land:0.185,desert:0.33,ice:0.6,snow:0.7,w:18,dT:27,rhHot:0.76,Dmax:9,acS:0.815,s0:0,s1:12.5,rhL:0.6,F0:2,Fn:3,r0:2.5,r1:2.5,cM:0.96,mb:0.8,Dl:1.6,acL:0.625,cH:0.85,aH:0.52,lH:60,nu:7,cS:0.25,cO:0.4};
/* o: S,P,pCO2,pCH4,pH2O,cloud,oc[NB](바다 비율) 또는 ocean, ecc,tilt,lock,rot(h),g,R,Tstar,Porb(h),dust,evap, T(이전 상태; 없으면 따뜻한 쪽에서 시작) */
let _rk=null,_rw=null;
PH.climate=function(o){
 const K=PH.K,P=mx(o.P,1e-6),lock=!!o.lock,I=PH.insol(o.tilt==null?23.4:o.tilt,clamp(o.ecc||0,0,0.97),lock),S=1361/4*o.S*(o.dust==null?1:o.dust),Ts=o.Tstar||5772;
 const ocn=o.ocean==null?0.7:o.ocean,wet=mn(1,ocn/0.3),rh=K.rh*(0.12+0.88*wet)*(lock?K.rhL:1);
 const Pd=mx(1e-6,P-(o.pH2O||0)),gr=mx(0.2,o.g||1),tab=olrTab1(Pd,o.pCO2,o.pCH4||0,o.pH2O||0,rh,gr);
 const mw=(28*(P-o.pCO2-(o.pCH4||0))+44*o.pCO2+16*(o.pCH4||0))/P,rot=lock?mx(o.rot||240,24):(o.rot||24);
 /* 바람이 나르는 열은 공기의 양(압력 ÷ 중력)에 비례하고 행성이 클수록 멀리 날라야 해서 줄어듭니다. 하지만 덜 날라 적도와 극의 온도 차가 커지면 폭풍이 세져 열을 더 나르므로, 실제 변화는 그 절반쯤에 그칩니다(온도 차의 2.5제곱에 비례해 세진다고 보고 풉니다) */
 const xD=P*pw(28.8/mw,2)/pw(o.R||1,2)/gr;let dx=xD;if(Math.abs(xD-1)>1e-9)for(let k=0;k<40;k++){const y=Math.exp(0.5*Math.log(dx)+0.5*Math.log(xD*pw((2+6*K.D0)/(2+6*K.D0*dx),2.5)));if(y===dx)break;dx=y;}
 const D=K.D0*clamp(dx*clamp(pw(rot/24,0.8),0.25,K.Dmax),0,30)*(lock?K.Dl:1);
 const w=clamp((5772-Ts)/2772,-0.2,1.1),aIce=K.ice-0.2*w-(o.mud||0),aSnow=K.snow-0.22*w-(o.mud||0); // 얼음은 근적외선을 흡수해 붉은 별 둘레에서 덜 하얗다(Shields 외 2013)
 const aL=K.land*wet+K.desert*(1-wet);
 const dr=mn(1,pC2o(P)),cf0=clamp(o.cloud==null?0.6:o.cloud,0,1)*dr,slow=(lock?clamp((rot/24-K.s0)/K.s1,0,1):clamp(Math.log2(rot/24/K.r0)/K.r1,0,1))*Math.sqrt(wet); // 천천히 도는 행성: 한낮 쪽에 두꺼운 대류 구름(Yang 외 2013)
 const pa=Pd/gr,pb=o.pCO2/gr;if(!(_rk&&_rk[0]===pa&&_rk[1]===pb&&_rk[2]===Ts&&_rk[3]===I)){const f=albRow(pa,pb,Ts);_rk=[pa,pb,Ts,I];_rw=[];for(let i=0;i<NB;i++)_rw.push(f(mx(0.02,I.mu[i])));}
 const Rw=_rw,cf=[],Ac=[],ao=[],oc=[],cX=[],aX=[];
  /* 구름의 위도 분포: 적도의 상승 기류와 중위도 폭풍대에는 많고, 하강 기류가 부는 아열대에는 적다. 뭍 위는 바다 위보다 약 4분의 1 적다(King 외 2013, MODIS). 전체 평균은 그대로 */
  const cw=new Float64Array(NB);if(!lock){const had=clamp(30*pw(rot/24,0.5),12,90);let sm=0;for(let i=0;i<NB;i++){const l=Math.abs(90-(i+0.5)*180/NB),of=o.oc?o.oc[i]:ocn;cw[i]=(1+K.cS*(Math.exp(-pw(l/(0.3*had),2))-1.1*Math.exp(-pw((l-0.8*had)/(0.45*had),2))+0.7*clamp((l-1.3*had)/(0.7*had),0,1)))*(1+K.cO*(of-0.7)*wet);sm+=cw[i]*WB[i];}for(let i=0;i<NB;i++)cw[i]/=sm;}else cw.fill(1);
 for(let i=0;i<NB;i++){const m=mx(0.02,I.mu[i]),c0=mn(1,cf0*cw[i]);const fx=slow>0&&I.q[i]>0?slow*mn(1,lock?o.S*I.q[i]:pw(o.S*I.q[i]/K.F0,K.Fn)):0;cf.push(c0-(lock&&I.q[i]<=0?cf0*0.5:0));cX.push((mx(c0,K.cM)-c0)*fx);{const c=clamp(K.cl0+K.cl1*Math.acos(m),0.05,0.85);Ac.push(c);aX.push((mx(c,lock?K.acL:K.acS)-c)*fx);};ao.push(mn(0.6,0.037/(1.1*pw(m,1.4)+0.15)));oc.push(o.oc?o.oc[i]:ocn);}
 const clw=K.clw,sulf=(1-wet)*clamp((P-3)/30,0,1)*clamp((o.pCO2/P-0.5)/0.3,0,1)*clamp(1-(o.pH2O||0)/5,0,1); // 물이 거의 없는 두꺼운 CO₂ 대기에서는 황산 구름이 행성 전체를 덮어 햇빛의 약 4분의 3을 돌려보냅니다(금성)
 const T=new Float64Array(NB);for(let i=0;i<NB;i++)T[i]=o.T?o.T[i]:(o.start||295);
 const dF=o.dF||0;const a=new Float64Array(NB),b=new Float64Array(NB),c=new Float64Array(NB),r=new Float64Array(NB),alb=new Float64Array(NB),Bp=new Float64Array(NB),olr=new Float64Array(NB),kD=new Float64Array(NB+1);
 for(let i=1;i<NB;i++)kD[i]=D*(1-XE[i]*XE[i])/(XM[i-1]-XM[i]);
 let it=0,gT=0,prev=1e9;const kt=0.8;
 /* 하루가 이틀보다 긴 행성: ① 한낮의 두꺼운 대류 구름은 햇빛이 셀수록 짙어지고, 물이 얼어붙어 공기가 마르면 사라집니다. ② 공기는 온기뿐 아니라 수증기에 담긴 열도 나르므로, 더울수록 열을 훨씬 많이 나릅니다. 그래서 한낮 쪽만 끓어오르지 않고 밤 쪽까지 고르게 데워집니다. 값은 3차원 기후 모형에 맞췄습니다(Yang 외 2014, Kopparapu 외 2017, Sergeev 외 2022) */
 const cB=slow>0?cf.slice():null,aB=slow>0?Ac.slice():null,wtg=lock||slow>0,qk=1548.8/P*28.8/mw*K.mb,ms=t=>{const e=611*Math.exp(5423*(1/273.15-1/t));return mn(qk*mn(e/1e5,1)*5423/(t*t),14);},m0=1+ms(288),wm=lock?1:mn(1,3*slow);const kB=wtg?kD.slice():null,mq=slow>0?new Float64Array(NB):null;
 for(;it<160;it++){let ch=0;if(wtg){for(let i=1;i<NB;i++)kD[i]=kB[i]*(1+wm*((1+ms(clamp((T[i-1]+T[i])/2,150,380)))/m0-1));if(slow>0)for(let i=0;i<NB;i++){const x=clamp((T[i]-248)/25,0,1),m=mq[i]+=(x-mq[i])*(it?it<20?0.6:0.25:1);cf[i]=cB[i]+cX[i]*m;Ac[i]=aB[i]+aX[i]*m;}}
  for(let i=0;i<NB;i++){const t=T[i],fo=oc[i]*clamp((272+dF-t)/K.w,0,1),fl=(1-oc[i])*wet*clamp((273-t)/K.w,0,1),fl0=1-oc[i]-fl;
   /* 폭주 온실 근처의 구름: 겉이 45°C를 넘어 바다가 본격적으로 증발하면 두꺼운 구름이 높이 쌓입니다. 햇빛을 더 되돌려 보내지만(3차원 모형의 반사율 0.2 → 0.45: Chaverot 외 2023) 땅이 내보내는 열도 더 가두므로, 식히는 힘은 그 차이만큼입니다 */
   const hc=t>318?mn(1,(t-318)/80)*wet:0,ci=cf[i],cl=hc>0?ci+(mx(ci,K.cH)-ci)*hc:ci,ac=hc>0?Ac[i]+(mx(Ac[i],K.aH)-Ac[i])*hc:Ac[i],lh=K.lH*hc;
   const As=(oc[i]-fo)*ao[i]+fo*aIce+fl0*aL+fl*aSnow,A2=ac+(1-ac)*(1-ac)*As/(1-ac*As);
   alb[i]=(1-cl)*palb(Rw[i],t,As)+cl*palb(Rw[i],mn(t-K.dT,265),A2);if(sulf>0&&t>400)alb[i]+=(mx(alb[i],0.76)-alb[i])*sulf*mn(1,(t-400)/150);
   const o0=olrAt(tab,t),o1=olrAt(tab,t+1),f0=o0-clw*cf[i]*mn(1.15,o0/240)-lh,f1=o1-clw*cf[i]*mn(1.15,o1/240)-(t>317&&t<398?K.lH*wet*clamp((t-317)/80,0,1):lh);olr[i]=f0;const bb=mx(0.3,f1-f0);Bp[i]=f1-f0;
   const ab=S*I.q[i]*(1-alb[i]);
   a[i]=i?-kD[i]/(2*WB[i]):0;c[i]=i<NB-1?-kD[i+1]/(2*WB[i]):0;b[i]=kt+bb-a[i]-c[i];r[i]=kt*t+bb*t+ab-f0;}
  for(let i=1;i<NB;i++){const m=a[i]/b[i-1];b[i]-=m*c[i-1];r[i]-=m*r[i-1];}
  let x=0;for(let i=NB-1;i>=0;i--){x=(r[i]-(i<NB-1?c[i]*x:0))/b[i];let nT=clamp(x,mx(20,T[i]-40),mn(3000,T[i]+40));const d=Math.abs(nT-T[i]);if(d>ch)ch=d;T[i]=nT;x=nT;}
  if(ch<0.004)break;}
 // 요약
 let ice=0,A=0,W=0,mt=0,Tq=0;for(let i=0;i<NB;i++){mt+=T[i]*WB[i];ice+=WB[i]*(oc[i]*clamp((272+dF-T[i])/K.w,0,1)+(1-oc[i])*wet*clamp((273-T[i])/K.w,0,1));A+=alb[i]*I.q[i]*WB[i];W+=I.q[i]*WB[i];}
 A/=W;Tq=pw(S*W*(1-A)/SB,0.25);
 // 계절: 1차 조화에 대한 선형 응답(땅·바다 열용량이 다른 두 상자, North & Coakley 1979)
 const rl=new Float64Array(NB),ro=new Float64Array(NB);
 if(!lock&&!o.mean){const om=2*Math.PI/(mx(0.2,o.Porb||8766)*3600),cat=1.02e7*P/mx(0.2,o.g||1),Cl=2.5e6+cat,nu=K.nu*mn(2,Math.sqrt(P));
  const Ar=[],Ai=[],Br=[],Bi=[];const ga=[];
  for(let i=0;i<NB;i++){const icy=clamp((272+dF-T[i])/K.w,0,1),Co=2.1e8*(1-icy)+2.5e7*icy+cat,B=mx(1,Bp[i]);
   const dl=B+nu,z=(C)=>{const im=om*C,d=dl*dl+im*im;return [dl/d,-im/d];};const zl=z(Cl),zo=z(Co),fo=oc[i],fl=1-fo;
   const k=S*(1-alb[i]),F=[k*I.c1[i],k*I.s1[i]]; // 복소수 F = c − i·s
   const zr=fl*zl[0]+fo*zo[0],zi=fl*zl[1]+fo*zo[1];ga.push({zl,zo,zr,zi,Fr:F[0],Fi:-F[1],nu});}
  // T̄(1−νz) − z·D∇²T̄ = z·F → 반복(가우스–자이델)
  const Xr=new Float64Array(NB+2),Xi=new Float64Array(NB+2),G=new Float64Array(NB*9);/* 양 끝에 0을 하나씩 더 두면 끝인지 따질 필요가 없습니다 */
  for(let i=0;i<NB;i++){const g=ga[i],k=i*9,ku=i?kD[i]/(2*WB[i]):0,kd=i<NB-1?kD[i+1]/(2*WB[i]):0,s=ku+kd,dr=1-(g.nu-s)*g.zr,di=-(g.nu-s)*g.zi;G[k]=ku;G[k+1]=kd;G[k+2]=dr;G[k+3]=di;G[k+4]=dr*dr+di*di;G[k+5]=g.Fr;G[k+6]=g.Fi;G[k+7]=g.zr;G[k+8]=g.zi;}
  for(let n=0;n<60;n++){let mv=0,x0=0,y0=0;for(let i=1,k=0;i<=NB;i++,k+=9){const ku=G[k],kd=G[k+1],dr=G[k+2],di=G[k+3],q=G[k+4],zr=G[k+7],zi=G[k+8];
   const nr=G[k+5]+ku*x0+kd*Xr[i+1],ni=G[k+6]+ku*y0+kd*Xi[i+1],pr=zr*nr-zi*ni,pi=zr*ni+zi*nr;x0=(pr*dr+pi*di)/q;y0=(pi*dr-pr*di)/q;if(x0!==Xr[i]||y0!==Xi[i]){mv=1;Xr[i]=x0;Xi[i]=y0;}}if(!mv){PH._sw=n;break;}PH._sw=n;}
  for(let i=0;i<NB;i++){const g=ga[i],ku=i?kD[i]/(2*WB[i]):0,kd=i<NB-1?kD[i+1]/(2*WB[i]):0;
   const nr=g.Fr+g.nu*Xr[i+1]+(i?ku*(Xr[i]-Xr[i+1]):0)+(i<NB-1?kd*(Xr[i+2]-Xr[i+1]):0),ni=g.Fi+g.nu*Xi[i+1]+(i?ku*(Xi[i]-Xi[i+1]):0)+(i<NB-1?kd*(Xi[i+2]-Xi[i+1]):0),h=Math.hypot(nr,ni);
   rl[i]=2*h*Math.hypot(g.zl[0],g.zl[1]);ro[i]=2*h*Math.hypot(g.zo[0],g.zo[1]);}}
 // 일교차(땅): 흙의 열관성 + 대기와의 열 교환
 let dday=0;if(!lock){const w2=2*Math.PI/(rot*3600),ine=250+1100*wet;dday=mn(200,S*(1-A)*1.57/(ine*Math.sqrt(w2)+4*SB*pw(clamp(mt,60,800),3)+16*pw(P,0.8)));}
 return {T,Ts:mt,A,ice,Teq:Tq,D,alb,olr,rl,ro,dday,it,I,runaway:mt>345&&(it<160?mt>430:S*W*(1-A)>olrAt(tab,mt)-clw*cf0*1.1+2)};};/* 받는 햇빛과 내보내는 적외선이 맞아 멈춘 상태는 뜨거워도 폭주가 아닙니다. 식이 수증기의 한계를 넘어 160 °C 위로 뛰었거나 끝내 균형을 못 찾을 때만 폭주로 봅니다 */
function pC2o(P){return P>0.05?1:P/0.05;}
/* ---------- 대기·생물 공용 식 ---------- */
/* 오존 기둥(지금 = 1): 3차원 화학-기후 모형 WACCM6(Cooke 외 2022)의 O2 100·10·5·1·0.5·0.1% PAL 값 */
const OZX=[-7,-5,-3,-2.301,-2,-1.301,-1,0,0.5],OZY=[0,0.0015,0.065,0.161,0.237,0.487,0.606,1,1.08];
PH.ozone=function(pO2){const x=lg(mx(pO2/0.21,1e-8)),[i,f]=brk(OZX,x);return OZY[i]+(OZY[i+1]-OZY[i])*f;};
/* 지열(판의 활동 세기): 방사성 열과 원시 열이 줄어드는 정도, 45.7억 년 = 1 */
PH.heat=function(age){return clamp(pw(mx(0.3,age)/4.57,-0.7),0.5,5);};
PH.hadley=day=>clamp(30*pw(day/24,0.5),12,90);
/* 바람이 끌어올리는 물(m/년, 음수는 가라앉음). 해들리 순환 안쪽은 동풍, 그 바깥 같은 폭은 편서풍, 그 너머는 약한 극동풍입니다. 겉물은 자전 때문에 바람의 직각 방향으로 밀려가고(에크만 수송 V = −τ/ρf), 물이 갈라지는 적도와 아한대에서는 깊은 물이 솟고 모이는 아열대에서는 가라앉습니다.
   적도에서는 f가 0이 되므로 적도 로스비 반지름(약 230 km)만큼의 마찰을 둡니다 */
PH.ekman=function(lat,dl,day){const h=PH.hadley(day),D=Math.PI/180,Om=2*Math.PI/(day*3600),V=l=>{const p=Math.abs(l),s=l<0?-1:1;if(p>=89.9)return 0;const t=(p<h?-0.06*Math.sin(Math.PI*p/h):p<2*h?0.1*Math.sin(Math.PI*(p-h)/h):-0.03*Math.sin(Math.PI*mn(1,(p-2*h)/h)))*Math.cos(p*D)/mx(0.3,Math.cos(p*D)),f=2*Om*Math.sin(p*D),r=2*Om/6.371e6*2.3e5;return -s*t*f/(1025*(f*f+r*r));};
 const a=V(lat+dl/2),b=V(lat-dl/2);return (a-b)/(dl*D*6.371e6)*3.156e7;};
/* 위도별 강수(mm/년): 해들리 순환 폭은 자전이 느릴수록 넓다 */
PH.precip=function(latDeg,rot,Ts,T,dist,ocean,lock,cz){const w=mn(1,Math.sqrt(ocean/0.5));let f;
 if(lock)f=0.15+2.6*pw(mx(0,cz),1.5);else{const h=PH.hadley(rot),p=Math.abs(latDeg);f=0.45+1.6*Math.exp(-pw(p/(0.35*h),2))+0.7*Math.exp(-pw((p-1.6*h)/(0.6*h),2));}
 return 1000*w*f*clamp(1+0.025*(Ts-288),0.05,2.2)*Math.exp(0.05*mn(0,T-288))*Math.exp(-mx(0,dist-1)/9);};
/* 얼음 고원이 표면 기온을 낮추는 정도(°C) = 고도 몫 + 역전층 몫.
   높이: 얼음은 약 0.5기압의 힘을 받으면 무너져 흐르므로, 가장자리에서 d km 떨어진 곳의 두께는 √d에 비례한다(Nye 1952 완전 소성 근사). 얼음 무게로 땅이 약 28% 가라앉는 몫을 뺀다.
   역전층: 긴 극야 동안 눈 표면이 열을 우주로 잃어 바로 위 공기보다 차가워진다. 남극점 관측의 연평균은 약 16°C (Hudson & Brandt 2005의 달별 값 평균) */
PH.iceH=(d,g)=>mn(4.5,Math.sqrt(2*0.72*5e4*mx(0,d)*1000/(910*9.81*mx(0.1,g)))/1000);
PH.iceSheet=function(d,g,P,lat){const h=PH.iceH(d,g),s=Math.sin((lat==null?90:lat)*Math.PI/180);return (6.5*mn(1,g)*h+16*mn(1,h/2.8)*s*s)*mn(1,(P==null?1:P)/0.05);};
PH.pet=T=>1100*Math.exp(0.05*(clamp(T,230,330)-288));
/* 마이애미 모형(Lieth 1975): 기온과 강수량 중 더 모자란 쪽이 육지 순생산을 정한다(g/m²/년) */
PH.npp=(T,p)=>mn(3000/(1+Math.exp(1.315-0.119*(T-273.15))),3000*(1-Math.exp(-0.000664*p)));
/* ---------- ④ 바다의 화학: 인·질소·산소·황·철 ----------
   바다를 대륙붕, 햇빛이 닿는 겉층, 중간 물(수백 m), 깊은 물로 나누고, 물에 녹은 인·질산염·황산염과 퇴적암에 묻힌 유기 탄소·황철석의 양을 따라갑니다.
   모든 흐름은 지금 지구에서 잰 값(조 몰/년)이고, 식의 꼴은 COPSE(Bergman 외 2004; Lenton 외 2018)와 Alcott 외(2019)를 따릅니다. 산소의 역사에 맞춰 고른 숫자는 없습니다.
   지금 지구의 산소 수지(조 몰 O₂/년). 버는 쪽: 유기 탄소 매장 바다 5 + 뭍 5, 황철석 매장 1. 쓰는 쪽: 옛 유기물의 풍화 6.9(잰 값 7±2.5), 황철석의 풍화 0.56, 묻힌 유기물이 구워져 새는 기체 1.6(이상 Claire 외 2006; Lenton 외 2018),
   화산 기체 0.40, 고온 열수 0.52, 차가운 해양 지각의 산화 0.67, 화성암의 풍화 0.23. 섭입하는 지각은 유기 탄소 1.2(조 몰/년)와 황을 맨틀로 데려갑니다 */
const K4=PH.SEA={B:0.005676/* 조 몰/년 → bar/백만 년(0.21 bar = 3.7×10¹⁹ 몰) */,Cm:5,Cl:5,Py:0.53,wC:6.9,wY:0.30,met:1.6,volc:0.40,hot:0.52,cold:0.67,ign:0.23,subC:1.2,dY:0.23,gW:1.5,gB:2.0,dZ:0.5,subP:0.075/* 깊은 물에 산소가 없을 때 해저 현무암이 내놓는 인: 거두는 CO₂(지금 0.45~1조 몰/년: Krissansen-Totton 외 2018) 1밀리몰마다 인 4마이크로몰(Syverson 외 2021) */,rY:0.2,rZ:0.45,mS:0.1,Z0:200,G0:1250,Y0:180,S0:40/* 퇴적암의 유기 탄소·황철석, 바다의 황산염(10¹⁸ 몰) */,
 org:18/39,feP:6/39,caP:15/39/* 인이 묻히는 길 셋 */,tP:0.08,tN:0.0045/* 인·질소가 바다에 머무는 시간(백만 년) */,cpB:250,cpL:1000,cpA:1100/* 묻히는 유기물의 탄소:인. 동물이 파헤친 바닥, 산소가 있으나 파헤치지 않은 바닥, 산소가 없는 바닥 */,
 sc:0.4,sc0:24.7,ex:1.5,kn:12,ku:0.5,shO:0.03,up:8,peS:0.14,peL:0.74,kT:0.032,fL0:0.55,T0:291};
/* 떠다니는 조류가 만든 것 가운데 덩어리로 가라앉는 몫은 작은 세포 14%, 큰 세포 74%(0°C)이고, 따뜻할수록 물속에서 빨리 썩습니다(Dunne 외 2005).
   대륙붕의 물은 1년쯤 머물며 그동안 영양분이 여덟 번쯤 돌므로, 붕에 남는 몫은 8pe/(1+8pe)입니다. 큰 조류가 작은 세균보다 두 배쯤 많이 묻는다는 결과가 여기서 나옵니다 */
PH.pe=(fL,T)=>Math.exp(-K4.kT*clamp(T-273.15,0,45))*(K4.peS*(1-fL)+K4.peL*fL);
const _f8=x=>x*K4.up/(1+x*K4.up),PE0=_f8(PH.pe(K4.fL0,K4.T0));
PH.pump=(fL,T)=>_f8(PH.pe(fL,T))/PE0;
/* q: 상태 {p,n,s: 인·질산염·황산염, G,Y: 퇴적암의 유기 탄소·황철석}, 모두 지금 바다=1
   e: 조건 {o: 산소, T: 겉물의 평균 온도, util: 생산자가 영양분을 다 쓰는 정도, fL: 큰 조류의 몫, dz: 질소 고정, fb: 바닥을 파헤치는 동물, Pin: 뭍에서 오는 인, h: 내부열, fe: 녹은 철}, 지금=1 */
PH.seaRates=function(q,e){const K=K4,ox=e.o*Math.exp(-0.018*clamp(e.T-K.T0,-15,60)),nw=e.util*mn(q.p,q.n);/* 따뜻한 물에는 산소가 덜 녹습니다 */
 const dry=k=>{const x=ox/(k*mx(nw,0.05));return 1/(1+x*x*x*x);}/* 공기에 산소가 거의 없으면 깊은 물에 들어가는 산소도 없으므로, 쓰는 양이 적어도 산소가 바닥납니다 */,un=(a,b)=>1-(1-a)*(1-b),fM=un(1/(1+Math.exp(-K.kn*(K.ku*nw-ox))),dry(0.12)),fD=un(1/(1+Math.exp(-K.kn*(0.42*nw-ox))),dry(0.1)),fS=1/(1+pw(mx(ox,1e-9)/(K.shO*mx(nw,0.1)),1.5)),fA=0.4*fS+0.6*fM;/* 산소가 바닥난 몫: 중간 물, 깊은 물, 대륙붕, 퇴적물 전체 */
 const Fe=e.fe*(0.3+0.7*e.h)*1.2,HS=2.9*nw*q.s/(q.s+0.035)*fM,eux=fD*clamp(1-Fe/mx(1e-6,HS),0,1),fer=fD-eux;/* 황화수소가 녹은 철보다 많으면 황화 바다, 적으면 철의 바다 */
 const fb=e.fb*(1-fS),icp=(1-fA)*(fb/K.cpB+(1-fb)/K.cpL)+fA/K.cpA,nx=pw(mx(nw,1e-6),K.ex),C=nx*PH.pump(e.fL,e.T)*(1.2-0.2*fb)*(1+0.5*fA);
 const Fp=K.org*C*icp*K.cpB+K.caP*nx*(1-0.25*fA)+K.feP*q.p*(1-fA),sc=mn(K.sc0,K.sc*Fe)*q.p*fer;
 return {nw,ox,fM,fD,fS,fA,eux,fer,Fe,HS,fb,icp,C,Fp,sc,py:C*q.s/(q.s+0.05)*1.05*(1+6*fA)*(2-fb)/1.015};};
/* 질소: 산소가 모자란 물에서 질산염이 질소 기체로 빠져나가고(탈질), 남세균이 모자란 만큼 채웁니다. 황화수소가 찬 바다에서는 질소 고정에 드는 몰리브덴이 모자랍니다(Reinhard 외 2013) */
PH.seaN=function(q,e,r){const x=r.fM/0.0025,ls=1.0*(1-r.fS)+1.1*x*(1-r.fD)/(1+x/10)+1.5*r.fD*e.o/(e.o+0.02)+0.07,k=2.02*e.dz/(1+3*r.eux);
 let lo=0,hi=mx(1.14*q.p,0.05)+0.05;const f=n=>{const d=(2.2*q.p-1.93*n)/0.27;return (d>0?k*d*d:0)+0.05-ls*n;};for(let i=0;i<16;i++){const m=(lo+hi)/2;if(f(m)>0)lo=m;else hi=m;}return (lo+hi)/2;};
PH.seaStep=function(q,e,dt){const K=K4,n=Math.ceil(clamp(dt/K.tP*3,1,30)),h=dt/n;let r=PH.seaRates(q,e);
 for(let i=0;i<n;i++){const N=PH.seaN(q,e,r);q.n+=(N-q.n)*mn(0.7,1-Math.exp(-h/K.tN));r=PH.seaRates(q,e);
  const k=(r.Fp+r.sc)/mx(1e-9,q.p)/K.tP;q.p=mn(4,(q.p+h*e.Pin/K.tP)/(1+h*k));r=PH.seaRates(q,e);}
 return r;};
/* 산소의 흐름(조 몰 O₂/년). a: {o, V: 화산(지금=1), h: 내부열, L: 드러난 뭍(지금=1), Lb: 뭍의 유기 탄소 매장, ox: 산소 광합성의 몫, A: 바다의 넓이(지금=1)}. w 에 √산소를 곱한 것이 풍화가 쓰는 몫입니다(Daines 외 2017).
   해양 지각은 내부열의 1~2제곱에 비례해 만들어지므로 화산과 열수의 몫은 1.5제곱을 씁니다. 깊은 바다에 산소가 없으면 차가운 지각은 산소를 쓰지 않습니다 */
/* ic: 바다가 얼음으로 덮인 정도. 얼음이 바다를 봉하면 열수구가 내놓은 철과 황화수소는 공기의 산소를 쓰지 못하고 물속에 쌓였다가(hid), 얼음이 녹을 때 한꺼번에 산소를 씁니다. 크라이오제니아기 빙하층에 다시 나타난 철광층이 그 흔적입니다(Hoffman 외 2017) */
PH.seaO2=function(q,r,a){const K=K4,H=a.V*pw(a.h,1.5),m=r?a.A*a.ox:0,hy=K.hot*H+(r?K.cold*(1-r.fD)*H:0),ic=a.ic||0;return {src:(m?K.Cm*r.C+1.875*K.Py*r.py:0)*m+a.Lb,sink:K.volc*H+K.met*q.G*a.h*a.V+hy*(1-ic),hid:hy*ic,w:(K.wC*q.G+1.875*K.wY*q.Y+K.ign)*a.L};};
/* 퇴적암의 유기 탄소(G)·황철석(Y)·석고(Z)와 바다의 황산염(s). 지금은 석고의 풍화 1.5, 황철석의 풍화 0.3, 화산 0.75(조 몰 황/년)가 석고의 매장 2.0과 황철석의 매장 0.53으로 돌아갑니다(Lenton 외 2018의 두 묶음 사이).
   화산의 황은 대부분 섭입한 퇴적암에서 되돌아온 것이라, 아직 묻힌 황이 적은 젊은 행성에서는 적습니다 */
PH.seaRock=function(q,r,a,dt){const K=K4,s=Math.sqrt(mx(0,a.o)),H=a.V*pw(a.h,1.5),A=a.A,step=(x,i,k,R)=>{k/=R;const e=Math.exp(-k*dt);return k*dt<1e-6?x+i/R*dt:x*e+i/(k*R)*(1-e);};
 q.G=mx(1e-3,step(q.G,(r?K.Cm*r.C*A:0)+a.Lb,K.wC*a.L*s+K.met*a.h*a.V+K.subC*H,K.G0));if(!r)return;
 const py=K.Py*r.py*A,src=K.wY*a.L*s*q.Y+K.gW*q.Z*a.L+((K.rY*q.Y+K.rZ*q.Z)*H+K.mS*H)*(a.o>5e-5?1:0.15)/* 산소 없는 공기에서는 화산의 황이 황산염으로 거의 남지 못합니다 */;
 q.Y=mx(1e-3,step(q.Y,py,K.wY*a.L*s+K.dY*H,K.Y0));const s0=q.s;q.s=mx(5e-4,step(q.s,src,py/mx(5e-4,q.s)+K.gB*A,K.S0*A));q.Z=mx(0,step(q.Z,K.gB*A*(s0+q.s)/2,K.gW*a.L+K.dZ*H,K.Z0));};
window.EVO_PHYS=PH;
})();
