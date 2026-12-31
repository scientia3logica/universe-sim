function APP(LANG,OPT){'use strict';const EN_FLAG=LANG==='en',_t=EN_FLAG?_EN:_KO,_rx=EN_FLAG?[/^Star – /,/hive-like/i,/individualist/i,/Dyson/,/black hole/i,/\bwar\b/i,/absorb|unif/i,/Earth|life|human|Moon forms|Oxidation|Cambrian|dinosaur|civiliz/i,/absorbed/i,/major merger/i,/^Star – |^Stellar remnant – /,/six-legged/i,/infrared/i,/silvery/i,/semi-aquatic/i,/fat layer/i,/broad membranes/i,/hive-like/i,/individualist/i,/matrilineal/i,/hive mind/i,/about (\d+) yr/,/black hole|quasar|tidal/i,/^Star – |^Stellar remnant – /,/^Star – |^Stellar remnant – /,/^Star – |^Stellar remnant – /,/^Star – |^Stellar remnant – /,/\bwar\b|destroyed|conquer/i,/peace|alliance|truce|unif/i,/pair-instability|hypernova|gamma-ray|kilonova/i,/supermassive/i,/gravitational wave|merger/i,/mass ratio 1:[0-3]\./,/double-degenerate|merger/i,/\bwar\b/i]:[/^항성 – /,/벌집/,/개체주의/,/다이슨/,/블랙홀/,/전쟁/,/통합|흡수/,/지구|생명|인류|달 형성|대산화|캄브리아|공룡|문명/,/흡수/,/주병합/,/^항성 – |^항성 잔해 – /,/여섯/,/적외선/,/은빛/,/반수생/,/지방층/,/넓은 막/,/벌집/,/개체주의/,/모계/,/집단지성/,/약 (\d+)년/,/블랙홀|퀘이사|조석/,/^항성 – |^항성 잔해 – /,/^항성 – |^항성 잔해 – /,/^항성 – |^항성 잔해 – /,/^항성 – |^항성 잔해 – /,/전쟁|멸망|정복/,/평화|동맹|휴전|통합/,/쌍불안정|극초신성|감마선|킬로노바/,/초대질량/,/중력파|병합/,/질량비 1:[0-3]\./,/이중 축퇴|병합/,/전쟁/];
/* 작업자(Web Worker)에게 줄 코드: 받아 둔 글자 → 파일 주소 → 한 파일로 묶은 판에서는 문서 안의 글자 */
const wsrc=id=>{const e=document.getElementById(id);return e.srcText||(e.src?'importScripts('+JSON.stringify(e.src)+');':e.textContent);};
'use strict';
/* =====================================================================
   우주 시뮬레이션 핵심 물리 엔진 v2
   단위: 시간 Gyr(10억 년) · 은하 위치 Mpc(공동 좌표) · 은하 내부 kpc · 질량 M☉
   ===================================================================== */
var EN=typeof EN_FLAG!=='undefined'&&EN_FLAG; // 영어판 여부 (빌드가 감싸는 APP 함수에서 정함)
// 광속 대비 속도 표기
function cMul(x){const n=typeof x==='number'?(x<10?x.toFixed(1):Math.round(x).toLocaleString('ko-KR')):x;return EN?n+'c':_t[0]+n+_t[1];}
function cPct(p){return EN?p+'% of c':_t[0]+p+'%';}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
let R=mulberry32(1);
const rnd=()=>R();
const rr=(a,b)=>a+(b-a)*R();
const rlog=(a,b)=>Math.exp(rr(Math.log(a),Math.log(b)));
const gauss=()=>{const u=1-R(),v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307*v);};
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const lerp=(a,b,p)=>a+(b-a)*p;
const pick=arr=>arr[Math.floor(R()*arr.length)];
const ZSUN=0.0142, TAU=Math.PI*2, LN10=Math.LN10;
const nowMs=()=>(window.__GWALL!=null?window.__GWALL:typeof performance!=='undefined'?performance.now():Date.now()); /* 단체 실행(group.js): 팀원 우주를 관리자 화면에서 똑같이 다시 계산하도록 프레임마다 고정한 시각을 씀 */

/* =====================================================================
   물리 법칙 (사용자가 바꿀 수 있음)
   ===================================================================== */
const H0=67.66/977.79, OB0=0.0490, DENS0=PHYS.densities(0.6766,0.06), ONU0=DENS0.onu, ODM0=0.2621, OR0=DENS0.og+DENS0.onr, OL0=1-OB0-ODM0-DENS0.og, T_MAX=1e92; // T_MAX = 10^101년
const LAW_DEF={G:1,dmOn:true,dm:1,bary:1,deOn:true,de:1,w:-1,k:0,Q:1,fus:1,alpha:1,gw:true,hawk:true,pdOn:false,pdLog:37,rad:1,mnu:0.06,weak:1,strong:1,me:1,decOn:true,decR:0.5,decD:1,hs:4,zc:-1.5,dnp:1,hoyle:1,ns:0.9649,mwdm:1e6,pbhOn:false,pbh:0.01,whOn:false,wh:30,wmOn:false,wm:12,imf:2.3,tov:2.3,csOn:false,cs:1e-7,qsOn:false,qs:0.2,mp:1,qdOn:false,qd:1e-21,nsym:1,nsurf:1,nr0:1,bhe:1,be8:91.84,npair:1,eg:2,co:1};
// 드레이크 방정식 N = R*·fp·ne·fl·fi·fc·L (기본값: R* 우리은하 관측 ~1.5/년, fp≈1, ne≈0.4 (Kepler) · 나머지는 미지수 → 시뮬레이션 기본 분포에 맞춘 값)
const DRAKE_DEF={dR:1.5,dfp:1,dne:0.4,dfl:0.5,dfi:0.1,dfc:0.1,dL:1e6};
// 각 인자가 우주에 실제로 반영되는 방식 (기본값에서 예전과 같은 문명 수가 나오도록 보정)
//  R*: 물리 법칙이 정함(직접 조절 안 함) · fp: 별이 행성계를 가질 확률 · ne: 행성계마다 생명 가능 지대 암석 행성의 평균 개수(푸아송)
//  fl·fi·fc: 생명 가능 지대 행성마다 생명 → 지적 생명 → 기술 문명 단계를 차례로 통과할 확률
const HZ_LAM=L=>L.dne;                              // 행성계마다 생명 가능 지대 암석 행성의 평균 개수 = ne (푸아송) · ne=0.4 → 하나 이상 가질 확률 33%
const LIFE_P=L=>[Math.min(1,L.dfl*1.2),Math.min(1,L.dfi*5.4),Math.min(1,L.dfc*5.4)];
const CIV_N=65,CIV_MAX=300; // 기본 우주에서 140억 년까지 태어나는 문명 수(8판 평균)와 표본의 상한
const drakeX=L=>(L.dfl/DRAKE_DEF.dfl)*(L.dfi/DRAKE_DEF.dfi)*(L.dfc/DRAKE_DEF.dfc);
const drakeF=L=>{const q=LIFE_P(L);return L.dfp*(1-Math.exp(-HZ_LAM(L)))/0.3297*q[0]*q[1]*q[2]/0.175;}; // 문명 탄생 수 배율(근사)
let LAW=Object.assign({},LAW_DEF,DRAKE_DEF),GM=1;
// 빅뱅 핵합성: 약한 핵력 세기 g, 팽창 속도(∝√(G·복사 밀도))가 중성자 동결 온도와 붕괴 시간을 정함 → 원시 헬륨 질량비 Yp
/* 중성자 베타 붕괴의 위상 공간 인자 f(q), q = Q/mₑ (Q = mₙ−mₚ = 1.293 MeV). 붕괴율 ∝ mₑ⁵·f(q) */
/* 중수소 결합 에너지 (MeV): 강한 핵력이 4% 약해지면 0 (사각 우물 근사, 문턱 근처에서 결합 에너지 ∝ (g−g꜀)²) */
function deutB(s){return s<=0.96?0:Math.min(30,2.224*Math.pow((s-0.96)/0.04,2));}
const DNP0=1.2933; /* 중성자–양성자 질량 차 (MeV) */
/* ── 법칙 간 상호작용 ──
   ① 전자기 자체 에너지: 양성자는 전하 때문에 약 1.00 MeV 무거워지고(∝ α), 이 몫만큼 Δm_np가 줄어듦 (Borsanyi 외 2015, 격자 QCD+QED: QCD +2.52, QED −1.00 MeV)
   ② 호일 공명 에너지: 강한 핵력이 세지면 낮아지고(+0.5% ≈ −100 keV), 쿨롱 반발(α)이 세지면 높아짐(+4% ≈ +100 keV). 슬라이더 값과 합쳐 하나의 실효 E_R로 판정 → 서로 상쇄 가능
   ③ 중수소 결합 에너지 B_d는 강한 핵력에 따라 바뀌고, pp·pep 문턱(B_d ∓ mₑ)과 Δm을 함께 비교
   ④ 빅뱅 핵합성은 이 값들(G·복사·약한 핵력·mₑ·Δm·B_d·바리온 밀도)로 반응망을 직접 풀어 정함 */
const EM_NP=1.00;
function dnEff(L){return DNP0*(L.dnp||1)-EM_NP*((L.alpha||1)-1);}
function bdEff(L){return deutB(L.strong||1);}
function erEff(L){return 379.5*(L.hoyle||1)-100*((L.strong||1)-1)/0.005+100*((L.alpha||1)-1)/0.04;}
/* 반응망을 직접 적분 (PHYS.bbn: 8개 핵종, 12개 반응). 같은 법칙이면 기억해 둔 값을 씀 */
const _bbC=new Map(),H100P=0.6766;
function bbnAll(L){const Bd=deutB(L.strong||1),q=[(L.bary==null?1:L.bary),L.G,L.rad==null?1:L.rad,L.weak||1,L.me||1,dnEff(L),Bd].map(x=>+(+x).toPrecision(5)),key=q.join('|');let r=_bbC.get(key);if(r)return r;
  if(Bd<=0)r={Yp:0,DH:0,He3H:0,Li7H:0,tHe:null}; /* 중수소가 없으면 핵합성의 첫 고리가 끊겨 헬륨이 생기지 않음 */
  else{try{r=PHYS.bbn({eta10:273.3*OB0*H100P*H100P*clamp(q[0],1e-4,1e4),Gx:clamp(q[1],1e-4,1e4),Nx:clamp(q[2],1e-4,1e4),g:clamp(q[3],1e-4,1e3),me:clamp(q[4],0.02,40),dm:clamp(q[5],-5,10),dBd:Bd-2.224});}catch(e){r=null;}
    if(!r||!(r.Yp>=0&&r.Yp<=1))r={Yp:0,DH:0,He3H:0,Li7H:0,tHe:null};}
  if(_bbC.size>600)_bbC.clear();_bbC.set(key,r);return r;}
function bbnYp(L){const s=L.strong||1;let Y=bbnAll(L).Yp;
  if(s>1.5&&Y>=0)Y+=(1-Y)*0.9*clamp((s-1.5)/0.5,0,1); /* 강한 핵력이 50% 이상 세면 다이프로톤·다이뉴트론 경로로 수소 대부분이 소모 */
  return Math.min(Y,0.999);}
const YP0=bbnYp(LAW_DEF);
// 별의 밝기·수명 배율과 중심핵 붕괴 초신성 실패 확률 (기본 법칙에서 LK=TK=1, pf=0)
function starK(L){const Yp=bbnYp(L),X=Math.max(1-Yp,2e-3),X0=1-YP0,mu=1/(2*X+0.75*Yp),mu0=1/(2*X0+0.75*YP0);
  const s=L.strong||1,me=L.me||1;
  const LK=Math.pow(mu/mu0,4)*me*me/(L.alpha*L.alpha)*(L.mp||1),TK=L.fus*s*(X/X0)/LK,lg=Math.log(L.weak||1),pf=1-Math.exp(-(lg/1.1)*(lg/1.1));
  /* 핵융합 불가: 중수소가 결합하지 않거나(강한 핵력 −4%), 중성자가 안정해 수소가 전자 포획으로 사라짐(mₑ > mₙ−mₚ) */
  /* 중성자–양성자 질량 차 Δm: 전자보다 가벼우면 수소가 전자 포획으로 사라지고(ecap), 중수소 결합 에너지 + mₑ보다 크면 중수소 자체가 베타 붕괴해 pp·pep 반응이 모두 막힘(dnp).
     B_d − mₑ < Δm < B_d + mₑ 구간에서는 p+p→d+e⁺+ν가 흡열이라 pep 반응(p+e⁻+p→d+ν)만으로 타며, 중심이 더 뜨거워야 하지만 수명은 거의 같음 (Hogan 2000) */
  const dn=dnEff(L),Bd=bdEff(L),nofus=Bd<=0?'deut':me*0.511>dn?'ecap':dn>Bd+0.511*me?'dnp':'',pepOnly=!nofus&&dn>Bd-0.511*me; /* ①③ */
  /* 호일 공명(¹²C 0⁺₂): 강한 핵력 ±0.5%, 쿨롱 힘 ±4%를 벗어나면 탄소 또는 산소 생산이 30~1000배 감소 */
  /* 호일 공명 에너지 E_R(379.5 keV) 자체가 ±100 keV 어긋나도 같은 정도로 감소 (Schlattl 2004, Epelbaum 2013) */
  const dER=erEff(L)-379.5,fCO=Math.exp(-3.4*Math.pow(dER/100,2)); /* ② 강한 핵력·α·E_R을 합친 실효 공명 에너지의 어긋남 */
  const M=microK(L),fCO2=(M.be8b?Math.max(fCO,0.8):fCO*M.fBe)*M.fPeak*M.fCOr; /* ⁸Be가 안정하면 호일 공명 없이도 2단계로 탄소가 생김 (Adams & Grohs 2017) */
  return Object.assign({Yp,X,LK,TK:TK*M.qHe/QHE0,pf,hx:Math.min(1,X/0.25)*(nofus==='ecap'?0:1),nofus,pepOnly,dER,fCO:fCO2,fCO0:fCO,dn,Bd,Ry:L.alpha*L.alpha*me},M);}
/* ── 원자의 구성 요소 (법칙 자세히 보기) ──
   ① 양성자 질량 mₚ: 별의 질량 눈금은 찬드라세카르 질량 ∝ (ħc/G)^{3/2}/mₚ² 이므로 별의 성질은 M·G^{3/2}·mₚ²로 정해지고(GM),
      별 내부 전자 산란 불투명도(질량당) ∝ 1/mₚ 이라 같은 눈금의 별은 mₚ에 비례해 밝고 짧게 삶 (카·리스 1979: t ∝ α²/(G·mₑ²·mₚ))
   ② 양성자/전자 질량비 μ = mₚ/mₑ = 1836: 원자핵이 전자구름 속에 제자리를 지키는 정도(영점 진동/결합 길이 ≈ (A·μ)^{-1/4}).
      탄소(A=12)에서 0.15를 넘으면 분자 모양이 흔들리고 0.25를 넘으면(μ ≲ 20) 분자·결정이 유지되지 않음 (Barrow & Tipler 1986; Tegmark 1998)
   ③ 가장 무거운 안정 원자핵: 핵력(표면 결합) 대 쿨롱 반발의 비로 Z ≈ 82·(α_s/α_s0)/(α/α0), 상대론 한계 Z < 1/α ≈ 137. 산소(Z=8)까지 안정해야 물·유기물이 있음
   ④ 양성자·전자 전하 불균형 δ = |q_p + q_e|/e: 원자 하나에 δe의 알짜 전하 → 같은 물질끼리 전기 반발/중력 R = δ²·α/α_G (α_G = G·mₚ²/ħc = 5.9×10⁻³⁹).
      R ≥ 1(δ ≳ 9×10⁻¹⁹)이면 스스로 뭉치는 가스 구름이 없어 별이 생기지 않고, R·f_b ≥ 1이면 가스가 암흑물질 헤일로에도 떨어지지 않음 (리틀턴·본디 1959; 실험 상한 δ < 10⁻²¹, Bressi 외 2011) */
const MU0=1836.153,AG0=5.906e-39,AL0=7.2974e-3,sm01=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function microK(L){const mp=L.mp||1,me=L.me||1,a=L.alpha||1,s=L.strong||1,mu=MU0*mp/me,zp=Math.pow(12*mu,-0.25),fMu=sm01((0.25-zp)/0.1);
  const N=nucM(L),Zst=N.Zst,Zrel=137.036/a,Zmax=Math.min(Zst,Zrel),fBind=N.B(6,12)>0&&N.B(8,16)>0?1:0,fZ=sm01((Zmax-6)/4)*fBind;
  const qHe=28.296*(L.bhe||1)-2*dnEff(L)+1.022*me,be8=L.be8!=null?L.be8:91.84,be8b=be8<0,fBe=be8b||be8<=91.84?1:Math.exp(-2.5*(be8/91.84-1)),fPeak=N.Apk>=20?1:sm01((N.Apk-12)/8);
  const qd=L.qdOn?(L.qd||0):0,R=qd*qd*AL0*a/(AG0*(L.G||1)*mp*mp),fbar=L.dmOn===false?1:0.049*(L.bary||1)/(0.049*(L.bary||1)+0.2621*(L.dm||1));
  const fSF=clamp(1-R,0,1),fGas=clamp(1-R*fbar,0,1),fQc=sm01((0.3-qd)/0.27);
  const M2=(()=>{ /* ① 질소-14 안정성: ¹⁴N과 ¹⁴C의 질량 차 156 keV에 짝짓기(+)·대칭(−)·쿨롱·Δm 항의 변화를 더함 (홀-홀 원자핵이라 짝짓기가 세면 탄소-14로 붕괴)
       ② 전자 한 준위의 상태 수 g(스핀 1/2이면 2): 껍질 정원 g·n² → 탄소처럼 4개 결합을 하는 원자의 유무
       ③ ¹²C(α,γ)¹⁶O 반응률 k: 헬륨 연소 뒤 탄소/산소 비 ≈ 0.6/k → 둘 다 있어야 생명 (기본에서 1) */
    const kP=L.npair!=null?L.npair:1,kA=L.nsym||1,aCk=(L.alpha||1)/(L.nr0||1),dN=0.156+6.41*(1-kP)+6.77*(kA-1)-3.54*(aCk-1)+(dnEff(L)-1.2933),fN=dN>0?1:0.3;
    const eg=Math.round(L.eg||2),fEg=eg===2?1:eg===1?0.3:eg===3?0.6:0.45,k=L.co||1,cO=0.6/k,fCOr=Math.min(1,(4*cO/((1+cO)*(1+cO)))/0.9375);
    return{dN,fN,eg,fEg,fCOr,cO};})();
  return{mu,zp,fMu,Zst,Zrel,Zmax,fZ,fBind,qdR:R,fbar,fSF,fGas,fQc,fCh:fMu*fZ*fQc*M2.fN*M2.fEg,fN:M2.fN,dN:M2.dN,fEg:M2.fEg,eg:M2.eg,fCOr:M2.fCOr,cO:M2.cO,qHe,be8,be8b,fBe,fPeak,Apk:N.Apk,Zpk:N.zOf(N.Apk),BApk:N.BApk,aOf:N.aOf,nuc:N};}
/* 원자핵의 질량 공식 (베츠재커 1935, 액체 방울 모형): B = a_V·A − a_S·A^{2/3} − a_C·Z(Z−1)/A^{1/3} − a_A·(A−2Z)²/A
   a_V ∝ 강한 핵력, a_S(표면 장력) ∝ 강한 핵력 × 레버, a_C(쿨롱) ∝ α/r₀, a_A(대칭 에너지) = 레버.
   ① 안정 계곡: Z(A) = A/(2 + a_C·A^{2/3}/(2a_A)) → 원소마다 양성자 : 중성자 구성비
   ② 가장 무거운 안정 원자핵: 계곡 위에서 Z²/A < 0.649·2a_S/a_C (분열 가능성 기준, 기본값에서 납 Z = 82)
   ③ 핵자당 결합 에너지가 가장 큰 원자핵(철 봉우리): 별의 핵융합이 에너지를 내며 나아갈 수 있는 끝 */
function nucM(L){const s=L.strong||1,a=L.alpha||1,aV=15.75*s,aS=17.8*s*(L.nsurf||1),aC=0.711*a/(L.nr0||1),aA=23.7*(L.nsym||1);
  const zOf=A=>A/(2+aC*Math.pow(A,2/3)/(2*aA)),B=(Z,A)=>aV*A-aS*Math.pow(A,2/3)-aC*Z*(Z-1)/Math.cbrt(A)-aA*Math.pow(A-2*Z,2)/A;
  const lim=0.649*2*aS/aC;let Zst=0,Apk=4,best=-1e9;
  for(let A=4;A<=600;A++){const Z=zOf(A),b=B(Z,A)/A;if(Z*Z/A<lim)Zst=Z;if(b>best){best=b;Apk=A;}}
  const aOf=Z=>{let A=2*Z;for(let i=0;i<30;i++)A=Z*(2+aC*Math.pow(A,2/3)/(2*aA));return A;};
  return{aV,aS,aC,aA,Zst,Apk,BApk:best,zOf,aOf,B};}
const NUC0=nucM({});const QHE0=28.296-2*1.2933+1.022; /* 4p → ⁴He 수소 연소 에너지 26.73 MeV (양전자 소멸 포함) */
const gmOf=L=>Math.pow(L.G,1.5)*Math.pow(L.mp||1,2)*Math.sqrt((L.eg||2)/2);
let SK=starK(LAW_DEF);
// 중성미자 질량 → 뜨거운 암흑물질: 자유 흐름 질량보다 작은 헤일로의 성장을 늦춤 (기본 0.06 eV 기준 상대값)
const nuOmega=m=>{const x=PHYS.densities(0.6766,Math.max(m,0));return x.y0>3?x.onu:0;}; /* 오늘날 비상대론적인 중성미자의 밀도 (페르미-디랙 적분) */
const ONU=nuOmega,FNU0=nuOmega(0.06)/(0.0490+0.2621);
/* 작은 규모 구조의 성장 배율 (>1 빠름, <1 느림): 스펙트럼 지수 n_s, 따뜻한 암흑물질 자유 흐름, 원시 블랙홀 푸아송 요동 */
const NS0=0.9649;
function pbhEff(L){L=L||LAW;let f=L.pbhOn&&L.dmOn?(L.pbh||0):0; /* 원시 블랙홀은 암흑물질의 일부라는 가설이라 암흑물질이 없으면 0 */const ns=L.ns!=null?L.ns:NS0;if(ns>1.25)f+=Math.min(1,Math.pow(10,(ns-1.35)*20)); /* n_s가 너무 크면 작은 규모 요동이 붕괴해 원시 블랙홀이 됨 */return Math.min(1,f);}
/* 초기 질량 함수 (IMF): dN/dM ∝ M^−α (0.5 M☉ 위 · 기본 α = 2.3, Kroupa 2001 · 0.08~0.5 M☉는 α = 1.3 고정).
   8~120 M☉ 무거운 별에 들어가는 질량 비율 → 초신성 수 · 금속 생산 · 초신성 되먹임에 비율(기본값 대비)로 곱함 */
const IMF0=2.3;
function imfHi(a){let lo=0,mz=0;const A=Math.pow(0.5,1.3-a),N=400,l0=Math.log(0.08),l1=Math.log(120);
  for(let i=0;i<N;i++){const M=Math.exp(l0+(i+0.5)/N*(l1-l0)),w=M*M*(M<0.5?A*Math.pow(M,-1.3):Math.pow(M,-a));if(M>=8)mz+=w;else lo+=w;}return mz/(lo+mz);}
let _imfC={a:null,r:1};
function imfR(L){L=L||LAW;const a=L.imf!=null?L.imf:IMF0;if(a===IMF0)return 1;if(_imfC.a!==a)_imfC={a,r:imfHi(a)/imfHi(IMF0)};return _imfC.r;}
function wdmMhm(L){L=L||LAW;return 1e10*Math.pow(Math.max(L.mwdm||1e6,1e-3),-3.33);} /* 반모드 질량 (Schneider 외 2012) */
/* 헤일로 질량 M에 해당하는 요동의 세기 σ(M): 파워 스펙트럼을 직접 적분 (Eisenstein & Hu 1998 전이 함수 + 중성미자 + 따뜻한 암흑물질 + 원시 블랙홀 푸아송 요동).
   기본 우주에 대한 비율이 1보다 크면 그 질량의 구조가 더 빨리 자람 */
const _sgC=new Map(),DEN0={Ob:OB0,Odm:ODM0-ONU0,Onu:ONU0,Or:OR0};
function sigC(C,L){const q=[C.Ob,C.Odm,C.Onu,C.Or,L.mnu!=null?L.mnu:0.06,L.G||1,L.ns!=null?L.ns:NS0,L.dmOn===false?1e6:Math.min(L.mwdm||1e6,1e5),pbhEff(L)].map(x=>+(+x).toPrecision(5)),key=q.join('|');let r=_sgC.get(key);if(r)return r;
  const lp=PHYS.linearPower({h:H100P,Oc:C.Odm,Ob:C.Ob,Onu:C.Onu,mnu:q[4],G:q[5],Orad:C.Or,ns:q[6],mwdm:q[7],wdmOn:L.dmOn!==false,fpbh:q[8],Q:1,gD:1});r=PHYS.sigmaTable(lp.P,lp.rhoM);r.lp=lp;
  if(_sgC.size>400)_sgC.clear();_sgC.set(key,r);return r;}
let _sg0=null;const sig0=()=>_sg0||(_sg0=sigC(DEN0,LAW_DEF));
function sigRatio(M,C,L){const l=Math.log10(clamp(M,1e5,3e16)),r=sigC(C,L).at(l)/sig0().at(l);return r>0&&isFinite(r)?clamp(r,1e-6,1e6):1e-6;}
/* 모든 법칙을 합친 배율 */
/* n_s · 따뜻한 암흑물질 · 원시 블랙홀만의 효과 */
function smallF(M,L){L=L||LAW;return sigRatio(M,DEN0,Object.assign({},LAW_DEF,{ns:L.ns,mwdm:L.mwdm,dmOn:L.dmOn,pbhOn:L.pbhOn,pbh:L.pbh}));}
function nsF(M,L){L=L||LAW;return sigRatio(M,DEN0,Object.assign({},LAW_DEF,{ns:L.ns}));}
/* 중성미자(뜨거운 암흑물질)만의 효과: 자유 흐름 규모보다 작은 요동은 중성미자가 함께 뭉치지 않아 D^{p}로만 자람 (Bond·Efstathiou·Silk 1980; Eisenstein & Hu 1999) */
function nuSupp(M,C,L){L=L||LAW;const m=L.mnu!=null?L.mnu:0.06;return sigRatio(M,Object.assign({},DEN0,{Onu:nuOmega(m)}),Object.assign({},LAW_DEF,{mnu:m}));}
const lawDefault=L=>Object.keys(LAW_DEF).every(k=>k==='hs'||k==='zc'||L[k]===LAW_DEF[k]); /* 생명 진화 모형의 인자는 물리 법칙이 아니므로 실제 우주(태양계·인류) 판정에서 제외 */

/* ---------------- 우주론: 프리드만 방정식 + 선형 성장 인자 수치 적분 ---------------- */
/* 초기 우주 사다리: a = 10⁻³⁷~10⁻⁷ 에서 t·H₀√(GΩ_r) 를 g*(T)로 적분해 둠 (전자 질량마다 한 번) */
const _elC=new Map();
function earlyTab(me){const key=+me.toPrecision(5);let r=_elC.get(key);if(r)return r;const n=600,l0=-85,l1=Math.log(1e-7),h=(l1-l0)/n,X=new Float64Array(n+1),t=new Float64Array(n+1),lt=new Float64Array(n+1),TT=new Float64Array(n+1),f=x=>Math.exp(2*x)/Math.sqrt(PHYS.radBoost(Math.exp(x),me));
  X[0]=l0;t[0]=f(l0)/2;for(let i=0;i<=n;i++){X[i]=l0+i*h;if(i>0)t[i]=t[i-1]+h/6*(f(X[i-1])+4*f(X[i]-h/2)+f(X[i]));lt[i]=Math.log(t[i]);TT[i]=-Math.log(PHYS.tempOfA(Math.exp(X[i]),me));}
  const fd=(A,v)=>{let lo=0,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;if(A[m]<=v)lo=m;else hi=m;}return lo;},ip=(A,B,v)=>{const i=fd(A,v);return B[i]+(B[i+1]-B[i])*(v-A[i])/(A[i+1]-A[i]);};
  r={n,t,lna:u=>{const v=Math.log(u);return v<lt[0]?l0+0.5*(v-lt[0]):ip(lt,X,v);},tOf:u=>u<l0?t[0]*Math.exp(2*(u-l0)):Math.exp(ip(X,lt,u)),aOfT:T=>T<2e7?2.7255/T:Math.exp(ip(TT,X,-Math.log(T))),TT:u=>u<=l0?Math.exp(-TT[0]+l0-u):Math.exp(-ip(X,TT,u))};
  if(_elC.size>60)_elC.clear();_elC.set(key,r);return r;}
/* 우주배경복사(광자)의 온도 (K) */
function photonT(lna,me){return lna>-16.2?2.7255*Math.exp(-lna):earlyTab(me||1).TT(lna);}
const _rcC=new Map();
function recombOf(k,f){const key=k.map(x=>(+x).toPrecision(6)).join('|');if(_rcC.has(key))return _rcC.get(key);let r=null;try{r=f();r={zStar:r.zStar,xFrozen:r.xFrozen};}catch(e){}if(_rcC.size>400)_rcC.clear();_rcC.set(key,r);return r;}
function buildCosmo(L){
  /* 물질 = 바리온 + 차가운 암흑물질 + 오늘날 느려진 중성미자. 복사 = 광자 + 중성미자(무거워지면서 물질처럼 변하는 과정까지) */
  const G=L.G,mnu=L.mnu!=null?L.mnu:0.06,me=L.me||1,rad=L.rad||1,DN=PHYS.densities(H100P,mnu),Ob=OB0*L.bary,Odm=L.dmOn?(ODM0-ONU0)*L.dm:0,Onu=nuOmega(mnu),Om=Math.max(Ob+Odm+Onu,1e-6),Or=OR0*rad,OL=L.deOn?OL0*L.de:0,w=L.deOn?L.w:-1;
  const Oc=Math.max(Ob+Odm,1e-7),oxr=(rad-1)*OR0,kny=0.3173*DN.y0,nuS=a=>{const u=kny*a;return u<1e-4?0:u>1e5?1:(p=>p/(1+p))(Math.pow(u,1.83));},nuR=a=>{const u=kny*a;return DN.onr*(u<1e-4?1:u>1e5?u:Math.pow(1+Math.pow(u,1.83),1/1.83));}; /* 중성미자 밀도 × a⁴ */
  const rr4=a=>Math.max(DN.og+oxr+nuR(a),0);
  const Ok=L.k||0; // 공간 곡률 밀도 Ωk (음수 = 닫힌 우주/양의 곡률, 양수 = 열린 우주/음의 곡률). 관측값은 거의 0(평탄)
  const rDE=a=>OL===0?0:OL*Math.pow(a,-3*(1+w));
  const acc=a=>H0*H0*a*(-G*((DN.og+oxr+nuR(a)*(1-0.5*nuS(a)))/(a*a*a*a)+0.5*Oc/(a*a*a))-0.5*(1+3*w)*rDE(a));
  const H2=a=>H0*H0*(G*(rr4(a)/(a*a*a*a)+Oc/(a*a*a))+rDE(a)+Ok/(a*a));
  // 1단계: 팽창 가지를 1계 프리드만 방정식으로 적분 (2계식은 평탄성 문제로 수치 불안정)
  const Hof=a=>Math.sqrt(Math.max(H2(a),0));
  /* a < 10⁻⁷ (약 2천만 K 위): 입자들의 상대론적 자유도 g*(T)를 따라가며 적분 (표준 모형, 격자 QCD 표) */
  const EL=earlyTab(me),eK=1/(H0*Math.sqrt(G*Or));
  let a=1e-7,t=EL.t[EL.n]*eK;
  let Ts=[],As=[],Hs=[];let crunch=null,rip=null,turn=null,accelT=null,deDomT=null,n=0;
  const da=a=>a*Hof(a);
  while(n<300000){
    const H=Hof(a);Ts.push(t);As.push(Math.log(a));Hs.push(H);n++;
    if(accelT===null&&acc(a)>0&&a>1e-3)accelT=t;
    if(deDomT===null&&OL>0&&rDE(a)>G*Om/(a*a*a)&&a>1e-3)deDomT=t;
    if(w<-1&&OL>0&&H>2e3&&rDE(a)>G*(Om/(a*a*a)+Or/(a*a*a*a))){rip=t+2/(3*Math.abs(1+w)*H);break;}
    if(Math.log(a)>60||t>1e13)break;
    let dt=0.004/Math.max(H,1e-40);
    // 전환점 근처 검사
    const aN=a*Math.exp(0.004);
    const sc=H0*H0*(G*(Or/(a*a*a*a)+Om/(a*a*a))+Math.abs(rDE(a))+Math.abs(Ok)/(a*a));
    if(H2(aN)<=0||H2(a)<1e-7*sc){
      let lo=a,hi=aN;if(H2(aN)>0){hi=a*2;while(H2(hi)>0&&hi<1e30)hi*=2;}
      for(let i=0;i<80;i++){const m=0.5*(lo+hi);if(H2(m)>0)lo=m;else hi=m;}
      const amax=lo,aa=Math.abs(acc(amax))||1e-12;const rem=Math.sqrt(2*Math.max(amax-a,0)/aa);
      turn=t+rem;Ts.push(turn);As.push(Math.log(amax));Hs.push(0);break;}
    const k1=da(a),k2=da(a+0.5*dt*k1),k3=da(a+0.5*dt*k2),k4=da(a+dt*k3);
    a+=dt/6*(k1+2*k2+2*k3+k4);t+=dt;
  }
  if(turn!==null){const m=Ts.length;for(let i=m-2;i>=0;i--){Ts.push(2*turn-Ts[i]);As.push(As[i]);Hs.push(-Hs[i]);}crunch=2*turn-Ts[0];}
  // 2단계: 선형 성장 인자 D (D'' + 2H D' = 1.5 G Ωm H0² a⁻³ D)
  const aEq=Or/Om,Ds=new Array(Ts.length);{let D=Math.exp(As[0])+2/3*aEq,Dd=Math.exp(As[0])*Hs[0];Ds[0]=D; /* 복사 우세기의 해 D = a + (2/3)a_eq (메사로시 1974) */
    for(let i=1;i<Ts.length;i++){const dt=Ts[i]-Ts[i-1];const a0=Math.exp(As[i-1]),a1=Math.exp(As[i]),H0_=Hs[i-1],H1=Hs[i];
      const sub=4;for(let j=0;j<sub;j++){const q=(j+0.5)/sub,aa=a0+(a1-a0)*q,HH_=H0_+(H1-H0_)*q,h=dt/sub;
        const ddd=-2*HH_*Dd+1.5*G*Om*H0*H0/(aa*aa*aa)*D; /* 큰 규모에서는 중성미자도 함께 뭉침. 작은 규모의 억제는 파워 스펙트럼 σ(M)에서 질량별로 처리 */Dd+=ddd*h;D+=Dd*h;if(D>1e30){D=1e30;Dd=0;}}
      Ds[i]=D;}}
  const N=Ts.length,T=Float64Array.from(Ts),A=Float64Array.from(As),HH=Float64Array.from(Hs),DD=Float64Array.from(Ds);
  const tEnd=T[N-1],Aend=A[N-1],Hend=HH[N-1];
  const expo=!crunch&&!rip&&OL>0&&w===-1&&Hend>0,p=Hend*tEnd;
  let turnIdx=N;for(let i=0;i<N;i++)if(HH[i]<0){turnIdx=i;break;}
  function bs(t){let lo=0,hi=N-1;while(hi-lo>1){const m=(lo+hi)>>1;if(T[m]<=t)lo=m;else hi=m;}return lo;}
  function it(arr,t){const i=bs(t);const q=(t-T[i])/(T[i+1]-T[i]);return arr[i]+(arr[i+1]-arr[i])*q;}
  function lnaOfT(t){if(t<=0)return -80;if(t<=T[0])return EL.lna(t/eK);if(t<tEnd)return it(A,t);if(crunch||rip)return Aend;return expo?Aend+Hend*(t-tEnd):Aend+p*Math.log(t/tEnd);}
  function HofT(t){if(t<=T[0])return 1/(2*Math.max(t,1e-60));if(t<tEnd)return it(HH,t);if(crunch||rip)return Hend;return expo?Hend:p/t;}
  function DofT(t){if(t<=T[0])return Math.exp(lnaOfT(t))+2/3*aEq;if(t<tEnd)return it(DD,t);return DD[N-1];}
  function tOfA(aa){const u=Math.log(aa);if(u<=A[0])return EL.tOf(u)*eK;const top=turnIdx-1;
    if(u>A[top]){if(turnIdx<N)return null;return expo?tEnd+(u-Aend)/Hend:tEnd*Math.exp((u-Aend)/p);}
    let lo=0,hi=top;while(hi-lo>1){const m=(lo+hi)>>1;if(A[m]<=u)lo=m;else hi=m;}const q=(u-A[lo])/(A[hi]-A[lo]||1);return T[lo]+(T[hi]-T[lo])*q;}
  function tOfAContract(aa){if(turnIdx>=N)return null;const u=Math.log(aa);for(let i=turnIdx;i<N;i++)if(A[i]<=u)return T[i];return null;}
  const T0=tOfA(1);const BB=bbnAll(L),Yp=bbnYp(L);
  /* 재결합: 3준위 원자 방정식을 직접 풀어 빛이 마지막으로 산란한 순간(광학적 깊이 1)을 찾음 */
  let zr=null,xFz=null;{const q=recombOf([Ob,Odm,mnu,G,rad,OL,w,Ok,Yp,L.alpha,me],()=>PHYS.recomb({Hs:z=>Math.max(Hof(1/(1+z)),1e-9)/3.15576e16,Yp:Math.min(Yp,0.9),obh2:Math.max(Ob,1e-6)*H100P*H100P,al:L.alpha,me}));if(q){zr=q.zStar;xFz=q.xFrozen;}}
  if(!(zr>1))zr=1090*L.alpha*L.alpha*me;const aRec=1/(1+zr);
  const Rc=Ok!==0?299792.458/(H0*977.79)/Math.sqrt(Math.abs(Ok)):Infinity; // 곡률 반지름 (Mpc)
  const tOfTemp=T=>tOfA(EL.aOfT(T)); /* 온도(K) → 시각 */
  return{Yp,BB,xFz,Onu,fnu:Onu/Math.max(Om,1e-9),aEq,tEq:tOfA(aEq),tOfTemp,law:L,rec4:rr4,Rc,G,Ob,Odm,Om,Or,OL,w,Ok,N,T,A,HH,DD,tEnd,crunch,rip,turn,accelT,deDomT,T0,aRec,tRec:tOfA(aRec),lnaOfT,HofT,DofT,tOfA,tOfAContract,
    tFinal:crunch||rip||T_MAX,amax:Math.exp(A[Math.min(turnIdx,N)-1])};
}
let COS=buildCosmo(LAW_DEF);
const DSTD=COS.DofT(COS.T0);COS.Dstd=DSTD;const COS0=COS;
let T0=COS.T0,T_END=COS.tFinal;
/* 우주 전체의 별 형성률 밀도와 재이온화의 역사 (PHYS.cosmicSF): 헤일로 질량 함수 × 헤일로 성장률 × 별 형성 효율 → 전리 광자 → 전리된 부피 비율 */
const ION=1.39e28*Math.pow(10,25.5)*0.026; /* 별 1 M☉/년이 은하 밖으로 내보내는 전리 광자 (1/초): 자외선 밝기(Madau & Dickinson 2014) × 광자 생산 효율 log ξ = 25.5 × 탈출률 2.6% (둘 다 6 < z < 9 은하의 JWST 측정: Papovich 외 2025). 재이온화의 시기나 광학적 깊이에는 맞추지 않음 */
function reionOf(C){if(C.reion)return C.reion;const L=C.law,K=starK(L),rows=[],ts=[];
  const t0=C.tOfA(1/36),t1=C.T0||Math.min(C.tFinal,1e4);
  if(t0!=null&&t0<t1){const l0=Math.log(t0),n=150;for(let i=0;i<=n;i++){const t=Math.exp(l0+(Math.log(t1)-l0)*i/n);if(C.turn!=null&&t>C.turn)break;ts.push(t);rows.push({t,z:Math.max(Math.exp(-C.lnaOfT(t))-1,-0.9),D:Math.max(C.DofT(t)*L.Q,1e-9),H:C.HofT(t),fg:PHYS.gasIn(sigC(C,L).lp.lag,C.DofT(t))});}}
  const sg=sigC(C,L),lm=clamp(7.7+Math.log10(Math.pow(L.G,-1.5)*Math.pow(L.alpha,3)*Math.pow(L.me||1,1.5)*Math.pow(L.mp||1,-1.5)),5.5,14),nH=11.2238*Math.max(C.Ob,1e-7)*H100P*H100P*Math.max(1-C.Yp,1e-3);
  const eff=K.nofus?0:clamp(K.fSF,0,1)*K.fGas;let o={rows:rows.map(r=>({t:r.t,z:r.z,sfr:0,Q:0})),tau:0};
  if(eff>0&&rows.length>2)try{o=PHYS.cosmicSF({sg,rhoM:sg.lp.rhoM,rows,fb:C.Ob/Math.max(C.Om,1e-9),nH,Yp:C.Yp,lmMin:lm,eff,A3:ION*imfR(L),G:L.G,al:L.alpha,me:L.me||1,fbk:imfR(L)});}catch(e){}
  const Q=o.rows.map(r=>r.Q),S1=o.rows.map(r=>r.sfr);let pk=1e-30;for(const v of S1)if(v>pk)pk=v;
  const at=(A,t)=>{const n=ts.length;if(!n||t<=ts[0])return 0;if(t>=ts[n-1])return A[n-1];return PHYS.interp(ts,A,t);};
  return C.reion={tau:o.tau,tRe:o.tRe,peak:pk,t1:ts.length?ts[ts.length-1]:0,xHI:t=>Math.max(0,1-at(Q,t)),sfr:t=>at(S1,t)};}
function xHI(t){return reionOf(COS).xHI(t);}

/* ---------------- 이름 ---------------- */
const SYL=[_t[2],_t[3],_t[4],_t[5],_t[6],_t[7],_t[8],_t[9],_t[10],_t[11],_t[12],_t[13],_t[14],_t[15],_t[16],_t[17],_t[18],_t[19],_t[20],_t[21],_t[22],_t[23],_t[24],_t[25],_t[26],_t[27],_t[28],_t[29],_t[30],_t[31],_t[32],_t[33],_t[34],_t[35],_t[36],_t[37],_t[38],_t[39],_t[40],_t[41],_t[42],_t[43],_t[44],_t[45],_t[46],_t[47],_t[48],_t[49],_t[50],_t[51]];
let usedNames=new Set();
function genName(n){const q=usedNames.size>1800?3:20;for(let k=0;k<60;k++){const m=n+(k>=q?1:0)+(k>=2*q?1:0);let s='';for(let i=0;i<m;i++)s+=pick(SYL);if(EN)s=s[0].toUpperCase()+s.slice(1);if(!usedNames.has(s)&&s!==_t[52]){usedNames.add(s);return s;}}{const s=pick(SYL)+pick(SYL)+pick(SYL)+pick(SYL)+pick(SYL);return EN?s[0].toUpperCase()+s.slice(1):s;}}
const pad=(n,k)=>String(n).padStart(k,'0');

class Heap{
  constructor(){this.a=[];}
  push(t,o){const a=this.a,e={t,o};a.push(e);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(a[p].t<=t)break;a[i]=a[p];i=p;}a[i]=e;}
  peekT(){return this.a.length?this.a[0].t:Infinity;}
  pop(){const a=this.a;if(!a.length)return null;const top=a[0],last=a.pop();if(a.length){let i=0;const n=a.length;for(;;){const l=2*i+1;if(l>=n)break;let c=l;if(l+1<n&&a[l+1].t<a[l].t)c=l+1;if(a[c].t>=last.t)break;a[i]=a[c];i=c;}a[i]=last;}return top;}
}

/* =====================================================================
   전역 상태
   ===================================================================== */
const BOX=500, MAXSTARS=6500, CELL=5, G_EFF=4.5e-15*14, SOFT=0.25;
const S={};
function resetState(seed){
  R=mulberry32(seed);usedNames.clear();
  w2Off();Object.assign(S,{w2:false,shadowSkill:false,seed,t:0,a:1e-15,lna:-34,z:1e15,H:0,D:0,zeff:1e9,galaxies:[],stars:[],nebulae:[],log:[],fresh:[],freshLogged:0,heap:new Heap(),
    eid:0,oid:0,stats:{sn:0,gmerge:0,born:0,gw:0,bhs:0},flags:{},cosmicIdx:0,mw:null,m31:null,lmc:null,gse:null,
    famous:{},selected:null,frameN:0,civs:[],rels:[],lawMods:[],firsts:{},godProt:null,godHold:[],godSaved:0,rec:{gal:{v:0},bh:{v:0},sfr:{v:0},ngal:{v:0},sbh:{v:0},bigStar:{v:0}},xHI:1,tReion:null,web:null,webOn:false,Dref:0,nHii:0,nGc:0,lastSFR:0,fb:0.157,real:true,exo:[],exoN:0,wmPlaced:false});
}
let QUIET=false; /* 바깥 은하의 지난 역사를 한꺼번에 따라갈 때는 사건을 알리지 않음 */
let MUTE=false; /* 이미 지난 때에 태어난 별을 지금까지 따라오게 하는 동안: 별은 똑같이 살고 죽지만 알리지 않음 */
function emit(cat,title,detail,t,ref,pri,minor){if(QUIET||MUTE)return{};
  const p=ref?posOf(ref):null;
  const e={id:++S.eid,cat,title,detail,t,ref:ref||null,pri:pri||1,minor:!!minor,wx:p?p[0]:null,wy:p?p[1]:null,gal:ref?(ref.kind==='gal'?ref:ref.g||null):null};
  if(S.w2){e.w2=true;if(e.gal)e.gal.lg=true;}S.fresh.push(e);if(S.firsts&&S.firsts[title]==null)S.firsts[title]=t;return e;
}
function hist(o,t,text){if(!o||!o.hist)return;const h={t,text};if(o.altered)h.alt=true;o.hist.push(h);if(o.hist.length>80)o.hist.splice(6,1);}
function sched(t,f){if(QUIET)return;S.heap.push(t,{k:'fn',f});}

/* =====================================================================
   항성 진화 (질량은 중력 법칙에 맞춘 '등가 질량' mq = M·G^1.5 로 계산)
   ===================================================================== */
/* 0.25 M☉ 아래의 완전 대류 별: 수소를 전부 섞어 태우므로 수명이 매우 김 (Laughlin, Bodenheimer & Adams 1997) */
const TLB=[[0.08,12000],[0.1,6000],[0.2,1200],[0.25,690],[0.35,270]];
function tLow(M){for(let i=0;i<TLB.length-1;i++)if(M<TLB[i+1][0]||i===TLB.length-2){const f=Math.log(Math.max(M,0.08)/TLB[i][0])/Math.log(TLB[i+1][0]/TLB[i][0]);return Math.exp(Math.log(TLB[i][1])+f*Math.log(TLB[i+1][1]/TLB[i][1]));}}
/* 호킹 증발 시간 = T_HAWK·(M/M☉)³ (Gyr). 천체 블랙홀은 온도가 중성미자 질량보다 훨씬 낮아 광자와 중력자만 내보냄 (Page 1976의 복사율) */
const T_HAWK=1.16e58;
const MBLUE=0.25,Z0=ZSUN;
/* 별 하나의 진화 경로 (PHYS.track: SSE/COSMIC 계산표). 0.35 M☉ 아래에서는 수명을 완전 대류 별 모형으로 부드럽게 이어 붙임 */
function trk(M,Z){const T=PHYS.track(clamp(M,0.1,150),Z);let k=1;if(M<0.35){const q=clamp((0.35-M)/0.1,0,1),w=q*q*(3-2*q);k=Math.exp(w*Math.log(tLow(M)/T.tm));}else if(M>150)k=Math.pow(150/M,0.2);
  if(k!==1){T.tm*=k;for(let j=0;j<5;j++)T.d[j]*=k;}
  T.dL=M<0.1?6*Math.log10(M/0.1):M>150?Math.log10(M/150):0;T.dR=M<0.1?0.8*Math.log10(M/0.1):M>150?0.5*Math.log10(M/150):0;return T;}
const _tkO=[0,0,0];
function tkEnd(T,j,p){PHYS.trackAt(T,j,p,_tkO);return{L:Math.pow(10,_tkO[0]+T.dL),R:Math.pow(10,_tkO[1]+T.dR)};}
/* 주계열 + 거성 단계까지 핵융합으로 빛나는 전체 기간 */
function tLife(M){if(M<=0.08)return 12000;const T=trk(M,Z0);return M<MBLUE?1.05*T.tm:T.d[0]+T.d[1]+T.d[2]+T.d[3]+T.d[4];}
let _lm1=null;
function Lms(M){const f=m=>tkEnd(trk(m,Z0),0,0.45).L;if(_lm1==null)_lm1=f(1);return f(Math.max(M,0.08))/_lm1;}
const teff=(L,Rr)=>5772*Math.pow(Math.max(L,1e-30)/(Rr*Rr),0.25);
const radius=(L,T)=>Math.sqrt(Math.max(L,1e-30))/Math.pow(T/5772,2);

function stagesFor(M,Z,stripped){
  const st=[],pop3=Z<1e-6,lowZ=Z<0.3*ZSUN;let fate=null,tk=null,massive=false;const F=SK.TK;
  if(SK.nofus){ /* 핵융합 없는 우주: 수축열로만 빛나는 실패한 별. 순수 수소(μₑ=1)의 찬드라세카르 한계 5.83 M☉를 넘으면 축퇴압으로 버티지 못하고 블랙홀로 직접 붕괴 */
    if(M>=5.83){st.push(['bd',2e-4],['bh',Infinity]);fate={sn:'fail',rem:'bh',mr:0.9*M,nofus:true};}else st.push(['bd',Infinity]);}
  else if(M<0.08){st.push(['bd',Infinity]);}
  else if(M<MBLUE){tk=trk(M,Z);const tm=tk.tm*F;st.push(['ms',tm],['blue',0.05*tm],['wd',Infinity]);}
  else if(pop3&&M>=8){const tt=PHYS.pop3(M).t*F;st.push(['ms',0.9*tt],['bsg',0.1*tt]); /* 금속이 없는 첫 별 (Schaerer 2002) · 최후는 Heger & Woosley 2002 */
    if(M<25)fate={sn:'II',rem:'ns',mr:1.35};else if(M<40)fate={sn:'II',rem:'bh',mr:0.3*M};
    else if(M<140)fate={sn:'fail',rem:'bh',mr:0.45*M};else if(M<260)fate={sn:'PISN',rem:'none'};else fate={sn:'fail',rem:'bh',mr:0.9*M};massive=true;}
  else{tk=trk(M,Z);const e=tk.d.map(x=>x*F);massive=tk.ty>=3;st.push(['ms',e[0]]);
    if(!massive){st.push(['sg',e[1]]);if(tk.ty!==2&&e[2]>0)st.push(['rgb',e[2]]);if(tk.ty!==0)st.push(['hb',e[3]],['agb',e[4]],['pn',3e-5]);st.push(['wd',Infinity]);}
    else{st.push([M>=50?'lbv':'bsg',e[1]]);const rsg=e[2]>0,wr=e[3]>0;
      if(rsg)st.push([stripped?'strip':'rsg',e[2]]);if(wr)st.push(['wr',e[3]]);
      const o=[0,0,0];PHYS.trackAt(tk,wr?3:rsg?2:1,1,o);const mf=M*o[2]; /* 폭발 직전에 남은 질량 */
      if(tk.rem===5)fate={sn:'PISN',rem:'none'};
      else if(tk.rem===4){const mr=tk.mr*(M>150?M/150:1);fate=lowZ&&wr&&rnd()<0.12?{sn:'GRB',rem:'bh',mr}:mr>0.88*mf?{sn:'fail',rem:'bh',mr}:{sn:wr||stripped?'Ic':rsg&&o[2]<0.45?'II-L':'II-P',rem:'bh',mr};}
      else fate={sn:stripped?(rnd()<0.5?'IIb':M<16?'Ib':'Ic'):wr?'Ib':rsg?(rnd()<0.08?'IIn':o[2]<0.5?'II-L':'II-P'):'II',rem:'ns',mr:tk.mr<1.45?clamp(1.33+0.09*gauss(),1.17,1.7):tk.mr};}}
  if(massive){
    if(SK.pf>0&&fate.sn!=='fail'&&fate.sn!=='PISN'&&rnd()<SK.pf)fate={sn:'fail',rem:'bh',mr:fate.rem==='bh'&&fate.mr?Math.max(fate.mr,0.3*M):Math.max(3,0.3*M)};
    {const tov=LAW.tov||2.3; /* 톨먼–오펜하이머–볼코프 한계: 중성자 축퇴압이 버틸 수 있는 최대 질량 */
      if(fate.rem==='ns'&&fate.mr>tov)fate={sn:fate.sn,rem:'bh',mr:fate.mr,tov:true};
      else if(fate.rem==='bh'&&fate.mr&&fate.mr<tov&&!fate.nofus)fate={sn:fate.sn==='fail'?'II':fate.sn,rem:'ns',mr:fate.mr,tov:true};}
    st.push([fate.rem,Infinity]);
  }
  let a=0;const out=st.map(([k,d])=>{const o={k,a,b:a+d};a+=d;return o;});
  return{st:out,fate,tk};
}
/* Johnson & Li (2012, ApJ 751, 81): 지구형 행성이 생길 수 있는 최소 금속량 [Fe/H]crit ≃ −1.5 + log₁₀(r / 1 AU) */
function fehCrit(rAU){return(LAW.zc!=null?LAW.zc:-1.5)+Math.log10(Math.max(rAU,1e-3));}
/* 어려운 단계 모형 (Carter 1983 · Watson 2008 · Snyder-Beattie 외 2021)
   지적 생명까지 n개의 드문 단계를 차례로 거쳐야 하고, 각 단계는 평균 a년이 걸리는 무작위(지수 분포) 사건.
   → 완주 시간 T꜀ ~ 감마(얼랑) 분포 Γ(n, a). 행성의 거주 가능 기간 W 안에 끝나야 지적 생명이 생김: P = 1 − Σ_{k<n} e^(−W/a)(W/a)^k/k!
   W ≪ a 이면 P ≈ (W/a)ⁿ/n! (Carter의 Tⁿ 법칙), 조건부 출현 시점 평균 = W·n/(n+1).
   a는 지구 조건(W⊕ = 5 Gyr: 생물권 약 5.5 Gyr − 쉬운 단계 0.5 Gyr)에서 P = fᵢ 가 되도록 정함. W = 주계열 수명의 55% − 0.5 Gyr */
const W_EARTH=5.0,HS_EASY=0.5;
/* 별이 늙으며 밝아져 폭주 온실 한계(지금 지구 햇빛의 1.107배)를 넘을 때까지의 시간. x = 거리 ÷ (주계열 중간 밝기로 잰 지구 자리). 지구(x=1)는 주계열 수명의 55% */
function habTau(s,x){return clamp(0.55+1.9*((x||1)-1),0.3,1)*s.st[0].b;}
function erlCdf(n,x){let t=Math.exp(-x),sum=t;for(let k=1;k<n;k++){t*=x/k;sum+=t;}return 1-sum;}
const HS_A={};
function hsA(n,fi){const key=n+'|'+fi;if(HS_A[key])return HS_A[key];let lo=1e-6,hi=1e6;fi=clamp(fi,1e-15,1-1e-12);
  for(let i=0;i<200;i++){const m=Math.sqrt(lo*hi);if(erlCdf(n,m)<fi)lo=m;else hi=m;} /* erlCdf(n, W⊕/a) = fᵢ 를 만족하는 x = W⊕/a */
  return HS_A[key]=W_EARTH/Math.sqrt(lo*hi);}
/* 백색왜성 반지름 (R☉): 축퇴압과 중력의 균형, 찬드라세카르 한계에 가까울수록 작아짐 (Nauenberg 1972) */
const rwdOf=(m,gm,G)=>PHYS.wdR(Math.max(m*gm,0.05),1.44)/G/(LAW.me||1);
/* 진화 경로에서 대표값(밝기·반지름·온도·백색왜성 질량)을 정함. L0·R0 = 주계열 중간 무렵, 태양이면 지금의 태양과 거의 같음 */
/* 태양: 표준 태양 모형의 시간표(Schröder & Smith 2008)에 맞춤 → 100억 년에 중심 수소 소진, 121.7억 년에 적색거성 끝(약 256 R☉, 2600 K), 123억 년에 점근거성 끝 */
function sunTrack(sf){const T=sf.tk,d=[10,1.4,0.77,0.11,0.02];T.d=d;T.tm=10;const o=PHYS.SG.off[2],n=PHYS.SG.NP[2],a=Math.log10(40),b=T.LR[o+n-1];for(let i=0;i<n;i++)T.LR[o+i]+=Math.log10(256/Math.pow(10,b))*clamp((T.LR[o+i]-a)/(b-a),0,1);
  let t=0;const m={ms:0,sg:1,rgb:2,hb:3,agb:4};for(const x of sf.st){const w=m[x.k]!=null?d[m[x.k]]:x.b-x.a;x.a=t;x.b=t+w;t+=w;}}
/* 산둘리크 −69° 202: 폭발 약 2만 년 전에 다시 청색초거성이 되었음 (세 겹 고리의 나이). 초신성 1987A의 폭발 전 관측 사진에서 확인된 유일한 청색 별 */
function blueEnd(sf){const i=sf.st.findIndex(x=>x.k==='rsg');if(i<0)return;const r=sf.st[i],e=r.b;r.b=e-2e-5;sf.st.splice(i+1,0,{k:'bsg',a:e-2e-5,b:e});}
function setupStar(s,mq,Z,tk){const K=SK.LK;s.tk=tk;s.LK=K;s.p3=null;
  if(tk){const a=tkEnd(tk,0,0),m=tkEnd(tk,0,mq>=0.5&&mq<8?0.45:0),e=tkEnd(tk,0,1),x=j=>tk.d[j]>0?tkEnd(tk,j,1):null,k2=Math.sqrt(K),r2=x(2),r4=x(4),r3=tk.d[3]>0?tkEnd(tk,3,0):null;
    s.L0=m.L*K;s.R0=m.R;s.T0=teff(a.L*K,a.R);s.Le=e.L*K;s.Re=e.R;s.Te=teff(s.Le,s.Re);
    s.Ltip=r2?r2.L*K:s.Le;s.Lhb=r3?r3.L*K:s.Ltip;s.Lagb=r4?r4.L*K:s.Ltip;s.Rtip=r2&&mq>=MBLUE?r2.R*k2:0;s.Ragb=r4?r4.R*k2:0;}
  else if(s.pop==='III'&&mq>=8){const p=s.p3=PHYS.pop3(mq);s.L0=p.L*K;s.R0=radius(p.L,p.T);s.T0=teff(s.L0,s.R0);s.Le=s.L0*1.3;s.Re=s.R0*1.4;s.Te=teff(s.Le,s.Re);s.Ltip=s.Lhb=s.Lagb=s.Le;s.Rtip=s.Ragb=0;}
  else{const L=1e-4,R=0.1;s.L0=s.Le=L;s.R0=s.Re=R;s.T0=s.Te=teff(L,R);s.Ltip=s.Lhb=s.Lagb=L;s.Rtip=s.Ragb=0;}
  /* 백색왜성: 0.9 M☉ 이상은 성단에서 잰 처음-나중 질량 관계(Cummings 외 2018), 그보다 가벼우면 진화 계산의 헬륨 핵 질량 */
  const w=clamp((mq-0.6)/0.3,0,1),mt=mq<MBLUE?0.98*mq:tk&&tk.ty<3?tk.mr:0.5;s.mwd=Math.min(mq<0.6?mt:mt+(Math.max(PHYS.ifmr(mq),mt)-mt)*w,1.37)/GM;
  s.wdCore=!tk||tk.rem===0||mq<MBLUE?_t[53]:tk.rem===2?_t[54]:_t[55];s.Rwd=rwdOf(s.mwd,GM,LAW.G);}
function makeStar(g,M,tb,o){
  o=o||{};
  const Z=o.Z!=null?o.Z:g.Z,mq=M*GM;
  const s={id:++S.oid,kind:'star',g,m0:M,mq,Z,tb,si:0,ver:0,hist:[],comp:null,dead:false,famous:!!o.famous,custom:!!o.custom,key:o.key||null,
    r:0,th:0,dir:g.spin||1,pop:Z<1e-6?'III':(Z<0.1*ZSUN?'II':'I'),stripped:!!o.stripped,idx:null,remT:0,mrem:0,evV:0,magnetar:false,P0:0,tau0:0,binA:0,binE:0,nebName:'',civHost:false,iv:null,deathT:null,_pl:undefined};
  s.name=o.name||(genName(2+(rnd()<0.4?1:0))+(S.w2?' (X-':' (S-')+pad(s.id%1e8,5)+')');
  const sf=stagesFor(mq,Z,s.stripped);if(o.key==='sun'&&sf.tk&&GM===1&&SK.TK===1)sunTrack(sf);if(o.key==='sk69')blueEnd(sf);s.st=sf.st;s.fate=o.fate?Object.assign({},sf.fate||{},o.fate):sf.fate;
  if(s.fate&&s.fate.mr&&!o.fate){s.fate=Object.assign({},s.fate);s.fate.mr/=GM;}
  if(o.fate&&s.fate.rem)s.st[s.st.length-1].k=s.fate.rem;
  setupStar(s,mq,Z,sf.tk);
  if(o.planets!==undefined)s.planets=o.planets;
  else s.planets=mq>0.08&&mq<3&&s.pop!=='III'&&Z>0?plPlan(s,o.ba||0):null;
  return s;
}
function addStar(s,t,why){if(QUIET)return;
  const g=s.g;if(s.m0>S.rec.bigStar.v)S.rec.bigStar={v:s.m0,name:s.name,t:s.tb,gal:g.name};g.stars.add(s);s.idx=S.stars.length;S.stars.push(s);S.stats.born++;
  hist(s,s.tb,why||(_t[56]+g.name+(s.nebName?_t[57]+s.nebName:'')));
  if(s.planets&&s.kind==='star')hist(s,s.tb+1e-4,_t[58]+s.planets.n+_t[59]+(s.planets.giants?_t[60]+s.planets.giants+')':'')+(s.planets.hz?_t[61]:''));
  const st=s.st[0];if(isFinite(st.b))S.heap.push(s.tb+st.b,{k:'st',s,v:s.ver});
  considerCiv(s);
}
function removeStar(s){
  if(s.idx==null)return;const last=S.stars.pop();if(last!==s){S.stars[s.idx]=last;last.idx=s.idx;}s.idx=null;
  if(s.g)s.g.stars.delete(s);
}
function destroyStar(s,t,why){
  if(s.dead)return;s.lastPos=posOf(s);s.dead=true;s.deathT=t;s.prevKind=s.kind;s.kind='gone';s.goneWhy=why;s.ver++;hist(s,t,why);
  const c=s.comp;if(c&&!c.dead){c.comp=null;}
  removeStar(s);
}
function stageKey(s){return s.kind==='star'?s.st[s.si].k:s.kind;}

const SPC=[['O',52000,30000],['B',30000,10000],['A',10000,7300],['F',7300,5950],['G',5950,5300],['K',5300,3900],['M',3900,2300],['L',2300,1300],['T',1300,550],['Y',550,200]];
function specOf(T){
  if(T>=52000)return['O',2];
  for(const c of SPC)if(T>=c[2]){const f=Math.log(c[1]/T)/Math.log(c[1]/c[2]);let sub=Math.min(9,Math.floor(f*10));if(c[0]==='O')sub=Math.min(9,2+Math.floor(f*8));return[c[0],sub];}
  return['Y',9];
}
function lumClassOf(L){return L>2e5?'Ia':L>4e4?'Iab':'Ib';}
function nsPeriod(s,t){const tau=Math.max(t-s.remT,0);if(s.mspAt&&t>=s.mspAt)return s.mspP*Math.sqrt(1+(t-s.mspAt)/2);return s.P0*Math.sqrt(1+tau/s.tau0);}
const pdFactor=t=>LAW.pdOn?Math.exp(-t/(Math.pow(10,LAW.pdLog)/1e9)):1;

/* 백색왜성의 냉각: 몬트리올 진화 계산(Bédard 외 2020, 두꺼운 수소층·탄소–산소 핵)의 표. 행 = 질량 0.2~1.3 M☉(0.1 간격), 열 = log₁₀(나이/백만 년) −1부터 0.17 간격, 값 = log₁₀(L/L☉).
   무거울수록 열용량과 크기가 달라 처음엔 천천히, 속이 굳은 뒤에는 훨씬 빨리 식음. 표가 끝나는 약 126억 년 뒤로는 수정 메스텔 식의 기울기로 이어 감 */
const WDT=[[-1.11,-1.14,-1.18,-1.21,-1.25,-1.36,-1.47,-1.58,-1.68,-1.77,-1.86,-1.94,-2.01,-2.08,-2.15,-2.21,-2.27,-2.34,-2.43,-2.53,-2.67,-2.84,-3.05,-3.29,-3.55,-3.73,-3.99,-4.37,-4.73,-5.08,-5.6],[-0.38,-0.41,-0.44,-0.52,-0.61,-0.7,-0.79,-0.88,-0.96,-1.03,-1.11,-1.19,-1.28,-1.37,-1.47,-1.58,-1.71,-1.86,-2.02,-2.2,-2.41,-2.64,-2.89,-3.16,-3.45,-3.71,-3.87,-4.14,-4.42,-4.9,-5.52],[0.22,0.18,0.1,0.03,-0.05,-0.13,-0.21,-0.29,-0.38,-0.49,-0.61,-0.75,-0.9,-1.08,-1.25,-1.43,-1.6,-1.77,-1.95,-2.14,-2.35,-2.58,-2.84,-3.11,-3.39,-3.68,-3.86,-4.01,-4.2,-4.68,-5.45],[0.87,0.8,0.72,0.64,0.54,0.44,0.32,0.17,-0.0,-0.2,-0.42,-0.65,-0.87,-1.08,-1.27,-1.43,-1.59,-1.74,-1.9,-2.09,-2.3,-2.53,-2.78,-3.06,-3.33,-3.61,-3.85,-3.96,-4.08,-4.42,-5.3],[1.5,1.41,1.31,1.18,1.01,0.81,0.58,0.33,0.06,-0.22,-0.49,-0.73,-0.94,-1.12,-1.28,-1.41,-1.54,-1.68,-1.84,-2.03,-2.24,-2.48,-2.73,-3.0,-3.27,-3.53,-3.79,-3.93,-4.03,-4.25,-5.11],[1.66,1.55,1.4,1.21,0.98,0.72,0.45,0.16,-0.12,-0.38,-0.62,-0.82,-0.99,-1.12,-1.24,-1.36,-1.48,-1.62,-1.78,-1.97,-2.18,-2.42,-2.68,-2.94,-3.2,-3.46,-3.67,-3.87,-4.02,-4.19,-4.96],[1.5,1.36,1.19,0.98,0.74,0.48,0.21,-0.05,-0.3,-0.52,-0.7,-0.85,-0.97,-1.08,-1.18,-1.28,-1.4,-1.54,-1.71,-1.91,-2.13,-2.37,-2.62,-2.88,-3.13,-3.37,-3.56,-3.78,-4.03,-4.2,-5.02],[1.21,1.07,0.91,0.71,0.49,0.25,0.01,-0.22,-0.42,-0.59,-0.72,-0.83,-0.92,-1.0,-1.09,-1.19,-1.32,-1.46,-1.64,-1.85,-2.07,-2.31,-2.56,-2.81,-3.06,-3.25,-3.47,-3.73,-4.04,-4.24,-5.44],[1.04,0.9,0.73,0.53,0.31,0.08,-0.13,-0.32,-0.47,-0.59,-0.68,-0.76,-0.83,-0.91,-1.0,-1.1,-1.23,-1.39,-1.57,-1.78,-2.01,-2.25,-2.5,-2.75,-2.95,-3.16,-3.41,-3.72,-4.08,-4.33,-6.66],[0.85,0.7,0.52,0.33,0.13,-0.06,-0.23,-0.36,-0.46,-0.54,-0.6,-0.66,-0.72,-0.8,-0.89,-1.0,-1.14,-1.31,-1.5,-1.72,-1.95,-2.19,-2.44,-2.65,-2.85,-3.1,-3.4,-3.77,-4.2,-4.52,-7.21],[0.66,0.51,0.34,0.17,-0.0,-0.14,-0.25,-0.33,-0.39,-0.44,-0.49,-0.54,-0.6,-0.67,-0.77,-0.9,-1.05,-1.23,-1.42,-1.64,-1.88,-2.12,-2.33,-2.54,-2.79,-3.1,-3.49,-3.95,-4.44,-6.92,-8.02],[0.48,0.34,0.2,0.06,-0.05,-0.13,-0.19,-0.22,-0.26,-0.29,-0.33,-0.37,-0.44,-0.52,-0.63,-0.76,-0.93,-1.12,-1.33,-1.56,-1.79,-1.99,-2.22,-2.51,-2.87,-3.33,-3.91,-4.57,-7.02,-8.12,-9.22]];
function wdL(M,tau){const m=clamp(M*10-2,0,10.999),i=Math.floor(m),f=m-i,x=Math.max(0,(Math.log10(Math.max(tau*1000,0.1))+1)/0.17),
  at=r=>{if(x>=30)return r[30]-6.48*0.17*(x-30);const k=Math.floor(x);return r[k]+(r[k+1]-r[k])*(x-k);};return Math.pow(10,at(WDT[i])*(1-f)+at(WDT[i+1])*f);}
function starProps(s,t){
  const age=Math.max(0,t-s.tb),M=s.mq;
  let L=0,T=0,Rr=1,Mc=M,lum='V',k=stageKey(s),p=0,note='',actual=false;
  if(s.kind==='star'){const st=s.st[s.si];const span=st.b-st.a;p=isFinite(span)&&span>0?clamp((age-st.a)/span,0,1):0;}
  const tp=j=>{PHYS.trackAt(s.tk,j,p,_tkO);L=Math.pow(10,_tkO[0]+s.tk.dL)*s.LK;Rr=Math.pow(10,_tkO[1]+s.tk.dR)*(j>0?Math.sqrt(s.LK):1);Mc=M*_tkO[2];};
  switch(k){
    case 'bd':{const tau=Math.max(age,0.002);L=Math.min(0.01,1e-4*Math.pow(M/0.05,2.6)*Math.pow(tau,-1.3));Rr=0.1;T=teff(L,Rr);break;}
    case 'ms':{if(s.tk){tp(0);T=teff(L,Rr);}else{L=s.L0*(1+0.3*p);T=s.p3?s.p3.T*Math.pow(s.LK,0.25)*(1-0.12*p):teff(L,s.R0);Rr=radius(L,T);}break;}
    case 'blue':{L=s.Le*(1+3*p);T=lerp(s.Te,8500,p);Rr=radius(L,T);break;}
    case 'sg':{tp(1);T=teff(L,Rr);lum=M<2.2?'IV':'III';break;}
    case 'rgb':{tp(2);T=teff(L,Rr);lum='III';break;}
    case 'hb':{tp(3);T=teff(L,Rr);if(M<1.8)note=T>7600?'bhb':'clump';else if(M>=3.2&&T>4900&&T<6900)note='ceph';lum=L>2e4?'Ib':L>2500?'II':'III';break;}
    case 'agb':{tp(4);T=teff(L,Rr);lum=L>2e4?'Ib':'II';
      if(M>=1.8&&M<=4&&p>0.7)note='carbon';else if(p>0.55)note='mira';break;}
    case 'pn':{/* 껍질을 잃은 중심핵: 밝기를 유지한 채 뜨거워지다가 수소가 다 타면 빠르게 어두워짐 */L=s.Lagb*(p<0.45?1:Math.pow(10,-1.6*(p-0.45)/0.55));T=p<0.45?lerp(12000,120000,p/0.45):lerp(120000,100000,(p-0.45)/0.55);Rr=radius(L,T);Mc=s.mwd*GM;break;}
    case 'bsg':{if(s.key==='sk69'&&s.si>2){tp(2);L=1.1e5;T=16000;Rr=radius(L,T);}else if(s.tk){tp(1);T=teff(L,Rr);}else{L=s.Le*(1+0.1*p);T=s.p3?s.p3.T*lerp(0.88,0.35,p):s.Te;Rr=radius(L,T);}lum=lumClassOf(L);break;}
    case 'rsg':{tp(2);T=Math.min(teff(L,Rr),4500+(p<0.1?(0.1-p)*2e4:0));Rr=radius(L,T);lum=lumClassOf(L);break;}
    case 'wr':{tp(3);T=clamp(teff(L,Rr)*0.65,3e4,1.6e5);Rr=radius(L,T);break;} /* 두꺼운 항성풍 때문에 눈에 보이는 표면은 별 자체보다 크고 차가움 (Crowther 2007) */
    case 'lbv':{tp(1);T=17000+7000*Math.sin(p*40);if(s.key==='eta'){L=4.6e6;T=25000;Mc=100;}Rr=radius(L,T);lum='Ia+';break;} /* 에타 카리나이는 관측값 (Hillier 외 2001; Mehner 외 2019) */
    case 'strip':{if(s.tk){tp(2);L*=0.5;}else L=s.Le*0.5;T=lerp(40000,90000,p);Rr=radius(L,T);Mc=M*0.3;break;}
    case 'wd':{const tau=Math.max(t-s.remT,1e-6);L=wdL(Mc=s.mwd*GM,tau);Rr=s.Rwd;T=teff(L,Rr);Mc=s.mwd*pdFactor(t);actual=true;break;}
    case 'ns':{const ty=Math.max(t-s.remT,1e-10)*1e9;T=clamp(ty<1e5?1e6*Math.pow(ty/1e5,-1/12):1e6*Math.pow(ty/1e5,-0.46),3,3e6);Rr=1.75e-5;L=Rr*Rr*Math.pow(T/5772,4);Mc=s.mrem*pdFactor(t);actual=true;break;} /* 약 10만 년까지는 중성미자로, 그 뒤로는 표면의 빛으로 식음 (Yakovlev & Pethick 2004) · 반지름 약 12 km (NICER) */
    case 'bh':{T=0;L=0;Mc=s.mrem;Rr=Mc*4.24e-6*LAW.G;actual=true;break;}
    case 'gone':{L=0;T=0;Mc=0;Rr=0;actual=true;break;}
  }
  if(!actual)Mc/=GM;
  return{L,T,R:Rr,M:Mc,lum,k,p,note,age};
}
const STAGE_KO={bd:_t[62],ms:_t[63],blue:_t[64],sg:_t[65],rgb:_t[66],hb:_t[67],agb:_t[68],pn:_t[69],bsg:_t[70],rsg:_t[71],wr:_t[72],lbv:_t[73],strip:_t[74],wd:_t[75],ns:_t[76],bh:_t[77],gone:_t[78],none:_t[78]};
function starType(s,t){
  const P=starProps(s,t),k=P.k;
  if(k==='gone')return{cat:_t[79],sub:s.goneWhy||'',cls:'',spec:'',P};
  if(k==='bh')return{cat:_t[77],sub:P.M>100?_t[80]:_t[81],cls:'',spec:'',P};
  if(k==='ns'){const per=nsPeriod(s,t);let sub;
    if(s.magnetar)sub=(t-s.remT)<1e-5?_t[82]:_t[83];else if(s.mspAt&&t>=s.mspAt)sub=_t[84];else sub=per<3?_t[85]:_t[86];
    return{cat:_t[87],sub:_t[88]+sub,cls:'',spec:'P = '+(per<1?(per*1000).toFixed(per<0.01?2:1)+' ms':per<1e6?per.toFixed(2)+' s':sci(per,2)+' s'),P};}
  if(k==='wd'){if(P.T<100)return{cat:_t[87],sub:_t[89],cls:'',spec:'',P};
    const idx=Math.max(1,Math.round(50400/P.T*10)/10);const typ=P.T<4500?'DC':s.wdCore===_t[53]?'DA':(s.dbType?'DB':'DA');
    return{cat:_t[87],sub:_t[90]+s.wdCore+_t[91],cls:typ,spec:typ==='DC'?_t[92]:typ+(idx>=10?Math.round(idx):idx.toFixed(1)),P};}
  const [c,sub]=specOf(P.T);
  if(k==='bd')return{cat:_t[93],sub:SK.nofus?_t[94]:_t[62],cls:c,spec:c+sub,P};
  if(k==='wr'){const wc=P.p>0.5;return{cat:_t[95],sub:_t[72],cls:'W',spec:(wc?'WC':'WN')+Math.max(2,9-Math.floor(P.p*7)),P};}
  if(k==='pn')return{cat:_t[95],sub:_t[69],cls:c,spec:c+sub+_t[96],P};
  let subKo=STAGE_KO[k];
  if(k==='ms'&&s.mq<0.5)subKo=_t[97];
  if(k==='hb')subKo=P.note==='ceph'?_t[98]:P.note==='bhb'?_t[99]:(s.mq<1.8?_t[100]:_t[101]);
  if(k==='agb')subKo=_t[68]+(P.note==='carbon'?_t[102]:P.note==='mira'?_t[103]:'');
  if(s.pop==='III')subKo+=_t[104];
  return{cat:_t[95],sub:subKo,cls:c,spec:c+sub+(k==='blue'?'':P.lum),P};
}
function starTypeStr(s,t){if(s.quark&&s.kind==='ns'&&!s.dead)return XL('쿼크별 (기묘 물질) · ','Quark star (strange matter) · ')+starTypeStr0(s,t);return starTypeStr0(s,t);}
function starTypeStr0(s,t){const ty=starType(s,t);if(!ty.cls)return ty.cat+' – '+ty.sub+(ty.spec?' ('+ty.spec+')':'');return ty.cat+' – '+ty.sub+', '+ty.cls+_t[105]+ty.spec+')';}

/* 단계 전환 */
function enterStage(s,te){
  if(s.dead)return;
  s.si++;const st=s.st[s.si];if(!st)return;s.ver++;
  const g=s.g,M=s.m0,nm=s.name;
  switch(st.k){
    case 'blue':hist(s,te,_t[106]);emit('evo',_t[107],nm,te,s,1,true);break;
    case 'sg':hist(s,te,_t[108]);emit('evo',_t[109],nm+' · '+M.toPrecision(3)+' M☉',te,s,1,true);break;
    case 'rgb':hist(s,te,_t[110]);if(s.planets)hist(s,te,_t[111]);emit('evo',_t[112],nm,te,s,1,true);onGiant(s,te);break;
    case 'hb':hist(s,te,s.mq<1.8?_t[113]:_t[114]+(s.mq>=3.5?_t[115]:''));break;
    case 'agb':hist(s,te,_t[116]+(s.mq>=1.8&&s.mq<=4?_t[117]:''));onGiant(s,te);break;
    case 'pn':hist(s,te,_t[118]);emit('death',_t[119],nm+_t[120],te,s,2);spawnNebula(g,'pn',s.r,s.th,te,3e-5,s);break;
    case 'wd':s.kind='wd';s.remT=te;s.mrem=s.mwd;hist(s,te,_t[121]+s.mwd.toFixed(2)+' M☉ '+s.wdCore+_t[122]);if(s.planets)hist(s,te,_t[123]);s.dbType=rnd()<0.2;emit('birth',_t[124],nm,te,s,1,true);onCompact(s,te);schedBlackDwarf(s);break;
    case 'bsg':hist(s,te,_t[125]);emit('evo',_t[126],nm,te,s,1,true);break;
    case 'rsg':hist(s,te,_t[127]);emit('evo',_t[128],nm,te,s,1,true);break;
    case 'wr':hist(s,te,_t[129]);emit('evo',_t[72],nm,te,s,1,true);break;
    case 'lbv':hist(s,te,_t[130]);emit('evo',_t[131],nm,te,s,1,true);break;
    case 'strip':hist(s,te,_t[132]);break;
    case 'ns':case 'bh':case 'none':collapse(s,te);break;
  }
  if(!s.dead&&isFinite(st.b))S.heap.push(s.tb+st.b,{k:'st',s,v:s.ver});
}
function schedBlackDwarf(s){let lo=1e-3,hi=1e9;const Lt=s.Rwd*s.Rwd*Math.pow(100/5772,4);for(let i=0;i<70;i++){const m=Math.sqrt(lo*hi);if(wdL(s.mwd*GM,m)>Lt)lo=m;else hi=m;}const tau=lo;const tt=s.remT+tau;if(tt<T_END)sched(tt,()=>{if(s.dead||s.kind!=='wd')return;hist(s,tt,_t[133]);emit('evo',_t[134],s.name,tt,s,1,true);});}
function schedEvap(s){if(!LAW.hawk||s.kind!=='bh')return;const ev=s.evV=(s.evV||0)+1;const m=s.mrem,gl=LAW.G*(s.ivG||1),tt=s.remT+T_HAWK*m*m*m*gl*gl;if(!(tt<T_END))return;
  sched(Math.max(tt,S.t),()=>{if(s.dead||s.kind!=='bh')return;if(s.mrem!==m||s.evV!==ev){if(s.evV===ev)schedEvap(s);return;}emit('bh',_t[135],s.name+' · '+(m<0.1?m.toExponential(1):m.toFixed(1))+_t[136],tt,s,3);destroyStar(s,tt,_t[137]);});}
const SN_KO={'IIb':EN?'Type IIb supernova (star that lost most of its hydrogen)':'IIb형 초신성 (수소 외피를 거의 잃은 별)','IIn':EN?'Type IIn supernova (blast inside dense gas)':'IIn형 초신성 (짙은 가스 속의 폭발)','II-P':_t[138],'II-L':_t[139],'II':_t[140],'Ib':_t[141],'Ic':_t[142]};
function collapse(s,te){
  if(s.fate&&s.fate.rem==='ns'&&s.fate.mr>(LAW.tov||2.3))s.fate=Object.assign({},s.fate,{rem:'bh',tov:true});
  const f=s.fate,M=s.m0,g=s.g,prev=STAGE_KO[s.st[s.si-1]?s.st[s.si-1].k:'ms'];
  const first=!S.flags.firstSN&&f.sn!=='fail';
  const remKo=f.rem==='ns'?_t[76]:f.rem==='bh'?_t[77]:_t[143];
  const mstr=M.toFixed(M<20?1:0)+' M☉';
  if(f.sn==='PISN'){
    emit('sn',_t[144],s.name+' ('+mstr+_t[145],te,s,4);
    S.stats.sn++;spawnNebula(g,'snr',s.r,s.th,te,1e-4,s);enrichFirst(g,te);destroyStar(s,te,_t[146]);return;}
  if(f.sn==='fail'){emit('bh',_t[147],s.name+' ('+mstr+') · '+(f.nofus?_t[148]:_t[149])+' → '+f.mr.toFixed(1)+_t[150],te,s,3);}
  else if(f.sn==='GRB'){emit('sn',_t[151],s.name+' ('+mstr+_t[152]+f.mr.toFixed(1)+' M☉',te,s,4);S.stats.sn++;}
  else{const nm=s.snName||(SN_KO[f.sn]||_t[153]);emit('sn',nm,s.name+' ('+mstr+' '+prev+_t[154]+remKo+' '+f.mr.toFixed(f.rem==='ns'?2:1)+' M☉'+(s.pop==='III'?_t[104]:''),te,s,s.famous?5:3);S.stats.sn++;}
  if(f.sn!=='fail')spawnNebula(g,'snr',s.r,s.th,te,s.nebLife||1e-4,s,s.nebName);
  if(first){S.flags.firstSN=true;emit('cosmo',_t[155],_t[156]+g.name,te,s,5);}
  if(f.sn!=='fail')enrichFirst(g,te);
  hist(s,te,(f.sn==='fail'?_t[157]:(s.snName||SN_KO[f.sn]||(f.sn==='GRB'?_t[158]:_t[153]))+_t[159])+' → '+remKo+_t[160]+f.mr.toFixed(f.rem==='ns'?2:1)+' M☉)');
  s.kind=f.rem;s.remT=te;s.mrem=f.mr;
  if(f.tov)hist(s,te,f.rem==='bh'?XL('남은 중심핵(','The leftover core (')+f.mr.toFixed(2)+XL(' M☉)이 톨먼–오펜하이머–볼코프 한계(',' M☉) exceeded the Tolman–Oppenheimer–Volkoff limit (')+(LAW.tov||2.3).toFixed(2)+XL(' M☉)를 넘어 중성자 축퇴압으로도 버티지 못하고 블랙홀이 됨',' M☉); not even neutron degeneracy pressure could hold it, so it became a black hole')
    :XL('TOV 한계(','The TOV limit (')+(LAW.tov||2.3).toFixed(2)+XL(' M☉)가 높아 중성자 축퇴압이 버텨, 블랙홀 대신 무거운 중성자별로 남음',' M☉) is high enough that neutron degeneracy pressure held, leaving a heavy neutron star instead of a black hole'));
  if(s.remName){s.origName=s.name;s.name=s.remName;}
  if(f.rem==='ns'){s.magnetar=rnd()<0.1;s.P0=s.magnetar?rr(0.5,2):rr(0.01,0.08);s.tau0=s.magnetar?1e-9:rr(3e-7,3e-6);if(s.key==='crab'){s.magnetar=false;s.P0=0.019;s.tau0=4.5e-7;}
    hist(s,te,s.magnetar?_t[161]:_t[162]+(s.P0*1000).toFixed(0)+_t[163]);if(LAW.qsOn&&exoU()<LAW.qs)quarkConvert(s,te);}
  else{S.stats.bhs++;if(!S.flags.firstBH){S.flags.firstBH=true;emit('cosmo',_t[164],s.name+' · '+g.name,te,s,4);}
    if(s.pop==='III'&&g.Mbh<=0){g.Mbh=f.mr;g.bhName=g.name+_t[165];hist(g,te,_t[166]+f.mr.toFixed(0)+_t[167]);}
    schedEvap(s);}
  onCompact(s,te);
}
function enrichFirst(g,te){g.enriched=true;if(g.Z<2e-6){g.Z=Math.max(g.Z,3e-6);hist(g,te,_t[168]);}}

/* 중력파로 궤도가 줄어 합쳐질 때까지의 시간 (Peters 1964) · G가 바뀌면 ∝ G⁻³ */
function gwTime(s,a,m1,m2,e){return Math.max(PHYS.peters(Math.max(a||1,1e-6),Math.max(m1,0.01),Math.max(m2,0.01),e||0)/Math.pow(LAW.G*(s.ivG||1),3),1e-9);}
/* 별이 잔해가 될 때 쌍성 궤도의 변화: 부푼 별이 동반성을 삼킬 만큼 가까우면 공통 외피 속에서 나선을 그리며 가까워지고(에너지 식, αλ = 0.5: Webbink 1984, Ivanova 외 2013),
   멀면 항성풍으로 질량을 잃은 만큼 넓어짐. 외피를 다 날리기 전에 두 별이 맞닿거나, 외피가 아직 대류층을 갖추지 못한 초거성(헤르츠슈프룽 간극)이면 하나로 합쳐짐 → true */
function orbitEvolve(s,c,te){if(!s.binA||s.famous||c.famous)return false;const a0=s.binA,M=s.m0,m2=c.kind==='star'?c.m0:(c.kind==='wd'?c.mwd:c.mrem),Mc=s.kind==='wd'?s.mwd:Math.max(s.mrem,0.3*M/(1+0.02*M)),q=M/Math.max(m2,0.01);
  const q23=Math.pow(q,2/3),RL=a0*0.49*q23/(0.6*q23+Math.log(1+Math.pow(q,1/3)))*215.03; /* 로슈 엽 반지름 (R☉, Eggleton 1983) */
  const Rm=Math.max(s.Rtip||0,s.Ragb||0,s.kind==='wd'?0:1.4*(s.Re||1)),r2=c.kind==='star'?(c.R0||0.1):c.kind==='wd'?c.Rwd:2e-5;let a=a0;
  if(Rm>RL){const Me=Math.max(M-Mc,0);
    if(q>3||s.kind==='wd'&&q>1.2){a=Mc*m2/(2*(M*Me/(0.5*RL)*215.03+M*m2/(2*a0)));
      const rc=s.kind==='wd'?0.12:0.25*Math.pow(Math.max(0.3*M,1),0.6);
      if(a<2.6*(rc+r2)/215.03||s.kind!=='wd'&&s.tk&&RL<tkEnd(s.tk,1,1).R*Math.sqrt(SK.LK))return true;
      hist(s,te,XL('공통 외피를 지나며 궤도가 ','Common envelope: the orbit shrank from ')+a0.toPrecision(2)+XL(' AU에서 ',' AU to ')+a.toPrecision(2)+XL(' AU로 줄어듦',' AU'));}
    else{a=a0*Math.pow(q,2)*(M+m2)/(Mc+m2)*Math.pow(1/(1+Me*0.5/m2),2); /* 안정한 질량 이동 (절반은 넘어가고 절반은 빠져나감, 각운동량 보존 근사) */
      a=Math.max(a,((s.kind==='wd'?s.Rwd:2e-5)+(c.kind==='star'?1.3:1)*r2)*2.6/215.03);}}
  else a=a0*(M+m2)/(Mc+m2);
  if(a>0&&isFinite(a)){s.binA=c.binA=clamp(a,1e-6,1e5);}return false;}
/* 공통 외피 속에서 두 별이 하나로 합쳐짐 (V1309 Sco, M31N 2008 같은 '밝은 적색 신성'으로 관측됨) */
function swallow(s,c,te){s.comp=c.comp=null;
  if(c.kind==='wd'&&s.kind==='wd'){hist(s,te,XL('부푼 외피 속에서 백색왜성 동반성이 중심핵과 합쳐짐','The white dwarf companion merged with the core inside the swollen envelope'));wdMerge(s,c,te);return;}
  if(c.kind==='ns'||c.kind==='bh'){c.mrem+=0.5*(s.kind==='wd'?s.mwd:s.mrem);if(c.kind==='ns'&&c.mrem>(LAW.tov||2.3)/GM){c.kind='bh';c.remT=te;S.stats.bhs++;schedEvap(c);}
    hist(c,te,s.name+XL('의 부푼 외피 속으로 들어가 중심핵을 삼킴',' engulfed it, and it swallowed the core'));destroyStar(s,te,c.name+XL('에 중심핵을 빼앗기고 흩어짐',' consumed its core and the rest dispersed'));emit('merge',XL('공통 외피 병합','Common-envelope merger'),c.name,te,c,2,true);return;}
  if(s.kind==='wd')emit('merge',XL('밝은 적색 신성 · 두 별이 하나로 합쳐짐','Luminous red nova · two stars merge'),s.name+' + '+c.name,te,s,2,true);
  hist(s,te,s.kind==='wd'?XL('적색거성으로 부풀었을 때 동반성을 삼켜 하나로 합쳐졌던 별','While swollen as a red giant it had swallowed its companion and merged with it'):XL('폭발하기 전 초거성일 때 동반성을 삼켜 하나로 합쳐졌던 별','Before exploding, as a supergiant, it had swallowed its companion and merged with it'));
  destroyStar(c,te,s.name+XL('의 부푼 외피 속으로 가라앉아 합쳐짐',' engulfed it and the two merged'));}
function onCompact(s,te){
  const c=s.comp;if(!c||c.dead)return;if(orbitEvolve(s,c,te)){swallow(s,c,te);return;}if(s.kind==='ns'||s.kind==='bh'){s.binE=c.binE=s.famous?0:Math.min(0.97,Math.sqrt(rnd())*(s.kind==='bh'?0.5:0.9));}
  if(c.kind==='star'){
    if(s.kind==='wd'){if(!s.famous&&s.binA<12){if(rnd()<(s.mwd*GM>0.95?0.7:0.45))s.sdIa=true;else if(rnd()<0.6)s.novaCh=true;} /* 동반성이 부풀었을 때 물질이 넘어올 만큼 가까운 쌍성만 */
      const ck=c.st[c.si].k;if(ck==='rgb'||ck==='agb'||ck==='hb')onGiant(c,te);}
    else{const surv=s.famous||rnd()<(s.kind==='bh'?0.8:s.binA<1?0.35:0.12); /* 비대칭 폭발의 반동으로 중성자별이 생긴 쌍성은 약 86%가 깨짐 (Renzo 외 2019) */
      if(!surv){c.comp=null;s.comp=null;hist(c,te,_t[169]);hist(s,te,_t[170]);}
      else{hist(s,te,c.mq>8?_t[171]:_t[172]+c.m0.toFixed(2)+' M☉)');hist(c,te,_t[173]+STAGE_KO[s.kind]+_t[174]);}}
  }else if(c.kind==='wd'&&s.kind==='wd'){
    if(!LAW.gw){hist(s,te,_t[175]);return;}
    {const d=gwTime(s,s.binA,s.mwd,c.mwd,0);if(d<20)hist(s,te,_t[176]);if(!s.famous&&te+d<T_END)sched(te+d,()=>{if(s.comp===c)wdMerge(s,c,te+d);});}
  }else if((c.kind==='ns'||c.kind==='bh')&&(s.kind==='ns'||s.kind==='bh')){
    const ty=(s.kind==='bh'?_t[77]:_t[76])+'–'+(c.kind==='bh'?_t[77]:_t[76]);
    if(!s.famous&&rnd()>(s.kind==='bh'?0.9:s.binA<0.05?0.6:0.2)){c.comp=null;s.comp=null;hist(c,te,_t[169]);hist(s,te,_t[170]);return;} /* 두 번째 폭발에서도 쌍성이 깨질 수 있음 */
    if(!LAW.gw){hist(s,te,_t[177]+ty+_t[178]);return;}
    {const d=gwTime(s,s.binA,s.mrem,c.mrem,s.binE||0);hist(s,te,_t[177]+ty+_t[179]+XL(' · 병합까지 ',' · merges in ')+fmtYears(d*1e9));hist(c,te,_t[177]+ty+_t[180]);if(te+d<T_END)sched(te+d,()=>{if(s.comp===c)compactMerge(s,c,te+d);});}
  }
}
function onGiant(st,te){
  const c=st.comp;if(!c||c.dead)return;
  const cur=st.st[st.si],dur=isFinite(cur.b-cur.a)?cur.b-cur.a:0.001;
  if(c.kind==='wd'){
    if(c.sdIa&&!c.iaDone){c.iaDone=true;const tt=te+rnd()*dur*0.8;hist(c,te,_t[181]);sched(tt,()=>typeIa(c,'SD',tt));}
    else if(c.novaCh&&!c.novaDone){c.novaDone=true;const tt=te+rnd()*dur*0.5;sched(tt,()=>{if(c.dead)return;emit('sn',_t[182],c.name+_t[183],tt,c,2);hist(c,tt,_t[184]);});}
  }else if(c.kind==='ns'&&!c.mspAt&&!c.magnetar){const tt=te+dur*0.5;c.mspAt=tt;c.mspP=rr(0.0016,0.006);sched(tt,()=>{if(c.dead)return;hist(c,tt,_t[185]);emit('evo',_t[186],c.name,tt,c,2,true);});hist(c,te,_t[187]);}
  else if(c.kind==='bh'){hist(c,te,_t[188]);}
}
function typeIa(w,ch,te){
  if(w.dead||w.kind!=='wd')return;
  emit('sn',_t[189],w.name+_t[190]+(1.4/GM).toFixed(2)+_t[191]+(ch==='IV'?_t[192]:ch==='SD'?_t[193]:_t[194])+_t[195],te,w,4);
  S.stats.sn++;spawnNebula(w.g,'snr',w.r,w.th,te,1e-4,w);
  const c=w.comp;if(c&&!c.dead&&ch==='SD')hist(c,te,_t[196]);
  destroyStar(w,te,_t[197]);
}
function wdMerge(a,b,te){
  if(a.dead||b.dead||a.kind!=='wd'||b.kind!=='wd')return;
  const M=a.mwd+b.mwd;
  if(M>1.38/GM){b.comp=null;a.comp=null;destroyStar(b,te,_t[198]);typeIa(a,'DD',te);}
  else{a.mwd=M;a.mrem=M;a.Rwd=rwdOf(M,GM,LAW.G);hist(a,te,_t[199]+M.toFixed(2)+_t[200]);emit('merge',_t[201],a.name+' → '+M.toFixed(2)+' M☉',te,a,2,true);a.comp=null;destroyStar(b,te,_t[198]);}
}
function compactMerge(a,b,te){
  if(a.dead||b.dead)return;
  const ka=a.kind,kb=b.kind,Mt=a.mrem+b.mrem;S.stats.gw++;
  if(ka==='ns'&&kb==='ns'){const bh=Mt>(LAW.tov||2.3)/GM;if(a.quark||b.quark){hist(a,te,XL('쿼크별이 낀 충돌 · 기묘 물질 조각(스트레인지렛)이 우주로 흩뿌려짐','A collision involving a quark star · fragments of strange matter (strangelets) were scattered into space'));a.quark=!bh;}
    emit('sn',_t[202],a.name+' + '+b.name+_t[203]+(bh?_t[77]:_t[204])+' '+(Mt*0.96).toFixed(2)+' M☉',te,a,4);
    if(bh){a.kind='bh';a.remT=te;S.stats.bhs++;}a.mrem=Mt*0.96;hist(a,te,_t[205]+(bh?_t[77]:_t[76]));}
  else if(ka==='bh'&&kb==='bh'){const W=PHYS.bhMerge(a.mrem,b.mrem);emit('bh',_t[206],a.mrem.toFixed(1)+' + '+b.mrem.toFixed(1)+' M☉ → '+(Mt*(1-W.f)).toFixed(1)+_t[207]+(Mt*W.f).toFixed(1)+_t[208]+XL(' · 남은 블랙홀의 회전 ',' · remnant spin ')+W.spin.toFixed(2),te,a,4);
    a.mrem=Mt*(1-W.f);a.spinA=W.spin;hist(a,te,_t[209]+a.mrem.toFixed(1)+' M☉');}
  else{const bh=ka==='bh'?a:b;emit('bh',_t[210],bh.name+_t[211],te,a,3);
    if(a.kind!=='bh'){a.kind='bh';a.remT=te;S.stats.bhs++;}a.mrem=Mt*0.97;hist(a,te,_t[212]+a.mrem.toFixed(1)+_t[150]);}
  a.comp=null;b.comp=null;destroyStar(b,te,_t[213]);if(a.kind==='bh')schedEvap(a);
}
function plaw(a,b,al){if(Math.abs(al-1)<1e-9)return rlog(a,b);const e=1-al;return Math.pow(Math.pow(a,e)+rnd()*(Math.pow(b,e)-Math.pow(a,e)),1/e);}
/* 기울기 α를 바꾼 크루파 IMF: 0.08~0.5 M☉는 α = 1.3, 그 위는 α. 두 구간 별 수의 비율 P1은 0.5 M☉에서 이어지도록 계산 */
/* 화면에 담는 별은 전체의 아주 작은 표본. 적색왜성이 대부분이라 그대로 뽑으면 무거운 별이 거의 안 보이므로 질량 구간마다 뽑는 몫(넷째 값)을 정하고,
   구간 안에서는 초기 질량 함수(셋째 값: 기울기)를 그대로 따름 → 초신성 종류의 비율, 잔해의 질량 분포는 실제와 같음 */
const MCL=[[0.013,0.08,0.3,0.02],[0.08,0.5,1.3,0.28],[0.5,0.85,0,0.14],[0.85,8,0,0.46],[8,150,0,0.1]];
let _mcC={a:null,w:null};
function massW(al){if(_mcC.a===al)return _mcC.w;const I=(a,b,g)=>Math.abs(g-1)<1e-9?Math.log(b/a):(Math.pow(b,1-g)-Math.pow(a,1-g))/(1-g),N=x=>{const A=Math.pow(0.5,1.3-x),v=MCL.map(c=>c[2]===0.3?A*Math.pow(0.08,-1)*I(c[0],c[1],0.3):c[2]?A*I(c[0],c[1],1.3):I(c[0],c[1],x)),s=v.reduce((p,q)=>p+q,0);return v.map(q=>q/s);};
  const n=N(al),n0=N(IMF0),w=MCL.map((c,i)=>c[3]*n[i]/n0[i]),s=w.reduce((p,q)=>p+q,0);_mcC={a:al,w:w.map(q=>q/s)};return _mcC.w;}
function sampleMass(pop3){if(pop3)return rlog(10,300);const al=LAW.imf!=null?LAW.imf:IMF0,w=massW(al);let u=rnd(),i=0;while(i<4&&u>=w[i]){u-=w[i];i++;}const c=MCL[i];return plaw(c[0],c[1],c[2]||al);} // 등가 질량

/* =====================================================================
   성운 · 성단
   ===================================================================== */
const NEB_KO={hii:_t[214],pn:_t[215],snr:_t[216],oc:_t[217],gc:_t[218]};
/* 성운과 성단의 이름은 수만 개가 생겨도 실제로 읽히는 몇 개만 만듦 (번호에서 정해지므로 언제 읽어도 같음) */
const nameOf=id=>{const r=mulberry32(Math.imul(id,0x9E3779B1));let s='';for(let i=r()<0.6?2:3;i>0;i--)s+=SYL[Math.floor(r()*SYL.length)];return EN?s[0].toUpperCase()+s.slice(1):s;},NEB_SUF={hii:_t[219],pn:_t[220],snr:_t[221],oc:_t[222],gc:_t[223]};
class Neb{constructor(g,type,r,th,t,life,src,name){this.id=++S.oid;this.kind='neb';this.type=type;this.g=g;this.r=r;this.th=th;this.tb=t;this.life=life;this.src=src||null;this.hist=[];this.dir=g.spin||1;this._n=name||null;this.mass=0;this.q=0;this.fl=0;this.Z=0;this.dead=false;this.deathT=null;this.iv=null;this.wallEnd=nowMs()+1400;this.size=type==='hii'?rr(0.08,0.25):type==='pn'?0.03:type==='gc'?0.02:type==='oc'?0.01:0.05;}
  get name(){return this._n||(this._n=(this.src?this.src.name.split(' (')[0]:nameOf(this.id))+NEB_SUF[this.type]);}set name(v){this._n=v;}}
/* 구상성단은 별끼리 스치며 하나씩 빠져나가 흩어짐 (Baumgardt & Makino 2003의 N체 계산). q: 은하 중심에서 1 kpc, 회전 속도 220 km/s일 때의 수명(Gyr), gcRate: 1 Gyr에 잃는 몫.
   mass는 별의 진화로 30%를 잃은 뒤의 질량이고, 지금 질량은 mass·(1−fl). 처음 질량의 분포는 오늘날 살아남은 것들이 약 2×10⁵ M☉에 몰리도록 맞춤 */
const gcQ=m=>{const N=Math.max(m/0.7/0.547,500);return 1.91e-3*Math.pow(N/Math.log(0.02*N),0.75);},gcRate=(q,r,Vc)=>Math.max(Vc,10)/(220*q*Math.max(r,0.3));
const gcMass=u=>0.7*clamp(Math.pow(10,5.62+0.27*Math.log(u/(1-u))),1e4,1e7);
/* 은하 하나에 딸린 구상성단의 수: 헤일로 질량으로 정해짐 (Harris 외 2017). 먼 미래에는 흩어지지 않고 남은 몫만 */
function gcNum(g,t){let n=Math.pow(10,-8.56)*Math.pow(Math.max(g.Mh,1),0.89);if(t>T0){let a=0,b=0;for(let i=0;i<9;i++)for(const r of [0.7,1.5,3,6]){const L=1/gcRate(gcQ(gcMass((i+0.5)/9)),r*Math.max(g.Rd,0.6),g.Vc)+1.5;if(L>T0)a++;if(L>t)b++;}n*=a?b/a:0;}return n;}
function spawnNebula(g,type,r,th,t,life,src,name){if(QUIET||MUTE&&t+life<S.t)return null;
  if(!g||g.dead)return null;
  const n=new Neb(g,type,r,th,t,life,src,name);
  if(type==='hii')hist(n,t,_t[224]);
  else if(type==='pn')hist(n,t,(src?src.name:'')+_t[225]);
  else if(type==='snr')hist(n,t,(src?src.name:'')+_t[226]);
  else if(type==='oc'){n.mass=rlog(100,5000);n.Z=g.Z;hist(n,t,(src?src.name:'')+_t[227]);}
  else if(type==='gc'){n.mass=gcMass(rnd());n.q=gcQ(n.mass);n.Z=Math.max(g.Z,1e-5)*rr(0.03,0.4);hist(n,t,_t[228]);}
  g.nebs.add(n);S.nebulae.push(n);return n;
}

/* =====================================================================
   은하
   ===================================================================== */
/* 수천 개를 매 순간 훑으므로, 나중에 쓰는 값까지 처음부터 같은 차례로 다 만들어 둠 (자바스크립트 엔진은 속성 구성이 같은 물체들을 훨씬 빠르게 읽음). sfrV는 아직 없음을 음수로 나타냄.
   hA = 모아 둔 시간, hf = 은하마다 다른 주기(모든 은하가 같은 순간에 몰려 계산되지 않게) */
class Gal{constructor(x,y,Mh){this.id=++S.oid;this.kind='gal';this.x=x;this.y=y;this.vx=0;this.vy=0;this.Mh=Mh;this.Mfin=Mh;this.Mf0=Mh;this.lF=0;this.us=1;this.u0=null;this.ge=-1;this.dead=false;this.formed=false;this.script=null;this.merging=null;this.mrg=null;this.px=null;this.py=null;this.hA=0;this.hf=0.7+0.6*((this.id*0.618034)%1);
  this.Ms=0;this.Mg=0;this.Z=0;this.Mbh=0;this.sfr=0;this.sfrV=-1;this.td=0;this.tMean=0;this.Vp=50;this.dM=0;this.uIn=0;this.mini=null;this.formedAcc=0;this.cumFormed=0;this.wt=0;this.quenched=false;this.enriched=false;this.tInf=null;this.qDel=0;this.nQ=0;this.zL=-1;this.eN=0;this.eT=0;this.eK=0;this.eQ=null;this.qT=-1;this.mB=0;this.cB=0;this.tB=0;this.vth=rlog(0.27,1.1);this.rS=0;this.tS=0;this.cn=6;this.cT=0;this.cE=0;this.eta=1;this.sM=0;this.sL=0;this.sN=0;this.hw=1;this.la=0;this.tForm=null;this.morph='irr';this.bt=0;this.bar=false;this.burstUntil=-1;this.qsoUntil=-1;this.qsoStart=-1;this.lastMajor=-9;
  this.Vc=50;this.Rd=0.5;this.Re=0.5;this.Rvis=2;this.pat=rr(0,TAU);this.inc=rr(0.1,1);this.pa=rr(0,TAU);this.spin=rnd()<0.5?1:-1;this.pitch=rr(0.22,0.45);this.arms=rnd()<0.6?2:(rnd()<0.6?3:4);this.qE=1-0.6*Math.pow(rnd(),1.3);this.vseed=Math.floor(rnd()*1e9);this.visVer=0;this._fi=-1;this.om=0;this.stars=new Set();this.nebs=new Set();this.bhBin=null;this.bhPh=0;this.evapSched=false;this.iv=null;this.clus=null;this.loc=0;this.mah=false;
  this.name=_t[229];this.cat='';this.alpha=0.8;this.clumps=[];this.hist=[];this.sats=[];this.nMerge=0;this.nMajor=0;this.bhName=null;this.gcN=0;this.solTh=0;this.mergeTitle='';this.mergedInto=null;this.deathT=null;this.MhAdd=0;this.MsAdd=0;this.civOwner=null;this.csWake=false;this.sh=null;this.whSched=false;this.godWait=false;this.out=null;this.w2=!!S.w2;}}
function newGal(x,y,Mh,o){const g=new Gal(x,y,Mh);if(o)for(const k in o)g[k]=o[k];return g;}
function galOffset(g,r,th){
  const c=Math.cos(th)*r,s=Math.sin(th)*r*g.inc,cp=Math.cos(g.pa),sp=Math.sin(g.pa),k=1e-3/S.a;
  return[(c*cp-s*sp)*k,(c*sp+s*cp)*k];
}
function posOf(o){
  if(!o)return null;
  if(o.kind==='gal')return[o.x,o.y];
  if(o.kind==='smbh')return[o.g.x,o.g.y];
  if(o.kind==='wh'||o.kind==='wm'||o.kind==='cs')return exoPos(o);
  const g=o.g;if(!g||o.dead)return o.lastPos||null;
  const d=galOffset(g,o.r,o.th);return[g.x+d[0],g.y+d[1]];
}
function Omega(g,r){const rt=Math.max(0.6*g.Rd,0.2);return g.Vc*1.0227*(1-Math.exp(-r/rt))/Math.max(r,0.05);}
const MORPH_KO={irr:_t[230],dIrr:_t[231],pec:_t[232],disk:_t[233],S0:_t[234],E:_t[235],dE:_t[236]};
function hubbleType(g){
  switch(g.morph){
    case 'irr':return'Irr';case 'dIrr':return'dIrr';case 'pec':return'Pec';case 'S0':return g.bar?'SB0':'S0';case 'dE':return'dE';
    case 'E':{if(g.Ms>4e11&&g.nMerge>=4)return'cD';return'E'+Math.round((1-g.qE)*10);}
    case 'disk':{if(g.script&&g.script.key==='LMC')return'SBm';const l=g.bt>0.35?'a':g.bt>0.2?'b':g.bt>0.12?'bc':g.Ms<3e9?'dm':g.Ms<8e9?'d':'c';return(g.bar?'SB':'S')+l;}
  }return'';
}
function galTypeStr(g,t){
  t=t==null?S.t:t;
  if(!g.formed)return _t[237];
  let n=MORPH_KO[g.morph];if(g.morph==='disk'&&g.bar)n=_t[238];if(g.morph==='E'&&hubbleType(g)==='cD')n=_t[239];
  const st=[];if(g.qsoUntil>t)st.push(_t[240]);else if(g.burstUntil>t)st.push(_t[241]);else if(g.quenched)st.push(_t[242]);
  return _t[243]+n+' ('+hubbleType(g)+')'+(st.length?' · '+st.join(', '):'');
}
/* 은하의 크기와 회전 속도: 헤일로에서 바로 나옴 (관측된 질량-크기, 툴리-피셔 관계에 맞추지 않음).
   원반: 가스가 헤일로의 회전(스핀 λ, N체 계산에서 중앙값 0.035·폭 0.5의 로그 정규 분포, Bullock 외 2001)을 지닌 채 식어 가라앉는 크기 (Mo, Mao & White 1998, 중력에 끌려온 암흑물질의 수축 포함)
   타원은하: 병합 때마다 중력 에너지 보존으로 새 크기가 정해짐 (Cole 외 2000) → completeMerge
   회전 속도: 별과 가스의 지수 원반 + NFW 헤일로. 헤일로의 농도 c: 눈금 반지름 r₋₂ = R/c 안의 평균 밀도 = 887 × (그 안의 질량이 헤일로 전체의 질량이던 때의 임계 밀도) (Ludlow 외 2014; Correa 외 2015c). 그때는 헤일로마다의 성장사에서 구함 */
function haloC(g){if(g.u0==null)return 6;const l=Math.log10(Math.max(g.Mh*g.Mf0/g.Mfin,1e6)),k=S.vr.rv*8*Math.PI*PHYS.GK*LAW.G/2661;let a=1.5,b=60;
  for(let q=0;q<13;q++){const c=Math.sqrt(a*b),f=0.1931472/(Math.log(1+c)-c/(1+c)),om=(g.u0-S.gr.U(l+Math.log10(f)))/g.us,H=om>0?COS.HofT(tOfGrowth(1.686/om/LAW.Q)):0;if(k*c*c*c*f<H*H)a=c;else b=c;}return Math.min(a,40);}
/* 별이 늙으며 잃은 질량의 몫 (샤브리에 IMF, Leitner & Kravtsov 2011). t: 별의 나이 (10억 년) */
const starLoss=t=>0.046*Math.log(1+clamp(t,0,100)/2.76e-4);
/* 별 형성이 멈춘 타원은하에서는 늙은 별이 잃은 질량이 뜨거운 가스가 되어 은하를 떠남 → 중력이 천천히 약해져 크기가 질량에 반비례해 커짐 (Fan 외 2008, Hopkins 외 2010). tS: 별 형성이 멈췄거나 마지막으로 병합한 때 */
const puff=(g,t)=>!g.quenched?1:(1-starLoss(g.tS-(g.tMean||g.tS)))/(1-starLoss(Math.max(t,g.tS)-(g.tMean||g.tS)));
/* 지수 원반의 회전 속도 (Freeman 1970): v² = (GM/R_d)·2y²(I₀K₀ − I₁K₁), y = r/2R_d. 변형 베셀 함수는 급수로 한 번 구해 표로 둠 */
const DISCV=(()=>{const T=new Float64Array(161);for(let i=1;i<=160;i++){const y=i*0.025,q=y*y/4;let a=1,b=1,i0=0,i1=0,s0=0,s1=0,h=0;for(let k=0;k<30;k++){i0+=a;i1+=b;s0+=a*h;s1+=b*(2*h+1/(k+1));a*=q/((k+1)*(k+1));b*=q/((k+1)*(k+2));h+=1/(k+1);}
    const L=Math.log(y/2)+0.5772156649;i1*=y/2;T[i]=2*y*y*(i0*(s0-L*i0)-i1*(1/y+L*i1-y/4*s1));}return T;})();
const discV2=x=>{const q=Math.min(x*20,159.999),i=q|0;return DISCV[i]+(DISCV[i+1]-DISCV[i])*(q-i);}; /* x = r/R_d */
function galRadii(g,z){
  const Ms=Math.max(g.Ms,1e6),sc=g.script;
  if(sc){const z1=1+Math.max(z,0),gk=1/Math.pow(LAW.G,0.5); /* 실제로 있는 우리은하 무리는 관측된 크기와 속도를 그대로 씀 */
    g.Rd=Math.max(0.2,4.6*Math.pow(Ms/5e10,0.25)*Math.pow(z1,-0.75)*(sc.rk||1)*(g.morph==='S0'?0.8:1)*gk);
    {const a=4.2*Math.pow(Ms/5e10,0.65)*Math.pow(z1,-1.2),b=Math.pow(Ms/1e9,0.1)*Math.pow(z1,-0.6);g.Re=Math.max(0.2,Math.sqrt(a*a+b*b)*gk);}
    g.Vc=clamp(220*Math.pow(Ms/6e10,0.26)*Math.pow(z1,0.15)*(sc.vk||1)*Math.sqrt(LAW.G),12,900);g.Vp=g.Vc;}
  else{const v=S.vr,Rh=v.kR*Math.cbrt(g.Mh),Vh=v.kV*Math.cbrt(g.Mh),c=S.t>g.cT?(g.cT=S.t*1.12,g.cn=haloC(g)):g.cn,mc=Math.log(1+c)-c/(1+c);
    if(!(g.la>0))g.la=0.035*Math.exp(0.5*Math.sqrt(-2*Math.log(((g.vseed%983)+0.5)/983))*Math.cos(TAU*((g.vseed%977)+0.5)/977));const la=g.la,md=clamp((g.Ms+g.Mg)/g.Mh,0,0.15),fc=0.6667+Math.pow(c/21.5,0.7),fR=Math.pow(la/0.1,-0.06+2.71*md+0.0047/la)*(1-3*md+5.2*md*md)*(1-0.019*c+0.00025*c*c+0.52/c);
    if(!g.quenched||!(g.Rd>0.02))g.Rd=Math.max(0.02,la*0.70711/Math.sqrt(fc)*fR*Rh*Math.pow(v.rv/v.rc/200,0.4)); /* 200배 임계 밀도 안쪽 반지름으로 바꿈. 별 형성이 멈춘 은하는 새 가스가 각운동량을 보태지 않아 크기가 그대로 */
    const ell=g.morph==='E'||g.morph==='dE';g.Re=ell&&g.rS>0?g.rS*puff(g,S.t):Math.max(0.02,1.678*g.Rd);
    const r=ell?g.Re:2.2*g.Rd,x=clamp(r/Rh,1e-4,1),Rg=Math.max(la*0.70711*Rh,g.Rd),b=GKc*LAW.G*(ell?g.Ms*0.5/g.Re:g.Ms*0.387/g.Rd+g.Mg*discV2(r/Rg)/Rg); /* 가스 원반은 별 형성 계산과 같은 크기(λR/√2) */g.Vc=clamp(Math.sqrt((1-S.fb)*Vh*Vh*(Math.log(1+c*x)-c*x/(1+c*x))/(x*mc)+b),5,3000); /* NFW 헤일로는 암흑물질의 몫(1 − f_b)만. 보통 물질은 별과 가스의 원반(b)으로 따로 셈 (유체 계산과 같음) */
    {const rp=Rh*Math.min(2.163/c,1),h=(1-S.fb)*Vh*Vh*(Math.log(1+c*rp/Rh)-c*rp/Rh/(1+c*rp/Rh))/(rp/Rh*mc);g.Vp=Math.max(g.Vc,Math.sqrt(h+GKc*LAW.G*(g.Ms+g.Mg)/rp));} /* 회전 곡선의 꼭대기: NFW 헤일로가 가장 빠른 r = 2.163 r_s에서 헤일로와 은하를 더함 */
  }
  g.Rvis=Math.max(0.8,(g.morph==='E'||g.morph==='dE')?3.2*g.Re:g.morph==='S0'?3.6*g.Rd:sc&&sc.rk<0.6?5.4*g.Rd:4.2*g.Rd);
  if(S.flags.ripGal)g.Rvis*=1+Math.max(0,1-(COS.rip-S.t)/((COS.rip-S.flags.ripGal)||1))*20;
  g.om=g.spin*0.5*Omega(g,2*g.Rd); /* 나선 무늬가 도는 빠르기 */
}
const GKc=PHYS.GK/(1.0227*1.0227); /* G, kpc·(km/s)²/M☉ */
/* 병합 뒤의 크기 (Cole 외 2000): 두 은하의 중력 에너지 + 궤도 에너지 = 새 은하의 중력 에너지. 가스의 절반쯤은 폭발적으로 별이 되며 더 안쪽으로 가라앉음 (Hopkins 외 2009) */
function mergeSize(a,b){const e=g=>g.morph==='E'||g.morph==='dE'?g.Re:1.678*g.Rd,m1=Math.max(a.Ms+a.Mg,1),m2=Math.max(b.Ms+b.Mg,1),r1=Math.max(e(a),0.02),r2=Math.max(e(b),0.02),fg=(a.Mg+b.Mg)/(m1+m2);
  return(m1+m2)*(m1+m2)/(m1*m1/r1+m2*m2/r2+2*m1*m2/(r1+r2))/(1+0.5*fg/0.25);}
function formGalaxy(g,t){
  if(SK.fSF<=0)return;
  g.formed=true;g.tForm=t;g.tMean=t;
  if(!g.script){g.name=genName(2+(rnd()<0.5?1:0))+_t[244];g.cat=g.out&&g.out.cat||'G-'+pad(g.id%1e8,4);}
  g.Mg=Math.max(g.Mg,S.fb*g.Mh*0.1);g.Z=0;
  g.clumps=[];const nc=2+Math.floor(rnd()*4);for(let i=0;i<nc;i++)g.clumps.push([rr(0,1.2),rr(0,TAU)]);
  galRadii(g,S.z);
  hist(g,t,_t[245]+fmtMass(g.Mh)+_t[246]);
  emit('birth',_t[249],g.name+_t[250]+fmtMass(g.Mh),t,g,2);
  const n=t<0.1?1+Math.floor(rnd()*3):rnd()<(S.stars.length>4000?0.15:0.3)?1:0; /* 표본에 넣는 첫 세대 별의 수 */
  for(let i=0;i<n;i++){const s=makeStar(g,sampleMass(true)/GM,t+rnd()*0.003,{Z:0});placeStar(g,s,null);addStar(s,t,_t[251]+g.name);
    if(SK.nofus){if(!S.flags.firstFail){S.flags.firstFail=t;emit('cosmo',_t[252],s.m0.toFixed(0)+_t[253]+(SK.nofus==='deut'?_t[254]:SK.nofus==='dnp'?_t[255]:_t[256])+_t[257],t,s,5);}}
    else if(!S.flags.firstStar){S.flags.firstStar=t;emit('cosmo',_t[258],_t[259]+s.m0.toFixed(0)+_t[260],t,s,5);}
    else if(i===0)emit('birth',_t[261],s.name+' · '+s.m0.toFixed(0)+' M☉',t,s,1,true);}
  const fP=pbhEff();if(fP>0&&!g.script&&g.Mbh<=0&&g.Mh>1e8&&rnd()<Math.min(0.9,3*Math.sqrt(fP))){g.Mbh=rlog(1e3,1e5)*(1+30*fP);g.bhName=g.name+_t[165];hist(g,t,_t[262]+fmtMass(g.Mbh)+_t[180]);}
  if(g.Mbh<=0&&!g.script&&t<0.8&&g.Mh>1e8&&rnd()<0.1){g.Mbh=rlog(3e4,2e5);g.bhName=g.name+_t[165];hist(g,t,_t[263]+fmtMass(g.Mbh)+_t[180]);emit('bh',_t[264],g.name+' · '+fmtMass(g.Mbh)+_t[265],t,g,3);}
}
function placeStar(g,s,neb){
  if(neb&&rnd()<0.75){s.r=Math.max(0.05,neb.r+gauss()*0.12);s.th=neb.th+gauss()*0.12/Math.max(neb.r,0.3);s.nebName=neb.name;}
  else if(g.morph==='disk'||g.morph==='S0'){const r=-g.Rd*Math.log(Math.max(1e-6,rnd()*rnd()));s.r=Math.min(r,g.Rvis);
    if(g.morph==='disk'&&rnd()<0.75){const arm=Math.floor(rnd()*g.arms);s.th=g.pat-g.spin*Math.log(Math.max(s.r,0.1)/g.Rd)/Math.tan(g.pitch)+arm*TAU/g.arms+gauss()*0.22;}else s.th=rr(0,TAU);}
  else if(g.morph==='E'||g.morph==='dE'){s.r=Math.abs(gauss())*g.Re*1.1;s.th=rr(0,TAU);}
  else{const c=g.clumps.length?pick(g.clumps):[0,0];const cx=c[0]*g.Rd*Math.cos(c[1])+gauss()*0.45*g.Rd,cy=c[0]*g.Rd*Math.sin(c[1])+gauss()*0.45*g.Rd;s.r=Math.hypot(cx,cy);s.th=Math.atan2(cy,cx);}
  s.dir=(g.morph==='E'||g.morph==='dE')?(rnd()<0.5?1:-1):g.spin;
}
function spawnStars(g,n,t0,t1){
  const pop3=g.Z<1e-6;
  const hii=[...g.nebs].filter(x=>x.type==='hii');
  for(let i=0;i<n;i++){
    const tb=lerp(t0,t1,rnd());
    const mq=sampleMass(pop3),M=mq/GM;let q=0;
    if(!pop3&&mq>0.1){const lm=Math.log10(mq),fb=clamp(0.46+0.33*lm,0.2,0.92);if(rnd()<fb)q=rr(0.1,1);} /* 쌍성 비율은 무거운 별일수록 높음: 적색왜성 약 26%, 태양형 약 46%, O형 90% 이상 (Moe & Di Stefano 2017) */
    const stripped=q>0.3&&mq>=8&&mq<25&&rnd()<0.35;
    const neb=hii.length?pick(hii):null;
    const ba=q>0?binSep(mq):0,s=makeStar(g,M,tb,{stripped,ba});placeStar(g,s,neb);addStar(s,tb);
    if(q>0)addCompanion(s,q,tb,{ba});
    if(mq>=8)emit('birth',_t[266],s.name+' · '+M.toPrecision(3)+' M☉ '+specOf(s.T0)[0]+_t[267]+(neb?' · '+neb.name:''),tb,s,1,true);
    else emit('birth',_t[268],s.name+' · '+M.toPrecision(3)+' M☉',tb,s,1,true);
  }
}
/* 쌍성 간격: 태양형과 그보다 가벼운 별은 로그 정규 분포, 봉우리 약 45 AU·적색왜성 20 AU (Raghavan 외 2010; Winters 외 2019), 무거운 별은 로그 균등 분포 (Moe & Di Stefano 2017) */
function binSep(mq){return mq<1.5?clamp((mq<0.5?20:45)*Math.pow(10,1.45*gauss()),0.03,2e4):rlog(0.05,2000);}
function addCompanion(s,q,tb,o){const g=s.g,ba=o&&o.ba||binSep(s.mq);const c=makeStar(g,Math.max(0.01,s.m0*q),tb,Object.assign({Z:s.Z,ba:ba>0.5?ba:0,planets:ba>0.5?undefined:null},o||{}));s.binA=c.binA=ba;c.r=s.r;c.th=s.th+0.0015/Math.max(s.r,0.2);c.dir=s.dir;c.nebName=s.nebName;s.comp=c;c.comp=s;addStar(c,tb,_t[56]+s.name+_t[269]);hist(s,tb+1e-6,_t[270]+c.name+' ('+c.m0.toPrecision(3)+' M☉)');return c;}

/* 사용자가 만드는 가상의 별 */
function createCustomStar(g,M,FeH,o){
  o=o||{};const t=S.t,Z=FeH<=-5?0:ZSUN*Math.pow(10,FeH);
  const ba=o.q>0?binSep(M*GM):0,s=makeStar(g,M,t,{name:o.name||null,Z,custom:true,ba});
  if(o.r!=null){s.r=o.r;s.th=o.th;s.dir=g.spin;}else placeStar(g,s,null);
  addStar(s,t,_t[271]+g.name+_t[272]+fmtMass(M)+', [Fe/H] '+(FeH<=-5?'< −5':FeH.toFixed(2))+')');
  if(o.q>0){const c=addCompanion(s,o.q,t,{custom:true,ba});c.custom=true;}
  emit('birth',_t[273],s.name+' · '+M.toPrecision(3)+' M☉ · '+starTypeStr(s,t).replace(_rx[0],''),t,s,5);
  return s;
}
function previewStar(M,FeH){
  const Z=FeH<=-5?0:ZSUN*Math.pow(10,FeH),saveR=R,saveO=S.oid;R=mulberry32(7);
  const dummy={Z,spin:1,name:'',stars:new Set()};const s=makeStar(dummy,M,0,{name:_t[274],Z});
  R=saveR;S.oid=saveO;
  let life=0;for(const x of s.st)if(isFinite(x.b))life=x.b;
  const f=s.fate,mq=s.mq;let fate;
  if(mq<0.08)fate=_t[275];
  else if(mq<MBLUE)fate=_t[276]+s.mwd.toFixed(2)+' M☉)';
  else if(!f)fate=_t[277]+s.wdCore+_t[278]+s.mwd.toFixed(2)+' M☉)';
  else fate=(f.sn==='fail'?_t[279]:f.sn==='PISN'?_t[280]:f.sn==='GRB'?_t[281]:(SN_KO[f.sn]||_t[153]))+(f.rem==='none'?'':' → '+STAGE_KO[f.rem]+' '+f.mr.toFixed(f.rem==='ns'?2:1)+' M☉');
  const ty=starType(s,0);
  return{type:starTypeStr(s,0),T:ty.P.T,L:ty.P.L,R:ty.P.R,life,ms:s.st[0].b,fate,pop:s.pop,mq};
}

/* ---------------- 은하 물리 ---------------- */
/* 헤일로 질량마다 그때의 평균 별 질량 (목록에서). 가벼운 위성이 떨어질 때 갖고 있던 별을 어림하는 데 씀 */
function starOfHalo(lm){let M=S.smr;if(!M||Math.abs(S.t/M.t-1)>0.04){const A=new Float64Array(24),N=new Float64Array(24);for(const q of S.galaxies){if(q.dead||q.script||q.merging||!q.formed||q.Mh<1e6)continue;const k=Math.round((Math.log10(q.Mh)-9)*4);if(k>=0&&k<24){A[k]+=q.Ms/q.Mh;N[k]++;}}for(let k=0;k<24;k++)A[k]=N[k]?A[k]/N[k]:0;M=S.smr={t:S.t,A};}
  const x=clamp((lm-9)*4,0,22.999),i=x|0;return(M.A[i]+(M.A[i+1]-M.A[i])*(x-i))*Math.pow(10,lm);}
/* 가라앉은 가벼운 위성이 별을 보탬. 도중에 뜯긴 별은 은하 사이로 흩어짐 (keepStars) */
function miniStep(g,t){const L=g.mini;for(let i=L.length-1;i>=0;i--){const e=L[i];if(e[3]<0&&t>=e[0])e[3]=starOfHalo(e[2]);if(t<e[1])continue;L.splice(i,1);if(!g.formed||g.merging||!(e[3]>0)||g.dead)continue;const m=Math.pow(10,e[2]),R=S.vr.kR*Math.cbrt(m),k=e[3]*keepStars(g,{Vc:S.vr.kV*Math.cbrt(m),Rd:0.025*R,Re:0,morph:'disk'});g.tMean=((g.tMean||t)*Math.max(g.Ms,0)+0.6*t*k)/(Math.max(g.Ms,0)+k);g.Ms+=k;shAdd(g,0.6*t,k/(1-RET),g.Z);}if(!L.length)g.mini=null;}
function galStep(g,t,h){
  const z=S.z;
  if(g.script){scriptStep(g,t,h);return;}
  const sat=g.tInf!=null&&t>g.tInf; /* 은하단에 들어간 은하는 더 자라지 못함 */
  if(g.mrg&&!g.merging&&t>=g.mrg.ts){let H=g.mrg.host,k=0;while(H&&(H.dead||H.merging)&&k++<9)H=H.dead?H.mergedInto:H.merging.host;const ok=H&&H!==g&&!H.dead;g.mrg=null;if(ok){startMerge(H,g,t);}}
  if(g.mini)miniStep(g,t);
  const dMdt=g.dM=sat||g.merging?0:mahStep(g);
  if(!g.formed){if(!g.script&&LAW.dmOn&&g.Mfin<0.5*wdmMhm())return; /* 반모드 질량보다 훨씬 작은 헤일로는 따뜻한 암흑물질 때문에 끝내 은하가 되지 못함 */
    if(SK.fSF<=0){if(!S.flags.qRep&&t>0.3&&g.Mh>=mCool(z,g.vth)){S.flags.qRep=t;emit('cosmo',XL('전기 반발이 중력을 이김','Electric repulsion beats gravity'),XL('원자마다 남은 알짜 전하의 반발이 중력의 '+sci(SK.qdR,2)+'배라서 가스가 뭉치지 못합니다. 별도 은하도 생기지 않습니다.','The repulsion of the net charge left on every atom is '+sci(SK.qdR,2)+'× gravity, so gas cannot clump. No stars or galaxies form.'),t,g,5);}return;} /* 양성자·전자 전하 불균형: 같은 물질끼리 밀어내는 힘이 중력보다 크면 별이 생기지 않음 */
    if(g.Mh>=mCool(z,g.vth)&&(g.u0==null||g.Mh>4.2e5)&&S.Tc<1500*LAW.alpha*LAW.alpha*(LAW.me||1))formGalaxy(g,t);return;} /* 재결합 뒤 가스가 배경 복사에서 풀려나야 뭉칠 수 있음 */
  if(!S.flags.firstGal&&g.Mh>=mCool(z,1)){S.flags.firstGal=true;emit('cosmo',_t[247],g.name+' · '+fmtMass(g.Mh)+_t[248],t,g,5);}
  baryons(g,t,h,dMdt,sat||g.merging,z);const hot=!sat&&!g.merging&&S.gR.y>-0.5; /* 가스가 천천히 식는 큰 헤일로 */
  /* 씨앗 블랙홀: 별이 10억 M☉을 넘으면 10만 M☉ (씨앗의 질량과, 그보다 가벼운 블랙홀만 있어도 씨앗을 두는 조건은 유체 계산과 같음. 유체 계산은 별 100만 M☉부터). 첫 별이 남긴 수십 M☉짜리만 있던 은하도 마찬가지 */
  if(g.Mbh<1e5&&g.Ms>1e9&&t<100){g.Mbh=1e5;g.bhName=g.name+_t[165];hist(g,t,_t[283]);}
  /* 가스가 많은 원반은 스스로 뭉쳐 흔들리며 가스를 가운데로 흘려보냄 (바이얼런트 디스크 불안정: Dekel 외 2009, Bournaud 외 2011) → 헤일로가 한 번 무너지는 시간의 두 배마다 한 번꼴로 블랙홀이 자람 */
  if(g.Mbh>1e4&&g.qsoUntil<t&&h<1&&(g.Mg/(g.Mg+g.Ms+1)>0.3||S.vr.kV*Math.cbrt(g.Mh)>bhV())&&g.Mbh<0.5*kingM(g.Vp/1.4142)&&rnd()<0.5*h/S.vr.td)igniteQSO(g,t,_t[284]);
  /* 별 형성이 멈춘 은하: 별 질량당 별 형성률이 0.2/우주 나이보다 작음 (Pacifici 외 2016 등의 구분). 유체 계산에서는 무거운 헤일로의 가스가 충격파로 뜨거워지고 블랙홀이 식는 것을 막아 저절로 일어남 */
  {const q=g.sfr*1e9*t/Math.max(g.Ms,1),st=sat&&t>g.tInf+g.qDel;
    if(!g.quenched){if(g.Ms>1e8&&t>1&&((hot||sat||g.merging)&&q<0.2||st)){g.quenched=true;g.tS=t;if(st)g.Mg*=0.2;
      hist(g,t,st?XL('은하단의 뜨거운 가스 속을 지나며 가스를 잃어 별 형성이 멈춤','Lost its gas while moving through the hot gas of its cluster; star formation stopped'):g.Mbh>1e7?_t[285]:_t[286]);
      if(g.Ms>1e9)emit('evo',_t[287],g.name+_t[288],t,g,2,true);}}
    else if(q>0.6&&!sat){g.rS*=puff(g,t);g.quenched=false;hist(g,t,XL('식은 가스가 다시 모여 별 형성이 되살아남','Cooled gas gathered again and star formation revived'));}}
  galRadii(g,z);morphStep(g,t,z,h);
}
/* 은하마다 별이 태어난 역사: 시각을 40칸(칸마다 1.2배)으로 나눠 태어난 별의 질량과 그 중원소를 적어 둠. 합쳐진 은하의 별도 제 역사째로 더함.
   크게 확대한 은하를 별로 채울 때(LS) 별의 나이와 색이 여기서 나옴. 계산에는 되먹이지 않음 */
const SHN=40,SHT=0.1,SHQ=Math.log(1.2);let _shT=-1,_shI=0;
function shAdd(g,t,m,Z){if(!(m>0))return;if(t!==_shT){_shT=t;_shI=clamp(Math.ceil(Math.log(Math.max(t,1e-9)/SHT)/SHQ),0,SHN-1);}const a=g.sh||(g.sh=new Float32Array(2*SHN));a[_shI]+=m;a[SHN+_shI]+=m*Z;}
function shMix(g,b,k){if(!b.sh){shAdd(g,Math.max(b.tMean||0,0.01),b.Ms*k/(1-RET),b.Z);return;}const a=g.sh||(g.sh=new Float32Array(2*SHN));for(let i=0;i<2*SHN;i++)a[i]+=b.sh[i]*k;}
const RET=0.41; /* 만들어진 별 가운데 항성풍과 초신성으로 곧 되돌아오는 질량의 비율 (샤브리에 IMF) */
/* 은하의 별·가스·금속.
   별 형성률: 헤일로 가스의 유체 계산에서 얻은 표 (PHYS.gasSF) → 헤일로의 깊이, 가스가 식는 시간, 자라는 빠르기, 우주의 나이 ÷ 떨어지는 시간으로 정해짐.
   가스: 원반의 별 형성 법칙(PHYS.discSF: 초신성과 자외선의 압력이 가스의 무게를 받침)으로 그만큼의 별을 만드는 데 필요한 양이 모임. 바람: 은하 원반 조각 계산(TIGRESS, Kim 외 2020)의 뜨거운 바람과, 초신성의 운동량이 원반의 성긴 곳에서 밀어내는 차가운 바람(Hayward & Hopkins 2017). 유체 계산과 같은 식 */
/* 별 형성률의 표: 시간이 2% 지날 때마다 새로 만듦 (그 사이의 변화는 1%보다 작음) */
function gasTab(vr,t){const R=S.gR,al=LAW.alpha,me=LAW.me||1,tR=reionOf(COS).tRe,tp=tR==null?0:t-tR;if(R&&R.vr===vr)return R;if(R&&Math.abs(t/R.t-1)<0.02&&R.f0===S.fb&&R.al===al&&R.me===me&&R.G===LAW.G&&(R.tp>0)===(tp>0))return R;const N=PHYS.gasRow(vr,S.fb*PHYS.gasIn(sigC(COS,LAW).lp.lag,S.D),al,me,tp);N.f0=S.fb;N.t=t;N.G=LAW.G;[N.um,N.us]=PHYS.gasU(vr.x);return S.gR=N;}
function baryons(g,t,h,dM,cut,z){
  const iv=g.iv,fI=imfR(),fbk=fI*(iv?iv.fb:1),lt=Math.log(Math.max(t,1e-3));
  const vr=S.vr,Mh=Math.max(g.Mh,1e5),Rh=vr.kR*Math.cbrt(Mh),Rg=Math.max(g.la*0.70711*Rh,g.Rd,0.02),ar=TAU*Rg*Rg; /* 가스 원반: 지금 떨어지는 가스의 각운동량 그대로 λR/√2 (유체 계산과 같음). 별은 헤일로가 작던 때부터 쌓여 더 안쪽에 있음 */
  const GR=gasTab(vr,t),um=GR.um,us=GR.us*0.63246,vs=g.vseed; /* 이 은하에 들어오는 가스의 오르내림: 유체 계산에 넣은 것과 같은 폭과 이어지는 시간을 갖는 다섯 파동의 합 */
  const u=um+us*(Math.sin(0.30*lt+vs%6301*1e-3)+Math.sin(0.92*lt+vs%6311*1e-3)+Math.sin(1.64*lt+vs%6317*1e-3)+Math.sin(2.59*lt+vs%6323*1e-3)+Math.sin(4.36*lt+vs%6329*1e-3));let sf=cut?0:PHYS.gasAt(GR,Mh,dM,fbk,g.uIn=u,vr)*SK.fGas; /* 목표 별 형성률 (M☉/Gyr) */if(SK.fSF<1)sf*=SK.fSF;if(iv)sf*=iv.sf*Math.min(iv.cool,1);
  /* 같은 조건에서도 남는 들쭉날쭉함(난류, 블랙홀의 켜짐과 꺼짐): 유체 계산이 예측에서 벗어난 분포 그대로. 식는 데 오래 걸리는 은하단에서는 대부분 별 형성이 멈춰 있고 가끔 크게 되살아남. 평균은 1 */
  if(sf>0){const w=clamp((GR.lv-2.4)/0.2,0,1),W=q=>vs%q*1e-3;let n=0; /* 얕은 헤일로에서는 나이의 약 0.2배마다 새로 바뀌고, 깊은 헤일로(블랙홀이 데움)에서는 더 오래 이어짐: 두 번 푼 유체 계산의 차이가 이어지는 시간 */
    if(w<1)n+=Math.sqrt(1-w)*0.7071*(Math.sin(lt+W(6203))+Math.sin(4*lt+W(6211))+Math.sin(7*lt+W(6217))+Math.sin(11*lt+W(6221)));
    if(w>0)n+=Math.sqrt(w)*(Math.sin(0.8*lt+W(6283))+0.8*Math.sin(2.6*lt+W(6271))+0.5*Math.sin(7*lt+W(6257)));sf*=PHYS.gasBurst(GR.lv,GR.y,n);}
  /* 원반의 별 형성 속도와 바람 η (별 1만큼마다 나가는 가스): 시간이 10% 지나거나 가스가 크게 달라질 때 다시 풀고, 그 사이는 기울기로 */
  const Mg0=Math.max(g.Mg,1e-4*S.fb*Mh);let lx=Math.log(Mg0);
  if(t>g.cE||Math.abs(lx-g.sM)>0.4){const o=PHYS.discSF(Mg0,g.Ms,g.Z/0.0142,Rg,Rh,vr.kV*Math.cbrt(Mh),g.cn,LAW.G,LAW.alpha*LAW.alpha*(LAW.me||1)),l=Math.log(Math.max(g.sfr/ar,1e-7)),es=390*Math.exp(0.2*l); /* 뜨거운 바람의 비에너지, 10³ (km/s)² */
    g.cE=t*1.1;g.sM=lx;g.sL=o[0]-Math.log(Math.max(fbk,0.02));g.sN=Math.max(o[1],0);g.hw=es>1.05e-3*o[3]?1:0;g.eta=0.256*Math.exp(-0.08*l)*g.hw+o[2];} /* 뜨거운 바람이 원반의 중력을 못 벗어나면(o[3]: 오르는 데 드는 에너지) 바람도, 바람에 실려 나가는 금속도 없음 */
  const eta=Math.min(g.eta*fbk,60),ko=1-RET+eta;
  /* 그만큼의 별을 만드는 데 필요한 가스 */
  const lr=g.sL+g.sN*(lx-g.sM);let td=Math.exp(-lr),Mt=0;const cap=0.45*S.fb*Mh;
  if(sf>0)Mt=Math.min(cap,Mg0*Math.exp(clamp(Math.log(sf*td/Mg0)/(1+g.sN),-3,3)));
  /* 필요한 가스는 헤일로 안쪽(반지름의 10%)에서 떨어지는 시간 약 0.2 t_dyn 안에 채워짐 (유체 계산과 같음). 뒤의 한계는 바리온이 모자라지 않게 하는 안전장치일 뿐이고, 가스가 모자라 별이 덜 생기는 정도는 이미 표에 들어 있음 */
  const I=sf>0?clamp(ko*sf+(Mt-g.Mg)/Math.max(0.2*vr.td,h),0,Math.max(0,S.fb*Mh-g.Ms-g.Mg)/Math.max(0.5*vr.td,h)):0;
  if(sf>0&&GR.y>0.5&&g.Mg>Mt)g.Mg-=(g.Mg-Mt)*(1-Math.exp(-4*h/vr.td)); /* 뜨거운 헤일로 속의 남는 찬 가스는 데워져 헤일로로 돌아감 (유체 계산에서 별 형성이 유입을 바로 따라감) */
  if(g.burstUntil>t)td/=3;if(iv)td/=Math.max(iv.sf,1e-3);if(SK.fSF<1)td/=Math.max(SK.fSF,0.02);g.td=td;
  /* 블랙홀: 에딩턴 한계로 자라다가, 밀어내는 힘이 가스의 무게를 이기는 질량에서 멈춤 (King 2003: f_g·κ·σ⁴/πG²) */
  if(g.qsoUntil>t&&g.Mbh>0){const d=Math.min(g.Mbh*(Math.exp(Math.min(h/0.045,30))-1),0.08*g.Mg,Math.max(0,kingM(g.Vp/1.4142)-g.Mbh));g.Mbh+=d;g.Mg-=d*4;if(g.Mg<0)g.Mg=0;}
  const k=ko/td,ek=Math.exp(-k*h),Mg1=g.Mg*ek+I/k*(1-ek),formed=Math.max(0,(g.Mg-Mg1+I*h)/ko);
  const y=SK.nofus?0:YZ*(1-0.5*g.hw)*fI*(1-0.95*SK.pf)*(0.4+0.6*SK.fCO); /* 탄소·산소가 금속의 약 60% */
  /* 은하로 떨어지는 가스에 섞인 금속 (은하의 몇 배인지): 유체 계산 전체에서 잰 값. 헤일로가 빨리 자랄 때는 금속 없는 새 가스가 많아 낮고, 성장이 느려지면 바람에 실려 나갔다 되돌아오는 가스가 대부분이라 높음. 바람 η가 셀수록 되돌아오는 몫이 큼 */
  const zin=Math.min(0.215+0.478*clamp(-0.4342945*Math.log(Math.max(dM/Mh*vr.td,1e-9)),0.2,1.2)+0.31*Math.pow(Math.log(1+Math.min(eta,40))/3.6,3),0.95);
  let Mz1=g.Z*g.Mg+y*formed-g.Z*ko*formed+zin*g.Z*I*h;
  if(!g.enriched){if(t-g.tForm>0.008)g.enriched=true;else Mz1=0;}
  g.Mg=Math.max(Mg1,0);g.Z=g.Mg>0?clamp(Mz1/g.Mg,g.Z>0?Math.min(g.Z,1e-6):0,0.04*(1-0.95*SK.pf)):g.Z;
  const m0=Math.max(g.Ms,0),dm=(1-RET)*formed;if(dm>0)g.tMean=((g.tMean||t)*m0+t*dm)/(m0+dm);g.Ms+=dm;shAdd(g,t+h/2,formed,g.Z);g.cumFormed+=formed;g.formedAcc+=formed;g.sfr=formed/h/1e9;{const kk=1-Math.exp(-h/Math.max(0.05,0.15*t));g.sfrV=g.sfrV<0?g.sfr:g.sfrV+(g.sfr-g.sfrV)*kk;}
}
/* 초신성이 데운 가스가 헤일로의 뜨거운 가스보다 가벼워 떠오르는 동안은 블랙홀 둘레에 가스가 모이지 못함. 헤일로가 이 속도(km/s)를 넘으면 떠오르지 못하고 블랙홀이 빨리 자람 (Bower 외 2017). 유체 계산과 같은 식 */
const bhV=()=>128*Math.pow(3/(4*Math.PI*S.vr.kR**3)/1.29e4,0.125);
const kingM=sg=>1.99e9*S.fb*Math.pow(sg/200,4)/(LAW.G*LAW.G); /* 헤일로가 등온 구가 아니면 회전 곡선의 꼭대기 속도로 σ = V_pk/√2 (McQuillin & McLaughlin 2012).  f_g·κσ⁴/(πG²), κ = 0.346 cm²/g (전자 산란). 우리 우주에서 σ = 200 km/s이면 3.1×10⁸ M☉ */
const YZ=0.02; /* 별 1 M☉이 생길 때 초신성이 내놓는 금속 (M☉). 뜨거운 바람이 부는 은하에서는 그 절반이 바람에 실려 나감 */
function igniteQSO(g,t,why){
  g.qsoStart=t;{const u=rr(0.04,0.15);g.qsoUntil=t+Math.max(u,Math.min(0.35,0.045*Math.log(Math.max(kingM(g.Vp/1.4142)/Math.max(g.Mbh,1),1)))*(0.7+4*(u-0.04)));} /* 에딩턴 한계로 자라 스스로 가스를 밀어낼 때까지 */
  hist(g,t,_t[289]+why+_t[290]+fmtMass(g.Mbh)+_t[291]);
  if(g.Mbh<1e6&&S.flags.firstQSO)return qsoEnd(g);
  if(!S.flags.firstQSO){S.flags.firstQSO=true;emit('cosmo',_t[292],(g.bhName||g.name)+_t[293],t,g,5);}
  else emit('bh',_t[294],(g.bhName||g.name+_t[165])+' · '+fmtMass(g.Mbh)+' · '+why,t,g,3);
  qsoEnd(g);
}
function qsoEnd(g){const t=g.qsoUntil;sched(t,()=>{if(!g.dead)hist(g,t,_t[295]+fmtMass(g.Mbh));});}
/* 원반이 한 바퀴 도는 시간 (10억 년): 차가운 가스의 85%를 담는 반지름(지수 원반 눈금의 3.372배, 눈금 = λR/√2)에서 헤일로의 속도로. 헤일로 질량과 무관 */
const discT=g=>TAU*3.372*0.70711*(g.la>0?g.la:0.035)*S.vr.kR/S.vr.kV/1.0227;
/* 원반이 살아남는가: 회전축을 뒤집을 만한 병합 사이의 시간 ÷ 원반이 한 바퀴 도는 시간 (Dekel 외 2020, 식 1~16). 1보다 크면 다음 병합 전에 원반이 자리 잡음 → 어느 때에나 헤일로가 약 (1~2)×10¹¹ M☉을 넘으면 원반.
   은하마다 다른 것: 자라는 빠르기(M/Ṁ, 성장사가 없으면 평균인 식 4)와 스핀 λ, 둘 다 이 은하의 값. 은하에 모인 보통 물질의 몫은 그 논문의 식 10, 12 (유체 계산에서 가스가 별보다 많은 정도는 (1+z)에 비례, 들어온 양을 넘지 못함). 은하 모양의 관측에 맞춘 수는 없음 */
function discQ(g,z){const m=g.Mh/1e11,f=Math.max(S.fb,1e-3);return Math.min(3.162e-3*m*Math.max(1,1.76*(1+z)*Math.pow(m,-0.28)),f)/f*(g.dM>0?g.Mh/g.dM:30*Math.pow(1+z,-2.5)*Math.pow(m,-0.1))/discT(g);}
/* 큰 병합의 질량비 ξ (0.3~1)의 누적 분포와, 적색편이 1마다의 횟수 (Fakhouri, Ma & Boylan-Kolchin 2010: 적색편이 0~15의 N체 계산) */
let _mrC=null;const mergeCdf=()=>{if(!_mrC){const X=[],N=[];let n=0;for(let i=0;i<=40;i++){const x=0.3*Math.pow(1/0.3,i/40);if(i)n+=0.0104*Math.pow(x,-1.995)*Math.exp(Math.pow(x/9.72e-3,0.263))*x*Math.log(1/0.3)/40;X.push(x);N.push(n);}_mrC={X,N,n};}return _mrC;};
/* 따로 그리지 않는 큰 병합: 적색편이 3보다 이른 때(목록의 짝은 3부터)와 오늘날 10¹¹·⁵ M☉ 이하인 은하. 같은 병합률로 은하마다 때를 정하고, 역학적 마찰로 가라앉는 시간(Boylan-Kolchin 외 2008) 뒤에 합쳐짐. 모양만 바꿈: 별 형성률의 표는 헤일로로 들어온 보통 물질 전부가 이 은하로 오는 것으로 셈하므로, 짝이 가져온 별을 더하면 같은 물질을 두 번 셈. 난수는 은하의 번호(vseed)에서만 나와 다른 계산의 난수를 바꾸지 않음 */
const eRnd=(g,k)=>{let x=Math.imul((g.vseed|0)^Math.imul(k+1,0x9E3779B1),0x5F356495);x=Math.imul(x^(x>>>15),0x2C1B3C6D);x=Math.imul(x^(x>>>12),0x297A2D39);return(((x^(x>>>15))>>>0)+0.5)/4294967296;};
let _zG={D:-1,z:0};const zGrow=()=>{if(_zG.D!==S.D)_zG={D:S.D,z:zsOf(LAW.Q*S.D/Math.max(S.Dref,1e-30))};return _zG.z;};
function earlyMerge(g,t){
  const z=zGrow(),z0=g.zL;g.zL=z;
  if(g.eQ&&t>=g.eQ[0][0]){const [,x]=g.eQ.shift();if(!g.eQ.length)g.eQ=null;
    g.nMerge++;g.nMajor++;g.lastMajor=t;g.bar=false;
    g.morph=g.Mg>0.25*g.Ms?'pec':x>1/2.2||g.morph==='E'?'E':g.quenched?'S0':'disk';if(g.morph==='E'&&g.Ms<3e9)g.morph='dE';if(g.morph==='E'||g.morph==='dE'){g.rS=mergeSize(g,{Ms:g.Ms*x,Mg:g.Mg*x,Rd:g.Rd*Math.cbrt(x),Re:0,morph:'disk'});g.tS=t;}else if(g.morph!=='pec')g.bt=Math.min(0.7,g.bt+0.25);
    g.visVer++;hist(g,t,_t[305]+': '+XL('비슷한 은하','a similar galaxy')+_t[313]+(1/x).toFixed(1)+') → '+MORPH_KO[g.morph]);}
  if(!(z0>z)||!(z>3||g.lF<=11.5))return;
  const C=mergeCdf();if(!g.eK)g.eT=-Math.log(eRnd(g,g.eK++));
  g.eN+=C.n*Math.pow(g.Mh/1e12,0.133)*Math.pow(1+z,0.0993)*(z0-z);
  while(g.eN>=g.eT){const x=PHYS.interp(C.N,C.X,eRnd(g,g.eK++)*C.n),m=1/x;(g.eQ||(g.eQ=[])).push([t+0.0216*Math.pow(m,1.3)/Math.log(1+m)*2.6/Math.max(S.H,1e-3),x]);g.eT-=Math.log(eRnd(g,g.eK++));if(g.eQ.length>1)g.eQ.sort((a,b)=>a[0]-b[0]);}
}
function morphStep(g,t,z,h){
  const u=(g.vseed%997)/997,live=!g.merging&&!(g.tInf!=null&&t>g.tInf); /* 큰 은하나 은하단에 끌려 들어간 뒤에는 모양을 그대로 둠 */
  if(live)earlyMerge(g,t);
  const ir=g.morph==='irr'||g.morph==='dIrr',tD=discT(g),q=live&&!g.quenched?discQ(g,z):-1;
  /* 원반이 자리 잡거나 흩어지는 데는 한 바퀴 도는 시간이 걸림: 조건이 그동안 이어져야 모양이 바뀜 */
  if(q>=0&&(ir&&q>1||g.morph==='disk'&&q<1)){if(g.qT<0)g.qT=t;else if(t-Math.max(g.qT,g.lastMajor)>tD){g.qT=-1;g.visVer++;if(ir){g.morph='disk';g.bt=Math.max(g.bt,0.05);hist(g,t,_t[296]);}else{g.morph='irr';g.bar=false;hist(g,t,XL('병합이 잦아 원반이 자리 잡지 못하고 흩어짐','Frequent mergers scattered the disk before it could settle'));}}}
  else g.qT=-1;
  if(g.morph==='irr'&&g.Ms<1e9&&t>1.5){g.morph='dIrr';g.visVer++;}
  else if(g.morph==='dIrr'&&g.Ms>1.2e9){g.morph='irr';g.visVer++;}
  /* 타원은하도 가스를 계속 받으면 새 별이 원반을 이룸: 마지막 큰 병합 뒤에 태어난 별이 그때까지의 별(팽대부)보다 많아지면 다시 원반은하 */
  if(g.morph==='E'||g.morph==='dE'){if(!(g.mB>0)||g.tB!==g.lastMajor){g.mB=g.Ms;g.cB=g.cumFormed;g.tB=g.lastMajor;}
    else{const d=(1-RET)*(g.cumFormed-g.cB);if(d>g.mB&&q>1&&t-g.lastMajor>tD){g.morph='disk';g.bt=clamp(1-d/g.Ms,0.05,0.5);g.mB=0;g.visVer++;hist(g,t,_t[300]);}}}
  else g.mB=0;
  if(g.morph==='disk'){const b=0.05+0.2*u*clamp(Math.log10(Math.max(g.Ms,1)/5e9),0,1.5)+0.06*clamp(Math.log10(Math.max(g.Ms,1)/1e10),0,1.5);if(b>g.bt)g.bt=b; /* 무거운 원반은하일수록 중심 팽대부의 비중이 큼 */
    if(!g.bar&&t>1.5&&t-g.lastMajor>1&&h<1&&rnd()<(t<3.4?0.1:t<6?0.08:0.1)*h){g.bar=true;g.visVer++;hist(g,t,_t[297]);} /* 막대 비율: 적색편이 3~4에서 약 7%, 2~3에서 8%, 1~2에서 16% (Le Conte 외 2024, 2025), 오늘날 절반 안팎 */
    if(g.quenched&&g.Mg<0.03*g.Ms){g.morph='S0';g.visVer++;hist(g,t,_t[298]);}}
  /* 병합으로 흐트러진 모양은 원반이 한 바퀴 도는 동안 남음 */
  if(g.morph==='pec'&&t-g.lastMajor>tD){const gas=g.Mg>0.25*g.Ms&&!g.quenched;g.morph=gas?(!live||q>1?'disk':'irr'):g.Ms>3e9?'E':'dE';if(g.morph==='disk')g.bt=Math.max(g.bt,0.2);g.visVer++;if(g.morph!=='irr')hist(g,t,gas?_t[300]:_t[299]);}
  if((g.morph==='dIrr'||g.morph==='irr')&&g.quenched){g.morph=g.Ms>3e9?(u<0.5?'S0':'E'):'dE';g.visVer++;}
  // 구상성단 (초기 은하에서 형성)
  const want=clamp(Math.floor((Math.log10(Math.max(g.Ms,1))-8.3)*1.6),0,6);
  if(g.gcN<want&&t<5&&(S.nGc||0)<6000){g.gcN++;spawnNebula(g,'gc',rr(1.5,6)*Math.max(g.Rd,0.6),rr(0,TAU),t,Infinity,null);}
}

/* ---------------- 은하 병합 ---------------- */
const wrap=d=>d; // 닫힌 경계: 주기 경계(반복) 없음
const CX=BOX/2,CY=BOX/2;let RAD=BOX/2; // 원형 경계 (지름 BOX). 바깥 은하의 계산(W2)에서는 10,000 Mpc 전체의 반지름
const inDisk=(x,y,m)=>Math.hypot(x-CX,y-CY)<=RAD-(m||0);
function startMerge(host,sat,t){
  const ratio=Math.max(host.Mh,1)/Math.max(sat.Mh,1);
  const H=Math.max(Math.abs(S.H),1e-3),tdf=clamp(0.0216*Math.pow(ratio,1.3)/Math.log(1+ratio)*2.6/H,0.1,1e6); /* 동역학적 마찰 시간 (Boylan-Kolchin 외 2008, 원궤도 비율 0.5). 가벼운 위성은 우주의 나이보다 오래 걸려 지금도 돌고 있음 */
  const ox=wrap(sat.x-host.x),oy=wrap(sat.y-host.y);
  sat.merging={host,t0:t,T:tdf,r0:Math.max(Math.hypot(ox,oy),0.02),ang0:Math.atan2(oy,ox),spin:rnd()<0.5?1:-1,ratio};
  sat.vx=sat.vy=0;host.sats.push(sat);
  for(const s2 of sat.sats){if(s2.dead)continue;const m=s2.merging;m.host=host;const ox2=wrap(s2.x-host.x),oy2=wrap(s2.y-host.y);m.r0=Math.hypot(ox2,oy2);m.ang0=Math.atan2(oy2,ox2);const rem=Math.max(0.05,(1-(t-m.t0)/m.T)*m.T);m.t0=t;m.T=rem;host.sats.push(s2);}
  sat.sats=[];
  if(sat.formed&&host.formed&&(ratio<10||tdf<30)){hist(host,t,sat.name+_t[301]+ratio.toFixed(1)+')');hist(sat,t,host.name+_t[302]);
    if(ratio<4)emit('merge',_t[303],host.name+' ↔ '+sat.name+_t[304],t,sat,2,true);}
}
function mergeStep(sat,t){
  const m=sat.merging,host=m.host;if(host.dead){sat.merging=null;return;}
  const p=(t-m.t0)/m.T;
  if(p>=1){completeMerge(host,sat,t);return;}
  const r=m.r0*Math.pow(1-p,1.2),ang=m.ang0+m.spin*TAU*2.2*Math.pow(p,0.8);
  sat.x=host.x+r*Math.cos(ang);sat.y=host.y+r*Math.sin(ang);
  if(m.ratio<4&&p>0.55&&!m.burst){m.burst=true;if(sat.formed&&host.formed){host.burstUntil=Math.max(host.burstUntil,t+0.15);sat.burstUntil=t+0.15;}}
}
/* 끌려온 은하의 별 가운데 큰 은하에 남는 몫. 나선을 그리며 가라앉는 동안 큰 은하의 조석력이 조석 반지름 r_t = r·σ_s/(√2·σ_h) (등온 구, 원궤도) 바깥의 별을 뜯어냄.
   큰 은하의 별이 있는 범위(반광 반지름의 5배)에 닿기 전에 뜯긴 별은 은하 사이에 흩어져 은하단 내부광이 됨. 별의 분포: 원반은 지수, 타원은하는 Hernquist */
function keepStars(h,s){const vr=S.vr,Vh=Math.max(h.Vc,vr?vr.kV*Math.cbrt(h.Mh):0,1),Eh=h.morph==='E'||h.morph==='dE',Es=s.morph==='E'||s.morph==='dE',rt=5*(Eh?h.Re:1.678*h.Rd)*Math.min(s.Vc/Vh,1)*0.7071;
  if(Es){const a=Math.max(s.Re,0.02)/1.8153;return Math.pow(rt/(rt+a),2);}const x=rt/Math.max(s.Rd,0.02);return 1-(1+x)*Math.exp(-x);}
function completeMerge(host,sat,t){
  if(godFrozenGal(host)||godFrozenGal(sat)){if(!sat.godWait){sat.godWait=true;sched(t+0.05,()=>{sat.godWait=false;if(!sat.dead&&!host.dead)completeMerge(host,sat,Math.max(S.t,t+0.05));});}return;} // 신의 가호를 받는 은하는 병합되지 않음 (가호가 끝나면 다시 진행)
  const ratio=Math.max(host.Mh,1)/Math.max(sat.Mh,1),major=ratio<4,z=S.z;
  host.sats=host.sats.filter(x=>x!==sat);
  const grow=!host.mah||S.contracting; /* 성장사(mah)에는 병합으로 얻는 질량이 이미 들어 있음 */
  if(!sat.formed){if(grow){host.Mh+=sat.Mh;host.Mfin+=sat.Mfin;}if(host.script)host.MhAdd=(host.MhAdd||0)+sat.Mh;sat.dead=true;sat.mergedInto=host;sat.deathT=t;return;}
  if(!host.formed)formGalaxy(host,t);
  S.stats.gmerge++;host.nMerge++;const rS0=host.script?0:mergeSize(host,sat);
  if(host.script){host.MhAdd=(host.MhAdd||0)+sat.Mh;host.MsAdd=(host.MsAdd||0)+sat.Ms;host.Ms+=sat.Ms;shMix(host,sat,1);}
  else{if(sat.Ms>0){const a=host.tMean||t,b=sat.tMean||t;host.tMean=(a*Math.max(host.Ms,0)+b*sat.Ms)/(Math.max(host.Ms,0)+sat.Ms);}if(grow){host.Mh+=sat.Mh;host.Mfin+=sat.Mfin;}{const kp=keepStars(host,sat);host.Ms+=sat.Ms*kp;shMix(host,sat,kp);}host.Mg+=sat.Mg*(host.quenched?0.3:1);host.Z=(host.Z*host.Mg+sat.Z*sat.Mg)/Math.max(host.Mg+sat.Mg,1);}
  const typ=major?_t[305]:_t[306];
  if(!host.script&&rS0>0){host.rS=rS0;host.tS=t;}
  if(sat.Mbh>0){if(host.Mbh>0){const m2=sat.Mbh,nm2=sat.bhName||sat.name+_t[165];
      if(LAW.gw){const d=rr(0.1,1.0);hist(host,t,_t[307]);host.bhBin={m:m2,name:nm2,t:t+d};sched(t+d,()=>smbhMerge(host,m2,nm2,t+d));}
      else{hist(host,t,_t[308]);host.bhBin={m:m2,name:nm2,t:Infinity};}}
    else{host.Mbh=sat.Mbh;host.bhName=host.bhName||host.name+_t[165];}}
  if(major){host.nMajor++;host.lastMajor=t;host.burstUntil=t+0.2;host.morph=host.Mg>0.25*host.Ms?'pec':ratio<2.2||host.morph==='E'?'E':host.quenched?'S0':'disk';if(host.morph==='S0'||host.morph==='disk')host.bt=Math.min(0.7,host.bt+0.25); /* 가스가 많은 병합은 원반이 되살아나고(Hopkins 외 2009), 가스가 적고 질량이 비슷한 병합은 타원은하를 남김 */host.bar=false;host.qE=rr(0.3,1);host.visVer++;
    if(host.Mbh>1e5&&host.Mg>0.05*host.Ms&&!host.script)igniteQSO(host,t,_t[309]);}
  else host.bt=Math.min(0.7,host.bt+0.06/Math.sqrt(ratio));
  /* 병합이 거듭되어 별의 절반 넘게 중심 팽대부에 모이고 가스가 거의 없으면 원반이 남지 않음 (Bournaud 외 2007) */
  let toE=false;if((host.morph==='S0'||host.morph==='disk')&&!host.script&&host.bt>0.5&&host.Mg<0.1*host.Ms){host.morph='E';host.bar=false;host.qE=0.3+0.7*((host.vseed%991)/991);host.visVer++;toE=!major;}
  galRadii(host,z);
  for(const s of sat.stars){s.g=host;host.stars.add(s);if(major){s.r=Math.abs(gauss())*(host.Re+host.Rd)*1.2;s.th=rr(0,TAU);s.dir=rnd()<0.5?1:-1;}else{s.r=rr(1.2,4)*host.Rd;s.th=rr(0,TAU);}
    if(s.famous||s.custom)hist(s,t,_t[310]+host.name+_t[311]+s.r.toFixed(0)+' kpc)');}
  if(major)for(const s of host.stars){if(sat.stars.has(s))continue;s.r*=rr(0.7,1.6);s.th=rr(0,TAU);s.dir=rnd()<0.5?1:-1;if(s.famous||s.custom)hist(s,t,_t[312]+s.r.toFixed(0)+' kpc)');}
  for(const n of sat.nebs){n.g=host;host.nebs.add(n);n.r=n.type==='gc'?rr(2,10)*host.Rd:rr(1,3)*host.Rd;}
  host.gcN+=sat.gcN;
  sat.stars=new Set();sat.nebs=new Set();
  hist(host,t,typ+': '+sat.name+_t[313]+ratio.toFixed(1)+')'+(major?' → '+MORPH_KO[host.morph]:''));
  if(toE)hist(host,t,XL('작은 병합이 거듭되며 원반이 흩어져 타원은하가 됨','Repeated small mergers scattered its disk and left an elliptical galaxy'));
  hist(sat,t,host.name+_t[314]);
  sat.dead=true;sat.mergedInto=host;sat.deathT=t;
  const me=emit('merge',sat.mergeTitle||(major?_t[315]:_t[316]),host.name+' + '+sat.name+' · '+typ+_t[317]+ratio.toFixed(1)+')'+(major?' → '+MORPH_KO[host.morph]+_t[318]:''),t,host,major?4:2,!major&&sat.Ms<1e8);me.ref2=sat;
}
function smbhMerge(g,m2,nm2,t){
  if(g.dead)return;
  const m1=g.Mbh,Mt=(m1+m2)*(1-PHYS.bhMerge(m1,m2).f);
  emit('bh',_t[319],(g.bhName||g.name)+' + '+nm2+' · '+fmtMass(m1)+' + '+fmtMass(m2)+' → '+fmtMass(Mt)+_t[320],t,g,4);
  hist(g,t,_t[321]+nm2+_t[322]+fmtMass(Mt));g.Mbh=Mt;g.bhBin=null;S.stats.gw++;
  if(g.script&&g.script.bhAdd!==undefined)g.script.bhAdd+=m2;
}

/* =====================================================================
   국부 은하군 (실제 우주 법칙일 때만 · 관측 기반 보정)
   ===================================================================== */
function solveCycloid(x){let e=Math.cbrt(6*x);if(x>3)e=Math.PI+(x-Math.PI)*0.6;for(let i=0;i<40;i++){const f=e-Math.sin(e)-x,d=1-Math.cos(e);if(Math.abs(d)<1e-9)break;e-=f/d;e=clamp(e,1e-6,TAU);}return e;}
const LG={};
function m31Sep(t){
  if(t<LG.tc){const e=solveCycloid(t/LG.B);return Math.hypot(LG.A*(1-Math.cos(e)),LG.fly?LG.rp*Math.min(1,t/3):0);}
  if(LG.fly){const u=t-LG.tc;if(u<LG.tc){const e=solveCycloid(u/LG.B);return Math.hypot(LG.A*(1-Math.cos(e)),LG.rp);}
    return t<LG.tm?LG.rp*Math.pow(1-(u-LG.tc)/(LG.tm-2*LG.tc),0.7)+0.002:0;}
  if(t<LG.tm)return 0.14*Math.sin(Math.PI*(t-LG.tc)/(LG.tm-LG.tc))+0.004;
  return 0;
}
function sfrScript(key,t){
  switch(key){
    case 'MW':{if(t<0.25)return 0;let v;if(t<=T0)v=(1.4+11*Math.exp(-Math.pow((t-3.5)/2.6,2)))*Math.min(1,(t-0.25)/0.8);else if(t<LG.tm)v=1.4*Math.exp(-(t-T0)/6);else v=0.5*Math.exp(-(t-LG.tm)/2);return v;}
    case 'M31':{if(t<0.22)return 0;return(0.25+25*Math.exp(-Math.pow((t-2.8)/2.2,2)))*Math.min(1,(t-0.22)/0.8)*(t>T0?Math.exp(-(t-T0)/5):1);}
    case 'LMC':{if(t<0.55)return 0;return(0.18+0.35*Math.exp(-Math.pow((t-2.5)/2.5,2))+0.25*Math.exp(-Math.pow((t-T0+0.5)/0.6,2)))*Math.min(1,(t-0.55)/0.5);}
    case 'GSE':{if(t<0.35)return 0;return 1.2*Math.exp(-Math.pow((t-1.8)/1.0,2))+0.05;}
  }return 0;
}
/* 별 질량, 헤일로 질량, 금속량, 중심 블랙홀, 오늘날 차가운 가스 질량 (M☉): 우리은하 Licquia & Newman 2015 · Cautun 외 2020 · GRAVITY 2022 · Kalberla & Kerp 2009, 안드로메다 Braun 외 2009 · Bender 외 2005, 대마젤란은하 van der Marel 외 2002 */
const SCRIPT_TARGET={MW:[5.2e10,1.3e12,1.0,4.3e6,1e10],M31:[1.0e11,1.5e12,1.15,1.4e8,8.5e9],LMC:[2.7e9,1.5e11,0.45,0,7e8],GSE:[6e8,2.9e11,0.12,0,3e8]};
function makeScripts(){for(const key in SCRIPT_TARGET){const tgt=SCRIPT_TARGET[key][0],tEnd=key==='GSE'?3.6:T0;let I=0;const n=3000;for(let i=0;i<n;i++){const t=(i+0.5)/n*tEnd;I+=sfrScript(key,t)*tEnd/n;}SCRIPT_TARGET[key].k=tgt/((1-RET)*I*1e9);SCRIPT_TARGET[key].td=SCRIPT_TARGET[key][4]/Math.max(sfrScript(key,tEnd)*SCRIPT_TARGET[key].k,1e-3);}}
function Zscript(t,mult){const x=1-Math.exp(-Math.pow(Math.max(t-0.2,0)/4.5,1.5));return ZSUN*mult*x/0.946;}
function scriptStep(g,t,h){
  const sc=g.script,key=sc.key,T=SCRIPT_TARGET[key],z=S.z;
  if(sc.offset){const o=sc.offset(t);const p=sc.parent;if(p&&!p.dead){g.x=p.x+o[0]/S.a;g.y=p.y+o[1]/S.a;}}
  const zz=Math.max(z,0);
  g.Mh=T[1]*Math.exp(-0.8*zz)+(g.MhAdd||0);
  if(!g.formed){if(t>=sc.tForm)formGalaxy(g,t);if(!g.formed)return;}
  const sfr=sfrScript(key,t)*T.k*(g.iv?g.iv.sf:1)*SK.fSF;const formed=sfr*1e9*h;
  const _m0=Math.max(g.Ms,0),_dm=(1-RET)*formed;if(_dm>0)g.tMean=((g.tMean||t)*_m0+t*_dm)/(_m0+_dm);g.sfr=sfr;g.Ms+=(1-RET)*formed;shAdd(g,t+h/2,formed,g.Z);g.formedAcc+=formed;g.cumFormed+=formed;{const kk=1-Math.exp(-h/Math.max(0.05,0.15*t));g.sfrV=g.sfrV<0?g.sfr:g.sfrV+(g.sfr-g.sfrV)*kk;}
  g.Mg=Math.min(Math.max(0.01*g.Ms,sfr*T.td*Math.pow(1+zz,-1.2)),0.45*S.fb*g.Mh);
  g.Z=t<sc.tForm+0.02?Math.max(g.Z,0):Math.max(Zscript(t,T[2]),g.Z>0?g.Z:0);
  if(T[3]>0){const base=Math.max(1e3,T[3]*Math.pow((g.Ms-(g.MsAdd||0))/T[0],key==='M31'?1.2:1));g.Mbh=base+(sc.bhAdd||0);}
  if(sc.morph)sc.morph(g,t);
  galRadii(g,z);
  const want=clamp(Math.floor(Math.log10(Math.max(g.Ms,1))-6.5),0,8);if(g.gcN<want&&t<5){g.gcN++;spawnNebula(g,'gc',rr(1.5,6)*Math.max(g.Rd,0.6),rr(0,TAU),t,Infinity,null);}
}
function setMorph(g,m,bar,bt,t,text){if(g.morph!==m||g.bar!==bar){g.morph=m;g.bar=bar;if(bt!=null)g.bt=bt;g.visVer++;if(text)hist(g,t,text);}}
function buildLocalGroup(){
  /* 안드로메다의 앞날은 정해져 있지 않음: 지금 속도와 질량의 관측 오차 안에서 100억 년 안에 합쳐질 확률은 약 절반이고, 40~50억 년 안의 정면 충돌은 드묾(Sawala 외 2025).
     u < 0.5: 첫 통과(50~80억 년 뒤) 뒤 약 20억 년에 걸쳐 병합 · 나머지: 150~500 kpc 떨어져 스쳐 지나가고, 다음 접근에서 동역학적 마찰로 합쳐짐 */
  const u=rnd(),v=rnd();LG.fly=u>=0.5;LG.tc=T0+(LG.fly?5+3.5*v:(u<0.04?4:5+2.8*v));LG.rp=LG.fly?0.15+0.35*Math.pow((u-0.5)*2,1.5):0;LG.tm=LG.fly?2*LG.tc+2.5:LG.tc+1.6+0.6*v;
  LG.phi=0.9;LG.B=LG.tc/TAU;const e0=solveCycloid(T0/LG.B);LG.A=Math.sqrt(0.78*0.78-LG.rp*LG.rp)/(1-Math.cos(e0));
  makeScripts();
  const mw=newGal(BOX/2,BOX/2,1e8,{name:_t[323],cat:_t[324],spin:1,inc:0.8,pa:0.4,arms:2,pitch:0.24,qE:0.7});
  mw.script={key:'MW',tForm:0.25,bhAdd:0,rk:0.56,vk:1.08,morph:(g,t)=>{
    if(t>=LG.tm){if(g.morph!=='E')setMorph(g,'E',false,0.8,t,null);return;}
    if(t<1.6)setMorph(g,'irr',false,0.05,t,null);else if(t<5.6)setMorph(g,'disk',false,0.12,t,XL('빠르게 도는 원반이 자리 잡음 → 나선은하 (약 120억 년 전: Belokurov & Kravtsov 2022; Xiang & Rix 2022)','A fast-rotating disk settles → spiral galaxy (about 12 billion years ago: Belokurov & Kravtsov 2022; Xiang & Rix 2022)'));else setMorph(g,'disk',true,0.16,t,_t[326]);}};
  mw.bhName=_t[327];
  const m31=newGal(BOX/2,BOX/2,1e8,{name:_t[328],cat:'M31',mergeTitle:_t[329],spin:-1,inc:0.3,pa:0.65,arms:2,pitch:0.18});
  m31.script={key:'M31',tForm:0.22,parent:mw,bhAdd:0,offset:t=>{const r=m31Sep(t),ph=LG.phi+(t>LG.tc?1.6*(t-LG.tc)/(LG.tm-LG.tc):0);return[r*Math.cos(ph),r*Math.sin(ph)];},
    morph:(g,t)=>{if(t<2.3)setMorph(g,'irr',false,0.1,t,null);else setMorph(g,'disk',false,0.3,t,_t[330]);}};
  m31.bhName='M31*';
  const lmc=newGal(BOX/2,BOX/2,1e7,{name:_t[331],cat:'LMC',spin:1,inc:0.6,pa:1.2,arms:1,pitch:0.4,mergeTitle:_t[332]});
  lmc.script={key:'LMC',tForm:0.55,parent:mw,rk:0.68,vk:0.93,offset:t=>{let r,ph=2.4;const tm=T0+2.4;
      if(t<T0-1.2)r=1.15*Math.exp(COS.lnaOfT(t));else if(t<T0){const a1=Math.exp(COS.lnaOfT(T0-1.2))*1.15;const p=(t-(T0-1.2))/1.2;r=lerp(a1,0.05,Math.pow(p,0.75));ph+=0.6*p;}
      else if(t<tm){const p=(t-T0)/2.4;r=0.05*Math.pow(1-p,0.8)+0.001;ph+=0.6+TAU*2*p;}else r=0;return[r*Math.cos(ph),r*Math.sin(ph)];},
    morph:(g,t)=>{if(t<3)setMorph(g,'dIrr',false,0,t,null);else setMorph(g,'disk',true,0.05,t,_t[333]);}};
  const gse=newGal(BOX/2,BOX/2,1e7,{name:_t[334],cat:'GSE (Gaia-Sausage-Enceladus)',spin:1,inc:0.7,mergeTitle:_t[335]});
  gse.script={key:'GSE',tForm:0.35,parent:mw,offset:t=>{let r,ph=-1.2;if(t<2.6)r=Math.exp(COS.lnaOfT(t))/Math.exp(COS.lnaOfT(2.6))*0.25;else{const p=Math.min(1,(t-2.6)/1.0);r=0.25*Math.pow(1-p,1.1)+0.0005;ph+=TAU*1.5*p;}return[r*Math.cos(ph),r*Math.sin(ph)];},
    morph:(g,t)=>setMorph(g,'dIrr',false,0,t,null)};
  S.mw=mw;S.m31=m31;S.lmc=lmc;S.gse=gse;mw.solTh=0.0;
  S.galaxies.push(mw,m31,lmc,gse);
  sched(3.6,()=>{if(!gse.dead)completeMerge(mw,gse,3.6);});
  sched(T0+2.4,()=>{if(!lmc.dead)completeMerge(mw,lmc,T0+2.4);});
  if(LG.fly){const d=Math.round(LG.rp*1000),km=XL('약 '+Math.round(d*0.326)*10+'만 광년','about '+(d*3.26e-3).toFixed(2)+' million light-years');
    sched(LG.tc,()=>{emit('merge',XL('안드로메다 은하가 스쳐 지나감','Andromeda passes by'),XL(km+' 거리까지 다가왔다가 합쳐지지 않고 멀어짐 (100억 년 안에 합쳐질 확률은 약 절반: Sawala 외 2025)','Came within '+km+' and moved away without merging (about even odds of a merger within 10 billion years: Sawala et al. 2025)'),LG.tc,mw,4);const h=XL('와 '+km+' 거리로 스쳐 지나감',' passed at '+km);hist(mw,LG.tc,m31.name+h);hist(m31,LG.tc,mw.name+h);});}
  else sched(LG.tc,()=>{emit('merge',_t[336],_t[337],LG.tc,mw,4);hist(mw,LG.tc,_t[338]);hist(m31,LG.tc,_t[339]);mw.burstUntil=LG.tc+0.2;});
  sched(LG.tm,()=>{if(m31.dead)return;completeMerge(mw,m31,LG.tm);mw.name=_t[340];mw.cat=_t[341];mw.bhName=_t[327];mw.quenched=true;hist(mw,LG.tm,_t[342]);});
}
function famousDefs(){return[ /* Z: 태양에 대한 금속량. 시리우스와 베가는 관측된 밝기·크기(Bond 외 2017; Monnier 외 2012)에 맞는 값 */
  {key:'acenA',name:_t[343],M:1.079,Z:1.6,tb:T0-5.5,dth:0.0040,comp:'acenB',dr:0.0013,binA:23.4},
  {key:'acenB',name:_t[344],M:0.909,Z:1.6,tb:T0-5.5,dth:0.0040,dr:0.0013},
  {key:'prox',name:_t[345],M:0.122,Z:1.6,tb:T0-4.85,dth:0.0041,dr:0.0013,planets:{n:2,giants:0,hz:1}},
  {key:'trap',name:_t[346],M:0.09,tb:T0-7.6,dth:-0.0050,dr:0.01,planets:{n:7,giants:0,hz:3}},
  {key:'sun',name:_t[52],M:1.0,tb:T0-4.567,dth:0,dr:0,planets:{n:8,giants:4,hz:1,earth:true}},
  {key:'sirB',name:_t[347],M:5.1,Z:0.65,tb:T0-0.242,dth:-0.0010,dr:-0.0007,comp:'sirA',binA:19.8},
  {key:'sirA',name:_t[348],M:2.063,Z:0.65,tb:T0-0.242,dth:-0.0010,dr:-0.0007,planets:null},
  {key:'vega',name:_t[349],M:2.15,Z:0.5,tb:T0-0.7,dth:0.0024,dr:0.0042,planets:null},
  {key:'eta',name:_t[350],M:150,atNow:['lbv',0.1],dth:-0.24,dr:0.4},
  {key:'cyg',name:_t[351],M:100,death:T0-1e-4,fate:{sn:'fail',rem:'bh',mr:21.2},dth:0.07,dr:-0.1,comp:'hde',binA:0.244},
  {key:'hde',name:'HDE 226868',M:41.5,same:'cyg',dth:0.07,dr:-0.1},
  {key:'crab',name:_t[352],remName:_t[353],M:10,death:T0-9.7e-7,fate:{sn:'II-P',rem:'ns',mr:1.4},snName:_t[354],nebName:_t[355],nebLife:2e-4,dth:0.09,dr:0.12},
  {key:'rigel',name:_t[356],M:20,atNow:['bsg',0.2],dth:0.032,dr:-0.15},
  {key:'betel',name:_t[357],M:18,atNow:['rsg',0.03],dth:0.021,dr:-0.1},
  {key:'sk69',gal:'lmc',name:_t[358],M:18,Z:0.45,death:T0-1.68e-4,fate:{sn:'II-P',rem:'ns',mr:1.4},snName:_t[359],nebName:_t[360]},
];}
function scheduleFamous(){
  const defs=famousDefs(),byKey={};S.famousPlan=defs;
  for(const d of defs){
    const {st}=stagesFor(d.M,ZSUN*(d.Z||1),false);
    if(d.death!=null){let life=0;for(const x of st)if(isFinite(x.b))life=x.b;d.tb=d.death-life;}
    if(d.atNow){const x=st.find(q=>q.k===d.atNow[0]);d.tb=T0-(x.a+d.atNow[1]*(x.b-x.a));}
    byKey[d.key]=d;
  }
  for(const d of defs)if(d.same)d.tb=byKey[d.same].tb;
  for(const d of defs){
    sched(d.tb,()=>{
      const g=d.gal?S[d.gal]:S.mw;if(!g||g.dead)return;
      const s=makeStar(g,d.M,d.tb,{name:d.name,famous:true,key:d.key,Z:ZSUN*(d.Z||1),fate:d.fate,planets:d.planets!==undefined?d.planets:null});
      if(d.remName)s.remName=d.remName;if(d.snName)s.snName=d.snName;if(d.nebName)s.nebName=d.nebName;if(d.nebLife)s.nebLife=d.nebLife;
      if(d.gal){s.r=rr(0.5,2);s.th=rr(0,TAU);}else{s.r=8.2+(d.dr||0);s.th=g.solTh+d.dth;}
      s.dir=g.spin;S.famous[d.key]=s;
      addStar(s,d.tb,d.key==='sun'?_t[361]:_t[56]+g.name);
      if(d.comp&&S.famous[d.comp]){const c=S.famous[d.comp];s.comp=c;c.comp=s;s.binA=c.binA=d.binA||c.binA||20;hist(s,d.tb,_t[362]+c.name);hist(c,d.tb,_t[362]+s.name);}
      for(const k in byKey){if(byKey[k].comp===d.key&&S.famous[k]){const c=S.famous[k];s.comp=c;c.comp=s;s.binA=c.binA=byKey[k].binA||20;hist(s,d.tb,_t[362]+c.name);hist(c,d.tb,_t[362]+s.name);}}
      if(d.key==='sun'){emit('birth',_t[363],_t[364],d.tb,s,5);sunHistory(s);}
      else if(d.M>=8||d.key==='sirA'||d.key==='vega')emit('birth',d.name+_t[365],fmtMass(d.M),d.tb,s,3,true);
    });
  }
  sched(T0-0.002,()=>{const g=S.mw;if(g.dead)return;const n=spawnNebula(g,'hii',8.2+0.12,g.solTh+0.05,T0-0.002,0.012,null,_t[366]);if(n){hist(n,T0-0.002,_t[367]);S.famous.orion=n;}});
  sched(T0-0.6,()=>{const g=S.mw;if(g.dead)return;const n=spawnNebula(g,'oc',8.2+0.04,g.solTh-0.01,T0-0.6,0.9,null,_t[368]);if(n){n.mass=400;S.famous.hyades=n;}});
  sched(T0-0.1,()=>{const g=S.mw;if(g.dead)return;const n=spawnNebula(g,'oc',8.2+0.03,g.solTh+0.012,T0-0.1,0.4,null,_t[369]);if(n){n.mass=800;S.famous.pleiades=n;}});
  sched(1.0,()=>{const g=S.mw;if(g.dead)return;const n=spawnNebula(g,'gc',5.2,rr(0,TAU),1.0,Infinity,null,_t[370]);if(n){n.mass=3.9e6;n.q=gcQ(n.mass);n.Z=ZSUN*0.03;hist(n,1.0,_t[371]);S.famous.omega=n;}});
}
function sunHistory(s){
  const add=(dt,text,ev)=>sched(s.tb+dt,()=>{if(s.dead)return;hist(s,s.tb+dt,text);if(ev)emit('evo',ev,_t[372],s.tb+dt,s,3,true);});
  add(0.01,_t[373],_t[374]);
  add(0.03,_t[375]);
  add(0.8,_t[376],_t[377]);
  add(2.1,_t[378]);
  add(4.03,_t[379]);
  add(4.567-0.066,_t[380]);
  add(4.567-0.0003,_t[381],_t[382]);
  add(4.567+1.0,_t[383],_t[384]);
  const iR=stageIdx(s,'rgb');if(iR>=0)add(s.st[iR].b-0.002,_t[385],_t[386]);
}


/* =====================================================================
   행성계 (실제 데이터: 태양계 · 프록시마 · 트라피스트-1 / 그 밖은 물리 규칙으로 생성)
   [이름, 종류, 궤도 반지름 AU, 질량 M⊕, 반지름 R⊕, 자전 시간(음수=역행), 위성 수, 반사율, 온실 효과 K, 특징]
   ===================================================================== */
const REAL_PL={
  sun:[[_t[387],_t[388],0.387,0.055,0.383,1407.6,0,0.088,0,_t[389]],[_t[390],_t[388],0.723,0.815,0.949,-5832.5,0,0.76,508,_t[391]],
    [_t[392],_t[388],1.0,1,1,23.93,1,0.306,33,_t[393]],[_t[394],_t[388],1.524,0.107,0.532,24.62,2,0.25,5,_t[395]],
    [_t[396],_t[397],5.204,317.8,11.21,9.93,101,0.343,14,_t[398]],[_t[399],_t[397],9.58,95.2,9.45,10.7,285,0.342,10,_t[400]],
    [_t[401],_t[402],19.2,14.5,4.01,-17.24,29,0.3,0,_t[403]],[_t[404],_t[402],30.07,17.1,3.88,16.11,16,0.29,12,_t[405]]],
  prox:[[_t[406],_t[388],0.0288,0.26,0.81,0,0,0.3,0,_t[407]],[_t[408],_t[388],0.0485,1.07,1.03,0,0,0.3,15,_t[409]]],
  trap:[[_t[410],_t[388],0.0115,1.37,1.12,0,0,0.3,0,''],[_t[411],_t[388],0.0158,1.31,1.10,0,0,0.3,0,''],[_t[412],_t[388],0.0223,0.39,0.79,0,0,0.3,10,''],
    [_t[413],_t[388],0.0293,0.69,0.92,0,0,0.3,20,_t[414]],[_t[415],_t[388],0.0385,1.04,1.05,0,0,0.3,20,_t[416]],[_t[417],_t[388],0.0469,1.32,1.13,0,0,0.3,20,''],[_t[418],_t[388],0.0619,0.33,0.76,0,0,0.3,0,'']],
};
const ROCKY=t=>t===_t[388]||t===_t[419];
/* 행성계 설계도: 어떤 행성이 몇 개, 어디에 생기는지를 별 번호로 정함 (관측 통계에 맞춘 값)
   · 안쪽 행성(공전 300일 안): 케플러 위성 통계. 반지름은 1.2 R⊕와 2.3 R⊕ 근처에 몰리고 그 사이가 비어 있음 (Fulton 외 2017), 가벼운 별일수록 많음 (He 외 2021; Dressing & Charbonneau 2015)
   · 생명 가능 지대의 암석 행성: 행성계마다 평균 nₑ개 (Bryson 외 2021: 태양 같은 별마다 0.37~0.60개)
   · 거대 행성: 30년 시선속도 탐사의 거리 분포, 별 100개마다 2~8 AU에 14개 (Fulton 외 2021). 별이 무겁고 금속이 많을수록 흔함 (Johnson 외 2010)
   · 얼음선 바깥의 해왕성형·얼음 행성: 미세중력렌즈 통계 (Suzuki 외 2016)
   · 금속이 태양의 약 1/3보다 적은 별에서는 행성이 급히 드물어짐 (Boley 외 2024; Johnson & Li 2012)
   · 가까운 쌍성은 행성 궤도를 흩뜨림: 0.2×쌍성 간격 안쪽이나 3배 바깥쪽만 안정 (Holman & Wiegert 1999; Moe & Kratter 2021) */
const PK={rock:0,hz:1,sub:2,sat:3,gas:4,hot:5,ice:6,icy:7,mini:8};
function plPlan(s,ba){
  const mq=s.mq,feh=Math.log10(s.Z/ZSUN),R=mulberry32((s.id*7919+29)>>>0),x=clamp((feh-fehCrit(1)-0.4)/0.7,0,1);
  if(R()>=LAW.dfp*Math.max(x*x*x,0.02)*(ba>0.5?clamp(0.15+0.85*(Math.log10(ba)-1)/1.3,0.15,1):1))return null;
  const Ry2=SK.Ry*SK.Ry,hzC=Math.sqrt(s.L0)/Ry2,snow=2.7*Math.sqrt(0.7*s.L0)*(1+0.6*Math.max(0,1/mq-1))/Ry2,gz=mq*Math.pow(10,1.5*Math.min(feh,0.5)),aP=P=>Math.cbrt(P*P*mq/133408); /* 공전 주기(일) → 거리(AU) */
  const poi=l=>{let k=0,p=Math.exp(-l),c=p;const u=R();while(u>c&&k<9){k++;p*=l/k;c+=p;}return k;},L=[],H0=0.95*hzC,H1=1.68*hzC;
  if(R()<0.009*gz)L.push([aP(1.5*Math.pow(6,R())),PK.hot]); /* 뜨거운 목성은 대개 홀로 있음 */
  else if(R()<clamp(0.46-0.85*(mq-1),0.2,0.92)){
    const n=1+poi(clamp(3+5*(1-mq),1.6,6)),v=R()*1.675;let P=v<0.625?12*Math.pow(v/0.625,0.625):12*Math.pow(1-(v-0.625)*0.9,-1/0.9); /* 가장 안쪽 행성의 주기: 12일 근처가 가장 많음 (Mulders 외 2018) */
    const fs=0.52*clamp(mq/0.7,0.25,1);
    for(let i=0;i<n&&P<300;i++){const u=R();L.push([aP(P),u<fs*(1-Math.exp(-P/7))?PK.sub:u>1-0.025*Math.pow(10,Math.min(feh,0.4))?PK.sat:PK.rock]);P*=1.3+Math.exp((mq<0.6?-0.95:-0.5)+0.7*Math.sqrt(-2*Math.log(1-R()))*Math.cos(TAU*R()));}}
  for(let i=poi(Math.min(0.34*gz,1.5));i>0;i--){const a0=1.6*snow,lo=aP(10);for(let k=0;k<40;k++){const a=lo*Math.pow(18*snow/lo,R()),y=a/a0;if(R()*0.65<Math.pow(y,-0.86)*(1-Math.exp(-Math.pow(y,1.59)))*Math.min(1,0.3+0.7*Math.pow(y/0.15,2))){L.push([a,PK.gas]);break;}}}
  if(R()<0.8){let a=snow*(1.1+2.5*R());for(let i=1+poi(1.1);i>0&&a<18*snow;i--){const u=R();L.push([a,u<0.35?PK.ice:u<0.6?PK.mini:PK.icy]);a*=1.45+R();}}
  /* 생명 가능 지대: 개수를 먼저 정하고, 그 안에 있던 암석 행성은 이 개수에 포함시킴 */
  let hz=feh<fehCrit(hzC)?0:poi(HZ_LAM(LAW));const nh=Math.min(hz,4),O=L.filter(p=>!((p[1]===PK.rock||p[1]===PK.icy)&&p[0]>H0*0.92&&p[0]<H1*1.05)),j0=R();
  for(let j=0;j<nh;j++)O.push([hzC*0.98*Math.pow(1.62,(j+(nh>1?0.2+0.6*R():j0))/nh),PK.hz]);
  O.sort((p,q)=>p[0]-q[0]);
  /* 너무 붙은 궤도는 오래 못 감: 작은 쪽을 뺌 */
  const W=[2,3,3,4,6,6,5,1,2],Q=[];for(const p of O){if(ba>0&&(ba<0.5?p[0]<3*ba:p[0]>0.2*ba))continue;const q=Q[Q.length-1];if(q&&p[0]<q[0]*(W[p[1]]>4||W[q[1]]>4?1.4:1.16)){if(W[p[1]]>W[q[1]])Q[Q.length-1]=p;continue;}Q.push(p);}
  if(Q.length>10)Q.length=10;if(!Q.length)return null;
  const o={n:Q.length,giants:0,hz:0,L:Q};for(const p of Q){if(p[1]===PK.hz)o.hz++;else if(p[1]>=PK.gas&&p[1]<=PK.ice)o.giants++;}
  if(ba>0&&ba<0.5)o.cb=true;return o;
}
function genPlanets(s){
  if(s._pl!==undefined)return s._pl;if(!s.planets){s._pl=null;return null;}
  if(REAL_PL[s.key]){s._pl=REAL_PL[s.key].map(r=>({name:r[0],type:r[1],a:r[2],m:r[3],r:r[4],rot:r[5],moons:r[6],alb:r[7],gh:r[8],note:r[9],real:true,tidal:r[5]===0,hz:r[0]===_t[392]||r[0]===_t[394],life:r[0]===_t[392]?3:0}));if(s.key==='sun')for(const [i,d] of [[6,30],[7,35],[5,40],[4,100]])s._pl[i].out=d;return s._pl;}
  const RR=mulberry32((s.id*7919+13)>>>0),u=()=>RR(),ul=(a,b)=>Math.exp(Math.log(a)+u()*Math.log(b/a)),P=s.planets,mq=s.mq,hzC=Math.sqrt(s.L0)/(SK.Ry*SK.Ry);
  const gs=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(TAU*u()),tw=(m,a,b)=>m*Math.exp(Math.abs(gs())*(u()*(a+b)<a?-a:b)),pod=0.1*gs(); /* 양쪽 너비가 다른 종 모양 분포 · 한 행성계 안의 행성은 크기가 비슷함 (Weiss 외 2018) */
  const base=s.name.split(' (')[0],letters='bcdefghijk',out=[];
  P.L.forEach(([ai,k],i)=>{let type,m,r,alb=0.3,gh=0;const inHz=ai>0.93*hzC&&ai<1.7*hzC;
    if(k===PK.rock||k===PK.hz){r=k===PK.hz?0.5*Math.pow(3.2,Math.pow(u(),0.8)):tw(1.2*Math.exp(0.7*pod),mq<0.6?0.35:0.5,0.2);if(r>1.85)r=1.1+0.6*u();if(r<0.35)r=0.35+0.3*u();type=r<1.2?_t[388]:_t[419];m=Math.pow(r/(1.008*(0.96+0.08*u())),1/0.279);gh=type===_t[419]?u()*70:u()*45;if(k===PK.hz&&gh<24)gh=24+gh*0.6;}
    else if(k===PK.sub||k===PK.mini){type=_t[421];r=tw(2.25*(k===PK.sub?Math.pow(clamp(mq,0.3,1.5),0.24):1)*Math.exp(0.7*pod),0.1,0.25);if(r>4)r=2.2+u();m=1.74*Math.pow(r,1.58)*Math.exp(0.25*gs());} /* 별이 가벼울수록 작음: R ∝ M^0.24 (Petigura 외 2022) · 질량–반지름: Otegi 외 2020 */
    else if(k===PK.sat||k===PK.ice){type=_t[402];m=k===PK.sat?ul(12,60):ul(10,32);r=PHYS.planetR(m)*(0.8+0.3*u());}
    else if(k===PK.icy){type=_t[422];m=ul(0.05,3);r=Math.pow(m,0.27)*1.1;alb=0.5;}
    else{const q=u();m=Math.pow((k===PK.hot?0.2744:0.3485)-q*((k===PK.hot?0.2744:0.3485)-0.0764),-1/0.31); /* dN/dlnM ∝ M^−0.31 (Cumming 외 2008): 30(뜨거운 목성은 65)~4000 M⊕ */
      type=k===PK.hot?_t[420]:_t[397];r=m<131.6?PHYS.planetR(m)*(0.9+0.2*u()):k===PK.hot?12+u()*6:10.6+u()*2.2;alb=k===PK.hot?0.1:0.34;}
    const rk=ROCKY(type),tidal=ai<(rk||type===_t[422]?0.3:0.09)*Math.cbrt(mq); /* 조석 고정 거리 ∝ M^(1/3) (Kasting 외 1993) */
    const rot=tidal?0:(rk||type===_t[422]?ul(10,600):8+u()*14)*(u()<0.12?-1:1);
    const moons=k===PK.hot||tidal?0:type.includes(_t[423])?Math.floor(5+u()*90):rk?Math.floor(u()*3):Math.floor(u()*8);
    const water=rk?u():0;
    let note='';if(k===PK.hot)note=_t[424];else if(P.cb)note=EN?'A planet circling both stars of the binary (circumbinary planet)':'별 두 개를 함께 도는 행성 (쌍성 둘레 행성)';else if(rk&&water>0.85)note=_t[425];else if(rk&&water<0.1)note=_t[426];else if(type===_t[422])note=_t[427];
    // 생명 단계: 0 없음 · 1 생명(미생물) · 2 지적 생명 · 3 기술 문명을 이룰 수 있음
    let life=0,tInt=null;if(k===PK.hz){const q=LIFE_P(LAW),RL=mulberry32((s.id*40503+i*977+5)>>>0);if(RL()<q[0]){life=1;
      const nh=Math.max(1,Math.round(LAW.hs||4)),fiD=clamp(LAW.dfi,1e-15,0.999),a=hsA(nh,fiD),W=habTau(s,ai/hzC)-HS_EASY;
      if(W>0){const Pe=erlCdf(nh,W/a),Pi=Math.min(1,q[1]/fiD*Pe); /* 지구 조건에서 Pe = fᵢ(드레이크) · 시뮬레이션 보정 q[1]/fᵢ 는 그대로 곱함 */
        if(RL()<Pi){const u=RL()*Pe;let x0=0,x1=W/a;for(let k=0;k<50;k++){const m=(x0+x1)/2;if(erlCdf(nh,m)<u)x0=m;else x1=m;}tInt=a*(x0+x1)/2; /* 완주 시간: W 안에서 끝난 경우의 조건부 감마 분포 */
          life=2;if(RL()<q[2])life=3;}}}}
    out.push({name:base+' '+letters[i],type,a:ai,m,r,rot,moons,alb,gh,note,tidal,water,hz:inHz,th:k===PK.hz&&m>0.3&&water>0.1,life,tInt});});
  s._pl=out;return out;
}
function stageIdx(s,k){for(let i=0;i<s.st.length;i++)if(s.st[i].k===k)return i;return -1;}
/* 먼 미래의 행성: 지나가는 별의 중력이 떼어 내는 시간 1/(nσv), σ = 4πGMa/v² (n = 0.14 pc⁻³, v = 40 km/s · 1 M☉, 1 AU에서 약 10¹⁵년: Adams & Laughlin 1997; Zink 외 2020의 식 11).
   태양계의 거대 행성은 태양이 가벼워진 뒤 서로 흔들려 훨씬 일찍 흩어짐 (p.out: 백색왜성이 된 뒤 몇십억 년인지, Zink 외 2020의 N체 계산). 별에 아주 가까운 행성은 그보다 먼저 중력파로 에너지를 잃고 별에 떨어짐 */
function planetLost(s,p,a,M,t){const age=t-s.tb;if(!(age>15))return '';const E=p.real?1:-Math.log(1-mulberry32((s.id*7919+Math.round(p.a*1e4))>>>0)()),te=p.out?12.3+p.out:1.1e6*E/(a*M*Math.sqrt(LAW.G)),tg=LAW.gw?PHYS.peters(a,M,Math.max(p.m,1e-3)*3.003e-6,0)/Math.pow(LAW.G,3):Infinity;
  return age>te&&te<tg?XL('지나가던 별의 중력에 떨어져 나가 떠돌이 행성이 됨','Pulled away by the gravity of a passing star, becoming a rogue planet'):age>tg?XL('중력파로 에너지를 잃고 궤도가 줄어 별에 떨어짐','Lost energy to gravitational waves and spiralled into its star'):'';}
function planetInfo(s,p,t){
  const P=starProps(s,t),G=LAW.G;let Mh=Math.max(P.M,0.01),status='',a=p.a;
  if(s.kind==='star'||s.kind==='wd'){const lost=Math.max(1,s.m0/Mh);a=p.a*lost;}
  const RAU=0.00465;
  if(s.dead||s.kind==='gone')status=s.goneWhy&&s.goneWhy.includes(_t[428])?_t[429]:_t[430];
  else if((s.kind==='ns'||s.kind==='bh')&&s.fate&&s.fate.sn!=='fail')status=_t[431];
  else{const iR=stageIdx(s,'rgb'),iA=stageIdx(s,'agb');let Rmax=0;
    if(s.kind==='star'){if(s.si>iA&&iA>=0)Rmax=Math.max(s.Rtip,s.Ragb);else if(s.st[s.si].k==='agb')Rmax=Math.max(s.Rtip,P.R);else if(s.si>iR&&iR>=0)Rmax=s.Rtip;else if(s.st[s.si].k==='rgb')Rmax=P.R;
      if(['rsg','lbv','bsg'].includes(s.st[s.si].k))Rmax=Math.max(Rmax,P.R);}
    else if(s.kind==='wd')Rmax=Math.max(s.Rtip||0,s.Ragb||0);
    if(Rmax*RAU*(p.m>30?1.8:1.25)>p.a)status=_t[432]; /* 조석력이 행성을 끌어당겨 별 표면보다 먼 행성도 삼켜짐 (Villaver & Livio 2009; Mustill & Villaver 2012) */}
  if(!status)status=planetLost(s,p,a,Mh,t);
  const L=s.kind==='bh'?0:Math.max(P.L,0);
  const Tcmb=2.7255/Math.exp(Math.min(COS.lnaOfT(t),700));
  let Teq=278*Math.pow(L,0.25)/Math.sqrt(a)*Math.pow(1-p.alb,0.25);Teq=Math.max(Teq,Tcmb);
  const RyT=SK.Ry,Tq=Teq/RyT;let gh=p.gh;if(p.th&&!p.iv){const F=L/(a*a)/Math.pow(RyT,4);if(F>0.34)gh=clamp(273+22*Math.min(F-0.34,0.66)/0.66-Tq,gh,85);} /* 탄산염–규산염 순환: 빛이 약하면 이산화탄소가 쌓여 온실 효과가 커짐 (Walker 외 1981) */
  let T=Teq+(Tq>150&&Tq<500?gh*RyT:0); /* 온실 효과도 기체의 화학적 성질이 정하므로 화학 온도 척도(∝ α²mₑ)로 환산 */if(p.real&&p.name===_t[390])T=Teq+p.gh;
  const per=Math.sqrt(a*a*a/(Mh*G));
  let hab,score=0;
  if(status){hab=_t[433];}
  else if(ROCKY(p.type)){const Ry=SK.Ry,Tr=T/Ry; /* 물의 어는점·끓는점 등 화학 온도는 결합 에너지(∝ α²mₑ)에 비례 */score=Math.sqrt((1-Math.abs(p.r-1)/(p.r+1))*(1-Math.abs(Tr-288)/(Tr+288)));
    if(p.real&&p.name===_t[392]&&t<=T0+1.0&&t>=s.tb+0.8)hab=_t[434];
    else if(Tr>=260&&Tr<=320&&(()=>{const F=L/(a*a)/Math.pow(Ry,4),z=PHYS.hzFlux(P.T||5772);return F>z.inn*1.02;})()&&!(p.real&&p.name===_t[392]&&t<=T0+0.2&&t>=s.tb+0.5))hab=_t[437]; /* 받는 빛이 폭주 온실 한계를 넘으면 바다가 증발 (Kopparapu 외 2014) */
    else if(Tr>=260&&Tr<=320)hab=_t[435]+(p.tidal?_t[436]:'');
    else if(Tr>320&&Tr<400)hab=_t[437];else if(Tr>=400)hab=_t[438];else if(Tr>=200)hab=_t[439];else hab=_t[440];
    if(s.kind!=='star'&&!hab.startsWith(_t[441]))hab+=_t[442];}
  else if(p.type===_t[422])hab=T<200?_t[443]:_t[444];
  else hab=_t[445]+(T>=200&&T<=330&&p.moons>0?_t[446]:'');
  if(!status&&p.life&&!p.real&&ROCKY(p.type)){const age=t-s.tb,ok=T>195&&T<345;
    if(!ok)hab+=age>0.6?_t[447]:'';
    else if(p.godLife&&age<=0.6)hab+=_t[448];
    else if(age>0.6)hab+=p.life>=2&&age>2.2?_t[449]+(p.life===3?'':_t[450]):_t[451];
    else hab+=_t[452];}
  return{a,per,T,Teq,status,hab,score};
}
function orbitInfo(o,t){ // 공전 주기: 은하 중심 공전 · 쌍성 공전 (단위: Gyr / 년)
  const out={};const g=o.g;
  if(g&&!g.dead&&o.r!=null&&o.kind!=='gal'){const Om=Omega(g,o.r);if(Om>0)out.gal=TAU/Om;}
  if(o.comp&&!o.comp.dead&&o.binA){const P0=starProps(o,t),P1=starProps(o.comp,t);out.binA=o.binA;out.bin=Math.sqrt(o.binA*o.binA*o.binA/((P0.M+P1.M)*LAW.G));}
  return out;
}

/* =====================================================================
   문명 (가상 · 천체물리 조건에 맞춰 발생)
   ===================================================================== */
const CIV_SUF=[_t[453],_t[454],_t[455],_t[456],_t[457],_t[458],_t[459],_t[460],_t[461],_t[462]];
const CIV_GOV=[_t[463],_t[464],_t[465],_t[466],_t[467],_t[468],_t[469],_t[470],_t[471],_t[472]];
const CIV_FOCUS=[_t[473],_t[474],_t[475],_t[476],_t[477],_t[478],_t[479],_t[480]];
const CIV_ATT=[_t[481],_t[482],_t[483],_t[484],_t[485],_t[486],_t[487]];
const CIV_END_EARLY=[_t[488],_t[489],_t[490],_t[491],_t[492],_t[493],_t[494]];
const CIV_END_LATE=[_t[495],_t[496],_t[497],_t[498],_t[499],_t[500]];
/* ---------- 모드: 극한 적응 ----------
   켜면 생명 가능 지대 밖, 보통은 생명이 살 수 없다고 여기는 환경에서도 낮은 확률로 기술 문명이 생긴다.
   환경마다 "생명활동 적합도"(액체 용매·에너지원·화학적 다양성의 정도)를 매겨, 적합도가 높을수록 잘 생긴다.
   생명 가능 지대의 암석 행성은 일반 문명의 몫이므로 극한 문명 후보에서 제외한다. */
const MODE={xa:false,god:false,godGoal:'bless',iv:false};
const XA_BASE=0.03;
const XA_ENV={
  ice:{name:_t[501],score:0.5,
    sp:[_t[502],_t[503],_t[504],_t[505]],
    tr:[_t[506],_t[507],_t[508]],
    pol:_t[509],eco:_t[510],life:[300,3000]},
  deep:{name:_t[511],score:0.3,
    sp:[_t[512],_t[513],_t[514],_t[515]],
    tr:[_t[516],_t[517],_t[518]],
    pol:_t[519],eco:_t[520],life:[80,600]},
  cloud:{name:_t[521],score:0.25,
    sp:[_t[522],_t[523],_t[524],_t[525]],
    tr:[_t[526],_t[527],_t[528]],
    pol:_t[529],eco:_t[530],life:[200,2000]},
  lava:{name:_t[531],score:0.15,
    sp:[_t[532],_t[533],_t[534],_t[535]],
    tr:[_t[536],_t[537],_t[538]],
    pol:_t[539],eco:_t[540],life:[5000,200000]},
  plasma:{name:_t[541],score:0.06,
    sp:[_t[542],_t[543],_t[544],_t[545]],
    tr:[_t[546],_t[547],_t[548]],
    pol:_t[549],eco:_t[550],life:[1,50]},
  rogue:{name:_t[551],score:0.2,
    sp:[_t[552],_t[553],_t[554],_t[555]],
    tr:[_t[556],_t[557],_t[558]],
    pol:_t[559],eco:_t[560],life:[1000,20000]},
  wd:{name:_t[561],score:0.12,
    sp:[_t[562],_t[563],_t[564],_t[565]],
    tr:[_t[566],_t[567],_t[568]],
    pol:_t[569],eco:_t[570],life:[50,400]}};
// 태어날 때의 행성 종류·위치로 정하는 후보 환경 (생명 가능 지대의 암석 행성은 제외)
function xaEnvOf(s,p){if(p.hz&&ROCKY(p.type))return null;
  if(p.type===_t[422])return'ice';if(p.type===_t[421]||p.type===_t[402])return'deep';if(p.type===_t[397])return'cloud';if(p.type===_t[420])return'plasma';
  if(ROCKY(p.type)){const hz=Math.sqrt(s.mq<0.5?s.L0:s.L0);return p.a<hz?'lava':'ice';}return null;}
function xaConsider(s,pls){if(!MODE.xa||!pls||!pls.length)return;const dx=Math.sqrt(Math.min(Math.max(drakeX(LAW),1e-6),100)); // 드레이크 생명 확률을 높이면 극한 문명도 늘지만(최대 10배) 적합도 차이는 유지
  for(const p of pls){const env=xaEnvOf(s,p);if(!env)continue;const pr=Math.min(0.6,XA_BASE*XA_ENV[env].score*dx);if(rnd()>=pr)continue;
    const delay=rr(3,10),t=s.tb+delay;if(t>=T_END*0.999)return;
    sched(t,()=>{if(s.retired)return;makeCiv(s,t,{xa:env,p});});return;}}
// 문명이 생기는 순간의 환경: 모항성이 백색왜성이 됐거나 행성이 떠돌이가 됐으면 그에 맞게 바뀜
function xaEnvAt(s,p,t,env){if(s.dead||s.kind==='gone')return null;
  if((s.kind==='ns'||s.kind==='bh')&&s.fate&&s.fate.sn!=='fail')return'rogue'; // 초신성 때 튕겨 나가 떠돌이 행성이 됨
  if(planetInfo(s,p,t).status)return null; // 모항성에 삼켜졌거나 함께 파괴됨
  if(s.kind==='wd')return'wd';if(s.kind!=='star')return'rogue';return env;}
function xaSpecies(env,RRc){const E=XA_ENV[env],lo=E.life[0],hi=E.life[1];
  return{name:genName(3)+_t[571],lines:E.sp.concat([_t[572]+Math.round(lo*Math.pow(hi/lo,RRc()))+_t[573]])};}
/* ---------- 모드: 신 ----------
   신의 위치·이동과 "실제 시간 7초마다" 행동하는 시점은 화면(ui)이 정하고, 우주에 미치는 효과는 여기서 처리한다.
   목표: bless(가호) · create(창조) · mortal(필멸) */
const GOD={kind:'god',name:_t[574],hist:[],x:null,y:null,acts:0,goal:'bless'};
/* ── 개입 (Interference) 모드: 플레이어가 개별 천체의 물리 법칙과 문명의 정책을 바꿈 ── */
const IV_ECO=[_t[575],_t[576],_t[577]];
function ivEmit(title,detail,t,ref,noHist){const e=emit('iv',title,detail,t,ref||null,5);if((S.freshLogged||0)===S.fresh.length-1){S.log.push(e);S.freshLogged=S.fresh.length;}if(ref&&ref.hist&&!noHist)hist(ref,t,_t[578]+detail);S.ivN=(S.ivN||0)+1;return e;}
const IV_STAR0={m:1,Z:1,G:1,alpha:1,fus:1};
function ivStar(s,p,t){if(s.kind!=='star'||s.dead)return{ok:false};
  if(!s.iv0)s.iv0={m0:s.m0,Z:s.Z};
  const age=t-s.tb,cur=s.st[s.si],sp=cur.b-cur.a,frac=isFinite(sp)&&sp>0?clamp((age-cur.a)/sp,0,1):0,k0=cur.k;
  const L0=LAW,SK0=SK,GM0=GM;LAW=Object.assign({},L0,{G:L0.G*p.G,alpha:L0.alpha*p.alpha,fus:L0.fus*p.fus});GM=gmOf(LAW);SK=starK(LAW);
  try{const M=s.iv0.m0*p.m,Z=s.iv0.Z*p.Z,mq=M*GM,sf=stagesFor(mq,Z,s.stripped),st=sf.st;
    let ni=st.findIndex(x=>x.k===k0),fr=frac;if(ni<0){ni=s.si===0?0:Math.max(0,st.length-2);fr=s.si===0?frac:0;}
    if(!isFinite(st[ni].b)&&st[ni].k!=='bd'){ni=0;fr=0;}
    const pos=st[ni].a+(isFinite(st[ni].b)?fr*(st[ni].b-st[ni].a):0),d=age-pos;for(const x of st){x.a+=d;if(isFinite(x.b))x.b+=d;}
    s.m0=M;s.mq=mq;s.Z=Z;s.st=st;s.si=ni;s.fate=sf.fate;if(s.fate&&s.fate.mr)s.fate.mr/=GM;
    setupStar(s,mq,Z,sf.tk);
    s.ver++;if(isFinite(st[ni].b))S.heap.push(s.tb+Math.max(st[ni].b,age),{k:'st',s,v:s.ver});
    s.iv=Object.assign({},p);return{ok:true,changed:st[ni].k!==k0};}
  finally{LAW=L0;SK=SK0;GM=GM0;}}
function ivPlanet(st,pl,p,t){if(!pl.iv0)pl.iv0={a:pl.a,alb:pl.alb,gh:pl.gh};pl.a=pl.iv0.a*p.a;pl.alb=clamp(p.alb,0,0.95);pl.gh=Math.max(0,p.gh);pl.iv=Object.assign({},p);return{ok:true};}
function ivGal(g,p,t){if(!g.iv0)g.iv0={Mfin:g.Mfin};g.iv=Object.assign({},p);if(!g.script)g.Mfin=Math.max(g.iv0.Mfin*p.dm,g.Mh*(p.dm>=1?1:0));return{ok:true};}
function ivCiv(c,p,t){if(c.dead||t>=c.tEnd)return{ok:false};
  if(!c.iv0)c.iv0={traits:Object.assign({},c.traits),b:Object.assign({},c.b),coh0:c.coh0};
  const q0=c.coh0,ageYr=Math.max(0,(t-c.t0)*1e9),eOld=c.b.eco;
  c.traits={gov:p.gov,att:p.att,focus:p.focus};c.iv=Object.assign({},p);
  const em={[_t[575]]:0.85,[_t[576]]:1,[_t[577]]:1.2}[p.eco]||1,cf=(p.ctl-50)/50;
  const nb={tech:c.iv0.b.tech*p.tech*(1-0.2*Math.max(0,cf)),mil:c.iv0.b.mil*p.mil,eco:c.iv0.b.eco*p.ecoI*em*(1-0.25*cf),peace:clamp(p.peace,0,100)};
  if(!c.ecoSeg)c.ecoSeg=[{a:0,acc:0,e:eOld,e0:eOld}];c.ecoSeg.push({a:ageYr,acc:ecoAcc(c,ageYr,eOld),e:nb.eco});
  c.b=nb;c.coh0=cohBase(c,c.human?null:(c.cohSid!=null?c.cohSid:c.id));
  if(c.tEnd>t){c.tEnd=t+(c.tEnd-t)*Math.pow(10,(c.coh0-q0)*1.2);if(c.human)c.tEnd=Math.max(c.tEnd,T0+1e-7);if(c.tSpace!==Infinity&&c.tSpace>=c.tEnd&&c.tSpace>t)c.tSpace=Infinity;}
  return{ok:true,dq:c.coh0-q0};}
function ivRem(s,p,t){if(s.dead||!(s.kind==='wd'||s.kind==='ns'||s.kind==='bh'))return{ok:false};
  if(!s.iv0)s.iv0={m:s.kind==='wd'?s.mwd:s.mrem,kind:s.kind};const gl=p.G,gmL=GM*Math.pow(gl,1.5);s.iv=Object.assign({},p);s.ivG=gl;
  if(s.kind==='wd'){s.mwd=s.iv0.m*p.m;s.Rwd=rwdOf(s.mwd,gmL,LAW.G*gl);
    if(s.mwd*gmL>=1.38){typeIa(s,'IV',t);return{ok:true,fate:_t[579]};}return{ok:true};}
  if(s.kind==='ns'){s.mrem=s.iv0.m*p.m;if(s.mrem*gmL>=(LAW.tov||2.3)){s.kind='bh';S.stats.bhs++;hist(s,t,_t[580]);
      emit('bh',_t[581],s.name+' · '+s.mrem.toFixed(2)+_t[582],t,s,4);schedEvap(s);return{ok:true,fate:_t[583]};}return{ok:true};}
  s.mrem=s.iv0.m*p.m;schedEvap(s);return{ok:true};}
function ivNeb(n,p,t){if(n.dead)return{ok:false};if(!n.iv0)n.iv0={life:n.life,size:n.size,q:n.q};if(n.type==='gc')n.q=n.iv0.q*p.life;else n.life=n.iv0.life*p.life;n.size=n.iv0.size*p.size;n.iv=Object.assign({},p);return{ok:true};}
function ivSmbh(g,p,t){if(g.dead||!(g.Mbh>0))return{ok:false};if(!g.ivB0)g.ivB0={Mbh:g.Mbh};g.Mbh=Math.max(1e3,g.ivB0.Mbh*p.m);g.ivB=Object.assign({},p);
  if(p.qso===_t[584]&&g.qsoUntil<t){igniteQSO(g,t,_t[585]);return{ok:true,fate:_t[294]};}return{ok:true};}
/* 문명에 직접 일으키는 사건: 모두 수치에 실제로 반영됨 */
function civMulB(c,t,m,peace){const ageYr=Math.max(0,(t-c.t0)*1e9),eOld=c.b.eco;for(const B of [c.b,c.iv0&&c.iv0.b])if(B){for(const k in m)B[k]*=m[k];if(peace)B.peace=clamp(B.peace+peace,0,100);}
  if(m.eco){if(!c.ecoSeg)c.ecoSeg=[{a:0,acc:0,e:eOld,e0:eOld}];c.ecoSeg.push({a:ageYr,acc:ecoAcc(c,ageYr,eOld),e:c.b.eco});}}
function civReCoh(c,t){const q0=c.coh0;c.coh0=cohBase(c,c.human?null:(c.cohSid!=null?c.cohSid:c.id));
  if(c.tEnd>t){c.tEnd=t+(c.tEnd-t)*Math.pow(10,(c.coh0-q0)*1.2);if(c.human)c.tEnd=Math.max(c.tEnd,T0+1e-7);if(c.tSpace!==Infinity&&c.tSpace>=c.tEnd&&c.tSpace>t)c.tSpace=Infinity;}return c.coh0-q0;}
function civSetGov(c,g){if(!c.iv0)c.iv0={traits:Object.assign({},c.traits),b:Object.assign({},c.b),coh0:c.coh0};c.traits=Object.assign({},c.traits,{gov:g});if(c.iv)c.iv.gov=g;}
const CIV_EVT=[
  {k:'martial',name:_t[586],d:_t[587]},
  {k:'coup',name:_t[588],d:_t[589]},
  {k:'revo',name:_t[590],d:_t[591]},
  {k:'purge',name:_t[592],d:_t[593]},
  {k:'plague',name:_t[594],d:_t[595]},
  {k:'gold',name:_t[596],d:_t[597]},
  {k:'war',name:_t[598],d:_t[599]},
  {k:'reform',name:_t[600],d:_t[601]}];
function civEvent(c,k,t){if(c.dead||t>=c.tEnd||t<c.t0)return{ok:false};const E=CIV_EVT.find(x=>x.k===k);if(!E)return{ok:false};
  const q0=civCoh(c,t);let det='',extra='';c.cohAdj=c.cohAdj||0;
  if(k==='martial'){c.cohAdj+=0.12;civMulB(c,t,{eco:0.85,tech:0.95},-15);det=_t[602];}
  else if(k==='coup'){const ng=c.traits.gov===_t[471]||c.traits.gov===_t[472]?_t[472]:_t[471];civSetGov(c,ng);civMulB(c,t,{mil:1.2},-10);startDecline(c,t,{depth:0.15,dur:0.02,why:_t[603]});det=_t[604]+ng+_t[605];}
  else if(k==='revo'){const pool=[_t[463],_t[470],_t[469],_t[464]].filter(x=>x!==c.traits.gov),ng=pool[Math.floor(rnd()*pool.length)];civSetGov(c,ng);c.cohAdj-=0.05;civMulB(c,t,{eco:1.1},10);startDecline(c,t,{depth:0.35,dur:0.06,why:_t[606]});det=_t[604]+ng+_t[607];}
  else if(k==='purge'){c.cohAdj+=0.18;civMulB(c,t,{tech:0.8,mil:0.85});det=_t[608];}
  else if(k==='plague'){c.cohAdj-=0.04;startDecline(c,t,{depth:0.45,dur:0.12,why:_t[594]});det=_t[609];}
  else if(k==='gold'){c.cohAdj+=0.04;civMulB(c,t,{tech:1.4,eco:1.3});det=_t[610];}
  else if(k==='reform'){c.cohAdj-=0.1;civMulB(c,t,{eco:1.35,tech:1.1},5);det=_t[611];}
  else if(k==='war'){const os=[...c.contacts].filter(o=>!o.dead&&t>=o.t0&&t<o.tEnd&&!civErased(o,t)&&!S.rels.some(r=>r.tEnd==null&&((r.a===c&&r.b===o)||(r.a===o&&r.b===c))&&relType(r,t)===_t[612]));
    if(!os.length)return{ok:false,why:_t[613]};
    const o=os.sort((a,b)=>civStats(a,t).mil-civStats(b,t).mil)[0];let r=S.rels.find(r=>r.tEnd==null&&((r.a===c&&r.b===o)||(r.a===o&&r.b===c)));if(!r)r=relNew(c,o,t,_t[612],_t[598]);
    startWar(r,t,c.name+_t[614]);hist(o,t,c.name+_t[615]);det=o.name+_t[616];extra=o;}
  const dq=civReCoh(c,t);hist(c,t,E.name+_t[617]+det);
  const e=ivEmit(E.name,c.name+' · '+det,t,c.star.dead?civHome(c,t):c.star,true);e.civ=c;if(extra)e.contact=[c,extra];
  return{ok:true,q0,q1:civCoh(c,t),det};}
function godEmit(title,detail,t,ref,pri){const e=emit('god',title,detail,t,ref||null,pri||5);if((S.freshLogged||0)===S.fresh.length-1){S.log.push(e);S.freshLogged=S.fresh.length;}/* 화면에서 실행된 행동도 사건 기록에 남김 */hist(GOD,t,title+' · '+detail);GOD.acts++;return e;}
/* 시험: 신이 물리 법칙이나 문명 법칙 하나를, 우주를 시작할 때 설정한 값(S.law0)에서 최대 ±20% 안에서 무작위로 바꿈.
   진행 중에도 효과가 그대로 반영되는 값만 고름 (우주 팽창을 정하는 G·Ωm·ΩΛ 등은 이미 지나간 역사와 어긋나므로 제외) */
const MEET_KEYS=[['fus',_t[618],'phys'],['alpha',_t[619],'phys'],['weak',_t[620],'phys'],['strong',_t[621],'phys'],['me',_t[622],'phys'],['Q',_t[623],'phys'],
  ['dR',_t[624],'civ'],['dfp',_t[625],'civ'],['dne',_t[626],'civ'],['dfl',_t[627],'civ'],['dfi',_t[628],'civ'],['dfc',_t[629],'civ'],['dL',_t[630],'civ'],
  ['decR',_t[631],'civ'],['decD',_t[632],'civ'],['hs',_t[633],'civ'],['zc',_t[634],'civ']];
function godMeet(t){const base=S.law0||LAW,ks=MEET_KEYS.filter(k=>typeof base[k[0]]==='number'&&isFinite(base[k[0]])&&(LAW.decOn||(k[0]!=='decR'&&k[0]!=='decD')));if(!ks.length)return null;
  const K=ks[Math.floor(rnd()*ks.length)],k=K[0],b=base[k],old=LAW[k],u=rnd()*2-1;
  let v=b+Math.abs(b)*0.2*u;if(k==='hs')v=Math.max(1,Math.round(v));if(k==='dfp'||k==='dfl'||k==='dfi'||k==='dfc')v=Math.min(1,v);v=+v.toPrecision(4);
  LAW[k]=v;SK=starK(LAW);
  const f=x=>Math.abs(x)>=1e4||Math.abs(x)<1e-3?x.toExponential(2):+x.toPrecision(4),pc=b!==0?((v-b)/Math.abs(b)*100):0;
  godEmit(K[2]==='phys'?_t[635]:_t[636],K[1]+' '+f(old)+' → '+f(v)+_t[637]+(pc>=0?'+':'−')+Math.abs(pc).toFixed(1)+'%)',t,null,5);
  return{k,name:K[1],old,v,pc};}
// 가호: 보호받는 문명과 그 문명이 점유한 은하(고향·식민 은하)와 고향 항성은 현재 상태로 멈춤
function godBlessed(c){return!!(S.godProt&&S.godProt.c===c);}
function godFrozenGal(g){return!!(S.godProt&&S.godProt.gals.has(g));}
function godFrozenStar(s){return!!(S.godProt&&S.godProt.stars.has(s));}
function godProtect(c,t){const P=S.godProt;if(P&&P.c===c){if(c){P.gals.add(c.star.g);for(const x of c.colonies)if(x.t<=t&&x.g)P.gals.add(x.g);}return;}
  if(P){ // 이전 문명의 가호를 거둠: 멈춰 있던 항성의 진화를 이어 감
    for(const o of S.godHold)S.heap.push(t+1e-9,o);S.godHold=[];
    if(!P.c.dead){hist(P.c,t,_t[638]);godEmit(_t[639],P.c.name+_t[640],t,P.c.star.dead?null:P.c.star,4);}}
  if(!c||c.dead){S.godProt=null;return;}
  const gals=new Set([c.star.g]);for(const x of c.colonies)if(x.t<=t&&x.g)gals.add(x.g);
  S.godProt={c,gals,stars:new Set([c.star]),t0:t};hist(c,t,_t[641]);
  godEmit(_t[642],c.name+_t[643],t,c.star.dead?null:c.star,5);}
// 창조: 신이 있는 은하에 태양과 비슷한 새 항성과, 생명이 반드시 사는 행성을 만듦
function godCreate(g,t){if(!g||g.dead||!g.formed)return null;
  const M=rr(0.75,1.15)/GM,s=makeStar(g,M,t,{name:genName(2)+_t[644],planets:{n:3+Math.floor(rnd()*5),giants:rnd()<0.5?1:0,hz:1},Z:Math.max(g.Z,0.5*ZSUN)});
  s.godMade=true;placeStar(g,s,null);addStar(s,t,_t[645]+g.name);
  const pls=genPlanets(s);let p=pls&&(pls.find(q=>q.hz&&ROCKY(q.type))||pls.find(q=>q.hz)||pls[0]);
  if(p){if(!ROCKY(p.type))p.type=_t[388];p.hz=true;p.life=Math.max(p.life||0,1);p.godLife=true;hist(s,t+1e-6,p.name+_t[646]);}
  godEmit(_t[647],g.name+_t[648]+s.name+_t[649]+(p?p.name:'')+_t[650],t,s,5);return s;}
// 필멸: 지금 K 수치가 가장 낮은 문명을 즉시 멸망시킴
function godMortalTarget(t){let best=null,bk=Infinity;for(const c of S.civs){if(c.dead||c.t0>t||t>=c.tEnd)continue;const k=civPower(c,t).K;if(k<bk){bk=k;best=c;}}return best;}
function godSmite(c,t){if(!c||c.dead)return;const k=civPower(c,t).K;
  godEmit(_t[651],c.name+_t[652]+k.toFixed(2)+')',t,c.star.dead?null:c.star,5);
  endCiv(c,t,_t[653],true);}
function considerCiv(s){
  if(s.lit)return; /* 화면에서 눌러 꺼낸 별은 문명의 수에 보태지 않음 */
  if(s.kind!=='star'||!s.planets)return;
  if(MODE.xa&&s.pop!=='III'&&s.Z>=0.02*ZSUN&&!s.famous&&!(s.key==='sun'&&S.real))xaConsider(s,genPlanets(s)); // 극한 문명: 생명 가능 지대가 없어도 후보
  if(!s.planets.hz||s.pop==='III')return;
  if(s.key==='sun'&&S.real){s.civHost=true;sched(T0-1.2e-5,()=>{if(!s.dead)makeCiv(s,T0-1.2e-5,{human:true});});return;}
  if(s.famous)return;
  // 드레이크 인자 배율 F → 문명 탄생 확률. F>1이면 덜 이상적인 별(질량 범위 밖)까지 후보가 넓어짐
  // 생명 가능 지대 행성 가운데 기술 문명 단계(생명 → 지적 생명 → 기술)까지 통과한 행성이 있어야 문명이 생김
  const pls=genPlanets(s);if(!pls||!pls.some(p=>p.life===3))return;
  if(SK.hx<1&&rnd()>=SK.hx)return; // 수소가 부족한 우주: 물과 유기물이 드묾
  if(SK.fCO<1&&rnd()>=SK.fCO)return; // 호일 공명에서 벗어난 우주: 탄소 또는 산소가 드묾
  if(SK.fCh<1&&rnd()>=SK.fCh)return; // 원자 구성 요소: 분자 구조(μ)·산소까지의 원자핵 안정성·원자 전하 균형
  const inWin=s.mq>=0.3&&s.mq<=1.4;
  if(!inWin){if(!(s.mq>=0.08&&s.mq<=2)||rnd()>=Math.min(1,(drakeX(LAW)-1)*0.3))return;} // 생명 확률을 기본보다 높이면 덜 이상적인 별에서도
  const p3=pls.find(p=>p.life===3);const delay=HS_EASY+(p3&&p3.tInt!=null?p3.tInt:rr(2,6.5)); /* 쉬운 단계(행성 냉각·생명 기원) 약 5억 년 + 어려운 단계 n개를 완주한 시간 */
  s.civHost=true;
  sched(s.tb+delay,()=>{const t=s.tb+delay;if(s.dead||s.retired||s.kind!=='star'||s.si!==0){s.civHost=false;return;}makeCiv(s,t);});
}
function speciesFor(p,pi,s,RRc){
  const u=RRc,pk=a=>a[Math.floor(u()*a.length)],gS=p.m/(p.r*p.r),T=pi.T/SK.Ry,starT=starProps(s,S.t).T,lines=[];
  lines.push(gS>1.6?_t[654]+gS.toFixed(1)+_t[655]:gS<0.6?_t[656]+gS.toFixed(1)+_t[657]:_t[658]);
  lines.push(starT<4000?_t[659]:starT>6500?_t[660]:_t[661]);
  if(p.tidal)lines.push(_t[662]);
  if(p.water>0.85)lines.push(_t[663]);
  lines.push(T<265?_t[664]:T>305?_t[665]:_t[666]);
  lines.push(_t[667]+(T<255?_t[668]:''));
  lines.push(pk([_t[669],_t[670],_t[671],_t[672]])+_t[673]+Math.round(40+u()*400)+_t[573]);
  return{name:genName(3)+_t[571],lines};
}
function makeCiv(s,t,o){
  o=o||{};const pls=genPlanets(s);if(!pls)return;
  if(!o.human&&!o.xa&&S.civs.length>=CIV_MAX){s.civHost=false;return;}
  if(o.xa){o.xa=xaEnvAt(s,o.p,t,o.xa);if(!o.xa)return;}
  const any3=!o.human&&pls.some(p=>p.life===3);let best=o.xa?o.p:null,bs=-1;if(!o.xa)for(const p of pls){if(!ROCKY(p.type)||(any3&&p.life!==3))continue;const pi=planetInfo(s,p,t);if(pi.status)continue;const Tr=pi.T/SK.Ry,sc=1-Math.abs(Tr-288)/300;if(Tr>205&&Tr<335&&sc>bs){bs=sc;best=p;}}
  if(!best){if(!o.xa)s.civHost=false;return;}
  const pi=planetInfo(s,best,t),RRc=mulberry32((s.id*104729+7)>>>0);
  const civ={id:++S.oid,kind:'civ',star:s,planet:best,homeHist:[[t,s.g]],t0:t,hist:[],colonies:[],rs:[],reach:0,contacts:new Set(),hue:Math.floor(RRc()*360),human:!!o.human,dks:[],dkT:t};
  if(o.human){civ.name=_t[674];civ.species={name:_t[675],lines:[_t[676],_t[677],_t[678],_t[679],_t[680]]};
    civ.traits={gov:_t[681],focus:_t[682],att:_t[683]};
    civ.speculative=true;civ.tSpace=T0+rlog(2e-4,5e-3);civ.v=rlog(0.01,0.1);civ.tEnd=Math.min(T0+rlog(1e-4,500),T_END);civ.endWhy=pick(rnd()<0.5?CIV_END_EARLY:CIV_END_LATE);if(civ.tEnd<civ.tSpace){civ.tSpace=Infinity;}}
  else{civ.name=genName(3)+' '+CIV_SUF[Math.floor(RRc()*CIV_SUF.length)];civ.species=o.xa?xaSpecies(o.xa,RRc):speciesFor(best,pi,s,RRc);if(o.xa){const E=XA_ENV[o.xa];civ.xa={k:o.xa,trait:E.tr[Math.floor(RRc()*E.tr.length)]};}
    civ.traits={gov:CIV_GOV[Math.floor(RRc()*CIV_GOV.length)],focus:CIV_FOCUS[Math.floor(RRc()*CIV_FOCUS.length)],att:CIV_ATT[Math.floor(RRc()*CIV_ATT.length)]};
    civ.cohSid=s.id;civ.coh0=cohBase(civ,s.id);
    if(rnd()<0.4*(1.6-1.2*civ.coh0)){civ.tSpace=Infinity;civ.tEnd=t+rlog(1e-5,3e-3);civ.endWhy=pick(CIV_END_EARLY);}
    else{civ.tSpace=t+rlog(2e-5,2e-3);civ.v=rlog(0.005,0.2);civ.tEnd=t+rlog(0.3,3000);civ.endWhy=pick(CIV_END_LATE);}
    civ.tEnd=t+(civ.tEnd-t)*Math.pow(10,(civ.coh0-0.5)*1.2);if(civ.tSpace!==Infinity&&civ.tSpace>=civ.tEnd)civ.tSpace=Infinity;} /* 결속력이 높을수록 오래 유지됨 (0.5 기준 ×0.5~×4) */
  if(civ.coh0==null)civ.coh0=0.5;
  {const RS=mulberry32((s.id*7919+13)>>>0),att=civ.traits.att,cl=(x,a,b)=>Math.max(a,Math.min(b,x));
    if(o.human)civ.b={tech:1,mil:1,eco:1,peace:50};
    else{const pb={[_t[481]]:78,[_t[482]]:22,[_t[483]]:66,[_t[484]]:70,[_t[485]]:62,[_t[486]]:38,[_t[487]]:58}[att]||50;
      civ.b={tech:cl(0.85+RS()*0.35+(att===_t[485]?0.08:0),0.8,1.3),mil:cl(0.5+RS()*0.9+(att===_t[482]?0.25:att===_t[481]?-0.15:0),0.4,1.6),
        eco:cl(0.6+RS()*0.9+(att===_t[484]?0.25:0),0.5,1.7),peace:cl(pb+(RS()-0.5)*30,3,97)};}}
  civ.mega=[];civ.megaTry={};civ.megaNext=t;
  civ.g0name=s.g.name;
  {const lf=LAW.dL/DRAKE_DEF.dL;if(lf!==1){civ.tEnd=t+(civ.tEnd-t)*lf;if(o.human)civ.tEnd=Math.max(civ.tEnd,T0+1e-7);if(civ.tSpace!==Infinity&&civ.tSpace>=civ.tEnd)civ.tSpace=Infinity;}}
  // 양성자 붕괴가 켜진 우주에서는 양성자 수명 무렵에 물질 자체가 사라지므로 그보다 오래 버틸 수 없다.
  // 꺼진 우주에서는 축퇴 천체가 남으므로 블랙홀 시대(관례상 10^40년) 무렵까지 버틸 수 있다.
  if(LAW.pdOn)civ.tEnd=Math.min(civ.tEnd,Math.pow(10,LAW.pdLog)/1e9*rr(0.5,4));else civ.tEnd=Math.min(civ.tEnd,1e31*rr(0.3,30));
  if(COS.rip&&civ.tEnd>COS.rip){civ.tEnd=COS.rip;civ.endWhy=_t[684];}
  if(COS.crunch&&civ.tEnd>COS.crunch){civ.tEnd=COS.crunch;civ.endWhy=_t[685];}
  const msEnd=s.tb+s.st[0].b;if(civ.tSpace>msEnd&&civ.tEnd>msEnd){civ.tEnd=msEnd;civ.endWhy=_t[686];}
  S.civs.push(civ);
  hist(civ,t,(o.human?_t[687]:best.name+_t[688]+civ.species.name+_t[689]+(civ.xa?_t[690]+XA_ENV[civ.xa.k].name:'')));
  hist(s,t,best.name+_t[691]+civ.name+_t[692]);
  if(civ.xa){if(!S.flags.firstXa){S.flags.firstXa=true;emitC(civ,_t[693],civ.name+' · '+XA_ENV[civ.xa.k].name+' · '+best.name+' ('+s.g.name+')',t,s,5);}else emitC(civ,_t[694],civ.name+' · '+XA_ENV[civ.xa.k].name+' · '+best.name+' ('+s.g.name+')',t,s,4);}
  else if(!S.flags.firstCiv){S.flags.firstCiv=true;emitC(civ,_t[695],civ.name+' · '+best.name+' ('+s.g.name+')',t,s,5);}else emitC(civ,_t[696],civ.name+' · '+best.name+' ('+s.g.name+')',t,s,4);
  if(isFinite(civ.tSpace)&&civ.tSpace<civ.tEnd)sched(civ.tSpace,()=>{if(civ.dead)return;hist(civ,civ.tSpace,(EN?'Interstellar ships launched · expanding at '+(civ.v*100).toFixed(1)+'% of c':_t[697]+(civ.v*100).toFixed(1)+_t[698])+(civ.speculative?_t[699]:''));emitC(civ,_t[700],civ.name+' · '+cPct((civ.v*100).toFixed(1)),civ.tSpace,civ.star,3);});
  sched(civ.tEnd,()=>endCiv(civ,civ.tEnd,civ.endWhy));
  return civ;
}
function emitC(c,...a){const e=emit('civ',...a);e.civ=c;return e;}
function civHome(c,t){let g=c.homeHist[0][1];for(const [tt,gg] of c.homeHist)if(tt<=t)g=gg;else break;return g;}
function civR(c,t){if(!(t>c.tSpace))return 0;const te=t-Math.min(dkLost(c,t),t-c.tSpace); // 퇴보한 기간만큼 확장이 멈춤
  let d=(te-c.tSpace)*c.v;
  if(c.ftlSeg)for(const g of c.ftlSeg){const a=Math.max(g[0],c.tSpace),b=Math.min(g[1],te);if(b>a)d+=(b-a)*(c.vF-c.v);} // 초광속이던 구간만 더 빠르게
  return Math.max(0,d)*306.6;} // kpc
function civPower(c,t){
  const st=civState(c,t),s=c.star,pl=c.planet;let Ls;try{Ls=Math.max(starProps(s,Math.min(t,s.deathT||t)).L,1e-4);}catch(e){Ls=1;}
  const ageYr=Math.max(0,(t-c.t0)*1e9),aM=pl.a*1.496e11,Rp=pl.r*6.371e6;
  const logPl=Math.log10(Ls*3.828e26*Rp*Rp/(4*aM*aM));const eco=c.b?c.b.eco:1;let logP=Math.min(logPl,11+0.00019*ecoAcc(c,ageYr,eco)); // 경제력이 높을수록 에너지 사용이 빨리 늘어남
  if(st.ph==='stellar'||st.ph==='galactic'){const q=clamp((t-c.tSpace)/1e-4*eco,0,1);const logStar=Math.log10(Ls*3.828e26);logP=Math.max(logP,lerp(logPl,logStar,q));
    if(st.ph==='stellar'){const home=st.home,f=Math.min(1,Math.pow(st.r/Math.max(home.Rvis,0.1),2));const sys=f*home.Ms/0.5*0.15;if(sys>1)logP=Math.max(logP,Math.log10(sys*0.1*3.828e26));}
    else{let ms=st.home.Ms;for(const x of c.colonies){if(x.t>t)continue;let g=x.g;while(g.dead&&g.mergedInto)g=g.mergedInto;ms+=g.Ms||0;}logP=Math.max(logP,Math.log10(Math.max(ms,1)*0.4*3.828e26));}}
  {const d=Math.min(0.97,dkDepth(c,t)+dkScar(c,t));if(d>0)logP=6+(logP-6)*(1-d);}
  return{logP,K:(logP-6)/10};
}
/* ---------- 문명 수치 (기술력 · 군사력 · 경제력 · 평화지향도 · 이동력) ----------
   기술력 = 100 × K × 타고난 계수. 군사력과 이동력은 기술력에 비례하고, 경제력은 K 성장 속도를, 평화지향도는 외교를 좌우한다. */
function civMob(c){return isFinite(c.tSpace)&&c.v>0?clamp(0.6+0.5*Math.log10(c.v/0.005)/Math.log10(40),0.5,1.2):0.5;}
/* 결속력 (0~1): 구성원이 하나로 뭉치는 정도. 군사력이 이에 비례하고, 높을수록 멸망 확률이 낮고 오래 가며 퇴보기가 짧다. 퇴보기에는 약해진다. */
function cohBase(c,sid){let x=Math.imul(((sid|0)+7)*2654435761^0x5bd1e995,40503)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;const r=sid==null?0.5:(x>>>0)/4294967296;
  const g=c.traits.gov,a=c.traits.att,L=(c.species&&c.species.lines||[]).join(' ');
  let v=0.3+r*0.4+({[_t[472]]:0.34,[_t[471]]:0.3,[_t[467]]:0.16,[_t[465]]:0.12,[_t[466]]:0.06,[_t[468]]:0.06,[_t[464]]:0.02,[_t[463]]:-0.08,[_t[469]]:-0.18,[_t[470]]:-0.26}[g]||0);
  const ek=civEcoSys(c); /* 계획경제가 결속력을 높임 */
  if(ek===_t[575])v+=0.08;else if(ek===_t[577])v-=0.06;if(c.iv&&c.iv.ctl!=null)v+=(c.iv.ctl-50)/50*0.2;v+=c.cohAdj||0;if(a===_t[486])v+=0.06;if(_rx[1].test(L))v+=0.08;if(_rx[2].test(L))v-=0.06;
  return Math.max(0.05,Math.min(0.98,v));}
function civEcoSys(c){if(c.iv&&c.iv.eco)return c.iv.eco;const g=c.traits.gov,a=c.traits.att;
  if(g===_t[471]||g===_t[472]||((g===_t[468]||g===_t[466])&&a!==_t[484]))return _t[575];return a===_t[484]?_t[577]:_t[576];}
/* 경제력의 누적 효과: 개입으로 경제력이 바뀌어도 그때까지 쌓인 성장은 그대로 */
function ecoAcc(c,ageYr,eco){const sg=c.ecoSeg;if(!sg||!sg.length)return ageYr*eco;let k=-1;for(let i=0;i<sg.length;i++)if(sg[i].a<=ageYr)k=i;
  if(k<0)return ageYr*sg[0].e0;return sg[k].acc+(ageYr-sg[k].a)*sg[k].e;}
function civCoh(c,t){const b=c.coh0!=null?c.coh0:0.5,d=dkDepth(c,t);return Math.max(0.02,Math.min(1,b*(1-0.85*d)*(1-0.5*dkScar(c,t))*(godBlessed(c)?1.5:1)));}
function civStats(c,t){const b=c.b||(c.b={tech:1,mil:1,eco:1,peace:50}),K=Math.max(0,civPower(c,t).K),ftl=hasFTL(c,t),gb=godBlessed(c)?1.5:1,tech=100*K*b.tech*gb,coh=civCoh(c,t); // 신의 가호: 모든 수치 ×1.5
  return{K,tech,coh:coh*100,mil:tech*b.mil*coh*2,eco:100*b.eco*(0.4+0.6*K)*gb,peace:Math.min(100,b.peace*gb),mob:tech*civMob(c)*(ftl?1.5+0.5*Math.log10(Math.max(c.vF,1.01)):1),bless:gb>1,
    vmax:ftl?c.vF:(isFinite(c.tSpace)&&t>=c.tSpace?c.v:0),vplan:ftl?c.vF:(isFinite(c.tSpace)?c.v:0),ftl};}
const HUMAN_REF={K:0.73,tech:73,coh:50,mil:73,eco:83.8,peace:50,mob:62,vmax:0,ref:true}; // 2020년대 인류
function humanStats(t){const h=S.civs.find(c=>c.human);if(h&&t>=h.t0&&t<h.tEnd)return civStats(h,t);return HUMAN_REF;}
const MEGA=[
  {k:'ring',name:_t[701],K:0.85,d:_t[702]},
  {k:'fusion',name:_t[703],K:1.0,d:_t[704]},
  {k:'habit',name:_t[705],K:1.15,d:_t[706]},
  {k:'swarm',name:_t[707],K:1.5,d:_t[708]},
  {k:'lift',name:_t[709],K:1.8,d:_t[710]},
  {k:'sphere',name:_t[711],K:2.0,d:_t[712],big:1},
  {k:'engine',name:_t[713],K:2.1,d:_t[714],big:1},
  {k:'brain',name:_t[715],K:2.3,d:_t[716],big:1},
  {k:'beam',name:_t[717],K:2.4,d:_t[718],big:1},
  {k:'penrose',name:_t[719],K:2.6,d:_t[720],big:1},
  {k:'galnet',name:_t[721],K:3.0,d:_t[722],big:1}];
function megaCheck(c,t){if(t<c.megaNext||!c.mega)return;c.megaNext=t+(t-c.t0)*0.03+1e-10;if(dkAt(c,t))return;
  const K=civPower(c,t).K,b=c.b||{tech:1},fo=c.traits&&c.traits.focus||'';
  for(const m of MEGA){if(K<m.K)break;if(c.mega.some(x=>x.k===m.k))continue;const tr=c.megaTry[m.k];if(tr!=null&&K<tr+0.3)continue;c.megaTry[m.k]=K;
    let p=clamp((b.tech-0.6)*1.4,0.2,0.95);if((_rx[3].test(fo)&&(m.k==='swarm'||m.k==='sphere'))||(_rx[4].test(fo)&&m.k==='penrose'))p=1; // 기술력이 높을수록 잘 짓는다
    if(rnd()>p)continue;c.megaNext=t+(t-c.t0)*rr(0.04,0.12)+1e-10;c.mega.push({k:m.k,t});hist(c,t,m.name+_t[723]+(c.speculative?_t[699]:''));
    emitC(c,_t[724],c.name+' · '+m.name,t,c.star.dead?civHome(c,t):c.star,m.big?3:2,!m.big);break;}}
/* ---------- 초월적 능력 (가상의 규칙 · 기본값 꺼짐) ---------- */
const XT={fw:{on:false,k:2.8,p:0.3,n:3,e:0.25},ftl:{on:false,k:2.0,p:0.5,v:10},tm:{on:false,k:2.3,p:0.4,max:3,conds:{end:true,collapse:false,war:false,warStart:false,merge:false,decline:false}}};
// 능력은 [획득, 상실) 구간으로 기록한다. 퇴보로 K가 기준 아래로 떨어지면 기술을 잃고, 다시 올라오면 재개발할 수 있다.
function segHas(a,t){if(!a)return false;for(const g of a)if(t>=g[0]&&t<g[1])return true;return false;}
function hasFTL(c,t){return segHas(c.ftlSeg,t);}
function hasTM(c,t){return segHas(c.tmSeg,t);}
function hasFW(c,t){return segHas(c.fwSeg,t);}
function everX(c,t){return!!((c.ftlSeg&&c.ftlSeg[0]&&c.ftlSeg[0][0]<=t)||(c.tmSeg&&c.tmSeg[0]&&c.tmSeg[0][0]<=t)||(c.fwSeg&&c.fwSeg[0]&&c.fwSeg[0][0]<=t));}
function civV(c,t){return hasFTL(c,t)?c.vF:c.v;}
function xtOpen(a){return a&&a.length&&a[a.length-1][1]===Infinity?a[a.length-1]:null;}
function xtCheck(c,t){
  if(!XT.ftl.on&&!XT.tm.on&&!XT.fw.on)return;
  let K=null;const getK=()=>K==null?(K=civPower(c,t).K):K,ref=()=>c.star.dead?civHome(c,t):c.star;
  // 기술 상실: 퇴보로 K가 기준 아래로 떨어지면 유지할 수 없다
  const segF=XT.ftl.on?xtOpen(c.ftlSeg):null;
  if(segF&&getK()<XT.ftl.k-0.02){segF[1]=t;c.ftlLost=t;c.ftlNo=false; // 회복하면 한 번 더 개발을 시도할 수 있다

    hist(c,t,_t[725]+getK().toFixed(2)+_t[726]);
    emitC(c,_t[727],c.name+_t[728]+getK().toFixed(2)+_t[729]+XT.ftl.k.toFixed(2)+_t[730],t,ref(),4);}
  const segW=XT.fw.on?xtOpen(c.fwSeg):null;
  if(segW&&getK()<XT.fw.k-0.02){segW[1]=t;c.fwNo=false;
    hist(c,t,_t[731]+getK().toFixed(2)+_t[732]);
    emitC(c,_t[733],c.name+_t[728]+getK().toFixed(2)+_t[729]+XT.fw.k.toFixed(2)+_t[734],t,ref(),4);}
  const segT=XT.tm.on?xtOpen(c.tmSeg):null;
  if(segT&&getK()<XT.tm.k-0.02){segT[1]=t;c.tmLost=t;c.tmNo=false;

    hist(c,t,_t[735]+getK().toFixed(2)+_t[726]);
    emitC(c,_t[736],c.name+_t[728]+getK().toFixed(2)+_t[729]+XT.tm.k.toFixed(2)+_t[737],t,ref(),4);}
  if(XT.ftl.on&&!hasFTL(c,t)&&!c.ftlNo&&getK()>=XT.ftl.k){if(rnd()<XT.ftl.p){const again=c.ftl!=null;if(!again)c.ftl=t;
      (c.ftlSeg||(c.ftlSeg=[])).push([t,Infinity]);c.vF=Math.max(1.01,XT.ftl.v*rr(0.4,1));if(!isFinite(c.tSpace)||c.tSpace>t){c.tSpace=t;c.v=c.v||0.05;}
      const sp=cMul(c.vF);
      hist(c,t,_t[738]+(again?_t[739]:_t[740])+_t[741]+sp);emitC(c,_t[738]+(again?_t[739]:_t[740]),c.name+' · '+sp+(EN?' expansion'+(again?' resumes':' begins'):_t[742]+(again?_t[743]:_t[744]))+' (K ≈ '+getK().toFixed(2)+')',t,ref(),5);}else c.ftlNo=true;}
  if(XT.tm.on&&!hasTM(c,t)&&!c.tmNo&&getK()>=XT.tm.k){if(rnd()<XT.tm.p){const again=c.tm!=null;if(!again){c.tm=t;c.tmUses=0;}
      (c.tmSeg||(c.tmSeg=[])).push([t,Infinity]);
      hist(c,t,_t[745]+(again?_t[739]:_t[740])+_t[746]);emitC(c,_t[745]+(again?_t[739]:_t[740]),c.name+_t[747]+(again?_t[748]:_t[749])+' (K ≈ '+getK().toFixed(2)+')',t,ref(),5);}else c.tmNo=true;}
  if(XT.fw.on&&!hasFW(c,t)&&!c.fwNo&&getK()>=XT.fw.k){if(rnd()<XT.fw.p){const again=c.fw!=null;if(!again)c.fw=t;
      (c.fwSeg||(c.fwSeg=[])).push([t,Infinity]);
      if(again&&c.erased!=null){}else if(again){hist(c,t,_t[750]);emitC(c,_t[750],c.name+_t[751]+getK().toFixed(2)+')',t,ref(),5);fwSchedule(c,t);}
      else{hist(c,t,_t[752]);
        emitC(c,_t[753],c.name+_t[754]+getK().toFixed(2)+')',t,ref(),5);fwTick(c,t+1e-9);}
      }else c.fwNo=true;}
}
/* ---------- 제4의 벽: 시뮬레이션임을 깨달은 문명이 물리 법칙을 고쳐 씀 ----------
   우주의 팽창 역사(Friedmann 방정식)에 묶인 값(G, 물질·암흑 에너지 양, 곡률 등)은 이미 지나간 과거까지 바꿔야 하므로 건드리지 않고,
   지금부터의 국소 물리에만 영향을 주는 값을 바꾼다: 핵융합 효율·미세구조 상수·약한 핵력(새로 태어나는 별의 수명·밝기·초신성),
   원시 밀도 요동 Q(헤일로 성장), 중력파 방출. 조작 하나하나는 S.lawMods에 남아 사용자가 되돌릴 수 있다. */
const FW_LIM={fus:[1e-4,1e3],Q:[1e-4,1e3],alpha:[1e-4,1e3],weak:[1e-4,1e3]};
function fwSchedule(c,t){const span=Math.max((Math.min(c.tEnd,T_END)-c.t0),1e-6),dt=span/Math.max(XT.fw.n,0.01)*(-Math.log(1-rnd()*0.999));
  const te=t+dt;if(te<Math.min(c.tEnd,T_END))sched(te,()=>fwTick(c,te));}
/* 트루먼 쇼: 시뮬레이션임을 깨달은 문명은 화면 밖의 관찰자(플레이어)를 의식해, 자기 정보를 하나씩 숨긴다. 문명이 멸망하면 모두 드러남 */
const HIDE_KEYS=[['species',_t[755]],['home',_t[756]],['gov',_t[757]],['K',_t[758]],['stats',_t[759]],['terr',_t[760]],['mega',_t[761]],['xt',_t[762]],['hist',_t[763]]];
/* 2단계: 문명이 스스로 정보를 삭제함 → 이후 이 문명의 사건은 화면에 뜨지 않고, 검색에도 나오지 않으며, 이름과 소멸 여부만 남음 (멸망해도 되살아나지 않음) */
function civErased(c,t){return!!c&&c.erased!=null&&t>=c.erased;}
function evErased(e){if(e.keepErase||e.cat!=='civ')return false;if(civErased(e.civ,e.t))return true;if(e.contact)for(const x of e.contact)if(civErased(x,e.t))return true;return false;}
function civHid(c,t,key){if(civErased(c,t))return true;if(!c||c.dead||!c.hide)return false;for(const e of c.hide)if(e.t<=t&&e.keys.indexOf(key)>=0)return true;return false;}
function civHidN(c,t){const k=new Set();for(const e of c.hide||[])if(e.t<=t)for(const x of e.keys)k.add(x);return k.size;}
function fwTick(c,t){if(S.w2||c.dead||t>=c.tEnd||!hasFW(c,t)||!XT.fw.on||c.erased!=null)return;
  const have=new Set();for(const e of c.hide||[])for(const x of e.keys)have.add(x);const left=HIDE_KEYS.filter(k=>!have.has(k[0]));
  if(c.hide&&c.hide.length&&(!left.length||rnd()<XT.fw.e)){c.erased=t;
    hist(c,t,_t[764]);
    const e=emitC(c,_t[765],c.name+_t[766],t,c.star.dead?civHome(c,t):c.star,5);e.keepErase=true;
    if(S.stats)S.stats.fwDel=(S.stats.fwDel||0)+1;return;}
  if(!left.length)return;
  const n=Math.min(left.length,(c.hide&&c.hide.length?1:2)+(rnd()<0.35?1:0)),pick=[];
  for(let i=0;i<n;i++){const j=Math.floor(rnd()*left.length);pick.push(left.splice(j,1)[0]);}
  (c.hide||(c.hide=[])).push({t,keys:pick.map(k=>k[0])});const names=pick.map(k=>k[1]).join(', ');
  hist(c,t,_t[767]+names+_t[768]);
  emitC(c,_t[769],c.name+_t[770]+names,t,c.star.dead?civHome(c,t):c.star,5);
  if(S.stats)S.stats.fw=(S.stats.fw||0)+1;
  fwSchedule(c,t);}
const fwN=n=>{const v=n<10?+n.toPrecision(2):Math.round(n);return EN?'≈'+v+' per lifetime':_t[771]+v+_t[772];};
const FW_NAME={fus:_t[773],Q:_t[623],alpha:_t[619],weak:_t[620],gw:_t[774]};
function fwVal(k,v){return typeof v==='boolean'?(v?_t[775]:_t[776]):'×'+(v>=0.01&&v<1e4?+v.toPrecision(3):v.toExponential(2));}
// 사용자가 조작을 되돌림: 그 뒤 같은 값을 또 바꿨으면 이번 조작만큼의 배율을 거꾸로 적용
function fwUndo(id){const m=S.lawMods&&S.lawMods[id];if(!m||m.undone)return null;const k=m.key,cur=LAW[k];
  let v;if(typeof m.from==='boolean')v=m.from;else if(cur===m.to)v=m.from;else v=+clamp(cur*m.from/m.to,FW_LIM[k][0],FW_LIM[k][1]).toPrecision(3);
  LAW[k]=v;SK=starK(LAW);m.undone=true;m.tUndo=S.t;
  const e=emitC(m.civ,_t[777],FW_NAME[k]+' '+fwVal(k,cur)+' → '+fwVal(k,v)+' · '+m.civ.name+_t[778],S.t,null,4);e.undo=m.id;return m;}

// 시간 역행: 조건이 맞으면 과거로 돌아가 사건을 없던 일로 만듦. 되돌아간 구간의 기존 기록은 '대체됨', 이후 기록은 '조작된 역사'
function tmTry(c,t,kind,why){
  if(!XT.tm.on||c.dead||!hasTM(c,t)||(c.tmUses||0)>=XT.tm.max)return false;const C=XT.tm.conds;if(!(kind==='warStart'?C.warStart:kind==='decline'?C.decline:(C.end||C[kind])))return false;
  c.tmUses=(c.tmUses||0)+1;const back=Math.max(c.tm,t-(t-c.t0)*rr(0.05,0.3)),span=fmtYears(Math.max(t-back,1e-9)*1e9);
  for(const h of c.hist)if(h.t>=back&&!h.sys)h.rep=true;
  {let n=0;for(let i=c.hist.length-1;i>=0&&n<3;i--){const h=c.hist[i];if(h.sys||h.t<c.tm)continue;h.rep=true;n++;}}
  c.hist.push({t,text:why+_t[779],sys:true,rep:true});
  c.altered=true;c.hist.push({t,text:_t[780]+c.tmUses+_t[781]+why+_t[782]+span+_t[783],sys:true,alt:true,tm:true});
  const e=emitC(c,_t[784],c.name+' · '+why+' → '+span+_t[785]+c.tmUses+_t[786]+(c.tmUses>=XT.tm.max?_t[787]:'')+')',t,c.star.dead?civHome(c,t):c.star,5);e.tm=true;
  if(S.stats)S.stats.tm=(S.stats.tm||0)+1;return true;}
function tmSurvive(c,t){c.tEnd=Math.min(T_END,t+Math.max((t-c.t0)*rr(0.3,1.5),1e-5));c.endWhy=pick(CIV_END_LATE);const te=c.tEnd;sched(te,()=>{if(!c.dead&&Math.abs(c.tEnd-te)<1e-12)endCiv(c,te,c.endWhy);});}

/* ---------- 문명의 퇴보 (암흑기) ----------
   K 척도는 에너지 사용량에서 계산되므로 평소에는 시간과 함께 오르기만 한다.
   실제 역사에서 문명은 꾸준히 발전하지 않으므로, 여기서는 일정 확률로 "퇴보(암흑기)"에 들어가
   그 기간 동안 K가 떨어지고 확장이 멈추며, 회복한 뒤에도 작은 흉터(영구 손실)가 남는다.
   회복하지 못하면 그대로 소멸한다. 사전 설정의 빈도·깊이 레버로 조절한다. */
const DEC_WHY=[_t[788],_t[789],_t[790],_t[791],_t[792],_t[793],_t[794],_t[795],_t[796]];
const DEC_BACK=[_t[797],_t[798],_t[799],_t[800],_t[801]];
function dkAt(c,t){const a=c.dks;if(!a)return null;let best=null;for(let i=a.length-1;i>=0;i--){const d=a[i];if(t>=d.t0&&t<d.te&&(!best||d.depth>best.depth))best=d;}return best;}
function dkDepth(c,t){const d=dkAt(c,t);if(!d)return 0;const q=(t-d.t0)/Math.max(d.te-d.t0,1e-30);
  // 급격히 떨어졌다가 천천히 회복하는 모양
  return d.depth*(q<0.25?q/0.25:1-Math.pow((q-0.25)/0.75,1.6)*(d.die?0:1));}
function dkScar(c,t){const a=c.dks;if(!a)return 0;let v=0;for(const d of a){if(d.te<=t&&!d.die)v+=d.scar;}return Math.min(0.6,v);}
function dkLost(c,t){const a=c.dks;if(!a||!a.length)return 0;let v=0;for(const d of a){if(d.te<=t)v+=d.te-d.t0;else if(t>d.t0)v+=t-d.t0;}return v;}
function startDecline(c,t,o){
  const age=t-c.t0,rest=c.tEnd-t;if(!(age>0)||!(rest>0))return;
  const q=c.coh0!=null?c.coh0:0.5,depth=o?o.depth:Math.min(0.95,rr(0.12,0.62)*(LAW.decD||1)),dur=Math.min(age*(o?o.dur:rr(0.06,0.32))*(1.5-q),rest*0.6),why=o?o.why:pick(DEC_WHY); /* 결속력이 높을수록 퇴보기가 짧음 */
  if(!(dur>0))return;
  if(!o&&tmTry(c,t,'decline',why+_t[802])){tmSurvive(c,t);return;}
  const die=!o&&rnd()<depth*0.3*(1.6-1.2*q)&&!c.human,d={t0:t,te:t+dur,depth,why,die,scar:depth*0.08*rr(0.3,1.6)};
  c.dks.push(d);
  hist(c,t,_t[803]+why+_t[804]+Math.round(depth*100)+_t[805]);
  emitC(c,_t[806],c.name+' · '+why+' (K '+Math.round(depth*100)+_t[807]+fmtYears(dur*1e9)+_t[808],t,c.star.dead?civHome(c,t):c.star,3);
  if(S.stats)S.stats.dec=(S.stats.dec||0)+1;
  if(die){sched(d.te,()=>{if(!c.dead)endCiv(c,d.te,why+_t[809]);});}
  else sched(d.te,()=>{if(c.dead||t>=c.tEnd)return;
    if(c.ftl!=null)c.ftlNo=false;if(c.tm!=null)c.tmNo=false; // 회복했으면 잃어버린 기술을 다시 개발해 볼 수 있다
    hist(c,d.te,_t[810]+pick(DEC_BACK)+(d.scar>0.03?_t[811]:''));
    emitC(c,_t[812],c.name+_t[813]+fmtYears(dur*1e9)+_t[814],d.te,c.star.dead?civHome(c,d.te):c.star,2);});
}
function updateDecline(c,t0,t1){
  if(!LAW.decOn||c.dead)return false;
  if(dkAt(c,t1))return true;
  const a=Math.max(t0-c.t0,(c.tEnd-c.t0)*0.02,1e-12),b=t1-c.t0;if(!(b>a))return false;
  if(t1>c.tEnd-(c.tEnd-c.t0)*0.02)return false;
  const dL=Math.log10(b/a);if(!(dL>0))return false;
  if(rnd()<1-Math.exp(-1.2*(LAW.decR||0)*dL))startDecline(c,t1);
  return !!dkAt(c,t1);
}
function civReach(c,t){const r=c.rs;if(!r.length||t<r[0][0])return 0;let lo=0,hi=r.length-1;if(t>=r[hi][0])return r[hi][1];while(hi-lo>1){const m=(lo+hi)>>1;if(r[m][0]<=t)lo=m;else hi=m;}const q=(t-r[lo][0])/((r[hi][0]-r[lo][0])||1);return lerp(r[lo][1],r[hi][1],q);}
function civState(c,t){const alive=t>=c.t0&&t<c.tEnd;let ph;if(!alive)ph=t<c.t0?'pre':'dead';else if(!(t>c.tSpace))ph='planet';else if(!(c.tFill&&t>=c.tFill))ph='stellar';else ph='galactic';const dk=alive?dkAt(c,t):null;return{alive,ph,r:civR(c,t),reach:civReach(c,t),home:civHome(c,t),dk,dec:dk?dkDepth(c,t):0,scar:alive?dkScar(c,t):0};}
/* 침략자 판정: 그 시점에 살아 있고, 먼저 생겼으며, 실제로 닿을 수 있는 문명(이미 접촉 · 같은 은하에서 우주 진출 · 은하 간 확장 범위 안 · 고향 은하의 식민 지배자) */
function civInvader(c,t){const gc=civHome(c,t);let best=null,bp=-1;
  for(const o of S.civs){if(o===c||o.dead||t<o.t0||t>=o.tEnd||o.t0>=c.t0||civErased(o,t))continue;
    const go=civHome(o,t);let ok=c.contacts.has(o)||gc.civOwner===o;
    if(!ok&&t>o.tSpace&&go===gc)ok=true;
    if(!ok&&o.tFill&&t>=o.tFill&&Math.hypot(go.x-gc.x,go.y-gc.y)<=o.reach)ok=true;
    if(!ok)continue;const p=civStats(o,t).mil;if(p>bp){bp=p;best=o;}}
  return best;}
function endCiv(c,t,why,noTM){
  if(c.dead||c.shadowed)return;
  if(why===_t[498]){const inv=civInvader(c,t);
    if(inv){why=inv.name+_t[815];c.contacts.add(inv);inv.contacts.add(c);hist(inv,t,c.name+_t[816]);}
    else why=pick(CIV_END_LATE.filter(x=>x!==_t[498]));} /* 닿을 수 있는 더 오래된 문명이 없으면 침략으로 멸망할 수 없음 */
  if(godBlessed(c)){hist(c,t,'"'+why+_t[817]);
    if((S.godSaved=(S.godSaved||0)+1)%5===1||t-(S.godSavedT||-1)>0.5){S.godSavedT=t;godEmit(_t[818],c.name+_t[819]+why,t,c.star.dead?null:c.star,4);}
    if(t>=c.tEnd-1e-12){c.tEnd=Math.min(T_END,t+Math.max((t-c.t0)*0.5,1e-3));const te=c.tEnd;sched(te,()=>{if(!c.dead&&Math.abs(c.tEnd-te)<1e-12)endCiv(c,te,c.endWhy);});}
    return;}
  if(!noTM){const kind=_rx[5].test(why)?'war':_rx[6].test(why)?'merge':'collapse';if(tmTry(c,t,kind,why)){tmSurvive(c,t);return;}}c.dead=true;for(const r of S.rels)if(r.tEnd==null&&(r.a===c||r.b===c))relEnd(r,t,c.name+_t[820]);c.tEnd=t;c.endWhy=why;c.star.civHost=false;
  hist(c,t,_t[821]+why);hist(c.star,t,'"'+c.name+_t[822]+why);
  emitC(c,_t[823],c.name+' · '+why+_t[824]+fmtYears((t-c.t0)*1e9),t,c.star,3);
}
/* 비밀: 그림자 저장 — 멸망한 문명과 그 항성계를 되살림 (남은 수명 = 이전 전체 수명의 50~150%) */
const REM_K=['wd','ns','bh','none'];
function remIdx(s){for(let i=0;i<s.st.length;i++)if(REM_K.includes(s.st[i].k))return i;return s.st.length;}
function reviveStar(s,t,age){
  let g=s.g;while(g&&g.dead&&g.mergedInto)g=g.mergedInto;if(g)s.g=g;
  const wasGone=s.dead||s.retired||s.idx==null,iR=remIdx(s);
  age=Math.max(0,age);let si=0;while(si<iR-1&&s.st[si].b<=age)si++;
  s.dead=false;s.retired=false;s.kind='star';s.si=si;s.tb=t-age;s.deathT=null;s.goneWhy=null;s.remT=undefined;s.shadow=null;s.ver++;
  if(wasGone&&s.g){s.g.stars.add(s);s.idx=S.stars.length;S.stars.push(s);}
  const st=s.st[si];if(st&&isFinite(st.b))S.heap.push(s.tb+st.b,{k:'st',s,v:s.ver});
  hist(s,t,_t[825]);}
/* 죽은 별(백색왜성·중성자별·블랙홀·사라진 별)을 살아 있는 별로 되돌림: 남은 수명 = 이전 생애의 50~150% */
function shadowStarOK(s){return!!s&&(s.kind==='wd'||s.kind==='ns'||s.kind==='bh'||(s.dead&&s.st&&s.prevKind!=null&&!s.mergedInto))&&!!s.st&&remIdx(s)<s.st.length;}
function reviveDeadStar(s,t){if(!shadowStarOK(s))return false;const iR=remIdx(s),tl=s.st[iR].a,life=Math.max(tl,1e-6),nl=life*rr(0.5,1.5);
  reviveStar(s,t,Math.max(0,tl-nl));const rest=Math.min(nl,tl);
  const e=emit('iv',_t[826],s.name+_t[827]+fmtYears(rest*1e9),t,s,4);return true;}
function reviveCiv(c,t){
  if(!c||!c.dead)return false;const s=c.star;
  if(s){const ageB=Math.max(0,c.t0-s.tb);if(s.dead||s.retired||s.kind!=='star'||s.si>0)reviveStar(s,t,Math.min(ageB,s.st[0].b*0.5));s.civHost=true;}
  /* 그림자 병사: 수명·전쟁·퇴보·신의 심판 등 어떤 이유로도 스스로 죽지 않음. 해제(2초 길게 누르기)할 때만 다시 멸망 */
  c.dead=false;c.shadowed=true;c.tEnd=T_END;c.endWhy=_t[828];c.revived=(c.revived||0)+1;c.shadow=null;
  hist(c,t,_t[829]);
  const e=emit('iv',_t[826],c.name+_t[830],t,s&&!s.dead?s:null,4);e.civ=c;return true;}
function releaseShadow(c,t){if(!c||!c.shadowed||c.dead)return false;c.shadowed=false;c.released=true;c.shadow=null;c.tEnd=t;
  endCiv(c,t,_t[828],true);const e=emit('iv',_t[828],c.name+_t[831],t,c.star&&!c.star.dead?c.star:null,4);e.civ=c;return true;}
function updateCivs(t0,t1){
  if(!S.civs.length)return;const dt=t1-t0;
  for(const c of S.civs){if(c.dead||t1<c.t0)continue;const inDk=updateDecline(c,t0,t1);if(c.dead)continue;xtCheck(c,t1);megaCheck(c,t1);
    let g=c.homeHist[c.homeHist.length-1][1];if(g.dead&&g.mergedInto){while(g.dead&&g.mergedInto)g=g.mergedInto;c.homeHist.push([t1,g]);}
    if(!(t1>c.tSpace))continue;
    if(!c.tFill&&!inDk&&civR(c,t1)>=g.Rvis){c.tFill=t1;hist(c,t1,g.name+_t[832]);emitC(c,_t[833],c.name+' · '+g.name,t1,g,4);c.rs.push([t1,0]);}
    if(c.tFill&&!inDk){const add=civV(c,t1)*0.3066*dt/Math.max(S.a,1e-6);c.reach+=add;const last=c.rs[c.rs.length-1];if(!last||c.reach>last[1]*1.03+1e-4)c.rs.push([t1,c.reach]);
      const R=c.reach,R2=R*R;
      if(R>0.05)for(const gg of S.galaxies){if(gg.dead||!gg.formed||gg===g||gg.civOwner===c)continue;const dx=gg.x-g.x,dy=gg.y-g.y;if(dx*dx+dy*dy>R2)continue;
        if(gg.civOwner&&!gg.civOwner.dead&&gg.civOwner!==c)continue;
        gg.civOwner=c;c.colonies.push({g:gg,t:t1});const n=c.colonies.length;hist(c,t1,gg.name+_t[834]);
        if(n<=3||n%10===0)emitC(c,n===1?_t[835]:_t[836],c.name+' → '+gg.name+(n>1?_t[837]+n+_t[838]:''),t1,gg,n===1?4:2,n>3);}
      for(const o of S.civs){if(o===c||o.dead||!o.tFill||c.contacts.has(o))continue;const go=o.homeHist[o.homeHist.length-1][1];const d=Math.hypot(go.x-g.x,go.y-g.y);if(d>c.reach+o.reach)continue;
        civContact(c,o,t1,g);}}
    // 같은 은하 안에서 영토가 맞닿은 문명끼리의 접촉
    {const rc=Math.min(civR(c,t1),g.Rvis*1.1);
      for(const o of S.civs){if(o===c||o.dead||t1<o.t0||c.contacts.has(o))continue;const go=o.homeHist[o.homeHist.length-1][1];
        if(go!==g){if(go.civOwner===c&&c.tFill)civContact(c,o,t1,go);continue;} // 식민 은하에서 태어난 문명을 발견
        const ro=Math.min(civR(o,t1),g.Rvis*1.1);const a1=c.star,a2=o.star;
        const d=Math.hypot(a1.r*Math.cos(a1.th)-a2.r*Math.cos(a2.th),a1.r*Math.sin(a1.th)-a2.r*Math.sin(a2.th));
        if(d<=rc+ro)civContact(c,o,t1,g);}}
  }
}
// ---- 문명 간 관계 (평화 조약 · 교역 동맹 · 전쟁 · 통합) ----
function relNew(c,o,t,type,desc){const r={id:++S.oid,kind:'rel',a:c,b:o,t0:t,tEnd:null,result:null,phases:[[t,type,desc]]};S.rels.push(r);return r;}
function relType(r,t){let ty=null;for(const p of r.phases)if(p[0]<=t)ty=p[1];return ty;}
function relSet(r,t,type,desc){if(r.tEnd!=null)return;r.phases.push([t,type,desc]);}
function relEnd(r,t,result){if(r.tEnd!=null)return;r.tEnd=t;r.result=result;r.phases.push([t,_t[839],result]);}
function startWar(r,t,why){const c=r.a,o=r.b;
  for(const x of[c,o])if(tmTry(x,t,'warStart',(x===c?o:c).name+_t[840])){relSet(r,t,_t[841],_t[842]);return;}
  relSet(r,t,_t[612],why);const te=t+rr(0.01,0.3);
  sched(te,()=>{if(r.tEnd!=null||c.dead||o.dead)return;const tt=Math.max(S.t,te);
    const sc=civStats(c,tt),so=civStats(o,tt),pz=(sc.peace+so.peace)/200,mc=Math.max(sc.mil,0.1),mo=Math.max(so.mil,0.1);
    if(rnd()<clamp(0.8-0.6*pz,0.15,0.85)){let w=rnd()<mc*mc/(mc*mc+mo*mo)?o:c;if(godBlessed(w)||w.shadowed)w=w===c?o:c;if(w.shadowed){relSet(r,tt,_t[841],_t[843]);return;}const v=w===c?o:c; // w = 패배한 쪽 (신의 가호를 받는 쪽은 지지 않음)
      if(tmTry(w,tt,'war',_t[844]+v.name+_t[845])){tmSurvive(w,tt);relSet(r,tt,_t[841],_t[846]);hist(v,tt,w.name+_t[847]);return;}
      relEnd(r,tt,v.name+_t[848]+w.name+_t[849]);
      emitC(v,_t[850],v.name+_t[848]+w.name+_t[851]+fmtYears((tt-t)*1e9)+')',tt,v.star.dead?civHome(v,tt):v.star,4).contact=[c,o];
      hist(v,tt,w.name+_t[852]);endCiv(w,tt,_t[844]+v.name+_t[845],true);}
    else{relSet(r,tt,_t[841],_t[843]);hist(c,tt,o.name+_t[853]);hist(o,tt,c.name+_t[853]);
      emitC(c,_t[854],c.name+' ↔ '+o.name+_t[855]+fmtYears((tt-t)*1e9),tt,c.star.dead?civHome(c,tt):c.star,4).contact=[c,o];}});}
function civContact(c,o,t1,g){
  c.contacts.add(o);o.contacts.add(c);const x=rnd();let what,title=_t[856],r;
  const sc=civStats(c,t1),so=civStats(o,t1),pz=(sc.peace+so.peace)/200,pWar=0.4*(1-pz),pRest=1-pWar-0.15,pPeace=pRest*0.45/0.65,pTrade=pRest-pPeace; // 평화지향도가 높을수록 조약, 낮을수록 침공
  if(x<pPeace){what=_t[857];r=relNew(c,o,t1,_t[841],what);}
  else if(x<pPeace+pTrade){what=_t[858];r=relNew(c,o,t1,_t[859],what);}
  else if(x<pPeace+pTrade+pWar){what=_t[860];title=_t[861];r=relNew(c,o,t1,_t[612],what);r.phases.length=0;startWar(r,t1,_t[862]);}
  else if(c.shadowed&&o.shadowed){what=_t[857];r=relNew(c,o,t1,_t[841],what);}
  else{let w=sc.tech<so.tech?c:o;if(w.shadowed)w=w===c?o:c;const v=w===c?o:c;
    if(tmTry(w,t1,'merge',v.name+_t[863])){what=_t[864];r=relNew(c,o,t1,_t[841],what);}
    else{what=w.name+_t[865]+v.name+_t[866];title=_t[867];r=relNew(c,o,t1,_t[868],what);relEnd(r,t1,what);v.reach=Math.max(v.reach,w.reach);endCiv(w,t1,v.name+_t[863],true);}}
  hist(c,t1,o.name+_t[869]+what);hist(o,t1,c.name+_t[869]+what);
  const e=emitC(c,title,c.name+' ↔ '+o.name+' · '+what,t1,c.star.dead?g:c.star,5);e.contact=[c,o];
}
function updateRels(t0,t1){const dt=t1-t0;if(!S.rels.length||dt<=0)return;
  for(const r of S.rels){if(r.tEnd!=null)continue;const ty=relType(r,t1);if(ty!==_t[841]&&ty!==_t[859])continue;
    const pz=((r.a.b?r.a.b.peace:50)+(r.b.b?r.b.b.peace:50))/200;
    if(rnd()<Math.min(1,0.06*(1-pz)*dt)){const why=pick([_t[870],_t[871],_t[872],_t[873],_t[874]]);
      hist(r.a,t1,r.b.name+_t[875]+why+_t[876]);hist(r.b,t1,r.a.name+_t[875]+why+_t[876]);
      emitC(r.a,_t[877],r.a.name+' ↔ '+r.b.name+' · '+why,t1,r.a.star.dead?civHome(r.a,t1):r.a.star,4).contact=[r.a,r.b];startWar(r,t1,why);}
    else if(ty===_t[841]&&rnd()<Math.min(1,0.04*pz*dt)){relSet(r,t1,_t[859],_t[878]);emitC(r.a,_t[879],r.a.name+' ↔ '+r.b.name,t1,r.a.star.dead?civHome(r.a,t1):r.a.star,3).contact=[r.a,r.b];}}}

/* =====================================================================
   초기 조건
   ===================================================================== */
/* ── 우주 거미줄과 은하 목록 ──
   ① 이 우주의 파워 스펙트럼에서 뽑은 초기 요동을 52만 입자의 중력 계산(PHYS.webRun)으로 키움 → 암흑물질의 실제 흐름
   ② 헤일로 질량은 질량 함수(Despali 2016)에서 뽑아, 무거운 것은 밀도 봉우리에, 가벼운 것은 편향(bias)에 맞는 자리의 입자에 붙임
   ③ 은하는 그 입자를 따라 움직이고, 질량은 확장 프레스-셰흐터 평균 성장(PHYS.growthTab)에 헤일로마다 다른 빠르기(us)를 곱해 자람.
      어느 시대에도 무거운 헤일로가 질량 함수보다 많아지지 않게 다듬고(PHYS.mahCap), 병합은 관측·시뮬레이션 병합률(Fakhouri 외 2010)로 일어남 */
let WEBW=null;
function webPrepare(){const C=COS,L=LAW,sg=sigC(C,L),Q=L.Q;
  let tref=Math.min(C.T0||13.8,C.turn!=null?C.turn*0.98:Infinity,C.tFinal*0.9,60);
  /* 구조가 천천히 자라는 우주: 은하 질량 덩어리(10¹² M☉)가 무너질 만큼 자라는 때까지 기준 시점을 미룸 (끝내 못 자라면 성장이 멈추는 때) */
  {const need=1.1/sg.at(12),tm=Math.min(C.turn!=null?C.turn*0.98:Infinity,C.tFinal*0.9,1e5);if(Q*C.DofT(tref)<need&&tm>tref){const Dg=Math.min(need,0.985*Q*C.DofT(tm));let lo=tref,hi=tm;for(let i=0;i<60;i++){const m=Math.sqrt(lo*hi);if(Q*C.DofT(m)<Dg)lo=m;else hi=m;}tref=hi;}}
  const Dr=Q*C.DofT(tref);
  const s1=sg.at(Math.log10(2.2e14)),tL=Math.min(C.tFinal*0.98,C.turn!=null?C.turn:Math.max(1e3,3*tref)),cap=1.7/s1,Dend=Math.max(Math.min(Q*C.DofT(tL),cap),1e-9),D1=Math.min(Dr,Dend),D0=Math.min(0.12/s1,D1*0.2),Dout=[];
  for(let i=0;i<10;i++)Dout.push(D0+(D1-D0)*i/9);const iref=9;if(Dend>D1*1.02)for(let i=1;i<=3;i++)Dout.push(D1+(Dend-D1)*i/3);
  const l0=Math.log(1e-4),n=420,dl=(Math.log(60)-l0)/n,lp=[];for(let i=0;i<=n;i++){const v=Math.log(Math.max(sg.lp.P(Math.exp(l0+i*dl)),1e-60));lp.push(isFinite(v)?Math.min(v,60):-138);}
  S.webO={tab:[l0,dl,lp],seed:(S.seed^0x2545F491)|0,Dout,iref};S.webIn=S.webO;S.vol=null; /* 결말의 입체 거미줄(vol.js)이 같은 요동에서 출발함 */S.webRes=null;S.webW=null;S.pop=null;S.webOn=false;S.tref=tref;S.Dref=Dr;S.tGal=Math.min(0.02,0.02*C.tFinal,0.4*(firstGalT(LAW,C)||1)); /* 은하를 놓는 때: 첫 은하가 생기기 전 */S.webJ=[0,0];}
/* 작업자 스레드에서 미리 계산 (화면이 멈추지 않도록). 못 쓰는 환경이면 필요한 순간에 직접 계산.
   앱이 열리면 첫 우주의 거미줄을 바로 계산하기 시작함(webAhead): 시작 단추를 누를 때 씨앗과 법칙이 그대로면 그 결과를 이어서 씀 */
const webKey=o=>JSON.stringify([o.tab,o.seed,o.Dout,o.iref]);
function webEnd(J){J.dead=true;try{J.w.terminate();URL.revokeObjectURL(J.url);}catch(e){}}
function webAhead(){if(WEBW){webEnd(WEBW);WEBW=null;}const J={key:webKey(S.webO),o:S.webO};
  try{J.url=URL.createObjectURL(new Blob([wsrc('physSrc')+'\nonmessage=e=>{const r=PHYS.webRun(e.data);postMessage(r,r.x.concat(r.y,[r.rho]).map(a=>a.buffer));};'],{type:'text/javascript'}));J.w=new Worker(J.url);
    const end=()=>{webEnd(J);if(WEBW===J)WEBW=null;if(S.webO===J.o)S.webW=null;};
    J.w.onmessage=e=>{const on=S.webO===J.o;if(on)S.webRes=e.data;end();if(on)webFineGo();};J.w.onerror=e=>{if(e&&e.preventDefault)e.preventDefault();end();};J.w.postMessage(J.o);S.webW=WEBW=J;}catch(e){S.webW=null;}}
function webStart(){if(WEBFJ&&WEBFJ.key!==webKey(S.webO))webfEnd();if(S.webRes)return;const J=WEBW;if(J&&!J.dead&&J.key===webKey(S.webO)){J.o=S.webO;S.webW=J;return;}webAhead();}
/* 은하가 생기기 직전인데 거미줄 계산이나 은하 놓기가 아직이면 true (시간을 잠깐 멈춤) */
function webHold(dt){if(S.webOn||S.t+(dt||0)<S.tGal)return false;if(!S.webRes)return!!S.webW;popRun(24);return!S.pop.done;}
/* 성장 단계가 같은 기본 우주의 적색편이: D(t)/D(기준) = D₀(z)/D₀(0) */
let _zsT=null;
function zsOf(r){if(!_zsT){const X=[],Z=[];for(let i=0;i<=700;i++){const a=Math.exp(-6+7*i/700),t=COS0.tOfA(a);X.push(COS0.DofT(t)/DSTD);Z.push(1/a-1);}_zsT={X,Z};}
  const {X,Z}=_zsT,n=X.length;if(r<=X[0])return Math.min((1+Z[0])*X[0]/Math.max(r,1e-30)-1,1e9);if(r>=X[n-1])return Z[n-1];return PHYS.interp(X,Z,r);}
function tOfZs(z){const C=COS,X=_zsT.X,Z=_zsT.Z;let r;{let lo=0,hi=Z.length-1;if(z>=Z[0])r=X[0]*(1+Z[0])/(1+z);else if(z<=Z[hi])r=X[hi];else{while(hi-lo>1){const m=(lo+hi)>>1;if(Z[m]>=z)lo=m;else hi=m;}r=X[lo]+(X[hi]-X[lo])*(Z[lo]-z)/(Z[lo]-Z[hi]);}}
  const g=r*S.Dref/LAW.Q;let lo=0,hi=C.N-1;if(C.turn!=null)for(let i=0;i<C.N;i++)if(C.HH[i]<0){hi=i;break;}if(C.DD[hi]<g)return null;while(hi-lo>1){const m=(lo+hi)>>1;if(C.DD[m]<g)lo=m;else hi=m;}return C.T[lo]+(C.T[hi]-C.T[lo])*(g-C.DD[lo])/((C.DD[hi]-C.DD[lo])||1);}
/* 헤일로 질량 성장사 */
/* 별이 태어날 문턱: 원운동 속도 v·16.5 km/s인 헤일로의 질량 (Barkana & Loeb 2001). v = 1이면 비리얼 온도 약 10⁴ K로 원자 수소가 식을 수 있는 '첫 은하',
   v ≈ 0.27(4.5 km/s)이면 수소 분자로 식는 '첫 별'의 작은 헤일로(적어도 약 10⁶ M☉). 그 사이 값은 자외선이 수소 분자를 부수는 정도에 따라 헤일로마다 다름 */
const kCool=(L,C)=>Math.pow(L.G,-1.5)*Math.pow(L.alpha,3)*Math.pow((L.me||1)/(L.mp||1),1.5)*Math.sqrt((OB0+ODM0)/Math.max(C.Ob+C.Odm,1e-6));
const mCool=(z,v)=>Math.max(9.5e7*v*v*v*Math.pow(10/(1+z),1.5),1e6)*kCool(LAW,COS);
/* 화면에 담긴 공간에서 첫 은하가 생기는 때의 예상: 원자 냉각 헤일로(약 1.4×10⁷ M☉)의 요동 σ·D가 기본 우주에서 첫 은하가 나타난 값(오늘의 1/28)에 닿는 순간. 안 생기면 null */
function firstGalT(L,C){const s=sigC(C,L).at(Math.log10(clamp(1.4e7*kCool(L,C),1e5,3e16)))/sig0().at(7.146);if(!(s>0))return null;const target=DSTD/28.2/s;let tf=null;for(let i=0;i<C.N;i++)if(L.Q*C.DD[i]>=target){tf=C.T[i];break;}
  if(tf==null)return null;const ag=2.7255/(1500*L.alpha*L.alpha*(L.me||1));if(ag>1e30)return null;const tg=C.tOfA(ag);return tg==null?(ag>1?null:tf):Math.max(tf,tg);}
const omOf=t=>1.686/Math.max(LAW.Q*COS.DofT(t),1e-30); /* 확장 프레스-셰흐터의 '시각': 붕괴 문턱 1.686 / 성장 인자 */
const mahL=(g,om)=>{const l=Math.min(S.gr.inv(g.u0-g.us*om),g.lF+0.5);return l+S.mcap(om,l);},mahOf=(g,om)=>Math.pow(10,mahL(g,om))*g.Mfin/g.Mf0;
/* 지금 헤일로 질량을 갱신하고 순간 성장률 dM/dt (M☉/Gyr)를 돌려줌 */
function mahStep(g){if(g.u0==null)return 0;const om=S.om,l=S.gr.inv(g.u0-g.us*om),k=g.Mfin/g.Mf0;if(!(l<g.lF+0.5)){g.Mh=Math.max(g.Mh,Math.pow(10,g.lF+0.5)*k);return 0;}
  const c=S.mcap(om,l),M=Math.pow(10,l+c)*k;g.Mh=Math.max(g.Mh,M);let r=S.gr.F(l)*g.us; /* d ln M/dω */if(c<0){const e=0.01*om,l2=S.gr.inv(g.u0-g.us*(om-e));r=(l2+S.mcap(om-e,l2)-l-c)*Math.LN10/e;}
  g.ge=Math.max(r,0)/S.gr.F(Math.log10(g.Mh));return Math.max(0,M*r*S.dom);}
/* 목록의 헤일로는 오늘까지 살아남은 것들의 주된 조상이라서, 먼 과거에는 같은 질량의 모든 헤일로보다 조금 느리게 자람. 살아남은 은하 하나하나는 제 성장사 그대로 자라야 하고,
   그 무렵 우주 전체의 평균을 낼 때(catMean)만 성장률의 평균을 이론의 평균 성장(PHYS.growthTab)에 맞춤. 반 자릿수 칸마다 */
function growNorm(){const n=19,W=new Float64Array(n),Q=new Float64Array(n),E=new Float64Array(n);
  for(const g of S.galaxies){if(g.dead||g.script||g.mrg||g.merging||g.u0==null||!g.formed||!(g.wt>0)||!(g.dM>0)||!(g.ge>=0))continue;const x=clamp(2*(Math.log10(g.Mh)-6.5),0,n-1.001),i=x|0,f=x-i;for(const [j,w] of [[i,g.wt*(1-f)],[i+1,g.wt*f]]){W[j]+=w;Q[j]+=w*w;E[j]+=w*g.ge;}}
  const N=W.map((w,j)=>{if(!(E[j]>0))return 1;const m=w*w/Q[j];return clamp(1+(w/E[j]-1)*m/(m+10),0.7,1.5);});
  return g=>{const x=clamp(2*(Math.log10(g.Mh)-6.5),0,17.999),i=x|0;return N[i]+(N[i+1]-N[i])*(x-i);};}
/* 목록에 담는 범위: 가운데는 왜소은하까지, 바깥은 무거운 헤일로만 (실제 은하 탐사의 밝기 한계 표본과 같은 방식) */
const LCUT=[[9.2,7],[9.8,14],[10.4,28],[10.9,48],[11.3,80],[11.7,130],[12,190],[12.25,243]],rMaxOf=lm=>{const L=LCUT;if(lm<=L[0][0])return L[0][1]*Math.pow(10,(lm-L[0][0])*0.5);for(let i=1;i<L.length;i++)if(lm<L[i][0])return L[i-1][1]+(L[i][1]-L[i-1][1])*(lm-L[i-1][0])/(L[i][0]-L[i-1][0]);return 243;};
/* 은하 놓기는 0.2~0.4초 걸리므로, 거미줄 계산이 끝나면 첫 은하의 때가 오기 전까지 화면마다 조금씩 미리 해 둠. 제 난수 줄기만 쓰므로 언제 나눠 해도 결과가 같음.
   그사이 법칙이 바뀌었으면 버리고 그때의 법칙으로 다시 함 */
const popKey=()=>JSON.stringify(LAW)+S.real;
function popRun(ms){if(!S.webRes)return;let P=S.pop;if(!P)P=S.pop={W:S.webRes,C:COS,key:popKey(),R:mulberry32((S.seed^0x6A09E667)>>>0),oid:0,L:[],out:null,done:false};if(P.done)return;P.g=P.g||popGen(P);
  const R0=R,id=S.oid,t=ms?performance.now()+ms:Infinity;R=P.R;S.oid=P.oid;try{do{if(P.g.next().done)P.done=true;}while(!P.done&&performance.now()<t);}finally{P.oid=S.oid;R=R0;S.oid=id;}}
function webPopulate(){S.webOn=true;if(!S.webRes)S.webRes=PHYS.webRun(S.webO);if(S.pop&&(S.pop.C!==COS||S.pop.key!==popKey()))S.pop=null;popRun();
  const P=S.pop;S.pop=S.webRes=S.webO=null;if(!P.out){S.nHalo=0;return;}for(const g of P.L){g.id+=S.oid;S.galaxies.push(g);}S.oid+=P.oid;S.web=P.out;S.nHalo=S.galaxies.length;webFine();
  const R0=R;R=P.R;try{exoPlace();}finally{R=R0;}moveGals(S.t);}
/* 입자 하나의 길: 화면 한가운데(ox, oy)를 원점으로, 상자의 끝을 넘어가도 이어지게 */
function webPath(W,p){const {ir}=W,ns=W.xs.length,dw=v=>v-BOX*Math.round(v/BOX),px=new Float32Array(ns),py=new Float32Array(ns),x=dw(W.xs[ir][p]-W.ox[ir]),y=dw(W.ys[ir][p]-W.oy[ir]);px[ir]=x+CX;py[ir]=y+CY;for(const s of [-1,1]){let a=x,b=y;for(let i=ir+s;i>=0&&i<ns;i+=s){a+=dw((W.xs[i][p]-W.ox[i])-a);b+=dw((W.ys[i][p]-W.oy[i])-b);px[i]=a+CX;py[i]=b+CY;}}return[px,py];}
const webIn=q=>{for(let i=0;i<q[0].length;i++)if(!inDisk(q[0][i],q[1][i],0.5))return false;return true;};
/* 촘촘한 거미줄(web.js): 우주가 시작된 뒤 다른 스레드에서 같은 처음 요동을 한 칸 0.98 Mpc 격자로 다시 풀고, 끝나면 은하의 길과 지도를 바꿔 끼움.
   기억 장치가 작거나 웹어셈블리를 못 쓰는 기기는 처음 계산(한 칸 1.95 Mpc)을 그대로 씀 */
let WEBFJ=null,webfP=null;const webfLoad=()=>typeof WEBF!=='undefined'?Promise.resolve():webfP||(webfP=new Promise((ok,no)=>{const s=document.createElement('script');s.src='web.js?v='+(window.UNI_VER||'');s.onload=()=>ok();s.onerror=()=>{webfP=null;s.remove();no();};document.head.appendChild(s);}));
const webfEnd=()=>{if(WEBFJ){WEBFJ.end();WEBFJ=null;}};
/* 처음 거미줄이 나오면 은하를 놓기 전에 미리 시작함. out: 아직 끼우지 못한 결과 */
function webFineGo(){const o=S.webIn,dm=navigator.deviceMemory||4;if(!o||dm<3||typeof WebAssembly==='undefined'||typeof Worker==='undefined')return;const key=webKey(o);if(WEBFJ&&WEBFJ.key===key)return;webfEnd();
  webfLoad().then(()=>{if(S.webIn!==o&&(!S.webIn||webKey(S.webIn)!==key)||WEBFJ&&WEBFJ.key===key)return;webfEnd();const J=WEBFJ=WEBF.start(wsrc('physSrc'),wsrc('gxSrc'),o,dm>=8?1:2,r=>{if(WEBFJ!==J)return;if(S.web)webSwap(S.web,r);else J.out=r;},()=>{if(WEBFJ!==J)return;if(S.web)S.web.fine=false;WEBFJ=null;});J.key=key;},()=>{});}
function webFine(){const J=WEBFJ;if(S.web&&J&&J.out&&J.key===webKey(S.webIn)){const r=J.out;J.out=null;webSwap(S.web,r);}else webFineGo();}
/* 지금 지나고 있는 구간의 두 끝은 그대로 두어 은하가 튀지 않게 하고, 그다음 단계부터 새 길로 */
function webSwap(tr,r){tr.xs=r.xs;tr.ys=r.ys;tr.ox=r.xs.map(a=>a[tr.ctr]);tr.oy=r.ys.map(a=>a[tr.ctr]);tr.fine=true;tr.ms=r.ms;tr.nf=r.n;const D=LAW.Q*S.D,i0=D<=tr.Ds[0]*1.02?0:webAt(tr.Ds,D)[0]+2;
  for(const g of S.galaxies){if(!g.px||g.wp==null||g.dead)continue;const q=webPath(tr,g.wp);if(!webIn(q))continue;for(let i=i0;i<q[0].length;i++){g.px[i]=q[0][i];g.py[i]=q[1][i];}}}
function* popGen(PO){const W=PO.W,GL=PO.L,C=COS,L=LAW,sg=sigC(C,L),Dr=S.Dref,ir=W.iref,X=W.x[ir],Y=W.y[ir],rho=W.rho,NC=X.length,ns=W.Ds.length;if(![0,1,2,3].every(i=>isFinite(X[i*999])&&isFinite(W.x[ns-1][i*999])))return;
    const h=PHYS.hmf(sg,sg.lp.rhoM,Dr,0),gr=S.gr=PHYS.growthTab(sg),om0=1.686/Dr;yield;S.mcap=PHYS.mahCap(sg,h,om0,sg.lp.rhoM);yield;
    /* 실수 값(양수) 차례로 번호 매기기: 부동소수점의 비트를 정수로 읽으면 크기 순서와 같으므로, 번호와 묶은 수를 비교 함수 없이 빠르게 정렬 */
    const rank=(v,rev)=>{const u=new Uint32Array(v.buffer,v.byteOffset,NC),K=new Float64Array(NC),o=new Uint32Array(NC);for(let i=0;i<NC;i++)K[i]=(rev?4294967295-u[i]:u[i])*131072+i;K.sort();for(let i=0;i<NC;i++)o[i]=K[i]%131072;return o;},hyp=(x,y)=>Math.sqrt(x*x+y*y);
    const wr=v=>v-BOX*Math.floor(v/BOX),dw=v=>v-BOX*Math.round(v/BOX),pois=l=>{if(l>40)return Math.max(0,Math.round(l+Math.sqrt(l)*gauss()));let k=0,p=Math.exp(-l),c=p;const u=rnd();while(u>c&&k<400){k++;p*=l/k;c+=p;}return k;};
    /* 격자로 이웃 찾기 (주기 경계) */
    const NG=125,gs=BOX/NG,hd=new Int32Array(NG*NG).fill(-1),nx=new Int32Array(NC);for(let i=0;i<NC;i++){const c=Math.floor(wr(X[i])/gs)%NG+(Math.floor(wr(Y[i])/gs)%NG)*NG;nx[i]=hd[c];hd[c]=i;}yield;
    const near=(x,y,r,f)=>{const a=Math.floor((x-r)/gs),b=Math.floor((x+r)/gs),c=Math.floor((y-r)/gs),d=Math.floor((y+r)/gs);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)for(let k=hd[((i%NG)+NG)%NG+(((j%NG)+NG)%NG)*NG];k>=0;k=nx[k]){const q=hyp(dw(X[k]-x),dw(Y[k]-y));if(q<r)f(k,q);}};
    const used=new Uint8Array(NC);
    /* 큰 헤일로 둘레 0.8~7 Mpc의 빈 입자 하나 (후보는 헤일로마다 한 번만 찾음) */
    const cand=(H,x,y)=>{let c=H.cnd;if(!c){c=[];near(x,y,7,(q,dd)=>{if(!used[q]&&dd>0.8)c.push(q);});H.cnd=c;}while(c.length){const i=Math.floor(rnd()*c.length),q=c[i];if(!used[q])return q;c[i]=c[c.length-1];c.pop();}return-1;};
    /* ① 은하단과 은하군 (10¹³·²⁵ M☉ 이상, 판 전체 15.6 Mpc 두께): 무거운 순서대로 밀도 봉우리에 */
    const LC=13.25,cl=[];for(let l=LC;l<16;l+=0.05){const n=pois(h(l+0.025)*0.05*BOX*BOX*15.625);for(let i=0;i<n&&cl.length<1100;i++)cl.push({lm:l+0.05*rnd()});}cl.sort((a,b)=>b.lm-a.lm);
    if(cl.length){const od=rank(rho,true);yield;let c=0;const done=[],cg=new Map(),ck=(x,y)=>Math.floor(wr(x)/10)+50*Math.floor(wr(y)/10);
      for(let i=0;i<NC&&c<cl.length;i++){if(i%400===399)yield;const p=od[i];let ok=true;const ex=clamp(6*Math.pow(10,(cl[c].lm-14)/3),3.6,14),bx=Math.floor(wr(X[p])/10),by=Math.floor(wr(Y[p])/10);
        for(let v=-2;v<=2&&ok;v++)for(let u=-2;u<=2&&ok;u++){const q=cg.get(((bx+u+50)%50)+50*((by+v+50)%50));if(q)for(const o of q)if(hyp(dw(X[p]-o.x),dw(Y[p]-o.y))<Math.max(ex,o.ex)){ok=false;break;}}
        if(!ok)continue;const o=cl[c++];o.p=p;o.x=X[p];o.y=Y[p];o.ex=ex;o.r2=0.95*Math.pow(10,(o.lm-14)/3);used[p]=1;const k=ck(o.x,o.y);if(cg.has(k))cg.get(k).push(o);else cg.set(k,[o]);done.push(o);}
      cl.length=done.length;}
    /* ② 화면 한가운데(실제 우주면 우리은하): 너무 붐비지 않는 필라멘트, 처녀자리 은하단 같은 무거운 이웃이 약 16 Mpc 거리 */
    let ctr=0,bs=1e9;for(let k=0;k<1500;k++){if(k%100===99)yield;const p=Math.floor(rnd()*NC);if(used[p]||!(rho[p]>1))continue;let s=Math.abs(Math.log(rho[p]/3))*0.7,v=9;
      for(const o of cl){const q=hyp(dw(o.x-X[p]),dw(o.y-Y[p]));if(q<9)s+=(9-q);if(o.lm>14.2&&q<40)v=Math.min(v,Math.abs(q-16.5)/3);}s+=Math.min(v,4);if(s<bs){bs=s;ctr=p;}}used[ctr]=1;
    const cx=W.x.map(a=>a[ctr]),cy=W.y.map(a=>a[ctr]),fx=p=>dw(X[p]-cx[ir]),fy=p=>dw(Y[p]-cy[ir]);
    const WP={xs:W.x,ys:W.y,ox:cx,oy:cy,ir},path=p=>webPath(WP,p),inside=webIn;
    const add=(p,lm,o)=>{const q=path(p);if(!inside(q))return null;const us=Math.exp(0.35*gauss()),m0=Math.pow(10,lm);
      const g=newGal(q[0][0],q[1][0],1,Object.assign({Mfin:m0,Mf0:m0,lF:lm,us,u0:gr.U(lm)+us*om0,mah:true,px:q[0],py:q[1],wp:p,vth:rlog(0.27,1.1),nQ:0.6*Math.log(us)/0.35+0.8*gauss()+0*gauss()},o||{}));g.Mh=Math.pow(10,PHYS.L_G0);GL.push(g);used[p]=1;return g;};
    const hosts=[],WC=1/(Math.PI*247*247*15.625); /* wt: 목록의 은하 하나가 대표하는 실제 공간 밀도 (Mpc⁻³) → 우주 평균값을 낼 때 씀 */
    let nc=0;for(const o of cl){if(nc++%24===23)yield;const g=o.g=add(o.p,o.lm,{wt:WC});if(!g)continue;hosts.push(g);
      g.r2=o.r2;}
    /* ③ 나머지 헤일로: 질량마다 정해진 수만큼, 편향에 맞게 밀도 높은 곳(무거운 것)과 낮은 곳(가벼운 것)을 고름. 중심 쪽 얇은 층의 표본 */
    const cG=new Map();for(const o of cl)for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const k=(Math.floor(wr(o.x)/10)+u+50)%50+50*((Math.floor(wr(o.y)/10)+v+50)%50),q=cG.get(k);if(q)q.push(o);else cG.set(k,[o]);}
    const inCl=p=>{const q=cG.get(Math.floor(wr(X[p])/10)%50+50*(Math.floor(wr(Y[p])/10)%50));if(q)for(const o of q)if(Math.abs(dw(o.x-X[p]))<4&&hyp(dw(o.x-X[p]),dw(o.y-Y[p]))<1.3*o.r2+0.5)return true;return false;};
    const rC=new Float32Array(NC);for(let i=0;i<NC;i++)rC[i]=hyp(fx(i),fy(i));yield;const byR=rank(rC);yield;
    const cnt=R=>{let lo=0,hi=NC;while(lo<hi){const m=(lo+hi)>>1;if(rC[byR[m]]<R)lo=m+1;else hi=m;}return lo;};
    const K8=cnt(8),KA=cnt(243); /* 우리 은하 둘레 8 Mpc는 빠짐없이, 그 밖은 질량마다 정해진 비율로 솎아 고르게 */
    let nx0=0;for(let l=8.6;l<LC-1e-9;l+=0.05){const Rm=rMaxOf(l+0.025);nx0+=h(l+0.025)*0.05*Math.PI*Rm*Rm*TH_CAT;}const thc=TH_CAT*Math.min(1,4600/Math.max(nx0,1)); /* 헤일로가 훨씬 빽빽한 우주에서는 더 얇은 층만 표본으로 */
    for(let l=8.6;l<LC-1e-9;l+=0.05){const Rm=rMaxOf(l+0.025),n=pois(h(l+0.025)*0.05*Math.PI*Rm*Rm*thc),pL=Rm>8?64/(Rm*Rm):1;if(K8<4||KA<4)continue;const ga=clamp((PHYS.haloBias(sg.at(l)*Dr)-1)*0.9,-0.45,1.5);
      for(let i=0;i<n;i++){if(nc++%60===59)yield;for(let k=0,K=rnd()<pL?K8:KA;k<40;k++){const p=byR[Math.floor(rnd()*K)],rh=clamp(rho[p],0.15,25),w=ga<0?Math.pow(rh/0.15,ga):Math.pow(rh/25,ga);if(used[p]||rnd()>w)continue;const lm=l+0.05*rnd(),rc=rC[p];
        if(S.real&&(rc<2.6&&lm>9.9||rc<6&&lm>11.7||rc<0.7))continue;if(inCl(p))continue;const g=add(p,lm,{wt:1/(Math.PI*Rm*Rm*thc)});if(g&&K===K8&&lm<11)g.loc=1;if(g&&lm>11.2)hosts.push(g);break;}}}
    /* 자리를 못 찾아 빠진 만큼 무게를 고침: 질량 칸마다 무게의 합 = 이론의 헤일로 수 */
    {const A=new Map();for(const g of GL){const k=Math.floor(4*g.lF),b=A.get(k)||[0,0];b[0]+=g.wt;b[1]++;A.set(k,b);}const q=new Map();for(const [k,b] of A){let n=0;for(let i=0;i<5;i++)n+=k/4+0.05*(i+1)>8.6+1e-9&&k/4+0.05*i<16?h((k+0.1+0.2*i)/4)*0.05:0;q.set(k,b[1]>9?clamp(n/b[0],0.7,1.5):1);}for(const g of GL)g.wt*=q.get(Math.floor(4*g.lF));}
    /* ③′ 위성은하: 헤일로에 떨어진 작은 헤일로의 수 dN/dlnψ (ψ = 떨어질 때의 질량 ÷ 큰 헤일로의 질량; Jiang & van den Bosch 2014, 첫 번째 단계). 이 분포는 어느 시각에나 같은 꼴이므로(van den Bosch 외 2005),
       질량 m인 것이 언제 떨어졌는지는 큰 헤일로가 자라 온 과정에서 바로 나옴. 동역학적 마찰(Boylan-Kolchin 외 2008)로 이미 가라앉은 것은 그때 큰 은하에 별을 보태고, 남은 것이 지금의 위성은하 */
    {const F=l=>{const x=Math.exp(l);return(0.13*Math.pow(x,-0.83)+1.33*Math.pow(x,-0.02))*Math.exp(-5.67*Math.pow(x,1.19));},FL=[],LX=[];for(let i=0;i<=120;i++){LX.push(-i*0.1);FL.push(F(-i*0.1));}
      const lT=(mu,t)=>0.0216*Math.pow(mu,1.3)/Math.log(1+mu)*2.6/Math.max(C.HofT(t),1e-3),FS=[];{let q=0;for(let i=0;i<=30;i++){FS.push(q);q+=F(-1.204-(i+0.5)*0.08)*0.08;}}const m0=10.6,LM=Math.LN10,tR=tOfGrowth(Dr/L.Q),wc=lm=>{const Rm=rMaxOf(lm);return lm<LC?1/(Math.PI*Rm*Rm*thc):WC;},cq=[];let ns_=0,nm_=0;
      for(const H of hosts){if(nc++%8===7)yield;const l0=H.lF,n=Math.floor((l0-0.02-m0)*10);if(n<4)continue;const M0=H.Mfin;let tot=0;cq.length=0;for(let i=5;i<n;i++){const lm=l0-(i+0.5)*0.1,pp=l0>14.2&&lm>12?1:Math.min(1,H.wt/wc(lm)),f=F(-(i+0.5)*0.1*LM)*0.1*LM;tot+=f*Math.min(pp*1.0001,1);cq.push([tot,lm,pp]);}
        /* ψ < 0.3 (그보다 무거운 짝은 ④에서) */
        const N=pois(tot);for(let i=0;i<N;i++){const u=rnd()*tot;let j=0;while(j<cq.length-1&&cq[j][0]<u)j++;const lm=cq[j][1]+0.1*(rnd()-0.5),pp=cq[j][2],m=Math.pow(10,lm),f=rnd()*F((lm-l0)*LM),lp=PHYS.interp(FL,LX,f);if(!(lp<-1.204)||!(lp>-11.9))continue;
          const lM=lm-lp/LM,om=(H.u0-gr.U(lM-Math.log10(M0/H.Mf0)))/H.us,ti=tOfGrowth(1.686/Math.max(om,1e-9)/L.Q);if(!(ti>0.05&&ti<tR))continue;
          const T=lT(Math.exp(-lp),ti);if(ti+T<tR)continue;
          const p=cand(H,H.px[ir]-CX+cx[ir],H.py[ir]-CY+cy[ir]);if(p<0)continue;const g=add(p,lm,{wt:H.wt/pp});if(!g)continue;
          g.u0=gr.U(lm)+g.us*om;g.lF=Math.max(gr.inv(g.u0-g.us*om0),lm);g.Mfin=g.Mf0=Math.pow(10,g.lF);const an=rr(0,TAU),rv=Math.cbrt(3*Math.pow(10,lM)/(4*Math.PI*200*sg.lp.rhoM)),r0=rr(0.45,1)*Math.max(rv,0.12);g.mrg={host:H,ts:ti,dt:Math.max(1.2,0.45*ti),ox:Math.cos(an)*r0,oy:Math.sin(an)*r0,sat:1};if(l0>LC){g.clus=H;g.tInf=ti;g.qDel=rr(1,3);}ns_++;}
        /* 이미 가라앉은 가벼운 위성 (ψ = 0.027~0.3): 은하로 따로 그리지 않고, 가라앉은 때와 질량만 적어 둠 */
        const K=pois(FS[30]);for(let i=0;i<K;i++){const x=PHYS.interp(FS,LX,rnd()*FS[30])*0.8-1.204,lm=l0+x/LM,lp=PHYS.interp(FL,LX,rnd()*F(x));if(!(lp<-1.204))continue;const lM=lm-lp/LM,om=(H.u0-gr.U(lM-Math.log10(M0/H.Mf0)))/H.us,ti=tOfGrowth(1.686/Math.max(om,1e-9)/L.Q);if(!(ti>0.05&&ti<tR))continue;const T=lT(Math.exp(-lp),ti);if(ti+T<tR){(H.mini||(H.mini=[])).push([ti,ti+T,lm,-1]);nm_++;}}}
      S.nSat=ns_;S.nMini=nm_;}

    /* ④ 앞으로 합쳐질 짝: 병합률 dN/dξ/dz (Fakhouri, Ma & Boylan-Kolchin 2010), 질량비 1:3.3 이상 */
    zsOf(1);const {X:FX,N:FN,n:sm}=mergeCdf();
    let np=0;for(const H of hosts){if(np>3500)break;if(!(H.lF>11.5))continue;if(nc++%12===11)yield;const k=pois(sm*Math.pow(H.Mfin/1e12,0.133)*3.4);
      for(let i=0;i<k;i++){const z=rr(-0.4,3),t=tOfZs(z);if(t==null||!(t<C.tFinal))continue;const om=omOf(t),xi=PHYS.interp(FN,FX,rnd()*sm),m=xi*mahOf(H,om);if(!(m>1e9))continue;
        const p=cand(H,H.px[ir]-CX+cx[ir],H.py[ir]-CY+cy[ir]);if(p<0)continue;
        const g=add(p,Math.log10(m),{wt:H.wt||0});if(!g)continue;g.u0=gr.U(Math.log10(m))+g.us*om;g.lF=Math.max(gr.inv(g.u0-g.us*om0),Math.log10(m));g.Mfin=g.Mf0=Math.pow(10,g.lF);const an=rr(0,TAU),r0=rr(0.18,0.34);g.mrg={host:H,ts:t,dt:Math.max(1.2,0.45*t),ox:Math.cos(an)*r0,oy:Math.sin(an)*r0};np++;}}
    for(const H of hosts)H.cnd=null;
    /* ⑤ 화면에 그릴 암흑물질: 판 전체(주기 경계)의 입자 경로를 그대로 씀. ox, oy = 단계마다 화면 한가운데에 올 자리 */
    PO.out={n:NC,xs:W.x,ys:W.y,ox:cx,oy:cy,Ds:W.Ds,ir,ctr,q0:[(ctr>>9)*BOX/256,((ctr>>1)&255)*BOX/256]}; /* q0: 화면 한가운데 은하가 처음에 있던 자리 (입자 번호에서 바로 나옴) */}
/* 목록에는 오늘까지 남은 은하의 '주된 조상'만 있음. 옛날에는 나중에 큰 은하에 합쳐질 헤일로가 훨씬 많았으므로(적색편이 2에서 약 3배), 우주 전체의 평균을 목록으로 낼 때는 질량 칸마다 이론의 헤일로 수(PHYS.hmf)에 맞춰 무게를 다시 줌.
   두 방법(적분, 목록)은 같은 헤일로 안의 별 형성률은 같고, 이 빠진 조상의 수만큼 달랐음 */
function catMean(f){const sg=sigC(COS,LAW),h=PHYS.hmf(sg,sg.lp.rhoM,LAW.Q*S.D),B=new Map(),kg=growNorm(),fb=imfR();let s=0;
  const val=g=>{if(!g.formed)return 0;if(!(g.dM>0&&g.sfr>0&&S.gR))return f(g);const s0=g.sfr,a=PHYS.gasAt(S.gR,g.Mh,g.dM,fb,g.uIn);if(a>0)g.sfr*=PHYS.gasAt(S.gR,g.Mh,g.dM*kg(g),fb,g.uIn)/a;const v=f(g);g.sfr=s0;return v;};
  for(const g of S.galaxies){if(g.dead||g.script||g.mrg||g.merging||!(g.wt>0)||!(g.Mh>1e6))continue;const k=Math.floor(4*Math.log10(g.Mh)),b=B.get(k)||[0,0];b[0]+=g.wt;b[1]+=g.wt*val(g);B.set(k,b);}
  for(const [k,b] of B){let n=0;for(let i=0;i<5;i++)n+=h((k+0.1+0.2*i)/4)*0.05;s+=n*b[1]/b[0];}return s;}
/* 바깥 은하(outer.js)에 넘길 값들: 시각의 마디(간격은 나이의 8%)마다 성장 인자, 헤일로의 크기와 시간, 들어오는 보통 물질의 비율 */
const outT0=()=>tOfZs(16)||0.2;
function outNodes(n0,tE,om1){const L=[],K=sigC(COS,LAW).lp.lag,tR=reionOf(COS).tRe,t0=outT0(),T=n=>n<100?t0*Math.exp(0.08*n):t0*Math.exp(8+0.25*(n-100));let om=om1||Infinity;
  for(let n=n0;n<n0+400;n++){const t=T(n);if(t>=tE&&L.length)break;const h=T(n+1)-t,tm=t+h/2,D=COS.DofT(tm),H=COS.HofT(tm),q=Math.min(om,1.686/Math.max(LAW.Q*D,1e-30)),e=1e-3*tm,q2=1.686/Math.max(LAW.Q*COS.DofT(tm+e),1e-30),ct=COS.turn!=null&&tm>COS.turn;om=q;
    L.push({t,h,tm,D,H,om:q,dom:ct?0:Math.max(0,(q-q2)/e),vr:PHYS.virial(277.536627*H100P*H100P*COS.Om*Math.exp(-3*COS.lnaOfT(tm)),H,LAW.G,tm),fb:S.fb*PHYS.gasIn(K,D),tp:tR==null?0:tm-tR});}return L;}
function outMsg(){const sg=sigC(COS,LAW),Dr=S.Dref,tz=[];for(let i=0;i<=68;i++){const t=tOfZs(-0.4+i*0.05);tz.push(t!=null&&t<COS.tFinal?t:1e30);}
  return{sg:{LM:sg.LM,S:sg.S},rhoM:sg.lp.rhoM,Dr,om0:1.686/Dr,al:LAW.alpha,me:LAW.me||1,fbk:imfR()*1,fGas:SK.fSF<=0?0:SK.fGas*Math.min(SK.fSF,1),tR:tOfGrowth(Dr/LAW.Q),tz,th:TH_CAT,seed:S.seed|0};}
/* 바깥 은하 하나를 본 계산의 은하 물체로 만들어(눌러 보거나 들어갈 때) 태어날 때부터 시각 t까지 본 계산과 같은 식으로 키움. 우주의 상태와 난수 줄기는 잠시 바꿨다가 그대로 돌려놓으므로 본 계산에는 아무 영향이 없음.
   q: 작업자가 넘긴 값, E: 가라앉을 위성들 [때, 별, 헤일로 질량(큰 병합은 음수)], rows(t): 그 시각의 별 형성률 표 */
const OUTK=['t','lna','a','z','H','D','zeff','om','dom','vr','Tc','contracting','gR','smr','flags','stats','oid','frameN'];
const outNames=new Set(); /* 바깥 은하의 이름은 따로: 가운데 은하의 이름 짓기가 달라지지 않고, 같은 은하는 다시 만들어도 같은 이름 */
function outRun(f,rand,t,flags){const sv=OUTK.map(k=>S[k]),R0=R,u0=usedNames;R=rand;usedNames=outNames;outNames.clear();QUIET=true;if(flags){S.flags=Object.assign({},S.flags,{firstGal:true,firstQSO:true,firstFail:1,qRep:1,firstStar:S.flags.firstStar||1});S.stats=Object.assign({},S.stats);}try{return f();}finally{QUIET=false;R=R0;usedNames=u0;OUTK.forEach((k,i)=>S[k]=sv[i]);}}
function outMake(q,E,id){const rand=mulberry32((q.sd^0x3C6EF372)>>>0);return outRun(()=>{S.oid=id-1;const lF=q.lF,mi=[],ma=[];for(const e of E)(e[2]<0?ma:mi).push(e);
    const g=newGal(q.x,q.y,1,{Mfin:Math.pow(10,lF),Mf0:Math.pow(10,lF),lF,us:q.us,u0:q.u0,mah:true,vth:rlog(0.27,1.1),nQ:0.6*Math.log(q.us)/0.35+0.8*gauss()+0*gauss()});g.vseed=q.sd;g.Mh=Math.pow(10,PHYS.L_G0);if(q.tI<1e29){g.tInf=q.tI;g.qDel=rr(1,3);}
    g.out={R:rand,t:Math.min(S.tGal,outT0()),ma}; /* 가운데 은하와 같은 때부터 */if(mi.length)g.mini=mi.map(e=>[0,e[0],e[2],e[1]]);return g;},rand,0,true);}
function outGrow(g,t,rows){const o=g.out;if(!(t>o.t*(1+1e-9)))return;outRun(()=>{let u=o.t,k=0;while(u<t*(1-1e-9)&&k++<4000){const h=Math.min(t-u,(u<0.15?0.05:0.025)*u);S.t=u;updateCosmo(u);const w=rows(u);w.vr=S.vr;S.gR=w;galStep(g,u,h);
      while(o.ma.length&&o.ma[0][0]<u+h){const e=o.ma.shift(),m=Math.pow(10,-e[2]),Rh=S.vr.kR*Math.cbrt(m),b=newGal(g.x,g.y,m,{formed:true,Ms:e[1],Mg:e[1]*0.3,Z:g.Z,tMean:0.6*u,Rd:0.02*Rh,Re:0.034*Rh,Vc:S.vr.kV*Math.cbrt(m),morph:'disk',Mfin:m});if(g.formed){completeMerge(g,b,u+h);if(g.bhBin){g.Mbh+=g.bhBin.m;g.bhBin=null;}}}
      if(g.merging)g.merging=null;u+=h;if(o.sh)o.sh.push(u,g.cumFormed,g.Z);}o.t=t;if(o.cat)g.cat=o.cat;updateCosmo(t);S.t=t;if(g.formed)galRadii(g,S.z);},o.R,t,true);g.hA=0;}
const TH_CAT=3.9; /* 10¹³ M☉ 아래 헤일로를 담는 층의 두께 (Mpc) */
function tOfGrowth(D){const C=COS;let lo=0,hi=C.N-1;while(hi-lo>1){const m=(lo+hi)>>1;if(C.DD[m]<D)lo=m;else hi=m;}return C.T[lo];}
/* 성장 인자 → 저장된 경로의 구간과 비율 (첫 구간 앞은 젤도비치 직선 운동) */
function webAt(Ds,D){const n=Ds.length;if(D>=Ds[n-1])return[n-2,1];let i=0;while(i<n-2&&Ds[i+1]<D)i++;return[i,(D-Ds[i])/(Ds[i+1]-Ds[i])];}
function moveGals(t,h){if(!S.web)return;const [i,f]=webAt(S.web.Ds,LAW.Q*S.D);
  for(const g of S.galaxies){if(!g.px||g.dead||g.merging)continue;let x=g.px[i]+(g.px[i+1]-g.px[i])*f,y=g.py[i]+(g.py[i+1]-g.py[i])*f;const m=g.mrg;
    if(m&&t>m.ts-m.dt&&!m.host.dead){const q=clamp((t-m.ts+m.dt)/m.dt,0,1),s=q*q*(3-2*q);x+=(m.host.x+m.ox-x)*s;y+=(m.host.y+m.oy-y)*s;}
    if(h>0){g.vx=clamp((x-g.x)/h,-5,5);g.vy=clamp((y-g.y)/h,-5,5);}g.x=x;g.y=y;}}
let COSR=null;const popLaw=()=>JSON.stringify(LAW); /* COSR: 시작 화면에서 이미 만들어 둔 우주의 팽창 (법칙이 같으면 그대로 씀) */
function initUniverse(seed,law){
  if(law)LAW=Object.assign({},LAW_DEF,DRAKE_DEF,law);const CR=COSR&&COSR.k===popLaw()?COSR:null;COSR=null;if(CR)LAW=CR.law; /* 앞서 만들 때의 법칙 객체까지 그대로 이어 씀 */
  GM=gmOf(LAW);SK=starK(LAW);S.law0=Object.assign({},LAW);GOD.hist=[];GOD.acts=0;GOD.x=GOD.y=null;GOD.goal=MODE.godGoal;
  COS=CR?CR.c:buildCosmo(LAW);COS.Dstd=DSTD;T0=COS.T0;T_END=COS.tFinal;
  resetState(seed);
  S.real=lawDefault(LAW);S.fb=COS.Ob/Math.max(COS.Om,1e-9);
  webPrepare();
  if(S.real){buildLocalGroup();scheduleFamous();}
  buildCosmic();exoInit();
  S.t=0;updateCosmo(1e-30);
}

/* ---------------- 우주론적 사건 ---------------- */
function buildCosmic(){
  const s2g=s=>s/3.156e16,C=COS,ev=[],add=(t,title,detail)=>{if(t!=null&&isFinite(t)&&t<=T_END)ev.push({t,title,detail});};
  add(0,_t[880],_t[881]);
  add(s2g(1e-36),_t[882],_t[883]);
  add(s2g(1e-32),_t[884],_t[885]);
  const tT=T=>C.tOfTemp(T),MK=1.1604518e10; /* 1 MeV = 1.16×10¹⁰ K · 아래 시각은 우주가 그 온도로 식는 순간을 계산한 값 */
  add(tT(159500*MK),_t[886],_t[887]);
  add(tT(156.5*MK),_t[888],_t[889]);
  add(tT(1.5*Math.pow(Math.sqrt(LAW.G*LAW.rad)/Math.pow(LAW.weak||1,2),1/3)*MK),_t[890],_t[891]);
  add(tT(0.511*(LAW.me||1)*MK),_t[892],_t[893]);
  add(s2g(C.BB.tHe||180/Math.sqrt(LAW.G*LAW.rad)),_t[894],S.real?_t[895]:(SK.nofus==='deut'?_t[896]:_t[897]+((1-C.Yp)*100).toFixed(1)+_t[898]+(C.Yp*100).toFixed(1)+_t[899]));
  add(C.tEq,_t[900],'z≈'+(1/C.aEq-1).toFixed(0)+_t[901]);
  add(C.tRec,_t[902],'z≈'+(1/C.aRec-1).toFixed(0)+_t[903]+(2.7255/C.aRec).toFixed(0)+_t[904]+(LAW.alpha!==1?_t[905]:''));
  if(S.real)add(C.tOfA(1/3),_t[906],_t[907]);
  add(C.accelT,_t[908],_t[909]);
  add(C.deDomT,_t[910],_t[911]);
  if(C.T0)add(C.T0,S.real?_t[912]:_t[913],S.real?_t[914]:_t[915]);
  if(C.turn!=null){add(C.turn,_t[916],_t[917]+C.amax.toPrecision(3)+')');
    add(C.tOfAContract(2.7255/6000),_t[918],_t[919]);
    add(C.tOfAContract(C.aRec),_t[920],_t[921]);}
  if(C.crunch!=null)add(C.crunch,_t[922],_t[923]);
  if(C.rip!=null){const w=C.w,k=Math.sqrt(2*Math.abs(1+3*w))/(6*Math.PI*Math.abs(1+w));
    add(C.rip-2*k,_t[924],_t[925]);
    add(C.rip-0.25*k,_t[926],_t[927]);
    add(C.rip-1e-9*k,_t[928],_t[929]);
    add(C.rip-1e-13*k,_t[930],_t[931]);
    add(C.rip-1e-27*k,_t[932],_t[933]);
    add(C.rip,_t[934],_t[935]);}
  if(!C.crunch&&!C.rip){
    if(C.T0&&S.real)add(150,_t[936],_t[937]);
    add(1000,_t[938],_t[939]);
    const sts=SK.TK*Math.pow(LAW.G,-3.75);
    add(1e4*sts,_t[940],_t[941]);
    add(1e5*sts,_t[942],_t[943]);
    add(1e6,_t[944],_t[945]);
    add(1e10,_t[946],_t[947]);
    if(LAW.pdOn){const tp=Math.pow(10,LAW.pdLog)/1e9;add(tp,_t[948],_t[949]+LAW.pdLog+_t[950]);add(tp*8,_t[951],_t[952]);}
    else add(1e31,_t[953],_t[954]);
    if(LAW.hawk){add(T_HAWK*Math.pow(LAW.G,2)*1000,_t[955],_t[956]);add(T_HAWK*Math.pow(LAW.G,2)*1e33,_t[957],_t[958]);}
    add(T_END,_t[959],_t[960]);
  }
  ev.sort((a,b)=>a.t-b.t);S.cosmic=ev;S.cosmicIdx=0;doomSched();}
/* 별과 은하가 한꺼번에 사라지는 때들 */
function doomSched(){const C=COS;
  if(LAW.pdOn)sched(Math.pow(10,LAW.pdLog)/1e9*8,()=>protonDecayEnd(Math.pow(10,LAW.pdLog)/1e9*8));
  if(C.turn!=null){const th=C.tOfAContract(2.7255/6000);if(th!=null)sched(th,()=>{for(const s of S.stars.slice())if(s.kind==='star')destroyStar(s,th,_t[961]);for(const g of S.galaxies){g.Mg=0;g.sfr=0;}});}
  if(C.rip!=null){const w=C.w,k=Math.sqrt(2*Math.abs(1+3*w))/(6*Math.PI*Math.abs(1+w));sched(C.rip-0.25*k,()=>{S.flags.ripGal=C.rip-0.25*k;});
    sched(C.rip-1e-13*k,()=>{for(const s of S.stars.slice())destroyStar(s,C.rip-1e-13*k,_t[962]);});}
  sched(1e10,()=>{S.flags.galEvap=1e10;});
}
function protonDecayEnd(t){
  for(const s of S.stars.slice()){if(s.kind!=='bh')destroyStar(s,t,_t[963]);}
  for(const n of S.nebulae.slice()){n.life=0;n.tb=0;n.wallEnd=0;}
  for(const g of S.galaxies){g.Ms=0;g.Mg=0;g.sfr=0;}
  S.flags.pdDone=t;
}

/* =====================================================================
   가설적 시공간 구조: 화이트홀 · 통과 가능한 웜홀 (물리 법칙 설정에서 켬, 기본값 꺼짐)
   무작위 수는 따로 쓰는 난수열(exoR)에서 뽑는다 → 같은 씨앗이면 나머지 우주 역사는 켜지 않았을 때와 같은 난수로 흘러감
   ===================================================================== */
const XL=(ko,en)=>EN?en:ko;
let exoR=mulberry32(1);
const exoU=()=>exoR(),exoRr=(a,b)=>a+(b-a)*exoR(),exoLog=(a,b)=>Math.exp(exoRr(Math.log(a),Math.log(b))),exoGs=()=>{const u=1-exoR(),v=exoR();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v);};
/* 블랙홀 → 화이트홀 양자 반등 시간 (Gyr). τ = 4k·(M/m_P)²·t_P, k = 0.05 (Barrau·Rovelli 2014의 하한, Haggard·Rovelli 2015).
   M☉/m_P = 9.14×10³⁷, t_P = 5.39×10⁻⁴⁴ s → 1 M☉에서 2.86×10²⁴년. m_P ∝ G^-½, t_P ∝ G^½ 이므로 τ ∝ G^1.5 */
function whBounceT(M,L){L=L||LAW;return 2.86e15*M*M*Math.pow(L.G,1.5);}
const AU_KPC=4.848e-9; // 1 AU = 4.848×10⁻⁹ kpc
function exoName(){let s='';const n=2+(exoU()<0.5?1:0);for(let i=0;i<n;i++)s+=SYL[Math.floor(exoU()*SYL.length)];return EN?s[0].toUpperCase()+s.slice(1):s;}
function newExo(o){S.exoN=(S.exoN||0)+1;o=Object.assign({id:(S.w2?'y':'x')+S.exoN,w2:!!S.w2,hist:[],t1:Infinity},o);S.exo.push(o);return o;}
function liveHost(g){let k=0;while(g&&g.dead&&g.mergedInto&&k++<30)g=g.mergedInto;return g&&!g.dead?g:null;}
function exoPos(o){if(o.kind==='cs')return csMid(o,S.t);if(o.g){const g=liveHost(o.g)||o.g,d=galOffset(g,o.r,o.th);return[g.x+d[0],g.y+d[1]];}return[o.x,o.y];}
function nearGal(x,y,lim){let b=null,bd=lim;for(const g of S.galaxies){if(g.dead||!g.formed)continue;const d=Math.hypot(g.x-x,g.y-y);if(d<bd){bd=d;b=g;}}return b;}
/* ---------- 쿼크별 (보드머 1971 · 위튼 1984의 기묘 물질 가설) ----------
   반지름: 백 모형 B = 57 MeV/fm³ → 표면 밀도 ρ₀ = 4B/c² = 4.07×10¹⁷ kg/m³ · 스스로 묶인 물질이라 R ≈ (3M/4πρ₀)^⅓ */
function qsR(M){return Math.cbrt(3*M*1.989e30/(4*Math.PI*4.07e17))/1000;}
function quarkConvert(s,te){s.quark=true;const first=!S.flags.firstQS;S.flags.firstQS=true;
  hist(s,te,XL('중심에서 생긴 기묘 물질(위·아래·기묘 쿼크) 씨앗이 연소파처럼 번져 별 전체가 쿼크별이 됨 · 쿼크 노바로 약 ','A seed of strange matter (up, down and strange quarks) formed in the core and spread like a burning front, turning the whole star into a quark star · the quark nova released about ')+sci(1e52*s.mrem/1.4,1)+' erg');
  emit(first?'cosmo':'sn',first?XL('첫 쿼크별 탄생','First quark star'):XL('쿼크 노바','Quark nova'),s.name+' · '+XL('중성자별 → 쿼크별 (기묘 물질 가설)','neutron star → quark star (strange matter hypothesis)'),te,s,first?4:2,!first);}

/* ---------- 우주 끈 (키블 1976) ----------
   대칭이 깨질 때 남은 1차원 위상 결함. 세기는 장력 Gμ/c² 하나로 정해짐.
   긴 끈: 허블 부피마다 몇 개씩 남는 스케일링 상태, 속도 0.1~0.3c → 공동 좌표로는 등각 시간 η = ∫dt/a 에 비례해 이동 (Λ 시대에는 η가 멈춰 끈도 얼어붙음)
   고리: 스스로 교차해 끊어진 조각, 둘레 ℓ ≈ α·ct (α = 10⁻³~0.1) · 중력파로 길이가 ΓGμc씩 줄어 τ = αt/(ΓGμ) 뒤 사라짐 (Γ ≈ 50)
   주변 공간은 결손각 8πGμ의 원뿔 → 끈에서 각도 8πGμ 안쪽의 은하만 이중 상
   항적(wake): 지나간 자리로 양쪽 물질이 4πGμγv 로 모여 얇은 판을 이룸 (Silk & Vilenkin 1984). 이 속도는 ~1 km/s 이하라
   이미 생긴 은하(내부 속도 100 km/s 이상)에는 영향이 없고, 은하가 되기 전 헤일로의 붕괴를 앞당기는 씨앗과 차가운 은하 사이 가스의 가열(21 cm)로만 의미가 있음
   고리: 태어날 때 약 0.1c로 날아가며 고유 속도는 1/a로 줄어듦 → 공동 좌표 이동 = v·a_i·∫dt/a²
   Λ 시대에는 끈이 공동 좌표에 얼어붙으므로 바깥에서 새 끈이 들어오지 않음 */
const C_MPC=306.6; // 빛의 속도 (Mpc/Gyr)
function csBuildEta(){const t0=1e-5,t1=Math.min(T_END,1e6),N=900,T=new Float64Array(N),E=new Float64Array(N),E2=new Float64Array(N);
  const aOf=t=>Math.exp(Math.min(COS.lnaOfT(t),700));T[0]=t0;E[0]=2*t0/aOf(t0);E2[0]=0;
  for(let i=1;i<N;i++){const t=t0*Math.pow(t1/t0,i/(N-1)),tp=T[i-1],ap=aOf(tp),a=aOf(t),l=Math.log(t/tp);E[i]=E[i-1]+0.5*(tp/ap+t/a)*l;E2[i]=E2[i-1]+0.5*(tp/(ap*ap)+t/(a*a))*l;T[i]=t;}
  S.csEta={T,E,E2};}
function csInterp(E,t){const T=S.csEta.T,n=T.length;if(t<=T[0])return E[0]*t/T[0];if(t>=T[n-1])return E[n-1];
  let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(T[m]<=t)lo=m;else hi=m;}return E[lo]+Math.log(t/T[lo])/Math.log(T[hi]/T[lo])*(E[hi]-E[lo]);}
function csEta(t){return S.csEta?csInterp(S.csEta.E,t):0;}
function csEta2(t){return S.csEta?csInterp(S.csEta.E2,t):0;} // ∫dt/a²: 고유 속도가 1/a로 줄어드는 물체의 공동 이동
const csGamma=v=>1/Math.sqrt(1-v*v);
function csD(o,t){return o.d0+o.s*o.v*(csEta(Math.max(t,o.t0))-o.eta0);}
function csMid(o,t){if(o.loop){const r=o.vl?o.vl*(csEta2(Math.max(t,o.t0))-o.e20):0;return[o.x+r*o.ux,o.y+r*o.uy];}const d=csD(o,t);return[CX+d*o.nx,CY+d*o.ny];}
function fmtArc(a){return a>=1?a.toPrecision(3)+'″':a>=1e-3?(a*1000).toPrecision(3)+' mas':sci(a*1e6,2)+' μas';}
function fmtLen(m){return m>=1?m.toPrecision(3)+' Mpc':m>=1e-3?(m*1000).toPrecision(3)+' kpc':(m*1e6).toPrecision(3)+' pc';}
function csTarget(){if(!(S.H>0))return 0;return clamp(Math.round(12*RAD*S.a*S.H/C_MPC),1,S.w2?24:8);} // 관측 영역 지름 ÷ 공동 허블 반지름 c/(aH)
function csSpawn(t,inside){const ph=exoRr(0,Math.PI),s=exoU()<0.5?-1:1,vc=exoRr(0.1,0.3);
  const o=newExo({kind:'cs',name:XL('우주 끈 ','Cosmic string ')+exoName(),nx:Math.cos(ph),ny:Math.sin(ph),s,vc,v:vc*C_MPC,d0:inside?exoRr(-0.85,0.85)*RAD:-s*(RAD+12),t0:t,eta0:csEta(t),w:[exoRr(0,TAU),exoRr(0,TAU),exoRr(40,110),exoRr(15,45)],R:RAD,loops:0,lensN:0});
  o.dPrev=o.d0;hist(o,t,inside?XL('대칭이 깨질 때 생긴 끈 네트워크의 일부로 관측 영역을 가로지름','Part of the string network left by symmetry breaking, crossing the observed region'):XL('관측 영역 밖에서 빛의 '+vc.toFixed(2)+'배 속도로 들어옴','Entered the observed region at '+vc.toFixed(2)+' c'));return o;}
function csLoop(P,t){const al=exoLog(1e-3,0.1),ell=al*C_MPC*t,u=exoRr(-0.7,0.7)*RAD,d=csD(P,t),x=CX+d*P.nx-u*P.ny,y=CY+d*P.ny+u*P.nx;if(!inDisk(x,y,2))return null;
  const tau=LAW.gw?al*t/(50*LAW.cs):Infinity,t1=t+tau;
  const ph=exoRr(0,TAU),vb=exoRr(0.05,0.2); // 고리의 탄생 속도 ~0.1c (남부–고토 끈 시뮬레이션)
  const o=newExo({kind:'cs',loop:true,name:XL('끈 고리 ','String loop ')+exoName(),x,y,ell,al,t0:t,t1:t1<T_END?t1:Infinity,tEv:t1<T_END?t1:Infinity,inc:exoRr(0.25,1),pa:exoRr(0,TAU),parent:P,
    vb,ux:Math.cos(ph),uy:Math.sin(ph),vl:vb*C_MPC*Math.exp(COS.lnaOfT(t)),e20:csEta2(t)});
  P.loops++;hist(o,t,XL('스스로 교차한 ','Chopped off when ')+P.name+XL('에서 끊어져 나온 고리 · 둘레 ',' crossed itself · length ')+fmtLen(ell));
  if(isFinite(o.t1))sched(o.t1,()=>csLoopDie(o,o.t1));return o;}
function csLoopDie(o,t){if(o.left)return;const first=!S.flags.csLoopDie;S.flags.csLoopDie=true;
  hist(o,t,XL('중력파로 에너지를 모두 내보내고 사라짐 (수명 τ = αt/ΓGμ)','Radiated all its energy as gravitational waves and vanished (lifetime τ = αt/ΓGμ)'));
  emit('cosmo',first?XL('우주 끈 고리가 중력파로 증발','A cosmic string loop evaporates into gravitational waves'):XL('끈 고리 증발','String loop evaporates'),o.name+' · '+XL('첨점에서 중력파 섬광','gravitational-wave bursts from cusps'),t,o,first?4:1,!first);}
function csSweep(o,dA,dB,t){const lo=Math.min(dA,dB),hi=Math.max(dA,dB);if(hi-lo<1e-9)return;
  const dv=4*Math.PI*LAW.cs*csGamma(o.vc)*o.vc*2.998e5; // 항적 속도 (km/s)
  /* 항적은 ~1 km/s 이하라 이미 생긴 은하(내부 속도 100 km/s 이상)는 건드리지 못함.
     아직 은하가 되지 못한 헤일로에는 판으로 모인 물질이 씨앗이 되어 첫 별 형성을 앞당김: 효과 ε ≈ 항적 속도 / 0.8 km/s
     (Gμ ≈ 10⁻⁶이면 보통 밀도 요동과 맞먹음 · 끈이 모든 구조를 만든다던 1980년대 시나리오의 세기) */
  const eps=Math.min(3,dv/0.8);
  let best=null,nb=0;
  for(const g of S.galaxies){if(g.dead)continue;const p=(g.x-CX)*o.nx+(g.y-CY)*o.ny;if(p<lo||p>hi)continue;
    if(!g.formed){if(eps>=0.1&&!g.script&&!g.csWake){g.csWake=true;g.vth/=Math.cbrt(1+eps);
        if(nb<2&&g.Mfin>3e9){nb++;hist(g,t,XL('항적 · ','Wake · ')+o.name+XL('이 지나간 자리로 물질이 ',' swept past; matter fell in at ')+sci(dv,2)+XL(' km/s로 모여 얇은 판을 이루고, 이 헤일로의 첫 별 형성이 앞당겨짐',' km/s into a thin sheet, bringing forward this halo\'s first stars'));
          if(!S.flags.csWake){S.flags.csWake=true;emit('cosmo',XL('우주 끈 항적 · 은하 씨앗','Cosmic string wake · seeds for galaxies'),o.name+' · '+XL('지나간 자리에 물질이 판으로 모임','matter gathers into a sheet behind it'),t,g,3);}}}
      continue;}
    if(g.Ms>3e10&&(!best||g.Ms>best.Ms))best=g;}
  if(best&&o.lensN<6&&exoU()<0.35){o.lensN++;const th=4*Math.PI*LAW.cs*csGamma(o.vc)*206265; // 8πGμγ × (D_ls/D_s ≈ ½)
    hist(best,t,XL('중력 렌즈 · ','Lensing · ')+o.name+XL(' 통과 중 이 은하의 상이 둘로 갈라져 보임 (간격 ',' passed in front, splitting this galaxy\'s image in two (separation ')+fmtArc(th)+')');
    hist(o,t,best.name+XL('의 상을 둘로 가름 (중력 렌즈)','\'s image was split in two (gravitational lensing)'));
    if(!S.flags.csLens){S.flags.csLens=true;emit('cosmo',XL('우주 끈 중력 렌즈 · 은하가 둘로 보임','Cosmic string lensing · a galaxy seen twice'),best.name+' · '+o.name+' · Δθ = '+fmtArc(th),t,best,4);}}
}
function csStep(t0,t1){
  if(!S.csInit){if(t1<0.03)return;S.csInit=true;S.csT=t1;const n=csTarget();for(let i=0;i<n;i++)csSpawn(t1,true);
    emit('cosmo',XL('우주 끈 네트워크','Cosmic string network'),XL('대칭이 깨질 때 남은 1차원 시공간 결함 · Gμ = ','One-dimensional spacetime defects left by symmetry breaking · Gμ = ')+sci(LAW.cs,2),t1,S.exo.find(o=>o.kind==='cs'),4);return;}
  if(S.frameN%3)return;const dt=t1-(S.csT||t1);S.csT=t1;
  const live=S.exo.filter(o=>o.kind==='cs'&&!o.loop&&t1<o.t1),nLoop=S.exo.filter(o=>o.kind==='cs'&&o.loop&&t1<o.t1).length;
  for(const o of S.exo){if(o.kind!=='cs'||!o.loop||o.left||!(t1<o.t1))continue;const q=csMid(o,t1);
    if(Math.hypot(q[0]-CX,q[1]-CY)>RAD+2){o.left=true;o.t1=t1;hist(o,t1,XL('날아가 관측 영역 밖으로 빠져나감','Drifted out of the observed region'));}}
  for(const o of live){const d=csD(o,t1);
    if(Math.abs(d)>RAD+14&&Math.sign(d)===o.s){o.t1=t1;hist(o,t1,XL('관측 영역 밖으로 빠져나감','Left the observed region'));continue;}
    csSweep(o,o.dPrev,d,t1);o.dPrev=d;
    if(nLoop<14&&S.H>0&&exoU()<dt*S.H*4)csLoop(o,t1);}
  const tg=csTarget();S.csTmin=Math.min(S.csTmin==null?tg:S.csTmin,tg); // Λ 시대에 aH가 다시 커져도 얼어붙은 끈은 들어오지 않음
  if(S.H>0&&t1<Math.min(T_END,25)&&live.length<S.csTmin&&exoU()<0.5)csSpawn(t1,false);
}
function exoPlace(){if(!S.galaxies.length)return;for(const o of S.exo||[]){if(o.kind!=='wh'||o.src!=='prim')continue;let x=o.x,y=o.y,k=0;do{const g=S.galaxies[Math.floor(exoU()*S.galaxies.length)],q=g.px?g.px.length-1:0;x=(g.px?g.px[q]:g.x)+exoGs()*0.6;y=(g.py?g.py[q]:g.y)+exoGs()*0.6;k++;}while(!inDisk(x,y,1)&&k<30);o.x=x;o.y=y;}}
function exoInit(){
  S.exo=[];S.exoN=0;S.wmPlaced=false;S.pbhWh=0;S.csInit=false;S.csEta=null;S.csT=0;S.csTmin=null;exoR=mulberry32(((S.seed||1)^(S.w2?0x2C1B3C6D:0x5f3759df))>>>0);
  if(LAW.csOn)csBuildEta();
  if(LAW.whOn){
    /* ① 지연된 핵 (Novikov 1964, Ne'eman 1965): 빅뱅의 팽창이 늦게 시작된 영역이 나중에 화이트홀로 분출 */
    const n=Math.round(LAW.wh);
    for(let i=0;i<n;i++){
      const te=exoLog(0.15,60),M=exoLog(1e4,3e7);let x=0,y=0,k=0;
      do{x=CX+(exoU()*2-1)*RAD;y=CY+(exoU()*2-1)*RAD;k++;}while(!inDisk(x,y,1)&&k<60); /* 은하 목록이 생긴 뒤 은하 근처로 옮김 (exoPlace) */
      if(te>=T_END)continue;
      const o=newExo({kind:'wh',src:'prim',name:XL('화이트홀 ','White hole ')+exoName(),x,y,M,t0:te,t1:Math.min(T_END,te*1.1)});
      sched(o.t0,()=>whErupt(o,o.t0));if(o.t1<T_END)sched(o.t1,()=>whCollapse(o,o.t1));
    }
    /* 먼 미래의 우주론적 사건: 블랙홀이 호킹 증발(∝M³)보다 먼저 화이트홀로 반등(∝M²) */
    const C=COS;if(!C.crunch&&!C.rip&&S.cosmic){
      S.cosmic=S.cosmic.filter(e=>e.title!==_t[955]&&e.title!==_t[957]);
      const a1=whBounceT(10),a2=whBounceT(1e11);
      if(a1<T_END)S.cosmic.push({t:a1,title:XL('항성질량 블랙홀 → 화이트홀 반등','Stellar black holes bounce into white holes'),detail:XL('10 M☉ 블랙홀이 양자 터널링으로 화이트홀이 되어 터짐 (약 ','10 M☉ black holes tunnel into white holes and explode (about ')+fmtYears(a1*1e9)+XL(' · τ ∝ M², 해거드·로벨리 2015)',' · τ ∝ M², Haggard & Rovelli 2015)')});
      if(a2<T_END)S.cosmic.push({t:a2,title:XL('마지막 블랙홀 반등 → 블랙홀 시대의 끝','Last black holes bounce → end of the black-hole era'),detail:XL('10¹¹ M☉ 블랙홀까지 화이트홀로 터지고, 플랑크 크기의 화이트홀 잔해만 남음 (Bianchi 외 2018)','Even 10¹¹ M☉ black holes explode as white holes, leaving only Planck-size white-hole remnants (Bianchi et al. 2018)')});
      S.cosmic.sort((a,b)=>a.t-b.t);
    }
  }
}
function whErupt(o,t){
  const first=!S.flags.firstWh;S.flags.firstWh=true;
  hist(o,t,XL('분출 시작 · 지평선 안으로는 아무것도 들어갈 수 없고 물질과 빛이 밖으로만 쏟아짐','Eruption begins · nothing can enter the horizon; matter and light only pour out'));
  let fed='';
  if(o.src==='prim'){const g=nearGal(o.x,o.y,1.5);if(g){const dm=0.3*o.M;g.Mg+=dm;g.burstUntil=Math.max(g.burstUntil,t+Math.min(0.05,0.1*t));o.feed=g;
    hist(g,t,XL('근처 화이트홀 ','Nearby white hole ')+o.name+XL('이 가스 ',' delivered ')+fmtMass(dm)+XL('를 뿌려 별 형성이 활발해짐',' of gas, triggering star formation'));fed=' · → '+g.name;}}
  const ttl=o.src==='bounce'?XL('블랙홀 → 화이트홀 양자 반등','Black hole → white hole quantum bounce'):o.src==='pbh'?XL('원시 블랙홀 반등 폭발','Primordial black hole bounce burst'):first?XL('첫 화이트홀 분출','First white hole erupts'):XL('화이트홀 분출','White hole eruption');
  emit('bh',ttl,o.name+' · '+(o.src==='pbh'?sci(o.M*1.989e30,2)+' kg':fmtMass(o.M))+fed,t,o,3); // 기본 알림: 초신성 등 다른 사건과 같은 중요도로 항상 팝업
}
function whCollapse(o,t){
  o.rem={M:0.5*o.M,t};
  hist(o,t,XL('이어들리 불안정성: 지평선 바깥에 쌓인 물질·빛이 청색이동해 화이트홀이 블랙홀로 무너짐 (','Eardley instability: blueshifted matter and light piling up outside the horizon collapse the white hole into a black hole (')+fmtMass(o.rem.M)+')');
  emit('bh',XL('화이트홀 붕괴 → 블랙홀','White hole collapses → black hole'),o.name+' · '+XL('이어들리 불안정성','Eardley instability'),t,o,3); // 기본 알림
}
function whBounceGal(g,tb){
  if(g.dead||g.Mbh<=0)return;
  const t2=(g.tForm||0)+whBounceT(g.Mbh);if(t2>tb*1.0001){if(t2<T_END)sched(t2,()=>whBounceGal(g,t2));return;} // 그동안 블랙홀이 자라 반등이 늦어짐
  const M=g.Mbh,o=newExo({kind:'wh',src:'bounce',name:XL('화이트홀 ','White hole ')+(g.bhName||g.name),g,r:0,th:0,M,t0:tb,t1:Math.min(T_END,tb*1.05)});
  hist(g,tb,XL('중심 블랙홀(','Central black hole (')+fmtMass(M)+XL(')이 플랑크 밀도에서 튕겨 나와 화이트홀로 반등',') bounced at Planck density into a white hole'));
  g.Mbh=0;g.bhBin=null;whErupt(o,tb);
  hist(o,tb,XL('블랙홀로 산 시간 ','Lived as a black hole for ')+fmtYears((tb-(g.tForm||0))*1e9)+XL(' · 질량-에너지 ',' · mass-energy ')+sci(M*1.79e54,2)+XL(' erg를 내뿜고 플랑크 크기 잔해만 남김',' erg released, leaving only a Planck-size remnant'));
}
function wmB(P,t){if(!COS.rip||!(t>P.t0))return P.b0;return P.b0*(COS.rip-P.t0)/Math.max(COS.rip-t,1e-30);} // 팬텀 에너지 흡수로 목이 커짐 (González-Díaz 2004)
function wmMake(A,B,t){
  const b0=exoLog(0.01,100),life=COS.rip?Infinity:exoLog(5,5000),nm=exoName();
  const P={b0,name:XL('웜홀 ','Wormhole ')+nm,t0:t,tEnd:t+life,dTau:0,lt:Infinity,state:'open'};
  const mk=(g,sd)=>newExo({kind:'wm',pair:P,side:sd,g,r:exoRr(0.3,1.6)*Math.max(g.Rd,0.3),th:exoRr(0,TAU),t0:t,t1:Infinity,name:P.name+' '+sd});
  const a=mk(A,'A'),b=mk(B,'B');a.other=b;b.other=a;P.a=a;P.b=b;
  hist(a,t,XL('인플레이션이 키운 원시 웜홀의 입구가 ','A primordial wormhole mouth, inflated by cosmic inflation, settled in ')+A.name+XL('에 자리 잡음 · 반대편: ',' · far side: ')+B.name);
  hist(b,t,XL('인플레이션이 키운 원시 웜홀의 입구가 ','A primordial wormhole mouth, inflated by cosmic inflation, settled in ')+B.name+XL('에 자리 잡음 · 반대편: ',' · far side: ')+A.name);
  hist(A,t,P.name+XL(' 입구 · ',' mouth · ')+B.name+XL('와 연결',' on the other side'));hist(B,t,P.name+XL(' 입구 · ',' mouth · ')+A.name+XL('와 연결',' on the other side'));
  if(P.tEnd<T_END)sched(P.tEnd,()=>wmClose(P,P.tEnd,'decay'));
  if(COS.rip){const tg=COS.rip-(COS.rip-t)*b0*AU_KPC/1;if(tg>t&&tg<T_END&&!S.flags.wmBig){S.flags.wmBig=true;sched(tg,()=>{if(P.state!=='open')return;hist(a,tg,XL('팬텀 에너지를 빨아들여 목 반지름이 1 kpc를 넘음','Swallowing phantom energy, the throat grew past 1 kpc'));
    emit('cosmo',XL('웜홀이 은하만큼 커짐','A wormhole grows as large as a galaxy'),P.name+XL(' · 팬텀 암흑 에너지(w < −1)가 목을 키움 (곤잘레스-디아스 2004)',' · phantom dark energy (w < −1) inflates the throat (González-Díaz 2004)'),tg,a,5);});}}
  return P;
}
function wmClose(P,t,why){
  if(P.state!=='open')return;P.state=why;P.tClose=t;P.a.t1=P.b.t1=t;
  const msg=why==='cpc'?XL('연대기 보호: 두 입구의 시간 차(','Chronology protection: the time shift between the mouths (')+fmtYears(Math.abs(P.dTau))+XL(')가 빛의 이동 시간을 넘어 타임머신이 되려는 순간, 진공 요동이 폭주해 웜홀이 부서짐 (호킹 1992)',') exceeded the light-travel time; as a time machine was about to form, runaway vacuum fluctuations destroyed the wormhole (Hawking 1992)')
    :XL('목을 받치던 이색 물질(음의 에너지)이 바닥나 목이 닫히고, 두 입구가 블랙홀로 무너짐 (헤이워드 2002)','The exotic (negative-energy) matter holding the throat open ran out; the throat pinched off and both mouths collapsed into black holes (Hayward 2002)');
  hist(P.a,t,msg);hist(P.b,t,msg);
  emit('bh',why==='cpc'?XL('연대기 보호 · 웜홀 파괴','Chronology protection · wormhole destroyed'):XL('웜홀 붕괴','Wormhole collapses'),P.name+' · '+(why==='cpc'?XL('타임머신 직전','on the verge of a time machine'):XL('이색 물질 고갈','exotic matter exhausted')),t,P.a,why==='cpc'?5:3);
}
function exoStep(t0,t1){
  if(!S.exo)return;const dt=t1-t0;
  if(LAW.whOn){
    if(S.frameN%20===0)for(const g of S.galaxies){if(g.dead||g.Mbh<=0||g.whSched)continue;const tb=(g.tForm||0)+whBounceT(g.Mbh);if(tb>=T_END)continue;g.whSched=true;sched(Math.max(tb,t1),()=>whBounceGal(g,Math.max(tb,t1)));}
    /* 원시 블랙홀(켜져 있으면)도 반등: 작은 것은 지금 시대에 터짐 → 빠른 전파 폭발 후보 (Barrau 외 2014) */
    if(LAW.pbhOn&&LAW.dmOn&&t1>1&&t1<40&&S.pbhWh<40&&exoU()<dt*0.8*Math.min(4,1+30*LAW.pbh)){
      const L=S.galaxies.filter(g=>!g.dead&&g.formed&&g.Ms>1e9);if(L.length){const g=L[Math.floor(exoU()*L.length)];S.pbhWh++;
        const o=newExo({kind:'wh',src:'pbh',name:XL('화이트홀 ','White hole ')+exoName(),g,r:Math.abs(exoGs())*Math.max(g.Rd,0.3)*1.5,th:exoRr(0,TAU),M:exoLog(3e-8,3e-7),t0:t1,t1:t1*1.02});
        hist(o,t1,XL('빅뱅 직후 생긴 원시 블랙홀이 τ ∝ M²의 시간 뒤 화이트홀로 반등하며 터짐 (전파·감마선 섬광)','A primordial black hole from just after the Big Bang bounced into a white hole after τ ∝ M² and burst (radio and gamma-ray flash)'));whErupt(o,t1);}}
    if(!S.flags.whStel&&t1>=whBounceT(10)){S.flags.whStel=true;let n=0;
      for(const s of S.stars.slice()){if(n>=8)break;if(s.kind!=='bh'||s.dead||!s.g||s.g.dead)continue;n++;
        const o=newExo({kind:'wh',src:'bounce',name:XL('화이트홀 ','White hole ')+s.name,g:s.g,r:s.r,th:s.th,M:s.mrem||10,t0:t1,t1:t1*1.05});
        destroyStar(s,t1,XL('양자 반등으로 화이트홀이 되어 터짐','Exploded as a white hole after a quantum bounce'));whErupt(o,t1);}}
  }
  if(LAW.csOn&&S.csEta)csStep(t0,t1);
  if(LAW.wmOn&&!S.wmPlaced&&t1>0.25&&S.frameN%10===0){
    const need=Math.max(1,Math.round(LAW.wm)),F=S.galaxies.filter(g=>!g.dead&&g.formed&&!g.merging&&g.Ms>1e8);
    if(F.length>=2*need+10){S.wmPlaced=true;F.sort((a,b)=>b.Mh-a.Mh);const top=F.slice(0,Math.max(2*need+10,Math.floor(F.length*0.4)));let made=0;
      for(let i=0;i<need;i++){let A=null,B=null,k=0;do{A=top[Math.floor(exoU()*top.length)];B=top[Math.floor(exoU()*top.length)];k++;}while((A===B||Math.hypot(A.x-B.x,A.y-B.y)<15)&&k<60);if(A===B)continue;wmMake(A,B,t1);made++;}
      if(made){const a=S.exo.find(o=>o.kind==='wm');emit('cosmo',XL('원시 웜홀이 은하들을 잇다','Primordial wormholes link galaxies'),made+XL('쌍 · 인플레이션이 키운 시공간 거품의 웜홀이 은하 헤일로에 자리 잡음 (로만 1993)',' pairs · spacetime-foam wormholes inflated by inflation settled into galaxy halos (Roman 1993)'),t1,a,5);}}}
  if(!LAW.wmOn)return;
  const c2=8.98755e10;
  for(const o of S.exo){if(o.kind!=='wm'||o.side!=='A')continue;const P=o.pair;if(P.state!=='open'||t1<P.t0)continue;
    const gA=liveHost(o.g),gB=liveHost(o.other.g);if(!gA||!gB)continue;
    /* 두 입구의 시계 차이 (Morris·Thorne·Yurtsever 1988): dτ_A/dt = 1 + Φ_A/c² − v_A²/2c², Φ ≈ −V_c² (은하 헤일로) */
    const kv=977.8*S.a,vA2=(gA.vx*gA.vx+gA.vy*gA.vy)*kv*kv,vB2=(gB.vx*gB.vx+gB.vy*gB.vy)*kv*kv;
    P.dTau+=((gB.Vc*gB.Vc-gA.Vc*gA.Vc)-0.5*(vA2-vB2))/c2*dt*1e9;
    if(gA===gB){const x1=o.r*Math.cos(o.th),y1=o.r*Math.sin(o.th),x2=o.other.r*Math.cos(o.other.th),y2=o.other.r*Math.sin(o.other.th);P.lt=Math.hypot(x1-x2,y1-y2)*3262;}
    else P.lt=Math.hypot(gA.x-gB.x,gA.y-gB.y)*S.a*3.262e6;
    if(Math.abs(P.dTau)>=P.lt){wmClose(P,t1,'cpc');continue;}
    /* 은하 전체에 퍼진 문명은 웜홀을 건너 반대편 은하에 식민지를 만듦 */
    if(S.civs&&S.civs.length&&gA!==gB&&S.frameN%5===0)for(const [g,gg,m] of [[gA,gB,o],[gB,gA,o.other]]){
      for(const c of S.civs){if(c.dead||t1<c.t0||t1>=c.tEnd||!c.tFill)continue;const home=c.homeHist[c.homeHist.length-1][1];
        if(home!==g&&g.civOwner!==c)continue;if(home===gg||gg.civOwner===c||(gg.civOwner&&!gg.civOwner.dead))continue;
        gg.civOwner=c;c.colonies.push({g:gg,t:t1});hist(c,t1,P.name+XL('을 건너 ',' crossed to ')+gg.name+XL(' 식민화',' and colonized it'));hist(m,t1,c.name+XL(' 문명이 통과 → ',' passed through → ')+gg.name);
        emitC(c,XL('웜홀 통과 · 먼 은하 식민','Through a wormhole · distant galaxy colonized'),c.name+' → '+gg.name+' · '+P.name,t1,gg,4);break;}}
  }
}

/* =====================================================================
   메인 단계 함수
   ===================================================================== */
function updateCosmo(t){
  S.lna=COS.lnaOfT(t);S.a=Math.exp(Math.min(S.lna,700));S.z=Math.abs(S.lna)<1e-12?0:1/S.a-1;S.H=COS.HofT(t);S.D=COS.DofT(t);
  S.zeff=COS.Dstd/(LAW.Q*Math.max(S.D,1e-30))-1;{const o=1.686/Math.max(LAW.Q*S.D,1e-30),e=1e-3*t,o2=1.686/Math.max(LAW.Q*COS.DofT(t+e),1e-30);S.om=o;S.dom=e>0?(o-o2)/e:0;S.vr=PHYS.virial(277.536627*H100P*H100P*COS.Om*Math.exp(-3*S.lna),S.H,LAW.G,t);} /* −dω/dt [1/Gyr] */S.Tc=photonT(S.lna,LAW.me);
  S.contracting=COS.turn!=null&&t>COS.turn;
}
// 격자 이웃 탐색 (닫힌 상자 · 근거리 중력)
const NCELL=Math.ceil(BOX/CELL);
function gridOf(xs,ys,n){const nc=NCELL,head=new Int32Array(nc*nc).fill(-1),next=new Int32Array(n),cell=new Int32Array(n);
  for(let i=0;i<n;i++){const c=clamp((xs[i]/CELL)|0,0,nc-1)+clamp((ys[i]/CELL)|0,0,nc-1)*nc;cell[i]=c;next[i]=head[c];head[c]=i;}return{head,next,cell};}
function detectMergers(t){
  /* 평소 병합은 병합률에서 정해진 짝끼리 일어남. 우주가 다시 수축할 때는 실제 거리로 부딪힘 */
  if(!S.contracting)return;const kc=clamp(1/S.a,1,40);
  const C=S.galaxies.filter(g=>!g.dead&&!g.merging&&!(g.script&&(g.script.key==='LMC'||g.script.key==='GSE'))),n=C.length;
  const xs=new Float64Array(n),ys=new Float64Array(n),RC=new Float64Array(n),gk=Math.cbrt(LAW.G);
  for(let i=0;i<n;i++){const g=C[i];xs[i]=g.x;ys[i]=g.y;RC[i]=Math.min(0.22*Math.cbrt(g.Mh/1e12)*gk*kc,2.4);}
  const nc=NCELL,{head,next,cell}=gridOf(xs,ys,n);
  for(let i=0;i<n;i++){const gi=C[i];if(gi.merging||gi.dead)continue;const ri=RC[i],c=cell[i],cx=c%nc,cy=(c/nc)|0;
    for(let yy=Math.max(cy-1,0);yy<=Math.min(cy+1,nc-1);yy++)for(let xx=Math.max(cx-1,0);xx<=Math.min(cx+1,nc-1);xx++){
      for(let j=head[xx+yy*nc];j>=0;j=next[j]){if(j<=i)continue;const rr2=ri+RC[j],ddx=xs[j]-xs[i],ddy=ys[j]-ys[i];if(ddx*ddx+ddy*ddy>=rr2*rr2)continue;
        const gj=C[j];if(gj.merging||gj.dead||gi.merging)continue;if(gi.script&&gj.script)continue;
        let host=gi.Mh>=gj.Mh?gi:gj,sat=host===gi?gj:gi;if(sat.script){host=sat;sat=host===gi?gj:gi;}if(sat.script)continue;if(host.script&&sat.Mh>0.5*host.Mh)continue;startMerge(host,sat,t);}}}
}
function processHeap(tLim,lim){
  let k=0;lim=lim||4000;
  while(S.heap.peekT()<=tLim){if(k>=lim)return false;k++;const e=S.heap.pop();const o=e.o;
    if(o.k==='st'){if(o.s.dead||o.v!==o.s.ver)continue;if(godFrozenStar(o.s)){S.godHold.push(o);continue;}enterStage(o.s,e.t);}
    else if(o.k==='fn')o.f();}
  return true;
}
const REM_SHARE=0.05,WD_SHARE=0.14; /* 표본에서 오래된 블랙홀·중성자별과 백색왜성이 차지할 수 있는 최대 비율 (실제 우리은하는 1% 남짓과 6~10%) */
function oldRem(s){const k=s.kind;return(k==='bh'||k==='ns')&&!s.comp&&!s.famous&&!s.custom&&!s.civHost&&s!==S.selected&&S.t-s.remT>1;}
function retireOne(s){s.retired=true;s.retiredT=S.t;s.lastPos=posOf(s);s.ver++;if(s.comp)s.comp.comp=null;removeStar(s);}
function retireStars(){
  /* 초기 종족 III·무거운 별이 남긴 블랙홀·중성자별이 표본을 가득 채워 새로 태어나는 별이 들어올 자리가 없어지지 않도록,
     가끔 오래된 잔해의 비율을 확인해 넘치면 먼저 내보냄 */
  if((S.frameN%30===0||S.t-(S.remChk||0)>0.05)&&S.stars.length>500){S.remChk=S.t;const cand=[],cw=[];let nr=0,nw=0;
    for(const s of S.stars){if(s.kind==='bh'||s.kind==='ns'){nr++;if(oldRem(s))cand.push(s);}else if(s.kind==='wd'){nw++;if(!s.famous&&!s.custom&&!s.civHost&&s!==S.selected&&S.t-s.remT>0.5&&(!s.comp||s.binA>30&&!s.comp.famous&&!s.comp.custom))cw.push(s);}}
    const cut=(c,over)=>{over=Math.min(over,c.length);while(over-->0){const i=Math.floor(rnd()*c.length),s=c[i];c[i]=c[c.length-1];c.pop();retireOne(s);}};
    cut(cand,nr-Math.floor(REM_SHARE*S.stars.length));cut(cw,nw-Math.floor(WD_SHARE*S.stars.length));}
  let need=S.stars.length-(S.w2?3000:MAXSTARS),tries=0;
  /* 자리가 모자라면 오래된 잔해부터 내보냄 */
  while(need>0&&tries<need*20){tries++;const s=S.stars[Math.floor(rnd()*S.stars.length)];if(oldRem(s)){retireOne(s);need--;}}tries=0;
  while(need>0&&tries<need*30){tries++;const s=S.stars[Math.floor(rnd()*S.stars.length)];
    if(s.famous||s.custom||s.civHost||s===S.selected||(S.selected&&S.selected.comp===s))continue;
    const k=stageKey(s);const boring=(k==='ms'&&s.mq<1.2)||k==='wd'||k==='bd'||(k==='ns'&&S.t-s.remT>0.5)||(k==='bh'&&!s.comp&&S.t-s.remT>1)||(k==='ms'&&rnd()<0.2);
    if(!boring)continue;s.retired=true;s.retiredT=S.t;s.lastPos=posOf(s);s.ver++;if(s.comp)s.comp.comp=null;removeStar(s);need--;}
}
function cosmicEvents(t1){
  while(S.cosmicIdx<S.cosmic.length&&S.cosmic[S.cosmicIdx].t<=t1){const c=S.cosmic[S.cosmicIdx++];if(c.title===_t[964]&&!(S.flags.firstStar&&S.flags.firstStar*2<=c.t))continue; /* 별이 아직(또는 끝내) 생기지 않았으면 항성 시대도 없었음 */emit('cosmo',c.title,c.detail,c.t,null,5);}
  const x=S.contracting?0:xHI(t1);
  if(!S.flags.reion0&&x<0.98&&S.flags.firstStar){S.flags.reion0=true;emit('cosmo',_t[965],_t[966],t1,null,5);}
  if(!S.flags.reion1&&x<0.5&&S.flags.firstStar){S.flags.reion1=true;S.tReion=t1;emit('cosmo',_t[967],_t[968],t1,null,5);}
  if(!S.flags.reion2&&x<0.01&&S.flags.firstStar){S.flags.reion2=true;emit('cosmo',_t[969],_t[970],t1,null,5);}
  S.xHI=S.flags.firstStar?x:1;
}
/* 별이 태어나는 구역(H II 영역): 별 형성률에 따라 시각 t까지의 h 동안 생긴 만큼 */
function spawnHii(g,t,h){if(!(g.sfr>0.2)||S.nHii>=2000||!g.formed||g.quenched||g.dead||g.nebs.size>=14)return;
  const m=40*h*(1-S.nHii/2000)*Math.pow(g.sfr,0.7);let n=Math.min(3,Math.floor(m)+(rnd()<m%1?1:0));
  while(n-->0&&g.nebs.size<14){S.nHii++;const r=g.morph==='disk'?Math.max(0.3,-g.Rd*Math.log(rnd()*rnd()+1e-6)):Math.abs(gauss())*g.Rd;const th=g.pat+(g.morph==='disk'?-g.spin*Math.log(Math.max(r,0.1)/g.Rd)/Math.tan(g.pitch)+Math.floor(rnd()*g.arms)*TAU/g.arms:rr(0,TAU)); /* 나선팔은 회전 방향 뒤로 끌리는 모양 */
    spawnNebula(g,'hii',Math.min(r,g.Rvis*0.9),th,t-rnd()*h,rr(0.01,0.03),null);}}
function step(dtGyr,realDt){
  const t0=S.t;if(t0+dtGyr===t0)dtGyr=Math.max(t0*4e-16,1e-300);let t1=Math.min(t0+dtGyr,T_END);if(t1<=t0)return;
  if(!S.webOn&&t1>=S.tGal&&!S.w2)webPopulate();
  const hmax=Math.min(S.w2?0.04:0.02,0.06/Math.max(Math.abs(S.H),1e-6));const n=clamp(Math.ceil((t1-t0)/hmax),1,S.contracting?14:S.a>8?2:t0>10?6:14),h=(t1-t0)/n; /* 100억 년 뒤로는 변화가 느려 성글게 나눠도 됨 */
  /* 자리와 회전은 시간만의 함수라 걸음 끝의 값을 한 번에 구함 */
  updateCosmo(t1);if(!S.w2){moveGals(t1,t1-t0);if(S.contracting&&(S.frameN%4===0||n>2))detectMergers(t1);}
  for(let k=0;k<n;k++){
    const t=t0+k*h;updateCosmo(t);
    /* 은하마다 가스·별 계산은 몇 걸음씩 모아서 함 (적분식이 지수 함수라 큰 걸음도 정확함) */
    const hT=h>0.05?0:Math.min(0.1,0.025*t),frz=S.godProt?S.godProt.gals:null,nst=S.stars.length>0&&h<0.5;
    for(const g of S.galaxies){if(g.dead||frz&&frz.has(g))continue;
      if(g.script){galStep(g,t,h);if(h<0.5)spawnHii(g,t+h,h);}else{g.hA+=h;if(g.hA>=hT*g.hf){const hg=g.hA;galStep(g,t+h-hg,hg);g.hA=0;if(h<0.5)spawnHii(g,t+h,hg);if(g.out&&g.out.ma.length)outMa(g,t+h);
          if(nst&&g.Mbh>1e5&&g.Mbh<1e8&&g.formed&&!g.dead&&rnd()<0.12*hg)tidalEvent(g,t+h-rnd()*hg);}}
      if(g.merging)mergeStep(g,t+h);
      if(t>1e9&&LAW.hawk&&g.formed&&!g.dead&&g.Mbh>0&&!g.evapSched){g.evapSched=true;const m=g.Mbh,te=t+T_HAWK*m*m*m*LAW.G*LAW.G;if(te<T_END)sched(te,()=>{if(g.dead||g.Mbh<=0)return;emit('bh',m>=1e5?_t[974]:_t[975],(g.bhName||g.name+_t[165])+' · '+fmtMass(m)+_t[976],te,g,4);hist(g,te,_t[977]);g.Mbh=0;});}
    }
    if(W2.q.length){for(const b of W2.q)S.galaxies.push(b);W2.q.length=0;}
    if(!processHeap(t+h)){t1=Math.max(t0,Math.min(t+h,S.heap.peekT()));break;}
  }
  {const H=t1-t0,rip=S.flags.ripGal?Math.exp(Math.min(5,H/Math.max(COS.rip-t0,1e-12))):1,evap=S.flags.galEvap?1+Math.min(3,H/3e9):1;
    for(const g of S.galaxies){if(g.dead||!g.formed)continue;let p=g.pat+g.om*H;if(p>TAU||p<-TAU)p%=TAU;g.pat=p;if(g===S.mw)g.solTh=(g.solTh+g.spin*Omega(g,8.2)*H)%TAU;if(g.bhBin)g.bhPh=((g.bhPh||0)+Math.min(H,1)*40)%TAU;}
    for(const s of S.stars){const g=s.g;if(!g)continue;s.th=(s.th+s.dir*Omega(g,s.r)*H)%TAU;if(rip!==1||evap!==1)s.r=Math.min(s.r*rip*evap,600);}
    S.nebAcc=(S.nebAcc||0)+H;}
  updateCosmo(t1);
  let tot=0;for(const g of S.galaxies){if(!g.dead&&g.formed)tot+=g.formedAcc/2e6;}
  const budget=Math.max(1,90*Math.max(realDt,0.004));const scale=tot>budget?budget/tot:1;
  for(const g of S.galaxies){if(g.dead||!g.formed){g.formedAcc=0;continue;}const ex=g.formedAcc/2e6*scale;g.formedAcc=0;let nn=Math.floor(ex);if(rnd()<ex-nn)nn++;if(nn>0)spawnStars(g,Math.min(nn,6),t0,t1);}
  processHeap(t1,20000);
  /* 성운과 성단(약 8천 개)의 회전과 수명은 네 걸음마다 한꺼번에 */
  if(S.frameN%4===0){const wall=nowMs(),old=S.nebulae,end=[],hh=S.nebAcc;let j=0,nH=0,nG=0;S.nebAcc=0;
    for(let i=0;i<old.length;i++){const nb=old[i],g=nb.g;
      if(nb.type==='gc'&&g&&nb.life===Infinity&&(nb.fl+=hh*gcRate(nb.q,nb.r,g.Vc))>=1){nb.fl=1;nb.life=(t1-nb.tb)*0.999;nb.goneWhy=XL('별이 모두 빠져나가 흩어짐','all of its stars have escaped');hist(nb,t1,XL('별이 서로 스치며 하나씩 빠져나가 성단이 모두 흩어짐 · 별들은 은하 헤일로를 떠돎','Its stars slipped away one by one through close encounters until the cluster was gone · they now drift through the galactic halo'));}
      if((t1>nb.tb+nb.life&&wall>nb.wallEnd)||!g||g.dead){nb.dead=true;nb.deathT=t1;if(g)g.nebs.delete(nb);end.push(nb);continue;}
      if(nb.type==='gc')nG++;else nH++;nb.th=(nb.th+nb.dir*Omega(g,nb.r)*hh)%TAU;old[j++]=nb;}old.length=j;S.nHii=nH;S.nGc=nG;
    for(const nb of end)if(nb.type==='hii'&&nb.g&&!nb.g.dead&&!S.flags.pdDone&&t1-nb.tb<1)spawnNebula(nb.g,'oc',nb.r,nb.th,nb.tb+nb.life,rr(0.1,0.6),nb);}
  updateCivs(t0,t1);updateRels(t0,t1);exoStep(t0,t1);
  retireStars();
  if(++S.frameN%60===0)S.galaxies=S.galaxies.filter(g=>!g.dead);
  S.t=t1;
  if(S.w2)S.xHI=xHI(t1);else cosmicEvents(t1);
  let sf=0,ng=0;const R=S.rec;for(const g of S.galaxies)if(!g.dead&&g.formed){sf+=g.sfr;ng++;
    if(g.Ms>R.gal.v)R.gal={v:g.Ms,name:g.name,t:t1,type:hubbleType(g)};if(g.Mbh>R.bh.v)R.bh={v:g.Mbh,name:g.bhName||g.name+_t[165],t:t1};}
  S.lastSFR=sf;if(sf>R.sfr.v)R.sfr={v:sf,t:t1};if(ng>R.ngal.v)R.ngal={v:ng,t:t1};
  for(const s of S.stars){if(s.kind==='bh'&&s.mrem>R.sbh.v)R.sbh={v:s.mrem,name:s.name,t:t1};}
  const f0=S.freshLogged||0;if(S.fresh.length>f0){const nw=S.fresh.slice(f0).filter(e=>!evErased(e)).sort((a,b)=>a.t-b.t);for(const e of nw)S.log.push(e);S.freshLogged=S.fresh.length;
    if(S.log.length>40000){S.log=S.log.filter((e,i)=>i>=20000||!e.minor);if(S.log.length>40000)S.log.splice(0,S.log.length-40000);}}
}
function tidalEvent(g,t){emit('bh',_t[971],(g.bhName||g.name+_t[165])+'('+fmtMass(g.Mbh)+_t[972],t,g,2,true);hist(g,t,_t[973]);}
function takeFresh(){const f=S.fresh.filter(e=>!evErased(e));S.fresh=[];S.freshLogged=0;const w=W2.s;if(w&&!S.w2&&w.fresh.length){for(const e of w.fresh)if(!evErased(e))f.push(e);w.fresh=[];w.freshLogged=0;}return f;}

/* =====================================================================
   바깥의 세계 (W2): 가운데 500 Mpc 밖, 지름 10,000 Mpc까지의 별, 성운, 초신성, 블랙홀, 퀘이사, 병합, 문명
   바깥 은하 300만 개는 outer.js가 하나씩 키우고, 그 가운데 고르게 뽑은 표본과 화면에 보이는 은하는 여기서 가운데 은하와 똑같은 코드(step)로 계산함.
   상태 S의 목록들과 난수 줄기를 잠시 바꿔 끼우고 돌리므로, 가운데 500 Mpc의 역사는 이 계산을 켜든 끄든 조금도 달라지지 않음
   ===================================================================== */
const W2={s:null,q:[],R:null,names:null,xR:null,rad:BOX/2};
const W2K=['w2','galaxies','stars','nebulae','log','fresh','freshLogged','heap','eid','oid','stats','flags','frameN','civs','rels','rec','firsts','nHii','nGc','nebAcc','remChk','smr','lastSFR','exo','exoN','wmPlaced','csEta','csTmin','csT','csInit','pbhWh','godProt','godHold','godSaved','godSavedT','famous','famousPlan','mw','m31','lmc','gse','cosmic','cosmicIdx','xHI','t','a','lna','z','H','D','zeff','om','dom','vr','Tc','contracting','gR'];
function w2Off(){W2.s=null;W2.q.length=0;}
/* f를 바깥의 세계에서 실행 */
function inW2(f){if(!W2.s||S.w2)return f();const s=W2.s,a=W2K.map(k=>S[k]),R0=R,u=usedNames,x=exoR,rd=RAD;for(const k of W2K)S[k]=s[k];R=W2.R;usedNames=W2.names;exoR=W2.xR;RAD=W2.rad;
  try{return f();}finally{for(const k of W2K)s[k]=S[k];W2.R=R;W2.xR=exoR;W2.names=usedNames;W2K.forEach((k,i)=>S[k]=a[i]);R=R0;usedNames=u;exoR=x;RAD=rd;}}
/* 이 물체가 바깥의 세계에 속하는가 */
const ofW2=o=>!!o&&(o.w2!=null?!!o.w2:ofW2(o.g||o.star||(o.pair&&o.pair.a)||null));
function w2On(rad){const fl=Object.assign({},S.flags);fl.firstStar=fl.firstStar||1e-9;for(const k of['firstFail','firstQSO','firstGal','qRep','firstXa','firstWh','firstSN','firstQS','firstCiv','firstBH'])fl[k]=fl[k]||1;
  W2.rad=rad;W2.R=mulberry32((S.seed^0x51ED270B)>>>0);W2.xR=mulberry32(1);W2.names=new Set();W2.q.length=0;
  W2.s={};for(const k of W2K)W2.s[k]=S[k];
  Object.assign(W2.s,{w2:true,galaxies:[],stars:[],nebulae:[],log:[],fresh:[],freshLogged:0,heap:new Heap(),eid:1e8,oid:1e8,stats:{sn:0,gmerge:0,born:0,gw:0,bhs:0},flags:fl,frameN:0,civs:[],rels:[],firsts:Object.assign({},S.firsts),godProt:null,godHold:[],godSaved:0,famous:{},famousPlan:[],mw:null,m31:null,lmc:null,gse:null,cosmic:null,cosmicIdx:0,
    rec:{gal:{v:0},bh:{v:0},sfr:{v:0},ngal:{v:0},sbh:{v:0},bigStar:{v:0}},nHii:0,nGc:0,nebAcc:0,remChk:0,smr:null,lastSFR:0,gR:null,exo:[],exoN:0,wmPlaced:false});
  inW2(()=>{MUTE=true;try{exoInit();doomSched();processHeap(S.t);}finally{MUTE=false;}});W2.xp=false;}
/* 은하 하나를 바깥의 세계에 들임. t까지 이미 자란 은하면 구상성단, 별이 태어나는 구역, 그 역사에 맞춰 뽑은 별 n개로 채움 */
function w2Add(g,n){g.w2=true;g.dead=false;const sh=g.out&&g.out.sh;if(g.out)g.out.sh=null;inW2(()=>{const t=S.t;S.galaxies.push(g);if(!g.formed)return;const st=S.stats,Z=g.Z;S.stats=Object.assign({},st);MUTE=true;
    try{for(let i=g.nebs.size;i<g.gcN;i++)spawnNebula(g,'gc',rr(1.5,6)*Math.max(g.Rd,0.6),rr(0,TAU),Math.min(t,rr(0.6,5)),Infinity,null);
      if(!(S.a>8))for(let i=0;i<3;i++)spawnHii(g,t,0.007);
      if(sh&&g.cumFormed>0&&!S.flags.pdDone)for(let i=0;i<n;i++){const u=rnd()*g.cumFormed;let j=1;while(j<sh.length-3&&sh[j]<u)j+=3;const t1=sh[j-1],t0=j>3?sh[j-4]:t1*0.9;g.Z=j>3?sh[j-2]:0;spawnStars(g,1,t0,Math.min(t1,t));}
      g.Z=Z;processHeap(t,20000);}finally{g.Z=Z;MUTE=false;S.stats=st;}});}
/* 은하를 바깥의 세계에서 내보냄 (다시 들일 수 있음: 다시 들이면 그때까지 자란 모습으로) */
function w2Drop(g){if(g.out)g.out.t=Math.max(g.out.t,W2.s.t);inW2(()=>{for(const q of g.sats)if(!q.dead)w2Out(q);w2Out(g);g.sats=[];});}
function w2Out(g){for(const s of[...g.stars])if(s.idx!=null)retireOne(s);g.dead=true;g.gone=true;}
/* 다음에 합쳐질 은하를, 떨어지기 시작하는 때부터 눈에 보이게 함. 그 은하도 제 역사대로 자란 것이고, 뒤의 병합(별, 가스, 블랙홀, 퀘이사)은 가운데와 같은 코드가 맡음 */
function outMa(g,t){const L=g.out.ma;for(let i=0;i<L.length;i++){const T1=L[i][0],mu=Math.max(1,g.Mh*Math.pow(10,L[i][2]));if(t+clamp(0.0216*Math.pow(mu,1.3)/Math.log(1+mu)*2.6/Math.max(Math.abs(S.H),1e-3),0.1,1e6)<T1)continue; /* 가라앉는 데 걸리는 시간이 startMerge와 같음 */const e=L.splice(i--,1)[0],ts=t;if(!(T1>t)||g.dead||g.merging||!W2.rows)continue;
    const lm=-e[2],sd=(Math.imul(g.vseed|0,1103515245)^Math.imul(T1*1e6|0,0x27d4eb2d))>>>0,q=mulberry32(sd),us=Math.exp(0.35*Math.sqrt(-2*Math.log(1-q()))*Math.cos(TAU*q())),om=1.686/Math.max(LAW.Q*COS.DofT(ts),1e-30),u0=S.gr.U(lm)+us*om,lF=Math.max(S.gr.inv(u0-us*1.686/S.Dref),lm),ang=rr(0,TAU),r0=rr(0.18,0.34),x=g.x+r0*Math.cos(ang),y=g.y+r0*Math.sin(ang);
    const b=outMake({x,y,lF,u0,us,sd:sd%1e9,tI:1e30},[],++S.oid);b.out.cat='X-'+pad(b.id%1e8,4);outGrow(b,t,W2.rows);b.w2=true;b.out=null;
    b.merging={host:g,t0:ts,T:T1-ts,r0,ang0:ang,spin:rnd()<0.5?1:-1,ratio:Math.max(g.Mh,1)/Math.max(b.Mh,1)};g.sats.push(b);W2.q.push(b);
    if(b.formed&&g.formed){const k=b.merging.ratio;hist(g,t,b.name+_t[301]+k.toFixed(1)+')');hist(b,t,g.name+_t[302]);if(k<4)emit('merge',_t[303],g.name+' ↔ '+b.name+_t[304],t,b,2,true);}}}
/* 가운데와 바깥의 목록을 한데 */
const AL=k=>{const w=W2.s;return w&&!S.w2&&w[k]&&w[k].length?(S[k]||[]).concat(w[k]):S[k];};
const allStats=()=>{const a=Object.assign({},S.stats),w=W2.s;if(w&&!S.w2)for(const k in w.stats)a[k]=(a[k]||0)+w.stats[k];return a;};
const allRec=()=>{const a=S.rec,w=W2.s;if(!w||S.w2)return a;const o={};for(const k in a)o[k]=k!=='ngal'&&w.rec[k]&&w.rec[k].v>a[k].v?w.rec[k]:a[k];return o;};
/* 두 세계의 기록을 시각 차례로 (길이가 바뀔 때만 다시 합침) */
function allLog(){const w=W2.s,A=S.log;if(!w||S.w2||!w.log.length)return A;const B=w.log,c=W2.lg;if(c&&c.a===A&&c.n===A.length&&c.b===B&&c.m===B.length)return c.L;const L=[];let i=0,j=0;while(i<A.length||j<B.length)L.push(j>=B.length||i<A.length&&A[i].t<=B[j].t?A[i++]:B[j++]);W2.lg={a:A,n:A.length,b:B,m:B.length,L};return L;}

/* =====================================================================
   프레임 캡처 (되감기·재생용 기록)
   ===================================================================== */
const MORPH_CODE={irr:0,dIrr:1,pec:2,disk:3,S0:4,E:5,dE:6},MORPH_OF=['irr','dIrr','pec','disk','S0','E','dE'];
const GF=21,NEBT={hii:0,pn:1,snr:2,oc:3,gc:4},NEBT_OF=['hii','pn','snr','oc','gc'];
/* 은하의 겉보기 밝기 배율 (0~1, 화면 표시용). 은하 별들의 질량 가중 평균 나이 A(항성 수명 배율로 나눔)로 정함 → 매끄럽게 변함.
   A<5 Gyr 그대로 → 무거운 별부터 죽으며 서서히 흐려짐(L∝A^-0.8, 보이는 밝기는 그 0.3제곱) →
   적색왜성까지 꺼지는 10⁴~10⁵ Gyr에 크게 어두워짐 → 축퇴 시대엔 식어 가는 백색왜성의 희미한 빛만 남음(완전히 꺼지지 않음) */
function galLight(g,t){if(SK.nofus)return 0.02; /* 핵융합이 없어 수축열로만 희미하게 빛남 */
  return galLight0(g,t);}
function galLight0(g,t){const ts=Math.max(1e-30,SK.TK*Math.pow(LAW.G,-3.75)),A=Math.max(0,t-(g.tMean||g.tForm||0))/ts;
  if(A<5)return 1;let b=Math.pow(A/5,-0.24);
  if(A>1e4)b*=Math.max(0,1-0.9*Math.log10(A/1e4)); /* 가장 가벼운 적색왜성(0.08 M☉, 수명 약 10¹³년)까지 꺼지면 별빛은 사라짐 */
  /* 남은 빛은 식어 가는 백색왜성뿐: 메스텔 냉각(L ∝ t^-7/5)으로 10¹⁵년쯤이면 흑색왜성 → 거의 보이지 않음 */
  const wd=0.11*Math.pow(Math.max(A/1e5,1),-1.2);return Math.max(b,wd,0.0015);}
let capF=null; /* 마지막으로 찍은 화면: 은하의 _fi 번호가 이 목록의 것임 */
function refMap(F){if(!F._map){const m=new Map();for(let i=0;i<F.ng;i++)m.set(F.gl[i],i);F._map=m;}return F._map;}
/* 은하의 목록 번호 (없으면 undefined). 방금 찍은 화면이면 은하가 적어 둔 번호로 바로 찾음 */
function gIdx(F,g){const i=g._fi;return i>=0&&i<F.ng&&F.gl[i]===g?i:F===capF?undefined:refMap(F).get(g);}
/* 은하 하나의 지금 모습을 화면 기록의 i번째 줄에 */
function galRow(F,i,g,t,ix){const o=i*GF,f=F.gf;
    f[o]=g.x;f[o+1]=g.y;f[o+2]=g.Rvis;f[o+3]=g.Rd;f[o+4]=g.Re;f[o+5]=g.pat;f[o+6]=g.inc;f[o+7]=g.pa;f[o+8]=g.qE;f[o+9]=g.Ms;f[o+10]=g.Mbh;f[o+11]=g.sfrV>=0?g.sfrV:g.sfr;f[o+12]=g.Mh;f[o+13]=g.Mg;f[o+14]=g.Z;f[o+15]=g.bt;f[o+16]=g.Vc;
    const m=g.merging;f[o+17]=m?(t-m.t0)/m.T:0;f[o+18]=m?m.r0:0;f[o+19]=m?m.ang0:0;f[o+20]=g.formed?galLight(g,t):1;
    const fl=(g.formed?1:0)|(g.quenched?2:0)|(g.qsoUntil>t?4:0)|(m?8:0)|(g.bar?16:0)|(g.bhBin?32:0)|(g.script?64:0)|(g.burstUntil>t?128:0)|(S.flags.galEvap?256:0)|(m&&m.spin<0?512:0);
    const q=i*4;F.gi[q]=MORPH_CODE[g.morph]||0;F.gi[q+1]=fl;F.gi[q+2]=m?ix(m.host):-1;F.gi[q+3]=g.visVer;}
function captureFrame(full,buf){
  const gl=[],SS=AL('stars'),SN=AL('nebulae');for(const g of S.galaxies)if(!g.dead)gl.push(g);if(W2.s)for(const g of W2.s.galaxies)if(!g.dead)gl.push(g);
  const ng=gl.length,ns=SS.length,nn=SN.length,t=S.t;
  let F=buf;
  if(!F||F.gcap<ng+(S.outN||0)||F.scap<ns||F.ncap<nn){const gc=Math.max(ng+(S.outN||0),F?F.gcap:0)+64,sc=Math.max(ns,F?F.scap:0)+512,nc=Math.max(nn,F?F.ncap:0)+64;
    F={gcap:gc,scap:sc,ncap:nc,gf:new Float32Array(gc*GF),gi:new Int32Array(gc*4),gl:new Array(gc),sf:new Float32Array(sc*4),sg:new Int16Array(sc),sk:new Uint8Array(sc),sl:new Array(sc),nf:new Float32Array(nc*4),ngi:new Int16Array(nc),nt:new Uint8Array(nc),nl:new Array(nc)};}
  if(full){F={gcap:ng,scap:ns,ncap:nn,gf:new Float32Array(ng*GF),gi:new Int32Array(ng*4),gl:gl.slice(),sf:new Float32Array(ns*4),sg:new Int16Array(ns),sk:new Uint8Array(ns),sl:SS.slice(),nf:new Float32Array(nn*4),ngi:new Int16Array(nn),nt:new Uint8Array(nn),nl:SN.slice()};}
  const ix=g=>g&&gl[g._fi]===g?g._fi:-1; /* 은하 → 목록의 번호 */
  for(let i=0;i<ng;i++){const g=gl[i];g._fi=i;if(!full)F.gl[i]=g;}
  for(let i=0;i<ng;i++)galRow(F,i,gl[i],t,ix);
  for(let i=0;i<ns;i++){const s=SS[i];if(!full)F.sl[i]=s;const o=i*4;F.sf[o]=s.r;F.sf[o+1]=s.th;
    if(full){const P=starProps(s,t);F.sf[o+2]=P.T;F.sf[o+3]=P.L;}else{F.sf[o+2]=NaN;}
    F.sg[i]=ix(s.g);
    const kc=s.kind==='star'?0:s.kind==='wd'?1:s.kind==='ns'?2:3;
    F.sk[i]=kc|((s.famous||s.custom)?8:0)|(s.comp&&!s.comp.dead?16:0)|(s.magnetar?32:0);}
  F._map=null;F.ng=ng;F.ns=ns;F.nn=-1;F.t=t;capF=F;if(full)nebFill(F); /* 지금 화면의 성운 8천 개는 볼 때만 채움 */F.a=S.a;F.lna=S.lna;F.z=S.z;F.H=S.H;F.xHI=S.xHI;F.D=S.D;F.Tc=S.Tc;F.contracting=S.contracting;
  F.stats=allStats();F.nOut=S.outAll||0;F.nGal=0;for(let i=0;i<ng;i++)if(F.gi[i*4+1]&1)F.nGal++;
  F.firstStar=!!S.flags.firstStar;F.ripGal=S.flags.ripGal||0;
  return F;
}

function nebFill(F){if(F.nn>=0)return F;
  const SN=AL('nebulae');if(F.ncap<SN.length){const c=F.ncap=SN.length+256;F.nf=new Float32Array(c*4);F.ngi=new Int16Array(c);F.nt=new Uint8Array(c);F.nl=new Array(c);}
  const wall=nowMs(),t=F.t,nf=F.nf;let i=0;
  for(const n of SN){const o=i*4,j=n.g?gIdx(F,n.g):null;F.nl[i]=n;nf[o]=n.r;nf[o+1]=n.th;nf[o+2]=n.size;
    nf[o+3]=n.type==='hii'||n.type==='oc'?clamp((t-n.tb)/n.life,0,1):n.type==='gc'?0:clamp((wall-(n.wallEnd-1400))/1400,0,1);
    F.ngi[i]=j==null?-1:j;F.nt[i]=NEBT[n.type];i++;}
  F.nn=i;return F;}

/* ---------------- 포맷 ---------------- */
const SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
function sci(x,d){if(!isFinite(x))return'∞';if(x===0)return'0';let e=Math.floor(Math.log10(Math.abs(x)));if(e>=-2&&e<5)return(+x.toPrecision(d||3)).toLocaleString('ko-KR');let m=x/Math.pow(10,e),ms=m.toFixed(d?d-1:2);if(Math.abs(parseFloat(ms))>=10){e++;m/=10;ms=m.toFixed(d?d-1:2);}return ms+'×10'+String(e).split('').map(c=>SUP[c]).join('');}
function fmtMass(M){return sci(M,3)+' M☉';}
function fmtYears(y){
  if(!isFinite(y))return'∞';
  const ay=Math.abs(y);
  if(EN){if(ay<1)return(y*365.25).toFixed(0)+' d';if(ay<1e4)return Math.round(y).toLocaleString('en-US')+' yr';if(ay<1e6)return(+(y/1e3).toPrecision(3))+' kyr';if(ay<1e9)return(+(y/1e6).toPrecision(3))+' Myr';if(ay<1e12)return(+(y/1e9).toPrecision(3))+' Gyr';if(ay<1e15)return(+(y/1e12).toPrecision(3))+' trillion yr';return sci(y,3)+' yr';}
  if(ay<1)return(y*365.25).toFixed(0)+_t[978];
  if(ay<1e4)return Math.round(y).toLocaleString('ko-KR')+_t[573];
  if(ay<1e8)return(y/1e4).toFixed(ay<1e5?2:ay<1e6?1:0).replace(/\.0+$/,'')+_t[979];
  if(ay<1e12)return(y/1e8).toFixed(ay<1e10?2:1).replace(/\.0+$/,'')+_t[980];
  if(ay<1e16)return(y/1e12).toFixed(2).replace(/\.?0+$/,'')+_t[981];
  return sci(y,3)+_t[573];
}
function fmtGyr(t){const sec=t*3.156e16;if(sec<1e-3)return sci(sec,2)+_t[982];if(sec<60)return(+sec.toPrecision(2))+_t[982];if(sec<3600)return Math.round(sec/60)+_t[983];if(sec<86400*2)return Math.round(sec/3600)+_t[984];return fmtYears(t*1e9);}

if(typeof module!=='undefined')module.exports={W2,inW2,w2On,w2Off,w2Add,w2Drop,AL,takeFresh,outMake,outGrow,outNodes,outMsg,godMeet,ivRem,ivNeb,ivSmbh,civEvent,CIV_EVT,ivStar,ivPlanet,ivGal,ivCiv,ivEmit,civEcoSys,IV_ECO,civCoh,civHid,civErased,GOD,godProtect,godCreate,godSmite,godMortalTarget,godBlessed,MODE,XA_ENV,fwUndo,hasFW,starK,bbnYp,nuSupp,XT,civPower,civStats,humanStats,HUMAN_REF,MEGA,hasFTL,hasTM,everX,civV,dkAt,dkDepth,dkScar,updateDecline,DRAKE_DEF,drakeF,HZ_LAM,LIFE_P,relType,planetInfo,genPlanets,civState,orbitInfo,S,get COS(){return COS},get T0(){return T0},get T_END(){return T_END},LAW_DEF,buildCosmo,step,initUniverse,starType,starTypeStr,starProps,galTypeStr,fmtMass,fmtYears,fmtGyr,takeFresh,posOf,captureFrame,previewStar,createCustomStar,hubbleType,stageKey};

/* =====================================================================
   렌더링 · 인터랙션 v2 (법칙 설정 · 되감기 재생 · 별 만들기)
   ===================================================================== */
(function(){
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');
cv.addEventListener('contextlost',e=>e.preventDefault());cv.addEventListener('contextrestored',()=>{try{resize();}catch(e){}});
const tl=$('tl'),tctx=tl.getContext('2d');
let W=0,H=0,DPR=1;
const idxIn=(arr,n,o)=>{for(let i=0;i<n;i++)if(arr[i]===o)return i;return -1;};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CATC={cosmo:'#f3efe4',birth:'#7fd3ff',death:'#a9b8cc',sn:'#ffc35e',merge:'#ff8cc6',bh:'#b592ff',evo:'#8fe3b8',civ:'#a3e635',god:'#ff3b5c',iv:'#5b8cff'};
const CATKO={cosmo:_t[985],birth:_t[986],death:_t[78],sn:_t[987],merge:_t[988],bh:_t[989],evo:_t[990],civ:_t[991],god:_t[992],iv:_t[585]};
const POP_MS=1000;

const V={qa:[],ox:0,oy:0,cx:BOX/2,cy:BOX/2,scale:1,mode:'comoving',follow:null,anim:null,showDM:true,showFog:true,showLabels:true,
  cats:{cosmo:1,birth:1,death:1,sn:1,merge:1,bh:1,evo:1,civ:1,god:1,iv:1},showCiv:true,playing:false,sv:0.3697,favs:new Set(),auto:false,autoMode:1,autoSpd:0,evRate:0,ffOn:true,ended:false,ff:null,sel:null,panel:null,replay:null,started:false,placing:false};
let seed=(Math.random()*1e9)|0;
let pendingLaw=Object.assign({},LAW_DEF,DRAKE_DEF);
initUniverse(seed,pendingLaw);webAhead();

/* ---------- 속도 ---------- */
/* 수동 속도 막대 → log10(Myr/초). 구간마다 기울기가 다른 로그 눈금:
   0~0.2  : 10^-13.5 Myr ≈ 1초(실시간) ~ 1천 년      (빅뱅 핵합성·재결합처럼 짧은 초기 우주를 실시간에 가깝게)
   0.2~0.85: 1천 년 ~ 10^21년                        (예전 막대 전체 범위 · 가장 넓게 써서 세밀하게)
   0.85~1 : 10^21년 ~ 10^101년 = T_MAX              (항성 시대 이후 · 블랙홀 증발과 열죽음까지 1초 만에) */
const SV_PTS=[[0,-13.5],[0.2,-3],[0.85,15],[1,95]],SV_STEP=0.0175,SV_RES=10000; // −/+ 한 번 = 가운데 구간에서 약 10^0.5배 · 막대 눈금 수
const svLog=s=>{s=clamp(s,0,1);let i=1;while(i<SV_PTS.length-1&&s>SV_PTS[i][0])i++;const[a,la]=SV_PTS[i-1],[b,lb]=SV_PTS[i];return la+(lb-la)*(s-a)/(b-a);};
const logSv=l=>{let i=1;while(i<SV_PTS.length-1&&l>SV_PTS[i][1])i++;const[a,la]=SV_PTS[i-1],[b,lb]=SV_PTS[i];return clamp(a+(b-a)*(l-la)/(lb-la),0,1);};
const speedMyr=()=>Math.pow(10,svLog(V.sv));
const fmtRate=g=>g>0?fmtGyr(g):fmtYears(0); // 1년 미만 속도는 일·시간·분·초로
const speedText=()=>{if(V.auto)return _t[993]+fmtRate(V.autoSpd);const set=speedMyr()/1000,r=V.realRate,fresh=V.playing&&V.realT&&performance.now()-V.realT<400&&S.t<T_END;
  return _t[994]+fmtRate(set)+(fresh&&r!=null&&r<set*0.85?_t[995]+fmtRate(Math.max(r,0))+')':'');};
/* 자동 속도의 기본 원리: "사건이 많으면 느리게, 적으면 빠르게".
   최근 재생 약 2초 분량의 시뮬레이션 시간 동안 일어난 사건(중요도 가중, 팝업으로 켜 둔 종류만)을 세어
   로그 시간 1배(e배)당 사건 밀도 ρ를 구하고, 속도(우주 나이 대비) ∝ ρ^-0.6 으로 정함 → 사건이 4배 몰리면 약 2.3배 느려짐.
   (완전 반비례로 하면 은하 시대 내내 거의 멈추므로 0.6제곱으로 완화) 다시 보기에서는 앞으로 올 사건도 미리 봄.
   세 방식은 같은 곡선에 배율(AUTO_K)만 곱하므로 같은 순간에는 항상 이벤트에 집중 < 기본 < 가벼운 확인. 단위: Gyr/초 */
const AUTO_K=[0.4,1,2.5],AUTO_RHO0=40,AUTO_NAME=[_t[996],_t[997],_t[998]];
function evW(e){if(e.minor||!V.cats[e.cat]||(e.cat==='civ'&&!V.showCiv))return 0;return e.cat==='cosmo'?3:(e.pri>=4?1.5:e.pri>=3?1:e.pri>=2?0.4:0)*EV_NORM;}
function evDensity(t0,t1){const L=S.log;if(!L.length||t1<=t0)return 0;let lo=0,hi=L.length;while(lo<hi){const m=(lo+hi)>>1;if(L[m].t<t0)lo=m+1;else hi=m;}
  let w=0,n=0;for(let i=lo;i<L.length&&L[i].t<=t1&&n<5000;i++,n++)w+=evW(L[i]);return w/(t1-t0);}
function autoSpeed(dt){
  const m=V.autoMode==null?1:V.autoMode,K=AUTO_K[m],t=VT(),tb=Math.max(t,COS.tRec*0.5);
  const vmax=tb*5*K,vmin=tb*0.04*K;
  let cur=V.autoSpd>0&&isFinite(V.autoSpd)?clamp(V.autoSpd,vmin,vmax):vmax*0.2;
  const W=clamp(cur*2,t*0.03,t*0.3);
  let dens=evDensity(t-W,t);if(V.replay)dens=Math.max(dens,evDensity(t,t+W));
  const rho=dens*t;let v=rho>0?clamp(tb*K*Math.pow(rho/AUTO_RHO0,-0.6),vmin,vmax):vmax;
  // 예정된 우주론적 사건 직전에는 미리 감속해 건너뛰지 않음
  let tn=null;
  if(!V.replay&&S.cosmic&&S.cosmicIdx<S.cosmic.length)tn=S.cosmic[S.cosmicIdx].t;
  if(V.replay){const L=S.log;let lo=0,hi=L.length;while(lo<hi){const k=(lo+hi)>>1;if(L[k].t<=t)lo=k+1;else hi=k;}
    for(let i=lo;i<L.length&&i<lo+400;i++){if(L[i].cat==='cosmo'){tn=L[i].t;break;}}}
  if(tn!=null&&tn>t&&tn>COS.tRec*0.5)v=Math.min(v,Math.max((tn-t)/0.6,t*0.03)*K);
  // 부드럽게 변화: 사건이 몰리면 빠르게 감속, 조용해지면 천천히 가속
  const tau=v<cur?0.15:0.8;
  return Math.exp(Math.log(cur)+(Math.log(v)-Math.log(cur))*(1-Math.exp(-(dt||0.016)/tau)));
}
// 빅뱅 직후(재결합 전) 로그 시간: 예정된 사건이 많은 10배 구간일수록 천천히. 기본 방식 총 소요 1초 전 약 4.5초, 1초~재결합 약 3초
function earlyDps(t,sub1){const C=S.cosmic||[],s1=1/3.156e16,tp=1e-44/3.156e16,tE=Math.min(COS.tRec,0.002);
  let N=0,n=0;for(const e of C){if(sub1?e.t<s1:(e.t>=s1&&e.t<tE))N++;if(e.t>t&&e.t<=t*10)n++;}
  const D=sub1?44:Math.max(1,Math.log10(tE/s1)),base=(D+0.6*N)/(sub1?4.5:3);
  return base/(1+0.6*n)*[0.5,1,2][V.autoMode==null?1:V.autoMode];}
let EV_NORM=0.25; // 은하 수에 비례해 늘어난 사건 수를 보정 → 예전(90 Mpc)과 같은 자동 속도 · startUniverse에서 다시 계산
function properLen(mpc){if(mpc>=1e3)return sci(mpc/1e3,3)+' Gpc';if(mpc>=1)return(+mpc.toPrecision(3))+' Mpc';if(mpc>=1e-3)return(+(mpc*1e3).toPrecision(3))+' kpc';const m=mpc*3.0857e22;if(m>=9.46e15)return sci(m/9.4607e15,3)+_t[999];if(m>=1.496e11)return sci(m/1.496e11,3)+' AU';if(m>=1e3)return sci(m/1e3,3)+' km';return sci(m,3)+' m';}
function boundTxt(F){const B2=2*regR(),a=F.a||S.a,D=B2*a,v=Math.abs(F.H||S.H)*D/2/306.6;
  return _t[1000]+Math.round(B2).toLocaleString('en-US')+_t[1001]+properLen(D)+_t[1002]+(F.contracting?_t[1003]:_t[1004])+_t[1005]+(v>=1?cMul(sci(v,2)):v>=0.01?cPct((v*100).toPrecision(2)):Math.round(v*299792).toLocaleString('ko-KR')+' km/s')+')';}
function countEvents(list){for(const e of list){if(e.w2)continue;V.evRate+=e.cat==='cosmo'?3:e.minor?0:(e.pri>=4?1.5:e.pri>=3?1:e.pri>=2?0.4:0)*EV_NORM;}}
const VT=()=>V.replay?V.replay.t:S.t;

/* ---------- 기록 (되감기용) ---------- */
let SNAP=[],lastRec=-1e9,recMs=0;const MAX_SNAP=100,REC_MS=320;
function record(now,force){
  if(!force&&(now-lastRec<Math.max(REC_MS,recMs*25)))return; /* 느린 기기에서는 덜 자주 남김 */
  if(SNAP.length&&SNAP[SNAP.length-1].t>=S.t)return;
  lastRec=now;const r0=performance.now();SNAP.push(captureFrame(true));recMs=performance.now()-r0;
  if(SNAP.length>MAX_SNAP){const cut=Math.floor(SNAP.length*0.66);const old=SNAP.slice(0,cut).filter((_,i)=>i%2===0);SNAP=old.concat(SNAP.slice(cut));}
}
function snapIdx(t){let lo=0,hi=SNAP.length-1;if(!SNAP.length||t<SNAP[0].t)return -1;while(hi>lo){const m=(lo+hi+1)>>1;if(SNAP[m].t<=t)lo=m;else hi=m-1;}return lo;}
let liveBuf=null,interpBuf=null;
const viewFrame=()=>outAttach(viewFrame0());
function viewFrame0(){
  if(!V.replay){liveBuf=captureFrame(false,liveBuf);return liveBuf;}
  if(!SNAP.length){V.replay=null;syncLiveBtn();liveBuf=captureFrame(false,liveBuf);return liveBuf;}
  const t=V.replay.t;let i=snapIdx(t);if(i<0)i=0;const A=SNAP[i];const B=SNAP[i+1];
  const F=Object.assign({},A);
  if(B&&B.t>A.t){const q=clamp((t-A.t)/(B.t-A.t),0,1);if(!interpBuf||interpBuf.length<A.gf.length)interpBuf=new Float32Array(A.gf.length+2000);
    interpBuf.set(A.gf.subarray(0,A.ng*GF));const mb=refMap(B);
    for(let k=0;k<A.ng;k++){const j=mb.get(A.gl[k]);if(j==null)continue;const o=k*GF,p=j*GF;
      interpBuf[o]=A.gf[o]+wrap(B.gf[p]-A.gf[o])*q;interpBuf[o+1]=A.gf[o+1]+wrap(B.gf[p+1]-A.gf[o+1])*q;
      let dp=B.gf[p+5]-A.gf[o+5];dp-=TAU*Math.round(dp/TAU);interpBuf[o+5]=A.gf[o+5]+dp*q;interpBuf[o+2]=lerp(A.gf[o+2],B.gf[p+2],q);}
    F.gf=interpBuf;F.xHI=lerp(A.xHI,B.xHI,q);}
  F.t=t;F.lna=COS.lnaOfT(t);F.a=Math.exp(Math.min(F.lna,700));F.z=1/F.a-1;F.H=COS.HofT(t);F.Tc=photonT(F.lna,LAW.me);F.D=COS.DofT(t);
  return F;
}
let FR=null;

/* ---------- 좌표 ---------- */
const K=()=>V.mode==='proper'?V.scale*FR.a:V.scale;
/* 공동 좌표의 끝: 지름 10,000 Mpc (닫힌 우주에서는 우주 자체의 크기까지만). 처음 화면은 그 전체. 우리은하 둘레는 본 계산이, 그 밖은 outer.js(은하 300만 개)와 바깥의 세계(W2: 별과 사건)가 맡음 */
const FAR_R=5000,regR=()=>LAW.k>0&&COS.Rc>0?clamp(1.5*COS.Rc,BOX/2,FAR_R):FAR_R;
const fitScale=R=>{const m=Math.min(W,H-130)/(2*R)*0.96;return V.mode==='proper'?m/(FR?FR.a:S.a):m;},minScale=()=>fitScale(regR()),homeScale=()=>fitScale(regR()),localScale=()=>fitScale(BOX/2);
const AU_MPC=4.848e-12,V_sub=[0,0]; // 항성계 규모로 확대했을 때 화면 중심의 미세 이동 (AU)
function sysStarOf(o){if(!o)return null;if(o.kind==='planet'||o.kind==='civ')return o.star;if(o.kind==='gal'||o.kind==='smbh'||o.kind==='neb'||o.kind==='rel'||o.kind==='god'||o.kind==='wh'||o.kind==='wm'||o.kind==='cs')return null;return o;}
function inFrame(s){if(!s||s.dead||!FR)return false;const i=idxIn(FR.sl,FR.ns,s);return i>=0&&FR.sg[i]>=0;}
function sysStar(){const s=sysStarOf(V.follow||(V.anim&&V.anim.o));return inFrame(s)?s:null;}
const pxAU=()=>K()*AU_MPC/FR.a;
const scaleForPxAU=p=>V.mode==='proper'?p/AU_MPC:p*FR.a/AU_MPC;
function sysOn(){if(!FR)return null;const s=sysStar();return s&&pxAU()>0.03?s:null;}
function maxScale(){const a=FR?FR.a:S.a;{const st=FR&&sysStar();if(st){const m=Math.min(W,H),pl=genPlanets(st),P=st.kind==='star'?starProps(st,FR.t):null;let q=4000;if(pl)for(const p of pl){const a=planetInfo(st,p,FR.t).a;if(a>0)q=Math.max(q,m*5/a);}if(P&&P.R>0)q=Math.max(q,0.36*m/(P.R*0.00465));return scaleForPxAU(Math.min(q,4e6));}} /* 가장 안쪽 행성과 별의 표면까지 다가갈 수 있음 */
  if(LS.inn)return W*1e6*(V.mode==='proper'?1:a); /* 은하 안에서는 화면 너비 1 pc까지: 별 하나하나가 갈라져 보임 */
  return V.mode==='proper'?4e5:4e5*Math.max(a,0.05);}
function strH(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0)/4294967296;}
function planetXY(st,p){const pi=planetInfo(st,p,FR.t),w=TAU/(4+6*Math.sqrt(Math.max(pi.per,1e-3))),ph=strH(p.name)*TAU+performance.now()/1000*w;return[Math.cos(ph)*pi.a,Math.sin(ph)*pi.a,pi];}
function clampCam(){const dx=V.cx-BOX/2,dy=V.cy-BOX/2,r=Math.hypot(dx,dy),R=regR();if(r>R){V.cx=BOX/2+dx/r*R;V.cy=BOX/2+dy/r*R;}}
const outCore=()=>Math.hypot(V.cx-BOX/2,V.cy-BOX/2)>BOX/2; /* 은하를 계산하는 가운데의 바깥: 거미줄의 한 칸이 1.25 Mpc이므로 그보다 가까이 가지는 않음 */
function clampZoom(){if(!isFinite(V.scale)||V.scale<=0)V.scale=minScale();if(!isFinite(V.cx)||!isFinite(V.cy)){V.cx=BOX/2;V.cy=BOX/2;V.follow=null;V.anim=null;}if(!V.anim)V.scale=clamp(V.scale,minScale(),outCore()&&!LS.inn&&!sysStar()?Math.max(minScale(),Math.min(maxScale(),K()>0?(OX.O?4e5:6)*V.scale/K():6)):maxScale());if(!sysOn()){V_sub[0]=0;V_sub[1]=0;}}
function toS(x,y){const k=K();return[W/2+V.ox+wrap(x-V.cx)*k,H/2+V.oy+wrap(y-V.cy)*k];}
const gR=(F,i)=>F.gf[i*GF+2]*1e-3/F.a*K();
function goff(F,i,r,th){const o=i*GF,inc=F.gf[o+6],pa=F.gf[o+7];const c=Math.cos(th)*r,s=Math.sin(th)*r*inc,cp=Math.cos(pa),sp=Math.sin(pa),k=1e-3/F.a;return[F.gf[o]+(c*cp-s*sp)*k,F.gf[o+1]+(c*sp+s*cp)*k];}
function viewOff(){const el=!momEl.hidden?momEl:!info.hidden?info:!panel.hidden?panel:null;if(!el)return[0,0];if(W<=700){const top=H-148-el.offsetHeight;return[0,Math.max(top,140)/2-H/2+20];}return[-(el.offsetWidth+12)/2,0];}
function stepOff(){const [tx,ty]=viewOff();V.ox+=(tx-V.ox)*0.18;V.oy+=(ty-V.oy)*0.18;}

function resize(){
  DPR=Math.min(2,window.devicePixelRatio||1);W=window.innerWidth;H=window.innerHeight;
  cv.width=W*DPR;cv.height=H*DPR;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);
  const r=tl.getBoundingClientRect();tl.width=r.width*DPR;tl.height=r.height*DPR;
  if(!V.fitted){FR=FR||viewFrame();V.scale=homeScale();V.fitted=true;}clampZoom();
}
window.addEventListener('resize',resize);

/* ---------- 색 ---------- */
function bb(T){T=clamp(T,1000,40000)/100;let r,g,b;
  if(T<=66){r=255;g=99.47*Math.log(T)-161.12;b=T<=19?0:138.52*Math.log(T-10)-305.04;}else{r=329.7*Math.pow(T-60,-0.1332);g=288.12*Math.pow(T-60,-0.0755);b=255;}
  return[clamp(r,0,255)|0,clamp(g,0,255)|0,clamp(b,0,255)|0];}
const bbCache=new Map();
function bbStr(T){if(T<700)return'rgb(120,40,30)';const k=Math.round(Math.log(Math.max(T,1000))*40);let v=bbCache.get(k);if(!v){const c=bb(Math.exp(k/40));v='rgb('+c[0]+','+c[1]+','+c[2]+')';bbCache.set(k,v);}return v;}
function sprite(r,g,b,hard){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const gr=x.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,`rgba(${r},${g},${b},1)`);gr.addColorStop(hard?0.25:0.12,`rgba(${r},${g},${b},${hard?0.85:0.55})`);gr.addColorStop(0.45,`rgba(${r},${g},${b},0.14)`);gr.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=gr;x.fillRect(0,0,64,64);return c;}
const GALCOL=[];for(let i=0;i<9;i++){const p=i/8;GALCOL.push([lerp(255,140,p)|0,lerp(170,185,p)|0,lerp(105,255,p)|0]);}
const GSPR=GALCOL.map(c=>sprite(c[0],c[1],c[2]));const DOT_N=12,DOTB=[];for(let i=0;i<GALCOL.length*DOT_N;i++)DOTB.push([]);const DOT_AL=[...Array(DOT_N)].map((_,j)=>0.85*Math.pow(1-j/DOT_N,1.15)),dotBk=b=>Math.min(DOT_N-1,Math.max(0,Math.round((1-b)*DOT_N)));
const SPR_PINK=sprite(255,95,150),SPR_GC=sprite(255,225,170,true),SPR_QSO=sprite(200,225,255,true);
function colIdx(Ms,sfr,fl){if(!(fl&1))return 4;const ss=sfr*1e9/Math.max(Ms,1);return Math.round(clamp((Math.log10(ss+1e-4)+2)/2.3,0,1)*8);}

/* ---------- 그림 작업자: 은하 그림과 거미줄 지도를 다른 스레드에서 계산해 화면이 끊기지 않게 함 ---------- */
const GW=(()=>{let w=null,dead=false,cur=null,J=null;
  const boot=()=>{if(w||dead)return;try{const u=URL.createObjectURL(new Blob([wsrc('gxSrc')+'\nonmessage=e=>{const r=GX.run(e.data),t=[];for(const q of r.L||[r])for(const k in q)if(q[k]&&q[k].buffer)t.push(q[k].buffer);postMessage(r,t);};'],{type:'text/javascript'}));w=new Worker(u);
      w.onmessage=e=>{const c=cur;cur=null;if(c)c.cb(e.data);};w.onerror=e=>{if(e&&e.preventDefault)e.preventDefault();w=null;dead=true;const c=cur;cur=null;if(c&&c.no)c.no();};}catch(e){dead=true;}};
  return{get idle(){return !cur&&!J;},get dead(){return dead;},
    send(m,cb,no,tr){boot();if(dead){if(m.k==='gal'){J={j:GX.job(m.o,Math.min(m.N,192),m.cu,m.cv,m.hw,m.ex,m.iq,m.rot),cb};}else if(m.k==='set'){J={L:m.L.slice(),out:[],cb};}else if(m.k==='surf')J={s:GX.surfNew(m.o,m.w>>1,m.h>>1),cb};else cb(GX.run(m.k==='neb3'||m.k==='lens'?Object.assign({},m,{w:m.w/3|0,h:m.h/3|0,G:44}):m.k==='turb'?Object.assign({},m,{N:m.N>>1}):m));return;}cur={cb,no};w.postMessage(m,tr||[]);},
    /* 작업자를 못 쓰는 환경: 한 프레임에 몇 밀리초씩만 나눠서 계산 */
    tick(){if(!J)return;const q=J;if(q.s){const t0=performance.now();while(q.s.row<q.s.h&&performance.now()-t0<5)GX.surfRows(q.s,q.s.row+1);if(q.s.row>=q.s.h){J=null;delete q.s.f;q.cb(q.s);}return;}if(q.L){if(q.L.length){const m=q.L.shift();q.out.push(m.neb?{im:GX.neb(m.neb,m.N,m.seed),N:m.N}:GX.make(m.o,m.N>>1));return;}J=null;q.cb({L:q.out});return;}if(GX.rows(q.j,4)){J=null;q.cb(GX.finish(q.j));}}};
})();
const gxCv=(im,N)=>{const c=document.createElement('canvas');c.width=c.height=N;c.getContext('2d').putImageData(new ImageData(im,N,N),0,0);return c;};
/* 둥근 빛: 타원은하와 팽대부 (세르시크 분포 I ∝ exp(−b((r/Re)^(1/n)−1)), 반지름 6 Re까지) · 암흑물질 헤일로 */
function radial(N,f){const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),I=x.createImageData(N,N),d=I.data;for(let j=0,o=0;j<N;j++)for(let i=0;i<N;i++,o+=4){const q=f(Math.hypot(i+0.5-N/2,j+0.5-N/2)/(N/2));d[o]=255*q[0];d[o+1]=255*q[1];d[o+2]=255*q[2];d[o+3]=255;}x.putImageData(I,0,0);return c;}
const sersic=(n,B,cg,cb)=>{const b=2*n-1/3,n0=Math.exp(-b*(Math.pow(0.04,1/n)-1)),nb=Math.asinh(B);return radial(256,q=>{const r=q*6,L=Math.exp(-b*(Math.pow(r*r+0.0016,0.5/n)-1))/n0,w=clamp((1-q)*2,0,1),v=Math.min(1,Math.asinh(B*L)/nb)*w*w*(3-2*w);return[v,v*(cg-0.05*q),v*(cb-0.10*q)];});};
const SPR_E=sersic(4,420,0.86,0.67),SPR_DE=sersic(1.4,24,0.87,0.72),SPR_B=sersic(2.4,60,0.86,0.66);
const SPR_HALO=radial(128,q=>{const x=q*8,w=clamp((1-q)*1.6,0,1),v=Math.log(1+3.2/(0.15+x*x))/Math.log(1+3.2/0.15)*w*w*(3-2*w);return[v*0.42,v*0.34,v*0.86];});
/* 작은 은하용 공용 그림 13가지와 성운 그림 (시작할 때 한 번 만듦) */
const GSET=(()=>{const L=[],D=(sf,arms,bar,seed)=>L.push({N:96,o:{seed,morph:'disk',arms,pitch:0.32,spin:1,bar,bt:0.2,sf,dust:0.5}});for(const sf of [0.25,0.6,1]){D(sf,2,false,11);D(sf,2,true,12);D(sf,3,false,13);}
  L.push({N:96,o:{seed:5,morph:'S0',arms:2,pitch:0.3,spin:1,bar:false,bt:0.4,sf:0,dust:0.2}});for(const sf of [0.5,1])L.push({N:96,o:{seed:7,morph:'irr',arms:2,pitch:0.4,spin:1,bar:false,bt:0,sf,dust:0.3}});L.push({N:96,o:{seed:9,morph:'pec',arms:2,pitch:0.4,spin:1,bar:false,bt:0.1,sf:0.9,dust:0.8}});
  for(const k of ['hii','pn','snr','oc','gc'])for(let s=1;s<=3;s++)L.push({neb:k,N:k==='hii'||k==='snr'?128:72,seed:s});
  let S=null,ask=false;return{L,get(){if(!S&&!ask&&GW.idle){ask=true;GW.send({k:'set',L},r=>{S=r.L.map(q=>gxCv(q.im,q.N));},()=>{ask=false;});}return S;}};})();
const NEBI={hii:13,pn:16,snr:19,oc:22,gc:25};
/* 은하마다 필요한 크기만큼만 그림을 만들고, 새 그림이 오면 부드럽게 바꿔 끼움 */
const GXC=new Map();let gxWant=null,gxN=0;
/* 젊은 별빛의 비중: 비별형성률 sSFR(Gyr⁻¹)의 로그에 비례. 먼지: 원반의 금속 표면 밀도에 비례 (우리은하 = 0.9) */
const gxSf=(F,i)=>{const o=i*GF,f=F.gf,v=clamp(0.62+0.55*(Math.log10(f[o+11]*1e9/Math.max(f[o+9],1)+1e-5)+1.4),0,1.15);return F.gi[i*4+1]&2?Math.min(v,0.12):v;};
const gxDu=(F,i)=>{const o=i*GF,f=F.gf;return clamp(0.9*Math.sqrt(Math.max(0,f[o+13]*f[o+14])/(f[o+3]*f[o+3])/1.54e9),0,1.4);};
function gxAsk(p,m,cb,no,tr,pre){if(!gxWant||p>gxWant.p)gxWant={p,m,cb,no,tr,pre};} /* pre: 실제로 보낼 때가 되어서야 부탁의 내용을 만듦 (큰 배열) */
/* 화면에 그릴 모양: 대마젤란은하와 아주 가벼운 원반은 마젤란형 (치우친 막대와 얼룩진 별 형성) */
const gxMo=(F,i)=>{const mo=MORPH_OF[F.gi[i*4]];return mo==='dIrr'||mo==='disk'&&(F.gl[i]===S.lmc||F.gf[i*GF+9]<5e8)?'irr':mo;};
function gxTex(F,i,rs,need,now){const g=F.gl[i],q=i*4,m=gxMo(F,i),bar=!!(F.gi[q+1]&16),sf=gxSf(F,i),du=gxDu(F,i);let c=GXC.get(g.id);if(!c)GXC.set(g.id,c={id:g.id});c.used=gxN;
  const N=need<170?128:need<400?256:512,T=c.T,same=T&&T.m===m&&T.bar===bar&&T.v===F.gi[q+3]&&Math.abs(T.sf-sf)<0.16&&Math.abs(T.du-du)<0.3;
  if(!same||T.N<N){const o={seed:g.vseed,morph:m,arms:g.arms,pitch:g.pitch,spin:g.spin,bar,bt:F.gf[i*GF+15],sf,dust:du,real:1},v=F.gi[q+3];
    gxAsk((T?same?1:2:6)*Math.min(rs,900),{k:'gal',o,N},r=>{c.P=c.T;c.T={E:gxCv(r.im,r.N),D:gxCv(r.ds,r.N),N,m,bar,v,sf,du,o,wm:r.wm||null,kn:r.kn||null,t0:performance.now()};c.Z=null;});}
  return c;}
/* 화면 밖으로 크게 넘치는 그림은 보이는 부분만 잘라 그림 (일부 기기에서 거대한 그림 확대가 화면을 멈추게 하는 문제 방지) */
function blit(cv,x0,y0,w,vx,vy,vr,X=ctx){if(w<1500){X.drawImage(cv,x0,y0,w,w);return;}const N=cv.width,a=Math.max(x0,vx-vr),b=Math.max(y0,vy-vr),c=Math.min(x0+w,vx+vr),e=Math.min(y0+w,vy+vr);if(c<=a||e<=b)return;const k=N/w;X.drawImage(cv,(a-x0)*k,(b-y0)*k,(c-a)*k,(e-b)*k,a,b,c-a,e-b);}
const gxEx=s=>clamp(Math.pow(s/110,-0.55),0.28,1);
/* 아주 크게 확대: 보이는 부분만 더 촘촘한 그림으로 (별과 성운이 낱낱이 드러남). 먼저 빠른 그림, 화면이 멈춰 있으면 더 촘촘한 그림.
   s = 1 Rd의 화면 크기, (ux,uy) = 화면 가운데의 자리 (긴지름 방향 기준), vr = 화면 반지름 */
function gxZoom(c,o,s,iq,rot,ux,uy,vr,al,ex,now){const Z=c.Z,vh=vr/s,px=ux/s,py=uy/s; /* 화면에서 잰 자리 (Rd) */
  let ok=false;if(Z&&Z.iq===iq){const dr=Math.abs(rot-Z.rot);ok=Math.max(Math.abs(px-Z.px),Math.abs(py-Z.py))+vh*(1+dr/iq*2)<Z.hw*1.02&&Z.hw/vh<4;}
  if(!(V.playing&&now-(c.zT||0)<900)){const first=!ok||Z.hw/vh>1.9,ms=GW.ms||0,fine=!first&&(!Z.fine||Z.rot!==rot)&&!GW.dead&&!V.playing&&now-Z.t0>350&&ms<1600;
    if(first||fine){const hw=vh*(fine?1.14:1.4),N=GW.dead?192:fine?ms<700?1024:768:512;gxAsk(5e3,{k:'gal',o,N,cu:px,cv:py/iq,hw,ex,iq,rot},r=>{const t=performance.now();if(!fine)GW.ms=r.ms||0;c.Y=c.Z;c.Z={E:gxCv(r.im,r.N),px,py,hw,fine,iq,rot,t0:t};c.zT=t;});}}
  if(!ok)return 0;
  const z=clamp((now-Z.t0)/350,0,1),put=(Q,a)=>{ctx.save();ctx.globalAlpha=a;if(Q.rot!==rot){ctx.scale(1,iq);ctx.rotate(rot-Q.rot);ctx.scale(1,1/iq);}blit(Q.E,(Q.px-Q.hw)*s,(Q.py-Q.hw)*s,2*Q.hw*s,ux,uy,vr*(1+Math.abs(rot-Q.rot)/iq*2));ctx.restore();};
  if(z<1&&c.Y)put(c.Y,al*(1-z));else if(z>=1)c.Y=null;put(Z,al*z);return c.Y?1:z;}
/* 화면의 반이 0.05 R_d보다 좁아지면 은하 그림은 그 자리의 고른 빛으로 바뀜 (0 → 1) */
const gxFlat=vh=>clamp(Math.log(0.05/vh)/1.6,0,1);
function gxLo(c){if(!c._lo){const n=c._n=Math.min(64,c.width),q=document.createElement('canvas');q.width=q.height=n;const x=q.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(c,0,0,n,n);c._lo=x.getImageData(0,0,n,n).data;}return c._lo;}
/* L: [그림, 자리 u, v (−1~1), 진하기] 여럿의 그 자리 밝기를 더해 화면 전체에 고르게 */
function gxGlow(L,sx,sy,pa,k){const C=[0,0,0];for(const [c,u,v,al] of L){const D=gxLo(c),n=c._n,x=(u+1)*n/2-0.5,y=(v+1)*n/2-0.5,i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=n-1||j>=n-1)continue;const p=x-i,q=y-j,o=(j*n+i)*4;for(let b=0;b<3;b++)C[b]+=al*((D[o+b]*(1-p)+D[o+4+b]*p)*(1-q)+(D[o+4*n+b]*(1-p)+D[o+4*n+4+b]*p)*q);}
  ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalAlpha=1;ctx.fillStyle='rgb('+C.map(x=>Math.min(255,x*k)|0).join(',')+')';ctx.fillRect(0,0,W,H);ctx.restore();}
function drawGal(F,i,sx,sy,rs,now){
  const g=F.gl[i],o=i*GF,f=F.gf,mo=gxMo(F,i),fl=F.gi[i*4+1];if(!(f[o+9]>0))return;
  const lt=clamp(f[o+20],0,1)*(fl&256?0.3:1),kk=1e-3/F.a*K()*(fl&256?2.2:1),pa=f[o+7],cp=Math.cos(pa),sp=Math.sin(pa),dx=W/2-sx,dy=H/2-sy,ux=dx*cp+dy*sp,uy=-dx*sp+dy*cp,vr=Math.hypot(W,H)/2;
  ctx.save();ctx.translate(sx,sy);ctx.rotate(pa);ctx.globalCompositeOperation='lighter';ctx.imageSmoothingQuality='high';
  if(mo==='E'||mo==='dE'){const s=f[o+4]*kk,R=s*6,q=f[o+8],ex=gxEx(s);let zz=0;ctx.scale(1,q);
    if(s>150){let c=GXC.get(g.id);if(!c)GXC.set(g.id,c={id:g.id});c.used=gxN;ctx.scale(1,1/q);const fl2=gxFlat(vr/s);if(fl2>0)gxGlow([[mo==='E'?SPR_E:SPR_DE,ux/R,uy/q/R,lt*(mo==='E'?1:0.8)*ex]],sx,sy,pa,fl2*(1-0.7*LS.res(g)));if(fl2>=1){ctx.restore();return;}zz=gxZoom(c,{seed:g.vseed,morph:'E',real:1},s,q,0,ux,uy,vr,lt*(mo==='E'?1:0.8)*(1-fl2)*(1-0.55*LS.res(g)),ex,now);ctx.scale(1,q);if(zz>=1){ctx.restore();return;}}
    ctx.globalAlpha=lt*(mo==='E'?1:0.8)*ex*(1-zz);blit(mo==='E'?SPR_E:SPR_DE,-R,-R,2*R,ux,uy/q,vr/q);ctx.restore();return;}
  const s=f[o+3]*kk,bt=f[o+15],inc=Math.max(f[o+6],0.1),hs=GX.RM*s,rot=f[o+5],cr=Math.cos(rot),sr=Math.sin(rot),wy=uy/inc,vx=ux*cr+wy*sr,vy=-ux*sr+wy*cr,vi=vr/inc,S=GSET.get();
  const irr=mo==='irr',ex=gxEx(s),fl2=gxFlat(vr/s);
  if(fl2>0){const T=(GXC.get(g.id)||{}).T;if(T){const rb=s*(0.22+1.1*bt)*6,q=Math.sqrt(0.36+0.64*inc*inc),L=[[T.E,vx/hs,vy/hs,lt*ex]];if(!irr)L.push([SPR_B,ux/rb,uy/q/rb,lt*ex*clamp(0.18+1.1*bt,0,0.9)]);gxGlow(L,sx,sy,pa,fl2*(1-0.7*LS.res(g)));if(fl2>=1){GXC.get(g.id).used=gxN;ctx.restore();return;}}}
  if(!irr){const rb=s*(0.22+1.1*bt)*6,q=Math.sqrt(0.36+0.64*inc*inc);ctx.save();ctx.scale(1,q);ctx.globalAlpha=lt*ex*clamp(0.18+1.1*bt,0,0.9);blit(SPR_B,-rb,-rb,2*rb,ux,uy/q,vr/q);ctx.restore();}
  ctx.scale(1,inc);const need=2*hs*DPR,c=need>(S?64:0)?gxTex(F,i,rs,need,now):null,T=c&&c.T;
  if(!T){ /* 아직 전용 그림이 없으면 공용 그림 */
    if(S){const sf=gxSf(F,i),k=mo==='disk'?(sf<0.42?0:sf<0.8?3:6)+(fl&16?1:g.arms>2?2:0):mo==='S0'?9:irr?(sf<0.75?10:11):12;ctx.rotate(rot);if(mo==='disk'&&g.spin<0)ctx.scale(1,-1);ctx.globalAlpha=lt;blit(S[k],-hs,-hs,2*hs,vx,vy,vi);}
    else{ctx.globalAlpha=0.5*lt;ctx.drawImage(GSPR[3],-hs*0.7,-hs*0.7,1.4*hs,1.4*hs);}
    ctx.restore();return;}
  if(inc<0.8&&!irr&&T.du>0.08&&rs>24){ /* 기울어진 원반: 우리 쪽 절반의 먼지가 팽대부 앞을 가림 */
    ctx.save();ctx.beginPath();ctx.rect(-hs,g.vseed&1?0:-hs,2*hs,hs);ctx.clip();ctx.rotate(rot);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=clamp((0.85-inc)*2.2,0,1);blit(T.D,-hs,-hs,2*hs,vx,vy,vi);ctx.restore();ctx.globalCompositeOperation='lighter';}
  let al=lt*ex*(1-fl2)*(1-0.55*LS.res(g));if(need/T.N>2.4&&T.N>=256&&vr/s<GX.RM){ctx.scale(1,1/inc);const z=gxZoom(c,T.o,s,inc,rot,ux,uy,vr,al,ex,now);ctx.scale(1,inc);if(z>=1){ctx.restore();return;}al*=1-z;}else if(c.Z&&need/T.N<2)c.Z=c.Y=null;
  ctx.rotate(rot);const q=clamp((now-T.t0)/400,0,1);
  if(q<1&&c.P){ctx.globalAlpha=al*(1-q);blit(c.P.E,-hs,-hs,2*hs,vx,vy,vi);}else c.P=null;
  ctx.globalAlpha=al*(c.P||T.N>128?q||0.01:1);blit(T.E,-hs,-hs,2*hs,vx,vy,vi);ctx.restore();
}
/* 프레임 끝: 가장 급한 그림 하나를 작업자에게 맡기고, 오래 안 쓴 그림은 버림 */
function gxTick(){GW.tick();if(OGL)OGL.tick();const q=gxWant;gxWant=null;if(q&&GW.idle){if(q.pre)q.pre();GW.send(q.m,q.cb,q.no,q.tr);}
  if(++gxN%120===0){let n=0;for(const c of GXC.values())n+=(c.T?c.T.N*c.T.N*2:0)+(c.Z?6e5:0);if(n>(W<800?5e6:1.2e7)||GXC.size>400)for(const [k,c] of GXC)if(gxN-c.used>240)GXC.delete(k);}}
/* ---------- 별과 행성의 표면 창고: 작은 지도를 먼저 쓰고, 큰 지도가 다 되면 바꿔 끼움 ----------
   지도와 공은 그래픽 칩(orb.js)이 계산함. 그래픽 칩을 쓸 수 없으면 예전처럼 작업자(gx.js)가 지도를 만들고 CPU가 공을 그림 */
const OGL=typeof ORBGL==='undefined'?null:ORBGL;
const SURF=(()=>{const M=new Map();
  if(OGL)OGL.lost=()=>{for(const [k,e] of M)if(e.t&&e.t.gl)M.delete(k);};
  const mem=x=>x.t&&x.t.gl?x.t.w*x.t.h*5.4*(1+!!x.t.B+!!x.t.E):0,drop=k=>{const x=M.get(k);if(x&&x.t&&x.t.gl)OGL.free(x.t);M.delete(k);}; /* 그래픽 메모리가 넘치지 않게 오래 안 쓴 지도부터 버림 */
  const get=(o,w,p)=>{w=w||512;const G=OGL&&OGL.init(),key=JSON.stringify(o),now=performance.now();let e=M.get(key);
    if(!e){M.set(key,e={t:G?OGL.quick(o):null,w:0});if(M.size>(W<800?14:30)){let k0=null,b=Infinity;for(const [k,x] of M)if(x!==e&&x.used<b){b=x.used;k0=k;}drop(k0);}if(G){let n=0;for(const x of M.values())n+=mem(x);while(n>(W<800?1e8:1.8e8)){let k0=null,b=now-1500;for(const [k,x] of M)if(x.used<b&&mem(x)>4e6){b=x.used;k0=k;}if(k0==null)break;n-=mem(M.get(k0));drop(k0);}}}
    e.used=now;if(G){const q=w>512?2048:1024;if(!e.t||!e.t.gl){const t=OGL.quick(o);if(t){e.t=t;e.w=0;}}if(e.w<q)OGL.ask(key,o,q,p||(w>512?2.5e3:3e3),t=>{if(M.get(key)!==e||e.w>=t.w){OGL.free(t);return;}if(e.t&&e.t.gl)OGL.free(e.t);e.t=t;e.w=t.w;});if(!e.t)e.t=GX.surf(o,48,24);return e.t;}
    if(!e.t)e.t=GX.surf(o,48,24);if(e.w<w)gxAsk(p||(w>512?2.5e3:3e3),{k:'surf',o,w,h:w>>1},r=>{e.t=r;e.w=w;});return e.t;};
  return{get};})();
const ORBN=[16,24,32,48,64,96,128,192,256,384,512,640,768,1024],ORBC=new Map();
/* 공 하나 그리기. key = 그림을 다시 쓰기 위한 이름. 다시 계산하는 간격은 걸린 시간에 맞추고, 큰 공은 여러 프레임에 나눠 계산해 화면이 끊기지 않게 함 */
function drawOrb(X,key,x,y,R,T,o,cap){const want=R*2*GX.PAD*(o.dpr||DPR);
  if(T.gl){const n=Math.max(4,Math.min(Math.ceil(want),(cap||512)*1.5|0)),c=OGL.draw(T,n,o);if(c){const r=R*GX.PAD;X.drawImage(c,0,c.height-n,n,n,x-r,y-r,2*r,2*r);}if(c||!T.d)return;}
  let n=1024;for(const q of ORBN)if(q>=want*0.96){n=q;break;}n=Math.min(n,cap||512);let e=ORBC.get(key);const now=performance.now();
  if(!e){ORBC.set(key,e={n:0,c:null,q:null,im:null,t:0,T:null,ms:0,row:-1,o:null,nT:null});if(ORBC.size>40)for(const [k,v] of ORBC)if(v!==e&&now-v.t>4000)ORBC.delete(k);}
  if(e.n!==n){e.n=n;e.im=null;e.row=-1;e.T=null;}
  if(e.row<0&&(e.T!==T||now-e.t>Math.max(n>=512?50:n>=256?32:n>=128?20:0,e.ms*3))){e.row=0;e.o=Object.assign({},o);e.nT=T;e.w=0;if(!e.im)e.im=new ImageData(n,n);}
  if(e.row>=0){const t0=performance.now(),lim=e.c&&n>256?7:1e9,st=n>256?32:n;while(e.row<n&&performance.now()-t0<lim){GX.orb(e.im.data,n,e.nT,e.o,e.row,Math.min(n,e.row+st));e.row+=st;}e.w+=performance.now()-t0;
    if(e.row>=n){if(!e.c||e.c.width!==n){e.c=document.createElement('canvas');e.c.width=e.c.height=n;e.q=e.c.getContext('2d');}e.q.putImageData(e.im,0,0);e.t=now;e.T=e.nT;e.ms=e.w;e.row=-1;}}
  const r=R*GX.PAD;X.drawImage(e.c,x-r,y-r,2*r,2*r);}
/* 블랙홀 그리기: 휘어진 빛의 길은 작업자가 기울기마다 한 번만 계산하고, 화면에서는 도는 원반의 무늬만 다시 칠함.
   Rs = 그림자의 반지름(픽셀), o.disk = 원반의 밝기 0~1, o.inc = 원반의 기울기, o.T = 원반에서 가장 뜨거운 곳의 색온도 */
const HOLE=new Map();
function holeGet(inc,T,n){const key=inc+'|'+T+'|'+n;let e=HOLE.get(key);if(!e){HOLE.set(key,e={M:null,t:-1e9,ms:4,ask:false});if(HOLE.size>5)for(const k of HOLE.keys()){HOLE.delete(k);break;}}
  if(!e.M&&!e.ask)gxAsk(7e3,{k:'bh',n,inc,T},r=>{e.M=r;e.ask=false;const c=document.createElement('canvas');c.width=c.height=n;e.c=c;e.q=c.getContext('2d');e.im=e.q.createImageData(n,n);},()=>{e.ask=false;});return e;}
const holeN=(Rs,dpr)=>{const w=Rs*24/5.196*2*dpr;return GW.dead?200:w>330?480:w>150?256:128;};
function drawHole(X,x,y,Rs,time,o){o=o||{};const al=o.disk==null?1:o.disk,hw=Rs*24/5.196,now=performance.now(),dpr=o.dpr||DPR;X.save();X.globalCompositeOperation='source-over';X.globalAlpha=1;
  if(al>0.01){const g=X.createRadialGradient(x,y,Rs*0.6,x,y,hw*1.25);g.addColorStop(0,'rgba(255,170,90,'+0.20*al+')');g.addColorStop(0.3,'rgba(255,140,60,'+0.09*al+')');g.addColorStop(1,'rgba(255,110,40,0)');X.globalCompositeOperation='lighter';X.fillStyle=g;X.beginPath();X.arc(x,y,hw*1.25,0,TAU);X.fill();X.globalCompositeOperation='source-over';}
  X.fillStyle='#000';X.beginPath();X.arc(x,y,Rs,0,TAU);X.fill();
  if(al<0.98){X.globalCompositeOperation='lighter';X.globalAlpha=(1-al)*0.55;X.strokeStyle='rgb(214,226,255)';X.lineWidth=Math.max(0.7,Rs*0.035);X.beginPath();X.arc(x,y,Rs*1.005,0,TAU);X.stroke();X.globalCompositeOperation='source-over';} /* 원반이 없을 때: 뒤편 별빛이 그림자 둘레에 몰려 생기는 아주 가는 고리 */
  if(al>0.01){const e=holeGet(o.inc||1.33,o.T||4600,holeN(Rs,dpr));if(e.M){if(now-e.t>Math.max(32,e.ms*3.5)){const t0=performance.now();GX.bhPaint(e.M,e.im.data,time*18,o.ex||1.25);e.q.putImageData(e.im,0,0);e.t=now;e.ms=performance.now()-t0;}
      X.globalAlpha=al;X.imageSmoothingQuality='high';X.translate(x,y);if(o.rot)X.rotate(o.rot);X.drawImage(e.c,-hw,-hw,2*hw,2*hw);}}
  X.restore();}
/* 상대론적 제트: 우리 쪽으로 오는 줄기가 더 밝음 (도플러 증폭) */
function drawJet(X,x,y,Rs,L,ang,al,time){if(al<=0)return;X.save();X.globalCompositeOperation='lighter';X.translate(x,y);X.rotate(ang||0);for(const s of [-1,1]){const k=s<0?1:0.32;for(const [w,a] of [[1,0.16],[0.55,0.30],[0.22,0.62]]){const g=X.createLinearGradient(0,s*Rs*0.8,0,s*L);g.addColorStop(0,'rgba(226,236,255,'+a*al*k+')');g.addColorStop(0.18,'rgba(176,204,255,'+a*al*k*0.72+')');g.addColorStop(0.6,'rgba(120,150,255,'+a*al*k*0.24+')');g.addColorStop(1,'rgba(96,120,255,0)');X.fillStyle=g;X.beginPath();X.moveTo(-Rs*0.16*w,s*Rs*0.8);X.quadraticCurveTo(-Rs*0.45*w,s*L*0.3,-L*0.055*w,s*L);X.lineTo(L*0.055*w,s*L);X.quadraticCurveTo(Rs*0.45*w,s*L*0.3,Rs*0.16*w,s*Rs*0.8);X.fill();}
    for(let i=0;i<5;i++){const v=((time*0.09+i*0.2)%1),yy=s*(Rs+v*(L-Rs)),r=L*(0.012+0.030*v),g=X.createRadialGradient(0,yy,0,0,yy,r*1.8);g.addColorStop(0,'rgba(210,225,255,'+0.42*al*k*(1-v)*Math.min(1,v*8)+')');g.addColorStop(1,'rgba(130,160,255,0)');X.fillStyle=g;X.fillRect(-r*2,yy-r*2,4*r,4*r);}}X.restore();}
/* 행성의 겉모습: 종류, 온도, 나이, 생명, 대기를 붙잡는 힘으로 표면을 고름.
   대기: (탈출 속도)⁴ ÷ 받은 자외선이 크면 남음 (우주 해안선: Zahnle & Catling 2017). 식물 색: 항성의 색에 따라 달라짐 (Kiang 외 2007 가설) */
const ss01=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const plHash=p=>(strH(p.name)*1e6)|0;
function plLook(s,p,pi,t,civ){const ty=p.type,N=p.name,h=strH(N),seed=1+plHash(p)%9973,P=starProps(s,t),Ts=P.T||5000,Ry=SK.Ry,Tr=pi.T/Ry,Te=pi.Teq/Ry,age=t-s.tb,sub=p.tidal?1:0,rl=p.real,q5=v=>Math.round(v/5)*5,cc=civ?[255,Math.round(200+20*Math.sin((civ.hue||0)*0.0175)),Math.round(140+60*Math.sin((civ.hue||0)*0.0175+1))]:null;
  const ray=[Math.round(lerp(90,175,clamp((5300-Ts)/2600,0,1))),Math.round(lerp(150,178,clamp((5300-Ts)/2600,0,1))),Math.round(lerp(255,222,clamp((5300-Ts)/2600,0,1)))]; /* 붉은 별 아래의 하늘은 덜 푸름 */
  if(rl){
    if(N===_t[396])return{o:{k:'jupiter',seed:1},atm:[205,192,170],atmK:0.22};if(N===_t[399])return{o:{k:'saturn',seed:1},atm:[222,204,156],atmK:0.22,ring:1};
    if(N===_t[401])return{o:{k:'uranus',seed:1},atm:[170,222,232],atmK:0.4,ring:3};if(N===_t[404])return{o:{k:'neptune',seed:1},atm:[126,184,222],atmK:0.45};
    if(N===_t[387]&&Tr<1200)return{o:{k:'rock',seed:5,c0:[136,124,114],c1:[94,84,78]}};if(N===_t[390]&&Tr<1500)return{o:{k:'venus',seed:1},atm:[242,224,176],atmK:0.8};
    if(N===_t[394]&&Tr<330)return{o:{k:'mars',seed:2,real:1},atm:[214,164,124],atmK:0.35};
    if(N===_t[392]&&Tr>230&&Tr<330){if(age<0.12)return{o:{k:'lava',seed:3,hot:0.35},atm:[255,150,90],atmK:0.5};
      if(age<2.15)return{o:{k:'terra',seed:41,sea:0.7,cv:0.02,ice:85,sc:[10,34,50]},atm:[232,176,128],atmK:0.9}; /* 산소가 없던 시절: 메테인 연무가 낀 옅은 주황빛 하늘 */
      if(Math.abs(t-T0)<0.12)return{o:civ?{k:'earth',seed:1,city:1}:{k:'earth',seed:1},atm:[90,150,255]};return{o:{k:'terra',seed:47+Math.floor(age/0.4),sea:0.60,veg:age>4.1?[44,74,36]:undefined,ice:74},atm:[90,150,255]};}}
  if(ty===_t[397]||ty===_t[420]){const T=Math.round(Te/40)*40;return{o:{k:'gas',seed,T,sub},atm:T<180?[205,192,170]:T<360?[190,210,240]:T<900?[80,130,220]:T<1450?[96,64,64]:[255,150,90],atmK:T<180?0.22:0.42,ring:!p.tidal&&h<0.3?(h<0.1?1:2):0};}
  if(ty===_t[402]||ty===_t[421]){const T=Math.round(Te/40)*40;return{o:{k:'ice2',seed,T},atm:T<250?[166,220,232]:T<450?[206,222,238]:[184,172,170],atmK:0.55,ring:h>0.9?3:0};}
  const F=P.L>0?P.L/(pi.a*pi.a):0,xuv=clamp(Math.pow(4500/Ts,4),1,12),A=F>0?Math.pow(p.m/p.r,2)/(F*xuv):9,wet=p.water==null?0.5:p.water,tint=[Math.round(110+h*34),Math.round(100+h*20),Math.round(92+h*6)],dk=[tint[0]*0.68|0,tint[1]*0.66|0,tint[2]*0.64|0];
  if(Tr>1150)return{o:{k:'lava',seed,hot:clamp(Math.round((Tr-1000)/150)/10,0.25,1),sub},atm:A>0.1?[255,150,90]:null,atmK:0.5};
  if(ty===_t[422]||Tr<195)return{o:{k:'ice',seed,red:Math.round(h*8)/10},atm:A>0.3&&p.m>0.3?[190,205,230]:null,atmK:0.35};
  if(A<0.03&&!civ&&!p.life&&!p.th)return{o:{k:'rock',seed,c0:tint,c1:dk}};
  if(Tr>400)return A>0.12?{o:{k:'venus',seed,c0:[Math.round(178+h*30),150,Math.round(96+h*30)],c1:[238,222,Math.round(182+h*24)]},atm:[240,220,176],atmK:0.8}:{o:{k:'rock',seed,c0:tint,c1:dk}};
  if(Tr<262&&p.m<0.35&&!civ&&!p.life)return{o:{k:'mars',seed},atm:[214,164,124],atmK:0.3};
  if(wet<0.12&&!p.life&&!civ||Tr>345)return{o:{k:'desert',seed},atm:[230,184,136],atmK:0.55};
  const veg=(p.life>=2||civ)&&age>2.2?(Ts>6300?[48,84,74]:Ts>5200?[48,78,38]:Ts>4000?[92,74,34]:[56,34,46]):undefined;
  return{o:{k:'terra',seed,sea:Math.round((0.30+0.42*Math.min(1,wet*1.05)+(wet>0.85?0.25:0))*20)/20,veg,ice:sub?q5(clamp(60+(Tr-275)*1.6,34,170)):q5(clamp(70+(Tr-286)*1.9,16,95)),sub,cv:Tr>315?0.12:0,city:cc||undefined},atm:ray};}
/* 별의 겉모습: 바깥층이 대류하는 별(≲ 6,700 K)만 쌀알 무늬와 흑점이 있고, 작고 어린 별일수록 흑점이 많음. 거성은 몇 개의 거대한 대류 세포 */
/* 맨눈에 보이는 빛의 세기 0~1: 약 650 K보다 차가우면 빛나 보이지 않음 (식은 백색왜성, 차가운 갈색왜성) */
const visT=T=>clamp(Math.log(Math.max(T||6000,1)/650)/Math.log(2200/650),0,1);
function stLook(s,P){const T=clamp(P.T||4000,1200,45000),Tq=Math.exp(Math.round(Math.log(T)*10)/10),c=bb(Tq);if(s.kind==='wd')return{o:{k:'star',seed:1,col:bb(clamp(Tq,1300,30000)),gran:0},limb:0.3};
  if((P.k==='rgb'||P.k==='agb'||P.k==='rsg')&&T<5000){const w=clamp((Tq-3800)/1100,0,1)*0.6; /* 차가운 거성일수록 대류 무늬가 크고 뚜렷하며 색이 붉음 */return{o:{k:'giant',seed:1+(s.id|0)%7,col:[255,Math.round(lerp(clamp(118+(Tq-3000)*0.043,100,215),c[1],w)),Math.round(lerp(clamp(38+(Tq-3000)*0.040,28,150),c[2],w))],cv:Math.round((1-w)*10)/10},limb:0.75};}
  const conv=T<6700,ag=P.age==null?4:P.age,sp=conv?clamp((T<3900?0.75:T<5200?0.42:0.12)*Math.pow(Math.max(ag,0.02)/4.6,-0.25),0.05,1):0;return{o:{k:'star',seed:1+(s.id|0)%5,col:c,spot:Math.round(sp*10)/10,gran:conv?1:0},limb:clamp(0.62*Math.pow(5800/T,0.55),0.28,0.85)};}
/* ---------- 우주 거미줄 지도 ---------- */
/* 입자들의 자리(두 단계 사이를 이음)를 모아 작업자에게 넘길 부탁을 만듦 */
function webPre(tr,D,wi,wf,N,w2,cx,cy){return function(){const n=tr.n,X=new Float32Array(n),Y=new Float32Array(n),x0=tr.xs[wi],x1=tr.xs[wi+1],y0=tr.ys[wi],y1=tr.ys[wi+1],jt=BOX/256*clamp(1.2-1.35*D/COS.Dstd,0,1),fx=BOX/2-(tr.ox[wi]+wrap(tr.ox[wi+1]-tr.ox[wi])*wf),fy=BOX/2-(tr.oy[wi]+wrap(tr.oy[wi+1]-tr.oy[wi])*wf);
        for(let i=0;i<n;i++){let a=x1[i]-x0[i],b=y1[i]-y0[i];if(a>BOX/2)a-=BOX;else if(a<-BOX/2)a+=BOX;if(b>BOX/2)b-=BOX;else if(b<-BOX/2)b+=BOX;const h=Math.imul(i+1,0x9E3779B1)>>>0;X[i]=x0[i]+a*wf+fx+jt*((h&0xffff)/65536-0.5);Y[i]=y0[i]+b*wf+fy+jt*((h>>>16)/65536-0.5);}
        this.m={k:'web',X,Y,N,win:w2,x0:cx-w2/2,y0:cy-w2/2,box:BOX};this.tr=[X.buffer,Y.buffer];};}
/* 지도 부탁: 촘촘한 거미줄이 준비됐으면 그쪽 작업자에게, 아니면 그림 작업자에게. 촘촘한 쪽이 다른 지도를 그리는 중이면 다음 화면에서 다시 부탁함 */
function webAsk(p,tr,D,wi,wf,N,w2,cx,cy,cb,hi){if(!(tr.fine&&WEBFJ&&WEBFJ.alive)){gxAsk(p,null,cb,null,null,webPre(tr,D,wi,wf,N,w2,cx,cy));return;}if(!WEBFJ.ready)return;
  WEBFJ.map({wi,wf,N,win:w2,x0:cx-w2/2,y0:cy-w2/2,fx:BOX/2-(tr.ox[wi]+wrap(tr.ox[wi+1]-tr.ox[wi])*wf),fy:BOX/2-(tr.oy[wi]+wrap(tr.oy[wi+1]-tr.oy[wi])*wf),jt:BOX/512*clamp(1.2-1.35*D/COS.Dstd,0,1)},r=>{if(!hi)tr.mms=r.ms;cb(r);});}
/* ---------- 재이온화 지도와 뜨거운 시절의 얼룩 ---------- */
/* 이 우주의 거미줄에서 어디가 먼저 이온화되는지를 작업자가 한 번 계산해 두고, 그때그때의 중성 비율에 맞춰 잘라 씀 */
const IONM={tr:null,r:null,c:{},t0:0};
function ionGet(p){const tr=S.web;if(!tr)return null;if(IONM.tr!==tr){IONM.tr=tr;IONM.r=null;IONM.c={};}
  if(!IONM.r){const C=COS,D=LAW.Q*C.DofT(tOfZs(7)||S.t),[wi,wf]=webAt(tr.Ds,D),N=GW.dead?128:256,sm=Math.max(sigC(C,LAW).at(8.5)*D,1e-6),pre=webPre(tr,D,wi,wf,N,BOX,BOX/2,BOX/2);
    gxAsk(p,null,r=>{r.wi=wi;r.wf=wf;IONM.r=r;IONM.c={};IONM.t0=performance.now();},null,null,function(){pre.call(this);this.m.k='ion';this.m.sm=sm;});}
  return IONM.r;}
/* 이온화 지도 R을 중성 비율 x에 맞춰 e.im에 칠하고 작은 그림들도 만듦 */
function ionPaint(e,R,N,x,mode){const th=1-x;const d=e.im.data,q=R.q,g=R.g,v=R.d;for(let i=0,o=0;i<N*N;i++,o+=4){let u=(q[i]-th)/(g[i]*1.5)+0.5;u=u<0?0:u>1?1:u;const m=u*u*(3-2*u),rim=x>0.997?0:4*m*(1-m),w=v[i]/255,w2=w*w;
      if(mode){d[o]=m*(34+168*w2)+rim*96+(1-m)*7;d[o+1]=m*(13+76*w2)+rim*56+(1-m)*(12+16*w);d[o+2]=m*(12+46*w2)+rim*44+(1-m)*(26+34*w);d[o+3]=255;}
      else{const a=m*(0.34+0.34*w)+rim*0.16,k=1/Math.max(a,1e-3);d[o]=k*(m*0.42*(34+104*w)+rim*34);d[o+1]=k*(m*0.42*(20+52*w)+rim*20);d[o+2]=k*(m*0.42*(24+36*w)+rim*18);d[o+3]=255*a;}}
    e.M[0].getContext('2d').putImageData(e.im,0,0);for(let i=1;i<e.M.length;i++){const n=e.M[i].width,X=e.M[i].getContext('2d');X.globalCompositeOperation='copy';X.imageSmoothingQuality='high';X.drawImage(e.M[i-1],0,0,n,n);}}
/* x = 중성 비율. mode 0: 본 화면 (어두운 안개), 1: 3D 하이라이트 (빛을 더해 그림). dx, dy = 지금 화면 한가운데에 맞추는 어긋남 (Mpc) */
function ionTile(x,mode,D,p){const R=ionGet(p);if(!R)return null;const N=R.N,tr=S.web,ky=Math.round(x*400);let e=IONM.c[mode];if(!e){e=IONM.c[mode]={ky:-1,im:new ImageData(N,N),M:(mode?[N,N>>1,N>>2]:[N]).map(n=>{const c=document.createElement('canvas');c.width=c.height=n;return c;})};}
  if(e.ky!==ky){e.ky=ky;ionPaint(e,R,N,x,mode);}
  const [wi,wf]=webAt(tr.Ds,D),of=(o,i,f)=>o[i]+wrap(o[i+1]-o[i])*f;return{M:e.M,dx:wrap(of(tr.ox,R.wi,R.wf)-of(tr.ox,wi,wf)),dy:wrap(of(tr.oy,R.wi,R.wf)-of(tr.oy,wi,wf))};}
/* 소리 지평선 r_s = ∫ c_s da/(a²H), 기본 우주(144.4 Mpc)에 견준 값 */
function rsRel(){const f=C=>{let s=0;const n=240,a1=C.aRec;for(let i=0;i<n;i++){const a=a1*(i+0.5)/n,E=Math.sqrt(Math.max(C.Or+C.Om*a+C.Ok*a*a,1e-12));s+=a1/n/E/Math.sqrt(3*(1+3*C.Ob/(4*5.4e-5)*a));}return s*4430.9;};return clamp(f(COS)/144.4,0.05,8);}
const HOTM={s:null,r:null,cv:null,im:null,ky:''};
/* T = 그 시각의 온도, ph = 파동의 위상, con = 대비. 실제 온도 차이는 10만분의 1쯤이라 눈에 보이도록 크게 키움. 색 = 흑체의 색 */
function hotTile(T,ph,con,p){if(HOTM.s!==COS){HOTM.s=COS;HOTM.r=null;HOTM.ky='';}if(!HOTM.r){gxAsk(p,{k:'patch',N:256,seed:(S.seed||1)&1023,box:BOX,rs:rsRel()},r=>{HOTM.r=r;HOTM.ky='';});return null;}
  const R=HOTM.r,N=R.N,ky=Math.round(Math.log(T)*40)+'|'+Math.round(ph*24)+'|'+Math.round(con*20);if(!HOTM.cv||HOTM.cv.width!==N){HOTM.cv=document.createElement('canvas');HOTM.cv.width=HOTM.cv.height=N;HOTM.im=new ImageData(N,N);HOTM.ky='';}
  if(HOTM.ky!==ky){HOTM.ky=ky;const L=new Uint32Array(256),px=new Uint32Array(HOTM.im.data.buffer),hw=clamp(Math.log(T/3400)/1.6,0,1);for(let i=0;i<256;i++){const s0=(i-128)/36,s=clamp(s0*con*0.86,-2.6,2.6),c=bb(clamp(T*Math.exp(0.26*s),1000,Math.min(Math.max(6400,T*1.7),40000))),cb=clamp(0.93+0.07*s,0.70,1),hc=bb(Math.min(T,40000)),I=0.80+Math.min(con,1)*(0.80*Math.exp(-3*Math.sqrt(s0*s0+0.02))+0.09*s0-0.26),J=clamp(I/0.9,0,1.2),w=clamp((I-0.62)*1.5,0,1);
      /* 뜨거울 때(hw → 1)는 파동의 앞머리가 희게 달아오른 플라스마, 식으면 온도 얼룩 */
      const f=k=>{const h=hc[k]/255,b0=Math.pow(h,k===1?2.4:1.9),b1=h+(1-h)*0.3,q=(b0+(b1-b0)*Math.min(1,J))*(0.35+0.75*J)*(1-w)+w;return Math.min(255,255*(c[k]/255*cb*(1-hw)+Math.min(1,q)*hw))|0;};L[i]=0xff000000|f(2)<<16|f(1)<<8|f(0);}
    /* 잔물결: 재결합에 가까워질수록 작은 파동부터 빛이 새어 나가 뭉개짐 (실크 감쇠) */
    const c=Math.cos(ph),s=Math.sin(ph),c2=Math.cos(ph*3.1+1),s2=Math.sin(ph*3.1+1),k2=0.50*clamp(Math.log(T/3000)/2.2,0.12,1),a=R.a,b=R.b,Nm=N-1,kn=1/Math.sqrt(1+k2*k2);for(let y=0,i=0;y<N;y++){const y2=(y*3+31&Nm)*N;for(let x=0;x<N;x++,i++){const j=y2+(x*3+7&Nm),v=128+(a[i]*c+b[i]*s+k2*(b[j]*c2-a[j]*s2))*kn|0;px[i]=L[v<0?0:v>255?255:v];}}
HOTM.cv.getContext('2d').putImageData(HOTM.im,0,0);}
  return HOTM.cv;}
const WB={cur:null,old:null,S:null,v:'',vt:0,D:0,Dt:0,Dv:0};
/* 지도의 가장자리를 부드럽게: 화면 한가운데에서 반지름 r0 → r1 사이로 옅어짐. out이면 거꾸로 안쪽을 비움 */
function webFade(cv,x0,y0,win,r0,r1,out){const X=cv.getContext('2d'),q=cv.width/win,cx=(CX-x0)*q,cy=(CY-y0)*q,g=X.createRadialGradient(cx,cy,r0*q,cx,cy,r1*q);for(let i=0;i<=6;i++){const u=i/6;g.addColorStop(u,'rgba(0,0,0,'+(1-u*u*(3-2*u)).toFixed(3)+')');}
  X.save();X.globalCompositeOperation=out?'destination-out':'destination-in';X.fillStyle=g;X.fillRect(0,0,cv.width,cv.width);X.restore();return cv;}
/* 화면이 얼마나 오래 가만히 있었는지(밀리초), 그리고 우주가 얼마나 빨리 바뀌고 있는지 */
function webIdle(k,D,now){const v=V.cx.toFixed(3)+','+V.cy.toFixed(3)+','+k.toPrecision(5);if(v!==WB.v){WB.v=v;WB.vt=now;}if(now-WB.Dt>400){WB.Dv=Math.abs(D-WB.D)/(now-WB.Dt)*1e3;WB.D=D;WB.Dt=now;}return now-WB.vt;}
function webMap(F,k,al){const tr=S.web;if(!tr)return;if(WB.S!==tr){WB.S=tr;WB.cur=WB.old=null;}const now=performance.now(),D=LAW.Q*F.D,C=WB.cur,vh=Math.max(W,H)/2/k,full=vh*2.3>BOX,win=full?BOX:Math.min(BOX,vh*3.2),px=V.cx-V.ox/k,py=V.cy-V.oy/k,idle=webIdle(k,D,now);
  if(Math.hypot(px-CX,py-CY)-Math.hypot(W,H)/2/k>BOX/2)return;
  const cov=C&&(C.win>=BOX||Math.max(Math.abs(px-C.cx),Math.abs(py-C.cy))+vh<C.win/2*1.04),fine=C&&(C.win<=win*1.7),th=clamp(0.05*(C?C.win:BOX)/512,0.002,0.03);
  /* 화면이 멈추면 화면의 점만큼 촘촘한 지도를 한 번 더 */
  const top=(navigator.deviceMemory||4)>=8?2048:1536,hi=tr.fine&&!GW.dead&&!(tr.mms>900)&&idle>500&&WB.Dv<0.004&&C&&cov&&C.N/C.win<0.7*k*DPR&&C.N<top,go=!C||!cov||!fine||tr.fine&&!C.fine||Math.abs(C.D-D)>th*Math.max(D,0.05)*(V.playing?1:0.2);
  if(go||hi)if(!C||now-C.t0>(GW.dead?1500:150)){const N=hi&&!go?top:GW.dead?256:tr.fine?(W*DPR>1500&&!(tr.mms>450)?1024:768):W*DPR>1500&&full?768:512,[wi,wf]=webAt(tr.Ds,D),w1=full?BOX:hi&&!go?Math.min(BOX,vh*2.16):win,w2=w1>BOX*0.97?BOX:w1,cx=w2===BOX?BOX/2:px,cy=w2===BOX?BOX/2:py;
      webAsk(C&&cov?4e3:9e3,tr,D,wi,wf,N,w2,cx,cy,r=>{WB.old=WB.cur&&now-WB.cur.t0>0?WB.cur:null;const c=gxCv(r.im,N);if(Math.hypot(cx-CX,cy-CY)+w2*0.71>BOX/2-14)webFade(c,cx-w2/2,cy-w2/2,w2,BOX/2-16,BOX/2-0.5);WB.cur={cv:c,N,win:w2,cx,cy,D,fine:!!tr.fine,t0:performance.now()};},N===top);}
  if(!WB.cur)return;const q=clamp((now-WB.cur.t0)/250,0,1),Zm=zoomWeb(F,k,D,px,py,vh,idle,now).filter(z=>Math.abs(z.cx-px)<W/2/k+z.win/2&&Math.abs(z.cy-py)<H/2/k+z.win/2);
  let X=ctx,ga=al;if(Zm.length){if(!WB.of)WB.of=document.createElement('canvas');const c=WB.of;if(c.width!==cv.width||c.height!==cv.height){c.width=cv.width;c.height=cv.height;}X=c.getContext('2d');X.setTransform(1,0,0,1,0,0);X.globalCompositeOperation='source-over';X.globalAlpha=1;X.clearRect(0,0,c.width,c.height);X.setTransform(DPR,0,0,DPR,0,0);ga=1;}
  const put=(C,a,cv2)=>{if(!C||a<=0)return;const [x,y]=toS(C.cx,C.cy),R=C.win/2*k,c=cv2||C.cv;X.globalAlpha=ga*a;X.save();X.translate(x,y);blit(c,-R,-R,2*R,W/2-x,H/2-y,Math.max(W,H)/2,X);X.restore();};
  X.save();X.globalCompositeOperation='lighter';X.imageSmoothingEnabled=true;X.imageSmoothingQuality='high';if(q<1&&WB.old)put(WB.old,1-q);else WB.old=null;put(WB.cur,WB.old?q:1);
  if(Zm.length){for(const z of Zm){const a=clamp((now-z.t0)/700,0,1);X.globalCompositeOperation='destination-out';put(z,a,z.mk);X.globalCompositeOperation='lighter';put(z,a);}X.restore();ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al;ctx.drawImage(WB.of,0,0);}
  ctx.restore();ctx.globalAlpha=1;}

/* ---------- 거미줄의 두 끝 (webx.js): 멀리는 지름 10,000 Mpc까지, 가까이는 한 칸 0.09 Mpc ---------- */
const WX={j:null,md:'',ld:null,bad:false,far:{tr:null,cur:null,old:null},zl:[],zn:null,zbad:0};
const wxLoad=()=>typeof WEBX!=='undefined'?Promise.resolve():WX.ld||(WX.ld=webfLoad().then(()=>new Promise((ok,no)=>{const s=document.createElement('script');s.src='webx.js?v='+(window.UNI_VER||'');s.onload=()=>ok();s.onerror=()=>{s.remove();WX.ld=null;no();};document.head.appendChild(s);})));
/* 작업자는 하나만: 멀리와 가까이가 바뀌면 앞의 것을 끝내 기억 장치를 비움 */
function wxGet(md){if(WX.bad||typeof WebAssembly==='undefined'||typeof Worker==='undefined')return null;if(WX.j&&WX.j.alive&&WX.md===md)return WX.j;if(typeof WEBX==='undefined'){wxLoad().catch(()=>{WX.bad=true;});return null;}
  if(WX.j)WX.j.end();WX.md=md;try{WX.j=WEBX.start(wsrc('physSrc'),wsrc('gxSrc'),WEBF.core.toString());}catch(e){WX.bad=true;WX.j=null;}return WX.j;}
const wxKey=()=>S.webIn.seed+'|'+S.webIn.tab[2][200]+'|'+S.webIn.tab[2][100]+'|'+S.webIn.iref;
function farMap(F,k,al){const tr=S.web,o=S.webIn;if(!tr||!o)return;const X=WX.far;if(X.tr!==tr){X.tr=tr;X.cur=X.old=null;X.on=0;}
  const px=V.cx-V.ox/k,py=V.cy-V.oy/k,r=Math.hypot(px-CX,py-CY),diag=Math.hypot(W,H)/2/k;if(r+diag<BOX/2-14||k>80)return;al*=clamp(1.25-0.5*Math.log10(Math.max(k/4,1)),0,1);
  const now=performance.now(),D=LAW.Q*F.D,vh=Math.max(W,H)/2/k,C=X.cur,win=Math.min(vh*2.5,2*regR()*1.02),lv=win<2100?2:1,busy=WEBFJ&&!WEBFJ.ready&&!tr.fine&&BOX*k>170,hole=k>=(C&&!C.hole?0.60:0.55); /* 촘촘한 거미줄을 먼저 풂. hole: 가운데를 비움 (아주 멀리서는 가운데까지 한 장으로) */
  const cov=C&&(C.win>=2*regR()||Math.max(Math.abs(px-C.cx),Math.abs(py-C.cy))+Math.min(vh,regR())<C.win/2*1.03),fine=C&&C.lv>=lv&&C.win<=win*1.8;
  if(!busy&&(!C||!cov||!fine||C.hole!==hole||Math.abs(C.D-D)>0.03*Math.max(D,0.05)*(V.playing?1:0.3))&&(!C||now-C.t0>400)&&WB.cur){const j=wxGet('far');if(j&&!j.cur){const N=(navigator.deviceMemory||4)>=8?2048:1024,q=(W*DPR>1500&&!(X.ms>1500)?1536:1024)+(k>0.14&&k<1.6&&!(X.ms>900)?512:0),cx=win>2*regR()?CX:px,cy=win>2*regR()?CY:py,[wi,wf]=webAt(tr.Ds,D),dw=v=>v-BOX*Math.round(v/BOX),of=a=>a[wi]+dw(a[wi+1]-a[wi])*wf,q0=tr.q0,c=lv===2?[Math.round((cx-CX)/320)*320,Math.round((cy-CY)/320)*320]:[0,0];
      /* 화면 좌표 = 자리 − 화면 한가운데 은하의 지금 자리. 그 은하는 처음 자리 q0에서 (ox − q0)만큼 움직였음 */
      const sx=dw(of(tr.ox)-q0[0]),sy=dw(of(tr.oy)-q0[1]);
      j.ask({k:'far',o,key:wxKey(),lv,N,c,q0,D,x0:cx-win/2-CX+sx,y0:cy-win/2-CY+sy,win,px:q,lgw:BOX,pre:!C||C.lv!==lv||!cov},m=>{if(!m){WX.bad=true;return;}if(X.tr!==tr)return;X.ms=m.ms;if(!X.on)X.on=performance.now();const c2=gxCv(m.im,m.N);if(hole)webFade(c2,cx-win/2,cy-win/2,win,BOX/2-16,BOX/2-0.5,true);X.old=X.cur;X.cur={hole,cv:c2,win,cx,cy,D,lv,c,pm:!m.pre&&!!m.pm,t0:performance.now()};});}}
  if(F.xHI>0.004&&V.showFog&&X.cur){const j=WX.md==='far'?WX.j:null,I=X.ion||(X.ion={});if(I.tr!==tr){I.tr=tr;I.r={};}const l=2*diag<1350?2:1;if(j&&j.alive&&!j.cur&&!I.r[l]){const D7=LAW.Q*COS.DofT(tOfZs(7)||S.t),N=(navigator.deviceMemory||4)>=8?2048:1024;j.ask({k:'ion',o,key:wxKey(),lv:l,N,c:[0,0],q0:tr.q0,D:D7,n:l===2?1312:720,crop:l===2?1400:1e5,sm:Math.max(sigC(COS,LAW).at(8.5)*D7,1e-6)},m=>{if(!m){I.r[l]={bad:1};return;}m.t0=performance.now();I.r[l]=m;});}}
  if(!X.cur)return;const [bx,by]=toS(CX,CY),q=clamp((now-X.cur.t0)/500,0,1),put=(C,a)=>{if(!C||a<=0)return;const [x,y]=toS(C.cx,C.cy),R=C.win/2*k;ctx.globalAlpha=al*a;ctx.save();ctx.translate(x,y);blit(C.cv,-R,-R,2*R,W/2-x,H/2-y,Math.max(W,H)/2);ctx.restore();};
  ctx.save();ctx.beginPath();ctx.arc(bx,by,regR()*k,0,TAU);ctx.clip();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingQuality='high';if(q<1&&X.old)put(X.old,1-q);else X.old=null;put(X.cur,X.old?q:q);ctx.restore();ctx.globalAlpha=1;}
/* ---------- 바깥 은하 (outer.js): 가운데 500 Mpc 밖, 지름 10,000 Mpc까지의 은하를 하나씩 ----------
   멀리서는 작업자가 은하마다의 빛을 더해 그림으로, 가까이서는 목록으로 받아 가운데 은하와 똑같이 점으로 그리고 누를 수 있게 함. 모양이 보일 만큼 다가가면 본 계산의 은하 물체로 만들어(outMake) 같은 식으로 키움 */
const OX={O:null,key:'',ld:null,bad:false,st:[],im:null,nx:null,near:null,live:new Map(),rows:[],nd:[],id:0,rq:null,L:[],kt:0,md:'',rt:0};
const outLoad=()=>typeof OUTR!=='undefined'?Promise.resolve():OX.ld||(OX.ld=new Promise((ok,no)=>{const s=document.createElement('script');s.src='outer.js?v='+(window.UNI_VER||'');s.onload=()=>ok();s.onerror=()=>{s.remove();OX.ld=null;OX.bad=true;};document.head.appendChild(s);}));
function outOff(){if(OX.O)OX.O.end();for(const X of [OX.im,OX.nx,OX.im&&OX.im.old])if(X)X.L.forEach(outFree);OX.O=OX.im=OX.nx=OX.near=OX.rq=null;OX.st=[];OX.L=[];OX.rows=[];OX.re=null;OX.nd=[];OX.live.clear();OX.dn=0;S.outN=S.outAll=0;}
/* 화면 한가운데 은하가 처음 자리에서 움직인 거리: 바깥 거미줄의 좌표 → 화면의 좌표 */
/* 가운데의 거미줄. 은하를 놓는 때보다 앞서서는 미리 풀어 둔 것 */
const webTr=()=>S.web||(S.pop&&S.pop.done&&S.pop.C===COS&&S.pop.out)||null;
const outSh=D=>{const tr=webTr(),[wi,wf]=webAt(tr.Ds,D),dw=v=>v-BOX*Math.round(v/BOX),of=a=>a[wi]+dw(a[wi+1]-a[wi])*wf;return[dw(of(tr.ox)-tr.q0[0]),dw(of(tr.oy)-tr.q0[1])];};
const outNi=t=>{const L=OX.nd;let i=L.length-1;while(i>0&&L[i].t>t)i--;return i;};
const outRowOf=q=>{const R=PHYS.gasRow(q.vr,q.fb,LAW.alpha,LAW.me||1,q.tp),[um,us]=PHYS.gasU(q.vr.x);return{A:R.A,Y:R.Y,L:R.L,fb:q.fb,um,us};};
/* 작업자의 마디(적색편이 16부터)보다 앞선 때의 표는 여기서 만들어 둠 */
function outRow(u){const t0=outT0();if(u<t0){const a=Math.min(S.tGal,t0),n=Math.max(0,Math.floor(Math.log(u/a)/0.1)),E=OX.re||(OX.re=[]);if(!E[n]){const t=a*Math.exp(0.1*n+0.05),D=COS.DofT(t),H=COS.HofT(t),tR=reionOf(COS).tRe;E[n]=outRowOf({vr:PHYS.virial(277.536627*H100P*H100P*COS.Om*Math.exp(-3*COS.lnaOfT(t)),H,LAW.G,t),fb:S.fb*PHYS.gasIn(sigC(COS,LAW).lp.lag,D),tp:tR==null?0:t-tR});}return E[n];}
  const i=outNi(u);return OX.rows[i]||(OX.rows[i]=outRowOf(OX.nd[i]));}
function outTick(F,k,now){const tr=webTr(),o=S.webIn,dm=navigator.deviceMemory||4;if(!tr||!o||!tr.q0||OX.bad||dm<3||typeof Worker==='undefined'||SK.fSF<=0)return;
  const px=V.cx-V.ox/k,py=V.cy-V.oy/k,r=Math.hypot(px-CX,py-CY),diag=Math.hypot(W,H)/2/k,out=r+diag>BOX/2-14,N=dm>=8?2048:1024,t=F.t!=null?F.t:VT();
  if(OX.O&&now-OX.kt>500){OX.kt=now;const key=wxKey()+popKey();if(key!==OX.kk){if(key!==OX.k1){OX.k1=key;OX.k2=now;}else if(now-OX.k2>1200)outOff();}else OX.k1='';}
  if(!OX.O){if(!out||!(OX.ed||t>outT0()))return;if(!OX.ed&&(WEBFJ&&!WEBFJ.ready&&!tr.fine||V.showDM&&!WX.far.cur)||now<OX.rt)return;if(typeof OUTR==='undefined'){outLoad();return;}const j=wxGet('far');if(!j||!j.side)return;
    const m=outMsg(),lo=dm>=8?11.35:11.85,sr=outSh(S.Dref);OX.kk=wxKey()+popKey();OX.nd=outNodes(0,Math.max(m.tR,t)*1.15);OX.nd.forEach((q,i)=>q.n=i);OX.lo=lo;
    if(!W2.s){WU.nw=[];WU.vq=WU.vs=null;WU.vL=[];WU.busy=false;}const O=OX.O=OUTR.start(wsrc('physSrc'),clamp((navigator.hardwareConcurrency||4)-2,1,dm>=8?3:2),Object.assign(m,{nodes:OX.nd,R:regR(),sr,ts:Math.max(1e-30,SK.TK*Math.pow(LAW.G,-3.75)),smp:w2N()[0],tiers:[[lo,16,dm>=8?4.2e6:1.6e6],[lo-0.85,lo,1e8]]}),(i,q)=>{if(OX.O!==O)return;outGot(i,q);});
    j.side({k:'field',o,key:wxKey(),N,q0:tr.q0,ports:O.ports},q=>{if((!q||!q.ok)&&OX.O===O){outOff();OX.rt=performance.now()+3000;}},O.ports);return;}
  const La=OX.nd[OX.nd.length-1];if(t>La.t){const L=outNodes(OX.nd.length,t*1.6,La.om);L.forEach((q,i)=>q.n=OX.nd.length+i);OX.nd.push(...L);OX.O.ask({k:'nodes',L});}
  if(!out){w2Feed(F,k,t,outD(),now,false);return;}const nt=outNi(t),D=Math.min(Math.max(LAW.Q*F.D,S.webOn?0:LAW.Q*COS.DofT(S.tGal)),o.Dout[o.Dout.length-1]),md=k<(OX.md==='list'?0.6:0.66)?'img':'list',R2=2*regR()*1.02,[sx,sy]=outSh(D),Q=OX.rq,ask=m=>{Object.assign(m,{id:++OX.id,t,D,nt,bg:true,gap:OX.im||OX.near?600:300,sh:[sx,sy],t0:now});OX.rq=m;OX.L=[];if(OX.nx&&OX.nx!==OX.im)OX.nx.L.forEach(outFree);OX.nx=md==='img'?{id:m.id,L:[],m}:null;OX.O.ask(m);};OX.md=md;
  if(md==='img'){const vh=Math.max(W,H)/2/k,win=Math.min(vh*2.5,R2),full=win>=R2,ok=m=>m&&m.k==='img'&&(full&&m.w>=R2*0.999||Math.max(Math.abs(px-m.cx),Math.abs(py-m.cy))+Math.min(vh,regR())<m.w/2*1.03)&&m.w<=win*1.8&&(m.nt===nt||!m.done&&m.nt>0&&nt>m.nt&&now-m.t0<4e4&&!OX.st.some(q=>q&&q.pl))&&m.cen===(k<0.55); /* 앞의 그림이 다 될 때까지는 새로 묻지 않음 */
    if(!ok(Q)&&(!Q||now-Q.t0>(OX.im?600:250))){const cx=full?CX:px,cy=full?CY:py;ask({k:'img',cx,cy,x0:cx-win/2-CX+sx,y0:cy-win/2-CY+sy,w:win,h:win,px:(W*DPR>1500?1536:1024)+(k>0.14&&dm>=4?512:0),cen:k<0.55,cg:k<0.55?outCen(F,sx,sy):null,gain:1,gam:1.25});}}
  else{const w=W/k*1.35,h=H/k*1.35,ok=m=>m&&m.k==='list'&&Math.abs(px-m.cx)+W/2/k<m.w/2*1.02&&Math.abs(py-m.cy)+H/2/k<m.h/2*1.02&&m.w<=w*1.45&&m.nt===nt;
    if(!ok(Q)&&(!Q||now-Q.t0>(OX.near?500:250)))ask({k:'list',cx:px,cy:py,x0:px-w/2-CX+sx,y0:py-h/2-CY+sy,w,h,max:7000});
    const X=OX.near;if(X&&!X.busy&&(X.D0>D*1.0001||X.D1<D*0.9999||!X.pm&&WX.far.cur&&WX.far.cur.pm&&WX.far.cur.t0>X.pt))outPos(X,D);}
  outLive(F,k,t,D,now);w2Feed(F,k,t,D,now,true);}
/* 아주 멀리서 볼 때 바깥 은하의 그림에 함께 넣을 가운데 은하들: 자리, 빛, 색 */
function outCen(F,sx,sy){const L=[],gf=F.gf;for(let i=0;i<F.ng;i++){const o=i*GF,g=F.gl[i],Ms=gf[o+9];if(!(F.gi[i*4+1]&1)||g.w2||g.out||!(g.lF>=OX.lo||g.script)||!(Ms>1e7))continue;const lm=Math.log10(Ms),s=clamp(0.95+0.62*(lm-9),1,3.4);L.push(gf[o]-CX+sx,gf[o+1]-CY+sy,clamp(0.30+0.26*(lm-8.6),0.16,1)*s*s*gf[o+20],colIdx(Ms,gf[o+11],F.gi[i*4+1]));}return Float32Array.from(L);}
const outFree=c=>{if(c&&c.cv&&c.cv.close)c.cv.close();};
function outGot(i,r){if(r.k==='err'){OX.bad=true;outOff();return;}if(r.k==='smp'){w2Rows(r);return;}if(r.k==='vs'){w2View(i,r);return;}if(r.k==='rows'){r.L.forEach((q,n)=>{if(!OX.rows[n])OX.rows[n]=q;});return;}OX.st[i]={d:r.done,a:r.all,n:r.cnt,f:r.fm,pl:r.pl};S.outAll=OX.st.reduce((s,q)=>s+(q&&q.f||0),0);if(r.k==='prog'||!OX.rq||r.id!==OX.rq.id)return;
  if(r.k==='img'){const X=OX.nx;if(!X)return;const c0=X.L[i];X.L[i]={cv:r.bm||gxCv(r.im,r.N),vis:r.vis,ok:r.ok};outFree(c0);let v=0,w=0;for(let j=0;j<OX.O.nw;j++)if(X.L[j]){if(X.L[j].vis)v++;if(X.L[j].ok)w++;}if(!OX.im&&w===OX.O.nw||v===OX.O.nw&&OX.im!==X){if(OX.rq)OX.rq.done=true; /* 첫 그림은 화면 안의 은하를 모두 한 번은 키운 뒤에 (일부 네모만 먼저 나타나지 않게) */if(OX.im&&OX.im.old)OX.im.old.L.forEach(outFree);X.old=OX.im;X.t0=performance.now();OX.im=X;}return;}
  if(!r.vis)return;OX.L[i]=r;for(let j=0;j<OX.O.nw;j++)if(!OX.L[j])return;
  /* 작업자들의 목록을 하나로 */
  let n=0;for(const q of OX.L)n+=q.n;const A=new Float64Array(n*16),ev=new Map();let o=0;for(const q of OX.L){A.set(q.A,o*16);for(let e=0;e<q.ev.length;e+=4){const j=o+q.ev[e];if(!ev.has(j))ev.set(j,[]);ev.get(j).push([q.ev[e+1],q.ev[e+2],q.ev[e+3]]);}o+=q.n;}OX.L=[];outPos({A,n,ev,cut:r.cut,m:OX.rq,nt:r.nt,P:null},OX.rq.D);}
function outPos(X,D){const j=wxGet('far');if(!j||!j.side||!webTr())return;const C=WX.far.cur,n=X.n,B=new Float32Array(n*5),A=X.A,sg=sigC(COS,LAW),bt=[];for(let i=0;i<=60;i++)bt.push(PHYS.haloBias(sg.at(10+i*0.1)*S.Dref)-1);for(let i=0;i<n;i++){const o=i*16;B[i*5]=A[o+1];B[i*5+1]=A[o+2];B[i*5+3]=A[o+4]>13?4:Math.max(1,bt[clamp(Math.round((A[o+4]-10)*10),0,60)]);B[i*5+4]=A[o+4]>12.6?Math.cbrt(3*Math.pow(10,A[o+4])/(4*Math.PI*sg.lp.rhoM)):0;B[i*5+2]=A[o+3]%16777216;}X.busy=true;const O=OX.O;
  j.side({k:'pos',o:S.webIn,key:wxKey(),N:(navigator.deviceMemory||4)>=8?2048:1024,c:C&&C.lv===2?C.c:null,D,A:B},r=>{X.busy=false;if(X.cb){X.cb(OX.O===O&&r&&!r.none?r:null);return;}if(OX.O!==O||!r||r.none){X.D0=X.D1=D;X.pt=performance.now();return;}Object.assign(X,{P:r.P,Da:r.Da,Db:r.Db,D0:r.Da*0.99,D1:r.Db*1.05,pm:r.pm,pt:performance.now()});if(OX.near!==X&&(!OX.near||X.m.id>OX.near.m.id)){X.old=OX.near;if(X.old)X.old.old=null;X.t0=performance.now();OX.near=X;X.ix=new Map();for(let i=0;i<n;i++)X.ix.set(A[i*16],i);}},[B.buffer]);}
/* 목록의 i번째 은하의 지금 자리 (화면의 공동 좌표) */
const outXY=(X,i,D,t,sh)=>{const p=i*4,o=i*16,A=X.A,P=X.P,f=clamp((D-X.Da)/Math.max(X.Db-X.Da,1e-9),-1,2),e=t<A[o+11]?1+2*(1-t/A[o+11]):1,s=A[o+11]<1e29?e:0;return[P[p]+(P[p+2]-P[p])*f-sh[0]+CX+A[o+5]*s,P[p+1]+(P[p+3]-P[p+1])*f-sh[1]+CY+A[o+6]*s];};
const outKeep=g=>V.sel===g||V.follow===g||V.favs.has&&V.favs.has(g)||V.sel&&V.sel.g===g||V.follow&&V.follow.g===g||V.anim&&V.anim.o===g;
const outRad=(M,F,k)=>0.085*S.vr.kR*Math.cbrt(M)*1e-3/F.a*k; /* 은하의 겉보기 반지름 어림 (화면의 점) */
/* 목록의 은하를 본 계산의 은하 물체로. A: 그 은하의 한 줄, E: 가라앉을 위성들 */
function outNew(A,E,x,y){const id=1e9+A[0],q={x,y,lF:A[7],u0:A[8],us:A[9],sd:A[10],tI:A[11]};E=E.slice().sort((a,b)=>a[0]-b[0]);const mk=()=>{const g=outMake(q,E,id);g.out.cat='X-'+(A[1]+1024)+'-'+(A[2]+1024)+'-'+(A[0]%65536);return g;},g=mk();g.out.mk=mk;return g;}
function outGal(X,i){const A=X.A.slice(i*16,i*16+16),id=1e9+A[0];let g=w2Ok()&&!V.replay?WU.m.get(id)||w2Take(id,A,X.ev.get(i)||[],X.P.slice(i*4,i*4+4),X.Da,X.Db,14):OX.live.get(id);if(g)return g;const t=VT(),D=outD(),[x,y]=outXY(X,i,D,t,outSh(D));
  g=outNew(A,X.ev.get(i)||[],x,y);g.out.X=X;g.out.i=i;outGrow(g,t,outRow);g.x=x;g.y=y;OX.live.set(id,g);return g;}
const outD=()=>Math.min(LAW.Q*FR.D,S.webIn.Dout[S.webIn.Dout.length-1]);
/* 이 화면에 이미 있는 바깥의 세계의 은하들 */
function w2In(F){if(!V.replay)return W2.s?{has:id=>{const g=WU.m.get(id);return!!g&&!g.dead;}}:OX.live;const G=F.gl;if(WU.sG!==G||WU.sN!==F.ng){WU.sG=G;WU.sN=F.ng;const q=WU.sS=new Set();for(let i=0;i<F.ng;i++)if(G[i].w2)q.add(G[i].id);}return WU.sS;}
/* 모양이 보일 만큼 가까운 은하는 물체로 만들고, 시각이 흐르면 키움 */
function outLive(F,k,t,D,now){const X=OX.near,L=OX.live,sh=outSh(D),t0=performance.now();
  if(X&&X.P&&OX.md==='list'&&k>12&&(V.replay||!w2Ok())){const c=[],inF=w2In(F);for(let i=0;i<X.n;i++){const o=i*16;if(!(X.A[o+12]>0)||X.A[o+7]<X.cut||L.has(1e9+X.A[o])||inF.has(1e9+X.A[o]))continue;const R=outRad(X.A[o+15],F,k);if(R<2)continue;const [x,y]=outXY(X,i,D,t,sh),[sx,sy]=toS(x,y);if(sx<-R-40||sy<-R-40||sx>W+R+40||sy>H+R+40)continue;c.push([Math.hypot(sx-W/2,sy-H/2)-R*3,i]);}
    c.sort((a,b)=>a[0]-b[0]);for(const q of c){outGal(X,q[1]);if(performance.now()-t0>5)break;}}
  for(const [id,g] of L){const O=g.out;if(X&&X.P&&O.X!==X){const i=X.ix.get(id-1e9);if(i!=null){O.X=X;O.i=i;}}const keep=outKeep(g);if(!V.replay&&w2Ok()&&!keep){L.delete(id);continue;}
    if(!keep&&(O.X!==X||OX.md!=='list'||outRad(g.Mh,F,k)<1.5)){L.delete(id);continue;}
    const [x,y]=outXY(O.X,O.i,D,t,sh);if(t<O.t*(1-1e-6)){const n=O.mk(),q=n.out;Object.assign(g,n,{id:g.id,_smbh:g._smbh});g.out=Object.assign(q,{mk:O.mk,X:O.X,i:O.i});}
    if(t>g.out.t+Math.min(0.1,0.02*t)){if(performance.now()-t0<12)outGrow(g,t,outRow);}else if(g.out.pt&&t>g.out.pt){g.pat=(g.pat+g.om*(t-g.out.pt))%TAU;}g.out.pt=t;g.vx=g.vy=0;g.x=x;g.y=y;}
  S.outN=L.size+8;}
/* ---------- 바깥의 세계 (W2)에 넣을 은하 고르기 ----------
   바탕: 10,000 Mpc 전체에서 고르게 뽑은 표본 (작업자가 난수 번호로 뽑아 보냄. 처음부터 끝까지 그대로). 가까이 보면: 화면 안의 은하 가운데 고르게 뽑은 것과, 모양이 보일 만큼 가까운 것 모두 */
const WU={fr:0,mt:0,m:new Map(),nw:[],busy:false,pt:0,et:0,vt:0,want:[],p1:0,back:null,bad:0,vq:null,vs:null,vL:[],vid:0,rd:0};
const sKey=x=>{x=Math.imul(x^(x>>>15),0x9E3779B1);x=Math.imul(x^(x>>>13),0x5F356495);return((x^(x>>>16))>>>0)*0.23283064365386963;}; /* outer.js와 같음 */
const w2N=()=>(navigator.deviceMemory||4)>=8?[900,600]:[450,300];
const w2Ok=()=>!WU.bad&&!!OX.O&&S.webOn&&!(window.__GVIEW||window.__GREC&&window.__GREC.on());
function w2Reset(){WU.m.clear();WU.nw=[];WU.want=[];WU.busy=false;WU.bad=0;WU.p1=0;WU.vq=WU.vs=null;WU.vL=[];WU.rd=0;w2Off();}
/* 작업자가 보낸 표본 */
function w2Rows(q){if(q.p>0)OX.p0=q.p;const L=[];for(let i=0;i<q.n;i++)L.push({A:q.A.slice(i*16,i*16+16),E:[]});for(let e=0;e<q.ev.length;e+=4)L[q.ev[e]].E.push([q.ev[e+1],q.ev[e+2],q.ev[e+3]]);for(const e of L)if(!WU.m.has(1e9+e.A[0]))WU.nw.push(e);}
/* 은하 하나를 들임: 지금까지의 역사를 따라 키운 뒤 별과 성단으로 채움 */
function w2Take(id,A,E,P,Da,Db,n,base){if(!W2.s){w2On(regR());W2.rows=outRow;W2.s.t=S.t;}if(!W2.rows)W2.rows=outRow;const t=W2.s.t,g=outNew(A,E,0,0),O=g.out;O.A=A;O.P=P;O.Da=Da;O.Db=Db;O.base=!!base;w2XY(g,outD(),t,outSh(outD()));
  O.sh=[];outGrow(g,t,outRow);if(n==null)n=Math.min(6,Math.floor(Math.random()+0.3+g.Ms/3e10));w2Add(g,n);WU.m.set(id,g);return g;}
const w2XY=(g,D,t,sh)=>{const O=g.out,A=O.A,P=O.P,f=clamp((D-O.Da)/Math.max(O.Db-O.Da,1e-9),-1,2),s=A[11]<1e29?(t<A[11]?1+2*(1-t/A[11]):1):0;g.x=P[0]+(P[2]-P[0])*f-sh[0]+CX+A[5]*s;g.y=P[1]+(P[3]-P[1])*f-sh[1]+CY+A[6]*s;};
/* 꼭 남겨야 하는 은하: 고른 것, 즐겨찾기, 병합하는 중, 문명이나 웜홀이 있는 곳 */
function w2Held(){const H=new Set(),w=W2.s;for(const c of w.civs)if(!c.dead){H.add(c.homeHist[c.homeHist.length-1][1]);if(c.star)H.add(c.star.g);}for(const o of w.exo)if(o.g)H.add(o.g);for(const o of[V.sel,V.follow,V.anim&&V.anim.o,...V.favs]){if(!o)continue;H.add(o);H.add(o.g||(o.star&&o.star.g));if(o.merging)H.add(o.merging.host);}return H;}
/* 한 걸음: 가운데가 나아간 때까지 같은 코드로 */
function w2Step(dt,now){const w=W2.s;if(!w||V.replay)return;if(!w2Ok()){if(WU.bad||!OX.O)return;w2Reset();return;}const D=outD(),sh=outSh(D),t=S.t;let mv=t>w.t||now-WU.mt>500;
  if(mv){WU.mt=now;for(const g of WU.m.values())if(!g.dead&&!g.merging)w2XY(g,D,t,sh);}
  if(t>w.t&&(++WU.fr%3===0||t>w.t*1.03)){const t0=performance.now();try{inW2(()=>{let k=0;while(S.t<t&&k++<40){const a=S.t;step(t-a,k===1?dt*3:0);if(!(S.t>a))break;}});if(!W2.xp&&LAW.whOn&&w.galaxies.length>60){W2.xp=true;inW2(exoPlace);}}catch(e){console.error('outer step',e);WU.bad=1;w2Off();WU.m.clear();return;}WU.ms=(WU.ms||0)*0.95+(performance.now()-t0)*0.05;}
  for(const [id,g] of WU.m)if(g.dead&&!g.gone&&!g.mergedInto)WU.m.delete(id);}
/* 들이고 내보내기 */
/* 중간 크기로 확대했을 때 (목록을 받지 않고 그림으로 볼 때) 화면 둘레의 표본을 더 받음 */
const w2P0=()=>OX.p0||((navigator.deviceMemory||4)>=8?3.1e-4:4.6e-4);
function w2Ask(k,D,px,py,now,nr){const p0=w2P0(),A=Math.PI*regR()*regR(),p=Math.min(1,p0*w2N()[1]/w2N()[0]*A/Math.min(W*H/k/k,A));if(!(k>0.1&&p>1.5*p0)||nr&&p>0.3){WU.p1=0;WU.vq=WU.vs=null;return;}
  WU.p1=p*1e9;const q=WU.vq;if(q&&Math.abs(px-q.cx)+W/2/k<q.w/2*1.02&&Math.abs(py-q.cy)+H/2/k<q.h/2*1.02&&q.p>p*0.99&&q.p<p*3)return;if(q&&now-q.t0<300)return;
  const w=W/k*1.7,h=H/k*1.7,[sx,sy]=outSh(D);WU.vL=[];WU.vq={id:++WU.vid,cx:px,cy:py,w,h,p:p*1.3,t0:now,D};OX.O.ask({k:'vs',id:WU.vid,x0:px-w/2-CX+sx,y0:py-h/2-CY+sy,w,h,D,p:Math.min(1,p*1.3)*1e9});}
function w2View(i,r){const q=WU.vq;if(!q||r.id!==q.id)return;WU.vL[i]=r;let n=0;for(let j=0;j<OX.O.nw;j++){if(!WU.vL[j])return;n+=WU.vL[j].n;}const A=new Float64Array(n*16),ev=new Map();let o=0;for(const u of WU.vL){A.set(u.A,o*16);for(let e=0;e<u.ev.length;e+=4){const j=o+u.ev[e];if(!ev.has(j))ev.set(j,[]);ev.get(j).push([u.ev[e+1],u.ev[e+2],u.ev[e+3]]);}o+=u.n;}WU.vL=[];if(!n)return;
  const X={A,n,ev,cut:0,m:{id:0}};X.cb=r=>{if(r&&WU.vq===q){Object.assign(X,{P:r.P,Da:r.Da,Db:r.Db});WU.vs=X;}};outPos(X,q.D);}
function w2Feed(F,k,t,D,now,out){if(V.replay||WU.bad||!OX.O||window.__GVIEW||window.__GREC&&window.__GREC.on())return;
  const on=S.webOn&&!!S.web,im=OX.md!=='list',sh=outSh(D),t0=performance.now(),N1=w2N()[1],px=V.cx-V.ox/k,py=V.cy-V.oy/k,hw=W/2/k,hh=H/2/k;
  /* 자리 묻기: 새로 온 것과, 시간이 흘러 자리의 범위를 벗어난 것 */
  if(!WU.busy&&now-WU.pt>200){const pm=WX.far.cur&&WX.far.cur.pm,L=WU.nw.filter(e=>!e.P).slice(0,3000).concat([...WU.m.values()].filter(g=>!g.dead&&(D>g.out.Db*1.05||D<g.out.Da*0.99||pm&&!g.out.pm&&now-(g.out.pt||0)>1500)).map(g=>g.out));
    if(L.length){WU.busy=true;WU.pt=now;const A=new Float64Array(L.length*16);L.forEach((e,i)=>A.set(e.A,i*16));outPos({A,n:L.length,m:{id:0},cb:r=>{WU.busy=false;const q=performance.now();if(r)L.forEach((e,i)=>{e.P=r.P.slice(i*4,i*4+4);e.Da=r.Da;e.Db=r.Db;e.pm=r.pm;e.pt=q;});else for(const e of L)e.pt=q;}},D);}}
  /* 화면 표본: 아주 가까이서는 목록에서, 중간에서는 (목록이 아직 없을 때도) 작업자에게 따로 물어. 모양이 보일 만큼 큰 것은 목록에서 모두 */
  const nr=out&&!im&&OX.near&&OX.near.P?OX.near:null;if(out)w2Ask(k,D,px,py,now,nr);else{WU.p1=0;WU.vq=WU.vs=null;}
  if(!on)return; /* 첫 은하가 생기기 전에는 자리만 미리 알아 둠 */
  const vs=WU.vs,bg=t>1?7:t<0.06?16:12;let nk=0;
  if(nr||vs){
    if(now-WU.vt>400||WU.vx!==(vs||nr)){WU.vt=now;WU.vx=vs||nr;const c=[],m=1.15,L=[];for(const X of[vs,nr])if(X){let n=0;const A=X.A;for(let i=0;i<X.n;i++){const o=i*16;if(X===nr&&(!(A[o+12]>0)||A[o+7]<X.cut))continue;const R=outRad(A[o+15],F,k),h=sKey(A[o+10]);if(X===nr&&vs&&R<2)continue;const [x,y]=outXY(X,i,D,t,sh),dx=Math.abs(x-px),dy=Math.abs(y-py);if(dx>hw*m||dy>hh*m)continue;n++;L.push([X,i,Math.max(dx/hw,dy/hh),R,h,1e9+A[o]]);}
        if(X===nr&&!WU.vq)WU.p1=Math.min(1,N1/Math.max(n,1))*1e9;}
      /* 모양이 보이는 것부터, 나머지는 차례 없이 (화면 가운데부터 채우지 않게) */
      for(const q of L)if((q[4]<WU.p1||q[3]>=2)&&!(WU.m.has(q[5])&&!WU.m.get(q[5]).gone))c.push([q[3]>=2?q[2]-q[3]*0.2-1e3:q[4],q[0],q[1]]);c.sort((a,b)=>b[0]-a[0]);WU.want=c;WU.wn=L.reduce((a,q)=>a+(q[4]<WU.p1?1:0),0);}
    while(WU.want.length&&(nk++<2||performance.now()-t0<bg)){const [,X,i]=WU.want.pop(),A=X.A.slice(i*16,i*16+16),id=1e9+A[0],g=WU.m.get(id);if(g&&!g.gone)continue;if(g)w2Back(g);else w2Take(id,A,X.ev.get(i)||[],X.P.slice(i*4,i*4+4),X.Da,X.Db,outRad(A[15],F,k)>12?14:null);}}
  else WU.want=[];
  WU.rd=nr||vs?1-Math.min(1,WU.want.length/Math.max(WU.wn,1)):0; /* 화면 표본 가운데 이미 들어온 몫 (난수가 작은 것부터 들어옴) */
  /* 바탕 표본 */
  while(WU.nw.length&&(nk++<1||performance.now()-t0<bg)){let i=WU.nw.length-1;while(i>=0&&!WU.nw[i].P)i--;if(i<0)break;const e=WU.nw[i];WU.nw[i]=WU.nw[WU.nw.length-1];WU.nw.pop();const id=1e9+e.A[0];if(!WU.m.has(id))w2Take(id,e.A,e.E,e.P,e.Da,e.Db,null,true);}
  /* 화면에서 멀어진 것은 내보냄 */
  if(now-WU.et>700&&W2.s){WU.et=now;const H=w2Held(),big=W2.s.galaxies.length>w2N()[0]+N1*2.5;let n=0;for(const [id,g] of WU.m){if(g.out.base||g.dead||g.sats.length||g.bhBin||H.has(g))continue;const far=Math.abs(g.x-px)>hw*1.6||Math.abs(g.y-py)>hh*1.6||!nr&&!WU.vq,thin=sKey(g.out.A[10])>WU.p1*1.5&&outRad(g.Mh,F,k)<1.2;if(far||thin||big&&Math.abs(g.x-px)>hw){w2Drop(g);if(!g.lg)WU.m.delete(id);if(++n>60)break;}}}}
/* ---------- 가운데도 바깥과 같은 빽빽함으로 ----------
   가운데 500 Mpc는 은하를 하나도 빠짐없이 따라가지만 바깥은 뽑힌 은하만 따라가므로, 그대로 다 띄우면 넓이가 0.25%인 가운데에 사건이 몰려 보임.
   바깥이 함께 보일 때는 가운데 은하도 바깥과 똑같은 확률 p로 뽑아 (같은 난수 번호, 같은 문턱. 바깥 표본이 아직 들어오는 중이면 들어온 만큼만) 그 은하의 알림과 문명 표시만 보여 줌. 계산과 기록은 그대로이고, 가운데만 보일 때는 모두 보여 줌 */
const CORE={p:1,lo:0};
function coreSet(k){const dm=navigator.deviceMemory||4;CORE.p=1;if(!S.webIn||dm<3||OX.bad||WU.bad||WX.bad||typeof Worker==='undefined'||!(SK.fSF>0)||window.__GVIEW||window.__GREC&&window.__GREC.on())return;
  /* 화면에서 바깥이 차지하는 몫 */
  let c=0,o=0;const R=regR();for(let i=0;i<12;i++)for(let j=0;j<8;j++){const x=V.cx-V.ox/k+((i+0.5)/12-0.5)*W/k-CX,y=V.cy-V.oy/k+((j+0.5)/8-0.5)*H/k-CY,r=Math.hypot(x,y);if(r<BOX/2)c++;else if(r<R)o++;}
  const f=c+o?o/(c+o):1,p=clamp(Math.max(w2P0(),WU.p1/1e9*WU.rd),0,1);CORE.p=p+(1-p)*(1-clamp(f/0.15,0,1));CORE.lo=OX.md==='list'&&OX.near&&!WU.vq?OX.near.cut:OX.lo||(dm>=8?11.35:11.85);}
/* 바깥에서는 앞으로 합쳐질 짝을 합쳐지기 시작할 때 비로소 은하로 만드므로, 가운데의 짝도 그 전에는 세지 않고 합쳐지는 동안에는 큰 은하를 따름 */
const coreKey=g=>{const h=g.merging?g.merging.host||g:g;return!(h.mrg&&!h.mrg.sat&&!h.merging)&&sKey(h.vseed)<CORE.p*1e9&&h.lF>=CORE.lo;};
const coreIn=g=>CORE.p>=1||!g||g.w2||!!g.out||coreKey(g)||OX.md==='list'&&outRad(g.Mh,FR,K())>=2||outKeep(g);
/* 이 알림을 띄울지: 바깥의 것, 우주 전체의 첫 사건, 인류의 일, 고른 천체의 일은 언제나 */
const coreEv=e=>CORE.p>=1||e.w2||e.wx==null||e.pri>=5||!!(e.civ&&e.civ.human)||(e.gal?coreIn(e.gal):sKey(Math.imul(e.id,0x9E3779B1))<CORE.p*1e9);
/* 내보냈던 은하를 다시 들임 (지난 사건을 눌렀을 때나 다시 가까이 갔을 때) */
function w2Back(g){if(!g||!g.gone||!g.out||!g.out.P||!W2.s||!w2Ok())return false;g.gone=false;g.dead=false;const t=W2.s.t;if(t>g.out.t*(1+1e-9)){g.out.sh=[];outGrow(g,t,outRow);}w2XY(g,outD(),t,outSh(outD()));w2Add(g,6);WU.m.set(g.id,g);return true;}
/* 화면 기록의 끝에 바깥 은하를 덧붙임: 그리기, 누르기, 따라가기가 가운데 은하와 같아짐 */
function outAttach(F){const L=OX.live;if(!L.size)return F;const gl=[];for(const g of L.values())if(!g.dead)gl.push(g);const n=F.ng,m=gl.length;if(!m)return F;
  if(F===liveBuf&&F.gcap>=n+m){for(let i=0;i<m;i++)F.gl[n+i]=gl[i];}else{const f=new Float32Array((n+m)*GF),q=new Int32Array((n+m)*4);f.set(F.gf.subarray(0,n*GF));q.set(F.gi.subarray(0,n*4));if(F===liveBuf)F=Object.assign({},F);F.gf=f;F.gi=q;F.gl=F.gl.slice(0,n).concat(gl);}
  const no=()=>-1;for(let i=0;i<m;i++){gl[i]._fi=n+i;galRow(F,n+i,gl[i],F.t!=null?F.t:S.t,no);}F.ng=n+m;F._map=null;return F;}
/* 멀리서 본 바깥 은하의 빛 */
/* 되감았을 때는 그때보다 뒤의 모습을 그리지 않음 */
const outOk=(X,F)=>{const t=F.t!=null?F.t:VT();return t>=outT0()&&X.m.nt<=outNi(t)+1;};
function outImg(F,k,now,al){const X=OX.im;if(!X||!OX.O||!outOk(X,F))return;const a=clamp((0.80-k)/0.18,0,1)*al;if(a<=0)return;const [bx,by]=toS(CX,CY),put=(X,q)=>{const m=X.m,[x,y]=toS(m.cx,m.cy),R=m.w/2*k;ctx.globalAlpha=a*q;for(const c of X.L){if(!c)continue;ctx.save();ctx.translate(x,y);blit(c.cv,-R,-R,2*R,W/2-x,H/2-y,Math.max(W,H)/2);ctx.restore();}};
  ctx.save();ctx.beginPath();ctx.arc(bx,by,regR()*k,0,TAU);ctx.clip();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingQuality='high';const q=X.old?clamp((now-X.t0)/400,0,1):1;if(q<1)put(X.old,1-q);else if(X.old){X.old.L.forEach(outFree);X.old=null;}put(X,q);ctx.restore();ctx.globalAlpha=1;}
/* 가까이서 본 바깥 은하: 가운데 은하와 같은 점. 화면을 넓게 볼수록 무거운 것만 */
function outDots(F,k,ovK,al){const X=OX.near;if(!X||!X.P||!OX.O||OX.md!=='list'&&k<0.52||!outOk(X,F))return;const t=F.t!=null?F.t:VT(),D=Math.min(LAW.Q*F.D,S.webIn.Dout[S.webIn.Dout.length-1]),sh=outSh(D),fk=clamp((k-0.54)/0.12,0,1)*al,ox=W/2+V.ox-V.cx*k,oy=H/2+V.oy-V.cy*k,fd=ga=>galLight({tMean:ga},t),hot=k>=0.6,inF=w2In(F);
  for(let i=0;i<X.n;i++){const o=i*16,A=X.A,Ms=A[o+12];if(!(Ms>1e6))continue;const w=clamp((A[o+7]-X.cut)/0.12,0,1);if(w<=0)continue;const p=outXY(X,i,D,t,sh),sx=p[0]*k+ox,sy=p[1]*k+oy;if(sx<-30||sy<-30||sx>W+30||sy>H+30)continue;if(OX.live.has(1e9+A[o])||inF.has(1e9+A[o]))continue;
    const lm=Math.log10(Ms),d=clamp((0.95+0.62*(lm-9))*ovK,1,3.4),ci=colIdx(Ms,A[o+13]*1e-9,1),a=clamp(0.30+0.26*(lm-8.6),0.16,1)*fd(A[o+14])*w*fk;if(a<0.02)continue;DOTB[ci*DOT_N+dotBk(a)].push(sx,sy,d);
    if(lm>10.6&&k>2.5){const R=(lm-9.4)*2.6*ovK;ctx.globalAlpha=0.30*a;ctx.drawImage(GSPR[ci],sx-R,sy-R,2*R,2*R);ctx.globalAlpha=1;}
    if(hot)hits.push({x:sx,y:sy,r:12,p:1,get o(){return outGal(X,i);}});}}
/* 바깥 은하 계산의 진행을 작게 알림. 다 되면 아주 멀리서 볼 때만 개수를 적음 */
function drawOutTxt(F){if(!OX.O||V.replay||V.clean||!V.started||!(VT()>outT0()))return;const k=K(),r=Math.hypot(V.cx-CX,V.cy-CY)+Math.hypot(W,H)/2/k;if(r<BOX/2)return;let d=0,a=0,n=0;for(const q of OX.st)if(q){d+=q.d;a+=q.a;n+=q.n;}const full=OX.st.filter(q=>q).length<OX.O.nw,p=a&&!full?d/a:0,c=Math.round(n).toLocaleString('en-US');if(p>=1&&k>0.35)return;if(p>=1)OX.dn=1;if(OX.dn&&k>0.35)return;
  const T=OX.dn?XL('은하 '+c+'개를 하나씩 계산함','Every one of '+c+' galaxies computed'):XL('바깥 은하를 하나씩 계산하는 중 '+Math.floor(p*100)+'% · '+c+'개','Computing the outer galaxies one by one '+Math.floor(p*100)+'% · '+c);ctx.font=CAP_F;const w=ctx.measureText(T).width+16,x=W/2+V.ox-w/2,y=W<700&&scY?scY-54:H-176;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='rgba(6,8,16,0.62)';rrect(x,y,w,22,6);ctx.fill();ctx.fillStyle='rgba(205,214,236,0.95)';ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText(T,x+8,y+11);}
/* 보고 있는 곳을 한 칸 0.09 Mpc로 다시 풂. 화면과 시간이 멈춰 있을 때 가운데부터 한 조각(한 변 약 47 Mpc)씩 시작하고, 끝나는 대로 그 자리에 겹쳐 화면을 채움 */
const zIn=(z,x,y)=>{const b=z.bb;if(x<b[0]||x>b[1]||y<b[2]||y>b[3])return false;const E=z.E,n=E.length;let w=0;for(let i=0,j=n-2;i<n;j=i,i+=2){const y0=E[j+1],y1=E[i+1];if((y0<=y)===(y1<=y))continue;const c=(E[i]-E[j])*(y-y0)-(x-E[j])*(y1-y0);if(y1>y0){if(c>0)w++;}else if(c<0)w--;}return w!==0;};
function zoomWeb(F,k,D,px,py,vh,idle,now){const tr=S.web;if(WX.zl.length&&WX.zl[0].tr!==tr)WX.zl=[];const ok=WX.zl.filter(z=>Math.abs(z.D-D)<0.012);WX.zn=null;
  const dm=navigator.deviceMemory||4,lv=dm>=8?2:dm>=4?1:0,Lh=(lv===2?46.9:23.4)/2;if(!lv||!tr.fine||WX.bad||now<WX.zbad||k<4.5||vh>112||k>900)return ok;
  const hw=W/2/k,hh=H/2/k,seen=(a,m)=>Math.abs(a[0]-px)<hw+m&&Math.abs(a[1]-py)<hh+m,j=WX.md==='zoom'?WX.j:null,Q=j&&j.cur,new_=ok.filter(z=>Math.abs(z.D-D)<0.004);
  /* 화면에서 아직 채우지 못한 곳들 가운데 한가운데에 가장 가까운 곳 */
  const free=()=>{const st=Lh*0.38,m=Math.ceil(hw/st),n=Math.ceil(hh/st);let at=null,bd=1e9,nf=0,na=0;for(let i=-m;i<=m;i++)for(let l=-n;l<=n;l++){const x=px+clamp(i*st,-hw,hw),y=py+clamp(l*st,-hh,hh);if(Math.hypot(x-CX,y-CY)>BOX/2-6)continue;na++;if(new_.some(z=>zIn(z,x,y)||Math.hypot(z.to[0]-x,z.to[1]-y)<st*0.7))continue;nf++;const d=Math.hypot(x-px,y-py);if(d<bd){bd=d;at=[x,y];}}return{at,bd,left:na?nf/na:0};};
  if(Q&&Q.m.k==='zoom'){if(!(Q.tr===tr&&seen(Q.at,Lh*0.5)&&Math.abs(Q.m.D-D)<0.02)&&idle>300)j.stop();else{WX.zn=Q.left;return ok;}}
  if(idle<700||WB.Dv>0.003||new_.length>=(lv===2?12:9))return ok;const fr=free();if(!fr.at||fr.left<0.02)return ok;
  /* 조각이 덜 겹치도록 바깥쪽으로 조금 밀어 놓음 */
  const to=fr.at;if(fr.bd>Lh*0.5){const u=Lh*0.42/fr.bd;fr.at=[fr.at[0]+(fr.at[0]-px)*u,fr.at[1]+(fr.at[1]-py)*u];}const r0=Math.hypot(fr.at[0]-CX,fr.at[1]-CY),rm=BOX/2-Lh*0.7;if(r0>rm)fr.at=[CX+(fr.at[0]-CX)*rm/r0,CY+(fr.at[1]-CY)*rm/r0];[px,py]=fr.at;vh=Math.min(vh,Lh);const left=1-fr.left;
  const J=wxGet('zoom');if(!J||J.cur)return ok;
  /* 이 자리로 모여든 물질이 처음에 있던 곳: 본 계산의 입자로 되짚음 (입자 i의 처음 자리는 번호에서 바로 나옴) */
  const [wi,wf]=webAt(tr.Ds,D),X0=tr.xs[wi],X1=tr.xs[wi+1],Y0=tr.ys[wi],Y1=tr.ys[wi+1],ox=tr.ox[wi]+(tr.ox[wi+1]-tr.ox[wi])*wf,oy=tr.oy[wi]+(tr.oy[wi+1]-tr.oy[wi])*wf,dw=v=>v-BOX*Math.round(v/BOX),d=BOX/256,tx=px-CX,ty=py-CY;let sx=0,sy=0,n=0;
  for(let w=Math.min(Math.max(vh*0.5,4),Lh);n<8&&w<60;w*=1.6){sx=sy=n=0;for(let i=0;i<tr.n;i++){const x=X0[i]+(X1[i]-X0[i])*wf-ox,rx=dw(x-tx);if(rx>w||rx<-w)continue;const y=Y0[i]+(Y1[i]-Y0[i])*wf-oy,ry=dw(y-ty);if(ry>w||ry<-w)continue;const qx=(i>>9)*d,qy=((i>>1)&255)*d;sx+=tx+rx+dw(qx-X0[i]-(X1[i]-X0[i])*wf);sy+=ty+ry+dw(qy-Y0[i]-(Y1[i]-Y0[i])*wf);n++;}}
  if(!n)return ok;const cl=BOX/512,sn=v=>3*Math.round(v/cl/3),h=lv*12,qx=sn(ox+sx/n)-h,qy=sn(oy+sy/n)-h;
  J.ask({k:'zoom',o:S.webIn,key:wxKey(),lv,qx,qy,D,lgw:150},m=>{if(!m){WX.zbad=performance.now()+6e4;return;}if(S.web!==tr)return;const N=m.N,c=gxCv(m.im,N),mk=document.createElement('canvas'),M=512;mk.width=mk.height=M;const Y=mk.getContext('2d'),s=M/m.w,E=m.edge,pt=new Path2D();for(let i=0;i<E.length;i+=2){const a=(E[i]-m.x0)*s,b=(E[i+1]-m.y0)*s;i?pt.lineTo(a,b):pt.moveTo(a,b);}pt.closePath();
    /* 가장자리 약 3 Mpc는 부드럽게 옅어져 전체 판과 이어짐 */
    Y.fillStyle='#000';Y.fill(pt);Y.globalCompositeOperation='destination-out';Y.lineJoin='round';for(let i=1;i<=9;i++){Y.globalAlpha=0.26;Y.lineWidth=2*s*3.2*(1-i/10);Y.stroke(pt);}Y.globalAlpha=1;Y.lineWidth=1.5;Y.stroke(pt);
    const G=c.getContext('2d');G.globalCompositeOperation='destination-in';G.imageSmoothingQuality='high';G.drawImage(mk,0,0,N,N);let b=[1e9,-1e9,1e9,-1e9];for(let i=0;i<E.length;i+=2){const a=E[i]+=CX-ox,q=E[i+1]+=CY-oy;b=[Math.min(b[0],a),Math.max(b[1],a),Math.min(b[2],q),Math.max(b[3],q)];}
    WX.zl=WX.zl.filter(z=>Math.abs(z.D-m.D)<0.004);if(WX.zl.length>13)WX.zl.shift();WX.zl.push({tr,cv:c,mk,win:m.w,cx:m.x0+m.w/2-ox+CX,cy:m.y0+m.w/2-oy+CY,E,bb:b,to,D:m.D,t0:performance.now()});});
  if(J.cur){J.cur.at=[px,py];J.cur.tr=tr;J.cur.left=left;}return ok;}
/* 확대 계산의 진행을 작게 알림 */
function drawZoomTxt(){const c=WX.md==='zoom'&&WX.j&&WX.j.cur;if(!c||V.clean)return;const t=XL('필라멘트를 한 칸 0.09 Mpc로 계산하는 중 ','Resolving filaments on a 0.09 Mpc grid ')+Math.round(100*Math.min(c.f,0.99))+'%'+(c.left>0.01?XL(' · 화면의 ',' · ')+Math.round(c.left*100)+XL('% 채움','% of the view done'):'');ctx.font=CAP_F;const w=ctx.measureText(t).width+16,x=W/2+V.ox-w/2,y=H-176;ctx.globalAlpha=1;ctx.fillStyle='rgba(6,8,16,0.62)';rrect(x,y,w,22,6);ctx.fill();ctx.fillStyle='rgba(205,214,236,0.95)';ctx.textBaseline='middle';ctx.fillText(t,x+8,y+11);}

/* ---------- 수소 이온화의 진행 ---------- */
/* 첫 은하들의 자외선이 우주의 중성 수소를 이온화하는 동안, 이온화된 수소의 비율을 원의 오른쪽에 작게 적음 */
function drawIonPct(F){const x=F.xHI;if(F.contracting||V.clean||!(x>0.002&&x<0.998))return;const k=K(),[cx,cy]=toS(CX,CY),R=regR()*k,p=(1-x)*100,t=XL('수소 이온화','Hydrogen ionised'),n=(p<10?p.toFixed(1):Math.round(p))+'%';
  ctx.font='500 11px "IBM Plex Sans KR",sans-serif';const w=Math.max(ctx.measureText(t).width,64)+18,h=44,bx=Math.min(cx+R+10,W-w-72),by=clamp(cy-h/2,70,H-200-h);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='rgba(6,8,16,0.62)';rrect(bx,by,w,h,7);ctx.fill();ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='rgba(176,186,212,0.95)';ctx.fillText(t,bx+9,by+12);
  ctx.font='600 13px "IBM Plex Sans KR",sans-serif';ctx.fillStyle='#ffd0c4';ctx.fillText(n,bx+9,by+27);ctx.fillStyle='rgba(255,255,255,0.14)';ctx.fillRect(bx+9,by+36,w-18,2.5);ctx.fillStyle='#ff9f86';ctx.fillRect(bx+9,by+36,(w-18)*p/100,2.5);}

/* ---------- 팝업 (1초) ---------- */
let hits=[];
const smbhObj=g=>g._smbh||(g._smbh={kind:'smbh',g,id:'bh'+g.id,hist:null});
const pops=[],cosmicQ=[];let cosmicCur=null,popNow=0; // 팝업 시계: 재생 중에만 흐름 → 일시정지하면 팝업이 그대로 남음
function isFav(e){const F=V.favs;if(!F.size)return false;if(F.has(e.ref)||F.has(e.ref2)||(e.civ&&F.has(e.civ)))return true;
  if(e.ref&&e.ref.key==='sun'){const eo=earthObj();if(eo&&F.has(eo)&&EARTH_RE.test(e.title+' '+(e.detail||'')))return true;}
  if(e.contact&&(F.has(e.contact[0])||F.has(e.contact[1])))return true;if(e.ref&&e.ref.kind==='gal'&&e.ref._smbh&&F.has(e.ref._smbh)&&e.cat==='bh')return true;
  if(e.ref&&e.ref.comp&&F.has(e.ref.comp)&&(e.cat==='sn'||e.cat==='bh'))return true;
  if(e.gal&&F.has(e.gal)&&e.pri>=3&&!e.minor)return true; // 즐겨찾기한 은하 안의 주요 사건
  return false;}
const EARTH_RE=_rx[7];
function planetObj(st,p){if(!p._obj)p._obj={kind:'planet',id:'pl'+st.id+'_'+p.name,name:p.name,star:st,pl:p,get dead(){return!!st.dead;}};return p._obj;}
function earthObj(){const s=S.famous&&S.famous.sun;if(!s)return null;const pl=genPlanets(s);const e=pl&&pl.find(x=>x.name===_t[392]);return e?planetObj(s,e):null;}
function autoFav(){if(!S.real||V.replay)return;const A=V.autoFav||(V.autoFav={});const t=S.t,sun=S.famous&&S.famous.sun;
  const add=(k,o,msg)=>{A[k]=1;if(!o||V.favs.has(o))return;V.favs.add(o);toast('★ '+msg+_t[1006]);if(V.panel==='fav')renderPanel();};
  if(!A.sun&&sun&&t>=sun.tb)add('sun',sun,_t[363]);
  if(!A.earth&&sun&&t>=sun.tb+0.01)add('earth',earthObj(),_t[374]);
  if(!A.civ&&S.civs){const h=S.civs.find(c=>c.human&&c.t0<=t);if(h)add('civ',h,_t[1007]);}}
const favQ=[];
function favNotify(e){if(!isFav(e))return;if(!V.replay)SND.sfx('fav');favQ.push({e,t0:null});if(favQ.length>12)favQ.shift();}
function drawFavBar(){const bar=$('favBar');const now=performance.now(); // 실제 시간 기준: 일시정지 중에도 2초 뒤 사라짐
  for(let i=favQ.length-1;i>=0;i--){const q=favQ[i];if(q.t0!=null&&now-q.t0>=2000)favQ.splice(i,1);}
  let shown=0;for(const q of favQ){if(shown>=3)break;if(q.t0==null)q.t0=now;shown++;}
  const html=favQ.slice(0,3).map(q=>'<div class="favItem" style="--c:'+CATC[q.e.cat]+'"><span class="fs">★</span><div><b>'+esc(q.e.title)+'</b><span>'+esc(fmtGyr(q.e.t))+' · '+esc((q.e.detail||'').slice(0,90))+'</span></div></div>').join('');
  if(bar.dataset.h!==html){bar.innerHTML=html;bar.dataset.h=html;}
  const tp=html&&capB&&capB.y+capB.h>60?Math.round(capB.y+capB.h+6)+'px':'';if(bar.style.top!==tp)bar.style.top=tp;} /* 우주 크기 글자를 가리지 않게 그 아래에 */
/* 가운데는 매 프레임, 바깥은 몇 프레임에 한 번씩 나아가므로 바로바로 띄우면 빈 알림 자리를 늘 가운데가 먼저 차지함 → 바깥이 같은 때까지 나아갔을 때 함께 섞어서 띄움 */
const popQ=[];
function popFeed(ev){for(const e of ev)popQ.push(e);if(!popQ.length||W2.s&&W2.s.t<S.t&&CORE.p<1&&++popQ.w<8)return;popQ.w=0;const L=popQ.splice(0);if(W2.s&&CORE.p<1)for(let i=L.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)),a=L[i];L[i]=L[j];L[j]=a;}for(const e of L)addPopup(e,popNow);}
popQ.w=0;
function addPopup(e,now){favNotify(e);
  if(!V.cats[e.cat])return;if(e.cat==='civ'&&!V.showCiv)return;
  if(e.wx==null){if(V.ff)return;SND.ev(e);cosmicQ.push(e);if(cosmicQ.length>6)cosmicQ.shift();return;}
  if(V.ff&&e.pri<5)return;
  const p=toS(e.wx,e.wy);if(p[0]<-20||p[0]>W+20||p[1]<-20||p[1]>H+20)return;
  if(e.minor){const g=e.gal;if(!g)return;const m=gIdx(FR,g);if(m==null||gR(FR,m)<40)return;}
  if(!coreEv(e))return;
  const maxP=W<=700?4:13; // 한 번에 뜰 수 있는 기본 알림 수 (넓은 화면 13개)
  if(pops.length>=maxP){let lo=0;for(let i=1;i<pops.length;i++)if(pops[i].e.pri<pops[lo].e.pri)lo=i;if(pops[lo].e.pri>=e.pri)return;pops.splice(lo,1);}
  if(pops.length>=maxP-2&&e.pri<=1)return;
  pops.push({e,t0:now});SND.ev(e);
}
function rrect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function drawPopups(now){if(V.clean)return;
  ctx.textBaseline='middle';const placed=[];
  for(let i=pops.length-1;i>=0;i--)if(now-pops[i].t0>=POP_MS)pops.splice(i,1);
  if(!cosmicCur&&cosmicQ.length)cosmicCur={e:cosmicQ.shift(),t0:now};
  if(cosmicCur&&(now-cosmicCur.t0)>=POP_MS)cosmicCur=null;
  const list=pops.slice();if(cosmicCur)list.push(cosmicCur);
  for(const q of list){
    const age=(now-q.t0)/POP_MS,e=q.e,col=CATC[e.cat];if(q!==cosmicCur){const p=toS(e.wx,e.wy);if(p[0]<-20||p[1]<-20||p[0]>W+20||p[1]>H+20)continue;} /* 화면 밖으로 벗어난 자리의 알림은 숨김 */
    const a=age<0.08?age/0.08:age>0.8?(1-age)/0.2:1;
    let px,py;if(q===cosmicCur){px=W/2;py=Math.min(H*0.22,160);}else{[px,py]=toS(e.wx,e.wy);
      if(e.cat==='sn'){const R=(9+15*Math.min(age*8,1))*(1-age*0.45),l=Math.min(age*12,1)*Math.pow(1-age,1.3);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=l;ctx.drawImage(starSpr(age<0.4?12000:6500),px-R,py-R,2*R,2*R);ctx.globalAlpha=0.32*l;ctx.fillStyle='#fff';ctx.fillRect(px-R,py-0.4,R*2,0.8);ctx.fillRect(px-0.4,py-R,0.8,R*2);ctx.globalCompositeOperation='source-over';} /* 초신성: 은하만큼 밝은 섬광이 스러짐 */
      ctx.globalAlpha=(1-age)*(e.cat==='sn'?0.35:0.9);ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(px,py,4+age*26,0,TAU);ctx.stroke();}
    const title=e.title,sub=(e.detail||'').split(' · ')[0];
    ctx.font='600 12.5px "IBM Plex Sans KR",sans-serif';const w1=ctx.measureText(title).width;
    ctx.font='400 11px "IBM Plex Sans KR",sans-serif';const sub2=sub.length>36?sub.slice(0,35)+'…':sub;const w2=ctx.measureText(sub2).width;
    const bw=Math.max(w1,w2)+20,bh=sub2?38:24;
    let bx=clamp(px-bw/2,6,W-bw-6),by=q===cosmicCur?py:py-bh-12;
    for(const r of hudRects())if(bx<r[1]&&bx+bw>r[0]&&by<r[2])by=r[2];if(capB&&bx<capB.x+capB.w&&bx+bw>capB.x&&by<capB.y+capB.h+4&&by+bh>capB.y)by=capB.y+capB.h+4;by=clamp(by,6,H-bh-6);let clash=false;for(const r of placed){if(bx<r[0]+r[2]&&bx+bw>r[0]&&by<r[1]+r[3]&&by+bh>r[1]){clash=true;break;}}
    if(clash&&q!==cosmicCur)continue;placed.push([bx,by,bw,bh]);
    ctx.globalAlpha=a*0.94;ctx.fillStyle='rgba(8,11,20,0.9)';rrect(bx,by,bw,bh,6);ctx.fill();
    ctx.fillStyle=col;ctx.fillRect(bx,by+5,3,bh-10);
    ctx.globalAlpha=a;ctx.fillStyle='#eef1f7';ctx.font='600 12.5px "IBM Plex Sans KR",sans-serif';ctx.fillText(title,bx+10,by+(sub2?13:bh/2));
    if(sub2){ctx.fillStyle='#9aa4ba';ctx.font='400 11px "IBM Plex Sans KR",sans-serif';ctx.fillText(sub2,bx+10,by+28);}
  }
  ctx.globalAlpha=1;
}

/* ---------- 배경 ---------- */
const T_RECK=()=>2.7255/COS.aRec; // 재결합 온도
function hotFill(cv,bx,by,bR,a){if(bR<40)a*=bR/40;const s=2*bR/cv.width,pt=ctx.createPattern(cv,'repeat');pt.setTransform({a:s,b:0,c:0,d:s,e:bx-bR,f:by-bR});ctx.globalAlpha=a;ctx.imageSmoothingQuality='high';ctx.fillStyle=pt;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}
function drawBackground(F){
  const Tc=F.Tc;
  /* 뜨거운 초기 우주의 빛은 시뮬레이션 영역(공동좌표 원) 안에만 */
  const [bx,by]=toS(BOX/2,BOX/2),bR=regR()*K(),b0=Math.max(BOX/2*K(),Math.min(bR,320)); /* 멀리서는 무늬가 되풀이되어 보이지 않게 한 장을 넓게 */
  ctx.fillStyle='#03050b';ctx.fillRect(0,0,W,H);
  const ph=Math.log(Math.max(F.t,1e-40))*0.55;
  if(Tc>T_RECK()){const c=bb(Math.min(Tc,40000)),hot=hotTile(Tc,ph,lerp(0.42,0.85,clamp(3400/Tc,0,1)),9e3);
    ctx.save();ctx.beginPath();ctx.arc(bx,by,bR,0,TAU);ctx.clip();ctx.fillStyle=`rgb(${c.map(v=>v|0)})`;ctx.fillRect(0,0,W,H);if(hot)hotFill(hot,bx,by,b0,1);
    const gr=ctx.createRadialGradient(bx,by,bR*0.55,bx,by,bR);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,0.30)');ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);ctx.restore();
    const g2=ctx.createRadialGradient(bx,by,bR*0.985,bx,by,bR*1.16);g2.addColorStop(0,`rgba(${c.map(v=>v|0)},0.34)`);g2.addColorStop(0.3,`rgba(${c.map(v=>v|0)},0.12)`);g2.addColorStop(1,`rgba(${c.map(v=>v|0)},0)`);ctx.globalCompositeOperation='lighter';ctx.fillStyle=g2;ctx.beginPath();ctx.arc(bx,by,bR*1.16,0,TAU);ctx.arc(bx,by,bR,0,TAU,true);ctx.fill();ctx.globalCompositeOperation='source-over';
    V.hudOnHot=Math.hypot(150-bx,40-by)<bR&&Math.hypot(20-bx,90-by)<bR;return true;}
  const al=clamp((Tc-120)/(T_RECK()-100),0,1);
  if(al>0.002){const hot=Tc>400?hotTile(Math.max(Tc,1000),ph,0.85,9e3):null,a=0.92*Math.pow(al,1.5);ctx.save();ctx.beginPath();ctx.arc(bx,by,bR,0,TAU);ctx.clip();if(hot)hotFill(hot,bx,by,b0,a);else{ctx.fillStyle=`rgba(255,${(90+90*al)|0},50,${(a*0.7).toFixed(3)})`;ctx.fillRect(0,0,W,H);}ctx.restore();}
  return false;
}
function drawFog(F){
  if(!V.showFog)return;const x=F.xHI;if(x<0.004||F.contracting)return;
  const k=K(),[bx,by]=toS(CX,CY),R=BOX/2*k,D=LAW.Q*F.D,now=performance.now(),T=ionTile(x,0,D,7e3),q0=(T?clamp((now-IONM.t0)/600,0,1):0)*clamp((2*R-90)/160,0,1),edge=Math.hypot(W/2-bx,H/2-by)+Math.hypot(W,H)/2>R-14*k,rg=regR(),out=edge&&rg>BOX/2+1,X=WX.far,tr=S.web,fl=Math.hypot(W,H)/k<1350?2:1,I=X.ion&&X.ion.tr===tr?X.ion.r[fl]||X.ion.r[3-fl]:null,far=out&&I&&!I.bad?I:null,qf=far?clamp((now-far.t0)/600,0,1):0,q=out&&CORE.p<1&&!(I&&I.bad)?far&&far!==X.ion.r[2]?0:q0*qf:q0,ua=0.44*Math.pow(x,0.6),uc=a=>'rgba(40,24,26,'+(ua*a).toFixed(3)+')';
  ctx.save();ctx.beginPath();ctx.arc(bx,by,rg*k,0,TAU);ctx.clip();
  /* 아주 멀리서는 (성긴 지도) 가운데까지 한 장으로 그려 무늬가 같게. 지도가 아직이거나 (바깥의 지도가 아직이면 가운데도 함께), 멀리서 거품 하나하나가 보이지 않으면 고른 안개. 가운데와 바깥은 경계에서 서로 옅어지며 이어짐 */
  const a1=1-qf,a0=out?(1-q)*a1:1-q;if(a0>0||a1>0){if(a0===a1)ctx.fillStyle=uc(a0);else{const g=ctx.createRadialGradient(bx,by,R*0.94,bx,by,R);for(let i=0;i<=6;i++){const u=i/6;g.addColorStop(u,uc(a0+(a1-a0)*u*u*(3-2*u)));}ctx.fillStyle=g;}ctx.fillRect(0,0,W,H);}
  ctx.imageSmoothingQuality='high';
  if(T&&q>0){let M=T.M[0],s=2*R/M.width;if(out){const c=ionOff(0,M.width),Y=c.getContext('2d'),n=M.width,p=n/BOX,x0=T.dx*p,y0=T.dy*p;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)Y.drawImage(M,x0+i*n,y0+j*n);ionEdge(Y,n,n/2,n/2,p,false);ctx.globalAlpha=q;ctx.drawImage(c,bx-R,by-R,2*R,2*R);}
    else{const pt=ctx.createPattern(M,'repeat');pt.setTransform({a:s,b:0,c:0,d:s,e:bx-R+T.dx*k,f:by-R+T.dy*k});ctx.globalAlpha=q;ctx.fillStyle=pt;ctx.fillRect(0,0,W,H);}}
  if(qf>0){const n=far.N,ky=Math.round(x*200),p=n/far.box;let e=far.e;if(!e){const c=document.createElement('canvas');c.width=c.height=n;e=far.e={ky:-1,im:new ImageData(n,n),M:[c]};}if(e.ky!==ky){e.ky=ky;ionPaint(e,far,n,x,0);}
    /* 화면 한가운데 은하가 처음 자리에서 움직인 만큼 옮겨 그림 */
    const [wi,wf]=webAt(tr.Ds,D),dw=v=>v-BOX*Math.round(v/BOX),mv=(a,q)=>dw(a[wi]+dw(a[wi+1]-a[wi])*wf-q),X0=far.x0-mv(tr.ox,tr.q0[0]),Y0=far.y0-mv(tr.oy,tr.q0[1]);let c=e.M[0];
    if(q>0){c=ionOff(1,n);const Y=c.getContext('2d');Y.drawImage(e.M[0],0,0);Y.globalAlpha=q;ionEdge(Y,n,-X0*p,-Y0*p,p,true);Y.globalAlpha=1;}
    ctx.globalAlpha=qf;ctx.drawImage(c,bx+X0*k,by+Y0*k,far.box*k,far.box*k);}
  ctx.restore();ctx.globalAlpha=1;
}
/* 안개 두 장(가운데 · 바깥)을 경계에서 부드럽게 잇기 위한 임시 그림 */
const IOFF=[];
function ionOff(i,n){let c=IOFF[i];if(!c)c=IOFF[i]=document.createElement('canvas');if(c.width!==n)c.width=c.height=n;const Y=c.getContext('2d');Y.globalCompositeOperation='copy';Y.fillStyle='rgba(0,0,0,0)';Y.fillRect(0,0,n,n);Y.globalCompositeOperation='source-over';return c;}
function ionEdge(Y,n,x,y,p,out){const g=Y.createRadialGradient(x,y,BOX/2*0.94*p,x,y,BOX/2*p);for(let i=0;i<=6;i++){const u=i/6;g.addColorStop(u,'rgba(0,0,0,'+(1-u*u*(3-2*u)).toFixed(3)+')');}Y.globalCompositeOperation=out?'destination-out':'destination-in';Y.fillStyle=g;Y.fillRect(0,0,n,n);Y.globalCompositeOperation='source-over';}

/* ---------- 화이트홀 · 웜홀 그리기 ---------- */
const SPR_WH=sprite(150,225,255,true);
function exoPosF(F,o){if(o.kind==='cs')return csMid(o,F.t);if(o.g){const i=frameIdxOfGal(F,o.g);if(i==null||!(F.gi[i*4+1]&1))return null;return goff(F,i,o.r,o.th);}return[o.x,o.y];}
function drawWH(o,sx,sy,t,now){ // 다른 천체·사건처럼 차분하게: 작은 청백색 점과 옅은 빛무리
  const u=clamp((t-o.t0)/Math.max(o.t1-o.t0,1e-300),0,1),I=0.35+0.65*Math.pow(1-u,1.5);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=0.45*I;const R=o.src==='pbh'?3:4.5;ctx.drawImage(SPR_WH,sx-R,sy-R,2*R,2*R);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=0.9*I;ctx.fillStyle='#e6f6ff';ctx.beginPath();ctx.arc(sx,sy,o.src==='pbh'?0.9:1.3,0,TAU);ctx.fill();ctx.globalAlpha=1;
}
function drawWHRem(o,sx,sy){ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.beginPath();ctx.arc(sx,sy,2.6,0,TAU);ctx.fill();ctx.strokeStyle='rgba(255,170,90,0.7)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(sx,sy,5.2,2.1,0.5,0,TAU);ctx.stroke();}
function drawMouth(F,o,sx,sy,t,now){
  const b=wmB(o.pair,t);let R=clamp(4.5+1.3*Math.log10(b/0.01),4.5,14);const Rk=b*AU_KPC*1e-3/F.a*K();if(Rk>R)R=Math.min(Rk,Math.max(W,H));
  let col=[200,190,255];const oi=frameIdxOfGal(F,o.other.g);if(oi!=null){const q=oi*GF;col=GALCOL[colIdx(F.gf[q+9],F.gf[q+11],F.gi[oi*4+1])];}
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  const gr=ctx.createRadialGradient(sx,sy,0,sx,sy,R);gr.addColorStop(0,'rgba('+col+',0.95)');gr.addColorStop(0.5,'rgba('+col+',0.35)');gr.addColorStop(0.82,'rgba(6,4,16,0.95)');gr.addColorStop(1,'rgba(6,4,16,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(sx,sy,R,0,TAU);ctx.fill(); // 목 너머로 보이는 반대편 은하의 빛
  ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(195,165,255,0.95)';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(sx,sy,R*0.9,0,TAU);ctx.stroke(); // 아인슈타인 고리
  ctx.setLineDash([2,4]);ctx.lineDashOffset=-now/60;ctx.strokeStyle='rgba(150,120,255,0.6)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(sx,sy,R*1.45,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;
  ctx.globalCompositeOperation='source-over';
}
function drawCS(F,o,t,now){ // 우주 끈: 옅은 금빛 선 (긴 끈) · 고리 (끊어진 조각)
  const k=K(),[cx0,cy0]=toS(CX,CY),sel=V.sel===o;ctx.save();ctx.beginPath();ctx.arc(cx0,cy0,regR()*k,0,TAU);ctx.clip();ctx.globalCompositeOperation='lighter';
  if(o.loop){const te=o.tEv!=null?o.tEv:o.t1,lf=isFinite(te)?Math.max(0.04,1-(t-o.t0)/(te-o.t0)):1,R=o.ell*lf/(2*Math.PI)/F.a*k,[lx,ly]=csMid(o,t),[sx,sy]=toS(lx,ly);
    if(sx<-R-20||sy<-R-20||sx>W+R+20||sy>H+R+20){ctx.restore();return;}
    if(R<1.5){ctx.globalAlpha=0.8;ctx.fillStyle='rgb(255,214,150)';ctx.beginPath();ctx.arc(sx,sy,1.2,0,TAU);ctx.fill();}
    else{const rx=R*(1+0.12*Math.sin(now/700+o.pa)),ry=R*o.inc*(1+0.12*Math.cos(now/900+o.pa*2));
      ctx.strokeStyle='rgb(255,214,150)';ctx.globalAlpha=sel?0.3:0.13;ctx.lineWidth=3.2;ctx.beginPath();ctx.ellipse(sx,sy,rx,ry,o.pa,0,TAU);ctx.stroke();
      ctx.globalAlpha=sel?0.95:0.6;ctx.lineWidth=sel?1.4:1;ctx.beginPath();ctx.ellipse(sx,sy,rx,ry,o.pa,0,TAU);ctx.stroke();}
    hits.push({x:sx,y:sy,r:Math.max(10,Math.min(R,40)),o,p:2});ctx.restore();return;}
  /* 끈은 10,000 Mpc 전체를 가로지름. 물결은 화면에서 보이는 크기로 */
  const d=csD(o,t),ph=now/2600,pts=[],Q=regR(),um=-(V.cx-CX)*o.ny+(V.cy-CY)*o.nx,ur=Math.min(Q,Math.hypot(W,H)/k*0.75),N=140,ws=clamp(1.2/k,1,6);
  for(let i=0;i<=N;i++){const u=clamp(um,-Q,Q)-ur+2*ur*i/N,w=2.4*ws*Math.sin(u/o.w[2]/ws*TAU+o.w[0]+ph)+1.1*ws*Math.sin(u/o.w[3]/ws*TAU+o.w[1]-1.7*ph);
    pts.push(toS(CX+(d+w)*o.nx-u*o.ny,CY+(d+w)*o.ny+u*o.nx));}
  ctx.strokeStyle='rgb(255,214,150)';
  for(const [lw,al] of [[3.4,sel?0.28:0.12],[sel?1.5:1,sel?0.95:0.62]]){ctx.lineWidth=lw;ctx.globalAlpha=al;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.stroke();}
  for(let i=0;i<pts.length;i+=4){const p=pts[i];if(p[0]<0||p[1]<0||p[0]>W||p[1]>H)continue;if(Math.hypot(p[0]-cx0,p[1]-cy0)>regR()*k)continue;hits.push({x:p[0],y:p[1],r:9,o,p:2});}
  ctx.restore();
}
function drawExo(F,now){
  const X=AL('exo');if(!X||!X.length)return;const t=F.t,k0=K(),nx=k0<0.6?2+(S.exo?S.exo.length:0)*Math.pow(k0/0.6,2):1e9;let ni=0;ctx.save(); /* nx: 멀리서 볼 때는 가운데 500 Mpc의 것도 바깥과 비슷한 빽빽함으로 솎아 그림 */
  for(const o of X){o._on=false;if(!o.w2&&o.kind!=='cs'&&(ni++&~1)>=nx-1&&V.sel!==o&&!V.favs.has(o))continue;if(o.kind==='cs'){if(t>=o.t0&&t<o.t1)drawCS(F,o,t,now);continue;}if(t<o.t0)continue;const live=t<o.t1;if(!live&&!o.rem)continue;const p=exoPosF(F,o);if(!p)continue;const [sx,sy]=toS(p[0],p[1]);
    if(o.kind==='wm'){o._sx=sx;o._sy=sy;o._on=true;}
    if(sx<-90||sy<-90||sx>W+90||sy>H+90)continue;
    if(o.kind==='wh'){if(live)drawWH(o,sx,sy,t,now);else drawWHRem(o,sx,sy);}else drawMouth(F,o,sx,sy,t,now);
    hits.push({x:sx,y:sy,r:12,o,p:3});}
  ctx.globalCompositeOperation='lighter';ctx.lineWidth=1;ctx.setLineDash([3,6]);ctx.lineDashOffset=-now/80;
  for(const o of X){if(o.kind!=='wm'||o.side!=='A'||!o._on||!o.other._on)continue;const b=o.other,dx=b._sx-o._sx,dy=b._sy-o._sy,d=Math.hypot(dx,dy);if(d<4)continue;
    const sel=V.sel===o||V.sel===b;ctx.globalAlpha=sel?0.85:0.45;ctx.lineWidth=sel?1.6:1.1;ctx.strokeStyle='rgb(175,145,255)';ctx.beginPath();ctx.moveTo(o._sx,o._sy);ctx.quadraticCurveTo((o._sx+b._sx)/2-dy*0.18,(o._sy+b._sy)/2+dx*0.18,b._sx,b._sy);ctx.stroke();} // 위상적 연결(실제 경로가 아님)
  ctx.setLineDash([]);ctx.lineDashOffset=0;ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
function exoInfo(o,t){
  const acts=[exoSeen(o,t),'<button class="act" data-act="zoom">'+XL('위치 보기','Show location')+'</button>','<button class="act'+(V.follow===o?' on':'')+'" data-act="follow">'+(V.follow===o?_t[1256]:_t[1257])+'</button>'];
  const host=o.g?(liveHost(o.g)||o.g):(o.feed||null),f=[];let head=esc(o.name),type='',extra='';
  if(o.kind==='cs'){const Gm=LAW.cs,mu=Gm*1.3466e27/LAW.G,live=t>=o.t0&&t<o.t1;
    if(o.loop){const te=o.tEv!=null?o.tEv:o.t1,lf=isFinite(te)?Math.max(0,1-(t-o.t0)/(te-o.t0)):1,ell=o.ell*lf;
      type=XL('우주 끈 고리','Cosmic string loop')+(live?'':o.left?XL(' · 관측 영역을 떠남',' · left the observed region'):XL(' · 증발함',' · evaporated'));
      f.push([XL('둘레','Length'),fmtLen(ell)],[XL('질량 (μ·ℓ)','Mass (μ·ℓ)'),fmtMass(mu*ell*3.086e22/1.989e30)],
        [XL('중력파 출력 (ΓGμ²c⁵/G)','Gravitational-wave power (ΓGμ²c⁵/G)'),sci(50*Gm*Gm*3.628e52/LAW.G,2)+' W'],
        [XL('남은 수명 (αt/ΓGμ)','Remaining lifetime (αt/ΓGμ)'),!LAW.gw?XL('중력파가 없는 우주라 사라지지 않음','never: this universe has no gravitational waves'):isFinite(te)?(t<te?fmtYears((te-t)*1e9):'—'):XL('우주의 끝보다 김','longer than the universe')],
        [XL('생성','Formed'),whenStr(o.t0)],o.vb&&[XL('탄생 속도 (고유 속도 ∝ 1/a)','Birth speed (peculiar velocity ∝ 1/a)'),o.vb.toFixed(2)+' c'],o.parent&&[XL('떨어져 나온 끈','Parent string'),ref(o.parent,o.parent.name)]);
      extra='<p class="note">'+esc(XL('긴 끈이 스스로 꼬여 교차하면 그 부분이 고리로 끊어져 나옵니다. 고리는 거의 빛의 속도로 진동하며, 끝이 순간적으로 빛의 속도에 닿는 첨점(cusp)에서 중력파 섬광을 냅니다. 우주 팽창을 따라 커지지 않으므로 공동 좌표에서는 점점 작아 보입니다. 태어날 때 빛의 약 0.1배로 날아가지만, 팽창 때문에 그 속도는 1/a로 줄어듭니다.','When a long string twists and crosses itself, that part breaks off as a loop. Loops oscillate at nearly the speed of light and emit bursts of gravitational waves from cusps, points that momentarily reach light speed. They do not grow with cosmic expansion, so they look smaller and smaller in comoving coordinates. They fly off at about 0.1 c, but expansion slows them as 1/a.'))+'</p>';}
    else{const g4=csGamma(o.vc);type=XL('우주 끈 (긴 끈)','Cosmic string (long string)')+(live?'':XL(' · 관측 영역을 떠남',' · left the observed region'));
      f.push([XL('장력 Gμ/c²','Tension Gμ/c²'),sci(Gm,3)],[XL('선밀도 μ = Gμ·c²/G','Linear density μ = Gμ·c²/G'),sci(mu,2)+' kg/m'],
        [XL('대칭 깨짐 에너지 η ≈ √(Gμ)·m_P','Symmetry-breaking scale η ≈ √(Gμ)·m_P'),sci(Math.sqrt(Gm)*1.22e19,2)+' GeV'],
        [XL('속도','Speed'),o.vc.toFixed(2)+' c (γ = '+g4.toFixed(3)+')'],[XL('결손각 8πGμ','Deficit angle 8πGμ'),fmtArc(8*Math.PI*Gm*206265)],
        [XL('항적 속도 4πGμγv','Wake velocity 4πGμγv'),sci(4*Math.PI*Gm*g4*o.vc*2.998e5,2)+' km/s'],
        [XL('항적의 가스 가열 (3μm_p·u²/16k)','Wake shock heating (3μm_p·u²/16k)'),sci(13.6*Math.pow(4*Math.PI*Gm*g4*o.vc*2.998e5,2),2)+' K'],
        [XL('끊어 낸 고리','Loops chopped off'),String(o.loops)],[XL('나타남','Appeared'),whenStr(o.t0)],!live&&isFinite(o.t1)&&[XL('떠남','Left'),whenStr(o.t1)]);
      extra='<p class="note">'+esc(XL('원자핵보다 가늘지만 1 m에 수십억억억 kg이 담긴 끈입니다. 끈 둘레의 공간은 원뿔을 펼친 모양이라, 뒤쪽 은하에서 오는 빛이 양쪽으로 돌아와 같은 은하가 두 번 보입니다. 단, 끈에서 각도 8πGμ 안쪽에 있는 은하만 그렇습니다. 끈이 지나간 자리에서는 양쪽 물질이 서로를 향해 끌려와 얇은 판을 이루는 항적이 생깁니다. 그 속도는 1 km/s 안팎이라 이미 생긴 은하는 그대로이고, 아직 은하가 되지 못한 헤일로의 붕괴를 앞당기거나 재전리 전 차가운 가스를 데우는(21 cm 신호) 정도입니다. 선의 흔들림은 실제 끈의 작은 꼬임을 나타낸 것입니다. 실제 끈은 빛을 내지 않아 눈에 보이지 않으며, 금빛 선은 위치를 알려 주는 표시입니다. 진짜로는 은하의 이중 상과 우주배경복사 온도의 계단으로만 알아챌 수 있습니다. 끈이 거의 곧게 그려진 것은, 긴 끈은 우주 지평선 크기마다 방향이 바뀌는 들쭉날쭉한 모양인데 이 관측 영역이 지평선보다 작아서 그 한 토막만 보이기 때문입니다.','Thinner than an atomic nucleus, yet each metre holds an enormous mass. Space around the string is a flattened cone, so light from a galaxy behind it comes around both sides and the same galaxy is seen twice, but only within an angle 8πGμ of the string. Behind a moving string, matter on both sides is pulled together into a thin sheet, the wake. It moves at around 1 km/s, so existing galaxies are untouched; it can only bring forward the collapse of halos that have not yet become galaxies, or heat cold gas before reionization (a 21 cm signal). The wiggles show the small-scale kinks real strings carry. A real string gives off no light and would be invisible; the golden line only marks where it is. In reality it would be noticed only through double images and a step in the CMB temperature. It is drawn nearly straight because a long string changes direction about once per horizon length, and the observed region is smaller than the horizon, so only one segment shows.'))+'</p>';}
  }else if(o.kind==='wh'){const pre=t<o.t0,live=!pre&&t<o.t1,rs=2.95*o.M*LAW.G;
    type=XL('화이트홀','White hole')+' – '+(o.src==='prim'?XL('원시 (지연된 핵)','primordial (lagging core)'):o.src==='pbh'?XL('원시 블랙홀의 반등','bounced primordial black hole'):XL('블랙홀의 양자 반등','quantum bounce of a black hole'))+(pre?XL(' · 아직 분출 전',' · not yet erupted'):live?XL(' · 분출 중',' · erupting'):o.rem&&t>=o.rem.t?XL(' · 블랙홀로 붕괴함',' · collapsed to a black hole'):XL(' · 분출 끝',' · eruption over'));
    f.push([_t[1309],o.src==='pbh'?sci(o.M*1.989e30,2)+' kg ('+fmtMass(o.M)+')':fmtMass(o.M)],[XL('지평선 반지름','Horizon radius'),rs/1.496e8>0.05?(rs/1.496e8).toFixed(rs/1.496e8<10?3:1)+' AU':rs>1e-3?sci(rs,3)+' km':sci(rs*1e5,3)+' cm'],
      [XL('내뿜는 에너지 (Mc²)','Energy released (Mc²)'),sci(o.M*1.79e54,2)+' erg'],[XL('분출 시작','Eruption began'),whenStr(o.t0)],
      [XL('상태','State'),pre?XL('아직 분출 전 · ','Not yet erupted · ')+fmtYears((o.t0-t)*1e9)+XL(' 뒤',' from now'):live?XL('물질과 빛을 밖으로만 내보내는 중 · 끝까지 ','Only emitting matter and light · about ')+fmtYears((o.t1-t)*1e9)+XL(' 남음',' left'):o.rem?XL('이어들리 불안정성으로 블랙홀이 됨 (','Became a black hole via the Eardley instability (')+fmtMass(o.rem.M)+')':XL('플랑크 크기 잔해만 남음','Only a Planck-size remnant remains')],
      host&&[o.g?_t[1312]:XL('가스를 받은 은하','Galaxy fed with gas'),ref(host,host.name)]);
    extra='<p class="note">'+esc(o.src==='prim'?XL('빅뱅 때 팽창이 늦게 시작된 영역(노비코프 1964·네만 1965)이 뒤늦게 터져 나온 것입니다. 시간을 거꾸로 돌린 블랙홀이라 지평선 안으로는 빛조차 들어갈 수 없습니다. 바깥에 쌓인 물질이 청색이동해 결국 블랙홀로 무너집니다(이어들리 1974).','A region whose Big Bang expansion started late (Novikov 1964, Ne\'eman 1965) bursting out belatedly. As a time-reversed black hole, not even light can enter its horizon. Matter piling up outside gets blueshifted until it collapses into a black hole (Eardley 1974).')
      :XL('루프 양자중력에서는 붕괴하던 물질이 플랑크 밀도에서 튕겨 나와 블랙홀이 화이트홀로 바뀝니다(해거드·로벨리 2015). 걸리는 시간 τ ≈ 4k·(M/m_P)²·t_P (k = 0.05)는 질량의 제곱에 비례해, 질량의 세제곱에 비례하는 호킹 증발보다 훨씬 먼저 일어납니다.','In loop quantum gravity, collapsing matter rebounds at Planck density and the black hole turns into a white hole (Haggard & Rovelli 2015). The time τ ≈ 4k·(M/m_P)²·t_P (k = 0.05) grows as M², so it happens long before Hawking evaporation, which grows as M³.'))+'</p>';
  }else{const P=o.pair,live=t<o.t1,b=wmB(P,t),mEx=0.5*b*1.496e11*1.346e27/1.989e30;
    type=XL('통과 가능한 웜홀 (모리스–손) · 입구 ','Traversable wormhole (Morris–Thorne) · mouth ')+o.side+(live?'':P.state==='cpc'?XL(' · 연대기 보호로 파괴됨',' · destroyed by chronology protection'):XL(' · 붕괴함',' · collapsed'));
    const oh=liveHost(o.other.g)||o.other.g;
    f.push([XL('반대편 입구','Other mouth'),ref(o.other,o.other.name)+' <span class="mut">('+esc(oh.name)+')</span>'],host&&[_t[1312],ref(host,host.name)],
      [XL('목 반지름','Throat radius'),(b<1e5?sci(b,3)+' AU':sci(b*AU_KPC,3)+' kpc')+(COS.rip&&live?XL(' · 팬텀 에너지로 커지는 중',' · growing on phantom energy'):'')],
      [XL('필요한 이색 물질','Exotic matter needed'),'≈ −'+fmtMass(mEx)+' <span class="mut">(−b·c²/2G · '+XL('널 에너지 조건 위반','violates the null energy condition')+')</span>'],
      [XL('생성','Formed'),whenStr(P.t0)]);
    if(live){const lt=P.lt,dT=Math.abs(P.dTau);
      f.push([XL('입구 사이 빛의 이동 시간','Light-travel time between mouths'),isFinite(lt)?fmtYears(lt):'—'],[XL('웜홀로 건너는 시간','Time to cross the throat'),XL('약 ','about ')+fmtGyr(b*1.496e8*2/3e5/3.156e16)+XL(' (빛의 속도 기준)',' (at light speed)')],
        [XL('두 입구의 시간 차','Time shift between mouths'),fmtYears(dT)+(isFinite(lt)&&lt>0?' <span class="mut">('+XL('타임머신 문턱의 ','')+(dT/lt*100<0.01?sci(dT/lt*100,2):(dT/lt*100).toPrecision(2))+'%'+XL('',' of the time-machine threshold')+')</span>':'')],
        isFinite(P.tEnd)&&[XL('예상 수명','Expected lifetime'),XL('이색 물질이 버티는 동안 · 약 ','while the exotic matter lasts · about ')+fmtYears((P.tEnd-P.t0)*1e9)]);}
    else f.push([XL('닫힘','Closed'),whenStr(P.tClose)]);
    extra='<p class="note">'+esc(XL('목 너머로 반대편 은하의 빛이 보입니다. 점선은 실제 경로가 아니라 두 입구가 시공간의 지름길로 이어져 있다는 표시입니다. 두 입구는 놓인 중력 퍼텐셜과 움직임이 달라 시계가 조금씩 어긋나고(모리스·손·유르트세버 1988), 그 차이가 빛의 이동 시간을 넘으려 하면 웜홀이 부서집니다(호킹 1992).','The far galaxy\'s light shows through the throat. The dashed line is not a real path; it marks that the two mouths are joined by a shortcut through spacetime. Different gravitational potentials and motions make the two mouths\' clocks drift apart (Morris, Thorne & Yurtsever 1988); if the shift approaches the light-travel time, the wormhole is destroyed (Hawking 1992).'))+'</p>';}
  return{head,type,fields:rows(f),acts:acts.join(''),extra};
}

/* ---------- 메인 렌더 ---------- */
let labs=[];
/* 시계와 단추가 놓인 자리: 지도 위 글자가 겹치지 않게 피함 (1초에 한 번만 잼) */
let hudBox=null,hudAt=-1e9,scY=0,scAt=-1e9;
/* 축척: 화면의 1 cm가 지금 우주에서 실제로 얼마나 되는 거리인지 (공동 좌표가 아니라 그 순간의 거리). 브라우저는 화면의 실제 크기를 알려 주지 않으므로, 손으로 만지는 화면은 1 cm = 56픽셀, 그 밖은 96 dpi로 어림함 (기기에 따라 10%쯤 다름) */
const CMPX=(()=>{try{return matchMedia('(pointer:coarse)').matches?56:96/2.54;}catch(e){return 96/2.54;}})();
const fmtScale=m=>{const au=m/4.848e-12,f=(x,u)=>(x>=1e4||x<1e-3?sci(x,3):x>=100?Math.round(x).toLocaleString('en-US'):String(+x.toPrecision(3)))+' '+u;return m>=1?f(m,'Mpc'):m>=1e-3?f(m*1e3,'kpc'):m>=1e-8?f(m*1e6,'pc'):au>=0.01?f(au,'AU'):f(au*1.496e8,'km');};
function drawScale(ink){if(V.clean||!V.started||!FR)return;const n=performance.now();if(n-scAt>1000){scAt=n;const b=$('bottom').getBoundingClientRect();scY=b.top>H*0.4?b.top:H-130;}
  const m=CMPX*(sysOn()?AU_MPC/pxAU():FR.a/K());if(!(m>0)||!isFinite(m))return;const x=16,y=scY-10,t='1cm: '+fmtScale(m);ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.font='600 12px "IBM Plex Sans KR",sans-serif';ctx.textBaseline='middle';ctx.textAlign='left';ctx.lineJoin='round';
  const go=()=>{ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x,y);ctx.lineTo(x+CMPX,y);ctx.lineTo(x+CMPX,y-5);ctx.stroke();};if(!ink){ctx.strokeStyle='rgba(4,6,12,0.75)';ctx.lineWidth=4;go();ctx.lineWidth=3;ctx.strokeText(t,x+CMPX+9,y-2);}
  ctx.strokeStyle=ctx.fillStyle=ink||'rgba(226,232,246,0.95)';ctx.lineWidth=1.6;go();ctx.fillText(t,x+CMPX+9,y-2);ctx.restore();}
function hudRects(){const n=performance.now();if(!hudBox||n-hudAt>1000){hudAt=n;hudBox=['hud','topbtns'].map(i=>{const r=$(i).getBoundingClientRect();return[r.left,r.right,r.bottom+4];});}return hudBox;}
function labOK(x,y,w){for(const l of labs)if(x<l[0]+l[2]+4&&x+w+4>l[0]&&Math.abs(y-l[1])<13)return false;for(const r of hudRects())if(x<r[1]&&x+w>r[0]&&y-7<r[2])return false;labs.push([x,y,w]);return true;}
/* 우주의 지름과 팽창·수축 속도: 늘 원의 위쪽에 둠. 위쪽 정보나 단추와 겹치면 줄을 나누고, 그래도 겹치면 바로 아래로 내려 우주 그림 위에 겹쳐 씀 */
const CAP_F='500 11.5px "IBM Plex Sans KR",sans-serif';let capB=null;
function layCap(F,cx,yb,on){capB=null;if(!on)return;ctx.font=CAP_F;const part=boundTxt(F).split(' · '),lh=16,mw=W-20;let best=null;
  for(let n=1;n<=part.length;n++){const L=[];for(let i=0;i<n;i++){const q=part.slice(Math.round(i*part.length/n),Math.round((i+1)*part.length/n)).join(' · ');if(q)L.push(q);}
    const w=Math.max(...L.map(q=>ctx.measureText(q).width))+16;if(w>mw&&n<part.length)continue;const h=L.length*lh+6,x0=clamp(cx-w/2,6,Math.max(6,W-w-6)),x1=hudRects()[0][1]+6;
    for(const x of x1>x0&&x1-x0<120&&x1+w<W-6?[x0,x1]:[x0]){let y=Math.max(6,yb-h); /* 가운데가 막히면 왼쪽 정보의 바로 옆으로 조금 비켜 봄 */
      for(let k=0;k<2;k++)for(const r of hudRects())if(x<r[1]&&x+w>r[0]&&y<r[2])y=r[2]+2;
      if(!best||y+h<best.y+best.h-8)best={L,x,y,w,h,lh};}}
  capB=best;if(best)best.L.forEach((q,i)=>labs.push([best.x,best.y+3+lh*(i+0.5),best.w]));}
function drawCap(){const b=capB;if(!b)return;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='rgba(6,8,16,0.62)';rrect(b.x,b.y,b.w,b.h,6);ctx.fill();
  ctx.font=CAP_F;ctx.fillStyle='rgba(205,214,236,0.95)';ctx.textBaseline='middle';ctx.textAlign='center';b.L.forEach((q,i)=>ctx.fillText(q,b.x+b.w/2,b.y+3+b.lh*(i+0.5)));ctx.textAlign='left';}
/* 은하의 별빛 세기: 별 형성이 끝나고 적색왜성까지 꺼지면 은하는 어두워짐. (항성 수명 배율 반영)
   ~1000억 년까지 그대로 → 적색왜성이 다 꺼지는 약 10¹⁴년(×수명 배율)에 거의 0 → 백색왜성까지 식는 10¹⁵년 이후 완전히 깜깜 */
function starlightF(t){const ts=Math.max(1e-30,starK(LAW).TK*Math.pow(LAW.G,-3.75)),x=t/(100*ts);if(x<=1)return 1;const L=1-Math.log10(x)/3.3;return L<=0?0:Math.pow(L,1.6);}
function render(F,now){
  hits=[];labs=[];capB=null;LS.clear();
  const bright=drawBackground(F);document.body.classList.toggle('bright',bright&&!!V.hudOnHot);
  if(bright){drawScale('rgba(43,20,5,0.9)');drawPopups(popNow);gxTick();return;}
  {const ss=sysOn();if(ss){drawSystem(F,ss,now);drawScale();drawPopups(popNow);gxTick();return;}}
  const k=K();
  { // 시뮬레이션 영역 경계 (원형)
    const [cx0,cy0]=toS(BOX/2,BOX/2),Rf=regR()*k;
    if(Rf<Math.hypot(W,H)*2){ctx.fillStyle='rgba(0,0,0,0.6)';ctx.beginPath();ctx.rect(0,0,W,H);ctx.moveTo(cx0+Rf,cy0);ctx.arc(cx0,cy0,Rf,0,TAU,true);ctx.fill('evenodd');
      ctx.strokeStyle='rgba(150,165,200,0.4)';ctx.lineWidth=1;ctx.setLineDash([6,6]);ctx.beginPath();ctx.arc(cx0,cy0,Rf,0,TAU);ctx.stroke();ctx.setLineDash([]);}
    layCap(F,cx0,cy0-Rf-6,true);
  }
  if(V.showDM&&S.web)farMap(F,k,0.4+0.6*starlightF(F.t!=null?F.t:VT()));
  if(S.webOn)outTick(F,k,now);
  // 우주 거미줄: 암흑물질 밀도 지도 (가까이 갈수록 옅어지고, 은하마다의 헤일로가 드러남)
  if(V.showDM){const dmK=0.4+0.6*starlightF(F.t!=null?F.t:VT());
    {const C=WX.far.cur,q=C?clamp((now-C.t0)/500,0,1):0;V.coreA=!C?1:C.hole?(WX.far.old&&!WX.far.old.hole?q:1):(WX.far.old&&WX.far.old.hole||!WX.far.old?1-q:0);}
    if(k<900&&S.web&&V.coreA>0)webMap(F,k,V.coreA*dmK*clamp(1.12-0.40*Math.log10(Math.max(k,1)),0.10,1)*(CORE.p<1&&F.t<0.3?WX.far.on?clamp((performance.now()-WX.far.on)/500,0,1):0:1)); /* 처음 몇 초, 바깥의 거미줄이 아직이면 가운데만 먼저 보이지 않게 함께 나타남 */
    if(k>5){ctx.globalCompositeOperation='lighter';const gk=Math.cbrt(LAW.G)*0.22*1.6*k,ox=W/2+V.ox-V.cx*k,oy=H/2+V.oy-V.cy*k,ha=clamp((Math.log10(k)-0.7)/0.9,0,1)*0.24*dmK;
      for(let i=0;i<F.ng;i++){const o=i*GF,R=gk*Math.cbrt(F.gf[o+12]/1e12);if(R<4||R>W*2)continue;const sx=ox+F.gf[o]*k,sy=oy+F.gf[o+1]*k;if(sx<-R||sy<-R||sx>W+R||sy>H+R)continue;
        ctx.globalAlpha=ha*clamp((W*2-R)/W,0,1);ctx.drawImage(SPR_HALO,sx-R,sy-R,2*R,2*R);}
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}}
  /* 점으로 보이는 은하는 차례가 상관없어 바로 처리하고, 모양이 보이는 은하만 작은 것부터 차례로 그림 */
  const vis=[],lab=[],big=new Uint8Array(F.ng),gf=F.gf,giA=F.gi,ox=W/2+V.ox-V.cx*k,oy=H/2+V.oy-V.cy*k;big.any=false;
  for(const b of DOTB)b.length=0;
  const cpx=BOX*k,fz=clamp(Math.pow(cpx/330,1.6),0.02,1),tiny=cpx<170,fo=OX.O&&OX.im&&k<0.66?clamp((0.66-k)/0.1,0,1):0,fe=1/Math.max(1,0.082/(k*k)),fc=OX.O&&OX.im&&OX.im.m.cen&&outOk(OX.im,F)||CORE.p<1&&OX.O&&!OX.im?clamp((0.62-k)/0.07,0,1):k<0.3?1-0.75*clamp((k-0.06)/0.24,0,1):0; /* fc: 가운데 은하의 빛도 그 그림에 들어 있으므로 점은 그리지 않음 (첫 그림을 만드는 동안에도 가운데만 먼저 보이지 않게) */ /* fo: 바깥 은하의 그림과 같은 밝기로 (무거운 헤일로만) */ /* 아주 멀리서는 은하가 있는 가운데가 작아지므로 은하의 빛도 그만큼 옅게 하고, 이름과 표시는 숨김 */
  outImg(F,k,now,1);
  ctx.globalCompositeOperation='lighter';
  const ovK=clamp(0.5+0.5*(Math.log(Math.max(k,1e-9)/1.5)/Math.log(20)),0.5,1); /* 멀리서 볼 때는 점을 작고 옅게 해 우주 거미줄이 보이게 */
  for(let i=0;i<F.ng;i++){const o=i*GF,fl=giA[i*4+1];if(!(fl&1))continue;const sx=gf[o]*k+ox,sy=gf[o+1]*k+oy,rs=gR(F,i),m=Math.max(rs*1.5,30);if(sx<-m||sy<-m||sx>W+m||sy>H+m)continue;
    const Ms=gf[o+9];const far=tiny&&!F.gl[i].w2,fq=!F.gl[i].w2&&V.sel!==F.gl[i]&&(k<0.6||CORE.p<1&&!coreIn(F.gl[i]));if(V.showLabels&&(!fq||k>=0.6&&F.gl[i].script)&&(rs>10||(fl&64)||Ms>2e10)&&(lab.length<16||Ms>lab[15][4])){let j=lab.length;while(j>0&&lab[j-1][4]<Ms)j--;lab.splice(j,0,[i,sx,sy,rs,Ms]);if(lab.length>16)lab.pop();} /* 이름을 적을 무거운 은하 16개 */
    if(rs>=2.4){vis.push([i,sx,sy,rs]);continue;}
    const g=F.gl[i];if(k<14&&g.loc&&!(fl&4)&&V.sel!==g)continue; /* 우리 은하 둘레에만 있는 왜소은하는 멀리서는 그리지 않음 */
    /* 점으로 보이는 은하: 밝기와 크기는 별 질량에 따라 */
    const lm=Ms>0?Math.log10(Math.max(Ms,1e5)):5,d=clamp((0.95+0.62*(lm-9))*ovK,1,3.4),ci=colIdx(Ms,gf[o+11],fl),al=clamp(0.30+0.26*(lm-8.6),0.16,1)*gf[o+20]*(fl&256?0.3:1)*(fo?lerp(fz,(gf[o+12]>1.6e11?0.55:0.06)*fe,fo):fz)*(1-fc);if(al>0.012)DOTB[ci*DOT_N+dotBk(al)].push(sx,sy,d);
    if(lm>10.6&&k>2.5){const R=(lm-9.4)*2.6*ovK;ctx.globalAlpha=0.30*al;ctx.drawImage(GSPR[ci],sx-R,sy-R,2*R,2*R);ctx.globalAlpha=1;}
    if(far)continue;if((fl&4)&&!fq)drawQso(g,sx,sy,rs,gf[o+7],lm);
    hits.push({x:sx,y:sy,r:12,o:g,p:1});}
  outDots(F,k,ovK,1);
  vis.sort((a,b)=>a[3]-b[3]);
  for(const [i,sx,sy,rs] of vis){
    const o=i*GF,fl=giA[i*4+1],Ms=gf[o+9],lm=Ms>0?Math.log10(Math.max(Ms,1e5)):5,g=F.gl[i];
    if(k<14&&g.loc&&rs<2.5&&!(fl&4)&&V.sel!==g)continue;
    drawGal(F,i,sx,sy,rs,now);
    if((fl&8)&&rs>=2.5)drawStream(F,i,rs);
    if(fl&4)drawQso(g,sx,sy,rs,gf[o+7],lm);
    hits.push({x:sx,y:sy,r:Math.max(12,Math.min(rs,60)),o:g,p:1});
    if(rs>=18){big[i]=rs>=28?2:1;big.any=true;}
  }
  ctx.globalCompositeOperation='lighter';
  for(let c=0;c<DOTB.length;c++){const b=DOTB[c];if(!b.length)continue;const col=GALCOL[(c/DOT_N)|0];ctx.globalAlpha=DOT_AL[c%DOT_N];ctx.fillStyle='rgb('+col[0]+','+col[1]+','+col[2]+')';ctx.beginPath();
    for(let j=0;j<b.length;j+=3){const x=b[j],y=b[j+1],s=b[j+2];if(s<1.7)ctx.rect(x-s/2,y-s/2,s,s);else{const q=s*0.29;ctx.rect(x-s/2,y-q,s,2*q);ctx.rect(x-q,y-s/2,2*q,s/2-q);ctx.rect(x-q,y+q,2*q,s/2-q);}}ctx.fill();}ctx.globalAlpha=1; /* 3픽셀 가까운 점은 십자 꼴로 이어 둥글게 */
  ctx.globalCompositeOperation='source-over';
  drawFog(F);
  drawNebulae(F,big);
  LS.draw(F,vis,now);LS.fx(F,now);
  drawStars(F,big);
  drawCivs(F);
  drawExo(F,now);
  if(V.hq!==false)mainBloom();
  for(const [i,sx,sy,rs] of vis){const Mbh=F.gf[i*GF+10];if(rs<45||Mbh<=0)continue;const g=F.gl[i],fl=F.gi[i*4+1],o=smbhObj(g);if(fl&4){hits.push({x:sx,y:sy,r:12,o,p:4});continue;}const r=clamp(rs*0.004,1.4,5),pa=F.gf[i*GF+7],al=clamp((rs-45)/250,0.15,0.75);
    /* 실제 크기는 한 점보다 훨씬 작아, 누를 수 있는 작은 표시로만 그림: 검은 그림자와 달아오른 부착 원반 */
    ctx.globalAlpha=al;ctx.fillStyle='#000';ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();ctx.strokeStyle='rgba(255,176,104,0.95)';ctx.lineWidth=Math.max(0.8,r*0.35);ctx.beginPath();ctx.ellipse(sx,sy,r*2,r*0.65,pa,0,TAU);ctx.stroke();
    if(fl&32){const ph=(g.bhPh||0)+now/300,d=r*3;ctx.fillStyle='#000';ctx.beginPath();ctx.arc(sx+Math.cos(ph)*d,sy+Math.sin(ph)*d,r*0.7,0,TAU);ctx.fill();ctx.stroke();}
    ctx.globalAlpha=1;hits.push({x:sx,y:sy,r:12,o,p:4});}
  if(V.showLabels){ctx.font='500 11px "IBM Plex Sans KR",sans-serif';ctx.textBaseline='middle';
    for(const [i,sx,sy,rs] of lab){const g=F.gl[i];const off=Math.max(rs*0.9,6)+4;const lx=sx+off,ly=sy-off*0.5,lw=ctx.measureText(g.name).width;if(!labOK(lx,ly,lw))continue;ctx.fillStyle=g.script?'rgba(255,214,150,0.92)':'rgba(205,214,232,0.72)';ctx.fillText(g.name,lx,ly);}}
  if(V.sel){const p=selPos(V.sel);if(p){const [sx,sy]=toS(p[0],p[1]);let r=9;if(V.sel.kind==='gal'){const i=gIdx(F,V.sel);r=i!=null?Math.max(10,Math.min(gR(F,i)*1.1,W)):10;}
    ctx.strokeStyle='rgba(255,200,110,0.9)';ctx.lineWidth=1.2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.stroke();ctx.setLineDash([]);}}
  for(const o of V.favs){const p=selPos(o);if(!p)continue;const [sx,sy]=toS(p[0],p[1]);if(sx<-20||sy<-20||sx>W+20||sy>H+20)continue;ctx.font='700 12px "IBM Plex Sans KR",sans-serif';ctx.fillStyle='#ffd166';ctx.textBaseline='middle';ctx.fillText('★',sx-4,sy-12);}
  drawGod(now);
  if(V.placing){ctx.fillStyle='rgba(255,191,94,0.08)';ctx.fillRect(0,0,W,H);}
  drawCap();drawIonPct(F);drawZoomTxt();LS.txt();drawScale();drawOutTxt(F);drawPopups(popNow);
  gxTick();
}
/* ---------- 신 (모드) : 위치·이동·실제 시간 7초 주기 행동 ---------- */
const GT={acc:0,wander:null,wanderT:0,evalT:0,prot:null};
const GOD_GOAL={bless:_t[1008],create:_t[1009],mortal:_t[1010],meet:_t[1011]};const GOD_CD=7; /* 실시간 행동 주기 (초) */
function godOn(){return MODE.god&&V.started;}
function framePos(g){const F=FR;if(!F)return null;const i=gIdx(F,g);return i!=null?[F.gf[i*GF],F.gf[i*GF+1]]:null;}
function godNearGal(x,y,n){const F=FR,out=[];if(!F)return out;for(let i=0;i<F.gl.length;i++){const g=F.gl[i];if(!g||g.dead||!g.formed||g.w2)continue;const d=Math.hypot(F.gf[i*GF]-x,F.gf[i*GF+1]-y);out.push([d,g]);}
  out.sort((a,b)=>a[0]-b[0]);return out.slice(0,n).map(a=>a[1]);}
function godWanderP(now,force){let p=GT.wander?framePos(GT.wander):null;
  if(force||!p||(now-GT.wanderT>9000&&Math.hypot(p[0]-GOD.x,p[1]-GOD.y)<BOX*0.004)){const cand=godNearGal(GOD.x,GOD.y,9).filter(g=>g!==GT.wander);
    if(cand.length){GT.wander=cand[Math.floor(Math.random()*cand.length)];GT.wanderT=now;p=framePos(GT.wander);}}
  return p;}
function godUpdate(dt,now){
  if(!godOn()||!FR||V.replay)return;const t=S.t;
  if(GOD.x==null){const p=(S.mw&&framePos(S.mw))||[BOX/2,BOX/2];GOD.x=p[0];GOD.y=p[1];}
  let P=null;const goal=MODE.godGoal;
  if(goal==='bless'){
    if(now-GT.evalT>800){GT.evalT=now;let best=null,bd=Infinity;const cur=S.godProt?S.godProt.c:null;
      for(const o of V.favs){if(o.kind!=='civ'||o.dead||o.t0>t||t>=o.tEnd)continue;const q=selPos(o);if(!q)continue;let d=Math.hypot(q[0]-GOD.x,q[1]-GOD.y);if(o===cur)d*=0.8;if(d<bd){bd=d;best=o;}}
      godProtect(best,t);}
    const c=S.godProt?S.godProt.c:null;P=c?selPos(c):null;if(!P)P=godWanderP(now);}
  else if(goal==='mortal'){const c=godMortalTarget(t);P=c?selPos(c):null;GT.victim=c;if(!P)P=godWanderP(now);}
  else P=godWanderP(now);
  if(P){const k=1-Math.exp(-dt/0.7);GOD.x+=(P[0]-GOD.x)*k;GOD.y+=(P[1]-GOD.y)*k;}
  if(V.playing&&!tlDrag&&t<T_END&&!window.__GVIEW){GT.acc+=dt;
    if(GT.acc>=GOD_CD){GT.acc-=GOD_CD;
      if(goal==='meet'){const r=godMeet(t);if(r)toast(_t[1012]+r.name+' '+(r.pc>=0?'+':'−')+Math.abs(r.pc).toFixed(1)+'%');godWanderP(now,true);}
      else if(goal==='create'){const g=godNearGal(GOD.x,GOD.y,1)[0];if(g)godCreate(g,t);godWanderP(now,true);}
      else if(goal==='mortal'){const c=godMortalTarget(t);if(c)godSmite(c,t);}}}
}
function drawGod(now){if(!godOn()||GOD.x==null)return;const [sx,sy]=toS(GOD.x,GOD.y);if(sx<-80||sy<-80||sx>W+80||sy>H+80)return;
  const pulse=0.5+0.5*Math.sin(now/420),R=(14+4*pulse)*0.4; /* 크기만 40%로 (밝기·색은 그대로) */ctx.save();ctx.globalCompositeOperation='lighter';
  const gr=ctx.createRadialGradient(sx,sy,0,sx,sy,R*3.2);gr.addColorStop(0,'rgba(255,250,225,0.95)');gr.addColorStop(0.25,'rgba(255,215,120,0.55)');gr.addColorStop(0.6,'rgba(255,59,92,0.18)');gr.addColorStop(1,'rgba(255,59,92,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(sx,sy,R*3.2,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(255,236,190,0.95)';ctx.lineWidth=1.4;const rot=now/2600;ctx.beginPath();
  for(let i=0;i<8;i++){const a=rot+i*TAU/8,l=i%2?R*0.9:R*1.9;ctx.moveTo(sx+Math.cos(a)*R*0.25,sy+Math.sin(a)*R*0.25);ctx.lineTo(sx+Math.cos(a)*l,sy+Math.sin(a)*l);}ctx.stroke();
  ctx.strokeStyle='rgba(255,59,92,'+(0.45+0.35*pulse).toFixed(2)+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(sx,sy,R*1.25,0,TAU);ctx.stroke();
  if(MODE.godGoal!=='bless'&&V.playing){const f=GT.acc/GOD_CD;ctx.strokeStyle='rgba(255,236,190,0.85)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx,sy,R*1.55,-Math.PI/2,-Math.PI/2+TAU*f);ctx.stroke();}
  ctx.restore();ctx.font='700 12px "IBM Plex Sans KR",sans-serif';ctx.textBaseline='middle';ctx.fillStyle='rgba(255,236,190,0.95)';ctx.fillText(GOD.name+' · '+GOD_GOAL[MODE.godGoal],sx+R*1.9+4,sy);
  hits.push({x:sx,y:sy,r:Math.max(16,R*1.5),o:GOD,p:9});}
function godInfo(){const t=S.t,goal=MODE.godGoal,F=[];
  const near=godNearGal(GOD.x,GOD.y,1)[0];F.push([_t[1013],GOD_GOAL[goal]+' · '+({bless:_t[1014],create:_t[1015],mortal:_t[1016],meet:_t[1017]})[goal]]);
  if(near)F.push([_t[1018],esc(near.name)]);
  if(goal==='bless'){const c=S.godProt?S.godProt.c:null;F.push([_t[1019],c?esc(c.name)+_t[1020]:_t[1021]]);}
  else F.push([_t[1022],V.playing?Math.max(0,Math.ceil(GOD_CD-GT.acc))+_t[982]:_t[1023]]);
  if(goal==='mortal'){const c=godMortalTarget(t);F.push([_t[1024],c?esc(c.name)+' (K ≈ '+civPower(c,t).K.toFixed(2)+')':_t[1025]]);}
  F.push([_t[1026],GOD.acts+_t[772]]);return F;}
/* ---------- 질문 탭 (우주가 끝난 뒤): 그 우주에서 일어난 일과 실제 우주와 다른 점의 이유를 설명 ----------
   ① 내장 해설: 이 우주의 법칙 값(시작할 때 값 S.law0 · 문명의 조작이 반영된 지금 값 LAW), 우주론(COS), 기록(S.rec·S.stats·S.firsts)을
      기본 법칙(실제 우주)의 값과 비교해, 관련된 법칙이 어떻게 바뀌었는지로 원인을 설명함. 오프라인에서도 작동.
   ② 온라인(아티팩트)에서는 'Claude에게 묻기'로 우주 요약을 넘겨 자유 질문에 답함. */
const tf=(s,o)=>s.replace(/\{(\w+)\}/g,(m,k)=>o[k]!=null?o[k]:m);
const xr=r=>'×'+(r>=0.01&&r<1e4?+r.toPrecision(3):sci(r,2));
// 기본 법칙(실제 우주)에서의 주요 사건 시점 (Gyr) — 기본 법칙으로 여러 번 돌려 얻은 대표값
const QA_REF={[_t[258]]:0.16,[_t[247]]:0.16,[_t[155]]:0.17,[_t[965]]:0.37,[_t[967]]:0.67,[_t[969]]:1.02,[_t[292]]:0.46,[_t[906]]:3.3,[_t[908]]:7.7,[_t[910]]:10.2};
const QA_TOPIC_OF={[_t[258]]:'first',[_t[247]]:'first',[_t[155]]:'sn',[_t[965]]:'reion',[_t[967]]:'reion',[_t[969]]:'reion',[_t[292]]:'bh',[_t[902]]:'cmb',[_t[894]]:'bbn',[_t[900]]:'cmb',[_t[922]]:'fate',[_t[934]]:'fate',[_t[916]]:'fate',[_t[908]]:'fate',[_t[910]]:'fate',[_t[964]]:'stars',[_t[695]]:'civ',[_t[693]]:'civ',[_t[753]]:'civ'};
// 각 법칙이 어떤 주제에 영향을 주는지, 그리고 바뀐 방향에 따른 설명
function qaEff(k,L){const v=L[k],d=LAW_DEF[k],r=typeof v==='number'&&typeof d==='number'&&d!==0?v/d:null,up=r!=null&&r>1;
  switch(k){
    case'G':return tf(up?_t[1027]:_t[1028],{r:xr(r)});
    case'dmOn':return v?null:_t[1029];
    case'dm':return tf(up?_t[1030]:_t[1031],{r:xr(r)});
    case'bary':return tf(up?_t[1032]:_t[1033],{r:xr(r)});
    case'deOn':return v?null:_t[1034];
    case'de':return v<0?tf(_t[1035],{r:xr(v)}):tf(up?_t[1036]:_t[1037],{r:xr(r)});
    case'w':return v<-1?tf(_t[1038],{v:v.toFixed(2)}):tf(_t[1039],{v:v.toFixed(2)});
    case'k':return v<0?tf(_t[1040],{v:sci(v,2)}):tf(_t[1041],{v:sci(v,2)});
    case'Q':return tf(up?_t[1042]:_t[1043],{r:xr(r)});
    case'fus':return tf(up?_t[1044]:_t[1045],{r:xr(r)});
    case'alpha':{const K=starK(L);if(K.nofus==='ecap')return tf(_t[1046],{r:xr(r),d:K.dn.toFixed(3)});}return tf(up?_t[1047]:_t[1048],{r:xr(r)});
    case'rad':return tf(up?_t[1049]:_t[1050],{r:xr(r)});
    case'mnu':return tf(up?_t[1051]:_t[1052],{v:sci(v,3)});
    case'strong':{const K=starK(L);if(K.nofus==='dnp')return tf(_t[1053],{r:xr(r),b:K.Bd.toFixed(2)});return K.nofus==='deut'?tf(_t[1054],{r:xr(r)}):tf(_t[1055],{r:xr(r),b:deutB(v).toFixed(2),y:(K.Yp*100).toFixed(1),c:sci(1/K.fCO,2)});}
    case'me':{const K=starK(L);return K.nofus==='ecap'?tf(_t[1056],{r:xr(r)}):tf(_t[1057],{r:xr(r),z:Math.round(1090*L.alpha*L.alpha*v),t1:Math.round(273*K.Ry),t2:Math.round(373*K.Ry),d:sci(1/(K.Ry*K.Ry),2),l:sci(K.LK,2),k:sci(K.TK,2)});}
    case'hs':return tf(_t[1058],{n:Math.round(v)});
    case'zc':return tf(_t[1059],{c:v.toFixed(2),z:pct(Math.pow(10,v))});
    case'dnp':{const K=starK(L);return K.nofus==='ecap'?tf(_t[1060],{r:xr(r)}):K.nofus==='dnp'?tf(_t[1061],{r:xr(r)}):tf(_t[1062]+(K.pepOnly?_t[1063]:''),{r:xr(r),y:(K.Yp*100).toFixed(1)});}
    case'hoyle':{const K=starK(L);return tf(_t[1064],{e:erEff(L).toFixed(0),w:v>1?_t[1065]:_t[1066],c:sci(1/Math.max(K.fCO,1e-300),2)});}
    case'ns':return tf(v>NS0?_t[1067]:_t[1068],{v:v.toFixed(3)})+(v>1.25?_t[1069]:'');
    case'mwdm':return tf(_t[1070],{m:v>=1000?sci(v/1000,3)+' MeV':sci(v,3)+' keV',M:fmtMass(wdmMhm(L))});
    case'pbhOn':return v?tf(_t[1071],{f:pct(L.pbh)}):null;
    case'whOn':return v?XL('화이트홀을 켜서, 빅뱅이 남긴 원시 화이트홀이 분출해 근처 은하에 가스를 뿌린 뒤 블랙홀로 무너졌고, 먼 미래에는 블랙홀이 호킹 복사로 증발하기 전에 양자 반등으로 화이트홀이 되어 터졌습니다.','White holes were on: primordial white holes left by the Big Bang erupted, fed gas to nearby galaxies and collapsed into black holes, and in the far future black holes exploded as white holes through quantum bounces before Hawking radiation could evaporate them.'):null;
    case'wmOn':return v?XL('통과 가능한 웜홀을 켜서, 이색 물질로 열린 웜홀이 먼 은하들을 이었고, 은하 전체에 퍼진 문명은 이를 건너 멀리 떨어진 은하를 식민화할 수 있었습니다.','Traversable wormholes were on: wormholes held open by exotic matter linked distant galaxies, and civilizations that filled their galaxy could cross them to colonize far-away galaxies.'):null;
    case'imf':return XL('초기 질량 함수 기울기를 '+v.toFixed(2)+'(기본 2.3)로 바꿔, 8 M☉ 이상 무거운 별의 질량 비율이 '+xr(imfR(L))+'가 되었습니다. '+(v<2.3?'무거운 별이 많아 초신성과 블랙홀이 잦고 무거운 원소가 빨리 쌓였지만, 초신성 되먹임이 가스를 더 많이 날려 보냈습니다.':'가벼운 별이 많아 초신성과 무거운 원소가 줄고, 붉은 왜성이 가득한 어두운 은하가 되었습니다.'),'The initial mass function slope was '+v.toFixed(2)+' (default 2.3), so the mass fraction in stars above 8 M☉ became '+xr(imfR(L))+'. '+(v<2.3?'With more massive stars, supernovae and black holes were common and heavy elements built up fast, but supernova feedback blew away more gas.':'With mostly light stars, supernovae and heavy elements were rarer and galaxies were dim, full of red dwarfs.'));
    case'tov':return XL('중성자별 최대 질량(TOV 한계)을 '+v.toFixed(2)+' M☉(기본 2.3)로 바꿔, '+(v<2.3?'초신성 뒤 남은 중심핵이 더 쉽게 블랙홀로 무너졌습니다.':'블랙홀 대신 무거운 중성자별이 남는 경우가 늘었습니다.'),'The maximum neutron-star mass (TOV limit) was '+v.toFixed(2)+' M☉ (default 2.3), so '+(v<2.3?'cores left after supernovae collapsed into black holes more easily.':'heavy neutron stars were left more often instead of black holes.'));
    case'csOn':return v?XL('우주 끈(Gμ = '+sci(L.cs,2)+')을 켜서, 긴 끈이 관측 영역을 가로지르며 뒤쪽 은하를 둘로 보이게 했고, 끊어진 고리는 중력파를 내며 사라졌습니다.','Cosmic strings were on (Gμ = '+sci(L.cs,2)+'): long strings crossed the observed region, making galaxies behind them appear twice, and loops that broke off faded away in gravitational waves.'):null;
    case'qsOn':return v?XL('쿼크별을 켜서, 새로 생긴 중성자별의 '+pct(L.qs)+'가 쿼크 노바를 일으키며 기묘 물질로 된 쿼크별로 바뀌었습니다.','Quark stars were on: '+pct(L.qs)+' of newborn neutron stars turned into strange-matter quark stars in quark novae.'):null;
    case'weak':return tf(_t[1072],{r:xr(r)});
    case'gw':return v?null:_t[1073];
    case'hawk':return v?null:_t[1074];
    case'pdOn':return v?tf(_t[1075],{x:(+L.pdLog).toFixed(1)}):null;
    case'dfp':case'dne':case'dfl':case'dfi':case'dfc':case'dL':{const D=DRAKES.find(q=>q.k===k);return tf(_t[1076],{n:D?D.name:k,r:xr(v/DRAKE_DEF[k])});}
    case'decOn':return v?null:_t[1077];
  }return null;}
const QA_T={
  fate:{q:_t[1078],kw:_t[1079],en:'end|fate|crunch|rip|freeze|death|final|collapse|expan',keys:['deOn','de','w','k','G','dmOn','dm','bary']},
  first:{q:_t[1080],kw:_t[1081],en:'first star|first galax|cosmic dawn|dark age',keys:['Q','G','dmOn','dm','bary','alpha','rad','mnu']},
  reion:{q:_t[1082],kw:_t[1083],en:'reioniz|ioniz|transparen',keys:['Q','G','dmOn','dm','mnu','rad','alpha']},
  cmb:{q:_t[1084],kw:_t[1085],en:'recombin|cmb|background|equality|radiation',keys:['alpha','me','G','rad','dm','bary']},
  bbn:{q:_t[1086],kw:_t[1087],en:'helium|hydrogen|nucleosynth|element',keys:['weak','strong','me','G','rad']},
  stars:{q:_t[1088],kw:_t[1089],en:'lifetime|bright|luminos|stellar era|red dwarf',keys:['strong','me','fus','G','alpha','weak','imf']},
  sn:{q:_t[1090],kw:_t[1091],en:'supernova|explo',keys:['weak','strong','me','fus','G','bary','imf','tov','qsOn']},
  bh:{q:_t[1092],kw:_t[1093],en:'black hole|gravitational|quasar|merg|evapor',keys:['gw','hawk','whOn','wmOn','csOn','tov','G','dm','bary']},
  civ:{q:_t[1094],kw:_t[1095],en:'civiliz|life|alien|human|drake',keys:['dfp','dne','dfl','dfi','dfc','dL','decOn','hs','zc','strong','me','alpha','weak','fus','G','Q']},
  rec:{q:_t[1096],kw:_t[1097],en:'largest|most massive|biggest|record',keys:['dm','bary','G','Q','dmOn']},
  diff:{q:_t[1098],kw:_t[1099],en:'differ|real universe|compare|vs',keys:null}};
const QA_ORDER=['diff','fate','first','reion','cmb','bbn','stars','sn','bh','civ','rec'];
function qaChanged(L,keys){const out=[];for(const k of keys||Object.keys(LAW_DEF).concat(Object.keys(DRAKE_DEF))){const v=L[k],d=k in LAW_DEF?LAW_DEF[k]:DRAKE_DEF[k];if(v==null||d==null||v===d)continue;
  if(k==='dm'&&L.dmOn===false)continue;if(k==='de'&&L.deOn===false)continue;if(k==='pdLog'||k==='dR')continue;if((k==='decR'||k==='decD'))continue;
  const s=qaEff(k,L);if(s)out.push(s);}return out;}
function qaFirst(title){const t=S.firsts&&S.firsts[title];return t==null?null:t;}
function qaCmpT(title){const t=qaFirst(title),r=QA_REF[title];if(t==null)return tf(_t[1100],{e:title});
  if(r==null)return tf(_t[1101],{e:title,t:fmtGyr(t)});
  const q=t/r;return tf(_t[1102],{e:title,t:fmtGyr(t),r:fmtGyr(r),c:q>1.25?tf(_t[1103],{x:+q.toPrecision(2)}):q<0.8?tf(_t[1104],{x:+(1/q).toPrecision(2)}):_t[1105]});}
function qaFacts(k){const C=COS,L0=S.law0||LAW,P=[];
  if(k==='fate'){P.push(C.crunch?tf(_t[1106],{t:fmtGyr(C.crunch),m:C.turn?fmtGyr(C.turn):'-'}):C.rip?tf(_t[1107],{t:fmtGyr(C.rip)}):tf(_t[1108],{t:fmtYears(T_END*1e9)}));
    P.push(_t[1109]);}
  else if(k==='first'){P.push(qaCmpT(_t[258]));P.push(qaCmpT(_t[247]));}
  else if(k==='reion'){P.push(qaCmpT(_t[965]));P.push(qaCmpT(_t[969]));P.push(_t[1110]);}
  else if(k==='cmb'){P.push(tf(_t[1111],{t:fmtGyr(C.tRec),r:fmtGyr(COS0.tRec)}));
    if(C.tEq)P.push(tf(_t[1112],{t:fmtGyr(C.tEq),r:fmtGyr(COS0.tEq)}));}
  else if(k==='bbn'){const y=bbnYp(L0);P.push(tf(_t[1113],{h:((1-y)*100).toFixed(1),he:(y*100).toFixed(1),rh:((1-YP0)*100).toFixed(1),r:(YP0*100).toFixed(1)}));
    if(y>0.75)P.push(_t[1114]);}
  else if(k==='stars'){const K0=starK(L0),ts=K0.TK*Math.pow(L0.G,-3.75);P.push(tf(_t[1115],{r:xr(ts),l:xr(Math.pow(L0.G,6)*K0.LK),e:fmtYears(1e5*ts*1e9)}));
    const fw=(S.lawMods||[]).filter(m=>!m.undone&&(m.key==='fus'||m.key==='alpha'||m.key==='weak')).length;if(fw)P.push(tf(_t[1116],{n:fw}));}
  else if(k==='sn'){const K0=starK(L0);P.push(tf(_t[1117],{n:(allStats().sn||0).toLocaleString()}));if(K0.pf>0.005)P.push(tf(_t[1118],{p:Math.round(K0.pf*100)}));}
  else if(k==='bh'){P.push(tf(_t[1119],{n:(allStats().gw||0).toLocaleString(),g:(allStats().gmerge||0).toLocaleString(),m:sci(allRec().bh.v||0,2)}));P.push(qaCmpT(_t[292]));}
  else if(k==='civ'){const C=COS;const all=AL('civs').length,xa=AL('civs').filter(c=>c.xa).length;P.push(tf(_t[1120],{n:all,x:xa?tf(_t[1121],{m:xa}):''}));
    if(S.firsts[_t[695]]!=null)P.push(tf(_t[1122],{t:fmtGyr(S.firsts[_t[695]])}));
    if(MODE.xa&&xa)P.push(_t[1123]);
    const tEnd=C.crunch||C.rip;if(tEnd&&tEnd<6)P.push(tf(_t[1124],{t:fmtGyr(tEnd)}));
    if(MODE.god)P.push(tf(_t[1125],{g:GOD_GOAL[MODE.godGoal]}));
    const hx=starK(L0).hx;if(hx<1)P.push(_t[1126]);}
  else if(k==='rec'){P.push(tf(_t[1127],{g:sci(allRec().gal.v||0,2),b:sci(allRec().bh.v||0,2)}));
    P.push(_t[1128]);}
  return P;}
function qaAnswer(k){const T=QA_T[k],L0=S.law0||LAW;let html='';
  if(k==='diff'){const ch=qaChanged(L0,null),M=[];if(MODE.xa)M.push(_t[1129]);if(MODE.god)M.push(tf(_t[1130],{g:GOD_GOAL[MODE.godGoal]}));
    const mods=(S.lawMods||[]).filter(m=>!m.undone);if(mods.length)M.push(tf(_t[1131],{n:mods.length}));
    if(!ch.length&&!M.length)return _t[1132];
    if(ch.length)html+=_t[1133]+ch.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
    if(M.length)html+=_t[1134]+M.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
    const ev=[_t[258],_t[969],_t[695]].map(qaCmpT);html+=_t[1135]+ev.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
    return html;}
  const F=qaFacts(k),ch=qaChanged(L0,T.keys);
  html+=F.map(s=>'<p>'+esc(s)+'</p>').join('');
  html+=ch.length?_t[1136]+ch.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':_t[1137];
  return html;}
function qaMatch(q){const s=q.toLowerCase();let best=null,bs=0;
  for(const k of QA_ORDER){const T=QA_T[k];let sc=0;for(const w of (T.kw+'|'+T.en).split('|'))if(w&&s.includes(w.toLowerCase()))sc+=w.length>2?2:1;if(sc>bs){bs=sc;best=k;}}
  if(!best&&S.firsts){for(const t in S.firsts)if(t.length>2&&s.includes(t.toLowerCase())){return QA_TOPIC_OF[t]||{ev:t};}}
  if(S.firsts){for(const t in QA_TOPIC_OF)if(s.includes(t.toLowerCase()))return QA_TOPIC_OF[t];}
  return best;}
function qaAsk(q,k){if(!k)k=qaMatch(q);let a;
  if(k&&typeof k==='object'){a='<p>'+esc(qaCmpT(k.ev))+_t[1138];}
  else if(k)a=qaAnswer(k);
  else a=_t[1139]+(QA.sample?_t[1140]:_t[1141])+'</p>';
  V.qa.unshift({q,a,k:typeof k==='string'?k:null});if(V.qa.length>30)V.qa.length=30;}
// 온라인에서만: Claude에게 묻기 (아티팩트 sample 기능)
const QA={sample:null,busy:false};
(function qaInit(n){if(window.claude&&typeof window.claude.use==='function'){window.claude.use('sample').then(x=>{QA.sample=x||null;if(V.panel==='qa')renderPanel();}).catch(()=>{});}else if(n<20)setTimeout(()=>qaInit(n+1),500);})(0); // 오프라인 파일에는 window.claude가 없으므로 버튼이 숨겨짐
function qaSummary(){const L0=S.law0||LAW,C=COS,lines=[];
  lines.push(_t[1142]+lawSummary(L0));const ch=qaChanged(L0,null);if(ch.length)lines.push(_t[1143]+ch.join(' / '));
  if((S.lawMods||[]).some(m=>!m.undone))lines.push(_t[1144]+S.lawMods.filter(m=>!m.undone).slice(0,12).map(m=>FW_NAME[m.key]+' '+fwVal(m.key,m.from)+'→'+fwVal(m.key,m.to)+' ('+fmtGyr(m.t)+')').join(', '));
  lines.push(_t[1145]+[MODE.xa?_t[1146]:null,MODE.god?_t[1147]+GOD_GOAL[MODE.godGoal]+')':null].filter(Boolean).join(', ')||_t[1148]);
  lines.push(_t[1149]+(C.crunch?_t[1150]+fmtGyr(C.crunch):C.rip?_t[1151]+fmtGyr(C.rip):_t[1152]));
  lines.push(_t[1153]+fmtGyr(C.tRec)+_t[1154]+(bbnYp(L0)*100).toFixed(1)+'%');
  const skip=new Set([_t[642],_t[639],_t[818],_t[647],_t[651],_t[694],_t[696],_t[1155],_t[777]]);const ev=Object.entries(S.firsts||{}).filter(([t])=>!skip.has(t)).sort((a,b)=>a[1]-b[1]).slice(0,45).map(([t,v])=>t+' '+fmtGyr(v));lines.push(_t[1156]+ev.join(', '));
  lines.push(_t[1157]+(allStats().sn||0)+_t[1158]+(allStats().gmerge||0)+_t[1159]+(allStats().gw||0)+_t[1160]+AL('civs').length+_t[1161]+(AL('civs').some(c=>c.xa)?_t[1162]+AL('civs').filter(c=>c.xa).length+_t[838]:''));
  lines.push(_t[1163]+sci(allRec().gal.v||0,2)+_t[1164]+sci(allRec().bh.v||0,2)+_t[1165]+sci(allRec().sfr.v||0,2)+' M☉/yr');
  return lines.join('\n');}
async function qaClaude(q){if(!QA.sample||QA.busy)return;QA.busy=true;const item={q,a:_t[1166],k:null,claude:true};V.qa.unshift(item);renderPanel();
  const sys=(EN?'You are an astrophysicist explaining one run of a cosmology simulator to its player. Answer in English.':_t[1167])+
    ' Use the universe summary below: explain WHY things happened by linking them to the changed physical laws, modes and civilization interventions, and compare with our real universe (standard ΛCDM). Be concrete with the numbers given; do not invent events that are not in the summary. Keep it under 8 sentences, plain text without markdown headings.';
  const prev=V.qa.filter(x=>x!==item&&x.claude&&x.plain).slice(0,3).reverse();const msgs=[];
  for(const p of prev){msgs.push({role:'user',content:p.q});msgs.push({role:'assistant',content:p.plain});}
  msgs.unshift({role:'user',content:sys+_t[1168]+qaSummary()+'\n\n(Acknowledge briefly; questions follow.)'},{role:'assistant',content:'OK'});
  msgs.push({role:'user',content:q});
  try{const r=await QA.sample(msgs,{modelTier:'default',onText:({text})=>{item.a='<p>'+esc(text).replace(/\n+/g,'</p><p>')+'</p>';if(V.panel==='qa'){const el=document.getElementById('qaLive');if(el)el.innerHTML=item.a;}}});
    item.plain=r.text;item.a='<p>'+esc(r.text).replace(/\n+/g,'</p><p>')+'</p>';}
  catch(e){item.a='<p class="mut">'+esc(e&&e.code==='rate_limited'?_t[1169]:e&&e.code==='not_granted'?_t[1170]:_t[1171])+'</p>';if(e&&e.code==='not_granted')QA.sample=null;}
  QA.busy=false;if(V.panel==='qa')renderPanel();}
function qaPanel(){let h=_t[1172]+(V.ended?_t[1173]:'')+_t[1174];
  h+='<div class="qaChips">'+QA_ORDER.map(k=>'<button class="chip" data-qa="'+k+'">'+esc(QA_T[k].q)+'</button>').join('')+'</div>';
  h+=_t[1175]+(QA.sample?'<button type="button" class="primary" id="qaClaude"'+(QA.busy?' disabled':'')+_t[1176]:'')+'</form>';
  h+='<div class="qaList">'+V.qa.map((x,i)=>'<div class="qaItem"><div class="qaQ">'+(x.claude?'<em>Claude</em> ':'')+esc(x.q)+'</div><div class="qaA"'+(i===0&&x.claude&&QA.busy?' id="qaLive"':'')+'>'+x.a+'</div>'+(!x.claude&&QA.sample?'<button class="act sm" data-qac="'+i+_t[1177]:'')+'</div>').join('')+'</div>';
  return h;}
/* ---------- 항성계 보기 (AU 규모로 확대했을 때) ---------- */
/* 밤하늘: 흐린 은하수 띠는 작업자가 만든 그림, 별은 밝기 분포에 맞춰 한 번만 찍어 둠 */
const SKY={key:'',c:document.createElement('canvas'),band:null,bk:''};
function skyDraw(s){const g=s.g,mo=g&&g.morph,kind=mo==='E'||mo==='dE'?'E':mo==='disk'||mo==='S0'?'disk':'irr',sd=1+(s.id|0)%6,bk=kind+sd;
  if(SKY.bk!==bk&&SKY.ask!==bk){gxAsk(6e3,{k:'sky',w:512,h:320,seed:sd,kind},r=>{const c=document.createElement('canvas');c.width=512;c.height=320;c.getContext('2d').putImageData(new ImageData(r.im,512,320),0,0);SKY.band=c;SKY.bk=bk;SKY.key='';},()=>{});}
  const key=(SKY.bk===bk?bk:'-')+s.id+'|'+W+'|'+H+'|'+DPR;
  if(SKY.key!==key){SKY.key=key;const c=SKY.c,x=c.getContext('2d');c.width=W*DPR;c.height=H*DPR;x.setTransform(DPR,0,0,DPR,0,0);x.fillStyle='#04060d';x.fillRect(0,0,W,H);
    if(SKY.bk===bk){const q=Math.max(W/512,H/320);x.imageSmoothingQuality='high';x.globalAlpha=0.58;x.drawImage(SKY.band,(W-512*q)/2,(H-320*q)/2,512*q,320*q);x.globalAlpha=1;}
    const R=mulberry32((s.id*31+7)>>>0),n=Math.round(W*H/900);x.globalCompositeOperation='lighter';
    for(let i=0;i<n;i++){const px=R()*W,py=R()*H,L=Math.min(0.05/Math.pow(R()+0.0008,0.75),6),q=R(),T=q<0.15?3600+R()*900:q<0.5?4500+R()*1500:q<0.85?6000+R()*3500:10000+R()*14000;x.globalAlpha=clamp(0.10+0.55*L,0,1);x.fillStyle=bbStr(T);const z=L>1.6?1.7:L>0.5?1.2:0.8;if(z>1.5){x.beginPath();x.arc(px,py,0.95,0,TAU);x.fill();x.globalAlpha=0.10;x.beginPath();x.arc(px,py,2.6,0,TAU);x.fill();}else x.fillRect(px-z/2,py-z/2,z,z);}
    x.globalAlpha=1;x.globalCompositeOperation='source-over';}
  ctx.drawImage(SKY.c,0,0,W,H);}
/* 빛무리: 렌즈 안에서 퍼진 빛처럼 거리의 제곱쯤에 반비례 */
const HALO=new Map();function haloSpr(T){const q=Math.round(Math.log(clamp(T,900,40000))*7);let c=HALO.get(q);if(!c){const [r,g,b]=bb(Math.exp(q/7)),w=t=>[lerp(r,255,t)/255,lerp(g,255,t)/255,lerp(b,255,t)/255];c=radial(192,u=>{const v=Math.min(1,0.020/(u*u+0.020))*Math.pow(clamp(1-u,0,1),1.4),k=w(clamp(1.3-u*7,0,0.9));return[k[0]*v,k[1]*v,k[2]*v];});HALO.set(q,c);}return c;}
/* 별 하나 (R = 화면 반지름) */
function sysStarDraw(s,P,x,y,R,key,now,al){const T=P.T||6000,v=visT(T),m=Math.min(W,H),lk=stLook(s,P),far=Math.hypot(W,H)*1.6,gr=Math.min(R*(R<14?7.5:R<60?4.6:2.6),far);
  ctx.globalCompositeOperation='lighter';if(v>0.01){ctx.globalAlpha=al*(R>m*0.4?0.55:0.95)*v;const h=haloSpr(T);blit(h,x-gr,y-gr,2*gr,W/2-x,H/2-y,Math.hypot(W,H)/2);}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  if(x+R<0||y+R<0||x-R>W||y-R>H)return;const pu=(P.k==='agb'||P.note==='mira'||P.note==='ceph')?1+0.03*Math.sin(now/600):1;
  drawOrb(ctx,key,x,y,R*pu,SURF.get(lk.o),{light:null,limb:lk.limb,rot:now/1000*(T>7000?0.03:0.008),dim:1.12*(0.05+0.95*v)},R>m*0.6?384:512);
  if(v<0.3){ctx.strokeStyle='rgba(150,166,196,'+(0.42*(1-v/0.3)).toFixed(3)+')';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,R,0,TAU);ctx.stroke();}} /* 빛나지 않는 천체는 자리만 가는 테두리로 */
/* 행성 고리: 토성은 실제 고리의 반지름과 밝기 (C 1.24–1.53, B 1.53–1.95, 카시니 틈, A 2.03–2.27 토성 반지름) */
const RINGS={1:[[1.24,'150,138,118',.10],[1.50,'160,146,122',.22],[1.53,'214,196,160',.72],[1.75,'232,216,182',.86],[1.94,'226,208,172',.84],[1.955,'120,108,90',.10],[2.02,'120,108,90',.12],[2.03,'204,188,156',.62],[2.20,'206,190,158',.58],[2.212,'120,110,92',.12],[2.225,'200,184,154',.54],[2.27,'190,176,150',.05]],
  2:[[1.35,'140,124,110',.05],[1.6,'176,154,132',.42],[1.72,'120,104,92',.14],[1.8,'186,166,142',.50],[2.35,'150,134,118',.28],[2.5,'140,126,112',.02]],3:[[1.60,'150,160,170',.03],[1.95,'150,160,170',.05],[1.99,'190,200,206',.45],[2.02,'150,160,170',.05],[2.2,'150,160,170',.02]]};
function ringDraw(x,y,R,kind,tilt,an,sx,sy,front){const L=RINGS[kind],a=L[0][0],b=L[L.length-1][0];ctx.save();ctx.translate(x,y);ctx.rotate(an);ctx.beginPath();ctx.rect(-3*R,front?0:-3*R,6*R,3*R);ctx.clip();ctx.scale(1,tilt);const g=ctx.createRadialGradient(0,0,R*a,0,0,R*b);for(const q of L)g.addColorStop((q[0]-a)/(b-a),'rgba('+q[1]+','+q[2]+')');
  ctx.beginPath();ctx.arc(0,0,R*b,0,TAU);ctx.arc(0,0,R*a,0,TAU,true);ctx.fillStyle=g;ctx.fill();
  /* 행성이 고리에 드리운 그림자: 별의 반대쪽 */const ca=Math.cos(an),sa=Math.sin(an),ux=-(sx*ca+sy*sa),uy=-(-sx*sa+sy*ca)/Math.max(tilt,0.2),l=Math.hypot(ux,uy)||1,nx=-uy/l,ny=ux/l;ctx.clip();ctx.fillStyle='rgba(2,3,8,0.82)';ctx.beginPath();ctx.moveTo(nx*R*0.97,ny*R*0.97);ctx.lineTo(nx*R*0.9+ux/l*R*3,ny*R*0.9+uy/l*R*3);ctx.lineTo(-nx*R*0.9+ux/l*R*3,-ny*R*0.9+uy/l*R*3);ctx.lineTo(-nx*R*0.97,-ny*R*0.97);ctx.closePath();ctx.fill();ctx.restore();}
/* 태양계의 작은 천체: 소행성대(커크우드 틈은 긴반지름에서만 비어 있고, 찌그러진 궤도 때문에 자리로는 메워져 보임), 목성의 트로이군, 카이퍼대 */
let BELT=null;function beltGet(){if(BELT)return BELT;const R=mulberry32(4242),B=[];const add=(a,e,ph,fix,c)=>B.push([a,e,ph,R()*TAU,fix,c,0.55+R()*0.5]);
  for(let n=0;n<1500;){const a=2.08+R()*1.24;let q=a<2.2?0.25:a<2.5?0.75:a<2.82?1:a<2.96?0.5:a<3.05?0.6:a<3.25?0.95:0.3;for(const [k,w] of [[2.502,0.025],[2.825,0.02],[2.958,0.014],[3.279,0.03]])if(Math.abs(a-k)<w)q=0.02;if(R()>q)continue;add(a,Math.min(0.32,Math.abs(R()+R()+R()-1.5)*0.24+0.03),R()*TAU,0,0);n++;}
  for(let i=0;i<260;i++){const g=()=>(R()+R()+R()-1.5)*0.62;add(5.2+(R()-0.5)*0.14,R()*0.07,(R()<0.58?1:-1)*1.047+g(),1,0);}
  for(let i=0;i<1100;i++){const q=R();if(q<0.22)add(39.45+(R()-0.5)*0.3,0.08+R()*0.2,R()*TAU,0,1);else if(q<0.85)add(42.2+R()*5.0,R()*0.11,R()*TAU,0,1);else add(38+R()*22,0.15+R()*0.25,R()*TAU,0,1);}
  return BELT=B;}
const orbW=per=>TAU/(4+6*Math.sqrt(Math.max(per,1e-3)));
function drawSystem(F,s,now){
  const t=F.t,px=pxAU(),sp=selPos(s);if(!sp)return;const c0=toS(sp[0],sp[1]),cx=c0[0]-V_sub[0]*px,cy=c0[1]-V_sub[1]*px,P=starProps(s,t),m=Math.min(W,H),diag=Math.hypot(W,H),k=s.kind,far=Math.hypot(cx-W/2,cy-H/2)+diag/2,near0=Math.max(0,Math.hypot(cx-W/2,cy-H/2)-diag/2),labs2=[];
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;skyDraw(s);
  ctx.textBaseline='middle';ctx.font='500 11px "IBM Plex Sans KR",sans-serif';
  const pl=genPlanets(s),civs=AL('civs').filter(c=>c.star===s&&civState(c,t).alive),inf=pl?pl.map(p=>[p,planetXY(s,p)]).filter(q=>!q[1][2].status):[];
  // 생명 가능 지대: 폭주 온실(안쪽)과 최대 온실(바깥쪽) 한계 (Kopparapu 외 2014). 화학 온도 ∝ α²mₑ → 거리 ∝ 1/(α²mₑ)²
  if(k==='star'&&P.L>0){const ry2=SK.Ry*SK.Ry,hz=PHYS.hzFlux(P.T||5772),r1=Math.sqrt(P.L/hz.inn)/ry2*px,r2=Math.sqrt(P.L/hz.out)/ry2*px;if(r2>6&&r1<far){const a=r1*0.94,b=r2*1.05,g=ctx.createRadialGradient(cx,cy,a,cx,cy,b),e=0.05*r1/(b-a),w=(b-r2)/(b-a);ctx.globalAlpha=clamp(1.7-1.1*(r2-r1)/diag,0.12,1);
      g.addColorStop(0,'rgba(70,210,130,0)');g.addColorStop(clamp(e*2.2,0.01,0.3),'rgba(80,220,140,0.13)');g.addColorStop(0.55,'rgba(80,214,150,0.07)');g.addColorStop(clamp(1-w*2,0.6,0.97),'rgba(90,200,170,0.10)');g.addColorStop(1,'rgba(90,190,190,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,b,0,TAU);ctx.arc(cx,cy,a,0,TAU,true);ctx.fill();ctx.globalAlpha=1;
      if(r2-r1>26&&V.showLabels)labs2.push([_t[1178],cx+(r1+r2)/2*0.707-34,cy-(r1+r2)/2*0.707,'rgba(120,230,160,0.55)']);}}
  // 갓 태어난 별의 원시 행성 원반 · 젊은 별의 먼지 고리 (반지름 73·L^0.19 AU: Matrà 외 2018)
  if(k==='star'&&P.age!=null){if(P.age<0.006&&(P.M||1)<8){const Rd=110*Math.pow(P.M||1,0.6)*px,a=0.55*(1-P.age/0.006);ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(cx,cy,Math.max(1,0.2*px),cx,cy,Rd);g.addColorStop(0,'rgba(255,214,160,'+a+')');g.addColorStop(0.08,'rgba(240,150,84,'+a*0.8+')');g.addColorStop(0.35,'rgba(170,86,48,'+a*0.5+')');g.addColorStop(0.8,'rgba(96,52,40,'+a*0.25+')');g.addColorStop(1,'rgba(40,24,24,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,Rd,0,TAU);ctx.fill();ctx.globalCompositeOperation='source-over';
      for(const [p,q] of inf){const r=q[2].a*px;if(r<3||r>Rd)continue;ctx.strokeStyle='rgba(6,6,12,'+0.6*a+')';ctx.lineWidth=Math.max(1.5,r*0.07);ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.stroke();}}
    else if(P.age<1.2&&s.key!=='sun'&&strH(s.name+'d')<0.2){const r=73*Math.pow(Math.max(P.L,1e-4),0.19)*px,a=0.16*Math.pow(1-P.age/1.2,0.7);if(r>12&&r*0.75<far&&r*1.3>near0){const g=ctx.createRadialGradient(cx,cy,r*0.76,cx,cy,r*1.3);g.addColorStop(0,'rgba(220,180,140,0)');g.addColorStop(0.3,'rgba(220,180,140,'+a+')');g.addColorStop(0.55,'rgba(200,160,130,'+a*0.6+')');g.addColorStop(1,'rgba(180,140,120,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r*1.3,0,TAU);ctx.arc(cx,cy,r*0.76,0,TAU,true);ctx.fill();}}}
  // 소행성대와 카이퍼대 (태양계)
  if(s.key==='sun'&&k==='star'&&P.age>0.05){const jw=pl&&pl.find(p=>p.name===_t[396]),jq=jw&&planetXY(s,jw),ja=jq?Math.atan2(jq[1],jq[0]):0,m0=3.3*px,m1=48*px,A=[m0>26&&2*px<far&&5.6*px>near0?clamp((m0-26)/60,0,1)*0.85:0,m1>40&&36*px<far?clamp((m1-40)/90,0,1)*0.6:0];
    if(A[0]>0.02||A[1]>0.02){const z=clamp(Math.sqrt(px/60),0.8,1.7);for(const kk of [0,1]){if(A[kk]<=0.02)continue;ctx.fillStyle=kk?'rgb(176,190,206)':'rgb(196,180,158)';for(const q of beltGet()){if(q[5]!==kk)continue;const w=orbW(q[0]*Math.sqrt(q[0])),M=q[4]?ja+q[2]:q[2]+now/1000*w,E=M+q[1]*Math.sin(M-q[3])*2,r=q[0]*(1-q[1]*q[1])/(1+q[1]*Math.cos(E-q[3])),x=cx+Math.cos(E)*r*px,y=cy+Math.sin(E)*r*px;if(x<0||y<0||x>W||y>H)continue;ctx.globalAlpha=A[kk]*q[6];ctx.fillRect(x,y,z*q[6],z*q[6]);}}ctx.globalAlpha=1;}}
  // 행성 궤도: 지나온 자리가 조금 더 밝음
  for(const [p,q] of inf){const r=q[2].a*px;if(r<3||r>far||r<near0||r>diag*40)continue;const an=Math.atan2(q[1],q[0]),on=V.sel&&V.sel.pl===p,c=on?'255,200,110':'165,182,222';
    if(ctx.createConicGradient&&r<diag*3){const g=ctx.createConicGradient(an,cx,cy);g.addColorStop(0,'rgba('+c+',0.09)');g.addColorStop(0.5,'rgba('+c+',0.11)');g.addColorStop(1,'rgba('+c+','+(on?0.8:0.46)+')');ctx.strokeStyle=g;}else ctx.strokeStyle='rgba('+c+',0.2)';ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.stroke();}
  // 중심별
  const zq=Math.max(0,Math.log10(px/40)),Rs=k==='star'?clamp(P.R*0.00465*px,5.5,diag*1.2):k==='wd'?4.2+zq*5:k==='ns'?3+zq*3:Math.min(4+zq*17,m*0.1); /* 밀집성은 실제로는 점보다 작아서, 가까이 갈수록 키워서 보여 줌 */
  if(k==='bh')drawHole(ctx,cx,cy,Rs,now/1000,{disk:s.comp&&!s.comp.dead&&s.comp.kind==='star'&&(s.binA||9)<1.5?1:0,rot:-0.2,T:6500});
  else if(k==='ns'){const h=haloSpr(30000),r=20+Rs*2.2;ctx.globalCompositeOperation='lighter';ctx.drawImage(h,cx-r,cy-r,2*r,2*r);ctx.globalCompositeOperation='source-over';ctx.fillStyle='#eaf6ff';ctx.beginPath();ctx.arc(cx,cy,Rs*0.75,0,TAU);ctx.fill();}
  else sysStarDraw(s,P,cx,cy,Rs,'st'+s.id,now,1);
  // 동반성
  if(s.comp&&!s.comp.dead&&s.binA){const r=s.binA*px,Pc=starProps(s.comp,t),ph=strH(s.name)*TAU+now/1000*TAU/(8+4*Math.sqrt(s.binA));if(r<diag*30&&r<far&&r>near0){ctx.strokeStyle='rgba(255,210,150,0.25)';ctx.lineWidth=1;ctx.setLineDash([4,5]);ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.stroke();ctx.setLineDash([]);}
    const x=cx+Math.cos(ph)*r,y=cy+Math.sin(ph)*r;if(x>-60&&y>-60&&x<W+60&&y<H+60){const kc=s.comp.kind,rc=kc==='star'?clamp(Pc.R*0.00465*px,4.5,m*0.2):kc==='wd'?3.6:3;
      if(kc==='bh')drawHole(ctx,x,y,rc+1+zq*4,now/1000,{disk:k==='star'&&s.binA<1.5?1:0,rot:-0.2,T:6500});
      else if(kc==='ns'){ctx.globalCompositeOperation='lighter';ctx.drawImage(haloSpr(30000),x-20,y-20,40,40);ctx.globalCompositeOperation='source-over';ctx.fillStyle='#eaf6ff';ctx.beginPath();ctx.arc(x,y,2,0,TAU);ctx.fill();}
      else sysStarDraw(s.comp,Pc,x,y,rc,'st'+s.comp.id,now,1);
      hits.push({x,y,r:14,o:s.comp,p:6});labs2.push([s.comp.name+_t[1179],x+rc+6,y,'rgba(255,225,185,0.9)']);}}
  // 행성: 크기는 과장하고(가까이 갈수록 더 크게), 별 쪽만 밝음
  const ms=clamp(m/720,0.75,1.25),lamp=k==='star'||k==='wd';
  for(const [p,q] of inf){const pi=q[2],r=pi.a*px;if(r<3)continue;const x=cx+q[0]*px,y=cy+q[1]*px,fo=(V.follow&&V.follow.pl===p)||(V.sel&&V.sel.pl===p),zz=r/m;
    const gw=ss01(0.45,1.15,zz),pr=clamp(2.5+1.85*Math.sqrt(p.r),3.1,10.5)*ms*(1+(fo?7.2:1.7)*gw*(1+0.32*Math.log2(Math.max(1,zz/1.15))));if(x<-pr*3||y<-pr*3||x>W+pr*3||y>H+pr*3)continue;
    const cv2=civs.find(c=>c.planet===p),lk=plLook(s,p,pi,t,cv2),dx=cx-x,dy=cy-y,dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl,Lz=0.36,L=lamp?[ux*0.93,-uy*0.93,Lz]:[ux*0.3,-uy*0.3,0.2],h=strH(p.name),sp2=p.tidal?0:clamp(24/Math.max(Math.abs(p.rot||24),1),0.15,2.4)*((p.rot||1)<0?-1:1)*0.02,rot=p.tidal?-Math.atan2(L[0],L[2])/TAU:now/1000*sp2+h,ta=0.35+h*0.5,ti=0.30+h*0.25;
    if(lk.ring)ringDraw(x,y,pr,lk.ring,ti,ta,ux,uy,false);
    /* 위성 (뒤쪽) */const nm=gw>0.25&&p.moons?Math.min(p.moons,4):0,mo=[];for(let j=0;j<nm;j++){const a2=now/1000*(0.9/(j+1.2))+j*2.1+h*6,rm=pr*((lk.ring?2.75:p.name===_t[392]?3.4:1.9)+j*0.72),rr=p.name===_t[392]?pr*0.27:clamp(pr*(0.05+0.045*strH(p.name+j)),1,6);mo.push([x+Math.cos(a2)*rm,y+Math.sin(a2)*rm*0.55,rr,Math.sin(a2),j]);}
    const moon=q=>{if(q[2]<2.2){ctx.fillStyle='rgb(196,194,190)';ctx.beginPath();ctx.arc(q[0],q[1],q[2],0,TAU);ctx.fill();return;}const e=p.name===_t[392];drawOrb(ctx,'mo'+p.name+q[4],q[0],q[1],q[2],SURF.get(e?{k:'rock',seed:3,moon:1,c0:[164,160,154],c1:[98,96,94]}:q[4]===1?{k:'ice',seed:8,red:0.3}:{k:'rock',seed:3+q[4],c0:q[4]===0?[206,186,120]:[142,132,122],c1:q[4]===0?[168,132,72]:[96,88,82]},256),{light:L,rot:0});};
    for(const q of mo)if(q[3]<0)moon(q);
    ctx.globalAlpha=1;drawOrb(ctx,'pl'+p.name,x,y,pr,SURF.get(lk.o,pr*DPR>150?1024:512),{light:L,rot,crot:now/1000*0.0016,atm:lk.atm,atmK:lk.atmK,nightK:1.4,glow:1});
    if(lk.ring)ringDraw(x,y,pr,lk.ring,ti,ta,ux,uy,true);for(const q of mo)if(q[3]>=0)moon(q);
    if(cv2){ctx.strokeStyle='hsla('+cv2.hue+',90%,65%,0.85)';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,pr*1.12+4,0,TAU);ctx.stroke();}
    hits.push({x,y,r:Math.max(12,pr+4),o:planetObj(s,p),p:8});labs2.push([p.name+(cv2?' · '+cv2.name:''),x+pr*(lk.ring?1.9:1.08)+5,y,cv2?'hsla('+cv2.hue+',90%,75%,1)':'rgba(215,222,238,0.85)']);}
  // 다이슨 스웜
  const dy=civs.find(c=>{const ph=civState(c,t).ph;return ph==='stellar'||ph==='galactic';});
  if(dy){const rd=Math.max(Rs*1.7,Math.min(0.3*px,m*0.3),10);for(let i=0;i<420;i++){const a=strH('d'+i)*TAU+now/1000*(0.25+strH('w'+i)*0.3),rr=rd*(0.82+strH('r'+i)*0.42),b=0.35+0.65*strH('b'+i);ctx.globalAlpha=b;ctx.fillStyle=i%5?'hsl('+dy.hue+',38%,72%)':'#fff4dc';const z=i%7?1.3:2;ctx.fillRect(cx+Math.cos(a)*rr-z/2,cy+Math.sin(a)*rr-z/2,z,z);}ctx.globalAlpha=1;
    labs2.push([dy.name+_t[1180],cx+rd+8,cy+rd*0.6,'hsla('+dy.hue+',90%,75%,0.9)']);}
  hits.push({x:cx,y:cy,r:Math.max(14,Math.min(Rs,m*0.3)),o:s,p:5});
  if(V.hq!==false)mainBloom();
  if(V.showLabels){if(cx>0&&cy>0&&cx<W&&cy<H){ctx.font='600 12px "IBM Plex Sans KR",sans-serif';ctx.fillStyle='rgba(255,236,200,0.95)';const q=Math.min(Rs,m*0.3),lx=cx+q+8,ly=cy-q*0.5-10;labOK(lx,ly,ctx.measureText(s.name).width);ctx.fillText(s.name,lx,ly);}
    ctx.font='500 11px "IBM Plex Sans KR",sans-serif';for(const q of labs2){if(!labOK(q[1],q[2],ctx.measureText(q[0]).width))continue;ctx.fillStyle=q[3];ctx.fillText(q[0],q[1],q[2]);}}
  ctx.font='500 10.5px "IBM Plex Sans KR",sans-serif';ctx.fillStyle='rgba(160,172,200,0.7)';ctx.fillText(_t[1182],16,(scY||H-130)-32);
  if(V.sel){const o=V.sel;let hx=null,hy=null,hr=12;if(o===s){hx=cx;hy=cy;hr=Math.min(Rs,m*0.3)+7;}else if(o.kind==='planet'&&o.star===s){const q=hits.find(h=>h.o===o);if(q){hx=q.x;hy=q.y;hr=q.r*1.14+5;}}
    if(hx!=null){ctx.strokeStyle='rgba(255,200,110,0.75)';ctx.lineWidth=1.1;ctx.setLineDash([4,5]);ctx.beginPath();ctx.arc(hx,hy,hr,0,TAU);ctx.stroke();ctx.setLineDash([]);}}
}
const mb1=document.createElement('canvas'),mb2=document.createElement('canvas'),mbx1=mb1.getContext('2d'),mbx2=mb2.getContext('2d');let mbSlow=0;
const mbH=[0,1,2,3].map(()=>{const c=document.createElement('canvas');return[c,c.getContext('2d')];}); // 1/2·1/4·1/8·1/16 단계 축소용
function mainBloom(){ // 밝은 은하·별 주위로 빛이 번지는 효과 (축소-확대 블러) · 느린 기기에선 자동으로 꺼짐
  if(mbSlow>40)return;const t0=performance.now();
  const w1=Math.max(2,cv.width>>3),h1=Math.max(2,cv.height>>3),w2=Math.max(2,cv.width>>5),h2=Math.max(2,cv.height>>5);
  if(mb1.width!==w1||mb1.height!==h1){mb1.width=w1;mb1.height=h1;mb2.width=w2;mb2.height=h2;}
  // 한 번에 1/8로 줄이면 작은 점이 픽셀 격자에 걸쳤다 빠졌다 하며 번쩍임(에일리어싱) → 절반씩 단계적으로 줄여 평균을 냄
  let src=cv,sw=cv.width,sh=cv.height;for(let q=0;q<4;q++){const nw=Math.max(2,sw>>1),nh=Math.max(2,sh>>1),[c,x]=mbH[q];if(c.width!==nw||c.height!==nh){c.width=nw;c.height=nh;}x.globalCompositeOperation='copy';x.imageSmoothingEnabled=true;x.imageSmoothingQuality='low';x.drawImage(src,0,0,sw,sh,0,0,nw,nh);src=c;sw=nw;sh=nh;if(q===2){mbx1.globalCompositeOperation='copy';mbx1.drawImage(c,0,0,w1,h1);}}
  mbx2.globalCompositeOperation='copy';mbx2.drawImage(src,0,0,sw,sh,0,0,w2,h2);
  mbx1.globalCompositeOperation='multiply';mbx1.drawImage(mb1,0,0);mbx2.globalCompositeOperation='multiply';mbx2.drawImage(mb2,0,0); /* 밝기의 제곱: 밝은 점은 번지고, 넓고 옅은 빛은 뿌옇게 겹치지 않음 */
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=true;ctx.globalAlpha=0.34;ctx.drawImage(mb1,0,0,cv.width,cv.height);ctx.globalAlpha=0.46;ctx.drawImage(mb2,0,0,cv.width,cv.height);ctx.restore();
  const dt=performance.now()-t0;mbSlow=dt>6?mbSlow+1:Math.max(0,mbSlow-1);}
/* 퀘이사: 은하 전체보다 밝은 점광원. 전파 제트는 열에 하나만 (전파가 강한 퀘이사의 비율) */
function drawQso(g,sx,sy,rs,pa,lm){const q=clamp((lm-8.5)*3.2,4,9)+Math.min(rs*0.12,14);ctx.globalCompositeOperation='lighter';
  if(g.vseed%10===0&&rs>1.2){const L=Math.max(14,rs*2.6),a=pa+1.57,c=Math.cos(a),s=Math.sin(a);for(const e of [1,-1]){const x=sx+c*L*e,y=sy+s*L*e,gr=ctx.createLinearGradient(sx,sy,x,y),al=e>0?1:0.35;gr.addColorStop(0,'rgba(190,215,255,'+0.75*al+')');gr.addColorStop(1,'rgba(120,160,255,0)');ctx.strokeStyle=gr;ctx.globalAlpha=1;ctx.lineCap='round';ctx.lineWidth=Math.max(1,L*0.035);ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(x,y);ctx.stroke();
      const R=L*0.30;ctx.globalAlpha=0.35*al;ctx.drawImage(GSPR[8],x-R,y-R,2*R,2*R);}}
  ctx.globalAlpha=0.95;ctx.drawImage(SPR_QSO,sx-q,sy-q,2*q,2*q);if(q>7){const l=q*1.5,w=0.7;ctx.globalAlpha=0.35;ctx.fillStyle='rgb(205,225,255)';ctx.fillRect(sx-l,sy-w/2,2*l,w);ctx.fillRect(sx-w/2,sy-l,w,2*l);}ctx.globalAlpha=1;}
/* 병합 중인 은하 뒤에 남는 별의 흐름 (조석 꼬리) */
function drawStream(F,i,rs){
  const o=i*GF,hi=F.gi[i*4+2];if(hi<0)return;const p=F.gf[o+17],r0=F.gf[o+18],a0=F.gf[o+19],spin=(F.gi[i*4+1]&512)?-1:1,k=K();
  const [hx,hy]=toS(F.gf[hi*GF],F.gf[hi*GF+1]),RRs=mulberry32(F.gl[i].id),jit=Math.max(1.5,rs*0.35),sp=GSPR[3];ctx.globalCompositeOperation='lighter';
  const at=q=>{const r=r0*Math.pow(1-q,1.2)*k,a=a0+spin*TAU*2.2*Math.pow(q,0.8);return[hx+r*Math.cos(a),hy+r*Math.sin(a)];};
  let u=0,[px,py]=at(p);for(let n=0;n<220&&u<1;n++){const R=Math.max(1.6,rs*(0.5-0.28*u)),q=p-0.34*u;if(q<0)break;const [x,y]=at(q),d=Math.hypot(x-px,y-py);px=x;py=y;
    if(x>-R&&y>-R&&x<W+R&&y<H+R){const e=R*(0.85+0.3*RRs());ctx.globalAlpha=0.115*(1-u)*(1-u*0.4)*F.gf[o+20];ctx.drawImage(sp,x+(RRs()-0.5)*jit-e,y+(RRs()-0.5)*jit-e,2*e,2*e);}
    const s=Math.max(Math.hypot(at(Math.max(0,q-1e-3))[0]-x,at(Math.max(0,q-1e-3))[1]-y)/1e-3,1e-6);u+=clamp(R*0.45/s/0.34,1/220,0.1);} /* 빛 점의 간격을 크기의 절반 아래로 두어 이어진 띠로 보이게 함 */
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}
function drawNebulae(F,big){
  const k=K(),S=GSET.get(),pc=1e-6/F.a*k; /* 1 pc가 몇 픽셀인지 */
  if(big.any)nebFill(F);else return;
  for(let i=0;i<F.nn;i++){const gi=F.ngi[i];if(gi<0||!big[gi])continue;const o=i*4,type=NEBT_OF[F.nt[i]],[wx,wy]=goff(F,gi,F.nf[o],F.nf[o+1]),[sx,sy]=toS(wx,wy);if(sx<-40||sy<-40||sx>W+40||sy>H+40)continue;
    const pr=F.nf[o+3],n=F.nl[i];let R,al,p=2;
    if(type==='hii'){R=Math.max(4.5,F.nf[o+2]*1e3*pc*2.4);al=0.95*clamp(1.1-pr,0.15,1);}
    else if(type==='gc'){R=clamp(45*pc,3,16);al=0.95;p=3;}
    else if(type==='oc'){R=clamp(18*pc,5,16);al=0.95*(1-pr*0.55);p=3;}
    else{R=type==='pn'?4+pr*5:5+pr*10;al=clamp(1.15-pr,0,1);} /* 행성상 성운·초신성 잔해: 실제로는 한 점보다 작지만 알아볼 수 있게 키워, 퍼지며 사라지게 그림 */
    al*=clamp((2.5*W-R)/(1.7*W),0,1);if(!(al>0))continue;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al;
    if(S){ctx.save();ctx.translate(sx,sy);ctx.rotate(n.id*2.4%TAU);ctx.drawImage(S[NEBI[type]+n.id%3],-R,-R,2*R,2*R);ctx.restore();}
    else ctx.drawImage(type==='hii'?SPR_PINK:SPR_GC,sx-R,sy-R,2*R,2*R);
    ctx.globalAlpha=1;hits.push({x:sx,y:sy,r:Math.max(10,R*0.8),o:n,p});
  }
  ctx.globalCompositeOperation='source-over';
}
/* 별 하나의 빛: 흰 중심 + 표면 온도 색의 번짐. 온도 단계마다 한 장 */
const STSP=new Map();
function starSpr(T){const q=Math.round(Math.log(clamp(isFinite(T)?T:3000,900,45000))*9);let c=STSP.get(q);if(!c){const [r,g,b]=bb(Math.exp(q/9)),R=r/255,G=g/255,B=b/255;
    c=radial(64,x=>{const w=clamp((1-x)*3,0,1),core=Math.exp(-((x/0.13)**2)),h=(0.55*Math.exp(-((x/0.24)**2))+0.16/(1+(x/0.16)**2)*(1-x))*w;return[Math.min(1,core+h*R),Math.min(1,core*(0.55+0.45*G)+h*G),Math.min(1,core*(0.45+0.55*B)+h*B)];});STSP.set(q,c);}return c;}
function drawStars(F,big){
  const t=F.t;ctx.textBaseline='middle';
  for(let i=0;i<F.ns;i++){const gi=F.sg[i];if(gi<0||big[gi]!==2)continue;const o=i*4;const [wx,wy]=goff(F,gi,F.sf[o],F.sf[o+1]);const [sx,sy]=toS(wx,wy);if(sx<-10||sy<-10||sx>W+10||sy>H+10)continue;
    const s=F.sl[i],code=F.sk[i],kd=code&7,rs=gR(F,gi),lr=LS.ref(F.gl[gi]),boost=lr!=null?1:clamp(rs/320,1,2.2);
    if(kd<3){let T,r,al=1;if(kd===0){T=F.sf[o+2];let L=F.sf[o+3];if(isNaN(T)){const P=starProps(s,t);T=P.T;L=P.L;}r=clamp(2.1+1.25*Math.log10(L*10+1),2.1,11)*boost;al=clamp(0.62+0.16*Math.log10(L*10+1),0.62,1);if(lr!=null){const q=LS.look(Math.log10(Math.max(L,1e-9))-lr);r=clamp(q[0]*1.25,2.6,11);al=Math.max(q[1],0.6);}}
      else if(kd===1){const P=starProps(s,t);T=P.T;r=clamp(2.4+0.3*Math.log10(P.L/1e-3+1e-9),1.5,3.2)*boost;al=0.12+0.78*visT(T);}
      else{T=40000;r=3.2*boost;al=clamp(0.9-0.25*Math.log10(Math.max((t-s.remT)/0.01,1)),0.15,0.9);}
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al;ctx.drawImage(starSpr(T),sx-r,sy-r,2*r,2*r);if(r>9*boost){ctx.globalAlpha=0.22;ctx.fillStyle=bbStr(T);ctx.fillRect(sx-r*1.5,sy-0.4,3*r,0.8);ctx.fillRect(sx-0.4,sy-r*1.5,0.8,3*r);}
      if(kd===2){const per=s.P0?nsPeriod(s,t):9;if(per<3){const a=(performance.now()/1000*TAU/Math.max(per*40,0.4))%TAU,L=8*boost,c=Math.cos(a),n=Math.sin(a);ctx.globalAlpha=0.5;ctx.strokeStyle='rgb(150,225,255)';ctx.lineWidth=0.9;ctx.beginPath();ctx.moveTo(sx-c*L,sy-n*L);ctx.lineTo(sx+c*L,sy+n*L);ctx.stroke();}}
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
    else{const r=1.9*boost;ctx.fillStyle='#000';ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();ctx.strokeStyle=code&16?'rgba(255,176,100,0.9)':'rgba(186,176,232,0.6)';ctx.lineWidth=0.9;ctx.beginPath();ctx.arc(sx,sy,r+1,0,TAU);ctx.stroke();}
    hits.push({x:sx,y:sy,r:9,o:s,p:code&8?6:5});
    if((code&8)&&(rs>160||s.key==='sun'||s.custom)&&V.showLabels){ctx.font='500 10.5px "IBM Plex Sans KR",sans-serif';const lw=ctx.measureText(s.name).width;if(labOK(sx+6,sy-6,lw)){ctx.fillStyle=s.custom?'rgba(140,230,190,0.95)':'rgba(255,226,170,0.95)';ctx.fillText(s.name,sx+6,sy-6);}}
  }
}

/* ---------- 별빛층 (LS): 크게 보이는 은하를 실제 분포대로 별로 채움 ----------
   은하의 모든 별에는 정해진 자리와 번호가 있고, 화면에 들어오는 것만 밝은 별부터 계산해 그림. 확대할수록 어두운 별까지 드러나 마지막에는 화면 속 별을 하나도 빠짐없이 그림.
   · 어떤 별이 얼마나 있는가: 은하의 별 형성 역사(g.sh) × 초기 질량 함수 × 항성 진화 경로(PHYS.track, 백색왜성은 냉각 표) → 밝기 순서로 쌓은 표 (항성 종족 합성)
   · 어디에 있는가: 은하 그림(gx.js)과 같은 늙은 별·젊은 별의 표면 밀도. 젊은 별은 성단에 70%, 나머지는 나선팔을 따라
   · 하나하나 추적: 한 번 그려진 별은 질량, 태어난 때, 금속량, 도는 궤도가 정해져 기록장(e.b)에 남고, 그 뒤로는 자기 나이에 따라 밝아지고 부풀고 폭발하거나 백색왜성이 됨. 화면을 떠났다 돌아와도, 시간을 되감아도 같은 별
   · 빠짐도 겹침도 없게: 칸마다 "언제, 어느 밝기까지 다 찾았는지"(ev)를 적어 둠. 새로 뽑은 별이 그때 이미 태어나 그 밝기를 넘었다면 이미 추적하는 별이므로 버림 → 새로 태어난 별, 새로 밝아진 별, 새로 드러난 어두운 별만 더해져 어느 시각에도 별의 통계가 맞음
   · 본 계산의 난수와 상태는 건드리지 않음. 별을 누르면 같은 질량과 나이의 별을 본 계산에 만들어 행성까지 살핌 */
const LS=(()=>{
  const MG=170,LR=Math.log(150/0.08)/MG,ZG=[2e-4,6e-4,2e-3,6e-3,0.014,0.03],TB=new Map(),GL=new Map(),NG=16,CUTY=1.7,FK=0.7;
  const NST={ms:[10,1],sg:[5,1],rgb:[14,2.2],hb:[4,1],agb:[9,2],pn:[1,1],bsg:[5,1],lbv:[4,1],rsg:[5,1],strip:[3,1],wr:[3,1],blue:[3,1]};
  const MAXN=16000,PX=new Float32Array(MAXN),PY=new Float32Array(MAXN),PV=new Float32Array(MAXN),PC=new Uint8Array(MAXN),PI=new Uint32Array(MAXN),PG=new Uint16Array(MAXN);
  const NC=18,LT0=Math.log(2300),LT1=Math.log(42000),COL=[...Array(NC)].map((_,i)=>{const c=bb(Math.exp(LT0+(LT1-LT0)*(i+0.5)/NC));return'rgb('+c[0]+','+c[1]+','+c[2]+')';}),TMP=[...Array(NC)].map((_,i)=>Math.exp(LT0+(LT1-LT0)*(i+0.5)/NC));
  let sk=null,N=0,D=[],fr=0,ms=0,capN=0,main=null,ride0=null,inn=null,on=false,key='',more=false,np=0;
  /* 금속량 하나의 별 표: 질량 170단계 × 진화 단계를 나눈 칸. 한 프레임에 몇 밀리초씩만 만듦 */
  function tab(z){let b=1e9,k=0;const l=Math.log(Math.max(z,1e-5));ZG.forEach((q,i)=>{const d=Math.abs(Math.log(q)-l);if(d<b){b=d;k=i;}});let T=TB.get(k);if(!T)TB.set(k,T={Z:ZG[k],q:k,i:0,E:[],jo:new Int32Array(MG+1),tE:new Float64Array(MG).fill(Infinity),rm:new Uint8Array(MG)});return T.ok||build(T)?T:null;}
  function build(T){const t0=performance.now(),R0=R,id=S.oid,g={Z:T.Z,spin:1,name:'',stars:new Set()},al=LAW.imf!=null?LAW.imf:IMF0,I=(a,b,p)=>Math.abs(p+1)<1e-9?Math.log(b/a):(Math.pow(b,p+1)-Math.pow(a,p+1))/(p+1),A=Math.pow(0.5,al-1.3),
      J=(a,b,q)=>(a<0.5?I(a,Math.min(b,0.5),q-1.3):0)+(b>0.5?A*I(Math.max(a,0.5),b,q-al):0),MT=J(0.08,150,1)/GM;
    R=mulberry32(77);try{while(T.i<MG){const i=T.i++,m0=0.08*Math.exp(i*LR),m1=m0*Math.exp(LR),mq=0.08*Math.exp((i+0.5)*LR),w=J(m0,m1,0)/MT,s=makeStar(g,mq/GM,0,{Z:T.Z,name:'x',planets:null});T.jo[i]=T.E.length;for(const q of s.st)if(q.k==='wd'||q.k==='ns'||q.k==='bh'||q.k==='none'){T.tE[i]=q.a;T.rm[i]=q.k==='wd'?1:s.fate&&s.fate.sn&&s.fate.sn!=='fail'?3:2;break;} /* 생을 마치는 나이와 끝: 1 백색왜성, 2 조용히, 3 초신성 */
        for(let j=0;j<s.st.length;j++){const st=s.st[j],wd=st.k==='wd',c=wd?[16,1]:NST[st.k];if(!c||!(st.b>st.a))continue;s.si=j;s.kind=wd?'wd':'star';s.remT=st.a;
          for(let q=0;q<c[0];q++){let a0,a1;if(wd){a0=st.a+(q?Math.pow(10,-4+0.5*q):0);a1=st.a+Math.pow(10,-3.5+0.5*q);}else{const e=x=>st.a+(st.b-st.a)*(1-Math.pow(1-x/c[0],c[1]));a0=e(q);a1=e(q+1);}
            const P=starProps(s,wd?st.a+Math.sqrt(Math.max(a0-st.a,1e-5)*(a1-st.a)):(a0+a1)/2);if(!(P.L>0))continue;T.E.push([Math.log10(P.L),P.T,a0,a1,i,wd?1:0,w]);}}
        if(performance.now()-t0>3)return false;}}finally{R=R0;S.oid=id;}
    {const E=T.E,n=E.length;T.jo[MG]=n;T.ja=Float64Array.from(E,e=>(e[2]+e[3])/2);T.jl=Float32Array.from(E,e=>e[0]);T.jt=Float32Array.from(E,e=>Math.log(e[1]));} /* 별 하나의 일생: 나이 → 밝기, 온도 */
    const E=T.E.sort((a,b)=>b[0]-a[0]),n=T.n=E.length;T.L=Float32Array.from(E,e=>e[0]);T.c=Uint8Array.from(E,e=>clamp(Math.floor((Math.log(e[1])-LT0)/(LT1-LT0)*NC),0,NC-1));T.a0=Float64Array.from(E,e=>e[2]);T.a1=Float64Array.from(E,e=>e[3]);T.m=Uint8Array.from(E,e=>e[4]);T.k=Uint8Array.from(E,e=>e[5]);T.w=Float64Array.from(E,e=>e[6]);T.E=null;return T.ok=true;}
  /* 은하 하나의 지금 별 인구: 밝은 것부터 쌓은 수 (태어난 별 1 M☉마다). c: 늙은 별, y: 태어난 지 1억 년이 안 된 밝은 별 */
  function pop(F,i,e,tol){const f=F.gf,o=i*GF,t=F.t,Mf=f[o+9]/(1-RET),g=F.gl[i];e.Mf=Mf;if(e.c&&Math.abs(t-e.tp)<=tol*t&&(tol>0||Mf===e.Mp))return true;
    const m=new Float64Array(SHN),cb=new Float64Array(SHN+1),hi=k=>SHT*Math.exp(k*SHQ),lo=k=>k?hi(k-1):0;let s=0,sz=0,K=0;if(g.sh)for(let k=0;k<SHN&&lo(k)<t;k++){m[k]=g.sh[k];s+=m[k];sz+=g.sh[SHN+k];K=k+1;}
    if(!(s>0)){const a=Math.min(Math.max(g.tMean||t*0.5,0.01),t);for(let k=0;k<SHN&&lo(k)<t;k++){K=k+1;if(hi(k)>=a&&lo(k)<=a){m[k]=1;s=1;sz=f[o+14];}}}
    const O=tab(sz/s),Y=tab(Math.max(f[o+14],1e-5));if(!O||!Y)return!!e.c;
    for(let k=0;k<K;k++)cb[k+1]=cb[k]+m[k];const old=b=>{const k=b<=SHT?0:Math.min(K-1,Math.ceil(Math.log(b/SHT)/SHQ-1e-9));return cb[k]+m[k]*clamp((b-lo(k))/(Math.min(hi(k),t)-lo(k)),0,1);};
    const tr=Math.min(0.2,0.1*t),t1=t-tr,Mr=Math.min(0.9,f[o+11]*1e9*tr/Mf),C1=Math.max(old(t1),1e-30),C=b=>b<=0?0:b>=t1?1-Mr+Mr*Math.min(1,(b-t1)/tr):old(b)/C1*(1-Mr),tY=e.E?0:Math.min(0.1,0.5*t),c=e.c&&e.c.length===O.n?e.c:new Float64Array(O.n),y=e.y&&e.y.length===Y.n?e.y:new Float64Array(Y.n);
    let a=0,li=0;const lc=e.lc&&e.lc.length===O.n?e.lc:new Float64Array(O.n);for(let q=0;q<O.n;q++){let A0=O.a0[q],A1=O.a1[q];if(A0<t){if(O.L[q]>CUTY&&A0<tY)A0=Math.min(tY,A1);if(A1>A0){const w=O.w[q]*(C(t-A0)-C(t-A1));a+=w;li+=w*Math.pow(10,O.L[q]);}}c[q]=a;lc[q]=li;}
    a=0;for(let q=0;q<Y.n;q++){const A0=Y.a0[q],A1=Math.min(Y.a1[q],tY);if(Y.L[q]>CUTY&&A1>A0)a+=Y.w[q]*(C(t-A0)-C(t-A1));y[q]=a;}
    /* 태어난 때를 거꾸로 찾음: 쌓은 질량의 몫 → 때 */
    e.C=C;e.tY=tY;e.Ci=y=>{if(y>=1-Mr)return Mr>0?t1+(y-1+Mr)/Mr*tr:t1;const v=Math.max(y,0)/(1-Mr)*C1;let a=0,b=K-1;while(a<b){const q=(a+b)>>1;if(cb[q+1]<v)a=q+1;else b=q;}return m[a]>0?lo(a)+clamp((v-cb[a])/m[a],0,1)*(Math.min(hi(a),t1)-lo(a)):lo(a);};
    {const B=e.b,p=B.sh[B.sv];if(p&&p.length)for(let k=0;k<K;k++)if(hi(k)<Math.min(e.tp,t)&&m[k]>p[k]*1.01+1){B.sv++;break;}B.sh[B.sv]=m;} /* 병합으로 옛 별이 더해지면 판을 바꿈 */
    e.O=O;e.Y=Y;e.c=c;e.y=y;e.lc=lc;e.nO=c[O.n-1];e.nY=a;e.tp=t;e.Mp=Mf;e.b0=lo(0);return true;}
  const cut=(L,n,l)=>{let a=0,b=n;while(a<b){const m=(a+b)>>1;if(L[m]>=l)a=m+1;else b=m;}return a;},above=(T,c,l)=>{const k=cut(T.L,T.n,l),c0=k?c[k-1]:0;if(k>=T.n)return c0;const L0=k?T.L[k-1]:T.L[0]+0.1;return c0+(c[k]-c0)*clamp((L0-l)/Math.max(L0-T.L[k],1e-9),0,1);},at=(c,n,x)=>{let a=0,b=n-1;while(a<b){const m=(a+b)>>1;if(c[m]>x)b=m;else a=m+1;}return a;},
    dl=(T,c,q,x)=>{const c0=q?c[q-1]:0,w=c[q]-c0;return w>0?((q?T.L[q-1]:T.L[0]+0.1)-T.L[q])*(1-clamp((x-c0)/w,0,1)):0;}; /* 칸과 칸 사이는 곧게 이음: 밝은 쪽 끝에서도 별의 수가 매끄럽게 변함 */
  /* 별의 표면 밀도 (전체가 1이 되게 맞춤. 길이 단위: 원반은 R_d, 타원은하는 R_e) */
  const ser=(n,Re)=>{const b=2*n-1/3;return r=>Math.exp(-b*(Math.pow((r*r+0.0016)/(Re*Re),0.5/n)-1));};
  function prep(F,i,e,T){const bt=F.gf[i*GF+15];if(e.E?e.prof&&e.dE===(gxMo(F,i)==='dE'):e.wm===T.wm&&Math.abs(e.bt-bt)<0.02)return;const RX=e.RX;let f,sB=0;
    if(e.E){e.dE=gxMo(F,i)==='dE';f=ser(e.dE?1.4:4,1);}else f=ser(2.4,0.22+1.1*bt);
    for(let k=0;k<400;k++){const a=RX*(k/400)**2,b=RX*((k+1)/400)**2,r=(a+b)/2;sB+=f(r)*TAU*r*(b-a);}
    {const Q=e.cR=new Float64Array(401);for(let k=0;k<400;k++){const a=RX*(k/400)**2,b=RX*((k+1)/400)**2,r=(a+b)/2;Q[k+1]=Q[k]+f(r)*TAU*r*(b-a)/sB;}}
    if(e.E){e.W=(x,y,r)=>r<RX?f(r)/sB:0;e.WB=null;e.prof=r=>f(Math.max(r,1e-4))/sB;return;}
    const n=96,M=T.wm,W=new Float32Array(n*n*2),dA=(2*RX/n)**2;let so=0,sy=0;for(let q=0;q<n*n;q++){so+=M[2*q];sy+=M[2*q+1];}so*=dA;sy*=dA;for(let q=0;q<n*n;q++){W[2*q]=M[2*q]/Math.max(so,1e-30)*(1-bt);W[2*q+1]=M[2*q+(sy>0?1:0)]/Math.max(sy>0?sy:so,1e-30);} /* 렌즈형은하처럼 그림에 젊은 별의 무늬가 없으면 젊은 별도 원반을 따라 놓음 */
    const bil=(x,y,c)=>{const u=(x/RX+1)*n/2-0.5,v=(y/RX+1)*n/2-0.5,a=Math.floor(u),b=Math.floor(v);if(a<0||b<0||a>=n-1||b>=n-1)return 0;const p=u-a,q=v-b,k=(b*n+a)*2+c;return(W[k]*(1-p)+W[k+2]*p)*(1-q)+(W[k+2*n]*(1-p)+W[k+2*n+2]*p)*q;};
    const av=new Float64Array(65);for(let k=0;k<=64;k++){const r=RX*k/64;let s=0;for(let j=0;j<24;j++)s+=bil(r*Math.cos(j*TAU/24),r*Math.sin(j*TAU/24),0);av[k]=s/24;}
    e.W=(x,y,r)=>r<RX?bil(x,y,0)+bt*f(r)/sB:0;e.WD=(x,y)=>bil(x,y,0);e.WB=r=>r<RX?bt*f(r)/sB:0;e.WY=(x,y)=>bil(x,y,1);e.cM=[0,1].map(c=>{const Q=new Float32Array(n*n+1);for(let q=0;q<n*n;q++)Q[q+1]=Q[q]+W[2*q+c]*dA;return Q;});e.prof=r=>{const u=clamp(r/RX*64,0,63.999),k=u|0;return av[k]+(av[k+1]-av[k])*(u-k)+bt*f(r)/sB;};
    e.wm=T.wm;e.bt=bt;if(e.kn!==T.kn){e.kn=T.kn;const p=e.b.kl;e.b.kv=null;e.b.k0=p!=null?[e.b.kt,p,e.b.sv]:null;}let s=0;for(let k=2;k<T.kn.length;k+=3)s+=T.kn[k];e.kS=s;e.fk=s>0?FK:0;}
  const hash=(a,b,c,d)=>{let h=Math.imul(a^0x9E3779B9,0x85EBCA6B);h=Math.imul(h^(h>>>15)^b,0xC2B2AE35);h=Math.imul(h^(h>>>13)^c,0x27D4EB2F);h=Math.imul(h^(h>>>16)^d,0x165667B1);return h^(h>>>15);};
  let rx=0;const rn=()=>{rx=rx+0x6D2B79F5|0;let t=Math.imul(rx^(rx>>>15),1|rx);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
  /* 별이 도는 각도. 은하를 고리 16개로 나눠 고리마다 실제 각속도로 돌리고, 무늬에 대한 상대 각도를 쌓아 둠. 빠르게 재생할 때는 한 프레임에 너무 많이 돌아 어지러우므로 무늬와의 차이를 0.02 라디안으로 제한 (느리게 재생하면 실제 빠르기 그대로) */
  const ringOf=(e,r)=>Math.min(NG-1,r/e.RX*NG|0);
  function turn(F){for(const [id,e] of GL){const i=gIdx(F,e.g);if(i==null){if(fr-e.fr>300)drop(id,e);continue;}const o=i*GF,f=F.gf,dt=F.t-e.t,u=f[o+(e.E?4:3)];e.dp=e.E?0:f[o+5]-e.pat;if(dt)for(let k=0;k<NG;k++){const w=Omega(e.g,Math.max((k+0.5)/NG*e.RX*u,0.01))*dt,d=e.E?clamp(w,-0.03,0.03):clamp(e.g.spin*w-(e.g.om||0)*dt,-0.02,0.02);e.pd[k]=d;e.ph[k]=(e.ph[k]+d)%TAU;}else e.pd.fill(0);e.t=F.t;e.pat=e.E?0:f[o+5];if(fr-e.fr>900&&!e.b.n)drop(id,e);}}
  /* 은하 속 깊이 들어가 있을 때는 화면이 그 자리의 별들과 함께 은하를 돎 (따라가는 천체가 없을 때) */
  function geo(F,i,e){const o=i*GF,f=F.gf,pa=f[o+7];return{x:f[o],y:f[o+1],cp:Math.cos(pa),sp:Math.sin(pa),q:e.E?f[o+8]:Math.max(f[o+6],0.1),u:f[o+(e.E?4:3)]*1e-3/F.a*(F.gi[i*4+1]&256?2.2:1)};}
  function ride(F){fr++;turn(F);const q=ride0;ride0=null;if(!q||V.follow||V.anim||F.t===q.t)return;const e=q.e,i=gIdx(F,e.g);if(i==null)return;const G=q.G,H=geo(F,i,e),dx=V.cx-G.x,dy=V.cy-G.y,x=(dx*G.cp+dy*G.sp)/G.u,y=(-dx*G.sp+dy*G.cp)/G.u/G.q,r=Math.hypot(x,y),th=Math.atan2(y,x)+(e.E?0:e.dp+e.pd[ringOf(e,r)]),a=r*Math.cos(th)*H.u,b=r*Math.sin(th)*H.u*H.q;V.cx=H.x+a*H.cp-b*H.sp;V.cy=H.y+a*H.sp+b*H.cp;}
  /* ── 기록장: 추적하는 별 ── r 반지름(은하 단위), th 고리와 함께 도는 자리표의 각도, tb 태어난 때, mj 질량 번호, zi 금속량 표 번호, jr 고리, fl 1 거꾸로 돎(타원은하) · 2 본 계산으로 옮김, at 나타난 때 */
  const KEEP=(d=>d>=8?160000:d>=4?90000:45000)(navigator.deviceMemory||4),LTS=(LT1-LT0)/NC,nbOf=j=>Math.max(3,Math.round(TAU*(j+0.5)));
  let wk0=0,wkA=16;let TOT=0,ZT=0,JOB=null,SNN=0,ss0=null,LT=0,fxW=0;const FX=[];
  const book=()=>({n:0,cap:0,rev:0,sv:0,sh:[],cm:new Map(),cl:[],lv:[],kv:null,k0:null,kt:0,kl:null,kw:0,A:new Int32Array(4096),an:0,af:-99,ak:'',lt:null,tpk:-1,nz:0});
  const mkE=(g,E,t,pat)=>({g,E,RX:E?6:GX.RM,ph:new Float64Array(NG),pd:new Float64Array(NG),t,pat,dp:0,fr,b:book()});
  function drop(id,e){TOT-=e.b.n;ZT-=e.b.nz;GL.delete(id);if(JOB&&JOB.e===e)JOB=null;}
  function grow(B,n){const c=Math.max(2048,B.cap*2,n),f=(C,a)=>{const q=new C(c);if(a)q.set(a);return q;};B.r=f(Float64Array,B.r);B.th=f(Float64Array,B.th);B.tb=f(Float64Array,B.tb);B.mj=f(Uint8Array,B.mj);B.zi=f(Uint8Array,B.zi);B.jr=f(Uint8Array,B.jr);B.fl=f(Uint8Array,B.fl);B.id=f(Uint32Array,B.id);B.at=f(Float64Array,B.at);B.l0=f(Float32Array,B.l0);B.c0=f(Uint8Array,B.c0);B.cap=c;}
  /* 나이 a의 밝기 (log L). LT에 온도(ln T)를 남김. 아직 태어나지 않았거나 블랙홀·중성자별이 되었으면 −99 */
  function lum(T,j,a){if(!(a>=0)||a>=T.tE[j]&&T.rm[j]!==1)return-99;const A=T.ja;let lo=T.jo[j],hi=T.jo[j+1]-1;if(hi<lo)return-99;if(a<=A[lo]){LT=T.jt[lo];return T.jl[lo];}if(a>=A[hi]){LT=T.jt[hi];return T.jl[hi];}
    while(hi-lo>1){const m=(lo+hi)>>1;if(A[m]<=a)lo=m;else hi=m;}const q=(a-A[lo])/(A[hi]-A[lo]);LT=T.jt[lo]+(T.jt[hi]-T.jt[lo])*q;return T.jl[lo]+(T.jl[hi]-T.jl[lo])*q;}
  const ang=(e,k)=>{const B=e.b,p=e.ph[B.jr[k]];return e.E?B.th[k]+(B.fl[k]&1?-p:p):e.pat+B.th[k]+p;};
  const KY=(d,L,jr,iu,ia)=>(((d*32+L)*16+jr)*65536+iu)*16777216+ia;
  function cell(e,d,L,jr,iu,ia,mk){const B=e.b,k=KY(d,L,jr,iu,ia);let c=B.cm.get(k);if(!c&&mk){c={d,L,jr,iu,ia,ev:[],s:[],z:[],zt:-1,w:0,n:0,us:fr,hs:hash(d*64+L,jr,iu,ia)};if(L){const n=1<<(L-1),nb=nbOf(jr)*n;c.h=e.RX/NG/n;c.rm=(jr*n+iu+0.5)*c.h;c.da=TAU/nb;c.am=(ia+0.5)*c.da;}B.cm.set(k,c);B.cl.push(c);if(!B.lv.includes(L))B.lv.push(L);}return c;}
  /* 그때 이미 추적하고 있던 별인가. ev = [시각, 밝기, 판, 성단까지 살폈는지] */
  function seen(e,ev,T,j,b,rn,kn){const B=e.b;for(const v of ev){if(b>v[0]||v[0]<B.tpk&&T.rm[j]!==1&&b+T.tE[j]+0.05<B.tpk||kn&&!v[3]&&v[0]-b<e.tY||lum(T,j,v[0]-b)<=v[1])continue; /* kn: 성단에서 난 별은 어린 동안 성단 쪽 기록만 봄 */if(v[2]===B.sv)return true;const p=B.sh[v[2]],q=B.sh[B.sv],k=b<=SHT?0:Math.min(SHN-1,Math.ceil(Math.log(b/SHT)/SHQ-1e-9));if(!p||!(q[k]>0)||rn()<p[k]/q[k])return true;}return false;}
  /* 뽑은 별 하나: 태어난 때를 정하고, 이미 추적하던 별이면 버림 */
  function cand(e,T,Q,yg,x,y,d,t,lim,own,rn){const tN=e.tp,B=e.b;let A0=T.a0[Q],A1=T.a1[Q];if(T.L[Q]>CUTY){if(yg)A1=Math.min(A1,e.tY);else A0=Math.max(A0,e.tY);}if(!(A1>A0))return;
    const y0=e.C(tN-A1),y1=e.C(tN-A0),b=e.Ci(y0+(y1-y0)*rn()),j=T.m[Q],l0=lum(T,j,tN-b);if(!(b<=t)||!(l0>lim))return;const c0=colI(LT);
    const r=Math.hypot(x,y);if(!(r<e.RX))return;const jr=ringOf(e,r),p=e.ph[jr];let a=(Math.atan2(y,x)-(d?-p:p))/TAU;a-=Math.floor(a);if(a>=1)a=0;
    const u=r/e.RX*NG-jr;for(const L of B.lv){const n=L?1<<(L-1):1,c=L?B.cm.get(KY(d,L,jr,Math.min(n-1,u*n|0),Math.min(nbOf(jr)*n-1,Math.floor(a*nbOf(jr)*n)))):B.cm.get(0);if(c&&c.ev.length&&seen(e,c.ev,T,j,b,rn,!!own.kv))return;}
    if(own.kv&&seen(e,own.kv,T,j,b,rn))return;
    if(B.n>=B.cap)grow(B,B.n+1);const k=B.n++;TOT++;B.rev++;B.r[k]=r;B.th[k]=a*TAU;B.tb[k]=b;B.mj[k]=j;B.zi[k]=T.q;B.jr[k]=jr;B.fl[k]=d;B.id[k]=hash(e.g.vseed|0,k,j,B.sv);B.at[k]=performance.now();B.l0[k]=l0;B.c0[k]=c0;own.c.s.push(k);
    if(B.an>=B.A.length){const q=new Int32Array(B.A.length*2);q.set(B.A);B.A=q;}B.A[B.an++]=k;}
  const GHOST=520,colI=l=>clamp((l-LT0)/LTS|0,0,NC-1); /* 빠르게 재생하면 무거운 별의 일생(수백만 년)이 한 프레임보다 짧음. 그런 별도 적어도 0.5초는 스러지며 보이게 함 */
  const mkR=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
  const idx=(C,v)=>{let a=0,b=C.length-1;while(b-a>1){const m=(a+b)>>1;if(C[m]<=v)a=m;else b=m;}return a;};
  const note=(ev,q)=>{ev.push(q);if(ev.length>7){let j=0;for(let i=1;i<ev.length-1;i++)if(ev[i][1]>ev[j][1])j=i;ev.splice(j,1);}};
  /* 칸 하나를 지금 시각, 밝기 lim까지 채움 (몇 프레임에 나눠) */
  function*fill(e,c,lim,kn){let i=gIdx(FR,e.g);if(i==null)return;for(let k=0;!pop(FR,i,e,0);k++){if(k>400||(i=gIdx(FR,e.g))==null)return;yield;}
    const t=e.tp,ver=e.b.sv,rn=mkR(hash(c.hs,++c.n,e.g.vseed|0,5)),own={c,kv:null},n96=96,RX=e.RX;let wk=0;
    const area=c.L?c.rm*c.h*c.da:0,p0=e.ph[c.jr];let mO=1,xO=1,mY=1,xY=1;const xy=(r,a)=>{const th=a+(c.d?-p0:p0);return[r*Math.cos(th),r*Math.sin(th)];};
    if(c.L){const gs=c.L<=2?4:c.L<=4?2:1;mO=xO=mY=xY=0;for(let q=0;q<gs*gs;q++){const r=c.rm+((q%gs+0.5)/gs-0.5)*c.h,[x,y]=xy(r,c.am+(((q/gs|0)+0.5)/gs-0.5)*c.da),o=e.W(x,y,r),w=e.E?0:e.WY(x,y);mO+=o;mY+=w;xO=Math.max(xO,o);xY=Math.max(xY,w);}mO*=area/gs/gs;mY*=area/gs/gs;}
    const pos=yg=>{let x=0,y=0;if(c.L){const C2=c.L<=4;for(let q=0;q<24;q++){const r1=c.rm-c.h/2,r2=r1+c.h,r=Math.sqrt(r1*r1+rn()*(r2*r2-r1*r1));[x,y]=xy(r,c.am+(rn()-0.5)*c.da);if(!C2||rn()*(yg?xY:xO)*1.15<(yg?e.WY(x,y):e.W(x,y,r)))break;}return[x,y];}
      if(!e.E){const M=e.cM[yg?1:0],tot=M[M.length-1];if(yg||rn()*(tot+e.bt)<tot){const q=idx(M,rn()*tot);return[((q%n96+rn())/n96*2-1)*RX,(((q/n96|0)+rn())/n96*2-1)*RX];}}
      const Q=e.cR,k=idx(Q,rn()*Q[400]),r=RX*((k+rn())/400)**2,th=rn()*TAU;return[r*Math.cos(th),r*Math.sin(th)];};
    const Mo=e.Mf*mO*(c.L&&e.E?0.5:1),My=e.E?0:e.Mf*(1-e.fk)*mY;
    if(Mo>0)for(let z=0;;){z-=Math.log(1-rn())/Mo;if(z>=above(e.O,e.c,lim))break;const T=e.O,[x,y]=pos(false);cand(e,T,at(e.c,T.n,z),false,x,y,c.L?c.d:e.E&&rn()<0.5?1:0,t,lim,own,rn);if((++wk&31)===0)yield;}
    if(My>0)for(let z=0;;){z-=Math.log(1-rn())/My;if(z>=above(e.Y,e.y,lim))break;const T=e.Y,[x,y]=pos(true);cand(e,T,at(e.y,T.n,z),true,x,y,0,t,lim,own,rn);if((++wk&31)===0)yield;}
    if(kn&&e.kS>0){const K3=e.kn,B=e.b,[cx,cy]=xy(c.rm,c.am),hd=c.h*0.8;for(let j=0;j<K3.length;j+=3){const L=K3[j+2],ra=(0.012+0.0085*Math.pow(L,0.36))*0.8,dx=cx-K3[j],dy=cy-K3[j+1],D0=Math.hypot(dx,dy);if(D0>ra+hd)continue; /* 성단을 칸이 차지하는 부채꼴만큼만 */
        const inn=D0<=hd,da=inn?Math.PI:Math.asin(hd/D0),v0=inn?0:Math.pow((D0-hd)/ra,1/1.3),v1=Math.pow(Math.min(1,(D0+hd)/ra),1/1.3),th0=Math.atan2(dy,dx),Mc=e.Mf*e.fk*L/e.kS*(v1-v0)*da/Math.PI,n=c.L?1<<(c.L-1):1,nb=nbOf(c.jr)*n;if(e.kn!==K3)return;own.kv=B.kv&&B.kv[j/3]||(B.k0?[B.k0]:[]);
        for(let z=0;;){z-=Math.log(1-rn())/Mc;if(z>=above(e.Y,e.y,lim))break;const T=e.Y,d=ra*Math.pow(v0+(v1-v0)*rn(),1.3),u=th0+Math.PI+(rn()*2-1)*da,x=K3[j]-d*Math.cos(u),y=K3[j+1]-d*Math.sin(u),r=Math.hypot(x,y);if((++wk&31)===0)yield;if(Math.abs(r-c.rm)>c.h/2)continue;let a=(Math.atan2(y,x)-p0)/TAU;a-=Math.floor(a);if(Math.floor(a*nb)!==c.ia)continue;cand(e,T,at(e.y,T.n,z),true,x,y,0,t,lim,own,rn);}}}
    note(c.ev,[t,lim,ver,kn]);c.w=performance.now();}
  /* 성단(그림 속 별 형성 지역)에서 태어난 별 */
  function*fillK(e,list,lim){let i=gIdx(FR,e.g);if(i==null)return;for(let k=0;!pop(FR,i,e,0);k++){if(k>400||(i=gIdx(FR,e.g))==null)return;yield;}
    const B=e.b,t=e.tp,ver=B.sv,K3=e.kn,kv=B.kv,c=cell(e,0,0,0,0,0,true),rn=mkR(hash(c.hs,++c.n,e.g.vseed|0,9)),own={c,kv:null};let wk=0;
    for(const j of list){if(B.kv!==kv||e.kn!==K3)return;const L=K3[j*3+2],ra=(0.012+0.0085*Math.pow(L,0.36))*0.8,Mc=e.Mf*e.fk*L/e.kS,ev=kv[j]||(kv[j]=B.k0?[B.k0]:[]);own.kv=ev;
      for(let z=0;;){z-=Math.log(1-rn())/Mc;if(z>=above(e.Y,e.y,lim))break;const T=e.Y,d=ra*Math.pow(rn(),1.3),u=rn()*TAU;cand(e,T,at(e.y,T.n,z),true,K3[j*3]+d*Math.cos(u),K3[j*3+1]+d*Math.sin(u),0,t,lim,own,rn);if((++wk&31)===0)yield;}
      note(ev,[t,lim,ver]);if((++wk&31)===0)yield;}
    B.kt=t;B.kl=lim;}
  /* 이 은하에서 채워야 할 칸을 찾음 */
  function need(e,I,v){const B=e.b,l0=v.whole?-1:Math.min(15,Math.max(0,Math.round(Math.log2(e.RX/NG/(0.2*v.rs))))),out=[];
    if(v.whole)out.push(cell(e,0,0,0,0,0,true));else{const n=1<<l0,h=e.RX/NG/n,R1=Math.min(NG*n-1,Math.floor((v.r0+v.rho)/h));for(let d=0;d<(e.E?2:1);d++)for(let q=Math.max(0,Math.floor((v.r0-v.rho)/h));q<=R1;q++){const jr=q>>l0,nb=nbOf(jr)*n,da=TAU/nb,rm=(q+0.5)*h,rot=e.E?(d?-1:1)*e.ph[jr]:e.pat+e.ph[jr];let a=0,b=nb;
        if(v.rho<v.r0+rm){const c=(rm*rm+v.r0*v.r0-v.rho*v.rho)/(2*rm*v.r0);if(c>-1){const w=(c>=1?0:Math.acos(c))+da+h/rm;if(w<Math.PI){a=Math.floor((v.th0-w-rot)/da);b=Math.ceil((v.th0+w-rot)/da);if(b-a>nb)b=a+nb;}}}
        const m=h*v.s*0.95+4;for(let c=a;c<b;c++){const th=(c+0.5)*da+rot,X=rm*Math.cos(th)*v.s,Y=rm*Math.sin(th)*v.s*v.q,x=v.sx+X*v.cp-Y*v.sp,y=v.sy+X*v.sp+Y*v.cp;if(x<-m||y<-m||x>W+m||y>H+m)continue;out.push(cell(e,d,l0+1,jr,q&(n-1),((c%nb)+nb)%nb,true));if(out.length>900)break;}}}
    for(const c of out)c.us=fr;I.cells=out;I.kn=null;I.dk=!v.whole&&v.rs<0.06&&!e.E;
    if(!I.dk&&!e.E&&e.kn&&e.kS>0&&I.nY>0){if(!B.kv)B.kv=new Array(e.kn.length/3);const K3=e.kn,L=[],ca=Math.cos(e.pat),sa=Math.sin(e.pat),old=performance.now()-B.kw>150;for(let j=0;j<K3.length;j+=3){const x=(K3[j]*ca-K3[j+1]*sa)*v.s,y=(K3[j]*sa+K3[j+1]*ca)*v.s*v.q,X=v.sx+x*v.cp-y*v.sp,Y=v.sy+x*v.sp+y*v.cp,m=0.2*v.s+6;if(X<-m||Y<-m||X>W+m||Y>H+m)continue;const ev=B.kv[j/3],s=ev?stat(ev,I.lm,I.F.t):B.k0?2:1;if(s===1||s===2&&old)L.push(j/3);}if(L.length)I.kn=L;}}
  /* 0 다 됨 · 1 아직 안 찾음 · 2 찾았지만 시간이 흘렀음 */
  const stat=(ev,lim,t,k)=>{let s=1;for(const q of ev)if(q[1]<=lim+0.02&&(!k||q[3])){if(Math.abs(q[0]-t)<=1e-7*t)return 0;s=2;}return s;};
  function pickJob(F,now){let best=null,bt=Infinity;for(const I of D){let nw=null;for(const c of I.cells||[]){const s=stat(c.ev,I.lm,F.t,I.dk);if(s===1){nw=c;break;}if(s===2&&now-c.w>150){const q=Math.max(...c.ev.map(v=>v[0]<=F.t?v[0]:-1));if(q<bt){bt=q;best=[I,c];}}}
      if(nw)return{e:I.e,g:fill(I.e,nw,I.lm-0.12,I.dk)};if(I.kn){I.e.b.kw=now;return{e:I.e,g:fillK(I.e,I.kn,I.lm-0.12)};}}
    return best?{e:best[0].e,g:fill(best[0].e,best[1],best[0].lm-0.12,best[0].dk)}:null;}
  function work(F,now){const t0=performance.now(),fd=Math.min(t0-wk0,150);wk0=t0;wkA+=(fd-wkA)*0.1;const bud=V.playing?clamp(wkA*0.13,2.5,8):clamp(wkA*0.35,6,14);let n=0; /* 한 프레임 시간의 8분의 1까지만 씀 */while(performance.now()-t0<bud){if(!JOB&&!(JOB=pickJob(F,now)))break;n++;if(JOB.g.next().done)JOB=null;}if(n){more=true;}
    if(TOT>KEEP&&!JOB){let o=null,q=null;for(const [id,e] of GL)if(e.b.n&&!D.some(I=>I.e===e)&&(!o||e.fr<o.fr)){o=e;q=id;}if(o)drop(q,o);else if(D.length){let e=D[0].e;for(const I of D)if(I.e.b.n>e.b.n)e=I.e;pack(e);}}}
  /* 기록장이 가득 차면 화면에서 먼 칸과 흔적 없이 사라진 별부터 지움 */
  function pack(e){const B=e.b,o=Object.assign({},B),cl=[];let n=0;const dead=k=>{const T=TB.get(o.zi[k]);return T.rm[o.mj[k]]!==1&&e.t-o.tb[k]>T.tE[o.mj[k]]+0.05;};let keep=0;for(const c of o.cl)if(c.L===0||fr-c.us<30)keep+=c.s.length;const cut=keep>KEEP*0.8;
    B.tpk=Math.max(B.tpk,e.t);B.cap=0;B.r=B.th=B.tb=B.mj=B.zi=B.jr=B.fl=B.id=B.at=B.l0=B.c0=null;grow(B,Math.min(KEEP,keep)+2048);B.cm=new Map();B.lv=[];
    for(const c of o.cl){if(!(c.L===0||fr-c.us<30))continue;const s=[],all=c.L===0&&cut;for(const k of c.s.concat(c.z)){if(dead(k)||all)continue;for(const f of['r','th','tb','mj','zi','jr','fl','id','at','l0','c0'])B[f][n]=o[f][k];s.push(n++);}c.s=s;c.z=[];if(all){c.ev=[];B.kv=null;B.k0=null;}cl.push(c);B.cm.set(KY(c.d,c.L,c.jr,c.iu,c.ia),c);if(!B.lv.includes(c.L))B.lv.push(c.L);}
    TOT+=n-B.n;ZT-=B.nz;B.nz=0;B.n=n;B.cl=cl;B.rev++;B.an=0;B.ak='';N=0;key='';more=true;}
  /* 화면에 드는 별의 목록 */
  function scan(e,I,v,t){const B=e.b,lo=I.lm-0.4,mg=70;let n=0;const nt=performance.now();
    for(const c of B.cl){if(c.z.length&&t<c.zt){B.nz-=c.z.length;ZT-=c.z.length;for(const k of c.z)c.s.push(k);c.z=[];}if(!c.s.length)continue;if(c.L){const rot=e.E?(c.d?-1:1)*e.ph[c.jr]:e.pat+e.ph[c.jr],th=c.am+rot,X=c.rm*Math.cos(th)*v.s,Y=c.rm*Math.sin(th)*v.s*v.q,x=v.sx+X*v.cp-Y*v.sp,y=v.sy+X*v.sp+Y*v.cp,m=c.h*v.s+mg;if(x<-m||y<-m||x>W+m||y>H+m)continue;}
      if(n+c.s.length>B.A.length){const q=new Int32Array((n+c.s.length)*1.5|0);q.set(B.A.subarray(0,n));B.A=q;}
      c.zt=t;for(let i=0;i<c.s.length;i++){const k=c.s[i];if(B.fl[k]&2)continue;const T=TB.get(B.zi[k]),j=B.mj[k],nu=nt-B.at[k]<GHOST;if(!nu&&T.rm[j]!==1&&t-B.tb[k]>=T.tE[j]+0.002){c.z.push(k);c.s[i--]=c.s[c.s.length-1];c.s.pop();B.nz++;ZT++;continue;} /* 폭발하거나 흔적만 남긴 별은 따로 둠 (되감으면 다시 꺼냄) */
        const jr=B.jr[k],p=e.ph[jr],th=e.E?B.th[k]+(B.fl[k]&1?-p:p):e.pat+B.th[k]+p,X=B.r[k]*Math.cos(th)*v.s,Y=B.r[k]*Math.sin(th)*v.s*v.q,x=v.sx+X*v.cp-Y*v.sp;if(x<-mg||x>W+mg)continue;const y=v.sy+X*v.sp+Y*v.cp;if(y<-mg||y>H+mg)continue;if(nu||lum(T,j,t-B.tb[k])>lo)B.A[n++]=k;}}
    B.an=n;B.af=fr;}
  /* 추적하던 무거운 별의 초신성 */
  function fx(F,now){if(!FX.length)return;ctx.globalCompositeOperation='lighter';for(let i=FX.length-1;i>=0;i--){const q=FX[i],a=(now-q.w)/1700,gi=gIdx(F,q.e.g);if(a>=1||gi==null||!q.e.b.n){FX.splice(i,1);continue;}
      const G=geo(F,gi,q.e),th=q.d+(q.e.E?0:q.e.pat)+q.e.ph[q.jr],k=K()*G.u,X=q.r*Math.cos(th)*k,Y=q.r*Math.sin(th)*k*G.q,[x0,y0]=toS(G.x,G.y),x=x0+X*G.cp-Y*G.sp,y=y0+X*G.sp+Y*G.cp;if(x<-30||y<-30||x>W+30||y>H+30)continue;
      const R=(8+12*Math.min(a*8,1))*(1-a*0.45),l=Math.min(a*12,1)*Math.pow(1-a,1.3);ctx.globalAlpha=l;ctx.drawImage(starSpr(a<0.4?12000:6500),x-R,y-R,2*R,2*R);ctx.globalAlpha=0.3*l;ctx.fillStyle='#fff';ctx.fillRect(x-R,y-0.4,2*R,0.8);ctx.fillRect(x-0.4,y-R,0.8,2*R);ctx.globalAlpha=0.28*(1-a);ctx.strokeStyle=CATC.sn;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x,y,3+a*18,0,TAU);ctx.stroke();}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
  function one(F,i,sx,sy,rs,cap,now){const g=F.gl[i],o=i*GF,f=F.gf,mo=gxMo(F,i),E=mo==='E'||mo==='dE';let e=GL.get(g.id);if(!e||e.E!==E){if(e)drop(g.id,e);GL.set(g.id,e=mkE(g,E,F.t,E?0:f[o+5]));}e.fr=fr;
    const c=GXC.get(g.id),T=c&&c.T;if(!E&&!(T&&T.wm)){more=true;return;}
    {const tol=V.playing&&!tlDrag?(rs<120?0.05:rs<400?0.004:0):0,Mn=f[o+9]/(1-RET),old=!e.c||Math.abs(F.t-e.tp)>tol*F.t||tol===0&&Mn!==e.Mp;if(old&&np>=3){more=true;if(!e.c)return;e.Mf=Mn;} /* 별 인구는 한 프레임에 셋까지만 새로 계산 */else{if(old)np++;if(!pop(F,i,e,tol)){more=true;return;}}}prep(F,i,e,T);
    const G=geo(F,i,e),k=K(),s=G.u*k,RX=e.RX,Mf=e.Mf,q=G.q,{cp,sp}=G,pat=e.pat,inv=(X,Y)=>{const dx=X-sx,dy=Y-sy;return[(dx*cp+dy*sp)/s,(-dx*sp+dy*cp)/s/q];};
    /* 화면에 들어온 질량 → 그릴 수 있는 만큼의 밝기 한계 */
    const R0=RX*s,x0=Math.max(0,sx-R0),x1=Math.min(W,sx+R0),y0=Math.max(0,sy-R0),y1=Math.min(H,sy+R0);if(x1<=x0||y1<=y0)return;let MO=0,MY=0;
    if(x1-x0>=2*R0-1&&y1-y0>=2*R0-1)MO=MY=Mf;else{const A=(x1-x0)*(y1-y0)/192/(s*s*q),ca=Math.cos(pat),sa=Math.sin(pat);for(let a=0;a<16;a++)for(let b=0;b<12;b++){const [x,y]=inv(x0+(a+0.5)*(x1-x0)/16,y0+(b+0.5)*(y1-y0)/12),r=Math.hypot(x,y);if(r>=RX)continue;const u=x*ca+y*sa,v=y*ca-x*sa;MO+=e.W(u,v,r);if(!E)MY+=e.WY(u,v);}MO=Math.min(Mf,MO*A*Mf);MY=Math.min(Mf,MY*A*Mf);}
    if(!(MO>0))return;const cnt=l=>MO*above(e.O,e.c,l)+MY*above(e.Y,e.y,l),all=MO*e.nO+MY*e.nY;let lm=-9,lref;
    if(all>cap){let a=-9,b=7;for(let j=0;j<24;j++){const m=(a+b)/2;if(cnt(m)>cap)a=m;else b=m;}lm=b;}
    {let a=-9,b=7;for(let j=0;j<18;j++){const m=(a+b)/2;if(cnt(m)>0.6*all)a=m;else b=m;}lref=all>cap?Math.max(lm,b):b-0.6*Math.log10(cap/Math.max(all,1));}
    const nO=above(e.O,e.c,lm),nY=above(e.Y,e.y,lm),full=all<=cap,slot=D.length,n0=N,mg=6;D.push({F,i,e,g,G,sx,sy,lref,rs,all,shown:0,full,lm,cap});e.lref=lref;e.res=1-Math.sqrt(1-clamp(e.lc[Math.max(0,cut(e.O.L,e.O.n,lm)-1)]/Math.max(e.lc[e.O.n-1],1e-30),0,1));
    /* 보이는 범위를 은하 원반 위의 원으로 */
    const [vx,vy]=inv(W/2,H/2),r0=Math.hypot(vx,vy),th0=Math.atan2(vy,vx);let rho=0;for(const p of[[0,0],[W,0],[0,H],[W,H]]){const c=inv(p[0],p[1]);rho=Math.max(rho,Math.hypot(c[0]-vx,c[1]-vy));}
    const I=D[slot],B=e.b,t=F.t,v={r0,th0,rho,rs:Math.hypot(W,H)/2/s,s,q,cp,sp,sx,sy,whole:Mf<2.2*MO};I.r0=r0;I.th0=th0;I.s=s;I.rho=rho;e.lm=lm;I.exp=l=>MO*above(e.O,e.c,l)+MY*above(e.Y,e.y,l);I.nY=nY;need(e,I,v);
    const ak=[sx|0,sy|0,s.toPrecision(6),lm.toFixed(2),W,H].join();if(ak!==B.ak||V.playing&&fr-B.af>=8||B.lt!=null&&Math.abs(t-B.lt)>0.1*t){B.ak=ak;scan(e,I,v,t);}
    const lc=lm-0.02,dt=B.lt!=null?t-B.lt:0,nw=performance.now();B.lt=t;let zi=-1,TT=null;
    for(let a=0;a<B.an&&N<MAXN;a++){const k=B.A[a];if(B.fl[k]&2)continue;let gh=0;if(B.zi[k]!==zi)TT=TB.get(zi=B.zi[k]);const j=B.mj[k],ag=t-B.tb[k],L=lum(TT,j,ag);
      if(L<lc){if(L===-99&&dt>0&&TT.rm[j]===3&&ag>=TT.tE[j]&&ag-dt<TT.tE[j]){SNN++;if(FX.length<10&&nw-fxW>110){fxW=nw;FX.push({e,r:B.r[k],d:B.th[k],jr:B.jr[k],w:now});}}gh=1-(nw-B.at[k])/GHOST;if(!(gh>0)||ag<0||!V.playing)continue;}
      const th=ang(e,k),X=B.r[k]*Math.cos(th)*s,Y=B.r[k]*Math.sin(th)*s*q,x=sx+X*cp-Y*sp;if(x<-mg||x>W+mg)continue;const y=sy+X*sp+Y*cp;if(y<-mg||y>H+mg)continue;let f=(nw-B.at[k])/300;if(f<1)more=true;else f=1;
      PX[N]=x;PY[N]=y;PV[N]=gh?B.l0[k]-lref-(1-gh)*1.4:L-lref-(1-f)*1.4;PC[N]=gh?B.c0[k]:colI(LT);PI[N]=k;PG[N++]=slot;}
    I.shown=N-n0;}
  const BK=[...Array(NC*5)].map(()=>[]),SP=[];
  /* v = 화면에서 가장 어두운 별보다 몇 자릿수 밝은가 → 점의 크기와 진하기 */
  const look=v=>v<1.7?[0.95+0.5*Math.max(v,0),clamp(0.34+0.42*v,0.16,1)]:[Math.min(2.4+1.55*(v-1.7),8),clamp(0.62+0.2*(v-1.7),0,1)];
  let LC=null,LK='';
  /* 점은 색과 진하기로 묶어 한꺼번에, 아주 밝은 별만 번진 빛으로 */
  function paint(X){for(const b of BK)b.length=0;SP.length=0;for(let j=0;j<N;j++){const v=PV[j],c=PC[j];if(v>1.7){SP.push(j,c);continue;}const [d,a]=look(v);BK[c*5+Math.min(4,a*5|0)].push(PX[j],PY[j],d);}
    X.globalCompositeOperation='lighter';for(let b=0;b<BK.length;b++){const L=BK[b];if(!L.length)continue;X.fillStyle=COL[b/5|0];X.globalAlpha=(b%5+0.6)/5;for(let j=0;j<L.length;j+=3){const d=L[j+2],x=L[j],y=L[j+1];if(d<1.25)X.fillRect(x-d/2,y-d/2,d,d);else{const q=d*0.3;X.fillRect(x-d/2,y-q,d,2*q);X.fillRect(x-q,y-d/2,2*q,d);}}}
    for(let j=0;j<SP.length;j+=2){const p=SP[j],[r,a]=look(PV[p]);X.globalAlpha=a;X.drawImage(starSpr(TMP[SP[j+1]]),PX[p]-r,PY[p]-r,2*r,2*r);}
    X.globalAlpha=1;X.globalCompositeOperation='source-over';}
  /* 재생이 빨라 화면의 가장 어두운 별조차 0.6초도 살지 못하면 수를 줄임 (밝기 L인 별의 수명 ≈ 100억 년 × L^-0.71). 짧게 사는 별이 한꺼번에 반짝여 어지럽지 않게 */
  let rt=0,rT=null,rW=0;const swift=lm=>rt>0?clamp(Math.max(10*Math.pow(10,-0.71*lm),0.003)/(rt*0.6),0.045,1):1;
  function draw(F,vis,now){{const w=performance.now(),d=w-rW;if(rT!=null&&d>0&&d<1000)rt+=((V.playing?Math.max(0,F.t-rT)/d*1e3:0)-rt)*0.15;rT=F.t;rW=w;}if(SK.nofus||V.hideLS||!V.started||F.t<0.05)return;if(sk!==SK||ss0!==S.seed){TB.clear();GL.clear();TOT=0;ZT=0;JOB=null;FX.length=0;SNN=0;sk=SK;ss0=S.seed;key='';}const t0=performance.now(),C=[];let A=0;
    for(const [i,sx,sy,rs] of vis){const o=i*GF,f=F.gf;if(rs<28||!(f[o+9]>1e4)||f[o+20]<0.02||!(F.gi[i*4+1]&1))continue;const r=rs*0.7,w=Math.min(W,sx+r)-Math.max(0,sx-r),h=Math.min(H,sy+r)-Math.max(0,sy-r);if(!(w>0&&h>0))continue;const mo=gxMo(F,i),a=Math.min(w*h,2*rs*rs*Math.max(f[o+(mo==='E'||mo==='dE'?8:6)],0.1));C.push([i,sx,sy,rs,a]);A+=a;}
    if(!C.length){key='';N=0;return;}C.sort((a,b)=>b[4]-a[4]);if(C.length>40)C.length=40;const dm=navigator.deviceMemory||4;if(!capN)capN=dm>=8?7000:dm>=4?5000:3000;const B=Math.max(A,W*H*0.45),cp=V.playing?capN:dm>=8?7000:dm>=4?5000:3000;on=true; /* 흐르는 동안에만 기기의 빠르기에 맞춰 수를 줄임 */
    /* 멈춘 화면이면 앞서 고른 별을 그대로 다시 그림 */
    const k2=[F.t,V.cx,V.cy,K(),V.ox,V.oy,W,H,cp|0].concat(...C.map(q=>[q[0],F.gf[q[0]*GF+9],F.gf[q[0]*GF+3],F.gi[q[0]*4+3],(x=>x?x.b.rev:0)(GL.get(F.gl[q[0]].id))])).join(),same=k2===key&&!more&&N>0;key=k2;if(same)for(const q of D)q.e.fr=fr;else{
    N=0;D=[];main=null;inn=null;more=false;np=0;for(const q of C){const e=GL.get(F.gl[q[0]].id);one(F,q[0],q[1],q[2],q[3],Math.max(12,cp*q[4]/B*(e&&e.lm!=null&&V.playing?e.cf=e.cf==null?1:e.cf+(swift(e.lm)-e.cf)*0.15:1)),now);}if(D.length){main=D[0];if(main.r0<main.e.RX*0.8)inn=main;}}
    work(F,now);if(!D.length)return;if(inn&&inn.rho<0.6)ride0={e:inn.e,G:inn.G,t:F.t};
    if(same){ /* 멈춘 화면: 한 번 그려 둔 별 그림을 그대로 얹음 */if(LK!==key){LK=key;if(!LC)LC=document.createElement('canvas');if(LC.width!==cv.width||LC.height!==cv.height){LC.width=cv.width;LC.height=cv.height;}const X=LC.getContext('2d');X.setTransform(1,0,0,1,0,0);X.globalCompositeOperation='source-over';X.globalAlpha=1;X.fillStyle='#000';X.fillRect(0,0,LC.width,LC.height);X.setTransform(DPR,0,0,DPR,0,0);paint(X);}
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1;ctx.drawImage(LC,0,0,W,H);ctx.globalCompositeOperation='source-over';}else paint(ctx);
    const d=performance.now()-t0;ms+=(d-ms)*(same?0.02:0.1);if(fr%30===0&&V.playing){const M=dm>=8?7000:dm>=4?5000:3000;if(ms>9)capN=Math.max(1200,capN*0.85);else if(ms<5&&capN<M)capN=Math.min(M,capN*1.1);}}
  /* 화면의 (px,py)에 가장 가까운 별 */
  function near(px,py,R,want){let b=-1,bd=1e9;for(let j=0;j<N;j++){const d=Math.hypot(PX[j]-px,PY[j]-py);if(d>R)continue;const s=want?d*(want(j)?1:8):d-3*Math.min(PV[j],3);if(s<bd){bd=s;b=j;}}return b;}
  const info=j=>{const I=D[PG[j]],B=I.e.b,k=PI[j],T=TB.get(B.zi[k]),p=B.mj[k];return{I,T,p,k,m:0.08*Math.exp((p+0.5)*LR),wd:I.F.t-B.tb[k]>T.tE[p]};};
  /* 고른 별을 본 계산의 별로 (질량, 태어난 때, 금속량은 추적하던 그대로. 본 계산의 난수와 번호는 되돌려 놓음) */
  function take(j){const {I,T,m,k}=info(j);return full(I.e,I.G,T,m,k);}
  function full(e,G,T,m,k){const g=e.g,B=e.b,t=S.t,id=B.id[k],r=B.r[k],th=ang(e,k),x=r*Math.cos(th),y=r*Math.sin(th)*(e.E?G.q/Math.max(g.inc,0.02):1),u=e.E?g.Re:g.Rd;let s=null;
    const f=()=>{const Rs=R,oid=S.oid,st=S.stats,mt=MUTE,rc=S.rec;S.rec=Object.assign({},rc);R=mulberry32(id);S.oid=7e8+id%2e8;S.stats=Object.assign({},st);MUTE=true;try{s=makeStar(g,m/GM,B.tb[k],{Z:T.Z});s.lit=true;s.r=Math.hypot(x,y)*u;s.th=Math.atan2(y,x);s.dir=e.E?1:g.spin;addStar(s,s.tb);processHeap(t);}finally{R=Rs;S.oid=oid;S.stats=st;S.rec=rc;MUTE=mt;}};
    if(g.w2)inW2(f);else f();if(!s||s.dead)return null;B.fl[k]|=2;B.rev++;return s;}
  function pick(px,py){if(!on||!main||main.rs<160||!N)return null;const j=near(px,py,16);if(j<0)return null;if(V.replay){toast(XL('되감아 보는 중에는 이 별을 고를 수 없어요. 지금 시점으로 돌아오면 누를 수 있어요.','Go back to the present to pick this star.'));return true;}return take(j);}
  const ok=j=>{const q=info(j);return!q.wd&&q.m>0.5&&q.m<1.6;};
  const cntF=n=>n<1e4?Math.round(n).toLocaleString('en-US'):EN?(n<1e6?Math.round(n/1e3)+' thousand':n<1e9?(n/1e6).toPrecision(3)+' million':n<1e12?(n/1e9).toPrecision(3)+' billion':(n/1e12).toPrecision(3)+' trillion'):n<1e8?Math.round(n/1e4).toLocaleString('en-US')+'만 ':n<1e12?(+(n/1e8).toPrecision(3)).toLocaleString('en-US')+'억 ':(+(n/1e12).toPrecision(3)).toLocaleString('en-US')+'조 ';
  const pct=x=>x>=0.9995?'100%':x>=0.1?(x*100).toFixed(0)+'%':x>=1e-3?(x*100).toPrecision(2)+'%':(p=>{const e=Math.floor(Math.log10(p));return e>=-6?p.toFixed(-e+1):sci(p,2);})(x*100)+'%';
  function txt(){if(!on||!main||main.rs<60||V.clean)return;let n=0,a=0;for(const q of D){n+=q.shown;a+=q.full?q.shown:Math.max(q.all,q.shown);}if(!(a>0))return;const f=n/a,t=f>=0.9995?XL('화면 속 별 '+cntF(n)+'개를 모두 하나하나 추적 · 표본 비율 100%','All '+cntF(n)+' stars in view are tracked one by one · sample 100%'):XL('별 '+cntF(n)+'개를 하나하나 추적 · 화면 속 실제 별 약 '+cntF(a)+'개 · 표본 비율 ',cntF(n)+' stars tracked one by one, of about '+cntF(a)+' in view · sample ')+pct(f);
    ctx.font=CAP_F;let q=[t];if(ctx.measureText(t).width+28>W){const p=t.split(' · ');q=[p[0],p.slice(1).join(' · ')];}const w=Math.max(...q.map(s=>ctx.measureText(s).width))+16,h=16*q.length+6,x=clamp(W/2+V.ox-w/2,6,Math.max(6,W-w-6)),y=W<700&&scY?scY-32-h:H-154-h;ctx.globalAlpha=1;ctx.fillStyle='rgba(6,8,16,0.62)';rrect(x,y,w,h,6);ctx.fill();ctx.fillStyle='rgba(205,214,236,0.95)';ctx.textBaseline='middle';ctx.textAlign='center';q.forEach((s,j)=>ctx.fillText(s,x+w/2,y+11+16*j));ctx.textAlign='left';}
  /* 은하 하나에 지금 있는 별의 수 (백색왜성 포함) */
  function count(g){if(SK.nofus||!FR)return 0;const i=gIdx(FR,g);if(i==null)return 0;let e=GL.get(g.id);if(!e||!e.c){const mo=gxMo(FR,i),E=mo==='E'||mo==='dE';e=e||mkE(g,E,FR.t,E?0:FR.gf[i*GF+5]);GL.set(g.id,e);e.fr=fr;for(let k=0;k<2&&!pop(FR,i,e,0.02);k++);if(!e.c)return 0;}return FR.gf[i*GF+9]/(1-RET)*(e.nO+e.nY);}
  return{draw,ride,pick,take,near,txt,count,ok,cntF,clear(){on=false;},get n(){return on?N:0;},get tot(){return TOT-ZT;},get mem(){return TOT;},get sn(){return SNN;},fx,get inn(){return on?inn:null;},get main(){return on?main:null;},get ms(){return ms;},get cap(){return capN;},set cap(v){capN=v;},D:()=>D,P:{PX,PY,PV,PC,PI,PG},get busy(){return !!JOB;},reset(){for(const [id,e] of [...GL])drop(id,e);key=``;},info,ref(g){const e=GL.get(g.id);return on&&e&&e.fr===fr&&main&&e.lref!=null?e.lref:null;},res(g){const e=GL.get(g.id);return e&&fr-e.fr<3&&e.res||0;},look};
})();

/* ---------- 문명 영토 ---------- */
function frameIdxOfGal(F,g){let x=g,k=0;while(x&&k<20){const i=gIdx(F,x);if(i!=null)return i;x=x.mergedInto;k++;}return null;}
function drawCivs(F){
  if(!V.showCiv||!AL('civs')||!AL('civs').length)return;const t=F.t,k=K();ctx.textBaseline='middle';
  for(const c of AL('civs')){const st=civState(c,t),sel=V.sel===c;if(st.ph==='pre')continue;if(!st.alive&&!sel)continue;
    const hi=frameIdxOfGal(F,st.home);if(hi==null||!sel&&CORE.p<1&&!c.human&&!coreIn(st.home))continue;const [hx,hy]=toS(F.gf[hi*GF],F.gf[hi*GF+1]);const Rv=F.gf[hi*GF+2];
    const hue=c.hue,fillA=st.alive?1:0.35;let sp=null;const si=idxIn(F.sl,F.ns,c.star);if(si>=0&&F.sg[si]>=0){const p=goff(F,F.sg[si],F.sf[si*4],F.sf[si*4+1]);sp=toS(p[0],p[1]);}
    let labR=0,lx=sp?sp[0]:hx,ly=sp?sp[1]:hy;
    // 확장 최전선 (은하간 도달 범위)
    if(st.ph==='galactic'&&st.reach>0){const R=st.reach*k;if(R>2){ctx.fillStyle=`hsla(${hue},85%,60%,${0.04*fillA})`;ctx.beginPath();ctx.arc(hx,hy,R,0,TAU);ctx.fill();ctx.strokeStyle=`hsla(${hue},90%,65%,${0.45*fillA})`;ctx.lineWidth=1;if(R<5000)ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);labR=R;lx=hx;ly=hy-R;}}
    // 정복한 영토: 고향 영토 + 식민 은하를 하나의 반투명 영역으로 (겹쳐도 진해지지 않음)
    const discs=[];
    if(st.r>0){const filled=st.ph==='galactic';const rk=filled?Rv*1.15:Math.min(st.r,Rv*1.15);const R=Math.max(rk*1e-3/F.a*k,filled?6:0);const cc=filled||!sp?[hx,hy]:sp;if(R>1.2){discs.push([cc[0],cc[1],R]);if(R>labR){labR=R;lx=cc[0];ly=cc[1]-R;}}}
    if(st.ph==='galactic')for(const cl of c.colonies){if(cl.t>t)continue;const ci=frameIdxOfGal(F,cl.g);if(ci==null||ci===hi)continue;const [cx,cy]=toS(F.gf[ci*GF],F.gf[ci*GF+1]);if(cx<-60||cy<-60||cx>W+60||cy>H+60)continue;discs.push([cx,cy,Math.max(7,gR(F,ci)*1.6)]);}
    if(discs.length){ctx.beginPath();for(const [x,y,r] of discs){ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,TAU);}
      {let Rm=0;for(const q of discs)Rm=Math.max(Rm,q[2]);ctx.fillStyle=`hsla(${hue},85%,58%,${(0.22*fillA*clamp(1.25-Rm/(Math.min(W,H)*0.45),0.18,1)).toFixed(3)})`;}ctx.fill('nonzero'); /* 영토가 화면을 덮을 만큼 커지면 옅게 칠해 은하가 보이게 */ctx.strokeStyle=`hsla(${hue},95%,68%,${0.7*fillA})`;ctx.lineWidth=1;ctx.stroke();}
    const mx=sp?sp[0]:hx,my=sp?sp[1]:hy,d=4;ctx.fillStyle=`hsla(${hue},90%,${st.alive?65:45}%,1)`;ctx.beginPath();ctx.moveTo(mx,my-d);ctx.lineTo(mx+d,my);ctx.lineTo(mx,my+d);ctx.lineTo(mx-d,my);ctx.closePath();ctx.fill();
    hits.push({x:mx,y:my,r:12,o:c,p:7});
    const showLab=sel||labR>22||gR(F,hi)>40;
    if(showLab&&V.showLabels){ctx.font='600 11px "IBM Plex Sans KR",sans-serif';const txt=c.name+(st.alive?'':_t[1183]),w=ctx.measureText(txt).width;const yy=labR>22?ly-8:my-12;
      ctx.fillStyle='rgba(5,8,15,0.6)';ctx.fillRect(lx-w/2-4,yy-8,w+8,16);ctx.fillStyle=`hsla(${hue},90%,72%,1)`;ctx.fillText(txt,lx-w/2,yy);hits.push({x:lx,y:yy,r:Math.max(14,w/2),o:c,p:7});}
  }
}

/* ---------- 시대 구분 ---------- */
const sts=()=>starK(LAW).TK*Math.pow(LAW.G,-3.75); // 엔진과 같은 항성 수명 배율 (핵융합·α·약한 핵력·중력 반영)
// 항성 시대의 시작·끝: 첫 별이 실제로 태어나야 시작하고(아직이면 지금 시점까지는 원시 시대), 끝은 첫 별 이후로만 옴
function fsT(){return S.flags.firstStar||Math.min(T_END,Math.max(COS.tOfA(1/21)||0.2,S.t));}
function stEnd(){return Math.max(1e5*sts(),fsT()*2);}
function eraBands(){
  const nf=SK.nofus,fs=nf?(S.flags.firstFail||Math.min(T_END,COS.tOfA(1/21)||0.2)):fsT(),se=nf?fs:stEnd(),e=[];
  const add=(n,a,b,c)=>{a=Math.max(a,0);b=Math.min(b,T_END);if(b>a)e.push([n,a,b,c]);};
  add(_t[1184],0,fs,'#7d5a3c');if(!nf)add(_t[1185],fs,se,'#c9973f'); /* 핵융합이 없는 우주에는 항성 시대가 없음 */
  const bhStart=Math.max(se,LAW.pdOn?Math.pow(10,LAW.pdLog)/1e9*8:1e31);add(_t[1186],se,bhStart,'#7f8fb0');
  const dark=Math.max(bhStart,LAW.hawk?2.1e91*LAW.G*LAW.G:T_END);add(_t[1187],bhStart,dark,'#6b4fa0');add(_t[1188],dark,T_END,'#2b2f3d');
  if(COS.turn!=null){for(const b of e)if(b[2]>COS.turn)b[2]=Math.max(b[1],COS.turn);e.push([_t[1189],COS.turn,T_END,'#b0503a']);}
  if(COS.rip!=null){const w=COS.w,k=Math.sqrt(2*Math.abs(1+3*w))/(6*Math.PI*Math.abs(1+w)),r0=COS.rip-2*k;for(const b of e)if(b[2]>r0)b[2]=Math.max(b[1],r0);e.push([_t[1190],r0,T_END,'#b0503a']);}
  return e.filter(b=>b[2]>b[1]);
}
function eraOf(t,F){
  const sec=t*3.156e16,z=F.z;
  if(COS.turn!=null&&t>COS.turn){return[_t[1189],F.Tc>T_RECK()?_t[1191]:F.Tc>6000?_t[1192]:_t[1193]];}
  if(COS.rip!=null&&S.flags.ripGal&&t>=S.flags.ripGal)return[_t[1190],_t[1194]];
  if(sec<1e-43)return[_t[1184],_t[1195]];if(sec<1e-36)return[_t[1184],_t[1196]];if(sec<1e-32)return[_t[1184],_t[1197]];
  if(sec<1e-12)return[_t[1184],_t[1198]];if(sec<2e-5)return[_t[1184],_t[1199]];if(sec<1)return[_t[1184],_t[1200]];if(sec<10)return[_t[1184],_t[1201]];
  if(F.Tc>T_RECK())return[_t[1184],sec>180&&sec<1200?_t[1202]:_t[1203]];
  if(SK.nofus){const ff=S.flags.firstFail;if(!ff||t<ff)return[_t[1184],_t[1204]];const bh0=LAW.pdOn?Math.pow(10,LAW.pdLog)/1e9*8:1e31;if(t<bh0)return[_t[1186],_t[1205]];}
  const fs=S.flags.firstStar;
  if(!fs||t<fs)return[_t[1184],_t[1204]];
  if(t<stEnd()){
    if(F.xHI>0.01)return[_t[1185],_t[1206]];
    if(z>3)return[_t[1185],_t[1207]];
    if(z>1.3&&S.real)return[_t[1185],_t[1208]];
    if(COS.deDomT&&t>COS.deDomT){if(COS.T0&&Math.abs(t-COS.T0)<0.03)return[_t[1185],S.real?_t[1209]:_t[1210]];return[_t[1185],t<150?_t[1211]:_t[1212]];}
    return[_t[1185],_t[1213]];}
  const bhStart=Math.max(stEnd(),LAW.pdOn?Math.pow(10,LAW.pdLog)/1e9*8:1e31);
  if(t<bhStart)return[_t[1186],t<1e6?_t[1214]:t<1e10?_t[1215]:_t[1216]+(LAW.pdOn&&t>Math.pow(10,LAW.pdLog)/1e9?_t[1217]:'')];
  const dark=Math.max(bhStart,LAW.whOn?whBounceT(1e11):LAW.hawk?2.1e91*LAW.G*LAW.G:Infinity); // 10¹¹ M☉ 블랙홀 증발 (엔진의 '암흑 시대' 사건과 같은 시점)
  if(t<dark)return[_t[1187],LAW.whOn?XL('블랙홀이 양자 반등으로 하나씩 화이트홀이 되어 터짐','Black holes explode one by one as white holes after quantum bounces'):LAW.hawk?_t[1218]:_t[1219]];
  return[_t[1220],_t[1221]];
}

/* ---------- 타임라인 (탐색 막대) ---------- */
function tlYr(t){return fmtYears(t*1e9).replace(/^1\.00×/,'').replace(/\.00×/,'×');}
function segs(){const E=T_END;if(E<=40)return[[0,E,'lin',0,1]];const L1=Math.min(14,E/3);if(E<=1e5)return[[0,L1,'lin',0,0.6],[L1,E,'log',0.6,1]];return[[0,L1,'lin',0,0.45],[L1,1e5,'log',0.45,0.68],[1e5,E,'log',0.68,1]];}
function tX(t,w){for(const [a,b,ty,f0,f1] of segs()){if(t<=b){const q=ty==='lin'?(t-a)/(b-a):Math.log(Math.max(t,a)/a)/Math.log(b/a);return(f0+(f1-f0)*clamp(q,0,1))*w;}}return w;}
function xT(x,w){const f=clamp(x/w,0,1);for(const [a,b,ty,f0,f1] of segs()){if(f<=f1){const q=(f-f0)/(f1-f0);return ty==='lin'?a+(b-a)*q:a*Math.pow(b/a,q);}}return T_END;}
function marks(){const m=[];const C=COS;if(C.tRec)m.push([C.tRec,'CMB']);const r=S.tReion||(S.real?C.tOfA(1/8.7):null);if(r)m.push([r,_t[1222]]);if(S.real){m.push([C.tOfA(1/3),_t[906]],[T0-4.567,_t[52]],[T0,_t[1209]],[T0+5.9,_t[340]]);}else if(C.T0)m.push([C.T0,'2.7 K']);
  if(C.turn)m.push([C.turn,_t[1223]]);if(T_END>1e3&&S.flags.firstStar)m.push([stEnd(),_t[1224]]);return m.filter(q=>q[0]!=null&&q[0]<=T_END);}
let tlDrag=false;
function drawTimeline(){
  const w=tl.width/DPR,h=tl.height/DPR,hb=11,hm=h-hb-2;tctx.setTransform(DPR,0,0,DPR,0,0);tctx.clearRect(0,0,w,h);
  tctx.fillStyle='rgba(255,255,255,0.04)';tctx.fillRect(0,0,w,hm);
  {const RI=reionOf(COS);if(RI.peak>1e-20){tctx.beginPath(); /* 이 우주의 법칙으로 계산한 별 형성률 밀도의 역사 */
    for(let x=0;x<=w;x+=2){const t=xT(x,w),v=clamp((t<=RI.t1?RI.sfr(t):COS.turn!=null&&t>COS.turn?0:RI.sfr(RI.t1)*Math.exp(-(t-RI.t1)/8))/RI.peak,0,1);const y=hm-3-v*(hm-12);x===0?tctx.moveTo(x,y):tctx.lineTo(x,y);}
    tctx.lineTo(w,hm);tctx.lineTo(0,hm);tctx.closePath();tctx.fillStyle='rgba(127,196,255,0.14)';tctx.fill();tctx.strokeStyle='rgba(127,196,255,0.45)';tctx.lineWidth=1;tctx.stroke();}}
  // 기록된 구간
  const x0=SNAP.length?tX(SNAP[0].t,w):0,xf=tX(S.t,w);tctx.fillStyle='rgba(255,191,94,0.16)';tctx.fillRect(x0,0,xf-x0,hm);
  tctx.font='500 9.5px "IBM Plex Sans KR",sans-serif';tctx.textBaseline='top';let lastX=-99;
  for(const [t,l] of marks()){const x=tX(t,w);tctx.fillStyle='rgba(200,210,230,0.3)';tctx.fillRect(x,0,1,hm);if(x-lastX>40&&x<w-30){tctx.fillStyle='rgba(200,210,230,0.75)';tctx.fillText(l,x+3,2);lastX=x;}}
  // 시대 띠
  for(const [n,a,b,c] of eraBands()){const xa=tX(a,w),xb=tX(b,w);tctx.fillStyle=c;tctx.globalAlpha=0.55;tctx.fillRect(xa,h-hb,Math.max(1,xb-xa-1),hb);tctx.globalAlpha=1;
    tctx.font='500 8.5px "IBM Plex Sans KR",sans-serif';if(xb-xa>tctx.measureText(n).width+6){tctx.fillStyle='rgba(255,255,255,0.88)';tctx.fillText(n,xa+3,h-hb+1);}}
  // 시대 경계 시각 (각 시대의 시작·끝)
  {tctx.font='500 8.5px "IBM Plex Mono",monospace';tctx.textBaseline='bottom';const B=eraBands(),yb=h-hb-1;let lastR=-99;
    const pts=[];for(let i=1;i<B.length;i++)pts.push([B[i][1],B[i-1][0]+' → '+B[i][0]]);pts.push([B.length?B[B.length-1][2]:T_END,'end']);
    for(const [t,why] of pts){const x=tX(t,w),s=tlYr(t),tw=tctx.measureText(s).width;let lx=why==='end'?w-tw-2:x+2;if(lx+tw>w-2)lx=w-tw-2;
      if(lx<=lastR+4)continue;tctx.fillStyle='rgba(255,255,255,0.55)';tctx.fillRect(x-0.5,yb-9,1,9);tctx.fillStyle='rgba(225,232,245,0.85)';tctx.fillText(s,lx,yb);lastR=lx+tw;}
    tctx.textBaseline='top';}
  // 최신 시점 · 재생 위치
  tctx.fillStyle='rgba(255,191,94,0.55)';tctx.fillRect(xf-1,0,2,hm);
  const xv=tX(VT(),w);tctx.fillStyle='#ffbf5e';tctx.beginPath();tctx.arc(xv,hm/2,5,0,TAU);tctx.fill();tctx.fillRect(xv-1,0,2,h);
  if(V.ff){const fx=tX(V.ff.target,w);tctx.strokeStyle='rgba(255,191,94,0.8)';tctx.setLineDash([3,3]);tctx.beginPath();tctx.moveTo(fx,0);tctx.lineTo(fx,hm);tctx.stroke();tctx.setLineDash([]);}
}
function seekTo(t,commit){
  if(!V.started)return;
  if(window.__GVIEW&&t>S.t+1e-9){goLive();window.__GVIEW.noFF();return;} /* 단체 실행 관전: 과거 재생만, 빨리 감기는 막음 */
  if(t>=S.t-1e-12){if(commit){if(t>S.t+1e-9&&!V.ffOn){goLive();toast(_t[1225]);return;}if(t>S.t+1e-9){goLive();V.ff={target:Math.min(t,T_END)};V.playing=true;syncPlay();toast(fmtGyr(t)+_t[1226]);}else goLive();}else if(!commit)V.replay={t:S.t};return;}
  if(!SNAP.length)return;pops.length=popQ.length=0;cosmicQ.length=0;cosmicCur=null;
  V.ff=null;const t0=SNAP[0].t;V.replay={t:Math.max(t,t0),last:Math.max(t,t0)};syncLiveBtn();
}
tl.addEventListener('pointerdown',e=>{tl.setPointerCapture(e.pointerId);tlDrag=true;const r=tl.getBoundingClientRect();seekTo(xT(e.clientX-r.left,r.width),false);});
tl.addEventListener('pointermove',e=>{if(!tlDrag)return;const r=tl.getBoundingClientRect();seekTo(xT(e.clientX-r.left,r.width),false);});
tl.addEventListener('pointerup',e=>{if(!tlDrag)return;tlDrag=false;const r=tl.getBoundingClientRect();seekTo(xT(e.clientX-r.left,r.width),true);});
['pointercancel','lostpointercapture'].forEach(ev=>tl.addEventListener(ev,()=>{if(tlDrag){tlDrag=false;if(V.replay&&V.replay.t>=S.t-1e-12)goLive();}}));
function goLive(){V.replay=null;syncLiveBtn();}
function syncLiveBtn(){$('liveBtn').hidden=!V.replay;$('replayTag').hidden=!V.replay;}
$('liveBtn').onclick=()=>{goLive();toast(_t[1227]);};

/* ---------- HUD ---------- */
let hudT=0;
function hud(now){
  if(now-hudT<90)return;hudT=now;const F=FR,t=VT();
  $('age').textContent=fmtGyr(t);
  const [era,ep]=eraOf(t,F);$('era').textContent=era;$('epoch').textContent=ep;
  const z=F.z,a=F.a;
  const zs=z>=1e4?sci(z,2):z>=-1e-9?(z<10?z.toFixed(z<1?3:2):z.toFixed(0)):'—';
  const Tc=F.Tc,Hk=F.H*977.79;
  $('cosmo').textContent=_t[1228]+zs+_t[1229]+(a<1e-3?sci(a,2):a<1e4?a.toPrecision(3):'e^'+F.lna.toPrecision(3))+_t[1230]+(Tc>=0.01&&Tc<1e5?Tc.toPrecision(3):sci(Tc,2))+' K · H '+(Math.abs(Hk)<1e5?Hk.toFixed(1):sci(Hk,2))+' km/s/Mpc';
  $('stats').textContent=_t[1231]+(F.nGal+(F.nOut||0)).toLocaleString('ko-KR')+_t[1232]+(F.ns+LS.tot).toLocaleString('ko-KR')+_t[1233]+(F.stats.sn+LS.sn).toLocaleString('ko-KR')+_t[1234]+F.stats.gmerge;if($('lawTag').hidden!==!!S.real)$('lawTag').hidden=!!S.real;
  $('speedTxt').textContent=V.ff?_t[1235]:speedText();
}

/* ---------- 과거 시점의 천체 상태 ---------- */
function stageIdxAt(s,age){for(let i=0;i<s.st.length;i++)if(age<s.st[i].b)return i;return s.st.length-1;}
function viewObj(o){
  if(!V.replay||!o||o.kind==='smbh'||o.kind==='wh'||o.kind==='wm'||o.kind==='cs'||o.kind==='civ'||o.kind==='planet'||o.kind==='god')return{o,ok:true};
  const F=FR,t=VT();
  if(o.kind==='gal'){const i=gIdx(F,o);if(i==null)return{o,ok:false,msg:o.deathT&&t>=o.deathT?_t[1236]+(o.mergedInto?o.mergedInto.name+_t[1237]:_t[1238])+_t[1239]:_t[1240]};
    const f=F.gf,p=i*GF,fl=F.gi[i*4+1];const q=Object.create(o);Object.assign(q,{x:f[p],y:f[p+1],Rvis:f[p+2],Rd:f[p+3],Re:f[p+4],Ms:f[p+9],Mbh:f[p+10],sfr:f[p+11],Mh:f[p+12],Mg:f[p+13],Z:f[p+14],bt:f[p+15],Vc:f[p+16],
      morph:MORPH_OF[F.gi[i*4]],bar:!!(fl&16),quenched:!!(fl&2),formed:!!(fl&1),qsoUntil:fl&4?t+1:-1,burstUntil:fl&128?t+1:-1,bhBin:fl&32?o.bhBin||{name:_t[1241]}:null,dead:false,
      nMerge:(o.hist||[]).filter(h=>h.t<=t&&_rx[8].test(h.text)).length,nMajor:(o.hist||[]).filter(h=>h.t<=t&&_rx[9].test(h.text)).length,sats:[]});
    return{o:q,ok:true};}
  if(o.kind==='neb'){if(t<o.tb)return{o,ok:false,msg:_t[1242]};nebFill(F);const i=idxIn(F.nl,F.nn,o);if(i<0)return{o,ok:false,msg:_t[1243]};return{o,ok:true};}
  const i=idxIn(F.sl,F.ns,o);
  if(i<0){if(t<o.tb)return{o,ok:false,msg:_t[1244]+fmtYears((o.tb-t)*1e9)+_t[1245]};if(o.deathT!=null&&t>=o.deathT)return{o,ok:false,msg:_t[1246]+(o.goneWhy||'')};return{o,ok:false,msg:_t[1247]};}
  const code=F.sk[i]&7,q=Object.create(o);q.kind=['star','wd','ns','bh'][code];q.dead=false;if(code===0)q.si=stageIdxAt(o,t-o.tb);
  q.r=F.sf[i*4];q.th=F.sf[i*4+1];if(o.comp&&!(F.sk[i]&16))q.comp=null;
  return{o:q,ok:true};
}

/* ---------- 정보 패널 ---------- */
let holdUI=false,holdT=0;const holdOn=()=>{holdUI=true;clearTimeout(holdT);},holdOff=()=>{clearTimeout(holdT);holdT=setTimeout(()=>holdUI=false,300);};
const info=$('info');['pointerdown'].forEach(ev=>info.addEventListener(ev,holdOn));['pointerup','pointercancel','pointerleave'].forEach(ev=>info.addEventListener(ev,holdOff));
let infoT=0,infoHistN=-1,infoRefs=[];
function ref(o,label){infoRefs.push(o);return'<button class="lnk" data-ref="'+(infoRefs.length-1)+'">'+esc(label)+'</button>';}
function whenStr(t){const z=1/Math.exp(COS.lnaOfT(t))-1;return _t[1248]+fmtGyr(t)+(z>=-0.001&&!(COS.turn&&t>COS.turn)?' (z = '+(z<10?z.toFixed(2):z.toFixed(0))+')':'');}
function fehStr(Z){if(Z<1e-6)return _t[1249];const f=Math.log10(Z/ZSUN);return'[Fe/H] '+(f>=0?'+':'−')+Math.abs(f).toFixed(2)+(EN?' ('+(Z/ZSUN<0.1?(Z/ZSUN).toFixed(3):(Z/ZSUN).toFixed(2))+'× solar)':_t[1250]+(Z/ZSUN<0.1?(Z/ZSUN).toFixed(3):(Z/ZSUN).toFixed(2))+_t[1251]);}
function rows(arr){return arr.filter(Boolean).map(([k,v])=>'<div class="k">'+esc(k)+'</div><div class="v">'+v+'</div>').join('');}
const SN_KO_UI={'II-P':_t[138],'II-L':_t[139],'II':_t[140],'Ib':_t[141],'Ic':_t[142]};
function nextStage(s,t){
  if(s.kind!=='star')return null;const st=s.st[s.si],nx=s.st[s.si+1];if(!nx||!isFinite(st.b))return null;
  const rem=s.tb+st.b-t;let nm=STAGE_KO[nx.k]||nx.k;if(nx.k==='ns'||nx.k==='bh'||nx.k==='none'){const f=s.fate;nm=(f.sn==='fail'?_t[157]:f.sn==='PISN'?_t[144]:f.sn==='GRB'?_t[158]:(s.snName||SN_KO_UI[f.sn]||_t[153]))+' → '+(nx.k==='none'?_t[143]:STAGE_KO[nx.k]);}
  return nm+_t[1252]+fmtYears(rem*1e9)+_t[1253];
}
function infoBody(orig){
  infoRefs=[];const t=VT();const vo=viewObj(orig),o=vo.o;let head='',type='',fields=[],acts=[];
  if(o.kind==='god'){
    return{head:esc(GOD.name),type:_t[1254]+GOD_GOAL[MODE.godGoal],fields:rows(godInfo()),acts:_t[1255]+(V.follow===orig?' on':'')+'" data-act="follow">'+(V.follow===orig?_t[1256]:_t[1257])+'</button>',extra:''};}
  if(o.kind==='planet'){const st=o.star,p=o.pl,pi=planetInfo(st,p,t);const civs=AL('civs').filter(c=>c.planet===p&&c.t0<=t);const Tc=pi.T-273.15;
    head=esc(o.name);type=_t[1258]+p.type;
    fields=[[_t[1259],ref(st,st.name)+' <span class="mut">('+esc(starTypeStr(st,t).replace(_rx[10],''))+')</span>'],!pi.status&&[_t[1260],(pi.a<0.1?pi.a.toFixed(4):pi.a.toFixed(pi.a<10?3:1))+' AU'],!pi.status&&[_t[1261],fmtPeriod(pi.per)],
      !pi.status&&[_t[1262],p.tidal?_t[1263]:(p.rot<0?_t[1264]:'')+fmtPeriod(Math.abs(p.rot)/24/365.25)],[_t[1265],(p.m<10?p.m.toFixed(2):p.m.toFixed(0))+' M⊕ · '+p.r.toFixed(2)+' R⊕'],
      !pi.status&&[_t[1266],_t[1267]+Math.round(pi.T)+' K ('+(Tc>=0?'':'−')+Math.abs(Math.round(Tc))+' °C)'],!pi.status&&[_t[1268],p.moons+_t[1161]],!pi.status&&[_t[1269],esc(pi.hab)],pi.status&&[_t[1270],'<span class="bad">'+esc(pi.status)+'</span>'],
      civs.length&&[_t[991],civs.map(c=>ref(c,c.name)).join(', ')+_t[1271]]].filter(Boolean);
    acts.push(_t[1272]);acts.push('<button class="act'+(V.follow===orig?' on':'')+'" data-act="follow">'+(V.follow===orig?_t[1256]:_t[1257])+'</button>');if(!o.star.dead)acts.push(_t[1273]);if(!o.star.dead&&!pi.status)acts.push(walkBtn());acts.push(favBtn(orig));
    acts.push(ivBtn(orig));return{head,type,fields:rows(fields),acts:acts.join(''),extra:p.note?'<p class="note">'+esc(p.note)+'</p>':''};}
  if(o.kind==='civ'){const r=civBody(o,t),dl=civErased(o,t);if(!dl)acts.push(_t[1274]);if(!dl)acts.push(_t[1275]);acts.push('<button class="act'+(V.follow===orig?' on':'')+'" data-act="follow">'+(V.follow===orig?_t[1256]:_t[1257])+'</button>');acts.push(favBtn(orig));acts.push(ivBtn(orig));acts.push(shBtn(orig));return{head:r.head,type:r.type,fields:rows(r.fields),acts:acts.join(''),extra:r.extra};}
  if(o.kind==='wh'||o.kind==='wm'||o.kind==='cs')return exoInfo(orig,t);
  if(!vo.ok){head=esc(orig.name||orig.g&&orig.g.bhName||'');type=orig.kind==='gal'?_t[1276]:orig.kind==='neb'?NEB_KO[orig.type]:_t[1277];fields=[[_t[1278],esc(vo.msg)]];
    acts.push(_t[1279]);return{head,type,fields:rows(fields),acts:acts.join('')};}
  if(o.kind==='gal'){const g=o;head=esc(g.name)+(g.cat?' <span class="cat">'+esc(g.cat)+'</span>':'');type=galTypeStr(g,t);
    if(g.dead){type=_t[1280];fields.push([_t[1281],g.mergedInto?ref(g.mergedInto.dead&&g.mergedInto.mergedInto?g.mergedInto.mergedInto:g.mergedInto,g.mergedInto.name):'—'],[_t[1282],g.deathT?whenStr(g.deathT):'—']);}
    else{const ell=g.morph==='E'||g.morph==='dE';fields.push([_t[1283],g.formed&&g.tForm!=null&&g.tForm<=t?whenStr(g.tForm):_t[1284]],g.formed&&[_t[1285],fmtYears((t-g.tForm)*1e9)],
      [_t[1286],fmtMass(g.Mh)+_t[1287]],g.formed&&[_t[1288],fmtMass(g.Ms)],g.formed&&(n=>n>0&&[XL('별의 수','Stars'),XL('약 '+LS.cntF(n)+'개','about '+LS.cntF(n))+' <span class="mut">'+XL('(확대하면 채워짐)','(zoom in to fill them in)')+'</span>'])(LS.count(orig)),g.formed&&[_t[1289],fmtMass(g.Mg)],
      g.formed&&[_t[1290],(g.sfr<0.01?g.sfr.toExponential(1):g.sfr.toFixed(g.sfr<1?3:1))+_t[1291]],g.formed&&[_t[1292],fehStr(g.Z)],
      g.formed&&[_t[1293],(ell?_t[1294]:_t[1295])+(ell?g.Re:g.Rd).toFixed(2)+' kpc'],g.formed&&[ell?_t[1296]:_t[1297],_t[1267]+(ell?g.Vc/1.41:g.Vc).toFixed(0)+' km/s'],
      g.Mbh>0&&[_t[1298],ref(smbhObj(orig),(g.bhName||_t[1298]))+' · '+fmtMass(g.Mbh)+(g.qsoUntil>t?_t[1299]:'')],
      [_t[1300],_t[1301]+g.nMerge+_t[1302]+g.nMajor+_t[1303]],
      g.formed&&(n=>[_t[1304],n<1?XL('거의 없음','almost none'):_t[1267]+(+n.toPrecision(2)).toLocaleString('en-US')+_t[1161]+' <span class="mut">'+XL('(화면에는 몇 개만 표시)','(only a few are drawn)')+'</span>'])(gcNum(g,t)));}
    acts.push(_t[1305]);
  }else if(o.kind==='smbh'){const g=o.g;head=esc(g.bhName||g.name+_t[165]);type=_t[1306]+(g.qsoUntil>t?_t[1307]:_t[1308]);
    const rs=2.95*g.Mbh*LAW.G;fields.push([_t[1309],fmtMass(g.Mbh)],[_t[1310],rs/1.496e8>0.05?(rs/1.496e8).toFixed(rs/1.496e8<10?3:1)+' AU':sci(rs,3)+' km'],[_t[1311],sci(3.3e4*g.Mbh,3)+' L☉'],
      [_t[1312],ref(g,g.name)],[_t[1313],g.formed?whenStr(g.tForm)+_t[1314]:'—'],g.bhBin&&[_t[1315],esc(g.bhBin.name)+(isFinite(g.bhBin.t)?_t[1316]:_t[1317])],
      [_t[1318],LAW.hawk?_t[1267]+sci(1.16e67*Math.pow(g.Mbh,3)*LAW.G*LAW.G,2)+_t[573]:_t[1319]]);
  }else if(o.kind==='neb'){const n=o;head=esc(n.name);type=NEB_KO[n.type];
    fields.push([_t[1320],whenStr(n.tb)],[_t[1285],fmtYears((t-n.tb)*1e9)],n.type==='gc'&&n.g&&!n.dead&&[_t[1321],_t[1267]+fmtYears((S.t-n.tb+(1-n.fl)/gcRate(n.q,n.r,n.g.Vc))*1e9)],isFinite(n.life)&&[_t[1321],_t[1267]+fmtYears(n.life*1e9)+(n.type==='pn'||n.type==='snr'?_t[1322]:'')],
      n.mass&&(m=>[_t[1309],_t[1267]+fmtMass(m)+_t[1323]+sci(m/(n.type==='gc'?0.4:0.5),2)+_t[838]])(n.mass*(1-n.fl*clamp((t-n.tb)/Math.max((n.deathT!=null?n.deathT:S.t)-n.tb,1e-9),0,1))),n.Z!=null&&[_t[1324],fehStr(n.Z)],
      [_t[1293],n.type==='hii'?_t[1267]+(n.size*1000).toFixed(0)+' pc':n.type==='pn'?_t[1325]:n.type==='gc'?_t[1326]:n.type==='oc'?_t[1327]:_t[1328]],
      n.g&&[_t[1312],ref(n.g,n.g.name)],n.src&&[_t[1329],ref(n.src,n.src.name)],(n.type==='gc'||n.type==='oc')&&orbitRow(n,t,'gal'),
      n.type==='hii'&&[_t[1330],_t[1331]],n.type==='snr'&&[_t[1332],_t[1333]],
      n.type==='gc'&&[_t[1334],_t[1335]+XL(' · 별이 서로 스치며 하나씩 빠져나가 먼 미래에는 모두 흩어짐',' · stars slip away one by one through close encounters, so it fully disperses in the far future')],n.type==='oc'&&[_t[1334],_t[1336]]);
  }else{const s=o;const ty=starType(s,t);const P=ty.P;head=esc(orig.name)+(orig.custom?_t[1337]:'');type=starTypeStr(s,t);
    fields.push(orig.origName&&[_t[1338],esc(orig.origName)],[_t[1339],s.g?ref(s.g,s.g.name):'—'],[_t[1340],whenStr(s.tb)],
      s.dead?[_t[1341],whenStr(s.deathT)]:[_t[1285],fmtYears((t-s.tb)*1e9)],
      s.dead?null:[_t[1309],fmtMass(P.M)+(Math.abs(P.M-s.m0)>0.01*s.m0?_t[1342]+s.m0.toPrecision(3)+' M☉)</span>':'')],
      (!s.dead&&s.kind!=='bh')&&[_t[1343],sci(P.L,3)+' L☉'],(!s.dead&&s.kind!=='bh')&&[_t[1344],Math.round(P.T).toLocaleString('ko-KR')+' K'],
      (!s.dead&&s.kind!=='bh')&&[_t[1345],s.kind==='ns'?(s.quark?XL('약 ','about ')+qsR(s.mrem).toFixed(1)+XL(' km (스스로 묶인 쿼크 물질 · R ∝ M^⅓)',' km (self-bound quark matter · R ∝ M^⅓)'):_t[1346]):s.kind==='wd'?_t[1267]+(P.R*696000).toFixed(0)+_t[1347]:sci(P.R,3)+' R☉'],
      s.kind==='bh'&&[_t[1310],(2.95*s.mrem*LAW.G).toFixed(1)+' km'],
      s.kind==='ns'&&[_t[1262],ty.spec.replace('P = ','')],
      [_t[1324],fehStr(s.Z)+_t[1348]+s.pop],
      s.kind==='star'&&s.st[0].k!=='bd'&&[_t[1349],_t[1267]+fmtYears(s.st[0].b*1e9)],
      nextStage(s,t)&&[_t[1350],nextStage(s,t)],
      s.comp&&!s.comp.dead&&[_t[1351],ref(s.comp,s.comp.name)],
      orbitRow(s,t,'gal'),orbitRow(s,t,'bin'),
      civOf(orig)&&[_t[991],civOf(orig).map(c=>ref(c,c.name)).join(', ')],
      s.planets&&[_t[1352],(()=>{const a=genPlanets(s)||[],n=a.filter(p=>!planetInfo(s,p,t).status).length;return a.length&&n<a.length?n?XL('처음 '+a.length+'개 가운데 '+n+'개 남음',n+' of the original '+a.length+' planets remain'):XL('처음에는 '+a.length+'개였지만 모두 사라짐','all '+a.length+' original planets are gone'):'';})()||s.planets.n+_t[1353]+(s.planets.giants?_t[60]+s.planets.giants+')':'')+(s.planets.hz?_t[1354]+s.planets.hz:'')+(s.planets.earth?_t[1355]:'')],
      orig.retired&&!V.replay&&[_t[1356],_t[1357]]);
  }
  let extra='';
  if(o.kind==='star'||o.kind==='wd'||o.kind==='ns'||o.kind==='bh'){extra=planetHTML(o,orig,t);}
  if(o.kind!=='gal')acts.push(_t[1358]);
  if((o.kind==='star'||o.kind==='wd'||o.kind==='ns'||o.kind==='bh'||o.kind==='bd')&&!orig.dead){acts.push(_t[1273]);acts.push(walkBtn());}else if(o.kind==='smbh'&&!o.g.dead)acts.push(walkBtn());
  acts.push('<button class="act'+(V.follow===orig?' on':'')+'" data-act="follow">'+(V.follow===orig?_t[1256]:_t[1257])+'</button>');
  acts.push(favBtn(orig));acts.push(ivBtn(orig));acts.push(shBtn(orig));
  return{head,type,fields:rows(fields),acts:acts.join(''),extra};
}
function fmtPeriod(yr){const d=yr*365.25;if(d<2)return(d*24).toFixed(d*24<10?1:0)+_t[984];if(d<400)return d.toFixed(d<10?2:1)+_t[978];return fmtYears(yr);}
function orbitRow(o,t,kind){const oi=orbitInfo(o,t);if(kind==='gal'&&oi.gal)return[_t[1359],_t[1267]+fmtYears(oi.gal*1e9)+_t[1360]+o.r.toFixed(1)+' kpc)</span>'];
  if(kind==='bin'&&oi.bin)return[_t[1361],fmtPeriod(oi.bin)+_t[1362]+(oi.binA<1?oi.binA.toFixed(2):oi.binA.toFixed(1))+' AU)</span>'];return null;}
function civOf(s){if(!AL('civs'))return null;const l=AL('civs').filter(c=>c.star===s&&c.t0<=VT());return l.length?l:null;}
function planetHTML(s,orig,t){
  const pls=genPlanets(orig);if(!pls||!pls.length)return'';
  let h=_t[1363]+pls.length+_t[1364];
  for(const p of pls){const pi=planetInfo(s,p,t);const civ=AL('civs')&&AL('civs').find(c=>c.planet===p&&c.t0<=t);
    const rot=p.tidal?_t[1365]:(p.rot<0?_t[1264]:'')+fmtPeriod(Math.abs(p.rot)/24/365.25);
    const Tc=pi.T-273.15;
    h+='<div class="pl'+(pi.status?' gone':'')+'"><div class="plh"><b>'+esc(p.name)+'</b><span>'+esc(p.type)+'</span></div>'+(p.note?'<p>'+esc(p.note)+'</p>':'')+
      '<div class="kv2">'+rows([!pi.status&&[_t[1260],(pi.a<0.1?pi.a.toFixed(4):pi.a.toFixed(pi.a<10?3:1))+' AU'],!pi.status&&[_t[1261],fmtPeriod(pi.per)],!pi.status&&[_t[1262],rot],
      [_t[1265],(p.m<10?p.m.toFixed(2):p.m.toFixed(0))+' M⊕ · '+p.r.toFixed(2)+' R⊕'],!pi.status&&[_t[1266],_t[1267]+Math.round(pi.T)+' K ('+(Tc>=0?'':'−')+Math.abs(Math.round(Tc))+' °C)'],
      !pi.status&&[_t[1268],p.moons+_t[1161]],!pi.status&&[_t[1269],esc(pi.hab)+(pi.score>0&&!pi.status?_t[1366]+pi.score.toFixed(2)+')</span>':'')],pi.status&&[_t[1270],'<span class="bad">'+esc(pi.status)+'</span>'],
      civ&&[_t[991],ref(civ,civ.name)+_t[1271]]].filter(Boolean))+'</div></div>';}
  return h+'</div>';
}
// 카르다쇼프 척도 (세이건 공식 K = (log₁₀P[W] − 6)/10): 에너지 사용량 추정
const KTYPE=K=>K<1?_t[1367]:K<2?_t[1368]:K<3?_t[1369]:_t[1370];
const HID=_t[1371],HIDT=_t[1372],DELH=_t[1373],DELT=_t[1374];
const KARD=(c,st)=>{const p=civPower(c,VT());return _t[1375]+p.K.toFixed(2);};
function civBody(c,t){
  const st=civState(c,t),home=st.home,pl=c.planet;
  if(civErased(c,t))return{head:esc(c.name)+_t[1381],type:_t[1382],
    fields:[[_t[1383],st.alive?_t[1384]:_t[78]],[_t[1385],DELH]],extra:_t[1386]};
  const phKo={planet:_t[1387],stellar:_t[1388],galactic:c.colonies.some(x=>x.t<=t)?_t[1389]:_t[1390],dead:_t[1391],pre:_t[1392]}[st.ph];
  const head=esc(c.name)+' <span class="cat">'+(c.human?_t[1393]:_t[1394])+'</span>';
  const H=k=>civHid(c,t,k);
  const type=_t[1395]+phKo+(st.alive?' · '+(H('K')?'K ???':KARD(c,st)):'')+(H('species')||H('gov')||H('K')||H('home')?_t[1396]:'');
  const cols=c.colonies.filter(x=>x.t<=t);let sys;
  if(st.ph==='galactic'){let ms=home.Ms;for(const x of cols){let g=x.g;while(g.dead&&g.mergedInto)g=g.mergedInto;ms+=g.Ms||0;}sys=ms/0.5*0.15;}else if(st.ph==='stellar'){const f=Math.min(1,Math.pow(st.r/Math.max(home.Rvis,0.1),2));sys=Math.max(1,f*home.Ms/0.5*0.15);}else sys=1;
  const fields=[[_t[1397],H('home')?HID:ref(c.star,pl.name)+' · '+ref(c.star,c.star.name)+' · '+esc(c.g0name)],[_t[1340],whenStr(c.t0)],
    st.ph==='pre'?[_t[1398],fmtYears((c.t0-t)*1e9)+_t[1399]]:st.alive?[_t[1285],fmtYears((t-c.t0)*1e9)]:[_t[1400],fmtYears((c.tEnd-c.t0)*1e9)+' · '+esc(c.endWhy)+' ('+fmtGyr(c.tEnd)+')'],
    godBlessed(c)&&[_t[642],_t[1401]],
    c.xa&&!H('species')&&[_t[1146],'<b>'+esc(XA_ENV[c.xa.k].name)+_t[1402]+Math.round(XA_ENV[c.xa.k].score*100)+'%<br><span class="mut">'+esc(c.xa.trait)+'</span>'],
    [_t[1403],H('gov')?HID:esc(c.traits.gov)],[_t[1404],H('gov')?HID:esc(c.traits.focus)],[_t[1405],H('gov')?HID:esc(c.traits.att)],
    everX(c,t)&&H('xt')&&[_t[762],HID],
    everX(c,t)&&!H('xt')&&[_t[762],[
        c.ftl!=null&&c.ftl<=t?_t[1406]+(hasFTL(c,t)?cMul(c.vF)+' · '+fmtGyr(c.ftl)+_t[1407]:_t[1408]+fmtGyr(c.ftl)+_t[1409]+fmtGyr(lostAt(c.ftlSeg,t))+_t[1410]):null,
        c.tm!=null&&c.tm<=t?_t[1411]+(hasTM(c,t)?fmtGyr(c.tm)+_t[1407]:_t[1408]+fmtGyr(c.tm)+_t[1409]+fmtGyr(lostAt(c.tmSeg,t))+_t[1410])+_t[1412]+(c.hist||[]).filter(h=>h.tm&&h.t<=t).length+_t[1413]:null,
        c.fw!=null&&c.fw<=t?_t[1414]+(hasFW(c,t)?fmtGyr(c.fw)+_t[1415]:_t[1416]+fmtGyr(c.fw)+_t[1417]+fmtGyr(lostAt(c.fwSeg,t))+_t[1410])+_t[1418]+civHidN(c,t)+_t[1419]+(c.dead&&c.hide?_t[1420]:''):null].filter(Boolean).join('<br>')],
    H('terr')?[_t[1421],HID]:isFinite(c.tSpace)?[_t[1422],(hasFTL(c,t)?'<b>'+cMul(c.vF)+_t[1423]:cPct((c.v*100).toFixed(1))+(c.ftl!=null&&c.ftl<=t?_t[1424]:''))+' · '+(t>=c.tSpace?_t[1425]+fmtGyr(c.tSpace):_t[1426]+fmtGyr(c.tSpace))]:[_t[1421],_t[1427]],
    st.r>0&&!H('terr')&&[_t[1428],st.ph==='galactic'?_t[1429]+esc(home.name)+_t[1430]:_t[1431]+(st.r<1?(st.r*1000).toFixed(0)+' pc':st.r.toFixed(1)+' kpc')+' · '+esc(home.name)],
    st.reach>0&&!H('terr')&&[_t[1432],_t[1433]+(st.reach<1?(st.reach*1000).toPrecision(3)+' kpc':st.reach.toPrecision(3)+' Mpc')+_t[1434]+(cols.length+1)+_t[1435]],
    st.alive&&st.ph!=='planet'&&!H('terr')&&[_t[1436],_t[1267]+sci(sys,2)+_t[1161]],
    c.contacts.size&&[_t[1437],[...c.contacts].map(o=>ref(o,o.name)).join(', ')]];
  if(st.alive)fields.splice(3,0,[_t[1438],H('stats')?HID:(()=>{const v=civCoh(c,t)*100,b=(c.coh0!=null?c.coh0:0.5)*100;return'<b>'+Math.round(v)+'%</b>'+(st.dec>0.01&&b-v>=1?_t[1439]+Math.round(b)+_t[1440]:'');})()]);
  if(st.alive&&H('K'))fields.splice(3,0,[_t[758],HID]);
  else if(st.alive){const p=civPower(c,t);fields.splice(3,0,[_t[758],'<b>K ≈ '+p.K.toFixed(2)+'</b> · '+KTYPE(p.K)+(st.dec>0.01?_t[1441]:'')+_t[1442]+sci(Math.pow(10,p.logP),2)+_t[1443]]);
    const dks=(c.dks||[]).filter(d=>d.t0<=t);
    if(st.dk)fields.splice(4,0,[_t[1444],'<b>'+esc(st.dk.why)+_t[1445]+Math.round(st.dec*100)+_t[1446]+fmtGyr(st.dk.t0)+_t[1447]+fmtYears((st.dk.te-st.dk.t0)*1e9)+_t[1448]+(st.dk.die?_t[1449]:_t[1450]+fmtGyr(st.dk.te))+_t[1451]]);
    else if(dks.length)fields.splice(4,0,[_t[1452],dks.length+_t[772]+(st.scar>0.005?_t[1453]+Math.round(st.scar*100)+_t[1454]:'')]);}
  let extra=_t[1455]+(H('species')?'<div class="sp">'+HID+'</div>':'<div class="sp"><b>'+esc(c.species.name)+'</b><ul>'+c.species.lines.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul></div>');
  const pi=planetInfo(c.star,pl,c.t0);
  if(H('home'))extra+=_t[1456]+HID+'</div>';else extra+=_t[1456]+rows([[_t[1457],esc(pl.name)+' ('+esc(pl.type)+')'],[_t[1458],_t[1267]+Math.round(pi.T)+' K'],[_t[1459],EN?(pl.m/(pl.r*pl.r)).toFixed(2)+'× Earth':_t[1460]+(pl.m/(pl.r*pl.r)).toFixed(2)+_t[1]],[_t[1261],fmtPeriod(pi.per)],[_t[1461],pl.tidal?_t[1462]:fmtPeriod(Math.abs(pl.rot)/24/365.25)]])+'</div>';
  return{head,type,fields,extra};
}

/* ===== 문명 수치 자세히 보기 ===== */
function csVerdict(v,h,peace){const r=h>0?v/h:(v>0?Infinity:1);
  if(peace){const d=v-h;return Math.abs(d)<6?['eq',_t[1490],_t[1491]]:d>0?['up',_t[1492],EN?Math.round(d)+' pts above humanity':_t[1493]+Math.round(d)+_t[1494]]:['dn',_t[1495],EN?Math.round(-d)+' pts below humanity':_t[1493]+Math.round(-d)+_t[1496]];}
  const pc=x=>EN?x+'% of humanity':_t[1497]+x+'%';
  if(r>=0.9&&r<=1.1)return['eq',_t[1490],pc(Math.round(r*100))];
  if(r>1.1){const x=r>=10?(isFinite(r)?Math.round(r).toLocaleString('ko-KR'):'∞'):r.toFixed(1);return['up',r>=1.4?_t[1498]:_t[1499],EN?x+'× humanity':_t[1497]+x+_t[1]];}
  return['dn',r<=0.6?_t[1500]:_t[1501],pc(r*100<1?(r*100).toFixed(1):Math.round(r*100))];}
/* 서술 생성: 문명마다 고정된 씨앗으로 문장 묶음에서 골라 조합한다 (같은 문명은 언제 열어도 같은 성격, 문명끼리는 서로 다름).
   체제·성향·종의 신체와 환경·수치·역사(전쟁, 암흑기, 건축물, 초월적 능력)에 따라 고르는 묶음이 달라진다. */
const CS_GOV3={
 [_t[471]]:[_t[1463],_t[1502],_t[1503]],
 [_t[472]]:[_t[1464],_t[1504],_t[1505]],
 [_t[463]]:[_t[1465],_t[1506],_t[1507]],
 [_t[464]]:[_t[1466],_t[1508],_t[1509]],
 [_t[465]]:[_t[1467],_t[1510],_t[1511]],
 [_t[466]]:[_t[1468],_t[1512],_t[1513]],
 [_t[467]]:[_t[1469],_t[1514],_t[1515]],
 [_t[468]]:[_t[1470],_t[1516],_t[1517]],
 [_t[469]]:[_t[1471],_t[1518],_t[1519]],
 [_t[470]]:[_t[1472],_t[1520],_t[1521]]};
const CS_ATT3={
 [_t[481]]:[_t[1474],_t[1522],_t[1523]],
 [_t[482]]:[_t[1475],_t[1524],_t[1525]],
 [_t[483]]:[_t[1476],_t[1526],_t[1527]],
 [_t[484]]:[_t[1477],_t[1528],_t[1529]],
 [_t[485]]:[_t[1478],_t[1530],_t[1531]],
 [_t[486]]:[_t[1479],_t[1532],_t[1533]],
 [_t[487]]:[_t[1480],_t[1534],_t[1535]],
 [_t[683]]:[_t[1481]]};
const CS_FOCUS2={
 [_t[473]]:[_t[1536],_t[1537]],
 [_t[474]]:[_t[1483],_t[1538]],
 [_t[475]]:[_t[1484],_t[1539]],
 [_t[476]]:[_t[1485],_t[1540]],
 [_t[477]]:[_t[1486],_t[1541]],
 [_t[478]]:[_t[1487],_t[1542]],
 [_t[479]]:[_t[1488],_t[1543]],
 [_t[480]]:[_t[1489],_t[1544]]};
const CS_FOCUS2_LO={
 [_t[473]]:[_t[1545],_t[1546]],
 [_t[474]]:[_t[1547],_t[1548]],
 [_t[477]]:[_t[1486],_t[1549]],
 [_t[478]]:[_t[1487],_t[1550]]};
function csText(c,t,st,sv,hs){
  const H=k=>{let x=Math.imul(((c.id|0)+1)*40503+k*7919,2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return(x>>>0)/4294967296;},pk=(k,a)=>a[Math.floor(H(k)*a.length)%a.length];
  const b=c.b||{tech:1,mil:1,eco:1,peace:50},rels=AL('rels').filter(r=>(r.a===c||r.b===c)&&r.t0<=t),cur=rels.filter(r=>r.tEnd==null||r.tEnd>t).map(r=>relType(r,t)),
    nWar=cur.filter(x=>x===_t[612]).length,nPeace=cur.filter(x=>x===_t[841]).length,nTrade=cur.filter(x=>x===_t[859]).length,wars=rels.filter(r=>r.phases.some(p=>p[0]<=t&&p[1]===_t[612])).length,
    cols=c.colonies.filter(x=>x.t<=t).length,dks=(c.dks||[]).filter(d=>d.t0<=t).length,megas=(c.mega||[]).filter(m=>m.t<=t),L=c.species.lines.join(' / '),
    six=_rx[11].test(L),tall=/3 m/.test(L),ir=_rx[12].test(L),uv=_rx[13].test(L),aqua=_rx[14].test(L),cold=_rx[15].test(L),hot=_rx[16].test(L),tidal=!!c.planet.tidal&&!c.human,
    hive=_rx[17].test(L),indiv=_rx[18].test(L),matri=_rx[19].test(L),mind=_rx[20].test(L)||c.traits.gov===_t[465],life=+(_rx[21].exec(L)||[0,150])[1],
    space=st.ph!=='planet',gal=st.ph==='galactic',K=sv.K,ftl=hasFTL(c,t),tm=hasTM(c,t),age=fmtYears(Math.max(0,(Math.min(t,c.tEnd)-c.t0))*1e9),hw=c.planet.name;
  const P=[],C=[],E=[];
  if(c.human){ // 인류는 실제 모습에 맞춘 서술
    P.push(K<1?_t[1473]:space?_t[1551]:_t[1552]);
    P.push(K<1?_t[1553]:_t[1554]);
    C.push(_t[1555],CS_ATT3[_t[683]][0],K<1?_t[1556]:_t[1557]);
    E.push(K<1?_t[1558]:_t[1559]);
  }else{
    // ── 정치 ──
    P.push(pk(1,CS_GOV3[c.traits.gov]||[_t[1560]+c.traits.gov+_t[1561]]));
    P.push(pk(2,mind?[_t[1562],_t[1563],_t[1564]]
      :hive?[_t[1565],_t[1566],_t[1567]]
      :matri?[_t[1568],_t[1569],_t[1570]]
      :[_t[1571],_t[1572],_t[1573],_t[1574]]));
    P.push(pk(3,[_t[1575],_t[1576],_t[1577],_t[1578],_t[1579],_t[1580],_t[1581],_t[1582],_t[1583],_t[1584]]));
    P.push(sv.peace>=75?pk(4,[_t[1585],_t[1586],_t[1587]])
      :sv.peace>=55?pk(4,[_t[1588],_t[1589],_t[1590]])
      :sv.peace>=35?pk(4,[_t[1591],_t[1592],_t[1593]])
      :pk(4,[_t[1594],_t[1595],_t[1596]]));
    P.push(b.mil>=1.2?pk(5,[_t[1597],_t[1598],_t[1599]])
      :b.mil<=0.7?pk(5,[_t[1600],_t[1601],_t[1602]])
      :pk(5,[_t[1603],_t[1604],_t[1605]]));
    if(space)P.push(pk(6,gal?[_t[1606],_t[1607],_t[1608]]
      :[_t[1609],_t[1610],_t[1611]]));
    if(ftl)P.push(pk(7,[_t[1612],_t[1613]]));
    if(tm)P.push(pk(8,[_t[1614],_t[1615]]));
    if(rels.length)P.push(_t[1616]+rels.length+_t[1617]+(wars?_t[1618]+wars+_t[1619]:_t[1620])+'.'+(nWar?_t[1621]+nWar+_t[1622]:'')+(nPeace+nTrade?_t[1623]+nPeace+_t[1624]+nTrade+_t[1625]:''));
    else P.push(pk(9,[_t[1626],_t[1627]]));
    // ── 문화 ──
    C.push(mind?pk(11,[_t[1628],_t[1629]])
      :hive?pk(11,[_t[1630],_t[1631]])
      :matri?pk(11,[_t[1632],_t[1633]])
      :pk(11,[_t[1634],_t[1635]]));
    C.push(pk(12,CS_ATT3[c.traits.att]||['']));
    C.push(pk(13,(!space&&CS_FOCUS2_LO[c.traits.focus])||CS_FOCUS2[c.traits.focus]||[''])); /* 아직 고향 항성계를 못 벗어난 문명은 꿈·연구 단계의 서술 */
    const env=[];
    if(six)env.push(pk(14,[_t[1636],_t[1637]]));
    if(tall)env.push(pk(14,[_t[1638],_t[1639]]));
    if(ir)env.push(pk(15,[_t[1640],_t[1641]]));
    if(uv)env.push(pk(15,[_t[1642],_t[1643]]));
    if(tidal)env.push(pk(16,[_t[1644],_t[1645]]));
    if(aqua)env.push(pk(17,[_t[1646],_t[1647]]));
    if(cold)env.push(pk(18,[_t[1648],_t[1649]]));
    if(hot)env.push(pk(18,[_t[1650],_t[1651]]));
    if(env.length)C.push(env[Math.floor(H(19)*env.length)]);if(env.length>2)C.push(env[(Math.floor(H(19)*env.length)+1)%env.length]);
    C.push(pk(20,[_t[1652],_t[1653],_t[1654],_t[1655],_t[1656],_t[1657],_t[1658],_t[1659],_t[1660],_t[1661],_t[1662],_t[1663],_t[1664],_t[1665]]));
    C.push(pk(21,[_t[1666],_t[1667],_t[1668],_t[1669],_t[1670],_t[1671],_t[1672],_t[1673],_t[1674],_t[1675],_t[1676],_t[1677]]));
    C.push(pk(22,[_t[1678],_t[1679],_t[1680],_t[1681],_t[1682],_t[1683],_t[1684],_t[1685],_t[1686],_t[1687],_t[1688],_t[1689]]));
    C.push(life>=300?pk(23,[_t[1690]+life+_t[1691],_t[1267]+life+_t[1692]])
      :life<=110?pk(23,[_t[1690]+life+_t[1693],_t[1267]+life+_t[1694]])
      :pk(23,[_t[1695]+life+_t[1696],_t[1267]+life+_t[1697]]));
    C.push(pk(24,[_t[1698],_t[1699],_t[1700],_t[1701],_t[1702],_t[1703],_t[1704],_t[1705]]));
    C.push(_t[1706]+age+_t[1561]);
    if(megas.length)C.push(pk(25,[_t[1707],_t[1708],_t[1709]]));
    if(dks)C.push(pk(26,[_t[1710]+dks+_t[1711],_t[1710]+dks+_t[1712],_t[1713]+dks+_t[1714]]));
    if(c.tm!=null&&c.tm<=t)C.push(pk(27,[_t[1715],_t[1716],_t[1717]]));
    // ── 경제 ──
    {const ek=c.iv&&c.iv.eco,dic=c.traits.gov===_t[471]||c.traits.gov===_t[472];
    E.push(pk(31,ek===_t[575]?(dic?[_t[1718],_t[1719],_t[1720]]:[_t[1721],_t[1722],_t[1723]]):ek===_t[577]?[_t[1724],_t[1725],_t[1726]]:ek===_t[576]?[_t[1727],_t[1728],_t[1729],_t[1730],_t[1731],_t[1732]]
      :mind||c.traits.gov===_t[470]?[_t[1733],_t[1734],_t[1735]]
      :c.traits.gov===_t[471]||c.traits.gov===_t[472]?[_t[1718],_t[1719],_t[1720]]
      :c.traits.att===_t[484]?[_t[1724],_t[1725],_t[1726]]
      :c.traits.gov===_t[468]||c.traits.gov===_t[466]?[_t[1721],_t[1722],_t[1723]]
      :[_t[1727],_t[1728],_t[1729],_t[1730],_t[1731],_t[1732]]));}
    E.push(pk(32,[_t[1736],_t[1737],_t[1738],_t[1739],_t[1740],_t[1741],_t[1742],_t[1743]]));
    {const ek=c.iv&&c.iv.eco,g=c.traits.gov,ES=ek===_t[575]?'plan':ek===_t[577]?'mkt':ek===_t[576]?'mix':(mind||g===_t[470])?'comm':(g===_t[471]||g===_t[472]||g===_t[468]||g===_t[466])?'plan':c.traits.att===_t[484]?'mkt':'mix',x=b.eco.toFixed(1);
     /* 성장 서술은 경제 체제에 맞춤 (계획경제에 '경쟁이 치열' 같은 말이 붙지 않게) */
     var GROW=ES==='plan'?[_t[1744]+x+_t[1745],_t[1746]+x+_t[1747]]
       :ES==='comm'?[_t[1748]+x+_t[1745],_t[1749]+x+_t[1747]]
       :ES==='mkt'?[_t[1750]+x+_t[1751],_t[1752]+x+_t[1745],_t[1753]+x+_t[1747]]
       :[_t[1750]+x+_t[1751],_t[1752]+x+_t[1745]];}
    E.push(b.eco>=1.25?pk(33,GROW)
      :b.eco<=0.8?pk(33,[_t[1754]+Math.round(b.eco*100)+_t[1755],_t[1756]+Math.round(b.eco*100)+_t[1757],_t[1758]+Math.round(b.eco*100)+_t[1759]])
      :pk(33,[_t[1760]+b.eco.toFixed(2)+_t[1745],_t[1761]+b.eco.toFixed(2)+_t[1745]]));
    E.push(_t[1762]+sci(Math.pow(10,6+10*K),2)+_t[1763]+(gal?pk(34,[_t[1764],_t[1765]])
      :st.ph==='stellar'?pk(34,[_t[1766],_t[1767]])
      :K>=0.95?pk(34,[_t[1768],_t[1769]])
      :pk(34,[_t[1770],_t[1771]])));
    E.push(pk(35,({[_t[473]]:[_t[1772],_t[1773]],[_t[474]]:[_t[1774],_t[1775]],[_t[475]]:[_t[1776],_t[1777]],[_t[476]]:[_t[1778],_t[1779]],[_t[477]]:[_t[1780],_t[1781]],[_t[478]]:[_t[1782],_t[1783]],[_t[479]]:[_t[1784],_t[1785]],[_t[480]]:[_t[1786],_t[1787]]})[c.traits.focus]||[_t[1788]]));
    E.push(K>=2?pk(36,[_t[1789],_t[1790],_t[1791]])
      :K>=1?pk(36,[_t[1792],_t[1793],_t[1794]])
      :pk(36,[_t[1795],_t[1796],_t[1797]]));
    E.push(pk(37,[_t[1798],_t[1799],_t[1800],_t[1801],_t[1802],_t[1803],_t[1804],_t[1805]]));
    if(cols)E.push(_t[1806]+cols+_t[1807]);
    E.push(nTrade?_t[1808]+nTrade+_t[1809]:c.traits.att===_t[484]?_t[1810]:pk(38,[_t[1811],_t[1812]]));
    if(megas.length)E.push(_t[1813]+megas.length+_t[1814]);
    E.push(pk(39,[_t[1815],_t[1816],_t[1817],_t[1818],_t[1819],_t[1820],_t[1821],_t[1822]]));
  }
  if(st.dk)P.push(_t[1823]+st.dk.why+_t[1824]+pk(41,[_t[1825],_t[1826],_t[1827]]));
  if(st.dk)E.push(pk(42,[_t[1828],_t[1829]]));
  if(c.human){C.push(_t[1706]+age+_t[1561]);E.push(_t[1762]+sci(Math.pow(10,6+10*K),2)+_t[1830]+(megas.length?_t[1831]+megas.length+_t[1832]:''));if(rels.length)P.push(_t[1616]+rels.length+_t[1833]+(wars?_t[1834]+wars+_t[1835]:'')+'.');}
  if(c.xa){const X=XA_ENV[c.xa.k];P.unshift(X.pol);C.unshift(_t[1836]+X.name+_t[1837]+c.xa.trait+_t[1838]);E.unshift(X.eco);}
  return{pol:P.filter(Boolean).join(' '),cul:C.filter(Boolean).join(' '),eco:E.filter(Boolean).join(' ')};}
function openCStat(c){
  const t0=VT(),alive=civState(c,t0).alive,t=alive?t0:Math.min(t0,c.tEnd-(c.tEnd-c.t0)*1e-6),st=civState(c,t),sv=civStats(c,t),hs=c.human?sv:humanStats(t),tx=csText(c,t,st,sv,hs);
  const hue=c.hue||200,col='hsl('+hue+',70%,62%)',f=v=>v>=1000?Math.round(v).toLocaleString('ko-KR'):v>=100?v.toFixed(0):v.toFixed(1);
  const spd=sv.vplan>0?(sv.vplan>=1?cMul(sv.vplan)+_t[1839]:cPct((sv.vplan*100).toFixed(1)))+(sv.vmax>0?'':_t[1840]):_t[1841];
  const rowsD=[['coh',_t[1438],_t[1842]],['mil',_t[1843],_t[1844]],['peace',_t[1845],_t[1846]],['eco',_t[1847],_t[1848]],['tech',_t[1849],_t[1850]],['mob',_t[1851],_t[1852]+spd]];
  const rowsH=rowsD.map(([k,nm,ds])=>{const v=sv[k],h=hs[k],pc=k==='peace'||k==='coh',mx=pc?100:Math.max(v,h,1)*1.08,dd=v-h,vd=k==='coh'?(Math.abs(dd)<6?['eq',_t[1490],_t[1491]]:dd>0?['up',_t[1853],EN?Math.round(dd)+' pts above humanity':_t[1493]+Math.round(dd)+_t[1854]]:['dn',_t[1855],EN?Math.round(-dd)+' pts below humanity':_t[1493]+Math.round(-dd)+_t[1856]]):csVerdict(v,h,k==='peace');
    return'<div class="csRow"><div class="nm"><b>'+nm+'</b><span>'+esc(ds)+_t[1857]+clamp(100*v/mx,0.5,100).toFixed(1)+'%;background:'+col+'"></i></u><strong>'+f(v)+(k==='coh'?'%':'')+_t[1858]+clamp(100*h/mx,0.5,100).toFixed(1)+'%;background:#8891a6"></i></u><strong>'+f(h)+(k==='coh'?'%':'')+'</strong></div></div>'+
      (c.human?_t[1859]:'<div class="csV '+vd[0]+'"><b>'+vd[1]+'</b><span>'+vd[2]+'</span></div>')+'</div>';}).join('');
  const mega=(c.mega||[]).filter(m=>m.t<=t).map(m=>{const d=MEGA.find(x=>x.k===m.k);return'<li><b>'+esc(d.name)+'</b><span>'+esc(d.d)+'</span><i>'+fmtGyr(m.t)+_t[1860];}).join('');
  /* 다음 단계 = 지금까지 지은 가장 높은 단계보다 위의 첫 건축물. 그보다 낮은데 안 지은 것은 '건너뜀'으로 따로 표시 */
  const built=(c.mega||[]).filter(m=>m.t<=t),hasM=k=>built.some(x=>x.k===k),topK=built.reduce((a,m)=>{const d=MEGA.find(x=>x.k===m.k);return d?Math.max(a,d.K):a;},-1);
  const nextM=MEGA.find(m=>!hasM(m.k)&&m.K>topK),skipM=MEGA.filter(m=>!hasM(m.k)&&m.K<=topK);
  const tot=['mil','eco','tech','mob'].map(k=>hs[k]>0?sv[k]/hs[k]:1),gm=Math.pow(tot.reduce((a,x)=>a*Math.max(x,1e-6),1),0.25),ov=csVerdict(gm,1,false);
  const Hc=k=>civHid(c,t0,k);
  $('cstatBody').innerHTML='<h2>'+esc(c.name)+'</h2><div class="csSub">'+(Hc('species')?'???':esc(c.species.name))+' · '+fmtGyr(t)+_t[1861]+(alive?'':_t[1862])+_t[1863]+(Hc('K')?'???':sv.K.toFixed(2))+(st.dk?_t[1864]:'')+'</div>'+
    '<div class="csTop"><div>'+(Hc('gov')?_t[1865]+HID+'</p>':_t[1866]+esc(tx.pol)+_t[1867]+esc(tx.cul)+_t[1868]+esc(tx.eco)+'</p>')+'</div>'+
    _t[1869]+(Hc('mega')?'<div class="none">'+HID+'</div>':mega?'<ul>'+mega+'</ul>':_t[1870])+(skipM.length&&!Hc('mega')?_t[1871]+skipM.map(m=>esc(m.name)).join(', ')+'</div>':'')+(nextM&&!Hc('mega')?_t[1872]+esc(nextM.name)+(sv.K>=nextM.K?(alive?_t[1873]:_t[1874]):' (K ≥ '+nextM.K.toFixed(2)+_t[1875])+'</div>':'')+'</div></div>'+
    _t[1876]+(Hc('stats')?'<p>'+HID+_t[1877]:rowsH+
    '<div class="csNote">'+(c.human?_t[1878]:_t[1879]+(ov[1]===_t[1490]?_t[1880]:ov[1]===_t[1498]?_t[1881]:ov[1]===_t[1500]?_t[1882]:_t[1883]+ov[1])+'</b> ('+ov[2]+_t[1884]+(hs.ref?_t[1885]:_t[1886]+fmtGyr(t)+_t[1887]))+_t[1888]);
  V.csPlay=V.playing;V.playing=false;syncPlay();$('cstat').hidden=false;$('cstatX').focus();}
function closeCStat(){if($('cstat').hidden)return;$('cstat').hidden=true;if(V.csPlay){V.playing=true;syncPlay();}V.csPlay=false;}
/* ── 개입 (Interference) ── */
function ivOK(o){if(!MODE.iv||!V.started||V.replay||!o)return false;const t=S.t;
  if(o.kind==='star'||o.kind==='wd'||o.kind==='ns'||o.kind==='bh')return!o.dead;if(o.kind==='neb')return!o.dead;if(o.kind==='smbh')return!o.g.dead&&o.g.Mbh>0;if(o.kind==='planet')return!o.star.dead&&!o.star.retired;if(o.kind==='gal')return!o.dead;
  if(o.kind==='civ')return!o.dead&&t>=o.t0&&t<o.tEnd&&!civErased(o,t);return false;}
// 비밀: 멸망한 문명에 '개입 및 간섭' → "일어나라." (10초 안에 3번 더) → 그림자 추출 습득 → '그림자 저장'(부활)
function shOK(o){if(!o||!MODE.iv||!V.started||V.replay||VT()<S.t-1e-9)return false;if(o.kind==='civ')return!!(o.dead&&!o.released&&VT()>=o.tEnd); /* 그림자 추출을 해제한 문명은 다시 되살릴 수 없음 */return shadowStarOK(o);}
function shRelOK(o){return!!(o&&o.kind==='civ'&&o.shadowed&&!o.dead&&MODE.iv&&V.started&&!V.replay&&VT()>=S.t-1e-9);}
function shBtn(o){if(!shOK(o))return'';const st=o.shadow,w=performance.now();
  if(st&&st.k==='store')return _t[1889];
  if(st&&st.k==='arise'&&w-st.w0<10000)return _t[1890];
  if(S.shadowSkill)return _t[1890];
  return _t[1891];}
let shBusy=false;
const shSnd=k=>{try{SND.sfx(k,null,true);}catch(e){}};
function shPress(c){if(shBusy||!shOK(c))return;const w=performance.now(),st=c.shadow;
  if(st&&st.k==='store'){if(c.kind==='civ'?reviveCiv(c,S.t):reviveDeadStar(c,S.t)){shSnd('srise');V.sel=c;renderInfo(true);if(typeof renderPanel==='function')renderPanel();}return;}
  if(S.shadowSkill){c.shadow={k:'store'};shSnd('arise');renderInfo(true);return;} /* 습득 후: "일어나라." 한 번이면 바로 '그림자 저장' */
  if(!st||st.k!=='arise'||w-st.w0>=10000){const s2={k:'arise',w0:w,n:0};c.shadow=s2;shSnd('arise');
    setTimeout(()=>{if(c.shadow===s2){c.shadow=null;if(V.sel===c)renderInfo(true);}},10000);renderInfo(true);return;}
  st.n++;shSnd('arise');if(st.n<3){const b=document.querySelector('#iActs .shb');if(b){b.classList.remove('pulse');void b.offsetWidth;b.classList.add('pulse');}return;}
  c.shadow={k:'store'};
  if(S.shadowSkill){renderInfo(true);return;} /* 이미 습득함: 연출 없이 바로 '그림자 저장' */
  S.shadowSkill=true;shCine(()=>{if(V.sel===c)renderInfo(true);});}
// 부활한 문명의 '개입 (Interfere)' 버튼을 1초 동안 누르고 있으면 그림자 추출 해제 → 문명이 다시 소멸 (짧게 누르면 평소처럼 개입 창)
let shHold=null,shEat=0;
function shHoldEnd(){if(!shHold)return;clearTimeout(shHold.tm);if(shHold.b)shHold.b.classList.remove('hold');shHold=null;}
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('.ivb.shv');if(!b||e.button>0)return;shHoldEnd();const c=V.sel;if(!shRelOK(c))return;
  b.classList.remove('hold');void b.offsetWidth;b.classList.add('hold');
  shHold={b,c,tm:setTimeout(()=>{shHold=null;b.classList.remove('hold');shEat=performance.now();if(shRelOK(c)&&releaseShadow(c,S.t)){shSnd('srel');closeIv();renderInfo(true);if(typeof renderPanel==='function')renderPanel();}},1000)};});
['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,()=>shHoldEnd()));
document.addEventListener('pointerleave',e=>{if(shHold&&e.target===shHold.b)shHoldEnd();},true);
document.addEventListener('click',e=>{if(performance.now()-shEat<700&&e.target.closest&&e.target.closest('.ivb,#iActs')){e.stopPropagation();e.preventDefault();shEat=0;}},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest&&(e.target.closest('.shb,.ivb.shv')||(e.pointerType==='touch'||e.pointerType==='pen')&&e.target.closest('canvas,button')))e.preventDefault();}); /* 손가락으로 길게 누를 때 브라우저 메뉴가 뜨지 않게 */
// 그림자 추출 습득 연출: 암전 → 치지직 글리치로 글자가 나타남 → 고정 → 짧은 잔글리치 → 페이드 (총 2.5초, 그동안 정지)
function shCine(done){shBusy=true;const wasP=V.playing;V.playing=false;syncPlay();shSnd('shadow');
  const T=_t[1892],ov=document.createElement('div');ov.id='shOv';
  ov.innerHTML='<canvas class="shN"></canvas><div class="shScan"></div><div class="shBar"></div><div class="shT"><span class="shM"></span><span class="shR" aria-hidden="true"></span><span class="shB" aria-hidden="true"></span></div>';
  document.body.appendChild(ov);
  const tx=ov.querySelector('.shT'),parts=[...tx.children],cv=ov.querySelector('.shN'),cx=cv.getContext('2d');
  const W=cv.width=Math.max(1,Math.round(innerWidth)),H=cv.height=Math.max(1,Math.round(innerHeight)),img=cx.createImageData(W,H),u32=new Uint32Array(img.data.buffer);
  const GL=T.charCodeAt(0)>=0xAC00&&T.charCodeAt(0)<=0xD7A3?_t[1893]:'▓▒░█▚▞ABCDEFGHIJKLMNOPQRSTUVWXYZ#%@&';
  const scr=p=>[...T].map((ch,i)=>ch===' '?' ':(Math.random()<p?ch:GL[(Math.random()*GL.length)|0])).join('');
  const setTxt=s=>{for(const e of parts)e.textContent=s;};
  const t0=performance.now();let last=0,locked=false;
  const noiseFrame=a=>{for(let i=0;i<u32.length;i++){const v=(Math.random()*255)|0;u32[i]=((a*255)|0)<<24|v<<16|v<<8|v;}
    const n=(Math.random()*5)|0;for(let k=0;k<n;k++){const y=(Math.random()*H)|0,h=1+((Math.random()*6)|0),c=Math.random()<0.5?0xff8b5cf6:0xffe9d5ff;for(let yy=y;yy<Math.min(H,y+h);yy++)u32.fill(((a*200)|0)<<24|(c&0xffffff),yy*W,yy*W+W);}
    cx.putImageData(img,0,0);};
  const glitch=(amt)=>{const r=()=>(Math.random()*2-1)*amt;tx.style.transform='translate('+r()*24+'px,'+r()*5+'px) skewX('+r()*14+'deg)';
    tx.style.setProperty('--rx',r()*14+'px');tx.style.setProperty('--bx',r()*14+'px');
    const a1=Math.random()*80,a2=Math.random()*80;tx.style.setProperty('--c1','inset('+a1+'% 0 '+Math.max(0,100-a1-8-Math.random()*25)+'% 0)');tx.style.setProperty('--c2','inset('+a2+'% 0 '+Math.max(0,100-a2-8-Math.random()*25)+'% 0)');};
  const calm=()=>{tx.style.transform='';tx.style.setProperty('--rx','0px');tx.style.setProperty('--bx','0px');tx.style.setProperty('--c1','inset(0 0 100% 0)');tx.style.setProperty('--c2','inset(0 0 100% 0)');};
  setTxt('');calm();
  const step=now=>{const e=now-t0;if(!ov.isConnected)return;
    if(e<120){}
    else if(e<950){if(now-last>42){last=now;const p=(e-120)/830;tx.style.opacity=Math.random()<0.45+0.55*p?(Math.random()<0.2?0.4:1):0;setTxt(scr(p*p));glitch(1.1-p*0.6);noiseFrame(0.32*(1-p)+0.06);cv.style.opacity=1;}}
    else if(!locked){locked=true;setTxt(T);calm();tx.style.opacity=1;tx.classList.add('lock');ov.classList.add('flash');cv.style.opacity=0;}
    else{const b=(e>1450&&e<1560)||(e>1980&&e<2060);if(b){if(now-last>40){last=now;glitch(0.45);if(Math.random()<0.5)setTxt(scr(0.8));else setTxt(T);cv.style.opacity=0.35;noiseFrame(0.18);}}else if(tx.style.transform){calm();setTxt(T);cv.style.opacity=0;}}
    if(e<2500)requestAnimationFrame(step);};
  requestAnimationFrame(step);
  setTimeout(()=>{ov.classList.add('out');setTimeout(()=>ov.remove(),350);shBusy=false;if(wasP){V.playing=true;syncPlay();}done&&done();},2500);}
function ivBtn(o){return ivOK(o)?'<button class="act ivb'+(shRelOK(o)?' shv':'')+_t[1894]:'';}
const IVD={};
function ivFmtX(v){return'×'+(v>=100||v<0.01?v.toExponential(1):v>=10?v.toFixed(1):v.toPrecision(2));}
function ivSl(k,nm,ds,v,lo,hi,log,fmt){const x=log?Math.log(v/lo)/Math.log(hi/lo):(v-lo)/(hi-lo);IVD.sl[k]={lo,hi,log,fmt};
  return'<label class="ivRow"><span class="nm"><b>'+nm+'</b><em>'+ds+'</em></span><input type="range" min="0" max="1000" step="1" data-iv="'+k+'" value="'+Math.round(clamp(x,0,1)*1000)+'"><strong data-ivv="'+k+'">'+fmt(v)+'</strong></label>';}
function ivSel(k,nm,ds,v,opts){return'<label class="ivRow"><span class="nm"><b>'+nm+'</b><em>'+ds+'</em></span><select data-ivs="'+k+'">'+opts.map(x=>'<option value="'+esc(x)+'"'+(x===v?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select><strong></strong></label>';}
function ivVal(k,x){const d=IVD.sl[k];return d.log?d.lo*Math.pow(d.hi/d.lo,x):d.lo+(d.hi-d.lo)*x;}
function openIv(o){if(!ivOK(o)){toast(_t[1895]);return;}IVD.o=o;IVD.sl={};IVD.p=null;
  V.ivPlay=V.playing;V.playing=false;syncPlay();renderIv();$('ivp').hidden=false;$('ivX').focus();}
function closeIv(){if($('ivp').hidden)return;$('ivp').hidden=true;if(V.ivPlay){V.playing=true;syncPlay();}V.ivPlay=false;}
function ivDefaults(o){if(o.kind==='star')return Object.assign({},IV_STAR0);if(o.kind==='wd'||o.kind==='ns'||o.kind==='bh')return{m:1,G:1};if(o.kind==='neb')return{life:1,size:1};if(o.kind==='smbh')return{m:1,qso:_t[1896]};if(o.kind==='planet'){const p=o.pl,z=p.iv0||p;return{a:1,alb:z.alb,gh:z.gh};}
  if(o.kind==='gal')return{sf:1,fb:1,cool:1,dm:1};const c=o,z=c.iv0||{traits:c.traits,b:c.b};const tr=z.traits;
  const save=c.traits,si=c.iv;c.traits=tr;c.iv=null;const eco=civEcoSys(c);c.traits=save;c.iv=si;
  return{gov:tr.gov,att:tr.att,focus:tr.focus,eco,ctl:50,ecoI:1,tech:1,mil:1,peace:Math.round(z.b.peace)};}
function renderIv(){const o=IVD.o,t=S.t,p=IVD.p||(IVD.p=Object.assign({},ivDefaults(o),o.kind==='planet'?o.pl.iv:o.kind==='smbh'?o.g.ivB:o.iv,o.kind==='smbh'?{qso:_t[1896]}:{}));let h='',sub='';IVD.sl={};
  if(o.kind==='star'){const z=o.iv0||{m0:o.m0,Z:o.Z};sub=_t[1897]+esc(starTypeStr(o,t))+_t[1898];
    h+=_t[1899]+ivSl('m',_t[1309],_t[1900]+(z.m0*p.m).toPrecision(3)+_t[1901],p.m,0.02,100,true,ivFmtX)+
      ivSl('Z',_t[1902],_t[1900]+(z.Z*p.Z/0.0142).toPrecision(2)+_t[1903],p.Z,1e-3,30,true,ivFmtX)+
      ivSl('G',_t[1904],_t[1905],p.G,0.1,10,true,ivFmtX)+
      ivSl('alpha',_t[1906],_t[1907],p.alpha,0.3,3,true,ivFmtX)+
      ivSl('fus',_t[773],_t[1908],p.fus,0.1,10,true,ivFmtX)+
      _t[1909];}
  else if(o.kind==='wd'||o.kind==='ns'||o.kind==='bh'){const z=o.iv0||{m:o.kind==='wd'?o.mwd:o.mrem},nm={wd:_t[75],ns:_t[76],bh:_t[77]}[o.kind],lim={wd:_t[1910],ns:(LAW.tov||2.3)===2.3?_t[1911]:XL('약 '+(LAW.tov).toFixed(2)+' M☉를 넘으면 블랙홀로 붕괴','collapses to a black hole above about '+(LAW.tov).toFixed(2)+' M☉'),bh:_t[1912]}[o.kind];
    sub=nm+_t[1913];
    h+=_t[1899]+ivSl('m',_t[1309],_t[1900]+(z.m*p.m).toPrecision(3)+' M☉ · '+lim,p.m,o.kind==='bh'?1e-22:0.1,o.kind==='bh'?1e6:5,true,ivFmtX)+
      ivSl('G',_t[1904],o.kind==='bh'?_t[1914]:_t[1915],p.G,0.1,10,true,ivFmtX)+
      '<div class="csNote">'+(o.kind==='bh'?_t[1916]:_t[1917]+(o.kind==='wd'?_t[1918]:_t[1919])+_t[1920])+'</div>';}
  else if(o.kind==='neb'){sub=esc(NEB_KO[o.type]||_t[1921]);
    h+=_t[1922]+ivSl('life',_t[1923],_t[1924],p.life,0.05,50,true,ivFmtX)+ivSl('size',_t[1293],_t[1925],p.size,0.2,8,true,ivFmtX);}
  else if(o.kind==='smbh'){const g=o.g,z=g.ivB0||{Mbh:g.Mbh};sub=_t[1926]+esc(g.name)+_t[1927];
    h+=_t[1922]+ivSl('m',_t[1309],_t[1900]+fmtMass(z.Mbh*p.m)+_t[1928],p.m,1e-3,1e3,true,ivFmtX)+
      ivSel('qso',_t[294],_t[1929],p.qso,[_t[1896],_t[584]]);}
  else if(o.kind==='planet'){const pl=o.pl,z=pl.iv0||pl;sub=_t[1930]+esc(o.star.name);
    h+=_t[1922]+ivSl('a',_t[1260],_t[1900]+(z.a*p.a).toPrecision(3)+_t[1931],p.a,0.05,20,true,ivFmtX)+
      ivSl('alb',_t[1932],_t[1933],p.alb,0,0.95,false,v=>Math.round(v*100)+'%')+
      ivSl('gh',_t[1934],_t[1935],p.gh,0,500,false,v=>'+'+Math.round(v)+' K')+
      '<div class="csNote" id="ivPrev"></div>';}
  else if(o.kind==='gal'){sub=_t[1936]+esc(galTypeStr(o))+(o.script?_t[1937]:'');
    h+=_t[1899]+ivSl('sf',_t[1938],_t[1939],p.sf,0.01,100,true,ivFmtX)+
      (o.script?'':ivSl('fb',_t[1940],_t[1941],p.fb,0.05,20,true,ivFmtX)+
      ivSl('cool',_t[1942],_t[1943],p.cool,0.01,100,true,ivFmtX)+
      ivSl('dm',_t[1944],_t[1945],p.dm,0.1,10,true,ivFmtX));}
  else{const c=o;sub=_t[1946]+esc(c.name)+_t[1947]+Math.round(civCoh(c,t)*100)+'%';
    const govs=CIV_GOV.indexOf(p.gov)<0?[p.gov].concat(CIV_GOV):CIV_GOV,atts=CIV_ATT.indexOf(p.att)<0?[p.att].concat(CIV_ATT):CIV_ATT,fcs=CIV_FOCUS.indexOf(p.focus)<0?[p.focus].concat(CIV_FOCUS):CIV_FOCUS;
    h+=_t[1948]+ivSel('gov',_t[1403],_t[1949],p.gov,govs)+ivSel('att',_t[1950],_t[1951],p.att,atts)+
      ivSl('ctl',_t[1952],_t[1953],p.ctl,0,100,false,v=>Math.round(v)+'')+
      ivSl('peace',_t[1954],_t[1955],p.peace,0,100,false,v=>Math.round(v)+'')+
      _t[1956]+ivSel('eco',_t[1957],_t[1958],p.eco,IV_ECO)+
      ivSl('ecoI',_t[1959],_t[1960],p.ecoI,0.2,5,true,ivFmtX)+
      _t[1961]+ivSel('focus',_t[1962],_t[1963],p.focus,fcs)+
      ivSl('tech',_t[1964],_t[1965],p.tech,0.2,5,true,ivFmtX)+
      ivSl('mil',_t[1966],_t[1967],p.mil,0.2,5,true,ivFmtX)+
      _t[1968]+
      _t[1969]+CIV_EVT.map(E=>'<button class="ivE" data-ive="'+E.k+'"><b>'+esc(E.name)+'</b><span>'+esc(E.d)+'</span></button>').join('')+_t[1970];}
  $('ivBody').innerHTML=_t[1971]+esc(o.name||'')+'</h2><div class="csSub">'+sub+_t[1972]+h+
    _t[1973];
  ivPrev();}
function ivPrev(){const o=IVD.o,el=$('ivPrev');if(!el||o.kind!=='planet')return;const pl=o.pl,z=pl.iv0||pl,sv={a:pl.a,alb:pl.alb,gh:pl.gh};
  pl.a=z.a*IVD.p.a;pl.alb=IVD.p.alb;pl.gh=IVD.p.gh;let pi;try{pi=planetInfo(o.star,pl,S.t);}finally{Object.assign(pl,sv);}
  el.textContent=_t[1974]+Math.round(pi.T)+' K · '+pi.hab;}
$('ivp').addEventListener('input',e=>{const r=e.target;if(r.dataset.iv){const k=r.dataset.iv,v=ivVal(k,r.value/1000);IVD.p[k]=v;const s=$('ivp').querySelector('[data-ivv="'+k+'"]');if(s)s.textContent=IVD.sl[k].fmt(v);ivPrev();}
  else if(r.dataset.ivs){IVD.p[r.dataset.ivs]=r.value;}});
$('ivp').addEventListener('change',e=>{const r=e.target;if(r.dataset.ivs)IVD.p[r.dataset.ivs]=r.value;});
function ivDiff(o,p,d){const L=[],nm={life:_t[1923],size:_t[1293],m:_t[1309],Z:_t[1975],G:_t[1976],alpha:_t[1977],fus:_t[773],a:_t[1260],sf:_t[1938],fb:_t[1978],cool:_t[1942],dm:_t[1944],ecoI:_t[1959],tech:_t[1964],mil:_t[1966]};
  for(const k in p){const v=p[k],w=d[k];if(typeof v==='string'){if(v!==w)L.push(({gov:_t[1403],att:_t[1950],focus:_t[1962],eco:_t[1957],qso:_t[1979]})[k]+' → '+v);continue;}
    if(Math.abs(v-w)<1e-9*Math.max(1,Math.abs(w)))continue;
    if(k==='alb')L.push(_t[1980]+Math.round(v*100)+'%');else if(k==='gh')L.push(_t[1981]+Math.round(v)+' K');else if(k==='ctl')L.push(_t[1982]+Math.round(v));else if(k==='peace')L.push(_t[1983]+Math.round(v));else L.push(nm[k]+' '+ivFmtX(v));}
  return L;}
function ivApply(reset){const o=IVD.o,t=S.t,d=ivDefaults(o),p=reset?Object.assign({},d):IVD.p;if(!ivOK(o)){closeIv();return;}
  const L=ivDiff(o,p,d),what=reset?_t[1984]:(L.join(', ')||_t[1985]);let r,title;
  if(o.kind==='wd'||o.kind==='ns'||o.kind==='bh'){r=ivRem(o,p,t);title=_t[1986];if(r.ok&&r.fate)toast(r.fate);}
  else if(o.kind==='neb'){r=ivNeb(o,p,t);title=_t[1987];}
  else if(o.kind==='smbh'){r=ivSmbh(o.g,p,t);title=_t[1988];if(r.ok&&r.fate)toast(r.fate);}
  else if(o.kind==='star'){const k0=o.st[o.si].k;r=ivStar(o,p,t);title=_t[1989];if(r.ok&&r.changed)toast(_t[1990]+(STAGE_KO[o.st[o.si].k]||o.st[o.si].k));}
  else if(o.kind==='planet'){r=ivPlanet(o.star,o.pl,p,t);title=_t[1991];}
  else if(o.kind==='gal'){r=ivGal(o,p,t);title=_t[1992];}
  else{const q0=civCoh(o,t);r=ivCiv(o,p,t);title=_t[1993];if(r.ok)toast(_t[1994]+Math.round(q0*100)+'% → '+Math.round(civCoh(o,t)*100)+'%');}
  if(!r||!r.ok){toast(_t[1895]);closeIv();return;}
  const ref=o.kind==='planet'?o.star:o.kind==='smbh'?o.g:o;ivEmit(title,(o.kind==='smbh'?o.g.bhName||o.g.name:o.name||'')+' · '+what,t,ref);
  if(o.kind==='planet'&&!reset)o.pl.iv=Object.assign({},p);if(reset){if(o.kind==='planet')o.pl.iv=null;else if(o.kind==='smbh')o.g.ivB=null;else o.iv=null;if(o.kind==='civ'&&o.iv0){o.iv=null;}}
  closeIv();renderInfo(true);}
$('ivp').addEventListener('click',e=>{if(e.target===$('ivp')){closeIv();return;}const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ive){const o=IVD.o;if(!ivOK(o)){closeIv();return;}const r=civEvent(o,b.dataset.ive,S.t);if(!r.ok){toast(r.why||_t[1895]);return;}
    toast(CIV_EVT.find(x=>x.k===b.dataset.ive).name+_t[1947]+Math.round(r.q0*100)+'% → '+Math.round(r.q1*100)+'%');closeIv();renderInfo(true);return;}
  if(b.id==='ivX')closeIv();else if(b.id==='ivApply')ivApply(false);else if(b.id==='ivReset')ivApply(true);});
$('cstatX').addEventListener('click',closeCStat);$('cstat').addEventListener('click',e=>{if(e.target===$('cstat'))closeCStat();});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('cstat').hidden){e.stopPropagation();closeCStat();}},true);
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('ivp').hidden){e.stopPropagation();closeIv();}else if(!$('ivWarn').hidden){e.stopPropagation();$('ivWarn').hidden=true;}},true);
// 구간 목록에서 t 이전 마지막 상실 시점
function lostAt(a,t){if(!a)return 0;let v=0;for(const g of a)if(g[1]<=t)v=g[1];return v;}
const favBtn=o=>'<button class="act fav'+(V.favs.has(o)?' on':'')+'" data-act="fav">'+(V.favs.has(o)?_t[1995]:_t[1996])+'</button>';
function histOf(o){const t=VT();if(o.kind==='civ'&&civErased(o,t))return[{t:o.t0,text:DELT,hid:1}];if(o.kind==='civ'&&civHid(o,t,'hist'))return[{t:o.t0,text:HIDT,hid:1}];let h=o.kind==='planet'?(o.star.hist||[]).filter(x=>EARTH_RE.test(x.text)||x.text.indexOf(o.name)>=0):o.kind==='smbh'?(o.g.hist||[]).filter(x=>_rx[22].test(x.text)):(o.hist||[]);return V.replay?h.filter(x=>x.t<=t+1e-12):h;}
function showInfo(o){V.sel=o;if(!window.__GVIEW)S.selected=o.kind==='smbh'?null:o;closePanel();info.hidden=false;infoHistN=-1;renderInfo(true);}
function hideInfo(){const keep=sysOn();info.hidden=true;V.sel=null;if(!window.__GVIEW)S.selected=null;V.follow=keep||null;}
function renderInfo(full){
  const o=V.sel;if(!o)return;const b=infoBody(o);
  if(!full&&holdUI)return;const setH=(id,h)=>{const el=$(id);if(el.dataset.v!==h){el.innerHTML=h;el.dataset.v=h;}};setH('iHead',b.head);$('iType').textContent=b.type;setH('iFields',b.fields);setH('iActs',b.acts);const ex=$('iExtra');if(ex.dataset.v!==b.extra){ex.innerHTML=b.extra||'';ex.dataset.v=b.extra||'';}
  const hs=histOf(o),hk=hs.length+':'+(hs.length?hs[hs.length-1].t:0)+':'+hs.filter(h=>h.rep).length;if(full||hk!==infoHistN){infoHistN=hk;
    $('iHist').innerHTML=hs.length?hs.slice().reverse().map(h=>'<li class="'+(h.rep?'rep':h.alt?'alt':'')+'"><span class="ht">'+(h.hid?'???':esc(fmtGyr(h.t))+(h.t<VT()-1e-9?' · '+esc(fmtYears((VT()-h.t)*1e9))+_t[1997]:''))+(h.rep?_t[1998]:h.alt?_t[1999]:'')+'</span>'+esc(h.text)+'</li>').join(''):_t[2000];}
}
info.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ref!=null){const o=infoRefs[+b.dataset.ref];if(o){showInfo(o);flyTo(o);}return;}
  if(b.dataset.act==='zoom')flyTo(V.sel);
  if(b.dataset.act==='iv'){if(V.sel)openIv(V.sel);return;}
  if(b.dataset.act==='shadow'){if(V.sel)shPress(V.sel);return;}
  if(b.dataset.act==='cstat'){if(V.sel&&V.sel.kind==='civ'&&!civErased(V.sel,VT()))openCStat(V.sel);return;}
  if(b.dataset.act==='image'){if(EXO_K[V.sel&&V.sel.kind]){walkGo(V.sel,'3d');return;}const st=sysStarOf(V.sel);if(st)ANIM.openStar(st,V.sel.kind==='planet'?V.sel.pl:null);}
  if(b.dataset.act==='walk'){walkGo(V.sel);return;}
  if(b.dataset.act==='live'){goLive();renderInfo(true);}
  if(b.dataset.act==='follow'){V.follow=V.follow===V.sel?null:V.sel;renderInfo(false);}
  if(b.dataset.act==='fav'){const o=V.sel;if(V.favs.has(o)){V.favs.delete(o);toast(_t[2001]);}else{V.favs.add(o);toast(_t[2002]);}renderInfo(false);}
  if(b.id==='iClose')hideInfo();});

/* ---------- 1인칭 탐험 ----------
   화면은 walk.js가 따로 그림 (처음 누를 때만 받음). 여기서는 그 순간의 천체를 물리량으로 넘겨줌 */
const grpOn=()=>!!(window.__GVIEW||window.__GREC&&window.__GREC.on&&window.__GREC.on());
const walkOn=()=>typeof WALK!=='undefined'&&WALK.on,walkBtn=()=>'<button class="act img" data-act="walk">'+XL('1인칭으로 가 보기','Visit in first person')+'</button>';
let walkBusy=false;
const walkLoad=()=>typeof WALK!=='undefined'?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='walk.js?v='+(window.UNI_VER||'');s.onload=()=>ok();s.onerror=()=>{s.remove();no();};document.head.appendChild(s);});
const walkSky=(g,id)=>{const m=g&&g.morph;return{kind:m==='E'||m==='dE'?'E':m==='disk'||m==='S0'?'disk':'irr',seed:1+(id|0)%6};};
const WALK_KEY=n=>({[_t[387]]:'mercury',[_t[390]]:'venus',[_t[392]]:'earth',[_t[394]]:'mars',[_t[396]]:'jupiter',[_t[399]]:'saturn',[_t[401]]:'uranus',[_t[404]]:'neptune'})[n]||'';
/* 천체 하나 → 질량, 반지름, 온도, 별빛, 대기를 정하는 값 */
function walkRaw(o,t){if(o.kind==='smbh'){const g=o.g;return g.Mbh>0?{what:'star',kind:'bh',name:g.bhName||g.name+_t[165],sub:XL('거대 블랙홀','Supermassive black hole'),M:g.Mbh,R:0,T:0,L:0,G:LAW.G,seed:1+(g.id|0)%97,disk:g.qsoUntil>t?1:0,sky:walkSky(g,g.id)}:null;}
  if(o.kind!=='planet'){const P=starProps(o,t),k=P.k==='bd'?'bd':o.kind;if(o.dead||P.k==='gone'||P.k==='none'||!(P.M>0))return null;return{what:'star',kind:k,name:o.name,sub:starTypeStr(o,t).replace(/<[^>]*>/g,''),T:P.T,R:P.R,L:P.L,M:P.M,G:LAW.G,age:P.age,seed:1+(o.id|0)%997,spot:stLook(o,P).o.spot||0,quark:!!o.quark,disk:0,sky:walkSky(o.g,o.id)};}
  const s=o.star,p=o.pl,pi=planetInfo(s,p,t);if(s.dead||pi.status)return null;const P=starProps(s,t),civ=AL('civs').find(c=>c.planet===p&&civState(c,t).alive),lk=plLook(s,p,pi,t,civ),c=s.comp&&!s.comp.dead&&s.binA>0?s.comp:null,C=c&&starProps(c,t);
  return{what:'planet',name:o.name,sub:p.type+' · '+s.name,key:p.real?WALK_KEY(p.name):'',look:lk.o,atm:!!lk.atm,m:p.m,r:p.r,T:pi.T,Teq:pi.Teq,alb:p.alb,a:pi.a,per:pi.per,rot:p.rot,tidal:!!p.tidal,life:p.life||(civ?3:0),age:t-s.tb,G:LAW.G,seed:1+plHash(p)%997,ring:lk.ring||0,sky:walkSky(s.g,s.id),
    star:{name:s.name,T:P.T||3000,R:P.R,L:Math.max(P.L,0),M:P.M,dark:!(P.L>0)},comp:C&&C.L>0?{name:c.name,T:C.T,R:C.R,L:C.L,sep:s.binA}:null};}
/* 같은 별 둘레의 다른 천체로 곧바로 옮겨 갈 수 있는 목록 */
function walkList(o,t){if(o.kind==='smbh')return[];const s=o.kind==='planet'?o.star:o,L=[],put=x=>{let r=null;try{r=walkRaw(x,t);}catch(e){}if(r)L.push({name:r.name,sub:r.what==='star'?XL('별','star'):x.pl.type,raw:()=>walkRaw(x,t)});};put(s);for(const p of genPlanets(s)||[]){put(planetObj(s,p));
    if(p.real&&p.name===_t[392]&&!planetInfo(s,p,t).status){const e=walkRaw(planetObj(s,p),t);if(e&&t-s.tb>0.1)L.push({name:XL('달','The Moon'),sub:XL('지구의 위성','moon of Earth'),raw:()=>Object.assign(walkRaw(planetObj(s,p),t),{name:XL('달','The Moon'),sub:XL('지구의 위성','Moon of Earth'),key:'moon',look:{k:'rock',seed:5,moon:1,c0:[150,146,140],c1:[96,92,88]},atm:false,m:0.0123,r:0.2727,T:250*Math.pow(e.star.L,0.25),Teq:270*Math.pow(e.star.L,0.25),alb:0.12,rot:655.72,life:0,ring:0,parent:e.look.k==='earth'||e.look.k==='terra'?'earth':'rock'})});}}
  if(s.comp&&!s.comp.dead)put(s.comp);return L;}
async function walkShow(raw,opt){if(walkBusy||walkOn())return;if(!raw){toast(XL('지금은 갈 수 없는 곳이에요','This place cannot be visited right now'));return;}
  walkBusy=true;if(typeof WALK==='undefined')toast(XL('1인칭 화면을 불러오는 중…','Loading the first-person view…'));try{await walkLoad();}catch(e){toast(XL('내려받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요','Download failed. Check your connection and try again'));return;}finally{walkBusy=false;}
  WALK.open(raw,Object.assign({lang:EN?'en':'ko'},opt));}
function walkGo(o,view){if(walkBusy||!o||walkOn())return;const t=VT();if(EXO_K[o.kind]){let r=null;try{r=exoRaw(o,t);}catch(e){console.error(e);}exoShow(r,view,o);return;}
  const v=o.kind==='planet'||o.kind==='smbh'?o:viewObj(o).o;let raw=null;try{raw=walkRaw(v,t);}catch(e){console.error(e);}const L=raw?walkList(v,t):[],go=r=>walkShow(r,{list:L,go});walkShow(raw,{list:L,go});}

/* ---------- 가상의 천체 (웜홀, 화이트홀, 우주 끈)를 3D와 1인칭으로 ----------
   둘레의 하늘은 그 천체가 놓인 은하의 종류, 젊은 별의 몫, 먼지, 팽대부, 나선팔에서 만들고, 은하 밖이면 먼 은하들만 보이게 함 */
const EXO_K={wh:1,wm:1,cs:1},plainTx=h=>String(h).replace(/<[^>]*>/g,'');
function exoSeen(o,t){const live=t>=o.t0&&t<o.t1,b=(a,n)=>'<button class="act img" data-act="'+a+'">'+n+'</button>';if(live)return b('image',XL('3D로 보기','View in 3D'))+walkBtn();return o.kind==='wh'&&o.rem&&t>=o.t1?walkBtn():'';}
const exoKind=mo=>mo==='E'||mo==='dE'?'E':mo==='irr'||mo==='pec'?'irr':'disk';
function exoIn(g,r,t){const F=FR,i=g?frameIdxOfGal(F,g):null;if(i==null)return null;const h=viewObj(F.gl[i]).o,b=galLight(h,t);
  return{i,g:F.gl[i],gal:h.name,type:plainTx(galTypeStr(h,t)).replace(_t[243],'').split(' · ')[0].replace(/[()]/g,''),br:1.1*b,st:Math.min(1,1.2*b),sky:{kind:exoKind(gxMo(F,i)),seed:1+h.vseed%9973,sf:Math.min(1,gxSf(F,i)),du:gxDu(F,i),bt:F.gf[i*GF+15],R0:clamp(r/Math.max(F.gf[i*GF+3],0.3),0.35,2.4),z0:0.04+(h.vseed%101)/101*0.07,arms:h.arms,spin:h.spin,pitch:h.pitch}};}
/* 그 자리에서 가까운 은하들 (거리 kpc) */
function exoNear(x,y,t,n){const F=FR,a=Math.exp(Math.min(COS.lnaOfT(t),700))*1000,L=[];for(let i=0;i<F.ng;i++){if(!(F.gi[i*4+1]&1))continue;L.push([Math.hypot(F.gf[i*GF]-x,F.gf[i*GF+1]-y)*a,i]);}
  return L.sort((p,q)=>p[0]-q[0]).slice(0,n).map(([d,i])=>({i,g:F.gl[i],name:F.gl[i].name,d,R:F.gf[i*GF+2],sf:Math.min(1,gxSf(F,i)),kind:exoKind(gxMo(F,i)),seed:1+F.gl[i].vseed%9973}));}
/* 은하 밖: 초기에는 은하가 드물고, 먼 미래에는 가속 팽창으로 다른 은하가 보이지 않게 됨 */
function exoOut(x,y,t){const L=exoNear(x,y,t,7),n=L[0];if(n&&n.d<n.R*1.15)return Object.assign(exoIn(n.g,n.d,t),{L});const ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};
  return{gal:'',type:'',near:n||null,L,br:ss(0.12,1,t)*(LAW.deOn&&LAW.de>0?1-ss(80,250,t):1)*(n?galLight(n.g,t):0),sky:{kind:'void',seed:1+(Math.abs(Math.round(x*31+y*17))%89)}};}
/* 입구 가까이에 그릴 별: 그 은하의 표본 별 가운데 자리가 가장 가까운 것 (행성이 있는 별을 먼저). 표본 별이 없는 은하면 그 은하의 나이와 중원소 양에 맞는 별을 만듦 */
const exoSpec=(s,t)=>{const x=plainTx(starTypeStr(s,t)).split(' · ')[0].replace(/^[^–]*– /,''),m=/\(([OBAFGKMLT])[\d.]/.exec(x);return m?XL(m[1]+'형 별',m[1]+'-type star'):x;};
function exoSys(s,v,t,made){const P=starProps(v,t);if(!(P.L>0))return null;const q={star:{name:s.name.split(' (')[0],sub:exoSpec(v,t),T:P.T,R:P.R,L:P.L,made},planets:[]};if(s.dead)return q;
  const pl=(genPlanets(s)||[]).map(p=>({p,I:planetInfo(s,p,t)})).filter(x=>!x.I.status);if(!pl.length)return q;const w=x=>(x.p.life?8:0)+(x.p.r<1.9?4:0)+(x.I.T>220&&x.I.T<340?2:0),b=pl.reduce((p,q)=>w(q)>w(p)?q:p);
  q.planets=pl.filter(x=>x!==b).slice(0,2).concat(b).sort((p,q)=>p.I.a-q.I.a).map(({p,I})=>({name:p.name,type:p.type,a:I.a,r:p.r,best:p===b.p,raw:()=>{const at=planetObj(s,p),r=walkRaw(at,t);if(r){r.at=at;r.made=made;}return r;}}));return q;}
function exoStar(i,r,th,t){const F=FR,g=F.gl[i],L=[];for(let k=0;k<F.ns;k++){if(F.sg[k]!==i)continue;const a=F.sf[k*4];L.push([a*a+r*r-2*a*r*Math.cos(F.sf[k*4+1]-th),F.sl[k]]);}L.sort((p,q)=>p[0]-q[0]);
  let one=null,n=0;for(const [,s] of L){if(n++>60)break;const v=viewObj(s);if(!v.ok||v.o.dead||v.o.kind!=='star')continue;const q=exoSys(s,v.o,t,false);if(!q)continue;if(q.planets.length&&q.star.T>2800)return q;if(!one)one=q;}
  return exoMade(g,t)||one||{};}
/* 우주에는 넣지 않는 별: 난수와 번호를 되돌려 놓아 시뮬레이션은 바뀌지 않음 */
function exoMade(g,t){const c=g._exo;if(c&&c.t===t)return c.q;const R0=R,id=S.oid,h=(g.vseed^0x9e3779b9)>>>0,A=t-(g.tForm||0);let q=null;if(!(A>0.05))return null;R=mulberry32(h);
  try{for(let k=0;k<24;k++){S.oid=9e8+(h+k*7919)%9e7;const age=A*rr(0.25,0.8),s=makeStar(g,clamp(rr(0.62,1.05)*Math.min(1,Math.pow(9/age,0.4)),0.09,1.05)/GM,t-age,{});s.si=stageIdxAt(s,age);if(s.st[s.si].k!=='ms'||!s.planets)continue;s.name=s.name.split(' (')[0];const x=exoSys(s,s,t,true);if(x&&x.planets.some(p=>p.r<2.2)){q=x;break;}if(x&&x.planets.length&&!q)q=x;}}catch(e){console.error(e);}finally{R=R0;S.oid=id;}
  g._exo={t,q};return q;}
function exoRaw(o,t){const G=LAW.G;
  if(o.kind==='wm'){const P=o.pair,E=(m)=>{const q=exoIn(m.g,m.r,t);return q&&Object.assign(q,exoStar(q.i,m.r,m.th,t),{mouth:m.side});},a=E(o),b=E(o.other);if(!a||!b||t>=o.t1)return null;return{what:'exo',kind:'wm',name:o.name,sub:XL('통과 가능한 웜홀 (모리스–손)','Traversable wormhole (Morris–Thorne)'),b:wmB(P,t),lt:P.lt,dTau:P.dTau,G,same:a.g===b.g,sides:[a,b]};}
  if(o.kind==='wh'){const p=o.g?null:exoPosF(FR,o),q=o.g?exoIn(o.g,o.r,t):exoOut(p[0],p[1],t);if(t<o.t0||!q)return null;if(t>=o.t1)return o.rem?{what:'star',kind:'bh',name:o.name,sub:XL('화이트홀이 무너져 생긴 블랙홀','Black hole left by the collapsed white hole'),M:o.rem.M,R:0,T:0,L:0,G,seed:1+plHash(o)%97,disk:0,sky:walkSky(o.feed||null,3)}:null;
    const u=(t-o.t0)/(o.t1-o.t0);return{what:'exo',kind:'wh',name:o.name,sub:XL('화이트홀','White hole')+' · '+(o.src==='prim'?XL('원시 (지연된 핵)','primordial (lagging core)'):o.src==='pbh'?XL('원시 블랙홀의 반등','bounced primordial black hole'):XL('블랙홀의 양자 반등','quantum bounce of a black hole')),M:o.M,G,pow:0.35+0.65*Math.pow(1-u,1.5),L:o.M*1.79e54/((o.t1-o.t0)*3.156e16),
      left:o.src==='prim'?XL('약 '+fmtYears((o.t1-t)*1e9)+' 뒤 블랙홀로 무너짐 (이어들리 불안정성)','collapses into a black hole in about '+fmtYears((o.t1-t)*1e9)+' (Eardley instability)'):XL('분출이 끝날 때까지 약 '+fmtYears((o.t1-t)*1e9),'about '+fmtYears((o.t1-t)*1e9)+' until the eruption ends'),sides:[q]};}
  const p=csMid(o,t),q=exoOut(p[0],p[1],t);if(t<o.t0||t>=o.t1)return null;const te=o.tEv!=null?o.tEv:o.t1,ell=o.loop?o.ell*(isFinite(te)?Math.max(0,1-(t-o.t0)/(te-o.t0)):1):0;
  return{what:'exo',kind:'cs',name:o.name,sub:o.loop?XL('우주 끈 고리','Cosmic string loop'):XL('우주 끈 (긴 끈)','Cosmic string (long string)'),loop:!!o.loop,gmu:LAW.cs,G,v:o.vc,len:o.loop?fmtLen(ell):'',T:o.loop?fmtYears(ell*1.631e6):'',left:!o.loop?'':!LAW.gw?XL('중력파가 없는 우주라 사라지지 않음','never: this universe has no gravitational waves'):isFinite(te)?XL('중력파로 에너지를 잃어 약 '+fmtYears((te-t)*1e9)+' 뒤 사라짐','radiates away as gravitational waves in about '+fmtYears((te-t)*1e9)):'',seed:1+plHash(o)%997,gals:q.L.map(g=>({name:g.name,sf:g.kind==='E'?0.05:g.sf,E:g.kind==='E'})),sides:[q]};}
/* 웜홀을 지나 반대편에 있을 때 닫으면 지도도 그 은하로 옮김 */
function exoShow(raw,view,o){let k=0;const b=raw&&raw.kind==='wm'&&raw.sides[1],to=q=>{if(!q)return;showInfo(q);flyTo(q);};
  walkShow(raw,{view,onSide:x=>{k=x;},onClose:()=>{const q=k&&b&&(o?o.other:b.g);if(q){to(q);toast(XL('웜홀을 지나 '+b.gal+'에 도착해서 지도도 옮겼어요','You came out in '+b.gal+', so the map moved there too'));}},
    go:r=>{const at=r&&r.at,L=at?walkList(at,VT()):[],opt={list:L,go:x=>walkShow(x,opt),onClose:()=>to(r.made?o?o.other:b.g:at)};walkShow(r,opt);}});}
/* 물리 법칙에서 켜지 않아도 볼 수 있는 예시. 은하와 별은 지금 우주에 있는 것을 씀 */
const EXO_DEMO=[['wm',XL('웜홀','Wormhole'),XL('들어가면 다른 은하로 나옴','Go in and come out in another galaxy')],['wh',XL('화이트홀','White hole'),XL('나오기만 하고 들어갈 수 없는 천체','Everything comes out, nothing can go in')],['cs',XL('우주 끈','Cosmic string'),XL('뒤에 있는 은하가 둘로 보임','Galaxies behind it look doubled')],['cl',XL('우주 끈 고리','Cosmic string loop'),XL('빛에 가까운 속도로 출렁이는 고리','A loop whipping at nearly light speed')],['qs',XL('쿼크별','Quark star'),XL('별하늘이 거울처럼 비치는 별','A star that mirrors the starry sky')]];
const exoDemoRows=()=>EXO_DEMO.map(d=>'<button class="row" data-xsee="'+d[0]+'"><b>'+esc(d[1])+'</b><span>'+esc(d[2])+'</span></button>').join('');
function exoDemo(k){const t=VT(),F=FR,ex=XL(' (예시)',' (example)'),G=LAW.G,big=[];if(F)for(let i=0;i<F.ng;i++)if(F.gi[i*4+1]&1)big.push(i);big.sort((a,b)=>F.gf[b*GF+9]-F.gf[a*GF+9]);
  const made=(n,sky)=>({gal:n,type:'',sky:Object.assign({kind:'disk',seed:3,sf:0.62,du:0.9,bt:0.2,R0:1.1,z0:0.06,arms:2,spin:1,pitch:0.26},sky)}),me=(()=>{const s=V.sel,g=s&&(s.kind==='gal'?s:s.g),i=g&&F?frameIdxOfGal(F,g):null;return i!=null&&(F.gi[i*4+1]&1)?i:big.find(i=>gxMo(F,i)==='disk')??big[0];})();
  if(k==='qs')return walkShow({what:'star',kind:'ns',quark:true,name:XL('쿼크별','Quark star')+ex,sub:XL('기묘 물질로 된 별 (가설)','Star of strange matter (hypothetical)'),T:8e5,R:qsR(1.4)/695700,L:0.05,M:1.4,G,seed:5,spot:0,disk:0,sky:{kind:'disk',seed:3}},{list:[]});
  let raw;if(k==='wm'){let a=null,b=null;if(me!=null&&big.length>1){const x=F.gf[me*GF],y=F.gf[me*GF+1],D=i=>Math.hypot(F.gf[i*GF]-x,F.gf[i*GF+1]-y),c=big.filter(i=>i!==me&&F.gf[i*GF+9]>3e8&&D(i)>8),j=c.find(i=>exoKind(gxMo(F,i))!==exoKind(gxMo(F,me)))??c[0]??big.find(i=>i!==me);
      const E=i=>{const r=0.9*Math.max(F.gf[i*GF+3],0.3),q=exoIn(F.gl[i],r,t);return Object.assign(q,exoStar(i,r,1,t));};a=E(me);b=E(j);if(Math.min(a.br,b.br)>0.15)raw={lt:D(j)*Math.exp(Math.min(COS.lnaOfT(t),700))*3.262e6};}
    raw=Object.assign({what:'exo',kind:'wm',name:XL('웜홀','Wormhole')+ex,sub:XL('통과 가능한 웜홀 (모리스–손)','Traversable wormhole (Morris–Thorne)'),b:1,lt:NaN,dTau:0,G,sides:a&&b&&Math.min(a.br,b.br)>0.15?[a,b]:[made(XL('나선은하','Spiral galaxy')+ex,{}),made(XL('타원은하','Elliptical galaxy')+ex,{kind:'E',seed:5,sf:0.02,du:0.05,bt:0.6})]},raw);}
  else{const x=me!=null?F.gf[me*GF]:0,y=me!=null?F.gf[me*GF+1]:0,L=me!=null?exoNear(x,y,t,7):[],near=L[0]?Object.assign({},L[0],{d:Math.max(350,L[0].R*22)}):null,q={gal:'',type:'',near,sky:{kind:'void',seed:7},br:1};
    if(k==='wh')raw={what:'exo',kind:'wh',name:XL('화이트홀','White hole')+ex,sub:XL('원시 (지연된 핵)','primordial (lagging core)'),M:2.4e6,G,pow:1,L:2.4e6*1.79e54/(0.5*3.156e16),sides:[q]};
    else raw={what:'exo',kind:'cs',name:(k==='cl'?XL('우주 끈 고리','Cosmic string loop'):XL('우주 끈','Cosmic string'))+ex,sub:k==='cl'?XL('긴 끈에서 끊어져 나온 고리','A loop cut off from a long string'):XL('곧고 긴 끈','A long, straight string'),loop:k==='cl',gmu:LAW.cs,G,v:0.2,len:k==='cl'?fmtLen(0.02):'',T:k==='cl'?fmtYears(0.02*1.631e6):'',seed:4,gals:L.map(g=>({name:g.name,sf:g.kind==='E'?0.05:g.sf,E:g.kind==='E'})),sides:[q]};}
  exoShow(raw,'3d',null);}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-xsee]');if(!b)return;e.preventDefault();e.stopPropagation();exoDemo(b.dataset.xsee);},true);

/* ---------- 카메라 ---------- */
function selPos(o){
  const F=FR;if(o.kind==='god')return GOD.x!=null&&godOn()?[GOD.x,GOD.y]:null;if(o.kind==='planet')return selPos(o.star);
  if(o.kind==='civ'){const st=civState(o,F.t);const si=idxIn(F.sl,F.ns,o.star);if(si>=0&&F.sg[si]>=0&&st.ph!=='galactic')return goff(F,F.sg[si],F.sf[si*4],F.sf[si*4+1]);const hi=frameIdxOfGal(F,st.home);return hi!=null?[F.gf[hi*GF],F.gf[hi*GF+1]]:null;}
  if(o.kind==='smbh'||o.kind==='gal'){const g=o.kind==='smbh'?o.g:o;const i=gIdx(F,g);return i!=null?[F.gf[i*GF],F.gf[i*GF+1]]:null;}
  if(o.kind==='wh'||o.kind==='wm'||o.kind==='cs')return exoPosF(F,o);
  if(o.kind==='neb'){nebFill(F);const i=idxIn(F.nl,F.nn,o);if(i<0)return null;return goff(F,F.ngi[i],F.nf[i*4],F.nf[i*4+1]);}
  const i=idxIn(F.sl,F.ns,o);if(i<0||F.sg[i]<0)return null;return goff(F,F.sg[i],F.sf[i*4],F.sf[i*4+1]);
}
function targetScaleFor(o){
  if(o.kind==='planet')return targetScaleFor(o.star);
  if(o.kind==='civ'){const st=civState(o,FR.t);if(st.ph==='galactic'&&st.reach>0){let sc=0.35*Math.min(W,H)/Math.max(st.reach,0.05);if(V.mode==='proper')sc/=FR.a;return clamp(sc,minScale(),maxScale());}return targetScaleFor(o.star);}
  const g=o.kind==='gal'?o:o.g;if(!g)return V.scale;const F=FR;const i=gIdx(F,g);const Rv=i!=null?F.gf[i*GF+2]:g.Rvis;
  const want=(o.kind==='gal'?0.32:0.9)*Math.min(W,H);let sc=want/(Math.max(Rv,0.5)*1e-3/F.a);if(o.kind!=='gal')sc*=1.6;
  if(V.mode==='proper')sc/=F.a;return clamp(sc,minScale(),maxScale());
}
function flyTo(o,s1,dur){V.follow=null;V_sub[0]=0;V_sub[1]=0;const p=selPos(o);if(!p){toast(_t[2003]);return;}V.anim={t0:performance.now(),dur:dur||900,cx0:V.cx,cy0:V.cy,s0:V.scale,o,s1:s1||targetScaleFor(o)};}
function stepAnim(now){
  const A=V.anim;if(!A)return;const p=clamp((now-A.t0)/A.dur,0,1),e=p<0.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
  const tp=A.fixed||selPos(A.o)||[V.cx,V.cy];
  V.cx=lerp(A.cx0,tp[0],e);V.cy=lerp(A.cy0,tp[1],e);
  V.scale=Math.exp(lerp(Math.log(A.s0),Math.log(A.s1),e));
  if(A.o&&A.o.kind==='planet'&&A.sys&&sysOn()){const q=planetXY(A.o.star,A.o.pl);V_sub[0]=q[0]*e;V_sub[1]=q[1]*e;}
  if(p>=1){V.anim=null;if(A.o&&!A.fixed)V.follow=A.o;if(V.sel)renderInfo(false);}
}
function stepFollow(){const o=V.follow;if(!o||V.anim)return;const p=selPos(o);if(!p)return;V.cx=p[0];V.cy=p[1];if(o.kind==='planet'&&sysOn()&&pxAU()*planetXY(o.star,o.pl)[2].a>Math.min(W,H)*0.6){const q=planetXY(o.star,o.pl);V_sub[0]=q[0];V_sub[1]=q[1];}}

/* ---------- 입력 ---------- */
const ptrs=new Map();let pinch=null,tapStart=null,lastTap=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptrs.size===1)tapStart={x:e.clientX,y:e.clientY,t:performance.now(),moved:false};
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),s:V.scale};if(tapStart)tapStart.moved=true;}});
cv.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const prev=ptrs.get(e.pointerId);const cur=[e.clientX,e.clientY];ptrs.set(e.pointerId,cur);
  if(ptrs.size===1){const dx=cur[0]-prev[0],dy=cur[1]-prev[1];if(tapStart&&Math.hypot(cur[0]-tapStart.x,cur[1]-tapStart.y)>6)tapStart.moved=true;
    if(tapStart&&tapStart.moved){if(sysOn()&&!V.anim){const q=pxAU();if(V.follow&&V.follow.kind==='planet')V.follow=V.follow.star;V_sub[0]-=dx/q;V_sub[1]-=dy/q;}else{const k=K();V.cx=V.cx-dx/k;V.cy=V.cy-dy/k;clampCam();V.follow=null;V.anim=null;}}}
  else if(ptrs.size===2&&pinch){const [a,b]=[...ptrs.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,pinch.s*d/pinch.d/V.scale);}});
function endPtr(e){if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;
  if(ptrs.size===0&&tapStart&&!tapStart.moved&&performance.now()-tapStart.t<450){const now=performance.now();
    if(V.placing){placeAt(e.clientX,e.clientY);}else if(now-lastTap<300){zoomAt(e.clientX,e.clientY,3);lastTap=0;}else{lastTap=now;tap(e.clientX,e.clientY);}}
  if(ptrs.size===0)tapStart=null;}
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*0.0015));},{passive:false});
function zoomAt(px,py,f){const k0=K(),cxs=W/2+V.ox,cys=H/2+V.oy;const wx=V.cx+(px-cxs)/k0,wy=V.cy+(py-cys)/k0;V.scale*=f;clampZoom();const k1=K();
  if(!V.follow){V.cx=wx-(px-cxs)/k1;V.cy=wy-(py-cys)/k1;clampCam();}V.anim=null;}
function zoomBy(f){const A={t0:performance.now(),dur:350,cx0:V.cx,cy0:V.cy,s0:V.scale,s1:clamp(V.scale*f,minScale(),maxScale()),fixed:[V.cx,V.cy],o:null};V.anim=A;}
$('zin').onclick=()=>zoomBy(3);$('zout').onclick=()=>zoomBy(1/3);
/* 전체 보기: 10,000 Mpc 전체 → 다시 누르면 우리은하 둘레 500 Mpc */
function zFit(){const h=homeScale(),at=Math.abs(Math.log(V.scale/h))<0.03;V.follow=null;V_sub[0]=0;V_sub[1]=0;V.anim={t0:performance.now(),dur:at?1100:700,cx0:V.cx,cy0:V.cy,s0:V.scale,s1:at?localScale():h,fixed:[BOX/2,BOX/2],o:null};}
$('zfit').onclick=zFit;
/* 규모별 바로 보기: 은하 · 항성계 · 행성 */
function nearestGalaxy(){const F=FR;let b=null,bd=1e18;for(let i=0;i<F.ng;i++){if(!(F.gi[i*4+1]&1))continue;const [sx,sy]=toS(F.gf[i*GF],F.gf[i*GF+1]);const d=Math.hypot(sx-W/2-V.ox,sy-H/2-V.oy)-Math.min(gR(F,i),200);if(d<bd){bd=d;b=F.gl[i];}}return b;}
function nearestStar(){const F=FR;let b=null,bd=1e18;for(let i=0;i<F.ns;i++){if(F.sg[i]<0)continue;const s=F.sl[i];if(!s||s.dead)continue;const p=goff(F,F.sg[i],F.sf[i*4],F.sf[i*4+1]);const [sx,sy]=toS(p[0],p[1]);let d=Math.hypot(sx-W/2-V.ox,sy-H/2-V.oy);if(s.planets)d*=0.5;if(s.kind!=='star')d*=1.5;if(d<bd){bd=d;b=s;}}
  if(!V.replay&&LS.inn&&bd>60){const j=LS.near(W/2+V.ox,H/2+V.oy,1e9,LS.ok);if(j>=0)return LS.take(j)||b;}return b;}
function sysExtentAU(s){let ext=0.03,any=false;const P=starProps(s,FR.t);ext=Math.max(ext,P.R*0.00465*3);if(s.comp&&!s.comp.dead&&s.binA){ext=Math.max(ext,s.binA*1.3);any=true;}const pl=genPlanets(s);if(pl)for(const p of pl){const pi=planetInfo(s,p,FR.t);if(!pi.status){ext=Math.max(ext,pi.a*1.15);any=true;}}return any?ext:Math.max(ext,1.5);}
function zoomPreset(kind){
  const F=FR;if(!F||!V.started)return;const o=V.sel||V.follow;
  if(kind==='gal'){let g=null;if(o){if(o.kind==='gal')g=o;else if(o.kind==='smbh')g=o.g;else if(o.kind==='civ')g=civState(o,F.t).home;else if(o.kind==='planet')g=o.star.g;else g=o.g;}
    if(!g||frameIdxOfGal(F,g)==null)g=nearestGalaxy();else{let x=g,k=0;while(x&&gIdx(F,x)==null&&k++<20)x=x.mergedInto;g=x;}
    if(!g){toast(_t[2004]);return;}if(V.sel!==g&&!(o&&sysStarOf(o)&&sysStarOf(o).g===g))showInfo(g);flyTo(g,null,1100);return;}
  let s=sysStarOf(o);if(!inFrame(s)){s=nearestStar();if(!s&&S.famous&&inFrame(S.famous.sun))s=S.famous.sun;}
  if(!s){toast(_t[2005]);return;}
  const m=Math.min(W,H-130);
  if(kind==='planet'){const pl=genPlanets(s);const live=pl?pl.filter(p=>!planetInfo(s,p,F.t).status):[];
    if(!live.length){toast(s.name+_t[2006]+(pl&&pl.length?_t[2007]:'')+_t[2008]);kind='star';}
    else{let p=o&&o.kind==='planet'&&o.star===s&&live.includes(o.pl)?o.pl:o&&o.kind==='civ'&&live.includes(o.planet)?o.planet:null;
      if(!p){const hz=Math.sqrt(Math.max(starProps(s,F.t).L,1e-6));p=live.slice().sort((a,b)=>Math.abs(Math.log(planetInfo(s,a,F.t).a/hz))-Math.abs(Math.log(planetInfo(s,b,F.t).a/hz)))[0];}
      const po=planetObj(s,p),a=planetInfo(s,p,F.t).a;showInfo(po);flyTo(po,scaleForPxAU(m*1.1/a),1500);if(V.anim)V.anim.sys=true;return;}}
  if(!(o&&sysStarOf(o)===s))showInfo(s);flyTo(s,scaleForPxAU(m*0.42/sysExtentAU(s)),1500);
}
document.querySelectorAll('#zoom [data-zp]').forEach(b=>b.onclick=()=>zoomPreset(b.dataset.zp));
function tap(px,py){
  let best=null,bs=1e9;
  for(const h of hits){const d=Math.hypot(h.x-px,h.y-py);if(d>h.r)continue;const sc=d/h.r-h.p*0.25;if(sc<bs){bs=sc;best=h;}}
  if(!best){const s=LS.pick(px,py);if(s){if(s!==true)showInfo(s);return;}}
  if(best)showInfo(best.o);else if(!info.hidden)hideInfo();
}

/* ── '사용자 법칙' 표시를 누르면 이 우주에서 바꾼 법칙을 보여 줌 ── */
function lawInfoHtml(){const L0=S.law0||LAW,row=(name,val,def,note)=>'<div class="liRow"><b>'+esc(name)+'</b><span>'+esc(val)+_t[2009]+esc(def)+(note?' · '+esc(note):'')+'</small></div>';
  const on=v=>v?_t[2010]:_t[2011],same=(a,b)=>a===b||(typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=Math.abs(b)*1e-9);
  const chgNote=k=>!same(LAW[k],L0[k])?_t[2012]+fmtOf(k,L0[k])+')':'';
  const fmtOf=(k,v)=>{const d=LAWS.find(x=>x.k===k)||DRAKES.find(x=>x.k===k)||CIVF.find(x=>x.k===k)||DECS.find(x=>x.k===k);return d&&d.fmt?d.fmt(v):String(v);};
  const phys=[];for(const d of LAWS){if(d.sw&&(!same(L0[d.sw],LAW_DEF[d.sw])||!same(LAW[d.sw],L0[d.sw])))phys.push(row(d.name,on(LAW[d.sw]),on(LAW_DEF[d.sw]),!same(LAW[d.sw],L0[d.sw])?_t[2013]:''));
    if(d.k&&(!same(L0[d.k],LAW_DEF[d.k])||!same(LAW[d.k],L0[d.k])))phys.push(row(d.name,d.fmt(LAW[d.k]),d.fmt(LAW_DEF[d.k]),chgNote(d.k)));}
  const civ=[];for(const d of DRAKES.concat(CIVF,DECS)){if(d.auto||d.k==null)continue;const def=d.k in DRAKE_DEF?DRAKE_DEF[d.k]:LAW_DEF[d.k];if(def==null)continue;if(!same(L0[d.k],def)||!same(LAW[d.k],L0[d.k]))civ.push(row(d.name,d.fmt(LAW[d.k]),d.fmt(def),chgNote(d.k)));}
  return _t[2014]+
    _t[1899]+(phys.length?phys.join(''):_t[2015])+
    _t[2016]+(civ.length?civ.join(''):_t[2015]);}
$('lawTag').addEventListener('click',e=>{e.stopPropagation();$('liBody').innerHTML=lawInfoHtml();$('lawInfo').hidden=false;});
$('liX').addEventListener('click',()=>{$('lawInfo').hidden=true;});
$('lawInfo').addEventListener('click',e=>{if(e.target.id==='lawInfo')$('lawInfo').hidden=true;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('lawInfo').hidden){$('lawInfo').hidden=true;e.stopPropagation();}},true);
/* ══ 헬퍼: 지금 우주의 조건과 그 결과를 읽고 조언함. 화면 구석의 작은 카드(끌어서 옮기기 · 접기 가능)라 설정·진행을 가리지 않음 ══ */
const fmtDur=s=>s<90?Math.round(s)+_t[982]:s<5400?Math.round(s/60)+_t[983]:s<172800?(s/3600).toFixed(1)+_t[984]:Math.round(s/86400)+_t[978];
const HLP={on:false,min:false,tips:[],acts:[],gone:new Set(),timer:0,pos:null,sig:''};
try{HLP.pos=JSON.parse(localStorage.getItem('hlpPos')||'null');}catch(e){}
function hlpRow(i){const x=document.querySelector('[data-lv="'+i+'"]');return x?x.closest('.law'):null;}
function hlpFocus(el){if(!el)return;const sc=el.closest('.lsec.closed');if(sc){sc.classList.remove('closed');const b=sc.querySelector('.lsecH');if(b)b.setAttribute('aria-expanded','true');}
  el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.remove('hlpFlash');void el.offsetWidth;el.classList.add('hlpFlash');}
const hRow=i=>()=>hlpFocus(hlpRow(i));
function hlpLawTips(){const L=pendingLaw,K=starK(L),C=buildCosmo(L),T=[];
  if(K.nofus==='deut')T.push({id:'deut',lv:'warn',t:_t[2017],x:_t[2018],a:[[_t[2019],hRow(12)]]});
  else if(K.nofus==='dnp')T.push({id:'dnp',lv:'warn',t:_t[2020],x:_t[2021]+K.Bd.toFixed(2)+_t[2022]+K.dn.toFixed(2)+_t[2023],a:[[_t[2024],hRow(12)],[_t[2025],hRow(17)]]});
  else if(K.nofus==='ecap')T.push({id:'ecap',lv:'warn',t:_t[2026],x:_t[2027]+(0.511*(L.me||1)).toFixed(3)+_t[2028]+K.dn.toFixed(3)+_t[2029],a:[[_t[622],hRow(13)],['α',hRow(8)],[_t[2025],hRow(17)]]});
  if(!K.nofus&&K.fCO<0.03)T.push({id:'co',lv:'warn',t:K.dER>0?_t[2030]:_t[2031],x:_t[2032]+Math.abs(K.dER).toFixed(0)+_t[2033]+sci(1/Math.max(K.fCO,1e-300),2)+_t[2034],a:[[_t[2035],hRow(18)]]});
  if(C.crunch&&C.crunch<6)T.push({id:'crunch',lv:'warn',t:_t[2036],x:fmtYears(C.crunch*1e9)+_t[2037],a:[[_t[2038],hRow(5)],[_t[2039],hRow(1)]]});
  else if(C.crunch)T.push({id:'crunch2',lv:'info',t:_t[2040],x:fmtYears(C.crunch*1e9)+_t[2041]});
  if(C.rip)T.push({id:'rip',lv:C.rip<20?'warn':'info',t:_t[2042],x:fmtYears(C.rip*1e9)+_t[2043]+(C.rip<20?_t[2044]:_t[2045])});
  if(!T.some(t=>t.lv==='warn')){let nb=0;document.querySelectorAll('#lawOut .bad').forEach(b=>{if(nb>=3)return;const v=b.closest('dd,td,span,div')||b,kEl=v.previousElementSibling,kk=kEl?kEl.textContent.trim():'',txt=v.textContent.trim();if(!txt)return;nb++;T.push({id:'out'+nb+txt.slice(0,16),lv:'warn',t:_t[2046]+(kk?': '+kk:''),x:txt.slice(0,160)});});} /* 위에서 다루지 않은 '이 법칙으로 예상되는 우주'의 경고 */
  const De=drakeEff(L),Xd=(De.dfl/DRAKE_DEF.dfl)*(De.dfi/DRAKE_DEF.dfi)*(De.dfc/DRAKE_DEF.dfc),born=Math.min(CIV_N*drakeF(De)*(1+Math.min(1,Math.max(0,(Xd-1)*0.3))*1.3),CIV_MAX); /* drakeOut과 같은 식 */
  if(!K.nofus&&born<0.5)T.push({id:'nociv',lv:'tip',t:_t[2047],x:_t[2048],a:[[_t[2049],()=>hlpFocus($('drList'))]]});
  else if(born>=60)T.push({id:'manyciv',lv:'tip',t:_t[2050],x:_t[2051]+Math.round(born)+_t[2052]});
  if(lawDefault(L))T.push({id:'def',lv:'fun',t:_t[2053],x:_t[2054],a:[[_t[2055],()=>hlpFocus($('presets'))]]});
  else{const n=LAWS.filter(d=>(d.k&&L[d.k]!==LAW_DEF[d.k])||(d.sw&&L[d.sw]!==LAW_DEF[d.sw])).length;if(!T.some(t=>t.lv==='warn'))T.push({id:'ok',lv:'ok',t:_t[2056],x:_t[2057]+n+_t[2058]});}
  T.push({id:'tipwin',lv:'fun',t:_t[2059],x:_t[2060]});
  return T;}
function hlpModeTips(){const T=[];T.push({id:'m-xa',lv:'info',t:_t[2061],x:_t[2062]});
  if(MODE.god)T.push({id:'m-god',lv:'tip',t:_t[2063]+(GOD_GOAL[MODE.godGoal]||''),x:_t[2064]});
  if(MODE.iv)T.push({id:'m-iv',lv:'tip',t:_t[2065],x:_t[2066]});
  return T;}
function hlpXtTips(){return[{id:'x1',lv:'info',t:_t[762],x:_t[2067]}];}
function hlpNext(){const t=S.t,C=COS,M=[];const add=(tt,n,d)=>{if(tt&&isFinite(tt)&&tt>t*1.0001)M.push({t:tt,n,d});};
  add(C.tRec,_t[2068],_t[2069]);if(!S.flags.firstStar&&!SK.nofus)add(Math.max(t*1.5,0.1),_t[2070],_t[2071]);
  add(S.real?0.68:null,_t[1222],_t[2072]);add(S.real?3.3:null,_t[906],_t[2073]);
  add(C.accelT,_t[908],_t[2074]);add(T0,_t[2075],_t[2076]);add(C.deDomT,_t[2077],'');
  if(!C.crunch&&!C.rip){add(150,_t[2078],_t[2079]);add(1e5,_t[2080],_t[2081]);add(Math.pow(10,(LAW.pdLog||40)-9),_t[2082],_t[2083]);}
  add(C.crunch,_t[922],'');add(C.rip,_t[934],'');M.sort((a,b)=>a.t-b.t);return M[0]||null;}
function hlpSimTips(){const T=[],t=S.t;if(V.replay){T.push({id:'rp',lv:'info',t:_t[2084],x:_t[2085],a:[[_t[2086],()=>goLive()]]});}
  if(!V.playing&&!V.ended)T.push({id:'pause',lv:'tip',t:_t[2087],x:_t[2088],a:[[_t[2089],()=>{V.playing=true;syncPlay();}]]});
  const nx=hlpNext();if(nx){const rate=V.auto?V.autoSpd:speedMyr()/1000,wall=(nx.t-t)/Math.max(rate,1e-30);
    T.push({id:'next:'+nx.n,lv:'fun',t:_t[2090]+nx.n,x:fmtYears((nx.t-t)*1e9)+_t[2091]+(nx.d?' · '+nx.d:'')+(V.playing&&!V.auto&&wall>90&&wall<86400*3?_t[2092]+fmtDur(wall)+_t[2093]:''),a:V.ffOn&&nx.t<T_END?[[_t[2094],()=>{seekTo(nx.t*0.999,true);}]]:null});}
  if(SK.nofus)T.push({id:'s-nof',lv:'info',t:_t[2095],x:_t[2096]});
  const alive=AL('civs').filter(c=>civState(c,t).alive);
  if(alive.length){const war=AL('rels').find(r=>(r.tEnd==null||r.tEnd>t)&&relType(r,t)===_t[612]&&civState(r.a,t).alive&&civState(r.b,t).alive);
    if(war)T.push({id:'war:'+war.a.id+'-'+war.b.id,lv:'fun',t:war.a.name+' ↔ '+war.b.name+_t[2097],x:_t[2098],a:[[war.a.name,()=>showInfo(war.a)],[war.b.name,()=>showInfo(war.b)]]});
    const dec=alive.find(c=>{const s=civState(c,t);return s.dec>0.3;});
    if(dec)T.push({id:'dec:'+dec.id,lv:'tip',t:dec.name+_t[2099],x:MODE.iv?_t[2100]:_t[2101],a:[[_t[2102],()=>showInfo(dec)]]});
    T.push({id:'civs',lv:'info',t:_t[2103]+alive.length+_t[1161],x:_t[2104],a:[[_t[2105],()=>{openPanel('civ');renderPanel();}]]});}
  else if(t>5&&!AL('civs').length&&!SK.nofus)T.push({id:'nociv2',lv:'tip',t:_t[2106],x:_t[2107]});
  if(!V.auto&&V.realRate!=null&&V.playing&&V.realRate<speedMyr()/1000*0.85)T.push({id:'lag',lv:'warn',t:_t[2108],x:_t[2109],a:[[_t[2110],()=>{setAuto(true);}]]});
  const ev=[...S.log].reverse().find(e=>e.pri>=4&&!e.minor&&e.t<=t&&t-e.t<Math.max(0.05,t*0.03));if(ev)T.push({id:'ev:'+ev.t,lv:'info',t:_t[2111]+ev.title,x:String(ev.detail||'').slice(0,120),a:ev.ref?[[_t[2102],()=>showInfo(ev.ref)]]:null});
  if(godOn())T.push({id:'god',lv:'info',t:_t[2112],x:_t[2113]+(GOD_GOAL[MODE.godGoal]||'')+_t[2114]});
  return T;}
function hlpCollect(){if(!lawsEl.hidden)return hlpLawTips();if(!modesEl.hidden)return hlpModeTips();if(!$('xtScr').hidden)return hlpXtTips();if(V.started)return hlpSimTips();return[];}
const HLP_IC={warn:'⚠',tip:'💡',info:'ℹ',fun:'✦',ok:'✓'};
function hlpRender(force){const box=$('helper');if(!HLP.on){box.hidden=true;return;}box.hidden=false;box.classList.toggle('min',HLP.min);
  const T=hlpCollect().filter(t=>!HLP.gone.has(t.id)),sig=T.map(t=>t.id+'|'+t.t+'|'+t.x).join('#');$('hlpN').textContent=T.length;
  if(!force&&sig===HLP.sig)return;HLP.sig=sig;HLP.acts=[];
  $('hlpList').innerHTML=T.length?T.map(t=>'<div class="hlpTip '+t.lv+'"><button class="hlpX" data-hg="'+esc(t.id)+_t[2115]+HLP_IC[t.lv]+'</i>'+esc(t.t)+'</b><p>'+esc(t.x)+'</p>'+(t.a&&t.a.length?'<div class="hlpA">'+t.a.map(a=>{HLP.acts.push(a[1]);return'<button data-ha="'+(HLP.acts.length-1)+'">'+esc(a[0])+'</button>';}).join('')+'</div>':'')+'</div>').join(''):_t[2116];}
function hlpPlace(){const b=$('helper');if(HLP.pos){b.style.left=clamp(HLP.pos.x,0,innerWidth-60)+'px';b.style.top=clamp(HLP.pos.y,0,innerHeight-40)+'px';b.style.right='auto';b.style.bottom='auto';}else{b.style.left=b.style.top='';b.style.right=b.style.bottom='';}}
function hlpToggle(on){HLP.on=on==null?!HLP.on:on;HLP.min=false;clearInterval(HLP.timer);if(HLP.on){HLP.timer=setInterval(()=>{if(!document.hidden)hlpRender(false);},1500);}hlpPlace();hlpRender(true);
  document.querySelectorAll('#lawHelp,#tbHelp').forEach(b=>b.setAttribute('aria-pressed',HLP.on));}
$('lawHelp').addEventListener('click',()=>hlpToggle());$('tbHelp').addEventListener('click',()=>hlpToggle());
$('hlpClose').addEventListener('click',()=>hlpToggle(false));$('hlpMin').addEventListener('click',()=>{HLP.min=!HLP.min;hlpRender(true);});
$('hlpList').addEventListener('click',e=>{const a=e.target.closest('[data-ha]');if(a){const f=HLP.acts[+a.dataset.ha];if(f)f();setTimeout(()=>hlpRender(true),300);return;}const g=e.target.closest('[data-hg]');if(g){HLP.gone.add(g.dataset.hg);hlpRender(true);}});
(()=>{const h=$('hlpHead');let d=null;h.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=$('helper').getBoundingClientRect();d={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture(e.pointerId);});
  h.addEventListener('pointermove',e=>{if(!d)return;HLP.pos={x:e.clientX-d.dx,y:e.clientY-d.dy};hlpPlace();});
  h.addEventListener('pointerup',()=>{if(d){d=null;try{localStorage.setItem('hlpPos',JSON.stringify(HLP.pos));}catch(e){}}});
  h.addEventListener('dblclick',()=>{HLP.pos=null;try{localStorage.removeItem('hlpPos');}catch(e){}hlpPlace();});})();

const LINFO={"G":{p:[_t[2117],_t[2118],_t[2119]],l:[["Wikipedia · Gravitational constant", "https://en.wikipedia.org/wiki/Gravitational_constant"], ["NIST CODATA · G", "https://physics.nist.gov/cgi-bin/cuu/Value?bg"]]},"dm":{p:[_t[2120],_t[2121],_t[2122]],l:[["Wikipedia · Dark matter", "https://en.wikipedia.org/wiki/Dark_matter"], ["Planck 2018 · cosmological parameters (arXiv)", "https://arxiv.org/abs/1807.06209"]]},"bary":{p:[_t[2123],_t[2124],_t[2125]],l:[["Wikipedia · Big Bang nucleosynthesis", "https://en.wikipedia.org/wiki/Big_Bang_nucleosynthesis"], ["Wikipedia · Baryon asymmetry", "https://en.wikipedia.org/wiki/Baryon_asymmetry"], ["Planck 2018 · cosmological parameters (arXiv)", "https://arxiv.org/abs/1807.06209"]]},"de":{p:[_t[2126],_t[2127],_t[2128]],l:[["Wikipedia · Cosmological constant", "https://en.wikipedia.org/wiki/Cosmological_constant"], ["Wikipedia · Cosmological constant problem", "https://en.wikipedia.org/wiki/Cosmological_constant_problem"], ["Weinberg 1987 · Phys. Rev. Lett. 59, 2607", "https://doi.org/10.1103/PhysRevLett.59.2607"]]},"w":{p:[_t[2129],_t[2130],_t[2131]],l:[["Wikipedia · Equation of state (cosmology)", "https://en.wikipedia.org/wiki/Equation_of_state_(cosmology)"], ["Wikipedia · Big Rip", "https://en.wikipedia.org/wiki/Big_Rip"], ["Caldwell, Kamionkowski & Weinberg 2003 (arXiv)", "https://arxiv.org/abs/astro-ph/0302506"]]},"k":{p:[_t[2132],_t[2133],_t[2134]],l:[["Wikipedia · Shape of the universe", "https://en.wikipedia.org/wiki/Shape_of_the_universe"], ["Wikipedia · Flatness problem", "https://en.wikipedia.org/wiki/Flatness_problem"], ["Planck 2018 · cosmological parameters (arXiv)", "https://arxiv.org/abs/1807.06209"]]},"Q":{p:[_t[2135],_t[2136],_t[2137]],l:[["Wikipedia · Primordial fluctuations", "https://en.wikipedia.org/wiki/Primordial_fluctuations"], ["Tegmark & Rees 1998 · Why is the CMB fluctuation level 10⁻⁵? (arXiv)", "https://arxiv.org/abs/astro-ph/9709058"]]},"fus":{p:[_t[2138],_t[2139],_t[2140]],l:[["Wikipedia · Nuclear binding energy", "https://en.wikipedia.org/wiki/Nuclear_binding_energy"], ["Wikipedia · Just Six Numbers", "https://en.wikipedia.org/wiki/Just_Six_Numbers"]]},"alpha":{p:[_t[2141],_t[2142],_t[2143]],l:[["Wikipedia · Fine-structure constant", "https://en.wikipedia.org/wiki/Fine-structure_constant"], ["NIST CODATA · α", "https://physics.nist.gov/cgi-bin/cuu/Value?alph"]]},"rad":{p:[_t[2144],_t[2145],_t[2146]],l:[["Wikipedia · Cosmic neutrino background", "https://en.wikipedia.org/wiki/Cosmic_neutrino_background"], ["Planck 2018 · cosmological parameters (arXiv)", "https://arxiv.org/abs/1807.06209"]]},"mnu":{p:[_t[2147],_t[2148],_t[2149]],l:[["Wikipedia · Neutrino", "https://en.wikipedia.org/wiki/Neutrino"], ["Wikipedia · KATRIN", "https://en.wikipedia.org/wiki/KATRIN"], ["Planck 2018 · cosmological parameters (arXiv)", "https://arxiv.org/abs/1807.06209"]]},"weak":{p:[_t[2150],_t[2151],_t[2152]],l:[["Wikipedia · Weak interaction", "https://en.wikipedia.org/wiki/Weak_interaction"], ["Harnik, Kribs & Perez 2006 · A universe without weak interactions (arXiv)", "https://arxiv.org/abs/hep-ph/0604027"]]},"strong":{p:[_t[2153],_t[2154],_t[2155]],l:[["Wikipedia · Strong interaction", "https://en.wikipedia.org/wiki/Strong_interaction"], ["Particle Data Group (PDG)", "https://pdg.lbl.gov/"], ["Barnes 2012 · The fine-tuning of the universe for intelligent life (arXiv)", "https://arxiv.org/abs/1112.4647"]]},"me":{p:[_t[2156],_t[2157],_t[2158]],l:[["Wikipedia · Electron mass", "https://en.wikipedia.org/wiki/Electron_mass"], ["Wikipedia · Proton-to-electron mass ratio", "https://en.wikipedia.org/wiki/Proton-to-electron_mass_ratio"]]},"pdLog":{p:[_t[2159],_t[2160],_t[2161]],l:[["Wikipedia · Proton decay", "https://en.wikipedia.org/wiki/Proton_decay"], ["Adams & Laughlin 1997 · A dying universe (arXiv)", "https://arxiv.org/abs/astro-ph/9701131"]]},"dnp":{p:[_t[2162],_t[2163],_t[2164]],l:[["Wikipedia · Neutron", "https://en.wikipedia.org/wiki/Neutron"], ["Borsanyi et al. 2015 · Ab initio neutron–proton mass difference (arXiv)", "https://arxiv.org/abs/1406.4088"]]},"hoyle":{p:[_t[2165],_t[2166],_t[2167]],l:[["Wikipedia · Triple-alpha process", "https://en.wikipedia.org/wiki/Triple-alpha_process"], ["Oberhummer, Csótó & Schlattl 2000 (arXiv)", "https://arxiv.org/abs/astro-ph/0007178"], ["Epelbaum et al. 2013 (arXiv)", "https://arxiv.org/abs/1212.4181"]]},"ns":{p:[_t[2168],_t[2169],_t[2170]],l:[["Wikipedia · Cosmic inflation", "https://en.wikipedia.org/wiki/Cosmic_inflation"], ["Planck 2018 · Constraints on inflation (arXiv)", "https://arxiv.org/abs/1807.06211"]]},"mwdm":{p:[_t[2171],_t[2172],_t[2173]],l:[["Wikipedia · Warm dark matter", "https://en.wikipedia.org/wiki/Warm_dark_matter"], ["Iršič et al. 2017 · Lyman-α forest WDM limits (arXiv)", "https://arxiv.org/abs/1702.01764"]]},"pbh":{p:[_t[2174],_t[2175],_t[2176]],l:[["Wikipedia · Primordial black hole", "https://en.wikipedia.org/wiki/Primordial_black_hole"], ["Carr & Kühnel 2020 · Primordial black holes as dark matter (arXiv)", "https://arxiv.org/abs/2006.02838"]]},"gw":{p:[_t[2177],_t[2178],_t[2179]],l:[["Wikipedia · Gravitational wave", "https://en.wikipedia.org/wiki/Gravitational_wave"], ["LIGO/Virgo 2016 · GW150914 (arXiv)", "https://arxiv.org/abs/1602.03837"]]},"hawk":{p:[_t[2180],_t[2181],_t[2182]],l:[["Wikipedia · Hawking radiation", "https://en.wikipedia.org/wiki/Hawking_radiation"], ["Hawking 1974 · Black hole explosions? (Nature)", "https://doi.org/10.1038/248030a0"]]},"dR":{p:[_t[2183],_t[2184]],l:[["Wikipedia · Drake equation", "https://en.wikipedia.org/wiki/Drake_equation"], ["Sandberg, Drexler & Ord 2018 · Dissolving the Fermi paradox (arXiv 사전 인쇄본, 학술지 미게재)", "https://arxiv.org/abs/1806.02404"]]},"dfp":{p:[_t[2185],_t[2186]],l:[["Wikipedia · Drake equation", "https://en.wikipedia.org/wiki/Drake_equation"], ["Sandberg, Drexler & Ord 2018 · Dissolving the Fermi paradox (arXiv 사전 인쇄본, 학술지 미게재)", "https://arxiv.org/abs/1806.02404"], ["NASA Exoplanet Archive", "https://exoplanetarchive.ipac.caltech.edu/"]]},"dne":{p:[_t[2187],_t[2188]],l:[["Wikipedia · Drake equation", "https://en.wikipedia.org/wiki/Drake_equation"], ["Sandberg, Drexler & Ord 2018 · Dissolving the Fermi paradox (arXiv 사전 인쇄본, 학술지 미게재)", "https://arxiv.org/abs/1806.02404"]]},"dfl":{p:[_t[2189],_t[2190]],l:[["Wikipedia · Drake equation", "https://en.wikipedia.org/wiki/Drake_equation"], ["Sandberg, Drexler & Ord 2018 · Dissolving the Fermi paradox (arXiv 사전 인쇄본, 학술지 미게재)", "https://arxiv.org/abs/1806.02404"], ["Spiegel & Turner 2012 · Bayesian analysis of abiogenesis (arXiv)", "https://arxiv.org/abs/1107.3835"]]},"dfi":{p:[_t[2191],_t[2192]],l:[["Wikipedia · Drake equation", "https://en.wikipedia.org/wiki/Drake_equation"], ["Sandberg, Drexler & Ord 2018 · Dissolving the Fermi paradox (arXiv 사전 인쇄본, 학술지 미게재)", "https://arxiv.org/abs/1806.02404"]]},"dfc":{p:[_t[2193],_t[2194]],l:[["Wikipedia · Drake equation", "https://en.wikipedia.org/wiki/Drake_equation"], ["Sandberg, Drexler & Ord 2018 · Dissolving the Fermi paradox (arXiv 사전 인쇄본, 학술지 미게재)", "https://arxiv.org/abs/1806.02404"]]},"dL":{p:[_t[2195],_t[2196]],l:[["Wikipedia · Drake equation", "https://en.wikipedia.org/wiki/Drake_equation"], ["Sandberg, Drexler & Ord 2018 · Dissolving the Fermi paradox (arXiv 사전 인쇄본, 학술지 미게재)", "https://arxiv.org/abs/1806.02404"], ["Wikipedia · Fermi paradox", "https://en.wikipedia.org/wiki/Fermi_paradox"]]},"hs":{p:[_t[2197],_t[2198]],l:[["Wikipedia · Great Filter", "https://en.wikipedia.org/wiki/Great_Filter"], ["Carter 1983 · Phil. Trans. R. Soc. A 310, 347", "https://doi.org/10.1098/rsta.1983.0096"]]},"zc":{p:[_t[2199],_t[2200]],l:[["Johnson & Li 2012 · The first planets (arXiv)", "https://arxiv.org/abs/1203.4817"], ["Wikipedia · Metallicity", "https://en.wikipedia.org/wiki/Metallicity"]]},"dec":{p:[_t[2201],_t[2202],_t[2203]],l:[["Wikipedia · Societal collapse", "https://en.wikipedia.org/wiki/Societal_collapse"], ["Wikipedia · Cliodynamics", "https://en.wikipedia.org/wiki/Cliodynamics"]]},"wh":{p:EN?["Definition: Extending the Schwarzschild solution fully gives, paired with the black hole, a region where time runs backwards. Nothing can enter its horizon; matter and light only come out. If a black hole is 'the place you cannot leave', a white hole is 'the place you cannot enter'.", "Instability: Eardley (1974) showed that matter and light piling up just outside a white hole are strongly blueshifted and eventually collapse it into a black hole. So primordial white holes left by the Big Bang cannot last, and in this simulation they collapse after erupting.", "Quantum bounce: In loop quantum gravity collapsing matter can rebound at Planck density, turning a black hole into a white hole (Haggard & Rovelli 2015). The time τ ≈ 4k·(M/m_P)²·t_P grows as the mass squared: about 3×10²⁴ years for one solar mass and about 5×10³⁷ years for the Milky Way's central black hole. Small primordial black holes might be exploding today, giving signals like fast radio bursts (Barrau & Rovelli 2014)."]:["정의: 슈바르츠실트 해를 끝까지 확장하면 블랙홀과 짝을 이루는, 시간이 거꾸로 흐르는 영역이 나옵니다. 지평선 안으로는 어떤 것도 들어갈 수 없고 물질과 빛이 밖으로만 나옵니다. 블랙홀이 '나갈 수 없는 곳'이라면 화이트홀은 '들어갈 수 없는 곳'입니다.", "불안정성: 이어들리(1974)는 화이트홀 바로 바깥에 쌓이는 물질과 빛이 강하게 청색이동해 결국 화이트홀을 블랙홀로 무너뜨린다는 것을 보였습니다. 그래서 빅뱅에서 남은 원시 화이트홀은 오래 버티지 못하고, 이 시뮬레이션에서도 분출 뒤 블랙홀로 붕괴합니다.", "양자 반등: 루프 양자중력에서는 붕괴하던 물질이 플랑크 밀도에서 튕겨 나와 블랙홀이 화이트홀로 바뀔 수 있습니다(해거드·로벨리 2015). 걸리는 시간 τ ≈ 4k·(M/m_P)²·t_P는 질량의 제곱에 비례해, 태양 질량이면 약 3×10²⁴년, 우리은하 중심 블랙홀은 약 5×10³⁷년입니다. 작은 원시 블랙홀은 지금 터지며 빠른 전파 폭발 같은 신호를 낼 수 있다는 제안도 있습니다(바로·로벨리 2014)."],l:[["Wikipedia · White hole","https://en.wikipedia.org/wiki/White_hole"],["Haggard & Rovelli 2015 · Black hole fireworks (arXiv)","https://arxiv.org/abs/1407.0989"],["Barrau & Rovelli 2014 · Planck star phenomenology (arXiv)","https://arxiv.org/abs/1404.5821"],["Eardley 1974 · Death of white holes in the early universe","https://doi.org/10.1103/PhysRevLett.33.442"]]},"wm":{p:EN?["Definition: A solution with a 'throat' joining two regions of spacetime. The bridge first found by Einstein and Rosen (1935) hides inside a black hole and pinches off before light can cross (Fuller & Wheeler 1962), so it cannot be traversed.", "Exotic matter: Morris and Thorne (1988) showed that holding the throat open needs matter with negative energy density, violating the 'null energy condition'. The amount is roughly −b·c²/2G: about a third of Jupiter's mass for a 1 m throat, and about 50 million solar masses of negative mass for 1 AU. The Casimir effect really makes negative energy, but only a tiny amount.", "Chronology protection: If the mouths move differently or sit at different gravitational depths, their clocks drift apart (Morris, Thorne & Yurtsever 1988). Once the shift exceeds the light-travel time between the mouths, paths into the past appear; Hawking (1992) conjectured that runaway vacuum fluctuations destroy the wormhole just before. Phantom dark energy (w < −1) inflates wormholes like exotic matter and can make them larger than the universe before the Big Rip (González-Díaz 2004)."]:["정의: 두 시공간 영역을 잇는 '목'(throat)을 가진 해입니다. 아인슈타인과 로젠(1935)이 처음 찾은 다리는 블랙홀 안쪽에 숨어 있고, 빛이 건너기 전에 목이 닫혀(풀러·휠러 1962) 통과할 수 없습니다.", "이색 물질: 모리스와 손(1988)은 목을 열어 두려면 에너지 밀도가 음수인 물질, 즉 '널 에너지 조건'을 어기는 물질이 필요함을 보였습니다. 필요한 양은 대략 −b·c²/2G로, 목 반지름이 1 m면 목성 질량의 약 3분의 1, 1 AU면 태양의 약 5천만 배에 해당하는 음의 질량입니다. 카시미르 효과가 실제로 음의 에너지를 만들지만 양이 아주 작습니다.", "연대기 보호: 두 입구가 다르게 움직이거나 중력 퍼텐셜 깊이가 다르면 두 입구의 시계가 어긋납니다(모리스·손·유르트세버 1988). 그 차이가 두 입구 사이를 빛이 가는 시간보다 커지면 과거로 돌아오는 경로가 생기는데, 호킹(1992)은 그 직전에 진공 요동이 폭주해 웜홀이 부서진다고 추측했습니다. 팬텀 암흑 에너지(w < −1)는 이색 물질처럼 웜홀을 키워 빅 립 전에 우주보다 커지게 할 수 있습니다(곤잘레스-디아스 2004)."],l:[["Wikipedia · Wormhole","https://en.wikipedia.org/wiki/Wormhole"],["Morris & Thorne 1988 · Wormholes in spacetime and their use for interstellar travel","https://doi.org/10.1119/1.15620"],["Morris, Thorne & Yurtsever 1988 · Wormholes, time machines, and the weak energy condition","https://doi.org/10.1103/PhysRevLett.61.1446"],["Hawking 1992 · Chronology protection conjecture","https://doi.org/10.1103/PhysRevD.46.603"],["González-Díaz 2004 · Achronal cosmic future (arXiv)","https://arxiv.org/abs/astro-ph/0404045"]]}};
Object.assign(LINFO,{
  imf:{p:EN?["Definition: An empirical law saying that among stars born together, the number dN with masses between M and M+dM is proportional to M^−α. Salpeter (1955) counted stars near the Sun and found α = 2.35; Kroupa (2001) showed the slope flattens to 1.3 below 0.5 M☉.","Why it matters: Only stars heavier than about 8 M☉ explode as supernovae, leave neutron stars and black holes, and spread heavy elements such as oxygen and iron. With the default slope only about "+(imfHi(IMF0)*100).toFixed(0)+"% of the mass turned into stars goes into them. This simulation multiplies each galaxy's metal yield and supernova feedback (how hard gas is blown away) by that fraction relative to the default, and draws individual star masses from the distribution.","Observations: The first stars (Population III) and intense starburst galaxies show signs of a top-heavy IMF, while the cores of giant elliptical galaxies seem bottom-heavy (van Dokkum & Conroy 2010)."]
    :["정의: 함께 태어나는 별들 가운데 질량이 M과 M+dM 사이인 별의 수 dN이 M^−α에 비례한다는 경험 법칙입니다. 샐피터(1955)가 태양 근처의 별을 세어 α = 2.35를 얻었고, 크루파(2001)는 0.5 M☉ 아래에서 기울기가 1.3으로 완만해진다는 것을 보였습니다.","왜 중요한가: 약 8 M☉보다 무거운 별만 초신성으로 터져 중성자별·블랙홀을 남기고 산소·철 같은 무거운 원소를 퍼뜨립니다. 기본 기울기에서는 별이 되는 질량의 약 "+(imfHi(IMF0)*100).toFixed(0)+"%만 이런 별에 들어갑니다. 이 시뮬레이션은 그 비율을 기본값과 비교해 은하의 금속 생산량과 초신성 되먹임(가스를 날려 보내는 세기)에 곱하고, 개별 별의 질량도 이 분포에서 뽑습니다.","관측: 첫 세대 별(종족 III)과 별이 폭발적으로 생기는 은하는 무거운 별이 많은(top-heavy) IMF를, 거대 타원은하의 중심은 가벼운 별이 많은(bottom-heavy) IMF를 가진다는 증거가 있습니다(반 도쿰·콘로이 2010)."],
    l:[["Wikipedia · Initial mass function","https://en.wikipedia.org/wiki/Initial_mass_function"],["Salpeter 1955 · The luminosity function and stellar evolution","https://doi.org/10.1086/145971"],["Kroupa 2001 · On the variation of the IMF (arXiv)","https://arxiv.org/abs/astro-ph/0009005"],["van Dokkum & Conroy 2010 · Bottom-heavy IMF in ellipticals (arXiv)","https://arxiv.org/abs/1009.5992"]]},
  tov:{p:EN?["Definition: A neutron star is held up against gravity by neutron degeneracy pressure and nuclear forces. Tolman (1939) and Oppenheimer & Volkoff (1939) solved the equation of hydrostatic equilibrium in general relativity (the TOV equation) and showed there is a maximum mass this can support. Beyond it nothing can stop the collapse, and a black hole forms.","Value: Ignoring nuclear forces, Oppenheimer and Volkoff found 0.71 M☉ for a free neutron gas. The real value depends on the equation of state of nuclear matter; the 2.08 M☉ pulsar PSR J0740+6620 and the GW170817 merger point to about 2.2–2.3 M☉. Causality, the rule that sound cannot outrun light, gives an absolute ceiling of about 3.2 M☉ (Rhoades & Ruffini 1974).","In this simulation: The core left after a supernova (1.25–1.9 M☉), the product of two merging neutron stars, and neutron-star masses changed by interference are compared with this limit to decide between a neutron star and a black hole."]
    :["정의: 중성자별은 중성자의 축퇴압과 핵력으로 중력을 버티는 별입니다. 톨먼(1939)과 오펜하이머·볼코프(1939)는 일반상대론의 정역학 평형 방정식(TOV 방정식)을 풀어, 이렇게 버틸 수 있는 질량에 최댓값이 있다는 것을 보였습니다. 이를 넘으면 무엇도 붕괴를 막지 못해 블랙홀이 됩니다.","값: 오펜하이머와 볼코프는 핵력을 무시한 자유 중성자 기체로 0.71 M☉를 얻었습니다. 실제 값은 핵물질의 상태 방정식에 달려 있으며, 2.08 M☉ 펄서 PSR J0740+6620과 중성자별 충돌 GW170817에서 약 2.2~2.3 M☉로 추정됩니다. 소리가 빛보다 빠를 수 없다는 인과율에서 약 3.2 M☉라는 절대 상한이 나옵니다(로즈·루피니 1974).","이 시뮬레이션에서: 초신성 뒤에 남는 중심핵(1.25~1.9 M☉), 두 중성자별이 합쳐진 결과, 개입으로 바꾼 중성자별 질량을 이 한계와 비교해 중성자별로 남을지 블랙홀이 될지 정합니다."],
    l:[["Wikipedia · Tolman–Oppenheimer–Volkoff limit","https://en.wikipedia.org/wiki/Tolman%E2%80%93Oppenheimer%E2%80%93Volkoff_limit"],["Oppenheimer & Volkoff 1939 · On massive neutron cores","https://doi.org/10.1103/PhysRev.55.374"],["Fonseca et al. 2021 · Refined mass of PSR J0740+6620 (arXiv)","https://arxiv.org/abs/2104.00880"],["Rhoades & Ruffini 1974 · Maximum mass of a neutron star","https://doi.org/10.1103/PhysRevLett.32.324"]]},
  cs:{p:EN?["Definition: When the early universe cooled and a symmetry broke, the boundaries between differently-broken regions could be left as one-dimensional lines that cannot unravel, like knots. More precisely, where the field's phase winds once (2π) around a point where several regions meet, the centre cannot unwind (the vacuum manifold has a non-trivial first homotopy group, π₁ ≠ 0); a plain boundary between two regions would instead be a two-dimensional domain wall. These are cosmic strings (Kibble 1976). They are far thinner than a nucleus, yet at Gμ = 10⁻⁷ each metre weighs about 10²⁰ kg.","Scaling: When strings meet they swap partners (intercommute), and parts that cross themselves break off as loops. So the network always keeps a few long strings per Hubble volume. Loops oscillate, radiate gravitational waves, and shrink at a rate ΓGμc (Γ ≈ 50) until they vanish.","Signatures: Space around a string is a flattened cone (deficit angle 8πGμ), so a galaxy within that angle of it is seen twice, and the CMB temperature jumps across a moving string (Kaiser–Stebbins effect). Behind a moving string matter falls together at 4πGμγv into a thin sheet, the wake; at around 1 km/s it matters only for halos still forming and for cold gas before reionization (a 21 cm signal), not for existing galaxies. None has been found. Planck CMB data require Gμ < 1.5×10⁻⁷, pulsar timing arrays (NANOGrav 2023) about 10⁻¹⁰ for simple Nambu–Goto strings, and LIGO–Virgo's O3 background search down to about 4×10⁻¹⁵ depending on the loop model; superstrings from string theory reconnect less often, which loosens these limits."]
    :["정의: 초기 우주가 식으며 대칭이 깨질 때, 여러 영역이 만나는 점을 한 바퀴 돌 때 장의 위상이 한 바퀴(2π) 감기면, 그 중심선은 매듭처럼 풀리지 않는 1차원 결함으로 남습니다. 이것이 우주 끈입니다(키블 1976). 두 영역 사이의 경계면이 남으면 끈이 아니라 2차원 도메인 벽이 됩니다(진공 다양체의 π₁ ≠ 0일 때 끈). 굵기는 원자핵보다 훨씬 가늘지만, Gμ = 10⁻⁷이면 1 m의 질량이 약 10²⁰ kg에 이릅니다.","스케일링: 끈끼리 만나면 서로 바꿔 이어지고(교차 재결합), 스스로 꼬여 교차한 부분은 고리로 떨어져 나갑니다. 그래서 끈 네트워크는 늘 허블 부피마다 긴 끈이 몇 개씩 남는 상태를 유지합니다. 고리는 진동하며 중력파를 내고, 길이가 ΓGμc (Γ ≈ 50)의 속도로 줄어 결국 사라집니다.","관측 흔적: 끈 둘레의 공간은 원뿔을 펼친 모양(결손각 8πGμ)이라 끈에서 그 각도 안쪽의 은하가 둘로 보이고, 움직이는 끈의 양쪽에서는 우주배경복사 온도가 계단처럼 뜁니다(카이저–스테빈스 효과). 끈이 지나간 자리에는 양쪽 물질이 4πGμγv의 속도로 모여 얇은 판(항적)을 이루는데, 1 km/s 안팎이라 이미 생긴 은하에는 영향이 없고 아직 생기는 중인 헤일로와 재전리 전 차가운 가스(21 cm 신호)에만 의미가 있습니다. 아직 발견되지 않았으며, 플랑크 CMB 관측은 Gμ < 1.5×10⁻⁷, 펄서 타이밍 배열(NANOGrav 2023)은 단순한 남부–고토 끈에서 약 10⁻¹⁰, LIGO–Virgo O3의 중력파 배경 탐색은 고리 모형에 따라 최대 약 4×10⁻¹⁵ 아래를 요구합니다. 끈 이론의 우주 초끈은 재결합이 드물어 이 한계가 느슨해집니다."],
    l:[["Wikipedia · Cosmic string","https://en.wikipedia.org/wiki/Cosmic_string"],["Kibble 1976 · Topology of cosmic domains and strings","https://doi.org/10.1088/0305-4470/9/8/029"],["Planck 2013 XXV · Searches for cosmic strings (arXiv)","https://arxiv.org/abs/1303.5085"],["NANOGrav 2023 · Signals from new physics (arXiv)","https://arxiv.org/abs/2306.16219"],["LIGO–Virgo 2021 · Constraints on cosmic strings from O3 (arXiv)","https://arxiv.org/abs/2101.12248"]]},
  qs:{p:EN?["Strange matter hypothesis: Bodmer (1971) and Witten (1984) proposed that adding strange quarks to up and down quarks lowers the Fermi energy, so this 'strange matter' might be more stable even than iron nuclei. If true, ordinary nuclei around us are only extremely long-lived metastable states.","Quark stars: If a seed of strange matter forms in a neutron star's core it may spread like a burning front through the whole star, possibly in an explosion called a quark nova (Ouyed, Dey & Dey 2002). Quark stars are bound by the strong interaction, so unlike neutron stars lighter ones are smaller (R ∝ M^⅓), and their surface density is several times nuclear density.","In this simulation: The chosen fraction of newborn neutron stars convert into quark stars. Their radius comes from the bag model with B = 57 MeV/fm³: R ≈ (3M/4πρ₀)^⅓ with ρ₀ = 4B/c². Collisions involving a quark star scatter fragments of strange matter (strangelets)."]
    :["기묘 물질 가설: 보드머(1971)와 위튼(1984)은 위·아래 쿼크에 기묘 쿼크가 섞이면 페르미 에너지가 낮아져, 이 '기묘 물질'이 철 원자핵보다도 안정할 수 있다고 제안했습니다. 이것이 참이라면 우리 주변의 원자핵은 아주 오래 버틸 뿐인 준안정 상태입니다.","쿼크별: 중성자별 중심에서 기묘 물질 씨앗이 생기면 연소파처럼 번져 별 전체가 바뀌고, 이때 쿼크 노바라는 폭발이 일어날 수 있다는 모형이 있습니다(우예드·데이·데이 2002). 쿼크별은 강한 상호작용으로 스스로 묶여 있어서 중성자별과 달리 가벼울수록 작고(R ∝ M^⅓), 표면 밀도가 원자핵 밀도의 몇 배에 이릅니다.","이 시뮬레이션에서: 새로 생긴 중성자별 가운데 설정한 비율이 쿼크별로 바뀝니다. 반지름은 백 상수 B = 57 MeV/fm³로 R ≈ (3M/4πρ₀)^⅓, ρ₀ = 4B/c²에서 계산합니다. 쿼크별이 낀 충돌은 기묘 물질 조각(스트레인지렛)을 흩뿌립니다."],
    l:[["Wikipedia · Strange matter","https://en.wikipedia.org/wiki/Strange_matter"],["Witten 1984 · Cosmic separation of phases","https://doi.org/10.1103/PhysRevD.30.272"],["Ouyed, Dey & Dey 2002 · Quark-Nova (arXiv)","https://arxiv.org/abs/astro-ph/0105109"],["Wikipedia · Quark star","https://en.wikipedia.org/wiki/Quark_star"]]}});
Object.assign(LINFO,{mp:{p:[XL('정의: 양성자의 정지 질량 mₚ = 938.272 MeV/c² = 1.67262×10⁻²⁷ kg (CODATA 2018). 질량의 99%는 쿼크 자체가 아니라 쿼크를 가두는 강한 상호작용의 에너지에서 나옵니다.','Definition: the proton rest mass mₚ = 938.272 MeV/c² = 1.67262×10⁻²⁷ kg (CODATA 2018). About 99% of it comes not from the quarks themselves but from the strong-interaction energy that confines them.'),
  XL('무차원 세기: 전자와의 질량비 μ = mₚ/mₑ = 1836.15, 중력 결합 상수 α_G = Gmₚ²/ħc ≈ 5.9×10⁻³⁹. 별의 질량 눈금은 α_G^(−3/2)·mₚ, 주계열 수명은 대략 α²/(α_G·μ²)·ħ/(mₚc²)·μ⁴ 꼴로 정해집니다 (카·리스 1979).','Dimensionless strength: the mass ratio μ = mₚ/mₑ = 1836.15 and the gravitational coupling α_G = Gmₚ²/ħc ≈ 5.9×10⁻³⁹. The mass scale of stars is α_G^(−3/2)·mₚ, and main-sequence lifetimes follow from α, α_G and μ (Carr & Rees 1979).'),
  XL('물리적 역할: 원자핵은 전자보다 μ배 무거워 분자 속에서 거의 제자리에 있습니다(본–오펜하이머 근사). 영점 진동의 크기는 결합 길이의 약 (A·μ)^(−1/4)배라서 μ가 작아지면 원자핵이 흔들려 분자 모양과 결정이 흐트러집니다 (배로·티플러 1986; 테그마크 1998).','Physical role: nuclei are μ times heavier than electrons, so they barely move inside molecules (the Born–Oppenheimer approximation). Their zero-point motion is about (A·μ)^(−1/4) of a bond length, so a smaller μ makes nuclei jitter and blurs molecules and crystals (Barrow & Tipler 1986; Tegmark 1998).')],
  l:[['NIST CODATA · proton mass','https://physics.nist.gov/cgi-bin/cuu/Value?mp'],['Wikipedia · Proton-to-electron mass ratio','https://en.wikipedia.org/wiki/Proton-to-electron_mass_ratio']]},
 qd:{p:[XL('정의: 양성자 전하와 전자 전하의 크기 차이 δ = |q_p + q_e|/e. 실험 상한은 δ < 1×10⁻²¹ 수준입니다 (기체 중성 실험, Bressi 외 2011).','Definition: the difference in size between the proton and electron charges, δ = |q_p + q_e|/e. The experimental bound is δ < about 1×10⁻²¹ (gas-neutrality experiments, Bressi et al. 2011).'),
  XL('무차원 세기: 같은 물질 두 덩어리 사이의 전기 반발 대 중력 R = δ²·α/α_G = δ²/(8.1×10⁻³⁷). δ ≈ 9×10⁻¹⁹이면 두 힘이 같아집니다.','Dimensionless strength: the ratio of electric repulsion to gravity between two lumps of matter, R = δ²·α/α_G = δ²/(8.1×10⁻³⁷). The two forces are equal at δ ≈ 9×10⁻¹⁹.'),
  XL('물리적 역할: R ≥ 1이면 가스 구름이 스스로 뭉치지 못해 별이 생기지 않습니다. 리틀턴과 본디(1959)는 δ ≈ 2×10⁻¹⁸의 차이가 우주 팽창의 원인일 수 있다고 제안했지만, 이후 실험이 이를 배제했습니다.','Physical role: with R ≥ 1 gas clouds cannot pull themselves together and no stars form. Lyttleton and Bondi (1959) proposed that a difference of δ ≈ 2×10⁻¹⁸ might drive cosmic expansion, but later experiments ruled it out.')],
  l:[['Lyttleton & Bondi 1959 · Proc. R. Soc. A 252, 313','https://doi.org/10.1098/rspa.1959.0155'],['Bressi et al. 2011 · Phys. Rev. A 83, 052101','https://doi.org/10.1103/PhysRevA.83.052101']]}});
Object.assign(LINFO,{
 nsym:{p:[XL('정의: 베츠재커 질량 공식의 대칭 항 −a_A·(N−Z)²/A (a_A ≈ 23.7 MeV). 양성자와 중성자는 각자 따로 파울리 배타 원리를 따르므로, 한쪽이 많으면 남는 핵자가 더 높은 에너지 준위를 채워야 해 결합이 약해집니다.','Definition: the symmetry term −a_A·(N−Z)²/A of the Weizsäcker mass formula (a_A ≈ 23.7 MeV). Protons and neutrons obey the Pauli principle separately, so an excess of one kind must fill higher levels and the nucleus is less bound.'),
   XL('안정 계곡: 쿨롱 반발과 대칭 항이 겨루어 안정한 원자핵은 Z ≈ A/(2 + a_C·A^(2/3)/(2a_A))를 따릅니다. 가벼운 원자핵은 N ≈ Z, 납은 N/Z ≈ 1.54입니다.','Valley of stability: Coulomb repulsion and the symmetry term compete, so stable nuclei follow Z ≈ A/(2 + a_C·A^(2/3)/(2a_A)). Light nuclei have N ≈ Z; lead has N/Z ≈ 1.54.'),
   XL('물리적 역할: 중성자별의 반지름, 무거운 원소를 만드는 r-과정의 경로, 질소-14 같은 홀-홀 원자핵의 안정성이 이 값에 민감합니다.','Physical role: neutron-star radii, the r-process path that makes heavy elements and the stability of odd–odd nuclei such as nitrogen-14 are all sensitive to it.')],
   l:[['Wikipedia · Semi-empirical mass formula','https://en.wikipedia.org/wiki/Semi-empirical_mass_formula'],['Wikipedia · Valley of stability','https://en.wikipedia.org/wiki/Valley_of_stability']]},
 nr0:{p:[XL('정의: 원자핵 반지름 R = r₀·A^(1/3), r₀ ≈ 1.2 fm. 원자핵의 밀도가 핵자 수와 상관없이 거의 일정하다는 뜻입니다 (전자 산란 실험, 호프스태터 1956).','Definition: the nuclear radius R = r₀·A^(1/3), r₀ ≈ 1.2 fm, meaning nuclear density is almost the same for every nucleus (electron-scattering experiments, Hofstadter 1956).'),
   XL('쿨롱 항: 양성자끼리의 정전 에너지 a_C·Z(Z−1)/A^(1/3), a_C = (3/5)·e²/(4πε₀r₀) ≈ 0.71 MeV는 r₀에 반비례합니다.','Coulomb term: the electrostatic energy a_C·Z(Z−1)/A^(1/3), with a_C = (3/5)·e²/(4πε₀r₀) ≈ 0.71 MeV, scales as 1/r₀.'),
   XL('물리적 역할: 원자핵이 작을수록 무거운 원소가 일찍 분열·알파 붕괴하고(분열 기준 Z²/A ∝ a_S/a_C, 보어·휠러 1939), 별 속 핵융합의 쿨롱 장벽도 높아집니다.','Physical role: smaller nuclei make heavy elements fission and alpha-decay sooner (fissility Z²/A ∝ a_S/a_C, Bohr & Wheeler 1939) and raise the Coulomb barrier for fusion in stars.')],
   l:[['Wikipedia · Atomic nucleus','https://en.wikipedia.org/wiki/Atomic_nucleus'],['Bohr & Wheeler 1939 · The mechanism of nuclear fission','https://doi.org/10.1103/PhysRev.56.426']]},
 nsurf:{p:[XL('정의: 질량 공식의 표면 항 −a_S·A^(2/3) (a_S ≈ 17.8 MeV). 원자핵 겉면의 핵자는 이웃이 적어 덜 묶이므로, 물방울의 표면 장력과 같은 역할을 합니다.','Definition: the surface term −a_S·A^(2/3) of the mass formula (a_S ≈ 17.8 MeV). Surface nucleons have fewer neighbours and are less bound, like the surface tension of a droplet.'),
   XL('철 봉우리: 표면 항(작은 원자핵에 불리)과 쿨롱 항(큰 원자핵에 불리)이 균형을 이루는 곳에서 핵자당 결합 에너지가 가장 큽니다(실제로는 니켈-62·철-56, 8.8 MeV). 별의 핵융합은 여기서 멈춥니다.','Iron peak: binding per nucleon is greatest where the surface term (bad for small nuclei) balances the Coulomb term (bad for large ones), at nickel-62 and iron-56 (8.8 MeV). Fusion in stars stops there.'),
   XL('물리적 역할: 봉우리가 가벼워지면 별이 일찍 핵융합을 멈추고, 산소보다 가벼우면 산소가 만들어지지 않습니다.','Physical role: a lighter peak stops stellar fusion early; below oxygen, no oxygen is made.')],
   l:[['Wikipedia · Nuclear binding energy','https://en.wikipedia.org/wiki/Nuclear_binding_energy'],['Weizsäcker 1935 · Zur Theorie der Kernmassen','https://doi.org/10.1007/BF01337700']]},
 npair:{p:[XL('정의: 질량 공식의 짝짓기 항 ±a_P/√A (a_P ≈ 12 MeV). 짝수-짝수 원자핵은 그만큼 더 묶이고, 홀수-홀수 원자핵은 덜 묶입니다. 전자의 초전도처럼 핵자 두 개가 쿠퍼 쌍을 이루는 효과입니다(보어·모텔손·파인스 1958).','Definition: the pairing term ±a_P/√A of the mass formula (a_P ≈ 12 MeV): even–even nuclei are bound more, odd–odd ones less. It is nucleons forming Cooper pairs, as electrons do in superconductors (Bohr, Mottelson & Pines 1958).'),
   XL('질소-14: 안정한 홀-홀 원자핵은 중수소·리튬-6·붕소-10·질소-14뿐입니다. 질소-14는 탄소-14보다 156 keV 가벼워 안정하며, 이 여유가 짝짓기·대칭·쿨롱 항의 작은 차이로 정해집니다.','Nitrogen-14: the only stable odd–odd nuclei are deuterium, lithium-6, boron-10 and nitrogen-14. Nitrogen-14 is stable because it is 156 keV lighter than carbon-14, a margin set by small differences between the pairing, symmetry and Coulomb terms.'),
   XL('물리적 역할: 짝수 원소가 홀수 원소보다 흔한 우주의 원소 분포(오도–하킨스 규칙)도 이 효과에서 나옵니다.','Physical role: it also explains why even elements are more abundant than odd ones (the Oddo–Harkins rule).')],
   l:[['Wikipedia · Oddo–Harkins rule','https://en.wikipedia.org/wiki/Oddo%E2%80%93Harkins_rule'],['Wikipedia · Nitrogen-14','https://en.wikipedia.org/wiki/Isotopes_of_nitrogen']]},
 bhe:{p:[XL('정의: ⁴He 원자핵의 결합 에너지 28.296 MeV. 핵자당 7.07 MeV로, 이웃한 가벼운 원자핵보다 유난히 단단합니다(이중 마법수).','Definition: the binding energy of the ⁴He nucleus, 28.296 MeV, or 7.07 MeV per nucleon, unusually tight compared with its light neighbours (doubly magic).'),
   XL('수소 연소: 4p → ⁴He + 2e⁺ + 2ν 에서 Q = B(⁴He) − 2Δm_np + 2mₑ ≈ 26.73 MeV를 얻습니다. 이것이 질량의 0.7%가 에너지로 바뀌는 별의 연료 효율 ε입니다.','Hydrogen burning: 4p → ⁴He + 2e⁺ + 2ν releases Q = B(⁴He) − 2Δm_np + 2mₑ ≈ 26.73 MeV, the 0.7% mass-to-energy efficiency ε of stellar fuel.'),
   XL('물리적 역할: Q가 크면 같은 연료로 더 오래 빛나 별의 수명이 늘고, 작으면 줄어듭니다.','Physical role: a larger Q lets stars shine longer on the same fuel; a smaller one shortens their lives.')],
   l:[['Wikipedia · Helium-4','https://en.wikipedia.org/wiki/Helium-4'],['Wikipedia · Proton–proton chain','https://en.wikipedia.org/wiki/Proton%E2%80%93proton_chain']]},
 be8:{p:[XL('정의: ⁸Be의 바닥 상태는 두 ⁴He보다 91.84 keV 높아 약 8×10⁻¹⁷초 만에 붕괴합니다.','Definition: the ground state of ⁸Be lies 91.84 keV above two ⁴He nuclei and decays in about 8×10⁻¹⁷ s.'),
   XL('삼중 알파 과정: 별 중심(약 10⁸ K)에서는 잠깐 생긴 ⁸Be가 10⁹개 중 하나꼴로 존재하고, 여기에 세 번째 헬륨이 호일 공명으로 붙어 탄소-12가 됩니다(살피터 1952, 호일 1954).','Triple-alpha process: in a stellar core (~10⁸ K) about one ⁸Be per 10⁹ helium nuclei exists at any moment, and a third helium joins it through the Hoyle resonance to make carbon-12 (Salpeter 1952, Hoyle 1954).'),
   XL('물리적 역할: ⁸Be가 안정한 우주에서는 헬륨이 낮은 온도에서 차근차근 탄소가 되므로 호일 공명의 미세 조정이 필요 없다는 계산이 있습니다(애덤스·그로스 2017).','Physical role: in a universe with stable ⁸Be, helium turns into carbon step by step at lower temperatures, so the Hoyle-resonance fine-tuning is not needed (Adams & Grohs 2017).')],
   l:[['Wikipedia · Beryllium-8','https://en.wikipedia.org/wiki/Beryllium-8'],['Wikipedia · Triple-alpha process','https://en.wikipedia.org/wiki/Triple-alpha_process']]},
 co:{p:[XL('정의: 헬륨 연소 중 ¹²C + ⁴He → ¹⁶O + γ 반응의 열핵 반응률. 별 속 에너지(약 300 keV)에서는 너무 느려 직접 잴 수 없어, 높은 에너지 측정에서 외삽합니다.','Definition: the thermonuclear rate of ¹²C + ⁴He → ¹⁶O + γ during helium burning. At stellar energies (~300 keV) it is too slow to measure directly and is extrapolated from higher energies.'),
   XL('세기: 지금 값에서 헬륨 연소가 끝난 별 중심의 탄소 : 산소 비는 대략 0.6 : 1입니다. 파울러(1983 노벨상 강연)는 이를 핵천체물리학에서 가장 중요한 반응으로 꼽았습니다.','Strength: with today\'s value, a star\'s core ends helium burning with carbon : oxygen of roughly 0.6 : 1. Fowler (1983 Nobel lecture) called it the most important reaction in nuclear astrophysics.'),
   XL('물리적 역할: 이 비율이 백색왜성의 조성, 무거운 별의 진화와 블랙홀 질량, 그리고 행성의 탄소·물의 양을 정합니다.','Physical role: the ratio sets the make-up of white dwarfs, the evolution of massive stars and black-hole masses, and the amounts of carbon and water on planets.')],
   l:[['Wikipedia · Alpha process','https://en.wikipedia.org/wiki/Alpha_process'],['Wikipedia · Helium burning (triple-alpha)','https://en.wikipedia.org/wiki/Triple-alpha_process']]},
 eg:{p:[XL('정의: 파울리 배타 원리(1925)에 따라 페르미온인 전자는 한 양자 상태에 하나만 들어갑니다. 스핀 1/2은 위·아래 두 상태를 주므로 한 궤도에 2개, n번째 껍질에 2n²개가 들어갑니다.','Definition: by the Pauli exclusion principle (1925), electrons, being fermions, occupy one quantum state each. Spin 1/2 gives two states, so two electrons per orbital and 2n² in the n-th shell.'),
   XL('물질의 안정성: 다이슨·레나드(1967)와 리브·서링(1975)은 이 원리 덕분에 물질이 무너지지 않고 부피가 원자 수에 비례함을 증명했습니다. 전자가 보손이었다면 물질은 붕괴합니다.','Stability of matter: Dyson & Lenard (1967) and Lieb & Thirring (1975) proved that thanks to this principle matter does not collapse and its volume grows with the number of atoms. Bosonic electrons would make matter collapse.'),
   XL('물리적 역할: 껍질 정원이 주기율표(비활성 기체 2, 10, 18, …)와 원자가 결합 수를 정하고, 백색왜성·중성자별을 버티는 축퇴압도 같은 원리에서 나옵니다.','Physical role: shell capacities set the periodic table (noble gases at 2, 10, 18, …) and how many bonds atoms make, and the degeneracy pressure holding up white dwarfs and neutron stars comes from the same principle.')],
   l:[['Wikipedia · Pauli exclusion principle','https://en.wikipedia.org/wiki/Pauli_exclusion_principle'],['Dyson & Lenard 1967 · Stability of matter I','https://doi.org/10.1063/1.1705209']]}});
/* i 창 맨 아래 '관련 논문': 항목마다 그 법칙을 다루는 논문(가능하면 arXiv) 1편 이상 */
const AX=(t,id)=>[t+' (arXiv:'+id+')','https://arxiv.org/abs/'+id];
const PAPERS=(()=>{const U=AX('Uzan 2003 · The fundamental constants and their variation · Rev. Mod. Phys. 75, 403','hep-ph/0205340'),
 BN=AX('Barnes 2012 · The fine-tuning of the universe for intelligent life · Publ. Astron. Soc. Aust. 29, 529','1112.4647'),
 AD19=AX('Adams 2019 · The degree of fine-tuning in our universe — and others · Phys. Rep. 807, 1','1902.03928'),
 P6=AX('Planck Collaboration 2020 · Planck 2018 results VI: cosmological parameters · A&A 641, A6','1807.06209'),
 P10=AX('Planck Collaboration 2020 · Planck 2018 results X: constraints on inflation · A&A 641, A10','1807.06211'),
 CY=AX('Cyburt et al. 2016 · Big bang nucleosynthesis: present status · Rev. Mod. Phys. 88, 015004','1505.01076'),
 AD08=AX('Adams 2008 · Stars in other universes: stellar structure with different fundamental constants · JCAP 08, 010','0807.3697'),
 AD16=AX('Adams 2016 · Constraints on alternate universes: stars and habitable planets with different fundamental constants · JCAP 02, 042','1511.06958'),
 HO=AX('Hogan 2000 · Why the universe is just so · Rev. Mod. Phys. 72, 1149','astro-ph/9909295'),
 EP=AX('Epelbaum et al. 2013 · Viability of carbon-based life as a function of the light quark mass · Phys. Rev. Lett. 110, 112502','1212.4181'),
 OB=AX('Oberhummer, Csótó & Schlattl 2000 · Stellar production rates of carbon and its abundance in the universe · Science 289, 88','astro-ph/0007178'),
 AG=AX('Adams & Grohs 2017 · Stellar helium burning in other universes: a solution to the triple alpha fine-tuning problem · Astropart. Phys. 87, 40','1608.04690'),
 MM=AX('MacDonald & Mullan 2009 · Big bang nucleosynthesis: the strong nuclear force meets the weak anthropic principle · Phys. Rev. D 80, 043507','0904.1807'),
 FR=AX('Möller et al. 2016 · Nuclear ground-state masses and deformations: FRDM(2012) · At. Data Nucl. Data Tables 109, 1','1508.06294'),
 LA=AX('Lattimer 2012 · The nuclear equation of state and neutron star masses · Annu. Rev. Nucl. Part. Sci. 62, 485','1305.3510'),
 PX=AX('PREX Collaboration 2021 · Accurate determination of the neutron skin thickness of ²⁰⁸Pb through parity violation in electron scattering · Phys. Rev. Lett. 126, 172502','2102.10767'),
 DH=AX('Dean & Hjorth-Jensen 2003 · Pairing in nuclear systems: from neutron stars to finite nuclei · Rev. Mod. Phys. 75, 607','nucl-th/0210033'),
 WC=AX('Westby & Conselice 2020 · The astrobiological Copernican weak and strong limits for intelligent life · ApJ 896, 58','2004.03968'),
 PZ=AX('Prantzos 2013 · A joint analysis of the Drake equation and the Fermi paradox · Int. J. Astrobiol. 12, 246','1301.6411'),
 HN=AX('Hanson et al. 2021 · If loud aliens explain human earliness, quiet aliens are also rare · ApJ 922, 182','2102.01522'),
 PE=AX('Petigura, Howard & Marcy 2013 · Prevalence of Earth-size planets orbiting Sun-like stars · PNAS 110, 19273','1311.6806'),
 BR=AX('Bryson et al. 2021 · The occurrence of rocky habitable-zone planets around Solar-like stars from Kepler data · AJ 161, 36','2010.14812'),
 FS=AX('Fressin et al. 2013 · The false positive rate of Kepler and the occurrence of planets · ApJ 766, 81','1301.0842'),
 CA=AX('Cassan et al. 2012 · One or more bound planets per Milky Way star from microlensing observations · Nature 481, 167','1202.0903'),
 KE=AX('Kennicutt & Evans 2012 · Star formation in the Milky Way and nearby galaxies · ARA&A 50, 531','1204.3552'),
 CK=AX('Carr, Kohri, Sendouda & Yokoyama 2021 · Constraints on primordial black holes · Rep. Prog. Phys. 84, 116902','2002.12778'),
 G17=AX('LIGO & Virgo 2017 · GW170817: observation of gravitational waves from a binary neutron star inspiral · Phys. Rev. Lett. 119, 161101','1710.05832'),
 OF=AX('Özel & Freire 2016 · Masses, radii, and the equation of state of neutron stars · ARA&A 54, 401','1603.02698'),
 RV=AX('Rovelli & Vidotto 2014 · Planck stars · Int. J. Mod. Phys. D 23, 1442026','1401.6562'),
 HR=AX('Haggard & Rovelli 2015 · Quantum-gravity effects outside the horizon spark black to white hole tunneling · Phys. Rev. D 92, 104020','1407.0989'),
 PG=AX('Page 2005 · Hawking radiation and black hole thermodynamics · New J. Phys. 7, 203','hep-th/0409024');
return {G:[U,BN,AD19],
 dm:[AX('Bertone, Hooper & Silk 2005 · Particle dark matter: evidence, candidates and constraints · Phys. Rep. 405, 279','hep-ph/0404175'),P6],
 bary:[P6,CY],
 de:[AX('Riess et al. 1998 · Observational evidence from supernovae for an accelerating universe · AJ 116, 1009','astro-ph/9805201'),AX('Perlmutter et al. 1999 · Measurements of Ω and Λ from 42 high-redshift supernovae · ApJ 517, 565','astro-ph/9812133'),P6],
 w:[AX('Caldwell, Kamionkowski & Weinberg 2003 · Phantom energy and cosmic doomsday · Phys. Rev. Lett. 91, 071301','astro-ph/0302506'),P6],
 k:[P6,BN],
 Q:[AX('Tegmark & Rees 1998 · Why is the CMB fluctuation level 10⁻⁵? · ApJ 499, 526','astro-ph/9709058'),P10,AD19],
 fus:[AD08,AD16],
 alpha:[U,AX('Webb et al. 2011 · Indications of a spatial variation of the fine structure constant · Phys. Rev. Lett. 107, 191101','1008.3907'),BN],
 rad:[P6,CY],
 mnu:[AX('Lesgourgues & Pastor 2006 · Massive neutrinos and cosmology · Phys. Rep. 429, 307','astro-ph/0603494'),P6],
 weak:[AX('Harnik, Kribs & Perez 2006 · A universe without weak interactions · Phys. Rev. D 74, 035006','hep-ph/0604027'),AX('Grohs, Howe & Adams 2018 · Universes without the weak force: astrophysical processes with stable neutrons · Phys. Rev. D 97, 043003','1801.06081')],
 strong:[EP,MM,AD19],
 me:[HO,BN,AD19],
 pdLog:[AX('Adams & Laughlin 1997 · A dying universe · Rev. Mod. Phys. 69, 337','astro-ph/9701131'),AX('Nath & Fileviez Pérez 2007 · Proton stability in grand unified theories, in strings and in branes · Phys. Rep. 441, 191','hep-ph/0601023')],
 dnp:[AX('Borsanyi et al. 2015 · Ab initio calculation of the neutron–proton mass difference · Science 347, 1452','1406.4088'),HO,CY],
 hoyle:[OB,EP,AG],
 ns:[P10,P6],
 mwdm:[AX('Iršič et al. 2017 · New constraints on the free-streaming of warm dark matter · Phys. Rev. D 96, 023522','1702.01764'),AX('Viel et al. 2013 · Warm dark matter as a solution to the small scale crisis: new constraints from high redshift Lyman-α forest data · Phys. Rev. D 88, 043502','1306.2314')],
 pbh:[AX('Carr & Kühnel 2020 · Primordial black holes as dark matter · Annu. Rev. Nucl. Part. Sci. 70, 355','2006.02838'),CK],
 gw:[AX('LIGO & Virgo 2016 · Observation of gravitational waves from a binary black hole merger · Phys. Rev. Lett. 116, 061102','1602.03837'),G17,AX('NANOGrav 2023 · The NANOGrav 15-year data set: evidence for a gravitational-wave background · ApJL 951, L8','2306.16213')],
 hawk:[PG,CK],
 dR:[AX('Licquia & Newman 2015 · Improved estimates of the Milky Way\'s stellar mass and star formation rate · ApJ 806, 96','1407.1078'),AX('Chomiuk & Povich 2011 · Toward a unification of star formation rate determinations in the Milky Way and other galaxies · AJ 142, 197','1110.4105'),KE],
 dfp:[CA,FS],
 dne:[PE,BR],
 dfl:[AX('Spiegel & Turner 2012 · Bayesian analysis of the astrobiological implications of life\'s early emergence on Earth · PNAS 109, 395','1107.3835'),AX('Lineweaver & Davis 2002 · Does the rapid appearance of life on Earth suggest that life is common in the universe? · Astrobiology 2, 293','astro-ph/0205014')],
 dfi:[WC,PZ],
 dfc:[WC,PZ],
 dL:[WC,PZ,HN],
 hs:[HN,WC],
 zc:[AX('Johnson & Li 2012 · The first planets: the critical metallicity for planet formation · ApJ 751, 81','1203.4817'),FS],
 dec:[WC,PZ],
 wh:[HR,RV,AX('Barrau & Rovelli 2014 · Planck star phenomenology · Phys. Lett. B 739, 405','1404.5821')],
 wm:[AX('González-Díaz 2004 · Achronal cosmic future · Phys. Rev. Lett. 93, 071301','astro-ph/0404045'),AX('Visser, Kar & Dadhich 2003 · Traversable wormholes with arbitrarily small energy condition violations · Phys. Rev. Lett. 90, 201102','gr-qc/0301003')],
 mp:[AD19,HO,BN],
 qd:[AX('Bressi et al. 2011 · Testing the neutrality of matter by acoustic means in a spherical resonator · Phys. Rev. A 83, 052101','1102.2766'),AX('Caprini & Ferreira 2005 · Constraints on the electrical charge asymmetry of the universe · JCAP 02, 006','hep-ph/0310066')],
 nsym:[FR,LA,PX],
 nr0:[FR,PX],
 nsurf:[FR,LA],
 npair:[DH,FR],
 bhe:[AD19,MM,CY],
 be8:[AG,OB,EP],
 co:[AX('deBoer et al. 2017 · The ¹²C(α,γ)¹⁶O reaction and its implications for stellar helium burning · Rev. Mod. Phys. 89, 035007','1709.03144'),AX('Farmer et al. 2020 · Constraints from gravitational-wave detections of binary black hole mergers on the ¹²C(α,γ)¹⁶O rate · ApJL 902, L36','2006.06678'),AG],
 eg:[AX('Lieb 2003 · The stability of matter and quantum electrodynamics · Milan J. Math. 71, 199','math-ph/0209034'),AD19],
 imf:[AX('Kroupa 2001 · On the variation of the initial mass function · MNRAS 322, 231','astro-ph/0009005'),AX('Chabrier 2003 · Galactic stellar and substellar initial mass function · PASP 115, 763','astro-ph/0304382')],
 tov:[AX('Rezzolla, Most & Weih 2018 · Using gravitational-wave observations and quasi-universal relations to constrain the maximum mass of neutron stars · ApJL 852, L25','1711.00314'),OF,G17],
 cs:[AX('Planck Collaboration 2014 · Planck 2013 results XXV: searches for cosmic strings and other topological defects · A&A 571, A25','1303.5085'),AX('Hindmarsh & Kibble 1995 · Cosmic strings · Rep. Prog. Phys. 58, 477','hep-ph/9411342')],
 qs:[AX('Weber 2005 · Strange quark matter and compact stars · Prog. Part. Nucl. Phys. 54, 193','astro-ph/0407155'),OF]};})();
/* ── i 창 '이 시뮬레이션에서는': 법칙이 엔진 안에서 쓰이는 방식 + 값별로 기존 우주와 비교한 표 (모든 수치는 엔진과 같은 함수로 계산) ── */
const SX_BASE=()=>Object.assign({},LAW_DEF,DRAKE_DEF);
function sxCtx(L){const o={L,_:{}};const g=(k,f)=>o._[k]!==undefined?o._[k]:(o._[k]=f());
  Object.defineProperties(o,{C:{get:()=>g('C',()=>buildCosmo(L))},K:{get:()=>g('K',()=>starK(L))},M:{get:()=>g('M',()=>microK(L))},Gm:{get:()=>g('Gm',()=>gmOf(L))},D:{get:()=>g('D',()=>drakeEff(L))}});return o;}
const sxY=y=>!isFinite(y)?XL('영원','forever'):fmtYears(y);
function sxFirstGal(c){if(c.M.fSF<=0)return XL('<b class="bad">생기지 않음</b>','<b class="bad">none</b>');const tf=firstGalT(c.L,c.C);
  return tf!=null&&tf<c.C.tFinal?fmtGyr(tf):XL('<b class="bad">거의 없음</b>','<b class="bad">almost none</b>');}
function sxSunT(c){const K=c.K,Gm=c.Gm;return K.nofus?-1:Gm<0.08?-2:tLife(Gm)*K.TK*1e9;}
function sxCiv(c){if(c.K.nofus)return 0;const D=c.D,F=drakeF(D),X=(D.dfl/DRAKE_DEF.dfl)*(D.dfi/DRAKE_DEF.dfi)*(D.dfc/DRAKE_DEF.dfc);return Math.min(CIV_N*F*(1+Math.min(1,Math.max(0,(X-1)*0.3))*1.3),CIV_MAX);}
function sxHs(L,W){const nh=Math.round(L.hs||4),fiD=clamp(L.dfi,1e-15,0.999),kq=LIFE_P(L)[1]/fiD;let x0=1e-6,x1=1e6;for(let i=0;i<120;i++){const m=Math.sqrt(x0*x1);if(erlCdfU(nh,m)<fiD)x0=m;else x1=m;}const a=5/Math.sqrt(x0*x1);return Math.min(1,kq*erlCdfU(nh,W/a));}
/* 지표: [한국어 이름, 영어 이름, (ctx, 기본 ctx) → HTML] */
const SXM={
  fate:[ '우주의 운명','Fate',c=>{const C=c.C;return C.crunch?XL('빅 크런치 ','Big Crunch ')+fmtGyr(C.crunch):C.rip?XL('빅 립 ','Big Rip ')+fmtGyr(C.rip):XL('빅 프리즈','Big Freeze');}],
  life:[ '우주 수명','Lifetime',c=>{const C=c.C,t=C.crunch||C.rip;return t?fmtGyr(t):sci(C.tFinal*1e9,1)+XL('년',' yr');}],
  T0:[ '지금 온도(2.7 K) 도달','Reaches 2.7 K',c=>c.C.T0?fmtGyr(c.C.T0):XL('도달 못 함','never')],
  tEq:[ '물질이 뭉치기 시작','Matter–radiation equality',c=>c.C.tEq?fmtYears(c.C.tEq*1e9):XL('없음','never')],
  gal:[ '첫 은하','First galaxies',c=>sxFirstGal(c)],
  galThr:[ '은하가 되기 위한 최소 덩어리','Smallest galaxy halo',(c,b)=>{const L=c.L;return xr(Math.pow(L.G,-1.5)*Math.pow(L.alpha,3)*Math.pow(L.me||1,1.5)*Math.pow(L.mp||1,-1.5));}],
  tdep:[ '은하가 별 만드는 속도','Gas use rate',c=>xr(Math.sqrt(c.L.G))],
  rstar:[ '우리은하급 별 형성률 R*','Star formation R*',c=>{try{return sci(rStarAuto(c.L,c.C),3)+XL('개/년',' /yr');}catch(e){return'–';}}],
  small9:[ '왜소은하(10⁹ M☉) 성장','Dwarf (10⁹ M☉) growth',c=>xr(smallF(1e9,c.L)*nuSupp(1e9,c.C,c.L))],
  small12:[ '우리은하급(10¹² M☉) 성장','MW-size (10¹² M☉) growth',c=>xr(smallF(1e12,c.L)*nuSupp(1e12,c.C,c.L))],
  fnu:[ '중성미자 물질 비율','Neutrino share of matter',c=>(c.C.fnu*100).toFixed(2)+'%'],
  mfs:[ '중성미자가 지우는 덩어리 크기','Free-streaming mass',c=>fmtMass(2.9e18/Math.pow(Math.max(c.L.mnu,0.01),2))],
  mhm:[ '잘 안 자라는 덩어리','Suppressed halos (half-mode)',c=>!c.L.dmOn?'–':c.L.mwdm>=1000?XL('없음 (차가운 암흑물질)','none (cold dark matter)'):1?XL('','< ')+fmtMass(wdmMhm(c.L))+XL(' 이하',''):'–'],
  pbhf:[ '원시 블랙홀 비율','PBH fraction',c=>pct(pbhEff(c.L))],
  Yp:[ '빅뱅 직후 수소·헬륨','Big Bang nucleosynthesis',c=>{const K=c.K;return K.nofus==='deut'?XL('<b class="bad">헬륨 0 (중수소 없음)</b>','<b class="bad">no helium (no deuterium)</b>'):XL('수소 ','H ')+(K.X*100).toFixed(1)+XL('% · 헬륨 ','% · He ')+(K.Yp*100).toFixed(1)+'%';}],
  fusion:[ '별이 빛날 수 있나','Hydrogen burning',c=>{const K=c.K;return K.nofus==='deut'?XL('<b class="bad">불가 (중수소 결합 안 됨)</b>','<b class="bad">impossible (no bound deuteron)</b>'):K.nofus==='dnp'?XL('<b class="bad">불가 (중수소 붕괴)</b>','<b class="bad">impossible (deuteron decays)</b>'):K.nofus==='ecap'?XL('<b class="bad">불가 (수소가 전자 포획)</b>','<b class="bad">impossible (hydrogen captures electrons)</b>'):K.pepOnly?XL('pep 반응만 (느림)','pep only (slow)'):XL('정상 (pp 연쇄)','normal (pp chain)');}],
  sunT:[ '태양 질량 별 수명','1 M☉ star lifetime',c=>{const t=sxSunT(c);return t===-1?XL('<b class="bad">핵융합 못 함</b>','<b class="bad">no fusion</b>'):t===-2?XL('갈색왜성 (점화 못 함)','brown dwarf (never ignites)'):sxY(t);}],
  sunL:[ '태양 질량 별 밝기','1 M☉ star luminosity',c=>{const K=c.K;return K.nofus?XL('핵융합 없음','no fusion'):c.Gm<0.08?XL('갈색왜성','brown dwarf'):xr(Lms(Math.max(c.Gm,0.08))*K.LK);}],
  stScale:[ '모든 별의 수명 배율','Stellar lifetime scale',c=>c.K.nofus?XL('핵융합 없음','no fusion'):xr(c.K.TK*Math.pow(c.L.G,-3.75))],
  chand:[ '백색왜성 최대 무게','Chandrasekhar limit',c=>sci(1.4/c.Gm,3)+' M☉'],
  pf:[ '초신성 폭발 실패','Failed supernovae',c=>c.K.nofus?XL('초신성 없음','no supernovae'):pct(c.K.pf)],
  fCO:[ '탄소·산소 생산','Carbon & oxygen yield',c=>c.K.nofus?'0':xr(c.K.fCO)],
  metal:[ '무거운 원소 생산','Heavy-element yield',c=>{const K=c.K;return K.nofus?'0':xr(imfR(c.L)*(1-0.95*K.pf)*(0.4+0.6*K.fCO));}],
  water:[ '물이 액체인 온도','Liquid-water range',c=>{const R=c.K.Ry;return Math.round(273*R)+'~'+Math.round(373*R)+' K';}],
  hz:[ '생명 가능 지대 거리','Habitable-zone distance',c=>xr(1/(c.K.Ry*c.K.Ry))],
  fH:[ '생명 탄생 확률 (물리 요인)','Chance of life (physics)',c=>xr(c.K.hx*c.K.fCO*c.K.fCh)],
  civ:[ '문명 탄생 수 (근사 · 기본 약 11)','Civilizations born (approx. · default ~11)',c=>{const n=sxCiv(c);return n<0.5?XL('거의 0 (','~0 (')+sci(n,1)+')':XL('약 ','~')+Math.round(n)+XL('개','');}],
  drakeN:[ '드레이크 N','Drake N',c=>{const D=c.D,N=D.dR*D.dfp*D.dne*D.dfl*D.dfi*D.dfc*D.dL;return N>=1?sci(N,3):N.toPrecision(2);}],
  bhEvap:[ '태양 질량 블랙홀 증발','1 M☉ black hole evaporates',c=>c.L.hawk?sci(1.16e67*c.L.G*c.L.G,2)+XL('년',' yr'):XL('안 함','never')],
  bhEvapG:[ '은하 중심 블랙홀(4×10⁶ M☉) 증발','4×10⁶ M☉ black hole evaporates',c=>c.L.hawk?sci(1.16e67*Math.pow(4e6,3)*c.L.G*c.L.G,2)+XL('년',' yr'):XL('안 함','never')],
  rs:[ '태양 질량 블랙홀 크기','1 M☉ black-hole radius',c=>(2.95*c.L.G).toPrecision(3)+' km'],
  wdR:[ '백색왜성 반지름','White-dwarf radius',c=>xr(1/(c.L.G*(c.L.me||1)))],
  Zmax:[ '가장 무거운 안정 원소','Heaviest stable element',c=>{const M=c.M;return 'Z ≈ '+Math.round(M.Zmax)+(M.fZ<1?XL(' <b class="bad">(산소까지 불안정)</b>',' <b class="bad">(unstable up to O)</b>'):'');}],
  Apk:[ '별 핵융합이 멈추는 원소 (철 자리)','Most bound nucleus (iron peak)',c=>'A ≈ '+c.M.Apk],
  mu:[ '양성자/전자 무게비 μ','μ = mₚ/mₑ',c=>c.M.mu.toPrecision(4)+(c.M.fMu<1?XL(' → 분자 ×',' → molecules ×')+c.M.fMu.toFixed(2):'')],
  qHe:[ '수소→헬륨 융합 에너지','⁴He fusion energy',c=>c.M.qHe.toFixed(2)+' MeV ('+xr(c.M.qHe/QHE0)+')'],
  be8:[ '베릴륨-8','Beryllium-8',c=>{const M=c.M;return M.be8b?XL('안정 → 탄소 2단계 생산','stable → two-step carbon'):M.fBe<1?XL('탄소 ×','carbon ×')+(M.fBe>=0.01?M.fBe.toFixed(2):sci(M.fBe,1)):XL('불안정 (기본)','unstable (default)');}],
  dN:[ '질소가 안정한가 (여유)','N-14 stability margin',c=>{const M=c.M;return (M.dN*1000).toFixed(0)+' keV'+(M.fN<1?XL(' <b class="bad">→ 붕괴, 생명 ×0.3</b>',' <b class="bad">→ decays, life ×0.3</b>'):'');}],
  shell:[ '전자 자리 수 (1·2·3층)','Shell capacity (n=1,2,3)',c=>{const g=c.M.eg;return g+', '+4*g+', '+9*g+XL(' · 화학 ×',' · chemistry ×')+c.M.fEg;}],
  cO:[ '탄소 : 산소 비율','C/O after He burning',c=>c.M.cO.toFixed(2)+XL(' · 생명 ×',' · life ×')+c.M.fCOr.toFixed(2)],
  qdR:[ '밀어내는 힘 ÷ 중력','Repulsion / gravity',c=>c.L.qdOn?sci(c.M.qdR,2):'0'],
  fSF:[ '별 형성','Star formation',c=>pct(c.M.fSF)+(c.M.fGas<1?XL(' · 가스 유입 ',' · gas inflow ')+pct(c.M.fGas):'')],
  pdT:[ '양성자 수명','Proton lifetime',c=>c.L.pdOn?'10^'+(+c.L.pdLog).toFixed(1)+XL('년',' yr'):XL('영원 (붕괴 안 함)','stable')],
  pdEnd:[ '죽은 별까지 사라짐','Dead stars gone',c=>c.L.pdOn?sci(8*Math.pow(10,c.L.pdLog),2)+XL('년',' yr'):XL('안 사라짐','never')],
  imfHi:[ '8 M☉ 이상 별의 질량 몫','Mass in stars >8 M☉',c=>(imfHi(c.L.imf!=null?c.L.imf:IMF0)*100).toFixed(1)+'%'],
  imfR:[ '초신성·금속·되먹임','Supernovae, metals, feedback',c=>xr(imfR(c.L))],
  tovF:[ '갓 생긴 중성자별이 바로 블랙홀','Newborn NS → BH',c=>pct(clamp((1.9-(c.L.tov||2.3))/0.65,0,1))],
  csEta:[ '끈의 에너지 η','Symmetry-breaking scale η',c=>c.L.csOn?sci(Math.sqrt(c.L.cs)*1.22e19,2)+' GeV':'–'],
  csLens:[ '은하 이중 상 간격','Double-image split',c=>c.L.csOn?fmtArc(4*Math.PI*c.L.cs*206265):'–'],
  csLoop:[ '끈 고리 수명 (생긴 시각 대비)','Loop lifetime (α=0.01, × birth time)',c=>c.L.csOn?(c.L.gw?xr(0.01/(50*c.L.cs)):XL('영원','forever')):'–'],
  csWake:[ '끈 지나간 자리에 별 탄생','Wakes trigger first stars',c=>c.L.csOn?(c.L.cs>=1e-7?XL('예','yes'):XL('아니요 (너무 약함)','no (too weak)')):'–'],
  qsF:[ '쿼크별로 바뀌는 중성자별','NS → quark stars',c=>c.L.qsOn?pct(c.L.qs):'0'],
  whBH:[ '은하 중심 블랙홀 반등','Central BH bounce',c=>c.L.whOn?fmtYears(whBounceT(4e6,c.L)*1e9):'–'],
  whSt:[ '10 M☉ 블랙홀 반등','10 M☉ BH bounce',c=>c.L.whOn?fmtYears(whBounceT(10,c.L)*1e9):'–'],
  whN:[ '원시 화이트홀 분출','Primordial white holes',c=>c.L.whOn?Math.round(c.L.wh)+XL('개 (1.5억~600억 년)',' (0.15–60 Gyr)'):'0'],
  wmN:[ '웜홀','Wormholes',c=>c.L.wmOn?Math.round(c.L.wm)+XL('쌍',' pairs'):'0'],
  decP:[ '나이 10배마다 퇴보기 시작 확률','Decline chance per 10× age',c=>c.L.decOn===false?'0':pct(1-Math.exp(-1.2*(c.L.decR||0)))],
  decD:[ '퇴보기 깊이','Decline depth',c=>c.L.decOn===false?'–':Math.round(Math.min(95,12*(c.L.decD||1)))+'~'+Math.round(Math.min(95,62*(c.L.decD||1)))+'%'],
  hs5:[ '지적 생명 확률 · 태양형 별','Intelligence · Sun-like star',c=>pct(sxHs(c.L,5))],
  hs15:[ '· 1.3 M☉ 별','· 1.3 M☉ star',c=>pct(sxHs(c.L,1.8))],
  hs30:[ '· 0.5 M☉ 별','· 0.5 M☉ star',c=>pct(sxHs(c.L,68))],
  zc1:[ '1 AU 지구형 행성 최소 금속량','Min. metallicity at 1 AU',c=>XL('태양의 ','')+pct(Math.pow(10,c.L.zc!=null?c.L.zc:-1.5))+XL('',' of solar')],
  zcF:[ '행성계 확률 보정','Planet-system factor',c=>xr(c.D._fZ)],
  pHz:[ '생명 가능 지대 행성 1개 이상','≥1 habitable-zone planet',c=>pct(1-Math.exp(-HZ_LAM(c.L)))],
  q0:[ '행성마다 생명','Life per planet',c=>pct(LIFE_P(c.D)[0])],
  q1:[ '생명 → 지적 생명','Life → intelligence',c=>pct(LIFE_P(c.D)[1])],
  q2:[ '지적 생명 → 기술 문명','Intelligence → technology',c=>pct(LIFE_P(c.D)[2])],
  gwB:[ '쌍성의 합병','Binary mergers',c=>c.L.gw?XL('간격⁴에 비례하는 시간 뒤 (가까운 쌍만)','after a time ∝ separation⁴ (close pairs only)'):XL('<b class="bad">없음 (영원히 공전)</b>','<b class="bad">none (orbit forever)</b>')],
  gwS:[ '초대질량 블랙홀 쌍','Supermassive pairs',c=>c.L.gw?XL('은하 병합 1~10억 년 뒤 합병','merge 0.1–1 Gyr after galaxy merger'):XL('영원히 쌍으로 남음','stay paired forever')],
  gwK:[ '킬로노바 (금·백금 공급)','Kilonovae (gold, platinum)',c=>c.L.gw?XL('있음','yes'):XL('<b class="bad">없음</b>','<b class="bad">none</b>')],
  dLf:[ '문명 수명 배율','Civilization lifetime',c=>xr(c.L.dL/DRAKE_DEF.dL)]
};
/* 표 한 줄 = 어떤 값으로 바꾼 우주. 값 목록이 없으면 정상 범위 양 끝과 레버 양 끝을 씀 */
function sxDesc(k){if(k==='dec')return{k:'decR',sw:'decOn',min:1e-3,max:100,fmt:v=>XL('빈도 ×','rate ×')+sci(v,2)};return LAWS.find(d=>(d.k||d.sw)===k)||DRAKES.find(d=>d.k===k)||CIVF.find(d=>d.k===k)||DECS.find(d=>d.k===k);}
function sxVal(d,v){if(typeof v==='object')return v;const o={};if(d.k)o[d.k]=v;if(d.sw)o[d.sw]=true;return o;}
function sxLabel(d,k,o){if(o.lab)return o.lab;if(d.sw&&!d.k)return o[d.sw]?XL('켬','on'):XL('끔','off');if(d.k&&o[d.k]!=null&&d.fmt)return d.fmt(o[d.k]).split(' (')[0].split(' · ')[0];return '';}
function simxHtml(k){const S=SIMX[k];if(!S)return'';const d=sxDesc(k)||{};
  const base=SX_BASE(),b0=sxCtx(base),rowsL=[[XL('기본 (지금 우리 우주)','Default (our universe)'),b0,true]];
  for(const v of S.v||[]){const o=sxVal(d,v),L=Object.assign(SX_BASE(),o);delete L.lab;rowsL.push([sxLabel(d,k,o),sxCtx(L),false]);}
  let cur=null;try{cur=typeof pendingLaw!=='undefined'&&pendingLaw?pendingLaw:curL();}catch(e){cur=null;}
  if(cur){const L=Object.assign(SX_BASE(),cur),diff=Object.keys(base).some(x=>x!=='dR'&&L[x]!==base[x]);if(diff)rowsL.push([XL('지금 설정한 우주','Your current settings'),sxCtx(L),false,true]);}
  const ms=S.m.filter(m=>SXM[m]);let tb='';
  try{tb='<div class="sxW"><table class="sxT"><thead><tr><th>'+XL('설정','Setting')+'</th>'+ms.map(m=>'<th>'+XL(SXM[m][0],SXM[m][1])+'</th>').join('')+'</tr></thead><tbody>'+
    rowsL.map(([lab,c,isB,isC])=>'<tr'+(isB?' class="sxB"':isC?' class="sxC"':'')+'><th>'+esc(lab)+'</th>'+ms.map(m=>{let v;try{v=SXM[m][2](c,b0);}catch(e){v='–';}return'<td>'+v+'</td>';}).join('')+'</tr>').join('')+'</tbody></table></div>';}catch(e){tb='';}
  const P=S.p.map(p=>{const m=/^([^:：]{1,30})[:：]\s*/.exec(p);return'<p>'+(m?'<b>'+esc(m[1])+'</b> · '+esc(p.slice(m[0].length)):esc(p))+'</p>';}).join('');
  const E=(typeof SIMX_E!=='undefined'&&SIMX_E[k]||[]).map(t=>'<p class="sxE">'+esc(t)+'</p>').join('');
  return'<h3>'+XL('이 시뮬레이션에서는','In this simulation')+'</h3>'+E+(tb?'<h4 class="sxH">'+XL('값을 바꾸면 이렇게 달라집니다','What changes when you move it')+'</h4>'+tb+'<p class="sxN">'+XL('맨 윗줄이 지금 우리 우주입니다. ×2는 우리 우주의 2배, ×0.5는 절반이라는 뜻입니다. 이 법칙 하나만 바꾸고 나머지는 그대로 둔 결과이고, 숫자는 시뮬레이션 엔진이 직접 계산합니다.','The top row is our universe. ×2 means twice ours, ×0.5 half. Only this law changes; the engine computes every number.')+'</p>':'')+'<details class="sxD"><summary>'+XL('계산식으로 자세히 보기','Show the formulas')+'</summary>'+P+'</details>';}
const SIMX={
G:{v:[0.01,0.1,10,100],m:['fate','gal','galThr','sunT','sunL','chand','bhEvap','rs'],p:[
 XL('팽창: 프리드만 방정식에서 물질·복사가 팽창을 늦추는 항에 G를 곱합니다(H² = H₀²[G(Ω_r/a⁴ + Ω_m/a³) + 암흑 에너지 + Ω_k/a²]). G가 크면 초기 팽창이 빠르지만 물질의 감속도 세서, 암흑 에너지가 이기지 못하면 빅 크런치로 끝납니다.','Expansion: G multiplies the matter and radiation terms of the Friedmann equation (H² = H₀²[G(Ω_r/a⁴ + Ω_m/a³) + dark energy + Ω_k/a²]). Larger G means faster early expansion but stronger braking; if dark energy cannot win, the universe ends in a Big Crunch.'),
 XL('별: 엔진은 모든 별의 질량을 "환산 질량" M·G^1.5(×mₚ²·√(g/2))로 바꿔 계산합니다. G가 10배면 1 M☉ 별이 약 31.6 M☉ 별처럼 행동해 수명이 수백만 년으로 줄고 초신성으로 끝납니다. 찬드라세카르 한계는 1.4/G^1.5 M☉, 백색왜성 반지름은 1/(G·mₑ)에 비례합니다.','Stars: the engine converts every star mass into a "scaled mass" M·G^1.5 (×mₚ²·√(g/2)). With G ×10 a 1 M☉ star behaves like a ~31.6 M☉ star: it lives a few million years and ends as a supernova. The Chandrasekhar limit is 1.4/G^1.5 M☉ and white-dwarf radii scale as 1/(G·mₑ).'),
 XL('은하: 가스가 은하가 될 최소 헤일로 질량에 G^−1.5를 곱하고, 가스 소진 시간(별 형성 속도)은 1/√G, 회전 속도는 √G, 은하 병합의 동역학 마찰 시간은 1/√G로 바뀝니다. 화면 속 우주 거미줄도 G가 바꾼 팽창과 성장 인자를 따라 움직입니다. 별 형성률 R*는 G에 비례합니다.','Galaxies: the minimum halo mass for a galaxy is multiplied by G^−1.5, gas depletion time by 1/√G, rotation speed by √G and dynamical-friction merger time by 1/√G. The on-screen cosmic web follows the expansion and growth that G changes, and the star-formation rate R* scales with G.'),
 XL('블랙홀: 슈바르츠실트 반지름 = 2.95 km × M × G, 호킹 증발 시간 = 1.16×10⁶⁷년 × M³ × G², 화이트홀 반등 시간 ∝ M²·G^1.5. 그래서 G가 크면 블랙홀이 크고 빨리 증발합니다.','Black holes: Schwarzschild radius = 2.95 km × M × G, Hawking evaporation = 1.16×10⁶⁷ yr × M³ × G², white-hole bounce ∝ M²·G^1.5. Larger G gives bigger, faster-evaporating black holes.')]},
dm:{v:[{dmOn:false,lab:XL('끔','off')},0.1,0.3,3,10],m:['fate','gal','galThr','rstar'],p:[
 XL('양: Ω_dm = 0.2621 × 레버. 끄면 0이 되고, 총 물질 Ω_m = Ω_b + Ω_dm 이 줄어 팽창 감속이 약해집니다.','Amount: Ω_dm = 0.2621 × lever; switching it off sets it to 0, lowering total Ω_m = Ω_b + Ω_dm and weakening deceleration.'),
 XL('구조 성장: 엔진은 아이젠슈타인–후 공식으로 요동 스펙트럼을, 프리드만 식으로 성장 인자 D(t)를 구한 뒤, 헤일로 수(데스팔리 2016)와 입자 52만~210만 개의 중력 계산(우주 거미줄)에 넣습니다. 암흑물질이 적으면 작은 요동이 빛에 지워져 은하가 늦고 드물며, 없으면 거의 생기지 않습니다. 은하 속 가스 비율은 Ω_b/Ω_m 이라 암흑물질이 많을수록 헤일로당 가스가 적습니다.','Structure: the engine takes the fluctuation spectrum from the Eisenstein–Hu formula and D(t) from the Friedmann equation, then feeds the halo counts (Despali 2016) and a gravity run with 0.5 to 2.1 million particles (the cosmic web). With less dark matter, light erases small fluctuations and galaxies are late and rare; with none almost no galaxies form. The gas fraction of halos is Ω_b/Ω_m, so more dark matter means less gas per halo.'),
 XL('연결: 따뜻한 암흑물질 질량, 원시 블랙홀은 암흑물질이 있을 때만 작동합니다. 별 형성률 R*는 Ω_dm^0.3에 비례(끄면 ×0.25)하고, 드레이크 식의 R*로 들어갑니다.','Links: warm-dark-matter mass and primordial black holes only act when dark matter exists. R* scales as Ω_dm^0.3 (×0.25 when off) and feeds the Drake equation.')]},
bary:{v:[0.01,0.1,10,100],m:['Yp','gal','rstar','fate'],p:[
 XL('양: Ω_b = 0.049 × 레버, 바리온–광자 비 η = 6.1×10⁻¹⁰ × 레버. 총 물질 밀도에 더해져 팽창과 구조 성장에 들어갑니다.','Amount: Ω_b = 0.049 × lever, baryon-to-photon ratio η = 6.1×10⁻¹⁰ × lever; it adds to total matter in the expansion and growth equations.'),
 XL('빅뱅 핵합성: 온도가 내려가는 동안 수소부터 베릴륨-7까지 8가지 핵의 반응 12개를 직접 적분합니다. η가 크면 핵합성이 일찍 시작해 헬륨이 늘고 중수소는 크게 줄어듭니다.','Nucleosynthesis: the engine integrates 12 reactions among 8 nuclei, from hydrogen to beryllium-7, as the universe cools. Higher η starts fusion earlier, giving more helium and far less deuterium.'),
 XL('은하: 헤일로 속 가스 몫 Ω_b/Ω_m 이 그대로 바뀌어 별 재료가 늘거나 줄고, 우리은하급 별 형성률 R*는 레버에 비례합니다.','Galaxies: the gas share Ω_b/Ω_m changes directly, and the Milky-Way star-formation rate R* scales with the lever.')]},
de:{v:[-1,-0.1,0.1,10,100],m:['fate','life','T0','gal'],p:[
 XL('양: Ω_Λ = 0.6889 × 레버. 0이면 암흑 에너지가 없고, 음수면 팽창을 끌어당기는 쪽으로 작용합니다. 끄면 Ω_Λ = 0 이고 w도 무시됩니다.','Amount: Ω_Λ = 0.6889 × lever. Zero removes it, negative values pull the expansion back; switching off sets Ω_Λ = 0 and ignores w.'),
 XL('운명: 음수면 최대 팽창 뒤 다시 수축해 빅 크런치(우주 수명이 유한)가 됩니다. 양수로 크게 키우면 가속이 일찍 시작돼 구조 성장이 멈춰 은하가 적게, 늦게 생깁니다(와인버그의 상한).','Fate: negative values bring a Big Crunch after maximum expansion. Large positive values start acceleration early, freezing structure growth so fewer, later galaxies form (Weinberg’s bound).'),
 XL('시간: 우주가 2.7 K로 식는 "현재" 시점과 시뮬레이션 끝(빅 프리즈 약 10¹⁰¹년)이 함께 바뀝니다.','Time: the moment the universe cools to 2.7 K ("today") and the end of the run move with it.')]},
w:{v:[-3,-1.5,-1.1,-0.8,-0.5],m:['fate','life','T0','gal'],p:[
 XL('식: 암흑 에너지 밀도 ρ ∝ a^(−3(1+w)). w = −1이면 일정(우주 상수), w < −1(팬텀)이면 팽창할수록 커지고, w > −1이면 점점 옅어집니다.','Formula: dark-energy density ρ ∝ a^(−3(1+w)). w = −1 is constant, w < −1 (phantom) grows with expansion, w > −1 dilutes.'),
 XL('빅 립: w < −1이면 밀도가 유한한 시간에 무한대가 되어, 엔진이 그 시각을 찾아 은하 → 별 → 행성 → 원자 순서로 찢어지는 사건을 띄웁니다. w = −1.5면 약 220억 년 뒤입니다.','Big Rip: with w < −1 the density diverges in finite time; the engine finds that moment and tears apart galaxies → stars → planets → atoms. w = −1.5 gives roughly 22 Gyr from now.'),
 XL('w > −1: 가속이 약해 구조가 조금 더 오래 자라고, 암흑 에너지가 아주 옅어지면 결국 감속 팽창으로 돌아갑니다.','w > −1: acceleration is weaker, structure grows a little longer, and expansion can return to deceleration.')]},
k:{v:[-0.5,-0.1,0.1,0.5,2],m:['fate','life','T0','gal'],p:[
 XL('식: 공간 곡률 Ω_k는 H²에 Ω_k/a²로 더해집니다. 음수(닫힌 우주)면 팽창을 빨리 늦춰 다시 수축할 수 있고, 양수(열린 우주)면 팽창이 빨라 구조가 덜 자랍니다.','Formula: curvature adds Ω_k/a² to H². Negative (closed) slows expansion and can recollapse; positive (open) speeds it up and starves structure.'),
 XL('기하: 법칙 설정 화면의 "공간 기하" 줄에 곡률 반지름과 관측 영역 크기 삼각형의 내각 합(180°보다 크거나 작음)을 보여 줍니다. 닫힌 우주는 전체 부피가 유한합니다.','Geometry: the "Spatial geometry" line shows the curvature radius and the angle sum of a triangle the size of the box; a closed universe has finite volume.')]},
Q:{v:[0.03,0.1,0.3,3,30],m:['gal','rstar'],p:[
 XL('식: 엔진은 성장 인자 Q·D(t)를 우리 우주의 적색이동으로 환산한 "유효 적색이동"으로 은하의 성질과 거미줄의 진행 단계를 정합니다. 헤일로는 확장 프레스–셰흐터 이론대로 ω = 1.686/(Q·D)가 줄어드는 만큼 자랍니다. Q가 2배면 같은 구조가 D가 절반일 때, 즉 훨씬 일찍 생깁니다.','Formula: Q·D(t) is converted into an effective redshift of our universe, which sets halo growth (extended Press–Schechter: haloes grow as ω = 1.686/(Q·D) falls) and the stage of the cosmic web; Q ×2 means the same structure forms when D is half as large, i.e. much earlier.'),
 XL('은하: 첫 은하는 가스가 식을 수 있는 헤일로의 요동 Q·D가 기준값의 1/28에 닿고 배경 복사가 1500 K·α²·mₑ 아래로 식은 뒤 생깁니다. Q가 너무 작으면 팽창이 구조를 앞질러 은하가 거의 없고, 크면 거대한 구조가 일찍 생깁니다. 별 형성률 R*는 (Q·D)²에 비례합니다.','Galaxies: the first ones appear when Q·D on the scale of haloes that can cool reaches 1/28 of the reference value and the background radiation has cooled below 1500 K·α²·mₑ. Too small and expansion outruns structure; too large and huge structures form early. R* scales as (Q·D)².'),
 XL('화면: 암흑물질 거미줄의 밝기도 Q·D에 비례해 그려집니다.','Display: the dark-matter web brightness is drawn in proportion to Q·D.')]},
fus:{v:[0.1,0.5,2,10],m:['sunT','stScale'],p:[
 XL('식: 별 수명 배율 T_K = ε × (강한 핵력) × (수소 비율) / (밝기 배율)에 그대로 곱해집니다. 같은 밝기로 연료를 더 오래 태우므로 ε가 2배면 모든 별의 주계열 수명이 2배입니다.','Formula: ε multiplies the stellar lifetime factor T_K = ε × (strong force) × (hydrogen fraction) / (luminosity factor). Same luminosity, more energy per gram: ε ×2 doubles every main-sequence lifetime.'),
 XL('영향: 수명이 길면 별이 무거운 원소를 늦게 퍼뜨리지만, 생명이 지적 생명으로 진화할 시간(어려운 단계 모형의 창 W)이 길어져 문명 확률이 올라갑니다.','Effects: longer lives spread metals later, but give life more time to pass its hard steps, raising the chance of civilizations.')]},
alpha:{v:[0.85,0.96,1.04,1.15,2],m:['fusion','fCO','sunL','water','hz','galThr','Zmax','civ'],p:[
 XL('별: 밝기 배율 L_K ∝ mₑ²/α²(전자 산란 불투명도 ∝ α²)라 α가 크면 별이 어둡고 오래 삽니다.','Stars: luminosity factor L_K ∝ mₑ²/α² (electron-scattering opacity ∝ α²), so larger α makes stars dimmer and longer-lived.'),
 XL('원자핵: 양성자의 전자기 자체 에너지 때문에 중성자–양성자 질량 차가 −1.00 MeV × (α−1)만큼 바뀌고, 호일 공명이 +4%당 +100 keV 밀려 탄소·산소 생산이 exp(−3.4(ΔE/100 keV)²)배가 됩니다. 원자핵 쿨롱 계수 a_C ∝ α라 가장 무거운 안정 원소도 바뀌고, 상대론 한계 Z < 137/α도 적용됩니다.','Nuclei: the proton’s electromagnetic self-energy shifts the neutron–proton mass difference by −1.00 MeV × (α−1); the Hoyle resonance moves +100 keV per +4%, scaling carbon/oxygen yield by exp(−3.4(ΔE/100 keV)²). The Coulomb coefficient a_C ∝ α changes the heaviest stable element, with the relativistic limit Z < 137/α.'),
 XL('화학·생명: 원자 에너지 눈금 Ry ∝ α²mₑ. 물이 액체인 온도 273·Ry~373·Ry K, 생명 가능 지대는 1/Ry² 거리로, 행성의 온실 효과도 같은 눈금으로 환산됩니다.','Chemistry & life: the atomic energy scale Ry ∝ α²mₑ; liquid water spans 273·Ry–373·Ry K, the habitable zone moves to 1/Ry² distance, and greenhouse warming is rescaled the same way.'),
 XL('은하: 가스가 식어 은하가 될 최소 헤일로 ∝ α³, 냉각 온도 조건 10⁴ K·α²·mₑ.','Galaxies: the minimum halo for cooling ∝ α³, with cooling temperature 10⁴ K·α²·mₑ.')]},
rad:{v:[0.1,0.5,2,10,100],m:['tEq','Yp','gal','fate'],p:[
 XL('양: Ω_r = 9.1×10⁻⁵ × 레버(광자·중성미자·가상 암흑 복사). 프리드만 방정식의 1/a⁴ 항입니다.','Amount: Ω_r = 9.1×10⁻⁵ × lever (photons, neutrinos, hypothetical dark radiation): the 1/a⁴ term of the Friedmann equation.'),
 XL('구조: 많으면 물질-복사 동등이 늦어져 그 전까지 요동이 거의 자라지 못하므로 첫 은하가 늦어집니다.','Structure: more radiation delays matter–radiation equality, before which fluctuations barely grow, so galaxies come later.'),
 XL('핵합성: 초기 팽창률 √(G·복사)가 커져 중성자가 일찍 얼어붙고 핵합성까지의 시간도 짧아져 붕괴할 시간이 줄어 헬륨이 늘어납니다.','Nucleosynthesis: the early expansion rate √(G·radiation) rises, so neutrons freeze out earlier and the wait until fusion shortens, leaving more helium.')]},
mnu:{v:[0.12,0.3,1,5,40],m:['fnu','mfs','small9','small12'],p:[
 XL('양: 중성미자 밀도를 페르미–디랙 분포로 적분합니다. 뜨거울 때는 복사처럼, 식은 뒤에는 물질처럼 행동하며 지금은 Ω_ν ≈ Σmν/(93.1 eV·h²)입니다.','Amount: the neutrino density is integrated over the Fermi–Dirac distribution: radiation-like when hot, matter-like once cooled, with Ω_ν ≈ Σmν/(93.1 eV·h²) today.'),
 XL('억제: 자유 흐름 질량 M_fs ≈ 2.9×10¹⁸/m² M☉보다 작은 요동은 중성미자가 함께 뭉치지 않아 천천히 자랍니다. 아이젠슈타인–후(1999) 식으로 스펙트럼을 깎아 헤일로 수를 다시 구하므로 작은 은하가 늦고 적어집니다.','Suppression: fluctuations below the free-streaming mass M_fs ≈ 2.9×10¹⁸/m² M☉ grow slowly because neutrinos do not clump with them. The spectrum is cut with the Eisenstein–Hu (1999) formula and halo counts are recomputed, so small galaxies come late and rare.'),
 XL('하향식: 중성미자가 물질 대부분이면 M_fs 규모의 거대한 구조가 먼저 무너진 뒤 조각나 은하가 됩니다.','Top-down: if neutrinos dominate, M_fs-sized structures collapse first and then fragment into galaxies.')]},
weak:{v:[0.05,0.3,3,20],m:['Yp','pf','metal','sunT','civ'],p:[
 XL('핵합성: 중성자–양성자 변환율에 G_F²를 곱해 핵반응망을 다시 적분합니다(자유 중성자 수명 = 879초/G_F²). 약하면 중성자가 일찍 얼고 오래 살아 헬륨이 크게 늘고, 강하면 거의 수소만 남습니다. 헬륨이 많으면 별의 평균 분자량이 커져 밝고(∝ μ⁴) 짧게 삽니다.','Nucleosynthesis: the neutron–proton conversion rates are multiplied by G_F² and the reaction network is re-integrated (free-neutron lifetime = 879 s/G_F²). Weaker means early freeze-out and long-lived neutrons → much more helium; stronger leaves almost pure hydrogen. More helium raises mean molecular weight, so stars are brighter (∝ μ⁴) and shorter-lived.'),
 XL('초신성: 중심핵 붕괴 초신성이 실패해 블랙홀이 될 확률 = 1 − exp(−(ln G_F/1.1)²). 기본값에서 멀어질수록 중성미자가 충격파를 되살리지 못합니다. 실패한 만큼 무거운 원소 생산이 (1 − 0.95·실패율)배가 됩니다.','Supernovae: the chance a core-collapse supernova fails into a black hole = 1 − exp(−(ln G_F/1.1)²); either direction weakens neutrino-driven revival. Metal yield scales by (1 − 0.95·failure).'),
 XL('생명: 수소 질량비가 25% 아래로 떨어지면 물·유기물이 그 비율만큼 드물어집니다(생명 확률 × X/0.25).','Life: if hydrogen drops below 25% by mass, water and organics become rarer in proportion (life × X/0.25).')]},
strong:{v:[0.96,0.984,0.995,1.005,1.06],m:['Yp','fusion','fCO','sunT','Zmax','civ'],p:[
 XL('중수소: 결합 에너지 B_d = 2.224 MeV × ((α_s−0.96)/0.04)², α_s ≤ 0.96(−4%)이면 0입니다. 0이면 빅뱅 핵합성과 별의 수소 연소가 모두 멈춥니다. B_d − mₑ < Δm < B_d + mₑ이면 느린 pep 반응만, Δm > B_d + mₑ이면 중수소가 붕괴해 연소가 멈춥니다(약 −1.6%).','Deuteron: binding B_d = 2.224 MeV × ((α_s−0.96)/0.04)², zero at −4%, which stops both Big Bang nucleosynthesis and hydrogen burning. B_d − mₑ < Δm < B_d + mₑ leaves only the slow pep reaction; Δm > B_d + mₑ makes the deuteron decay (about −1.6%).'),
 XL('탄소: 호일 공명이 +0.5%당 −100 keV 이동해 탄소 또는 산소 생산이 exp(−3.4(ΔE/100 keV)²)배가 됩니다. ±0.5%면 약 1/30.','Carbon: the Hoyle resonance moves −100 keV per +0.5%, scaling carbon or oxygen by exp(−3.4(ΔE/100 keV)²); ±0.5% gives ~1/30.'),
 XL('별·원자핵: 핵융합 에너지가 α_s에 비례해 수명 배율 T_K ∝ α_s. 질량 공식의 부피·표면 항(a_V, a_S)도 α_s에 비례합니다. +50% 이상이면 다이프로톤 경로로 빅뱅 때 수소의 최대 90%가 타 버립니다.','Stars & nuclei: fusion energy ∝ α_s so T_K ∝ α_s; the volume and surface terms (a_V, a_S) scale with it too. Above +50% diprotons burn up to 90% of hydrogen in the Big Bang.')]},
me:{v:[0.1,0.3,2,2.6,5],m:['fusion','sunL','water','hz','wdR','mu','galThr','civ'],p:[
 XL('수소 소멸: 전자 질량 × 0.511 MeV가 중성자–양성자 질량 차(1.293 MeV)를 넘으면(약 2.53배) 수소가 전자를 포획해 중성자로 바뀌어 별이 빛나지 못합니다. 빅뱅 때 중성자 붕괴 위상 공간이 mₑ⁵에 비례해 줄어 중성자 수명이 늘고 헬륨이 늘어납니다.','Hydrogen loss: once 0.511 MeV × mₑ exceeds the 1.293 MeV n–p difference (~2.53×), hydrogen captures electrons into neutrons and stars cannot shine. Neutron-decay phase space shrinks ∝ mₑ⁵, lengthening the neutron lifetime and raising helium.'),
 XL('별: 밝기 배율 ∝ mₑ²(전자 산란 불투명도 ∝ mₑ⁻²)라 무거우면 밝고 짧게 삽니다. 백색왜성 반지름 ∝ 1/(G·mₑ).','Stars: luminosity ∝ mₑ² (opacity ∝ mₑ⁻²), so heavier electrons make bright, short-lived stars; white-dwarf radius ∝ 1/(G·mₑ).'),
 XL('화학: Ry ∝ α²mₑ로 물이 액체인 온도와 생명 가능 지대 거리가 바뀌고, μ = mₚ/mₑ가 20 근처까지 작아지면 원자핵이 제자리를 못 지켜 분자가 무너집니다(원자 팝업의 "분자 화학"). 은하 최소 헤일로 ∝ mₑ^1.5.','Chemistry: Ry ∝ α²mₑ shifts liquid-water temperatures and habitable distance; if μ = mₚ/mₑ drops toward ~20 nuclei stop holding place and molecules fail. Minimum galaxy halo ∝ mₑ^1.5.')]},
gw:{v:[{gw:false,lab:XL('끔','off')}],m:['gwB','gwS','gwK'],p:[
 XL('켜짐(기본): 쌍성의 두 질량과 간격, 찌그러진 정도로 피터스(1964) 식을 풀어 합쳐지는 시각을 정합니다(∝ 간격⁴). 그래서 가까운 쌍만 우주 나이 안에 합쳐져 킬로노바·중력파 사건을 만들고, 궤도가 줄어드는 과정도 계산됩니다. 은하 병합 뒤 초대질량 블랙홀 쌍도 1~10억 년 뒤 합쳐집니다.','On (default): each binary’s merger time comes from the Peters (1964) equations for its masses, separation and eccentricity (∝ separation⁴), so only close pairs merge within the age of the universe (kilonovae, GW events), and supermassive pairs 0.1–1 Gyr after galaxy mergers.'),
 XL('끄면: 위 쌍성들은 궤도 에너지를 잃지 않아 영원히 돌기만 하고, 사건 기록에 "중력파가 없어 합쳐지지 않음"이 남습니다. 우주 끈 고리도 사라지지 않습니다. 금 같은 r-과정 원소의 킬로노바 공급원이 사라집니다.','Off: those binaries never lose orbital energy and orbit forever (logged as "no gravitational waves"); cosmic-string loops never decay; kilonova production of r-process elements such as gold disappears.')]},
hawk:{v:[{hawk:false,lab:XL('끔','off')}],m:['bhEvap','bhEvapG'],p:[
 XL('켜짐(기본): 블랙홀마다 증발 시각 = 탄생 + 1.16×10⁶⁷년 × M³ × G²을 예약해 그때 사라지게 합니다. 은하 중심 블랙홀도 같은 식이며, 10¹¹ M☉ 블랙홀이 증발하는 시점에 "암흑 시대"가 시작됩니다.','On (default): each black hole is scheduled to vanish at birth + 1.16×10⁶⁷ yr × M³ × G², central black holes included; the "Dark Era" starts when a 10¹¹ M☉ hole evaporates.'),
 XL('끄면: 블랙홀은 영원히 남고, 우주 시간표의 마지막 시대가 "블랙홀 시대"로 끝나지 않습니다. 시뮬레이션은 정해진 끝 시각에서 멈춥니다.','Off: black holes last forever, the Black Hole Era never ends, and the run simply stops at its final time.')]},
pdLog:{v:[31,34,37,40,45],m:['pdT','pdEnd'],p:[
 XL('식: 켜면 백색왜성·중성자별의 질량에 exp(−t/τ), τ = 10^레버 년을 곱해 서서히 줄입니다. 8τ가 되면 죽은 별이 모두 사라지고 "양성자 붕괴 끝" 사건이 일어나며 블랙홀 시대로 넘어갑니다.','Formula: when on, white-dwarf and neutron-star masses are multiplied by exp(−t/τ), τ = 10^lever yr; at 8τ every dead star is gone and the Black Hole Era begins.'),
 XL('문명: 문명이 끝나는 시각이 τ × (0.5~4) 이하로 제한됩니다(꺼져 있으면 10³¹년 × 0.3~30).','Civilizations: their end time is capped at τ × (0.5–4) (10³¹ yr × 0.3–30 when off).'),
 XL('관측 하한: 실제 양성자 수명은 2.4×10³⁴년 이상이라 레버 34 미만은 이미 관측과 어긋납니다.','Bound: the real lifetime exceeds 1.6×10³⁴ yr, so values below 34 contradict experiment.')]},
dnp:{v:[0.38,0.6,1.3,1.6,2.2],m:['Yp','fusion','sunT','civ'],p:[
 XL('식: 실효 Δm = 1.2933 MeV × 레버 − 1.00 MeV × (α − 1). 빅뱅 때 중성자 비율 n/p = e^(−Δm/kT_f)로 헬륨 양을 정합니다. Δm이 작으면 헬륨이 크게 늘어 별이 밝고 짧게 삽니다.','Formula: effective Δm = 1.2933 MeV × lever − 1.00 MeV × (α − 1); the freeze-out ratio n/p = e^(−Δm/kT_f) sets helium. Smaller Δm means much more helium and brighter, shorter-lived stars.'),
 XL('문턱: Δm < mₑ(0.511 MeV)이면 수소가 전자 포획으로 사라지고, B_d − mₑ < Δm < B_d + mₑ이면 pep 반응만, Δm > B_d + mₑ(2.74 MeV)면 중수소가 붕괴해 수소 연소가 멈춥니다.','Thresholds: Δm < mₑ (0.511 MeV) destroys hydrogen by electron capture; B_d − mₑ < Δm < B_d + mₑ allows only pep; Δm > B_d + mₑ (2.74 MeV) makes the deuteron decay and stops hydrogen burning.'),
 XL('원자핵: 질소-14 안정성 여유에도 Δm 변화가 그대로 더해집니다.','Nuclei: changes in Δm also add directly to the nitrogen-14 stability margin.')]},
hoyle:{v:[0.73,0.9,1.1,1.28,2],m:['fCO','metal','fH','civ'],p:[
 XL('식: 실효 공명 에너지 E_R = 379.5 keV × 레버 − 100 keV × (α_s−1)/0.005 + 100 keV × (α−1)/0.04. 기본과의 차 ΔE에 대해 탄소·산소 생산 = exp(−3.4 × (ΔE/100 keV)²).','Formula: effective E_R = 379.5 keV × lever − 100 keV × (α_s−1)/0.005 + 100 keV × (α−1)/0.04; carbon/oxygen yield = exp(−3.4 × (ΔE/100 keV)²).'),
 XL('적용: 이 값은 ① 은하의 금속 생산(60%가 탄소·산소라 × (0.4 + 0.6·f)), ② 문명이 생길 행성의 생명 확률(그 비율만큼 무작위로 탈락), ③ 드레이크 식의 fₗ에 곱해집니다.','Applied to: ① galactic metal yield (× (0.4 + 0.6·f), since 60% is C and O), ② the chance a planet hosts life (random rejection in proportion), ③ the Drake fₗ.'),
 XL('경계: ⁸Be가 안정하게 설정되면(원자 팝업) 공명 없이도 탄소가 생겨 최소 0.8이 보장됩니다.','Escape: if ⁸Be is set stable (atom popup) carbon forms without the resonance, guaranteeing at least 0.8.')]},
ns:{v:[0.8,0.9,1.0,1.1,1.3],m:['small9','small12','pbhf'],p:[
 XL('식: 스펙트럼 P(k) ∝ k^n_s를 적분해 질량마다 요동 크기 σ(M)을 다시 구합니다. 기준 규모(k = 0.05 Mpc⁻¹)보다 작은 구조가 n_s > 0.9649면 더 빨리, 작으면 느리게 자랍니다.','Formula: the spectrum P(k) ∝ k^n_s is integrated again to get the fluctuation size σ(M) at every mass; below the pivot scale, n_s above 0.9649 speeds growth and below slows it.'),
 XL('원시 블랙홀: n_s > 1.25면 가장 작은 요동이 무너져 원시 블랙홀 비율에 10^((n_s − 1.35) × 20)이 더해집니다(최대 100%).','Primordial black holes: above 1.25 the smallest fluctuations collapse, adding 10^((n_s − 1.35) × 20) to the PBH fraction (capped at 100%).')]},
mwdm:{v:[1,3,5.3,20,1000],m:['mhm','small9','small12'],p:[
 XL('식: 반모드 질량 M_hm = 10¹⁰ M☉ × (m/1 keV)^−3.33. 이보다 작은 규모의 요동을 스펙트럼에서 지우고 헤일로 수를 다시 구합니다.','Formula: half-mode mass M_hm = 10¹⁰ M☉ × (m/1 keV)^−3.33; fluctuations below this scale are cut from the spectrum and halo counts are recomputed.'),
 XL('은하: M_hm보다 작은 헤일로가 거의 생기지 않아 왜소은하가 사라집니다. 수 MeV 이상이면 차가운 암흑물질과 같습니다. 암흑물질을 끄면 의미가 없습니다.','Galaxies: halos below M_hm hardly form, erasing dwarfs; above a few MeV it acts as cold dark matter. Meaningless with dark matter off.')]},
pbh:{v:[1e-4,3e-3,0.01,0.1,1],m:['pbhf','small9','small12'],p:[
 XL('식: 원시 블랙홀 비율 f(암흑물질 중)가 푸아송 잡음으로 작은 구조를 키웁니다: 성장 × (1 + 2√f × (10⁸ M☉/M)^(1/6)).','Formula: the PBH fraction f seeds Poisson noise that boosts small structure: growth × (1 + 2√f × (10⁸ M☉/M)^(1/6)).'),
 XL('사건: 화이트홀이 켜져 있으면 10~400억 년 사이에 작은 원시 블랙홀이 화이트홀로 반등하며 터지는 섬광(최대 40번, 빈도 ∝ 1 + 30f)이 생깁니다. 암흑물질을 끄면 0이 됩니다.','Events: with white holes on, small PBHs bounce and flash between 1 and 40 Gyr (up to 40 times, rate ∝ 1 + 30f). Zero when dark matter is off.')]},
wh:{v:[1,10,30,100,300],m:['whN','whBH','whSt'],p:[
 XL('원시 화이트홀: 레버 개수만큼, 1.5억~600억 년 사이 무작위 시각에 10⁴~3×10⁷ M☉짜리가 은하 근처에서 분출해 가스를 뿌린 뒤 블랙홀로 무너집니다.','Primordial white holes: that many, of 10⁴–3×10⁷ M☉, erupt near galaxies at random times between 0.15 and 60 Gyr, spray gas, then collapse into black holes.'),
 XL('반등: 모든 블랙홀이 τ = 2.86×10¹⁵ × M² × G^1.5 Gyr 뒤 화이트홀로 반등합니다. 은하 중심 블랙홀은 형성 시각 + τ에 터지고, 10 M☉ 블랙홀 시각이 되면 항성 블랙홀 최대 8개가 터집니다. 반등(∝ M²)이 호킹 증발(∝ M³)보다 먼저 옵니다.','Bounce: every black hole becomes a white hole after τ = 2.86×10¹⁵ × M² × G^1.5 Gyr; central holes explode at formation + τ, and up to 8 stellar holes burst when the 10 M☉ time arrives. The bounce (∝ M²) beats Hawking evaporation (∝ M³).')]},
wm:{v:[1,5,12,30,60],m:['wmN'],p:[
 XL('배치: 2.5억 년이 지나 별 질량 10⁸ M☉ 이상 은하가 2N+10개 생기면, 큰 은하 상위 40% 중 서로 15칸 넘게 떨어진 두 은하를 골라 N쌍을 잇습니다.','Placement: after 0.25 Gyr, once 2N+10 galaxies above 10⁸ M☉ exist, N pairs are linked between galaxies in the top 40% that are more than 15 units apart.'),
 XL('사용: 은하 전체에 퍼진 문명이 웜홀을 건너 반대편 은하를 식민화합니다. 이색 물질이 바닥나면 무너지고, 두 입구의 시간 차가 빛의 이동 시간을 넘으려 하면 진공 요동이 부숩니다. w < −1이면 팬텀 에너지로 목이 계속 커집니다.','Use: galaxy-spanning civilizations cross them to colonize the far galaxy. They collapse when exotic matter runs out or when the mouths’ time offset approaches a time machine; with w < −1 phantom energy keeps widening the throats.')]},
imf:{v:[1.3,1.8,2.8,3.5],m:['imfHi','imfR','metal'],p:[
 XL('식: 0.5 M☉ 위에서 dN/dM ∝ M^−α(0.08~0.5 M☉는 α = 1.3 고정). 8~120 M☉ 별에 들어가는 질량 몫을 적분해 기본 대비 배율을 구합니다.','Formula: dN/dM ∝ M^−α above 0.5 M☉ (α = 1.3 fixed for 0.08–0.5 M☉); the mass share in 8–120 M☉ stars is integrated and compared with the default.'),
 XL('적용: 그 배율이 은하의 초신성 되먹임(가스 날림)과 금속 생산에 곱해지고, 새로 태어나는 별의 질량 표본도 이 기울기에서 뽑힙니다.','Applied to: supernova feedback (gas blown out) and metal production in galaxies; newborn star masses are also drawn from this slope.')]},
tov:{v:[1,1.5,2,3,5],m:['tovF'],p:[
 XL('식: 초신성 뒤 남은 중심핵이 이 질량을 넘으면 중성자별 대신 블랙홀이 되고, 두 중성자별이 합쳐 이 값을 넘어도 블랙홀이 됩니다. 갓 생긴 중성자별(1.25~1.9 M☉) 중 (1.9 − 값)/0.65 비율이 바로 붕괴합니다.','Formula: a supernova core above this mass becomes a black hole, as does a neutron-star merger product above it; a fraction (1.9 − value)/0.65 of newborn neutron stars (1.25–1.9 M☉) collapses at once.'),
 XL('경계: 1.25 미만이면 펄서·마그네타가 없고, 약 3.2를 넘으면 인과율 한계를 넘는 비물리적 값입니다.','Bounds: below 1.25 there are no pulsars or magnetars; above ~3.2 it breaks the causality limit.')]},
cs:{v:[1e-9,1e-8,1e-7,1.5e-7,1e-6],m:['csEta','csLens','csLoop','csWake'],p:[
 XL('네트워크: 켜면 긴 끈이 빛에 가까운 속도로 관측 영역을 가로지르고, 끊어진 고리(크기 α·t, α = 0.001~0.1)는 수명 α·t/(50·Gμ) 동안 중력파를 내며 사라집니다(중력파가 꺼지면 영원).','Network: long strings sweep across the region near light speed; loops of size α·t (α = 0.001–0.1) radiate gravitational waves for α·t/(50·Gμ) and vanish (forever if GWs are off).'),
 XL('관측 효과: 끈 뒤의 은하가 8πGμ 결손각 때문에 두 개로 보이고(최대 6쌍), 끈이 지나간 자리에 4πGμ·γ·v 속도의 항적이 생겨 Gμ ≥ 10⁻⁷이면 아직 은하가 아닌 헤일로의 첫 별을 앞당깁니다. CMB 상한은 1.5×10⁻⁷입니다.','Observables: galaxies behind a string appear doubled by the 8πGμ deficit angle (up to 6 pairs); wakes with velocity 4πGμ·γ·v trigger first stars in halos when Gμ ≥ 10⁻⁷. CMB bound: 1.5×10⁻⁷.')]},
qs:{v:[0.05,0.2,0.5,1],m:['qsF'],p:[
 XL('식: 새 중성자별이 생길 때마다 이 확률로 쿼크 노바가 일어나 기묘 물질 쿼크별로 바뀝니다. 1.4 M☉ 쿼크별 반지름은 일정 밀도(4.07×10¹⁷ kg/m³) 구로 계산해 약 '+qsR(1.4).toFixed(1)+' km입니다.','Formula: each new neutron star turns into a strange quark star in a quark nova with this probability; a 1.4 M☉ one, computed as a constant-density (4.07×10¹⁷ kg/m³) sphere, has radius ~'+qsR(1.4).toFixed(1)+' km.'),
 XL('충돌: 쿼크별이 낀 중성자별 충돌은 스트레인지렛 조각을 흩뿌립니다.','Collisions: mergers involving quark stars scatter strangelets.')]},
mp:{v:[0.3,0.5,2,3],m:['sunT','sunL','chand','galThr','mu'],p:[
 XL('별: 질량 눈금 ∝ mₚ²(찬드라세카르 ∝ 1/mₚ²)이라 환산 질량 M·G^1.5·mₚ²가 바뀌고, 같은 눈금의 별은 밝기 ×mₚ, 수명 ×1/mₚ(전자 산란 불투명도 ∝ 1/mₚ)입니다. mₚ ×2면 1 M☉ 별이 4 M☉ 별처럼 탑니다.','Stars: the mass scale ∝ mₚ² changes the scaled mass M·G^1.5·mₚ², and stars on that scale are ×mₚ brighter and ×1/mₚ shorter-lived. mₚ ×2 makes a 1 M☉ star burn like a 4 M☉ one.'),
 XL('은하·화학: 은하가 될 최소 헤일로 ×mₚ^−1.5. μ = 1836·mₚ/mₑ가 원자핵 영점 진동(12μ)^−1/4를 정해 μ ≲ 20이면 분자가 무너집니다.','Galaxies & chemistry: minimum galaxy halo ×mₚ^−1.5; μ = 1836·mₚ/mₑ sets the nuclear zero-point jitter (12μ)^−1/4, and molecules fail for μ ≲ 20.')]},
qd:{v:[1e-21,1e-19,5e-19,1e-18,1e-16],m:['qdR','fSF','gal'],p:[
 XL('식: 원자 하나에 δ·e의 알짜 전하가 남으면 같은 물질끼리 전기 반발/중력 R = δ²·α/α_G(α_G = 5.9×10⁻³⁹ × G × mₚ²). 별 형성 = 1 − R, 가스 유입 = 1 − R × (바리온 몫).','Formula: a net charge δ·e per atom gives repulsion/gravity R = δ²·α/α_G (α_G = 5.9×10⁻³⁹ × G × mₚ²); star formation = 1 − R, gas inflow = 1 − R × baryon share.'),
 XL('결과: R ≥ 1(δ ≳ 9×10⁻¹⁹)이면 은하가 하나도 생기지 않고 "전기 반발이 중력을 이김" 사건 뒤 암흑 시대로 갑니다. 1 미만이면 가스 소진 시간이 1/(1−R)배로 늘어 별이 느리게 생깁니다. δ가 0.03을 넘으면 화학 결합 자체가 약해집니다.','Result: R ≥ 1 (δ ≳ 9×10⁻¹⁹) forms no galaxies at all; below 1, gas depletion slows by 1/(1−R). Above δ ≈ 0.03 chemical bonds themselves weaken.')]},
nsym:{v:[0.5,0.8,1.25,2],m:['Zmax','Apk','dN','civ'],p:[
 XL('식: 질량 공식의 대칭 에너지 a_A = 23.7 MeV × 레버. 안정 계곡 Z(A) = A/(2 + a_C·A^(2/3)/(2a_A))로 원소마다 양성자 : 중성자 비가 바뀝니다(원자 팝업 그림과 BBN 막대).','Formula: symmetry energy a_A = 23.7 MeV × lever; the valley Z(A) = A/(2 + a_C·A^(2/3)/(2a_A)) changes each element’s p : n ratio (atom popup picture).'),
 XL('결과: 가장 무거운 안정 원소(Z²/A < 0.649·2a_S/a_C)와 철 봉우리가 움직이고, 질소-14 여유에 +6.77 MeV × (레버 − 1)이 더해집니다. 철 봉우리가 A < 20으로 내려가면 별 속 핵융합이 일찍 끝나 탄소·산소가 줄어듭니다.','Result: the heaviest stable element (Z²/A < 0.649·2a_S/a_C) and the iron peak move, and +6.77 MeV × (lever − 1) is added to the nitrogen-14 margin. An iron peak below A = 20 ends stellar fusion early, cutting carbon and oxygen.')]},
nr0:{v:[0.7,0.85,1.15,1.4],m:['Zmax','Apk','dN','civ'],p:[
 XL('식: 원자핵 반지름 r₀가 커지면 쿨롱 계수 a_C = 0.711 MeV × α/r₀가 작아져 양성자끼리의 반발이 약해집니다.','Formula: a larger radius r₀ lowers the Coulomb coefficient a_C = 0.711 MeV × α/r₀, weakening proton repulsion.'),
 XL('결과: 무거운 원소가 더 안정하고(Z 한계 ∝ 1/a_C) 안정 계곡이 양성자 쪽으로 이동하며, 질소-14 여유에 −3.54 MeV × (α/r₀ − 1)이 더해집니다.','Result: heavier elements become stable (Z limit ∝ 1/a_C), the valley shifts toward protons, and −3.54 MeV × (α/r₀ − 1) is added to the nitrogen-14 margin.')]},
nsurf:{v:[0.5,0.8,1.25,2],m:['Zmax','Apk','civ'],p:[
 XL('식: 표면 항 a_S = 17.8 MeV × α_s × 레버. 핵분열 문턱 Z²/A < 0.649 × 2a_S/a_C이 함께 바뀝니다.','Formula: surface term a_S = 17.8 MeV × α_s × lever; the fission threshold Z²/A < 0.649 × 2a_S/a_C changes with it.'),
 XL('결과: 표면 장력이 크면 무거운 원자핵이 쪼개지지 않아 안정 원소가 늘지만, 핵자당 결합이 줄어 철 봉우리가 무거운 쪽으로 갑니다. 약하면 산소(Z = 8)까지도 불안정해질 수 있어, 그러면 생명 확률이 급격히 떨어집니다.','Result: stronger surface tension resists fission (more stable elements) but lowers binding per nucleon, pushing the iron peak heavier; weaker tension can destabilize everything up to oxygen, crushing the chance of life.')]},
npair:{v:[0.5,0.8,1.03,1.25,2],m:['dN','civ'],p:[
 XL('식: 질소-14는 홀수-홀수 원자핵이라 짝짓기가 세지면 짝수-짝수인 탄소-14로 바뀌는 것이 유리해집니다. 엔진은 ¹⁴N–¹⁴C 질량 차 0.156 MeV에 +6.41 MeV × (1 − 레버)를 더합니다.','Formula: nitrogen-14 is odd-odd, so stronger pairing favors decay to even-even carbon-14; the engine adds +6.41 MeV × (1 − lever) to the 0.156 MeV ¹⁴N–¹⁴C gap.'),
 XL('결과: 여유가 0 이하(레버 약 1.024 이상)면 질소가 베타 붕괴해 단백질·DNA 재료가 사라지고, 생명 확률이 ×0.3이 됩니다.','Result: when the margin drops to zero (lever ≳ 1.024) nitrogen beta-decays, removing protein and DNA building blocks; the chance of life becomes ×0.3.')]},
bhe:{v:[0.5,0.8,1.2,2],m:['qHe','sunT','stScale'],p:[
 XL('식: 수소 4개 → 헬륨-4 반응 에너지 Q = 28.296 MeV × 레버 − 2Δm + 1.022 MeV × mₑ(기본 26.73 MeV). 별 수명 배율 T_K에 Q/26.73을 곱합니다.','Formula: the 4p → ⁴He energy Q = 28.296 MeV × lever − 2Δm + 1.022 MeV × mₑ (26.73 MeV default); the lifetime factor T_K is multiplied by Q/26.73.'),
 XL('결과: 결합이 세면 같은 연료로 오래 타 별 수명이 늘고 진화할 시간이 생깁니다. 약해져 Q가 크게 줄면 별이 빨리 연료를 소진합니다.','Result: tighter binding means more energy per fuel and longer stellar lives; a much weaker one burns stars out quickly.')]},
be8:{v:[-50,0,50,200,500],m:['be8','fCO','metal','civ'],p:[
 XL('식: ⁸Be 바닥 상태가 알파 입자 2개보다 E만큼 위에 있습니다(기본 +91.84 keV, 불안정). E < 0이면 ⁸Be가 안정해 호일 공명 없이 2단계로 탄소가 생겨 탄소·산소 생산이 최소 0.8로 보장됩니다. E > 91.84 keV면 ⁸Be가 더 빨리 쪼개져 탄소 × exp(−2.5(E/91.84 − 1)).','Formula: the ⁸Be ground state sits E above two alphas (91.84 keV, unstable). E < 0 makes it stable, so carbon forms in two steps without the Hoyle resonance (yield ≥ 0.8). Above 91.84 keV it breaks faster: carbon × exp(−2.5(E/91.84 − 1)).'),
 XL('적용: 탄소·산소 배율은 금속 생산과 생명 확률에 그대로 들어갑니다.','Applied to: the carbon/oxygen factor feeds metal yield and the chance of life.')]},
co:{v:[0.2,0.5,2,5],m:['cO','fCO','civ'],p:[
 XL('식: ¹²C(α,γ)¹⁶O 반응률 k에 대해 헬륨 연소 뒤 탄소/산소 비 ≈ 0.6/k. 생명 배율 = 4·C/O/(1 + C/O)² ÷ 0.9375(둘이 비슷할수록 1에 가까움).','Formula: with ¹²C(α,γ)¹⁶O rate k, C/O after helium burning ≈ 0.6/k; life factor = 4·C/O/(1 + C/O)² ÷ 0.9375 (best when balanced).'),
 XL('결과: k가 크면 탄소가 거의 산소로 타 버리고, 작으면 산소(물)가 부족합니다. 이 배율이 탄소·산소 생산에 곱해집니다.','Result: high k burns carbon into oxygen, low k starves oxygen (water); the factor multiplies the carbon/oxygen yield.')]},
eg:{v:[1,3,4,6],m:['shell','sunT','chand','civ'],p:[
 XL('식: 전자 한 준위에 들어가는 상태 수 g(스핀 1/2이면 2). n번째 껍질 정원 = g·n²이라 원자의 결합 방식이 바뀝니다. 화학 배율: g = 2 → 1, 1 → 0.3, 3 → 0.6, 그 밖 → 0.45.','Formula: states per electron level g (2 for spin-½); shell n holds g·n², changing bonding. Chemistry factor: g = 2 → 1, 1 → 0.3, 3 → 0.6, otherwise 0.45.'),
 XL('별: 축퇴압이 g에 따라 바뀌어 질량 눈금에 √(g/2)가 곱해지고, 찬드라세카르 한계와 별 수명이 함께 움직입니다.','Stars: degeneracy pressure changes with g, so the mass scale gets √(g/2), moving the Chandrasekhar limit and lifetimes.')]},
dR:{v:[],m:['rstar','drakeN'],p:[
 XL('자동 계산: R* = 1.5 × 바리온 × (Q·D/D₀)² × G × Ω_dm^0.3 (암흑물질이 없으면 × 0.25)로 물리 법칙에서 정해집니다. 직접 조절할 수 없고 드레이크 N 표시에만 쓰입니다. 실제 별은 은하마다 엔진이 따로 만듭니다.','Automatic: R* = 1.5 × baryons × (Q·D/D₀)² × G × Ω_dm^0.3 (× 0.25 without dark matter), set by physics; it only feeds the Drake N display. Actual stars are formed galaxy by galaxy.')]},
dfp:{v:[0.01,0.1,0.5],m:['drakeN','civ'],p:[
 XL('식: 질량 0.08~3 M☉ 별은 확률 fₚ × x³으로 행성계를 얻습니다. x = ([Fe/H] − [Fe/H]crit − 0.4)/0.7 (0~1, 최소 확률 2%)라서 금속이 태양의 40%보다 적으면 급히 줄어듭니다. 가까운 쌍성에서도 줄어듭니다.','Formula: stars of 0.08–3 M☉ get a planetary system with probability fₚ × x³, where x = ([Fe/H] − [Fe/H]crit − 0.4)/0.7 (0–1, at least 2%), so it drops quickly below 40% of solar metallicity. Close binaries also reduce it.'),
 XL('드레이크: N에 fₚ × (임계 금속량 보정)이 곱해집니다.','Drake: N is multiplied by fₚ × the metallicity correction.')]},
dne:{v:[0.04,0.1,1,4],m:['pHz','drakeN','civ'],p:[
 XL('식: 행성계마다 생명 가능 지대 행성 수를 평균 nₑ의 푸아송 분포에서 뽑습니다. 기본 0.4면 33%의 행성계가 하나 이상을 가집니다.','Formula: each system draws its habitable-zone planets from a Poisson distribution of mean nₑ; 0.4 gives 33% of systems at least one.')]},
dfl:{v:[1e-6,1e-3,0.1,1],m:['q0','drakeN','civ'],p:[
 XL('식: 생명 가능 지대의 암석 행성마다 생명이 생길 확률 = min(1, 1.2 × fₗ). 여기에 물리 요인(수소 비율, 탄소·산소, 원자 구성)이 곱해집니다.','Formula: each rocky habitable-zone planet gets life with probability min(1, 1.2 × fₗ), times the physics factors (hydrogen, carbon/oxygen, atomic make-up).')]},
dfi:{v:[1e-6,1e-3,0.01,0.5],m:['q1','hs5','drakeN','civ'],p:[
 XL('식: 생명이 생긴 행성이 지적 생명에 이를 확률은 min(1, 5.4 × fᵢ)를 어려운 단계 모형과 합쳐 계산합니다. 태양형 별(창 50억 년)에서 정확히 fᵢ가 되도록 단계 평균 시간을 맞추므로, 수명이 짧은 무거운 별에서는 훨씬 낮고 긴 왜성에서는 높습니다.','Formula: the chance that life becomes intelligent combines min(1, 5.4 × fᵢ) with the hard-steps model, calibrated so a Sun-like star (5 Gyr window) gives exactly fᵢ; short-lived massive stars score far lower and long-lived dwarfs higher.')]},
dfc:{v:[1e-6,1e-3,0.01,0.5],m:['q2','drakeN','civ'],p:[
 XL('식: 지적 생명이 기술 문명이 될 확률 = min(1, 5.4 × f꜀). 통과한 행성만 문명 후보가 됩니다.','Formula: intelligence becomes a technological civilization with probability min(1, 5.4 × f꜀); only those planets become civilization candidates.')]},
dL:{v:[1e3,1e4,1e8,1e10],m:['dLf','drakeN'],p:[
 XL('식: 문명마다 정해진 남은 수명에 L/10⁶년을 곱합니다. 길면 우주 시대를 넘어 은하를 식민화할 시간이 생기고, 짧으면 금방 사라집니다. 양성자 붕괴가 켜져 있으면 그 시점이 상한입니다.','Formula: each civilization’s remaining lifetime is multiplied by L/10⁶ yr; long lives allow galactic colonization, short ones vanish quickly. Proton decay, if on, caps it.')]},
hs:{v:[1,2,6,8],m:['hs5','hs15','hs30','civ'],p:[
 XL('식: 지적 생명까지 n개의 어려운 단계를 차례로 넘어야 하고, 각 단계 시간은 평균 a인 지수 분포입니다. 행성의 거주 가능 기간 W(별이 밝아져 바다가 증발할 때까지 − 0.5 Gyr) 안에 모두 끝날 확률 = 얼랑 누적분포 P(n, W/a). a는 지구(W = 50억 년)에서 fᵢ가 나오도록 맞춥니다.','Formula: intelligence needs n hard steps, each exponentially distributed with mean a; the chance of finishing within a planet’s habitable window W (until the brightening star evaporates its oceans, minus 0.5 Gyr) is the Erlang CDF P(n, W/a), with a fitted so Earth (W = 5 Gyr) gives fᵢ.'),
 XL('결과: n이 클수록 수명이 짧은 별에서 확률이 급격히 떨어지고(∝ W^n), 지적 생명이 출현한 시각이 별 수명 끝 쪽으로 몰립니다.','Result: larger n collapses the odds for short-lived stars (∝ W^n) and pushes emergence toward the end of the window.')]},
zc:{v:[-3,-2,-1,0],m:['zc1','zcF','civ'],p:[
 XL('식: 거리 r에서 지구형 행성이 생길 최소 금속량 [Fe/H]crit = 레버 + log₁₀(r/1 AU) (Johnson & Li 2012). 행성계가 생길 확률은 금속량이 레버 값보다 0.95 dex 높은 곳에서 절반이고 그 아래에서 급히 줄며, 생명 가능 지대 거리에서 모자라면 그 지대의 지구형 행성이 없어집니다.','Formula: minimum metallicity for rocky planets at distance r, [Fe/H]crit = lever + log₁₀(r/1 AU) (Johnson & Li 2012); the chance of having planets is half at 0.95 dex above the lever and falls quickly below it, and stars short of metals at the habitable distance lose their habitable rocky planets.'),
 XL('드레이크: fₚ에 금속량 분포에서 계산한 통과 비율이 곱해집니다.','Drake: fₚ is multiplied by the share of stars passing the cut.')]},
dec:{v:[{decOn:false,lab:XL('끔','off')},{decR:0.1,lab:XL('빈도 ×0.1','rate ×0.1')},{decR:2,lab:XL('빈도 ×2','rate ×2')},{decD:2,lab:XL('깊이 ×2','depth ×2')}],m:['decP','decD'],p:[
 XL('식: 문명마다 나이가 10배 늘 때마다(로그 시간) 확률 1 − exp(−1.2 × 빈도)로 퇴보기에 들어갑니다. 깊이는 무작위 12~62% × 깊이 레버(최대 95%), 기간은 나이 × 6~32% × (1.5 − 결속력)입니다.','Formula: per tenfold increase of a civilization’s age, it enters a dark age with probability 1 − exp(−1.2 × rate); depth is a random 12–62% × depth lever (max 95%) and duration is age × 6–32% × (1.5 − cohesion).'),
 XL('결과: 퇴보기 동안 문명의 기술 수준과 영향권이 줄었다가 회복합니다. 끄면 퇴보 없이 성장만 합니다.','Result: during a dark age technology and territory shrink, then recover; off means growth only.')]}
};
const SIMX_E={
G:[XL('중력이 세지면 모든 것이 더 세게 뭉치고 더 빨리 탑니다. 별은 크고 밝지만 금방 꺼지고(10배면 태양 같은 별이 수백만 년 만에 끝납니다), 블랙홀도 커집니다. 반대로 약하면 은하가 늦게 생기고, 태양만 한 별은 불이 붙지 않습니다.','Stronger gravity makes everything clump harder and burn faster: stars shine bright but die young (×10 ends a Sun-like star in a few million years). Weaker gravity delays galaxies and a Sun-mass star never ignites.')],
dm:[XL('암흑물질은 은하가 자랄 "보이지 않는 뼈대"입니다. 많으면 은하가 일찍, 빽빽하게 생기고, 적으면 늦게 드문드문 생깁니다. 아예 없으면 은하가 거의 생기지 않습니다.','Dark matter is the invisible scaffolding galaxies grow on. More of it means early, crowded galaxies; less means late, sparse ones, and with none almost no galaxies form.')],
bary:[XL('별과 행성을 만드는 "재료"의 양입니다. 많으면 은하가 일찍 생기고 별이 많이 태어납니다. 적으면 별이 드문 텅 빈 우주가 됩니다.','The amount of raw material for stars and planets. More means early galaxies and many stars; less means a sparse, empty universe.')],
de:[XL('공간을 밀어내는 힘입니다. 크게 키우면 우주가 너무 빨리 벌어져 은하가 뭉칠 틈이 줄고, 음수로 만들면 우주가 다시 쪼그라들어 "빅 크런치"로 끝납니다.','The push of empty space. Too much spreads the universe out before galaxies can gather; negative values pull it back into a Big Crunch.')],
w:[XL('암흑 에너지가 시간이 지나며 세지는지 약해지는지를 정합니다. −1보다 작으면 점점 세져서 결국 은하·별·원자까지 찢어지는 "빅 립"이 옵니다. −1보다 크면 점점 약해집니다.','Whether dark energy grows or fades over time. Below −1 it keeps growing until it tears apart galaxies, stars and atoms (Big Rip); above −1 it fades.')],
k:[XL('우주 공간이 공처럼 휘었는지(음수), 말안장처럼 휘었는지(양수)입니다. 공처럼 닫히면 팽창이 느려져 지금 온도까지 더 오래 걸리고, 말안장처럼 열리면 팽창이 빨라 은하가 조금 늦게 생깁니다.','Whether space curves like a ball (negative) or a saddle (positive). Closed space slows expansion; open space speeds it up and galaxies form a bit later.')],
Q:[XL('빅뱅 직후 생긴 "주름"의 크기입니다. 주름이 커야 물질이 모여 은하가 됩니다. 작게 하면 은하가 거의 안 생기고, 크게 하면 은하가 훨씬 일찍 생깁니다.','The size of the wrinkles left after the Big Bang. Bigger wrinkles let matter gather into galaxies; tiny ones leave almost no galaxies.')],
fus:[XL('별이 연료 1g으로 얼마나 많은 에너지를 내는지입니다. 2배면 모든 별이 2배 오래 삽니다. 별이 오래 살수록 생명이 진화할 시간도 길어집니다.','How much energy a star gets per gram of fuel. ×2 makes every star live twice as long, giving life more time to evolve.')],
alpha:[XL('전기력의 세기입니다. 아주 조금(±4%)만 바뀌어도 별 속에서 탄소나 산소가 거의 안 만들어져 생명이 어려워집니다. 물이 얼고 끓는 온도도 바뀌어서 생명이 살 수 있는 행성 위치가 달라집니다.','The strength of electric force. Just ±4% nearly stops stars from making carbon or oxygen, and it also shifts the temperatures where water is liquid, moving the habitable zone.')],
rad:[XL('빛처럼 빠른 입자들의 양입니다. 많으면 초기 우주가 너무 빨리 팽창해 헬륨이 많아지고, 물질이 뭉치기 시작하는 시점이 늦어져 은하도 늦게 생깁니다.','The amount of light-speed particles. More of it speeds early expansion (more helium) and delays the moment matter can clump, so galaxies come late.')],
mnu:[XL('중성미자는 아주 빠르게 날아다니며 작은 덩어리를 흩어 버립니다. 무거워질수록 이 효과가 커져 작은 은하가 잘 안 자랍니다.','Neutrinos zip around and smear out small clumps. The heavier they are, the more small galaxies are held back.')],
weak:[XL('중성자를 양성자로 바꾸는 힘입니다. 약하면 우주가 헬륨으로 가득 차서 별이 밝고 짧게 살고, 강하면 거의 수소뿐이 됩니다. 어느 쪽이든 많이 바뀌면 초신성이 터지지 못해 무거운 원소가 덜 퍼집니다.','The force that turns neutrons into protons. Weaker fills the universe with helium (bright, short-lived stars); stronger leaves nearly pure hydrogen. Big changes either way make supernovae fizzle, spreading fewer heavy elements.')],
strong:[XL('원자핵을 붙잡는 힘입니다. 우주에서 가장 예민한 레버 중 하나입니다. 4%만 약해져도 별이 수소를 태울 수 없어 아예 빛나지 못하고, 0.5%만 어긋나도 탄소·산소가 수십 배 줄어 생명이 거의 안 생깁니다.','The force holding nuclei together, one of the touchiest levers. 4% weaker and stars cannot burn hydrogen at all; just 0.5% off cuts carbon or oxygen tens of times, and life becomes rare.')],
me:[XL('전자의 무게입니다. 무거우면 별이 밝고 짧게 살고, 물이 액체인 온도가 올라갑니다. 2.5배쯤 넘으면 수소가 전자를 삼켜 중성자로 바뀌어 별이 빛날 수 없습니다.','The mass of the electron. Heavier electrons make bright, short-lived stars and raise water’s liquid temperatures; past ~2.5× hydrogen swallows its electron and stars cannot shine.')],
gw:[XL('서로 도는 별 쌍이 시공간의 물결(중력파)로 에너지를 잃고 결국 충돌하게 하는 현상입니다. 끄면 중성자별·블랙홀 쌍이 영원히 돌기만 하고, 그 충돌에서 나오는 금·백금도 생기지 않습니다.','Ripples in spacetime that drain orbiting pairs until they collide. Off, neutron-star and black-hole pairs circle forever, and the gold and platinum from their collisions never form.')],
hawk:[XL('블랙홀이 아주아주 천천히 증발하는 현상입니다. 태양만 한 블랙홀도 10⁶⁷년이 걸립니다. 끄면 블랙홀이 영원히 남습니다.','Black holes evaporate extremely slowly (10⁶⁷ years for a Sun-mass one). Off, black holes last forever.')],
pdLog:[XL('양성자가 언젠가 부서진다는 가설입니다. 켜면 설정한 시간이 지나면서 다 타 버린 별(백색왜성·중성자별)까지 서서히 사라지고, 문명도 그 전에 끝납니다.','The idea that protons eventually decay. On, even dead stars (white dwarfs, neutron stars) fade away after the chosen time, and civilizations end before then.')],
dnp:[XL('중성자가 양성자보다 얼마나 무거운지입니다. 줄이면 헬륨이 많아져 별이 짧게 살고, 너무 줄이거나 너무 늘리면 별의 첫 핵융합 반응이 막혀서 별이 빛나지 못합니다.','How much heavier the neutron is than the proton. Less means more helium and shorter stellar lives; too little or too much blocks the first fusion step so stars cannot shine.')],
hoyle:[XL('별 속에서 헬륨 3개가 탄소로 합쳐지게 돕는 "문"의 높이입니다. 이 문이 조금만 어긋나도 탄소나 산소가 거의 안 생겨서 생명이 드물어집니다.','The height of the "door" that lets three heliums fuse into carbon inside stars. Shift it slightly and carbon or oxygen nearly vanish, making life rare.')],
ns:[XL('빅뱅의 주름이 작은 크기와 큰 크기 중 어디에 더 몰렸는지입니다. 키우면 작은 은하가 빨리 자라고, 너무 키우면(1.25 이상) 원시 블랙홀이 잔뜩 생깁니다.','Whether the Big Bang wrinkles favor small or large scales. Raising it makes small galaxies grow fast; above ~1.25 it floods the universe with primordial black holes.')],
mwdm:[XL('암흑물질 알갱이의 무게입니다. 가벼우면 빨리 날아다니며 작은 덩어리를 지워서 작은 은하가 사라지고, 무거우면 지금 우리 우주와 같습니다.','The mass of a dark-matter particle. Light ones fly fast and erase small clumps, wiping out dwarf galaxies; heavy ones behave like our universe.')],
pbh:[XL('빅뱅 직후 생긴 블랙홀이 암흑물질의 일부라는 가설입니다. 비율을 키울수록 작은 은하가 빨리 생깁니다.','The idea that black holes from the Big Bang are part of dark matter. The bigger the share, the faster small galaxies form.')],
wh:[XL('블랙홀을 거꾸로 돌린 천체로, 물질을 내뿜기만 합니다. 켜면 원시 화이트홀이 은하 근처에서 터지고, 오래된 블랙홀도 결국 화이트홀로 바뀌어 터집니다.','Time-reversed black holes that only spit matter out. On, primordial white holes erupt near galaxies and old black holes eventually burst as white holes.')],
wm:[XL('먼 은하 둘을 잇는 시공간의 지름길입니다. 켜면 은하 사이에 웜홀이 생기고, 크게 발전한 문명이 이를 건너 먼 은하로 퍼집니다.','Shortcuts through spacetime between distant galaxies. On, wormholes link galaxies and advanced civilizations use them to spread.')],
imf:[XL('새로 태어나는 별 중 무거운 별이 얼마나 많은지입니다. 숫자를 줄이면 무거운 별이 많아져 초신성과 무거운 원소가 늘고, 키우면 작고 어두운 별만 가득해집니다.','How many newborn stars are heavy. Lower values mean more massive stars, supernovae and heavy elements; higher values fill galaxies with small, dim stars.')],
tov:[XL('중성자별이 버틸 수 있는 최대 무게입니다. 낮추면 중성자별이 바로 블랙홀이 되어 버리고, 높이면 충돌한 중성자별도 블랙홀이 안 되고 남습니다.','The heaviest a neutron star can be. Lower it and neutron stars collapse straight into black holes; raise it and even merged neutron stars survive.')],
cs:[XL('우주 초기에 생겼을지 모르는 아주 가늘고 무거운 "끈"입니다. 켜면 끈 뒤의 은하가 두 개로 보이고, 끈이 지나간 자리에서 별이 일찍 생기기도 합니다.','Thin, heavy strings that may have formed in the early universe. On, galaxies behind them appear doubled, and their wakes can spark early stars.')],
qs:[XL('중성자별이 더 압축되어 "쿼크"로 된 별이 된다는 가설입니다. 켜면 새로 생긴 중성자별 중 설정한 비율이 더 작은 쿼크별로 바뀝니다.','The idea that neutron stars can squeeze into stars of free quarks. On, that share of new neutron stars turns into smaller quark stars.')],
mp:[XL('양성자의 무게입니다. 무거우면 같은 질량의 별이 훨씬 무거운 별처럼 밝게 타고 금방 꺼집니다(2배면 태양 같은 별 수명이 1억 년). 가벼우면 별이 어둡고 아주 오래 삽니다.','The proton’s mass. Heavier protons make a star burn like a much heavier one (×2: a Sun-like star lives only 100 million years); lighter ones give dim, long-lived stars.')],
qd:[XL('양성자와 전자의 전기량이 아주 조금 다를 때입니다. 그러면 모든 원자에 전기가 조금씩 남아 서로 밀어냅니다. 그 밀어내는 힘이 중력보다 커지면 가스가 뭉치지 못해 별도 은하도 하나도 안 생깁니다.','When proton and electron charges differ ever so slightly, every atom keeps a tiny charge and pushes the others away. Once that push beats gravity, gas cannot clump and no stars or galaxies form.')],
nsym:[XL('원자핵이 양성자와 중성자를 비슷한 수로 맞추려는 힘입니다. 바뀌면 원소마다 양성자·중성자 비율이 달라지고, 너무 약해지면 질소가 불안정해져 생명 재료가 줄어듭니다.','How strongly nuclei prefer equal protons and neutrons. Changing it shifts each element’s make-up; too weak and nitrogen becomes unstable, cutting the building blocks of life.')],
nr0:[XL('원자핵의 크기입니다. 크면 양성자끼리 덜 밀어내서 더 무거운 원소까지 안정해지고, 작으면 무거운 원소가 줄고 질소도 불안정해질 수 있습니다.','The size of nuclei. Larger nuclei ease proton repulsion so heavier elements stay stable; smaller ones lose heavy elements and can destabilize nitrogen.')],
nsurf:[XL('원자핵 겉면이 서로 붙잡는 힘입니다. 세면 무거운 원소가 잘 안 쪼개지고, 너무 바뀌면 산소 같은 가벼운 원소까지 불안정해져 생명이 어려워집니다.','How tightly a nucleus’s surface holds together. Stronger resists splitting of heavy elements; extreme values can make even oxygen unstable.')],
npair:[XL('원자핵 속 입자들이 짝을 지으려는 힘입니다. 조금만(약 2.4%) 세져도 질소가 탄소로 바뀌어 버려 단백질·DNA 재료가 사라지고, 생명이 생길 확률이 크게 줄어듭니다.','How strongly nuclear particles pair up. Just ~2.4% stronger and nitrogen turns into carbon, removing protein and DNA ingredients and slashing the chance of life.')],
bhe:[XL('헬륨 원자핵이 얼마나 단단하게 묶였는지입니다. 단단할수록 별이 같은 연료로 더 많은 에너지를 얻어 오래 삽니다.','How tightly helium is bound. Tighter binding gives stars more energy from the same fuel, so they live longer.')],
be8:[XL('베릴륨-8이 얼마나 빨리 쪼개지는지입니다. 안정하게 만들면 탄소가 아주 쉽게 생기고, 더 불안정하게 만들면 탄소가 거의 안 생겨 생명이 어려워집니다.','How quickly beryllium-8 falls apart. Make it stable and carbon forms easily; make it less stable and carbon nearly disappears.')],
co:[XL('별 속에서 탄소가 산소로 바뀌는 속도입니다. 너무 빠르면 탄소가 다 산소가 되고, 너무 느리면 산소(물)가 부족합니다. 생명에는 둘 다 필요해서 적당해야 합니다.','How fast carbon turns into oxygen in stars. Too fast leaves no carbon, too slow leaves little oxygen (water); life needs both.')],
eg:[XL('전자 한 자리에 몇 개가 들어갈 수 있는지입니다. 우리 우주는 2개입니다. 바꾸면 원자들이 결합하는 방식이 달라져 탄소 화학이 어려워지고, 별의 수명도 바뀝니다.','How many electrons fit in one slot (2 in our universe). Changing it alters how atoms bond, making carbon chemistry harder, and changes stellar lifetimes.')],
dR:[XL('우리은하 같은 은하에서 1년에 태어나는 별의 수입니다. 직접 조절하지 않고, 위의 물리 법칙(물질 양, 주름 크기, 중력 등)으로 자동으로 정해집니다.','Stars born per year in a Milky-Way-like galaxy. It is not set directly but follows from the physical laws above.')],
dfp:[XL('별이 행성을 가질 확률입니다. 낮추면 행성 없는 별이 늘어 생명과 문명도 그만큼 줄어듭니다.','The chance that a star has planets. Lower it and life and civilizations drop in proportion.')],
dne:[XL('행성을 가진 별 하나에 생명이 살 만한 행성이 몇 개 있는지입니다. 늘리면 생명이 생길 무대가 많아집니다.','How many life-friendly planets each planetary system has. More means more stages for life.')],
dfl:[XL('살 만한 행성에서 실제로 생명이 생길 확률입니다. 여기에 물리 법칙(탄소·산소, 수소 양 등) 효과가 함께 곱해집니다.','The chance life actually starts on a suitable planet, multiplied by physics effects such as carbon, oxygen and hydrogen supply.')],
dfi:[XL('생명이 지능을 가진 생명으로 진화할 확률입니다. 오래 사는 작은 별 주변에서는 더 높고, 금방 꺼지는 큰 별 주변에서는 훨씬 낮습니다.','The chance life evolves intelligence. Higher around long-lived small stars, much lower around short-lived big ones.')],
dfc:[XL('지적 생명이 기술 문명을 이룰 확률입니다. 낮추면 문명이 드물어집니다.','The chance intelligence builds a technological civilization. Lower means fewer civilizations.')],
dL:[XL('문명이 얼마나 오래 유지되는지입니다. 길면 은하 전체로 퍼질 시간이 생기고, 짧으면 금방 사라집니다.','How long civilizations last. Long lives let them spread across galaxies; short ones vanish quickly.')],
hs:[XL('지능이 생기기까지 넘어야 하는 "어려운 고비"의 수입니다. 고비가 많을수록 금방 꺼지는 큰 별 주변에서는 지능이 거의 안 생기고, 오래 사는 별에서만 생깁니다.','How many "hard steps" life must pass to become intelligent. More steps mean intelligence almost only appears around long-lived stars.')],
zc:[XL('지구 같은 행성이 생기려면 별에 무거운 원소가 얼마나 있어야 하는지입니다. 기준을 높이면 행성이 생기는 별이 줄어듭니다.','How many heavy elements a star needs to form Earth-like planets. A higher bar means fewer stars get them.')],
dec:[XL('문명이 중간에 쇠퇴하는 "암흑기"입니다. 빈도를 올리면 더 자주, 깊이를 올리면 더 크게 무너졌다가 회복합니다. 끄면 쇠퇴 없이 성장만 합니다.','Dark ages when civilizations decline. Higher rate means more often, higher depth means harder falls before recovery; off means growth only.')]
};
function infBtn(k,name){return LINFO[k]?'<button class="lInf" data-inf="'+k+'" aria-label="'+esc(name)+_t[2204]:'';}
function openInf(k,name){const o=LINFO[k];if(!o)return;$('liDocH').textContent=name;
  $('liDocB').innerHTML=o.p.map(p=>{const m=/^([^:：]{1,26})[:：]\s*/.exec(p);return'<p>'+(m?'<b>'+esc(m[1])+'</b> · '+esc(p.slice(m[0].length)):esc(p))+'</p>';}).join('')+
   (SIMX[k]?simxHtml(k):o.l.length?_t[2205]+o.l.map(a=>'<li><a href="'+esc(a[1])+'" target="_blank" rel="noopener noreferrer">'+esc(a[0])+' ↗</a></li>').join('')+'</ul>':'')+
   (PAPERS[k]?'<h3>'+XL('관련 논문 (학술지 게재 · arXiv)','Papers (peer-reviewed · arXiv)')+'</h3><ul class="infL infP">'+PAPERS[k].map(a=>'<li><a href="'+esc(a[1])+'" target="_blank" rel="noopener noreferrer">'+esc(a[0])+' ↗</a></li>').join('')+'</ul>':'');
  $('lawDoc').hidden=false;$('liDocX').focus();}
document.addEventListener('click',e=>{const b=e.target.closest('[data-inf]');if(b){e.preventDefault();e.stopPropagation();const row=b.closest('.lh'),nm=row&&row.querySelector('b')?row.querySelector('b').firstChild.textContent.trim():'';openInf(b.dataset.inf,nm);return;}
  if(e.target.id==='lawDoc'||e.target.id==='liDocX')$('lawDoc').hidden=true;},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('lawDoc').hidden){$('lawDoc').hidden=true;e.stopPropagation();}},true);
window.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'&&e.target.type!=='range')return;if(e.target.tagName==='SELECT'||!$('ivp').hidden||!$('ivWarn').hidden)return;if(!V.started)return;
  if(e.code==='Space'){e.preventDefault();V.playing=!V.playing;syncPlay();}
  if(e.key==='+'||e.key==='='){V.sv=clamp(V.sv+SV_STEP,0,1);syncSpeed();}if(e.key==='-'){V.sv=clamp(V.sv-SV_STEP,0,1);syncSpeed();}
  if(e.key==='ArrowLeft'){seekTo(Math.max(0,VT()-Math.max(VT()*0.05,1e-3)),true);}if(e.key==='ArrowRight'&&V.replay){seekTo(VT()+Math.max(VT()*0.05,1e-3),true);}
  if(e.key==='Escape'&&!momEl.hidden){V.playing=true;syncPlay();return;}
  if(e.key==='Escape'){if(V.placing){V.placing=false;toast(_t[2206]);}else if(V.panel)closePanel();else hideInfo();}});

/* ---------- 컨트롤 ---------- */
const sp=$('speed');
function setAuto(on){if(V.auto===on)return;V.auto=on;const b=$('autoBtn');b.setAttribute('aria-checked',on);document.body.classList.toggle('auto-speed',on);if(!on&&V.autoSpd>0){const lv=Math.log10(V.autoSpd*1000);V.sv=logSv(lv);sp.value=V.sv*SV_RES;}$('speedTxt').textContent=speedText();}
$('autoMode').onchange=e=>{V.autoMode=+e.target.value;toast(_t[2207]+AUTO_NAME[V.autoMode]+(V.autoMode===0?_t[2208]:V.autoMode===2?_t[2209]:_t[2210]));};
$('autoBtn').onclick=()=>{setAuto(!V.auto);if(V.auto){V.ff=null;toast(_t[2211]);}};
function syncSpeed(){sp.value=V.sv*SV_RES;$('speedTxt').textContent=speedText();}
sp.addEventListener('input',()=>{V.sv=sp.value/SV_RES;V.ff=null;V.tDebt=0;V.realRate=null;setAuto(false);$('speedTxt').textContent=speedText();});
$('slower').onclick=()=>{setAuto(false);V.sv=clamp(V.sv-SV_STEP,0,1);V.ff=null;syncSpeed();};
$('faster').onclick=()=>{setAuto(false);V.sv=clamp(V.sv+SV_STEP,0,1);V.ff=null;syncSpeed();};
function syncPlay(){const b=$('play');b.innerHTML=V.playing?_t[2212]:_t[2213];if(V.playing&&!momEl.hidden)momHide();}
/* ---------- 중요한 순간: 큰 사건에서 멈추고 설명. 켜고 끄는 단추는 시간 바에 있음 (글은 moment.js, 우주를 시작한 뒤에 받음) ---------- */
const momEl=$('mom'),MOM={on:true,q:[],seen:{},e:null,n:0};try{MOM.on=localStorage.getItem('uni-autopause')!=='0';}catch(e){}
const momLoad=()=>{if(typeof MOMENT!=='undefined'||MOM.ld)return;MOM.ld=1;const s=document.createElement('script');s.src='moment.js?v='+(window.UNI_VER||'');s.onerror=()=>{s.remove();MOM.ld=0;};document.head.appendChild(s);};
function momSet(v,quiet){MOM.on=v;MOM.q.length=0;$('momBtn').setAttribute('aria-checked',v);try{localStorage.setItem('uni-autopause',v?'1':'0');}catch(e){}if(v&&V.started)momLoad();if(!quiet)toast(v?XL('중요한 순간에 멈추고 설명합니다','Pauses to explain important moments'):XL('중요한 순간에도 멈추지 않습니다','No longer pauses at important moments'));}
function momReset(){MOM.q.length=0;MOM.n=0;MOM.w=0;MOM.seen={};momEl.hidden=true;if(MOM.on)momLoad();}
function momHide(){momEl.hidden=true;}
const momLive=()=>!(!MOM.on||V.ff||V.ended||!V.started||S.t>=T_END||window.__GVIEW||document.body.classList.contains('gLocked')||!$('lawDoc').hidden||walkOn()||(typeof ANIM!=='undefined'&&ANIM.live)||(typeof HOME!=='undefined'&&HOME.touring));
function momScan(L,i){for(;i<L.length;i++){const e=L[i],k=e.w2?null:MOMENT.of(e);if(k&&!MOM.seen[k]&&!evErased(e)){MOM.seen[k]=1;MOM.q.push([k,e]);}}} /* 같은 종류는 우주마다 한 번만 */
/* 시간을 한 조각 보낼 때마다 새 사건을 훑어, 중요한 사건이 있으면 남은 시간을 버리고 바로 멈춤 → 카드가 사건이 일어난 그때에 뜸 */
function momStop(){if(S.fresh.length<MOM.n)MOM.n=0;momScan(S.fresh,MOM.n);MOM.n=S.fresh.length;return MOM.q.length>0;}
/* 설명 글(moment.js)을 받는 중이면 잠깐 기다림 (길어도 1.5초) */
const momWait=()=>typeof MOMENT==='undefined'&&MOM.ld&&performance.now()-(MOM.w=MOM.w||performance.now())<1500;
function momCheck(ev){const ff=MOM.ff;MOM.ff=!!V.ff;MOM.n=0; /* 빨리 감는 동안과 막 도착한 순간의 사건은 건너뜀 */
  if(ff||typeof MOMENT==='undefined'||!momLive()){MOM.q.length=0;return;}
  momScan(ev,0);if(V.playing&&!tlDrag&&MOM.q.length)momShow(...MOM.q.shift());}
function momShow(k,e){const X=MOMENT.row(k,EN),L=COS.lnaOfT(e.t),z=Math.exp(-L)-1,T=photonT(L,LAW.me);MOM.e=e;V.playing=false;syncPlay();
  const go=e.ref&&e.wx!=null;
  momEl.innerHTML='<div class="momTag">'+XL('중요한 순간','Important moment')+'</div><h2 class="ih" id="momT">'+esc(e.title)+'</h2><div class="ity">'+XL('우주 나이 ','Age ')+fmtGyr(e.t)+(z>0.05&&z<3000?' · z '+(z<10?z.toFixed(1):z.toFixed(0)):'')+(T>1e-3&&T<1e30?' · '+XL('우주의 온도 ','cosmic temperature ')+(T>=1e5?sci(T,2):T>=100?Math.round(T).toLocaleString():T.toPrecision(3))+' K':'')+'</div>'+
    '<p>'+X[0]+'</p>'+(e.detail?'<p class="momD">'+esc(e.detail)+'</p>':'')+'<h3>'+XL('왜 중요할까','Why it matters')+'</h3><p>'+X[1]+'</p>'+(X[2]?'<h3>'+XL('해볼 것','Try this')+'</h3><p>'+X[2]+'</p>':'')+
    '<div class="momB"><button class="primary" id="momGo">'+XL('계속 보기','Continue')+'</button>'+(go?'<button class="act" id="momAt">'+XL('그 자리로 가기','Go there')+'</button>':'')+'<label class="momC"><input type="checkbox" id="momOff"> '+XL('이런 순간에 멈추지 않기','Do not pause at such moments')+'</label></div>';
  momEl.hidden=false;momEl.scrollTop=0;$('momGo').focus({preventScroll:true});}
$('momBtn').onclick=()=>momSet(!MOM.on);$('momBtn').setAttribute('aria-checked',MOM.on);
momEl.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const off=$('momOff').checked,E1=MOM.e;let o=E1&&E1.ref;momHide();if(o&&o.kind==='gal'&&o.dead&&o.mergedInto)o=o.mergedInto;if(off)momSet(false,true);
  if(b.id==='momAt'&&o){showInfo(o);if(selPos(o))flyTo(o);else{V.follow=null;V.anim={t0:performance.now(),dur:900,cx0:V.cx,cy0:V.cy,s0:V.scale,s1:V.scale,fixed:[E1.wx,E1.wy],o:null};}toast(XL('멈춘 상태입니다. 재생을 누르면 이어집니다.','Paused. Press play to carry on.'));}else{V.playing=true;syncPlay();}});
$('play').onclick=()=>{if(!V.replay&&S.t>=T_END){toast(_t[2214]);return;}V.playing=!V.playing;syncPlay();};
let toastT=0;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2800);}

/* ---------- 패널 ---------- */
const panel=$('panel');panel.addEventListener('pointerdown',holdOn);['pointerup','pointercancel','pointerleave'].forEach(ev=>panel.addEventListener(ev,holdOff));
document.querySelectorAll('#topbtns button').forEach(b=>b.onclick=()=>{const p=b.dataset.panel;if(V.panel===p){closePanel();return;}openPanel(p);});
function closePanel(){panel.hidden=true;V.panel=null;document.querySelectorAll('#topbtns button').forEach(b=>b.classList.remove('on'));}
function openPanel(p){info.hidden=true;V.panel=p;panel.hidden=false;document.querySelectorAll('#topbtns button').forEach(b=>b.classList.toggle('on',b.dataset.panel===p));renderPanel();}
let navRefs=[];
const MK={M:1,feh:0,q:0,name:'',gal:null};
function liveGals(){return AL('galaxies').filter(g=>!g.dead&&g.formed);}
function defaultGal(){const s=V.sel;if(s){const g=s.kind==='gal'?s:s.g;if(g&&!g.dead&&g.formed)return g;}
  if(S.mw&&!S.mw.dead&&S.mw.formed)return S.mw;let best=null,bd=1e9;for(const g of liveGals()){const [sx,sy]=toS(g.x,g.y);const d=Math.hypot(sx-W/2,sy-H/2)-Math.log10(g.Ms+1)*3;if(d<bd){bd=d;best=g;}}return best;}
const mSlider=v=>Math.pow(10,lerp(-2,Math.log10(300),v)),mSliderInv=M=>(Math.log10(M)+2)/(Math.log10(300)+2);
/* 초월적 능력 설정 (게임 중 패널 · 모드 선택 화면 공용) */
function xtCtl(mode){
    const tg=(id,on,label,desc)=>'<button class="tog" data-tog="'+id+'" aria-pressed="'+on+'"><span><b>'+label+'</b><small>'+desc+'</small></span><i></i></button>';
    const sl=(key,label,val,txt,dis)=>'<div class="sl xs'+(dis?' off':'')+'"><span>'+label+'</span><input type="range" min="0" max="1000" value="'+Math.round(val)+'" data-xt="'+key+'"'+(dis?' disabled':'')+' aria-label="'+label+'"><b>'+txt+'</b></div>';
    const F=XT.ftl,T=XT.tm,W=XT.fw;let h='';
    h+=(mode?'':_t[2215])+_t[2216];
    h+='<div class="grp">'+tg('xftl',F.on,_t[2217],_t[2218])+
      sl('ftl.k',_t[2219],(F.k-0.5)/3.5*1000,'K ≥ '+F.k.toFixed(2),!F.on)+sl('ftl.p',_t[2220],F.p*1000,Math.round(F.p*100)+'%',!F.on)+sl('ftl.v',_t[2221],Math.log10(F.v)/4*1000,cMul(F.v),!F.on)+'</div>';
    h+='<div class="grp" style="margin-top:12px">'+tg('xtm',T.on,_t[2222],_t[2223])+
      sl('tm.k',_t[2219],(T.k-0.5)/3.5*1000,'K ≥ '+T.k.toFixed(2),!T.on)+sl('tm.p',_t[2220],T.p*1000,Math.round(T.p*100)+'%',!T.on)+sl('tm.max',_t[2224],isFinite(T.max)?(T.max-1)*100:1000,isFinite(T.max)?_t[2225]+T.max+_t[772]:_t[2226],!T.on)+
      '<div class="xcond'+(T.on?'':' off')+_t[2227]+[['end',_t[2228]],['collapse',_t[2229]],['war',_t[2230]],['warStart',_t[2231]],['merge',_t[2232]],['decline',_t[2233]]].map(c=>'<button class="chip'+(T.conds[c[0]]?' on':'')+'" data-xc="'+c[0]+'"'+(T.on?'':' disabled')+'>'+c[1]+'</button>').join('')+'</div></div></div>';
    h+='<div class="grp" style="margin-top:12px">'+tg('xfw',W.on,_t[2234],_t[2235])+
      sl('fw.k',_t[2219],(W.k-0.5)/3.5*1000,'K ≥ '+W.k.toFixed(2),!W.on)+sl('fw.p',_t[2220],W.p*1000,Math.round(W.p*100)+'%',!W.on)+sl('fw.n',_t[2236],Math.log(W.n/0.5)/Math.log(100)*1000,fwN(W.n),!W.on)+sl('fw.e',_t[2237],W.e*1000,Math.round(W.e*100)+'%',!W.on)+_t[2238];
    h+=_t[2239];
    return h;}
function renderPanel(){
  const p=V.panel;let h='';
  if(p==='nav'){navRefs=[];const it=(o,label,sub)=>{navRefs.push(o);return'<button class="row" data-nav="'+(navRefs.length-1)+'"><b>'+esc(label)+'</b><span>'+esc(sub)+'</span></button>';};
    h+=_t[2240]+BOX+_t[2241];
    if(V.ffOn&&S.real&&S.t<T0-0.01)h+=_t[2242]+esc(fmtYears((T0-S.t)*1e9))+'</span></button>';
    if(V.ended)h+=_t[2243];
    if(V.replay)h+=_t[2244]+esc(fmtGyr(S.t))+'</span></button>';
    h+='</div>';
    if(V.favs.size){h+=_t[2245];for(const o of V.favs){const nm=o.kind==='smbh'?(o.g.bhName||_t[1298]):o.name;const sub=o.kind==='gal'?galTypeStr(o).replace(_t[243],''):o.kind==='civ'?_t[1946]+o.species.name:o.kind==='neb'?NEB_KO[o.type]:o.kind==='planet'?_t[2246]+o.star.name:o.kind==='smbh'?_t[2247]:starTypeStr(o,S.t).replace(_rx[23],'');h+=it(o,'★ '+nm,(o.dead?_t[2248]:'')+sub);}h+='</div>';}
    const mine=AL('stars').filter(s=>s.custom);if(mine.length){h+=_t[2249];for(const s of mine)h+=it(s,s.name,starTypeStr(s,S.t).replace(_rx[24],''));h+='</div>';}
    if(S.real){h+=_t[2250];
      for(const g of [S.mw,S.m31,S.lmc,S.gse]){if(!g||g.dead)continue;h+=g.formed?it(g,g.name,galTypeStr(g).replace(_t[243],'')):'<div class="row dis"><b>'+esc(g.name)+_t[2251];}
      if(S.mw&&!S.mw.dead&&S.mw.Mbh>0)h+=it(smbhObj(S.mw),S.mw.bhName,fmtMass(S.mw.Mbh));
      h+=_t[2252];
      for(const d of (S.famousPlan||[])){const s=S.famous[d.key];if(s&&!s.dead)h+=it(s,s.name,starTypeStr(s,S.t).replace(_rx[25],''));else if(s&&s.dead)h+='<div class="row dis"><b>'+esc(s.name)+'</b><span>'+esc(s.goneWhy||_t[78])+'</span></div>';else h+='<div class="row dis"><b>'+esc(d.name)+'</b><span>'+esc(fmtYears((d.tb-S.t)*1e9))+_t[2253];}
      for(const k of ['orion','pleiades','hyades','omega']){const n=S.famous[k];if(n&&!n.dead)h+=it(n,n.name,NEB_KO[n.type]);}
      h+='</div>';}
    const live=liveGals();
    if(live.length){h+=_t[2254];
      const big=live.slice().sort((a,b)=>b.Ms-a.Ms)[0];h+=it(big,_t[2255]+big.name,fmtMass(big.Ms)+' · '+hubbleType(big));
      const bh=live.filter(g=>g.Mbh>0).sort((a,b)=>b.Mbh-a.Mbh)[0];if(bh)h+=it(smbhObj(bh),_t[2256],(bh.bhName||bh.name)+' · '+fmtMass(bh.Mbh));
      const q=live.filter(g=>g.qsoUntil>S.t).sort((a,b)=>b.Mbh-a.Mbh)[0];if(q)h+=it(q,_t[2257]+q.name,fmtMass(q.Mbh));
      const sb=live.slice().sort((a,b)=>b.sfr-a.sfr)[0];if(sb&&sb.sfr>0)h+=it(sb,_t[2258],sb.name+' · '+sb.sfr.toFixed(1)+_t[1291]);
      const mg=live.filter(g=>g.sats.some(x=>!x.dead&&x.merging&&x.merging.ratio<4))[0];if(mg)h+=it(mg,_t[2259]+mg.name,_t[2260]);
      h+='</div>';}
    {const X=AL('exo').filter(o=>S.t>=o.t0&&S.t<o.t1),pick=[...X.filter(o=>o.kind==='wm'&&o.side==='A').slice(0,3),...X.filter(o=>o.kind==='wh').slice(-3),...X.filter(o=>o.kind==='cs').slice(-2)];if(pick.length){h+='<h4>'+XL('지금 우주에 있는 가상의 천체','Hypothetical objects in this universe')+'</h4><div class="grp">';for(const o of pick)h+=it(o,o.name,exoSub(o,S.t));h+='</div>';}
      h+='<h4>'+XL('가상의 천체 구경하기 · 3D와 1인칭','See hypothetical objects · 3D and first person')+'</h4><div class="grp">'+exoDemoRows()+'</div>';}
  }else if(p==='log'){
    h+=_t[2261]+Object.keys(CATKO).map(c=>'<button class="chip'+(V.logCat===c?' on':'')+'" data-cat="'+c+'"><i style="background:'+CATC[c]+'"></i>'+CATKO[c]+'</button>').join('')+'</div><ul class="log" id="logList"></ul>';
  }else if(p==='xt'){
    const t=VT(),cs=AL('civs').filter(c=>c.t0<=t);h+=xtCtl(false);
    const xs=cs.filter(c=>everX(c,t));navRefs=[];
    h+=_t[2262]+xs.length+'</h4>'+(xs.length?'<div class="grp">'+xs.map(c=>{navRefs.push(c);if(civErased(c,t))return'<button class="row" data-nav="'+(navRefs.length-1)+'"><b><i class="dot" style="background:#777"></i> '+esc(c.name)+'</b><span>'+DELH+(civState(c,t).alive?'':_t[2263])+'</span></button>';return'<button class="row" data-nav="'+(navRefs.length-1)+'"><b><i class="dot" style="background:hsl('+c.hue+',85%,62%)"></i> '+esc(c.name)+'</b><span>'+[c.ftl!=null&&c.ftl<=t?(hasFTL(c,t)?_t[2264]+cMul(c.vF)+')':_t[2265]):null,c.tm!=null&&c.tm<=t?(hasTM(c,t)?_t[2266]+(c.tmUses||0)+_t[1303]:_t[2267])+_t[2268]+(c.tmUses||0)+_t[1303]:null,c.fw!=null&&c.fw<=t?(hasFW(c,t)?_t[2234]:_t[2269])+_t[2270]+civHidN(c,t)+_t[2271]:null].filter(Boolean).join(' · ')+(civState(c,t).alive?'':_t[2263])+'</span></button>';}).join('')+'</div>':_t[2272]);
  }else if(p==='make'){
    if(!MK.gal||MK.gal.dead)MK.gal=defaultGal();
    const gals=liveGals().sort((a,b)=>b.Ms-a.Ms).slice(0,40);if(MK.gal&&!gals.includes(MK.gal))gals.unshift(MK.gal);
    h+=_t[2273];
    if(!gals.length)h+=_t[2274];
    else{h+=_t[2275]+gals.map(g=>'<option value="'+g.id+'"'+(g===MK.gal?' selected':'')+'>'+esc(g.name)+' · '+esc(hubbleType(g))+'</option>').join('')+'</select>'+
      _t[2276]+
      _t[2277]+esc(MK.name)+'"></div>'+
      _t[2278]+Math.round(mSliderInv(MK.M)*1000)+'"></div>'+
      _t[2279]+Math.round(MK.feh*100)+'"></div>'+
      _t[2280]+Math.round(MK.q*100)+'"></div>'+
      _t[2281];}
  }else if(p==='set'){
    const tg=(id,on,label,desc)=>'<button class="tog" data-tog="'+id+'" aria-pressed="'+on+'"><span><b>'+label+'</b><small>'+desc+'</small></span><i></i></button>';
    h+=_t[2282]+tg('mode',V.mode==='proper',_t[2283],_t[2284])+tg('dm',V.showDM,_t[2285],_t[2286])+tg('fog',V.showFog,_t[2287],_t[2288])+tg('lab',V.showLabels,_t[2289],_t[2290])+tg('ff',V.ffOn,_t[2291],_t[2292])+'</div>';
    h+=_t[2293]+tg('hq',V.hq!==false,_t[2294],_t[2295])+'</div>';
    {const P=SND.pref;h+=_t[2296]+tg('snd',P.on,_t[2297],_t[2298])+
      _t[2299]+Math.round(P.music*100)+_t[2300]+Math.round(P.music*100)+'</b></div>'+
      _t[2301]+Math.round(P.sfx*100)+_t[2302]+Math.round(P.sfx*100)+'</b></div></div>';}
    h+=_t[2303]+Object.keys(CATKO).map(c=>tg('c_'+c,!!V.cats[c],'<i class="dot" style="background:'+CATC[c]+'"></i>'+CATKO[c],c==='birth'||c==='evo'?_t[2304]:'')).join('')+'</div>';
    h+=_t[2305]+esc(lawSummary(LAW))+_t[2306]+S.seed+'</span></button></div>';
  }else if(p==='civ'&&V.civTab==='rel'){
    h+=_t[2307];
    const t=VT(),R=AL('rels').filter(r=>r.t0<=t);navRefs=[];
    const lk=c=>{navRefs.push(c);return'<button class="lnk" data-nav="'+(navRefs.length-1)+'">'+esc(c.name)+'</button>';};
    const PILL={[_t[841]]:'peace',[_t[859]]:'ally',[_t[612]]:'war',[_t[868]]:'merge',[_t[839]]:'end'};
    const card=r=>{const ended=r.tEnd!=null&&r.tEnd<=t,ty=ended?_t[839]:relType(r,t);const ph=r.phases.filter(p=>p[0]<=t);
      return'<div class="rel"><div class="relh">'+lk(r.a)+' <span class="mut">↔</span> '+lk(r.b)+'<span class="pill '+PILL[ty]+'">'+esc(ty===_t[839]?_t[2308]:ty)+'</span></div>'+
      '<ol class="relp">'+ph.map(p=>'<li><span class="ht">'+esc(fmtGyr(p[0]))+'</span>'+esc(p[1]===_t[839]?_t[2309]+p[2]:p[1]+' · '+p[2])+'</li>').join('')+'</ol>'+
      (ended?'':'<div class="mut small">'+fmtYears((t-r.t0)*1e9)+_t[2310])+'</div>';};
    const types=r=>{const s0=new Set();for(const p of r.phases)if(p[0]<=t&&p[1]!==_t[839])s0.add(p[1]);if(r.tEnd!=null&&r.tEnd<=t)s0.add(_t[2308]);else s0.add(_t[2311]);return s0;};
    const RF=[['',_t[2312]],[_t[2311],_t[2311]],[_t[2308],_t[2313]],[_t[841],_t[841]],[_t[859],_t[859]],[_t[612],_t[612]],[_t[868],_t[868]]];
    if(R.length){const cnt=k=>k?R.filter(r=>types(r).has(k)).length:R.length;h+='<div class="chips relF">'+RF.map(f=>{const n=cnt(f[0]);return'<button class="chip'+((V.relF||'')===f[0]?' on':'')+'" data-relf="'+f[0]+'"'+(n||!f[0]?'':' disabled')+'>'+f[1]+' '+n+'</button>';}).join('')+_t[2314];}
    const R2=V.relF?R.filter(r=>types(r).has(V.relF)):R;
    if(R.length&&!R2.length)h+=_t[2315];
    const on=R2.filter(r=>!(r.tEnd!=null&&r.tEnd<=t)),done=R2.filter(r=>r.tEnd!=null&&r.tEnd<=t);
    if(!R.length)h+=_t[2316];
    if(on.length)h+=_t[2317]+on.length+'</h4>'+on.map(card).join('');
    if(done.length)h+=_t[2318]+done.length+'</h4>'+done.slice().reverse().map(card).join('');
  }else if(p==='civ'){
    h+=_t[2319]+(AL('rels').filter(r=>r.t0<=VT()&&!(r.tEnd!=null&&r.tEnd<=VT())).length||'')+'</button></div>';
    h+='<button class="tog" data-tog="civ" aria-pressed="'+V.showCiv+_t[2320];
    h+=_t[2321];
    const t=VT(),L0=AL('civs').filter(c=>c.t0<=t),isX=c=>everX(c,t),isD=c=>!!dkAt(c,t)&&civState(c,t).alive,nX=L0.filter(isX).length,nD=L0.filter(isD).length,L=V.civF==='x'?L0.filter(isX):V.civF==='d'?L0.filter(isD):L0;navRefs=[];
    h+='<div class="chips" style="margin-top:10px"><button class="chip'+(!V.civF?' on':'')+_t[2322]+L0.length+'</button><button class="chip'+(V.civF==='x'?' on':'')+_t[2323]+nX+'</button><button class="chip'+(V.civF==='d'?' on':'')+_t[2324]+nD+'</button></div>';
    if(V.civF==='x'&&!L.length)h+=_t[2325];
    else if(V.civF==='d'&&!L.length)h+=_t[2326]+(LAW.decOn===false?_t[2327]:'')+'</p>';else
    if(!L.length)h+=_t[2328];
    else{const alive=L.filter(c=>civState(c,t).alive),dead=L.filter(c=>!civState(c,t).alive);
      const row=c=>{navRefs.push(c);const st=civState(c,t);if(civErased(c,t))return'<button class="row" data-nav="'+(navRefs.length-1)+'"><b><i class="dot" style="background:#777"></i> '+esc(c.name)+'</b><span>'+(st.alive?_t[1384]:_t[78])+' · '+DELH+'</span></button>';return'<button class="row" data-nav="'+(navRefs.length-1)+'"><b><i class="dot" style="background:hsl('+c.hue+',85%,62%)"></i> '+esc(c.name)+'</b><span>'+(civHid(c,t,'species')?'???':esc(c.species.name))+' · '+(civHid(c,t,'home')?'???':esc(c.planet.name))+' · '+(st.alive?({planet:_t[1387],stellar:_t[2329],galactic:_t[1390]}[st.ph])+' · K≈'+(civHid(c,t,'K')?'???':civPower(c,t).K.toFixed(2)):_t[2330]+esc(c.endWhy)+')')+(hasFTL(c,t)?_t[2331]:c.ftl!=null&&c.ftl<=t?_t[2332]:'')+(hasTM(c,t)?_t[2333]:c.tm!=null&&c.tm<=t?_t[2334]:'')+(isD(c)?_t[1441]:'')+'</span></button>';};
      if(alive.length)h+=_t[2335]+alive.length+'</h4><div class="grp">'+alive.map(row).join('')+'</div>';
      if(dead.length)h+=_t[2336]+dead.length+'</h4><div class="grp">'+dead.slice(-40).reverse().map(row).join('')+'</div>';}
  }else if(p==='fav'){
    navRefs=[];h+=_t[2337];
    if(!V.favs.size)h+=_t[2338];
    else{h+='<div class="grp">';for(const o of V.favs){navRefs.push(o);const i=navRefs.length-1;const nm=o.kind==='smbh'?(o.g.bhName||_t[1298]):o.name;
        const sub=o.kind==='gal'?(o.dead?_t[2339]:galTypeStr(o).replace(_t[243],'')):o.kind==='civ'?(civState(o,VT()).alive?_t[2340]+(civHid(o,VT(),'K')?'???':civPower(o,VT()).K.toFixed(2)):_t[1391]):o.kind==='neb'?NEB_KO[o.type]:o.kind==='planet'?_t[2246]+o.star.name+_t[2341]:o.kind==='smbh'?_t[1926]+fmtMass(o.g.Mbh):starTypeStr(o,S.t).replace(_rx[26],'');
        h+='<div class="favRow"><button class="row" data-nav="'+i+'"><b>★ '+esc(nm)+'</b><span>'+esc(sub)+'</span></button><button class="x2" data-unfav="'+i+_t[2342];}
      h+='</div>';
      const ev=[],aL=allLog();for(let i=aL.length-1;i>=0&&ev.length<30;i--){const e=aL[i];if(e.t>VT())continue;if(isFav(e))ev.push(e);}
      h+=_t[2343]+(ev.length?'<ul class="log">'+ev.map(e=>'<li><i style="background:'+CATC[e.cat]+'"></i><div><div class="lt">'+esc(fmtGyr(e.t))+'</div><b>'+esc(e.title)+'</b><span>'+esc(e.detail||'')+'</span></div></li>').join('')+'</ul>':_t[2344]);}
  }else if(p==='search'){
    h+=_t[2345]+esc(V.srQ||'')+_t[2346]+
      '<div class="chips" id="srCat">'+[['',_t[2312]],['gal',_t[1276]],['star',_t[2347]],['civ',_t[991]],['neb',_t[2348]],['planet',_t[2349]]].concat(AL('exo')&&AL('exo').length?[['exo',XL('가설 천체','Hypothetical objects')]]:[]).map(c=>'<button class="chip'+((V.srCat||'')===c[0]?' on':'')+'" data-srcat="'+c[0]+'">'+c[1]+'</button>').join('')+'</div><div id="srRes"></div>';
  }else if(p==='qa'){h+=qaPanel();
  }else if(p==='about'){h+=_t[2350]+ABOUT+'</div>';}
  panel.innerHTML=_t[2351]+h;
  if(p==='log')renderLog();
  if(p==='qa'){const f=$('qaForm'),inp=$('qaIn');f.addEventListener('submit',e=>{e.preventDefault();const q=inp.value.trim();if(!q)return;qaAsk(q);renderPanel();});
    const qe=$('qaEnd');if(qe)qe.addEventListener('click',()=>{closePanel();showEnding();});
    const cb=$('qaClaude');if(cb)cb.addEventListener('click',()=>{const q=inp.value.trim();if(!q){toast(_t[2352]);inp.focus();return;}qaClaude(q);});}
  if(p==='make')bindMake();
  if(p==='search'){const q=$('srQ');q.addEventListener('input',()=>{V.srQ=q.value;renderSearch();});renderSearch();if(!matchMedia('(pointer:coarse)').matches)q.focus();}
}
let srRefs=[];
function srSub(o,t){return o.kind==='god'?_t[2353]+GOD_GOAL[MODE.godGoal]+_t[2354]+GOD.acts+_t[772]:o.kind==='gal'?galTypeStr(o).replace(_t[243],'')+_t[2355]+fmtMass(o.Ms):o.kind==='civ'?(civState(o,t).alive?_t[1946]+o.species.name+' · K≈'+(civHid(o,t,'K')?'???':civPower(o,t).K.toFixed(2)):_t[2356]+o.species.name):
  o.kind==='neb'?NEB_KO[o.type]+(o.g?' · '+o.g.name:''):o.kind==='smbh'?_t[1926]+fmtMass(o.g.Mbh):o.kind==='planet'?_t[1258]+o.pl.type+' · '+o.star.name+_t[2341]:o.kind==='wh'||o.kind==='wm'||o.kind==='cs'?exoSub(o,t):starTypeStr(o,t)+(o.g?' · '+o.g.name:'');}
function exoSub(o,t){if(o.kind==='cs')return(o.loop?XL('우주 끈 고리','Cosmic string loop'):XL('우주 끈','Cosmic string'))+' · Gμ = '+sci(LAW.cs,2)+(t<o.t1?'':XL(' · 사라짐',' · gone'));const h=o.g?' · '+(liveHost(o.g)||o.g).name:'';if(o.kind==='wh')return XL('화이트홀','White hole')+' · '+fmtMass(o.M)+(t<o.t1?XL(' · 분출 중',' · erupting'):o.rem?XL(' · 블랙홀로 붕괴',' · collapsed to a black hole'):XL(' · 분출 끝',' · eruption over'))+h;
  return XL('웜홀 입구 ','Wormhole mouth ')+o.side+(t<o.t1?' ↔ '+(liveHost(o.other.g)||o.other.g).name:o.pair.state==='cpc'?XL(' · 연대기 보호로 파괴',' · destroyed by chronology protection'):XL(' · 붕괴',' · collapsed'))+h;}
function renderSearch(){const box=$('srRes');if(!box)return;const raw=(V.srQ||'').trim().toLowerCase(),cat=V.srCat||'',t=S.t;srRefs=[];
  const res=[];const test=(o,name,extra,k)=>{if(cat&&cat!==k)return;const n=(name||'').toLowerCase();let sc;
    if(!raw)sc=o.famous||o.key||o.human||o.script?1:0;else if(n===raw)sc=4;else if(n.startsWith(raw))sc=3;else if(n.indexOf(raw)>=0)sc=2;else if(extra&&extra.toLowerCase().indexOf(raw)>=0)sc=1;else return;
    if(!raw&&!sc&&!cat)return;if(V.favs.has(o))sc+=0.5;if(!o.dead)sc+=0.2;res.push([sc,o]);};
  if(godOn())test(GOD,GOD.name,_t[2357]+GOD_GOAL[MODE.godGoal],'');
  for(const g of AL('galaxies')){if(!g.formed||g.dead)continue;test(g,g.name,raw&&raw.length>=2?galTypeStr(g):'','gal');if(g.Mbh>0&&g.bhName)test(smbhObj(g),g.bhName,_t[77],'star');}
  for(const s of AL('stars')){if(s.tb>t)continue;test(s,s.name,raw&&raw.length>=2?starTypeStr(s,t):'','star');}
  for(const n of AL('nebulae')){if(n.tb>t)continue;test(n,n.name,NEB_KO[n.type],'neb');}
  for(const o of AL('exo').filter(o=>o.t0<=t).sort((x,y)=>(y.t1>t)-(x.t1>t)||(x.kind==='wm'?0:1)-(y.kind==='wm'?0:1))){test(o,o.name,(o.kind==='wh'?XL('화이트홀 white hole','white hole'):o.kind==='cs'?XL('우주 끈 cosmic string','cosmic string'):XL('웜홀 wormhole','wormhole'))+' '+(o.g?(liveHost(o.g)||o.g).name:''),'exo');}
  for(const c of AL('civs')){if(c.t0>t||civErased(c,t))continue;test(c,c.name,c.species.name+' '+c.planet.name+' '+c.star.name,'civ');}
  if(cat==='planet'||cat===''){for(const c of AL('civs')){if(c.t0>t)continue;test(planetObj(c.star,c.planet),c.planet.name,_t[2358]+c.star.name,'planet');}
    for(const s of AL('stars')){if(!(s.famous||s.custom||V.favs.has(s))||s.tb>t)continue;const pl=genPlanets(s);if(pl)for(const p of pl)test(planetObj(s,p),p.name,s.name,'planet');}}
  const seen=new Set();const out=res.filter(r=>!seen.has(r[1])&&seen.add(r[1])).sort((a,b)=>b[0]-a[0]);
  const total=out.length,show=out.slice(0,80);
  let h=raw?'<p class="note">'+total.toLocaleString('ko-KR')+_t[2359]+(total>80?_t[2360]:'')+'</p>':(cat?'<p class="note">'+total.toLocaleString('ko-KR')+_t[1161]+(total>80?_t[2360]:'')+_t[2361]:_t[2362]);
  if(!show.length)h+=_t[2363];
  else h+='<div class="grp">'+show.map(([sc,o])=>{srRefs.push(o);const nm=o.kind==='smbh'?o.g.bhName:o.name;return'<button class="row" data-sr="'+(srRefs.length-1)+'"><b>'+(V.favs.has(o)?'★ ':'')+esc(nm)+'</b><span>'+esc(srSub(o,t))+'</span></button>';}).join('')+'</div>';
  box.innerHTML=h;}
function bindMake(){
  const sel=$('mkGal');if(!sel)return;
  const upd=()=>{MK.M=mSlider($('mkM').value/1000);MK.feh=$('mkZ').value/100;MK.q=$('mkQ').value/100;MK.name=$('mkName').value.trim();
    $('mkMv').textContent=MK.M.toPrecision(3)+' M☉';$('mkZv').textContent=MK.feh<=-5?_t[2364]:'[Fe/H] '+(MK.feh>=0?'+':'')+MK.feh.toFixed(2);$('mkQv').textContent=MK.q<0.05?_t[2365]:_t[2366]+MK.q.toFixed(2)+' ('+(MK.M*MK.q).toPrecision(2)+' M☉)';
    const P=previewStar(MK.M,MK.feh);
    $('mkPrev').innerHTML=rows([[_t[2367],esc(P.type)],[_t[1344],Math.round(P.T).toLocaleString('ko-KR')+' K'],[_t[1343],sci(P.L,3)+' L☉'],[_t[1349],P.ms<1e4?_t[1267]+fmtYears(P.ms*1e9):_t[2368]],[_t[2369],esc(P.fate)],
      [_t[2370],P.mq<0.013?_t[2371]:P.mq>150?_t[2372]:P.mq<0.08?_t[2373]:'']].filter(r=>r[1]));};
  ['mkM','mkZ','mkQ','mkName'].forEach(id=>$(id).addEventListener('input',upd));
  sel.addEventListener('change',()=>{MK.gal=AL('galaxies').find(g=>g.id==sel.value)||MK.gal;});
  $('mkPlace').onclick=()=>{if(V.replay)goLive();V.placing=true;closePanel();toast(_t[2374]);};
  $('mkGo').onclick=()=>{if(V.replay)goLive();const g=MK.gal;if(!g||g.dead){toast(_t[2375]);return;}makeNow(g,null);};
  upd();
}
function makeNow(g,pos){
  const s=createCustomStar(g,MK.M,MK.feh,{name:MK.name||null,q:MK.q>=0.05?MK.q:0,r:pos?pos[0]:null,th:pos?pos[1]:null});
  S.fresh.forEach(e=>{});showInfo(s);flyTo(s);toast(s.name+_t[365]);
}
function placeAt(px,py){
  V.placing=false;const F=FR;let best=-1,bd=1e9;
  for(let i=0;i<F.ng;i++){if(!(F.gi[i*4+1]&1))continue;const [sx,sy]=toS(F.gf[i*GF],F.gf[i*GF+1]);const d=Math.hypot(sx-px,sy-py),r=Math.max(gR(F,i)*1.1,14);if(d<r&&d/r<bd){bd=d/r;best=i;}}
  if(best<0){toast(_t[2376]);return;}
  const g=F.gl[best],o=best*GF,k=K();const [sx,sy]=toS(F.gf[o],F.gf[o+1]);const dx=(px-sx)/k*F.a*1e3,dy=(py-sy)/k*F.a*1e3;const pa=F.gf[o+7],inc=Math.max(F.gf[o+6],0.15);
  const c=dx*Math.cos(pa)+dy*Math.sin(pa),s=(-dx*Math.sin(pa)+dy*Math.cos(pa))/inc;MK.gal=g;makeNow(g,[Math.max(Math.hypot(c,s),0.05),Math.atan2(s,c)]);
}
function renderLog(){const ul=$('logList');if(!ul)return;const sc=panel.scrollTop;const L=allLog();const arr=[];const lim=V.replay?VT():Infinity;
  for(let i=L.length-1;i>=0&&arr.length<220;i--){const e=L[i];if(e.t>lim)continue;if(V.logCat&&e.cat!==V.logCat)continue;if(!V.logCat&&e.minor)continue;const mm=e.mod!=null&&S.lawMods?S.lawMods[e.mod]:null;arr.push('<li data-ev="'+i+'"><i style="background:'+CATC[e.cat]+'"></i><div><div class="lt">'+esc(fmtGyr(e.t))+'</div><b>'+esc(e.title)+'</b><span>'+esc(e.detail||'')+'</span>'+(mm?(mm.undone?_t[2377]:'<button class="act sm" data-fwundo="'+mm.id+_t[2378]):'')+'</div></li>');}
  ul.innerHTML=arr.join('')||_t[2379];panel.scrollTop=sc;}
panel.addEventListener('click',e=>{
  const b=e.target.closest('button,li[data-ev]');if(!b)return;
  if(b.id==='pClose'){closePanel();return;}
  if(b.dataset.srcat!=null){V.srCat=b.dataset.srcat;document.querySelectorAll('#srCat .chip').forEach(c=>c.classList.toggle('on',c===b));renderSearch();return;}
  if(b.dataset.sr!=null){const o=srRefs[+b.dataset.sr];if(o){if(V.replay)goLive();showInfo(o);flyTo(o);}return;}
  if(b.dataset.relf!=null){V.relF=b.dataset.relf;renderPanel();return;}
  if(b.id==='tutBtn'){closePanel();V.tutPlay=V.playing;V.playing=false;syncPlay();HOME.open(true);return;}
  if(b.dataset.civf!=null){V.civF=b.dataset.civf;renderPanel();return;}
  if(b.dataset.fwundo!=null){if(V.replay){toast(_t[2380]);return;}const m=fwUndo(+b.dataset.fwundo);if(m){toast(FW_NAME[m.key]+_t[2381]);if(typeof lawOutcome==='function'){} }renderPanel();return;}
  if(b.dataset.xc){const C=XT.tm.conds,k=b.dataset.xc;if(C[k]&&Object.values(C).filter(Boolean).length<=1){toast(_t[2382]);return;}C[k]=!C[k];renderPanel();return;}
  if(b.dataset.qa){qaAsk(QA_T[b.dataset.qa].q,b.dataset.qa);renderPanel();panel.scrollTop=0;return;}
  if(b.dataset.qac!=null){const x=V.qa[+b.dataset.qac];if(x)qaClaude(x.q);return;}
  if(b.dataset.ctab){V.civTab=b.dataset.ctab;renderPanel();return;}
  if(b.dataset.unfav!=null){const o=navRefs[+b.dataset.unfav];if(o)V.favs.delete(o);renderPanel();return;}
  if(b.dataset.cat){V.logCat=V.logCat===b.dataset.cat?null:b.dataset.cat;renderPanel();return;}
  if(b.dataset.ev!=null){const ev=allLog()[+b.dataset.ev];if(!ev)return;let o=ev.ref;if(ev.w2&&ev.gal&&ev.gal.gone&&!V.replay)w2Back(ev.gal);
    if(!V.replay&&ev.t<S.t-1e-9&&SNAP.length&&ev.t>=SNAP[0].t){seekTo(ev.t,true);}
    if(o&&o.kind==='gal'&&o.dead&&o.mergedInto&&!V.replay)o=o.mergedInto;
    if(o){showInfo(o);const p=selPos(o);if(p)flyTo(o);else if(ev.wx!=null){V.cx=ev.wx;V.cy=ev.wy;}}else toast(_t[2383]);return;}
  if(b.dataset.nav!=null){const n=b.dataset.nav;
    if(n==='ending'){closePanel();showEnding();return;}
    if(n==='fit'){zFit();closePanel();return;}
    if(n==='now'){goLive();V.ff={target:T0};V.playing=true;syncPlay();closePanel();return;}
    if(n==='live'){goLive();closePanel();return;}
    if(n==='reset'){startUniverse(LAW,true);closePanel();return;}
    if(n==='laws'){closePanel();openLaws();return;}
    const o=navRefs[+n];if(o){showInfo(o);flyTo(o);}return;}
  if(b.dataset.tog){const id=b.dataset.tog;
    if(id==='mode'){const k=K();V.mode=V.mode==='proper'?'comoving':'proper';V.scale=V.mode==='proper'?k/FR.a:k;clampZoom();}
    else if(id==='dm')V.showDM=!V.showDM;else if(id==='fog')V.showFog=!V.showFog;else if(id==='lab')V.showLabels=!V.showLabels;else if(id==='civ')V.showCiv=!V.showCiv;else if(id==='ff'){V.ffOn=!V.ffOn;if(!V.ffOn)V.ff=null;}else if(id==='snd'){SND.set('on',!SND.pref.on);syncSnd();}else if(id==='hq'){V.hq=V.hq===false;mbSlow=0;}else if(id==='xftl'){XT.ftl.on=!XT.ftl.on;}else if(id==='xtm'){XT.tm.on=!XT.tm.on;}else if(id==='xfw'){XT.fw.on=!XT.fw.on;}
    else if(id.startsWith('c_')){const c=id.slice(2);V.cats[c]=V.cats[c]?0:1;}
    renderPanel();}
});

/* =====================================================================
   물리 법칙 설정 창
   ===================================================================== */
/* ── 법칙 간 상호작용 (화면 표시용) ── 엔진의 dnEff·bdEff·erEff·pbhEff와 같은 식을 씀 */
function curL(){try{return pendingLaw||LAW;}catch(e){return LAW;}}
function nucTag(k,v,co,pep){const L=Object.assign({},curL(),{[k]:v}),K=starK(L);
  if(K.nofus==='deut'||K.nofus==='dnp')return _t[2384];if(K.nofus==='ecap')return k==='me'?_t[2385]:_t[2386];
  if(co&&K.fCO<0.03)return K.dER>0?_t[2387]:_t[2388];if(pep&&K.pepOnly)return _t[2389];return'';}
const sgn=(x,d)=>(x>=0?'+':'−')+Math.abs(x).toFixed(d);
/* 금속량 문턱을 넘는 별의 비율 (우리은하 원반 90%: [Fe/H] ~ N(−0.1, 0.3), 헤일로 10%: N(−1.5, 0.5)) */
function nCdf(z){const t=1/(1+0.2316419*Math.abs(z)),d=0.3989423*Math.exp(-z*z/2),p=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p;}
function fZof(zc){const c=zc+0.95; /* 행성이 생길 확률이 절반이 되는 금속량 */return 0.9*nCdf((-0.1-c)/0.3)+0.1*nCdf((-1.5-c)/0.5);}
/* 어려운 단계 수 n이 바뀔 때 별 수명 분포 전체에서의 평균 성공 확률 (지구 기준으로 눈금을 맞춘 fᵢ 대비) */
const HSF_C={};function hsMean(n,fi){const key=n+'|'+fi;if(HSF_C[key]!=null)return HSF_C[key];const a=hsA(n,fi);let s=0,w=0;
  for(let m=0.5;m<=1.31;m+=0.05){const wt=Math.pow(m,-2.35),t=Math.min(10*Math.pow(m,-2.5),12),W=Math.max(0.85*t-HS_EASY,0);s+=wt*erlCdf(n,W/a);w+=wt;}return HSF_C[key]=s/w;}
function drakeEff(L0){const L=drakePart(L0),K=starK(L0),n=Math.max(1,Math.round(L0.hs||4)),fi=clamp(L.dfi,1e-15,0.999);
  const fZ=fZof(L0.zc!=null?L0.zc:-1.5)/fZof(-1.5),fH=K.hx*K.fCO*K.fCh,fS=hsMean(n,fi)/hsMean(4,fi);
  return Object.assign({},L,{dfp:L.dfp*fZ,dfl:Math.min(1,L.dfl*fH),dfi:Math.min(1,L.dfi*fS),_fZ:fZ,_fH:fH,_fS:fS,_n:n});}
function lawLink(d,L){const k=d.k||d.sw,K=starK(L),a=L.alpha||1,s=L.strong||1,me=L.me||1;
  switch(k){
    case'alpha':return a===1?'':_t[2390]+sgn(-EM_NP*(a-1),3)+_t[2391]+sgn(100*(a-1)/0.04,0)+_t[2392]+sci(a*a*me,3);
    case'strong':return s===1?'':_t[2393]+K.Bd.toFixed(3)+_t[2394]+sgn(-100*(s-1)/0.005,0)+' keV';
    case'me':return me===1?'':_t[2395]+sci(a*a*me,3)+_t[2396]+(0.511*me).toFixed(3)+' MeV) < Δm('+K.dn.toFixed(3)+' MeV)';
    case'dnp':{const ch=(L.dnp||1)!==1||a!==1||s!==1||me!==1;return ch?_t[2397]+K.dn.toFixed(3)+_t[2398]+sgn(-EM_NP*(a-1),3)+_t[2399]+(0.511*me).toFixed(3)+' < Δm < '+(K.Bd+0.511*me).toFixed(3)+' MeV (B_d + mₑ)':'';}
    case'hoyle':{const ch=(L.hoyle||1)!==1||a!==1||s!==1;return ch?_t[2400]+erEff(L).toFixed(0)+_t[2401]+(379.5*(L.hoyle||1)).toFixed(0)+' '+sgn(-100*(s-1)/0.005,0)+_t[2402]+sgn(100*(a-1)/0.04,0)+_t[2403]:'';}
    case'mp':{const mp=L.mp||1;if(mp===1)return'';const K=microK(L);return XL('↔ 별 질량 눈금(찬드라세카르 ∝ 1/mₚ²) ×','↔ stellar mass scale (Chandrasekhar ∝ 1/mₚ²) ×')+sci(1/(mp*mp),3)+XL(' · 같은 눈금 별의 밝기 ×',' · luminosity on that scale ×')+sci(mp,3)+XL(', 수명 ×',', lifetime ×')+sci(1/mp,3)+XL(' · 은하가 될 최소 헤일로 ×',' · smallest galaxy halo ×')+sci(Math.pow(mp,-1.5),3)+' · μ = '+K.mu.toPrecision(4)+(K.fMu<1?XL(' → 분자 화학 ×',' → molecular chemistry ×')+K.fMu.toFixed(2):'');}
    case'qd':{if(!L.qdOn)return'';const K=microK(L);return XL('↔ 전기 반발/중력 R = δ²·α/(G·mₚ²에 비례하는 α_G) = ','↔ repulsion/gravity R = δ²·α/α_G (α_G ∝ G·mₚ²) = ')+sci(K.qdR,2)+XL(' · 가스가 헤일로로 떨어지는 힘 ',' · pull of gas into halos ')+pct(K.fGas)+XL(' · 별 형성 ',' · star formation ')+pct(K.fSF)+(K.fQc<1?XL(' · 화학 결합 ×',' · chemical bonds ×')+K.fQc.toFixed(2):'');}
    case'bary':return(L.bary||1)===1?'':_t[2404]+sgn(0.98*Math.log(clamp(L.bary,1e-3,1e3)),2)+_t[2405];
    case'mnu':{const d=ONU(L.mnu)-ONU(0.06);return Math.abs(d)<1e-6?'':_t[2406]+sgn(d,4)+_t[2407]+nuSupp(1e10,buildCosmo(L),L).toFixed(2);}
    case'ns':return Math.abs((L.ns!=null?L.ns:NS0)-NS0)<1e-9?'':_t[2408]+nsF(1e12,L).toFixed(2)+_t[2409]+nsF(1e9,L).toFixed(2);
    case'mwdm':return L.dmOn?'':_t[2410];
    case'pbh':return!L.pbhOn?'':L.dmOn?'':_t[2411];
    case'wh':{if(!L.whOn)return'';const a=[XL('↔ 우리은하 중심 블랙홀(4×10⁶ M☉) 반등 ','↔ Milky Way central black hole (4×10⁶ M☉) bounces after ')+fmtYears(whBounceT(4e6,L)*1e9)+XL(' 뒤 · 호킹 증발 ',' · Hawking evaporation ')+(L.hawk?fmtYears(1.16e67*Math.pow(4e6,3)*L.G*L.G):XL('꺼짐','off'))];if(L.pbhOn&&L.dmOn)a.push(XL('원시 블랙홀도 반등 → 지금 시대에 작은 화이트홀 폭발(빠른 전파 폭발 후보)','primordial black holes bounce too → small white-hole bursts today (fast radio burst candidates)'));return a.join(' · ');}
    case'imf':{const a=L.imf!=null?L.imf:IMF0;if(a===IMF0)return'';return XL('↔ 8 M☉ 이상 별에 들어가는 질량 ','↔ mass in stars above 8 M☉: ')+(imfHi(a)*100).toFixed(1)+'% ('+XL('기본 ','default ')+(imfHi(IMF0)*100).toFixed(1)+'%) → '+XL('초신성 · 금속 생산 · 되먹임 ','supernovae, metal yield, feedback ')+xr(imfR(L));}
    case'tov':{const v=L.tov||2.3;if(v===2.3)return'';const fb=clamp((1.9-v)/0.65,0,1);return XL('↔ 갓 생긴 중성자별(1.25~1.9 M☉) 중 ','↔ of newborn neutron stars (1.25–1.9 M☉), ')+pct(fb)+XL('가 곧바로 블랙홀로 붕괴',' collapse straight into black holes')+(v>5?'':v>2.3?XL(' · 두 중성자별이 합쳐도 '+v.toFixed(2)+' M☉ 이하면 중성자별로 남음',' · merged neutron stars below '+v.toFixed(2)+' M☉ stay neutron stars'):'');}
    case'cs':{if(!L.csOn)return'';const g=L.cs;return XL('↔ 대칭 깨짐 에너지 η ≈ √(Gμ)·m_P = ','↔ symmetry-breaking scale η ≈ √(Gμ)·m_P = ')+sci(Math.sqrt(g)*1.22e19,2)+' GeV · '+XL('결손각 ','deficit angle ')+fmtArc(8*Math.PI*g*206265)+XL(' · 항적 속도 ',' · wake velocity ')+sci(4*Math.PI*g*1.02*0.2*2.998e5,2)+' km/s'+(L.gw?'':XL(' · 중력파가 꺼져 있어 고리가 사라지지 않음',' · gravitational waves are off, so loops never decay'));}
    case'qs':return!L.qsOn?'':XL('↔ 1.4 M☉ 쿼크별 반지름 ≈ ','↔ radius of a 1.4 M☉ quark star ≈ ')+qsR(1.4).toFixed(1)+XL(' km (같은 질량 중성자별 약 11 km)',' km (a neutron star of the same mass: about 11 km)');
    case'wm':return!L.wmOn?'':L.w<-1&&L.deOn?XL('↔ 팬텀 암흑 에너지(w < −1)가 이색 물질처럼 웜홀 목을 키움 → 빅 립 전에 은하보다 커짐 (곤잘레스-디아스 2004)','↔ phantom dark energy (w < −1) inflates the throats like exotic matter → larger than galaxies before the Big Rip (González-Díaz 2004)'):'';
    case'dfp':{const e=drakeEff(L);return Math.abs(e._fZ-1)<0.005?'':_t[2412]+sci(e.dfp,3)+_t[2413]+(e._fZ*100).toFixed(0)+'%)';}
    case'dfl':{const e=drakeEff(L);return Math.abs(e._fH-1)<0.005?'':_t[2414]+sci(e.dfl,3)+_t[2415]+sci(e._fH*100,3)+'%)';}
    case'dfi':{const e=drakeEff(L);return Math.abs(e._fS-1)<0.005?'':_t[2416]+sci(e.dfi,3)+_t[2417]+e._n+_t[2418]+e._fS.toFixed(2)+')';}
  }return'';}
function updLinks(){const L=pendingLaw;document.querySelectorAll('#laws [data-lnk]').forEach(el=>{const t=el.dataset.lnk,i=+t.slice(1),d=t[0]==='L'?LAWS[i]:DRAKES[i];const s=d?lawLink(d,L):'';el.textContent=s;el.hidden=!s;});}
const LAWS=[
  {k:'G',win:[0.01,100],pre:'G',ref:6.674e-11,unit:'m³/kg·s²',name:_t[2419],min:1e-4,max:1e3,log:true,fmt:v=>'×'+sci(v,3),desc:_t[2420]},
  {k:'dm',pre:'Ωdm',ref:0.2621,sw:'dmOn',name:_t[2039],min:1e-4,max:1e3,log:true,fmt:v=>'×'+sci(v,3),desc:_t[2421]},
  {k:'bary',pre:'Ωb',ref:0.0490,name:_t[2422],min:1e-4,max:1e3,log:true,fmt:v=>'×'+sci(v,3),desc:_t[2423]},
  {k:'de',pre:'ΩΛ',ref:0.6889,sw:'deOn',name:_t[2424],min:-1e3,max:1e3,sym:0.01,fmt:v=>'×'+sci(v,3)+(v<0?_t[2425]:''),desc:_t[2426]},
  {k:'w',pre:'w',name:_t[2427],min:-5,max:1,log:false,step:0.01,fmt:v=>v.toFixed(2)+(v<-1?_t[2428]:v>-1?_t[2429]:_t[2430]),desc:_t[2431]},
  {k:'k',pre:'Ωk',name:_t[2432],min:-100,max:100,sym:0.001,fmt:v=>(v>0?'+':v<0?'−':'')+sci(Math.abs(v),3)+(v<0?_t[2433]:v>0?_t[2434]:_t[2435]),desc:_t[2436]},
  {k:'Q',win:[0.03,30],pre:'Q',ref:1e-5,name:_t[2437],min:1e-4,max:1e3,log:true,fmt:v=>'×'+sci(v,3),desc:_t[2438]},
  {k:'fus',pre:'ε',ref:0.7,unit:'%',name:_t[773],min:1e-4,max:1e3,log:true,fmt:v=>'×'+sci(v,3),desc:_t[2439]},
  {k:'alpha',win:[0.85,1.15],pre:'α',ref:1/137.036,name:_t[2440],min:1e-4,max:1e3,log:true,fmt:v=>'×'+sci(v,3)+nucTag('alpha',v,true,false),desc:_t[2441]},
  {k:'rad',pre:'Ωr',ref:9.1e-5,name:_t[2442],min:1e-4,max:1e3,log:true,fmt:v=>'×'+sci(v,3)+(v>=0.6?' (N_eff ≈ '+sci((1.6918*v-1)/0.2271,3)+')':''),desc:_t[2443]},
  {k:'mnu',pre:'Σmν',unit:'eV',name:_t[2444],min:1e-4,max:1e3,log:true,fmt:v=>sci(v,3)+' eV'+(v>=0.12?_t[2445]:''),desc:_t[2446]},
  {k:'weak',win:[0.05,20],pre:'G_F',ref:1.1664e-5,unit:'GeV⁻²',name:_t[620],min:1e-4,max:1e3,log:true,fmt:v=>'×'+sci(v,3),desc:_t[2447]},
  {k:'strong',win:[0.98,1.02],pre:'α_s',ref:0.1179,name:_t[2448],min:0.5,max:2,log:true,fmt:v=>'×'+sci(v,4)+(nucTag('strong',v,true,false)||(v>=1.06?_t[2449]:'')),desc:_t[2450]},
  {k:'me',win:[0.3,3],pre:'mₑ',ref:0.51100,unit:'MeV',name:_t[2451],min:0.01,max:10,log:true,fmt:v=>'×'+sci(v,3)+(nucTag('me',v,false,true)||microTag('me',v)),desc:_t[2452]},
  {sw:'gw',name:_t[774],desc:_t[2453]},
  {sw:'hawk',name:_t[2454],desc:_t[2455]},
  {k:'pdLog',pre:'log₁₀τ',unit:_t[573],sw:'pdOn',name:_t[2456],min:10,max:100,log:false,step:0.1,fmt:v=>_t[949]+v.toFixed(1)+_t[573],desc:_t[2457]},
  {k:'dnp',win:[0.38,2.2],pre:'Δm_np',ref:1.2933,unit:'MeV',name:_t[2458],min:0.1,max:5,log:true,fmt:v=>'×'+sci(v,3)+nucTag('dnp',v,false,true),desc:_t[2459]},
  {k:'hoyle',win:[0.73,1.28],pre:'E_R',ref:379.5,unit:'keV',name:_t[2460],min:0.5,max:2,log:true,fmt:v=>'×'+sci(v,3)+nucTag('hoyle',v,true,false),desc:_t[2461]},
  {k:'ns',pre:'n_s',name:_t[2462],min:0.5,max:1.5,log:false,step:0.001,fmt:v=>v.toFixed(3)+(Math.abs(v-1)<5e-4?_t[2463]:v>1?_t[2464]:_t[2465])+(v>1.25?_t[2466]:''),desc:_t[2467]},
  {k:'mwdm',pre:'m_DM',unit:'keV',name:_t[2468],min:0.1,max:1e8,log:true,fmt:v=>(v>=1000?sci(v/1000,3)+' MeV':sci(v,3)+' keV')+(v>=1000?_t[2469]:v<5.3?_t[2470]:_t[2471]),desc:_t[2472]},
  {k:'pbh',pre:'f_PBH',unit:'%',pct:1,sw:'pbhOn',name:_t[2473],min:1e-6,max:1,log:true,fmt:v=>pct(v)+(v>3e-3?_t[2445]:''),desc:_t[2474]},
  {k:'wh',pre:'N',unit:XL('개',''),sw:'whOn',name:XL('화이트홀 (블랙홀의 시간 역전, 가설)','White holes (time-reversed black holes, hypothetical)'),min:1,max:300,log:true,step:1,fmt:v=>XL('원시 화이트홀 '+Math.round(v)+'개',Math.round(v)+' primordial white holes'),desc:XL("일반상대론의 방정식을 시간을 거꾸로 돌리면 나오는 천체: 무엇도 들어갈 수 없고 물질과 빛을 내뿜기만 합니다. 켜면 ① 빅뱅 때 팽창이 늦게 시작된 '지연된 핵'(노비코프 1964·네만 1965)이 원시 화이트홀로 하나씩 분출해 근처 은하에 가스를 뿌린 뒤 불안정해져 블랙홀로 무너지고(이어들리 1974), ② 블랙홀은 양자 반등으로 τ ≈ 4k·(M/m_P)²·t_P 뒤 화이트홀이 되어 터집니다(해거드·로벨리 2015). 반등(∝ M²)은 호킹 증발(∝ M³)보다 먼저 일어납니다. 레버는 원시 화이트홀 수입니다.","What you get by running general relativity backwards in time: nothing can enter, it only pours out matter and light. When on, (1) 'lagging cores' whose Big Bang expansion started late (Novikov 1964, Ne'eman 1965) erupt one by one as primordial white holes, spraying gas onto nearby galaxies before going unstable and collapsing into black holes (Eardley 1974); (2) black holes quantum-bounce into exploding white holes after τ ≈ 4k·(M/m_P)²·t_P (Haggard & Rovelli 2015). The bounce (∝ M²) comes before Hawking evaporation (∝ M³). The lever sets the number of primordial white holes.")},
  {k:'wm',pre:'N',unit:XL('쌍','pairs'),sw:'wmOn',name:XL('통과 가능한 웜홀 (이색 물질, 가설)','Traversable wormholes (exotic matter, hypothetical)'),min:1,max:60,log:true,step:1,fmt:v=>XL('웜홀 '+Math.round(v)+'쌍',Math.round(v)+' wormhole pairs'),desc:XL("멀리 떨어진 두 곳을 잇는 시공간의 지름길. 아인슈타인–로젠 다리(1935)는 빛보다 빨리 닫혀 통과할 수 없지만, 음의 에너지를 가진 '이색 물질'로 목을 받치면 통과할 수 있습니다(모리스·손 1988). 켜면 인플레이션이 키운 원시 웜홀(로만 1993)의 두 입구가 서로 다른 은하에 자리 잡고, 은하 전체에 퍼진 문명은 이를 건너 먼 은하를 식민화합니다. 이색 물질이 바닥나면 무너지고, 두 입구의 시간 차가 빛의 이동 시간을 넘어 타임머신이 되려 하면 진공 요동이 웜홀을 부숩니다(호킹의 연대기 보호 추측 1992). 레버는 웜홀 쌍의 수입니다.","A shortcut through spacetime joining two distant places. The Einstein–Rosen bridge (1935) pinches off faster than light can cross, but a throat propped open by negative-energy 'exotic matter' can be traversed (Morris & Thorne 1988). When on, the two mouths of primordial wormholes inflated by inflation (Roman 1993) settle in different galaxies, and civilizations that fill their galaxy cross them to colonize distant galaxies. They collapse when the exotic matter runs out, and if the time shift between the mouths approaches the light-travel time, turning them into a time machine, vacuum fluctuations destroy them (Hawking's chronology protection conjecture, 1992). The lever sets the number of pairs.")},
];
LAWS.push(
  {k:'imf',win:[1.7,3],pre:'α',name:XL('초기 질량 함수 기울기 (IMF)','Initial mass function slope (IMF)'),min:0.8,max:4,log:false,step:0.01,
    fmt:v=>v.toFixed(2)+(Math.abs(v-2.3)<0.06?XL(' (크루파 · 샐피터)',' (Kroupa · Salpeter)'):v<2.3?XL(' (무거운 별이 많음)',' (top-heavy)'):XL(' (가벼운 별이 많음)',' (bottom-heavy)')),
    desc:XL('갓 태어난 별들의 질량 분포 dN/dM ∝ M^−α의 기울기입니다 (0.5 M☉ 이상). 샐피터(1955)가 처음 잰 2.35, 지금 표준인 크루파(2001)의 2.3이 기본값입니다. α가 작으면 무거운 별이 많아져 초신성·블랙홀·무거운 원소가 늘고 초신성이 가스를 날려 보내는 되먹임도 세집니다. 크면 붉은 왜성이 대부분인 어둡고 조용한 은하가 됩니다. 8 M☉ 이상 별에 들어가는 질량 비율이 은하의 금속 생산과 되먹임 공식에 그대로 곱해지고, 개별 별의 질량도 이 분포에서 뽑습니다.',
      'Slope of the birth mass distribution of stars, dN/dM ∝ M^−α (above 0.5 M☉). The default is 2.3, the modern standard of Kroupa (2001), close to the 2.35 Salpeter (1955) first measured. A smaller α means more massive stars: more supernovae, black holes and heavy elements, and stronger supernova feedback blowing gas away. A larger α gives dim, quiet galaxies made mostly of red dwarfs. The fraction of mass going into stars above 8 M☉ multiplies the galaxy metal-yield and feedback formulas, and individual star masses are drawn from this distribution.')},
  {k:'tov',win:[1.2,3.2],pre:'M_TOV',unit:'M☉',name:XL('중성자별 최대 질량 (TOV 한계)','Maximum neutron-star mass (TOV limit)'),min:0.7,max:5,log:false,step:0.01,
    fmt:v=>v.toFixed(2)+' M☉'+(Math.abs(v-0.71)<0.02?XL(' (오펜하이머–볼코프 1939)',' (Oppenheimer–Volkoff 1939)'):v<1.25?XL(' (중성자별이 생기지 않음)',' (no neutron stars form)'):v<2.08?XL(' (관측된 2.08 M☉ 펄서와 모순)',' (contradicts the observed 2.08 M☉ pulsar)'):v>3.2?XL(' (인과율 한계 초과)',' (beyond the causality limit)'):''),
    desc:XL('중성자의 축퇴압과 핵력이 중력을 버틸 수 있는 중성자별의 최대 질량입니다 (톨먼–오펜하이머–볼코프 한계). 핵물질이 단단할수록 커지며, 기본값 2.3 M☉는 2.08 M☉ 펄서와 중성자별 충돌 GW170817 관측에 맞춘 값입니다. 오펜하이머와 볼코프(1939)가 자유 중성자 기체로 계산한 0.71 M☉까지 낮추면 초신성 뒤에 남는 중심핵이 모두 블랙홀이 됩니다. 높이면 가벼운 블랙홀 대신 무거운 중성자별이 남고, 중성자별끼리 충돌해도 중성자별로 남습니다. 소리가 빛보다 빠를 수 없다는 인과율 때문에 약 3.2 M☉를 넘는 값은 실제로는 불가능합니다(로즈·루피니 1974).',
      'The largest mass neutron degeneracy pressure and nuclear forces can hold up against gravity (the Tolman–Oppenheimer–Volkoff limit). Stiffer nuclear matter raises it; the default 2.3 M☉ fits the 2.08 M☉ pulsar and the GW170817 neutron-star merger. Lower it to the 0.71 M☉ Oppenheimer and Volkoff (1939) found for a free neutron gas and every core left after a supernova becomes a black hole. Raise it and heavy neutron stars are left instead of light black holes, and merging neutron stars stay neutron stars. Because sound cannot travel faster than light, values above about 3.2 M☉ are physically impossible (Rhoades & Ruffini 1974).')},
  {k:'cs',win:[1e-10,1e-5],pre:'Gμ/c²',sw:'csOn',name:XL('우주 끈 (위상 결함, 가설)','Cosmic strings (topological defects, hypothetical)'),min:1e-12,max:1e-4,log:true,
    fmt:v=>'Gμ = '+sci(v,2)+(v>1.5e-7?XL(' (CMB 관측 상한 초과)',' (above the CMB bound)'):v>1e-10?XL(' (펄서 타이밍 상한 초과)',' (above the pulsar-timing bound)'):v>4e-15?XL(' (일부 고리 모형에서 LIGO–Virgo 상한 초과)',' (above the LIGO–Virgo bound for some loop models)'):''),
    desc:XL('초기 우주가 식으며 대칭이 깨질 때, 여러 영역이 만나는 곳을 한 바퀴 돌며 장(field)의 위상이 한 바퀴(2π) 감기면 그 중심에 풀 수 없는 결함이 남습니다. 이것이 원자핵보다 가늘고 우주만큼 긴 끈이 된다는 예측입니다(키블 1976). 세기는 장력 Gμ/c² 하나로 정해지며, 대통일 에너지(약 10¹⁶ GeV)면 10⁻⁶ 정도입니다. 켜면 긴 끈이 빛의 0.1~0.3배 속도로 관측 영역을 가로지르고, 스스로 교차해 끊어진 고리는 중력파를 내며 사라집니다. 끈에서 각도 8πGμ(결손각) 안쪽의 은하는 둘로 보입니다. 지나간 자리에는 물질이 얇은 판으로 모이는 항적이 생기는데, 속도가 1 km/s 안팎이라 이미 생긴 은하는 그대로이고 아직 은하가 되지 못한 헤일로의 첫 별 형성만 앞당깁니다(Gμ ≈ 10⁻⁶이면 뚜렷함). 플랑크 CMB 관측은 Gμ < 1.5×10⁻⁷, 펄서 타이밍(NANOGrav 2023)은 단순한 모형에서 약 10⁻¹⁰, LIGO–Virgo의 중력파 배경 탐색은 고리 모형에 따라 최대 약 4×10⁻¹⁵ 아래를 요구합니다.',
      'When the early universe cooled and a symmetry broke, going around a point where several regions meet, the phase of the field could wind once (2π), leaving a defect at the centre that cannot unwind. These would be strings thinner than a nucleus and as long as the universe (Kibble 1976). One number sets their strength, the tension Gμ/c²; grand-unification energies (~10¹⁶ GeV) give about 10⁻⁶. With this on, long strings cross the observed region at 0.1–0.3 c, and loops that break off when a string crosses itself radiate gravitational waves and vanish. Galaxies within an angle 8πGμ (the deficit angle) of a string appear twice. Behind a string matter gathers into a thin sheet, the wake; it moves at around 1 km/s, so existing galaxies are untouched and only halos that have not yet become galaxies form their first stars earlier (clearly so near Gμ ≈ 10⁻⁶). Planck CMB data require Gμ < 1.5×10⁻⁷, pulsar timing (NANOGrav 2023) about 10⁻¹⁰ for simple models, and the LIGO–Virgo gravitational-wave background search down to about 4×10⁻¹⁵ depending on the loop model.')},
  {k:'qs',pre:'f',unit:'%',pct:1,sw:'qsOn',name:XL('쿼크별 (기묘 물질 가설)','Quark stars (strange matter hypothesis)'),min:1e-3,max:1,log:true,
    fmt:v=>XL('새 중성자별의 '+pct(v)+'가 쿼크별로',pct(v)+' of new neutron stars convert'),
    desc:XL('보드머(1971)와 위튼(1984)은 위·아래·기묘 쿼크가 섞인 \'기묘 물질\'이 보통의 원자핵보다 더 안정할 수 있다고 제안했습니다. 그렇다면 중성자별 중심에서 생긴 기묘 물질 씨앗이 연소파처럼 번져 별 전체가 쿼크별이 됩니다. 켜면 새로 생긴 중성자별 가운데 이 비율만큼이 쿼크 노바(약 10⁵² erg)를 일으키며 쿼크별로 바뀝니다. 쿼크별은 중력이 아니라 강한 상호작용으로 스스로 묶여 있어 가벼울수록 작아집니다(R ∝ M^⅓).',
      'Bodmer (1971) and Witten (1984) proposed that \'strange matter\', a mix of up, down and strange quarks, might be more stable than ordinary nuclei. If so, a seed of strange matter forming in a neutron star\'s core would spread like a burning front and turn the whole star into a quark star. With this on, this fraction of newborn neutron stars convert in a quark nova (about 10⁵² erg). Quark stars are bound by the strong interaction rather than gravity, so lighter ones are smaller (R ∝ M^⅓).')});
/* 법칙 자세히 보기(원자의 구성 요소) 팝업에서만 보이는 미시 법칙 · micro:1 은 본문 목록에서 빠짐 */
function microTag(k,v){const L=Object.assign({},curL(),{[k]:v}),K=microK(L);
  if(k==='qd'){if(!L.qdOn)return'';return K.qdR>=1?XL(' (전기 반발 > 중력: 별이 생기지 않음)',' (repulsion > gravity: no stars form)'):K.qdR>=0.01?XL(' (중력의 '+Math.round(K.qdR*100)+'%를 상쇄)',' (cancels '+Math.round(K.qdR*100)+'% of gravity)'):v>1.01e-21?XL(' (실험 상한 초과)',' (above the lab bound)'):'';}
  if(K.fMu<=0)return XL(' (μ = '+K.mu.toPrecision(3)+': 분자가 유지되지 않음)',' (μ = '+K.mu.toPrecision(3)+': molecules fall apart)');
  if(K.fMu<1)return XL(' (μ = '+K.mu.toPrecision(3)+': 원자핵이 흔들림)',' (μ = '+K.mu.toPrecision(3)+': nuclei jitter)');
  if(k==='nsym'||k==='nsurf'||k==='nr0'){const z=Math.round(Math.min(K.Zst,K.Zrel));return K.fBind<1?XL(' (탄소·산소 원자핵이 묶이지 않음)',' (carbon and oxygen nuclei unbound)'):XL(' (안정 한계 Z ≈ '+z+' '+(EL_SYM[z-1]||'')+')',' (stable up to Z ≈ '+z+' '+(EL_SYM[z-1]||'')+')');}
  if(k==='npair')return K.dN>0?XL(' (질소-14 안정, 여유 '+(K.dN*1000).toFixed(0)+' keV)',' (nitrogen-14 stable, margin '+(K.dN*1000).toFixed(0)+' keV)'):XL(' (질소-14가 탄소-14로 붕괴)',' (nitrogen-14 decays to carbon-14)');
  if(k==='eg'){const g=Math.round(v);return XL(' (껍질 정원 '+[1,2,3].map(n=>g*n*n).join(', ')+'…'+(g===2?' · 실제 우주':g===1?' · 4결합 원자 없음':' · 화학이 낯설어짐')+')',' (shell capacity '+[1,2,3].map(n=>g*n*n).join(', ')+'…'+(g===2?' · our universe':g===1?' · no four-bond atom':' · unfamiliar chemistry')+')');}
  if(k==='co')return XL(' (탄소 : 산소 ≈ '+K.cO.toPrecision(2)+' : 1)',' (carbon : oxygen ≈ '+K.cO.toPrecision(2)+' : 1)');
  if(k==='bhe')return XL(' (수소 연소 '+K.qHe.toFixed(1)+' MeV → 별 수명 ×'+(K.qHe/QHE0).toFixed(2)+')',' (hydrogen burning '+K.qHe.toFixed(1)+' MeV → star lifetimes ×'+(K.qHe/QHE0).toFixed(2)+')');
  if(k==='be8')return K.be8b?XL(' (⁸Be 안정: 호일 공명 없이도 탄소 생성)',' (⁸Be stable: carbon forms without the Hoyle resonance)'):K.fBe<0.98?XL(' (탄소 생산 ×',' (carbon production ×')+(K.fBe>=0.01?K.fBe.toFixed(2):sci(K.fBe,1))+')':XL(' (불안정, 10⁻¹⁶초 만에 붕괴)',' (unstable, decays in 10⁻¹⁶ s)');
  return k==='mp'?' (μ = '+K.mu.toPrecision(4)+')':'';}
LAWS.push(
  {k:'mp',micro:1,win:[0.1,10],pre:'mₚ',ref:938.272,unit:'MeV',name:XL('양성자 질량','Proton mass'),min:0.01,max:100,log:true,fmt:v=>'×'+sci(v,3)+microTag('mp',v),
    desc:XL('원자핵의 주재료인 양성자의 질량입니다 (938.272 MeV, 전자의 1836배). 별의 질량 눈금인 찬드라세카르 질량이 1/mₚ²로 바뀌어 별이 가벼워지거나 무거워지고, 별 속 빛이 빠져나가기 쉬워져(질량당 불투명도 ∝ 1/mₚ) 같은 눈금의 별이 mₚ배 밝고 짧게 삽니다. 가스가 식어 은하가 될 수 있는 최소 헤일로 질량은 mₚ^(−3/2)로 바뀝니다. 전자와의 질량비 μ = mₚ/mₑ가 약 160 아래로 떨어지면 원자핵이 제자리를 지키지 못하고 흔들려 분자 모양이 흐트러지고, 약 20 아래면 분자와 결정이 유지되지 않아 생명의 화학이 불가능합니다. 중성자 질량은 mₚ + Δm으로 함께 움직입니다.',
      'The mass of the proton, the main ingredient of nuclei (938.272 MeV, 1836 electron masses). The Chandrasekhar mass that sets the mass scale of stars changes as 1/mₚ², so stars become lighter or heavier, and light escapes stars more easily (opacity per unit mass ∝ 1/mₚ), so a star on the same scale shines mₚ times brighter and lives that much shorter. The smallest halo whose gas can cool into a galaxy scales as mₚ^(−3/2). If the mass ratio μ = mₚ/mₑ drops below about 160, nuclei can no longer hold their places and jitter, blurring the shapes of molecules; below about 20, molecules and crystals cannot hold together and the chemistry of life is impossible. The neutron mass follows as mₚ + Δm.')},
  {k:'qd',micro:1,win:[1e-21,1e-17],pre:'δ',sw:'qdOn',name:XL('양성자·전자 전하 균형 (알짜 전하)','Proton–electron charge balance (net charge)'),min:1e-24,max:1,log:true,fmt:v=>'δ = '+sci(v,2)+microTag('qd',v),
    desc:XL('양성자와 전자의 전하 크기는 실험상 10⁻²¹ 이내로 똑같아서 원자는 정확히 중성입니다. 켜면 원자 하나마다 δ·e의 알짜 전하가 남습니다(전자 수가 양성자 수와 조금 다른 우주와 같은 효과). 같은 물질끼리 밀어내는 전기력도 중력처럼 거리의 제곱에 반비례하고 물질의 양에 비례하므로, 그 비 R = δ²·α/α_G (α_G = Gmₚ²/ħc ≈ 5.9×10⁻³⁹)는 별에서도 은하에서도 같습니다. δ가 약 9×10⁻¹⁹을 넘어 R ≥ 1이 되면 가스 구름이 스스로 뭉치지 못해 별이 생기지 않고, 그 6배쯤이면 가스가 암흑물질 헤일로에도 떨어지지 않습니다. 리틀턴과 본디(1959)는 δ ≈ 2×10⁻¹⁸로 우주 팽창을 설명하려 했지만 실험으로 배제됐습니다. δ가 0.03을 넘으면 원자끼리의 반발이 화학 결합을 방해합니다.',
      'Experiments show the proton and electron charges are equal in size to within 10⁻²¹, so atoms are exactly neutral. With this on, every atom keeps a net charge δ·e (the same effect as a universe with slightly more or fewer electrons than protons). Electric repulsion between lumps of matter falls off with the square of distance and grows with the amount of matter, just like gravity, so their ratio R = δ²·α/α_G (α_G = Gmₚ²/ħc ≈ 5.9×10⁻³⁹) is the same for stars and galaxies. Once δ passes about 9×10⁻¹⁹ and R ≥ 1, gas clouds cannot pull themselves together and no stars form; about six times higher, gas no longer falls even into dark-matter halos. Lyttleton and Bondi (1959) tried to explain cosmic expansion with δ ≈ 2×10⁻¹⁸, but experiments ruled it out. Above δ ≈ 0.03, the repulsion between atoms gets in the way of chemical bonds.')},
  {k:'nsym',micro:1,win:[0.3,3],pre:'a_A',ref:23.7,unit:'MeV',name:XL('원자핵의 양성자·중성자 균형 (대칭 에너지)','Proton–neutron balance of nuclei (symmetry energy)'),min:0.02,max:20,log:true,fmt:v=>'×'+sci(v,3)+microTag('nsym',v),
    desc:XL('원자핵이 양성자와 중성자를 같은 수로 맞추려는 힘입니다 (베츠재커 질량 공식의 대칭 항, 23.7 MeV). 크면 원자핵이 N ≈ Z로 강하게 묶여 양성자끼리의 반발을 중성자로 희석하지 못하므로 무거운 원소가 일찍 불안정해집니다. 작으면 중성자가 훨씬 많은 원자핵이 안정해져 같은 원소도 무거워지고(철 56 → 75), 더 무거운 원소까지 안정합니다. 그림의 원자핵 구성(p : n)이 이 값으로 정해집니다.',
      'How strongly a nucleus wants equal numbers of protons and neutrons (the symmetry term of the Weizsäcker mass formula, 23.7 MeV). A large value pins nuclei to N ≈ Z, so neutrons cannot dilute the proton repulsion and heavy elements become unstable early. A small value lets much more neutron-rich nuclei be stable, making each element heavier (iron 56 → 75) and stabilizing heavier elements. It sets the p : n make-up of the nuclei in the picture.')},
  {k:'nsurf',micro:1,win:[0.5,2],pre:'a_S',ref:17.8,unit:'MeV',name:XL('원자핵의 표면 장력','Surface tension of nuclei'),min:0.1,max:10,log:true,fmt:v=>'×'+sci(v,3)+microTag('nsurf',v),
    desc:XL('원자핵 겉면의 핵자는 이웃이 적어 덜 묶이는 만큼의 에너지입니다 (표면 항, 17.8 MeV). 크면 작은 원자핵이 손해를 많이 봐서 핵자당 결합이 가장 큰 원자핵(지금은 철·니켈)이 무거운 쪽으로 옮겨 가고, 별이 더 무거운 원소까지 태울 수 있습니다. 너무 크면 탄소·산소 원자핵이 아예 묶이지 않습니다. 작으면 봉우리가 가벼운 원소로 내려와, 산소보다 가벼운 곳이면 별이 산소를 만들지 못합니다.',
      'Nucleons on the surface of a nucleus have fewer neighbours and are less bound (the surface term, 17.8 MeV). A larger value penalizes small nuclei, so the most tightly bound nucleus (iron and nickel today) moves to heavier elements and stars can burn further. Too large and carbon and oxygen nuclei are not bound at all. A smaller value lowers the peak to lighter elements; below oxygen, stars cannot make oxygen.')},
  {k:'nr0',micro:1,win:[0.5,2],pre:'r₀',ref:1.2,unit:'fm',name:XL('원자핵의 크기 (핵자 간격)','Size of nuclei (nucleon spacing)'),min:0.1,max:10,log:true,fmt:v=>'×'+sci(v,3)+microTag('nr0',v),
    desc:XL('원자핵 반지름 R = r₀·A^(1/3)의 r₀ (1.2 fm)입니다. 원자핵이 작을수록 양성자끼리 가까워 전기 반발(쿨롱 항 ∝ α/r₀)이 커지므로 무거운 원소가 불안정해지고, 원자핵에 중성자가 더 많아집니다. 크면 반발이 약해져 우라늄보다 훨씬 무거운 원소도 안정합니다.',
      'The r₀ (1.2 fm) in the nuclear radius R = r₀·A^(1/3). Smaller nuclei squeeze protons together, raising their electric repulsion (the Coulomb term ∝ α/r₀), so heavy elements become unstable and nuclei hold more neutrons. Larger nuclei weaken the repulsion and elements far heavier than uranium become stable.')},
  {k:'bhe',micro:1,win:[0.7,1.4],pre:'B(⁴He)',ref:28.296,unit:'MeV',name:XL('헬륨-4의 결합 에너지','Binding energy of helium-4'),min:0.5,max:2,log:true,fmt:v=>'×'+sci(v,3)+microTag('bhe',v),
    desc:XL('양성자 2개와 중성자 2개가 헬륨-4로 뭉칠 때 내놓는 에너지입니다 (28.3 MeV, 헬륨 원자가 재료보다 0.75% 가벼운 이유). 별은 수소 4개를 헬륨 1개로 바꾸며 26.7 MeV(= B − 2Δm + 2mₑ)를 얻으므로, 이 값이 별의 연료 효율이 되어 수명이 그만큼 길어지거나 짧아집니다. 헬륨 원자의 질량도 m(⁴He) = 2mₚ + 2mₙ − B로 바뀝니다.',
      'The energy released when two protons and two neutrons bind into helium-4 (28.3 MeV, why a helium atom is 0.75% lighter than its parts). Stars gain 26.7 MeV (= B − 2Δm + 2mₑ) turning four hydrogens into one helium, so this sets their fuel efficiency and their lifetimes stretch or shrink with it. The helium mass m(⁴He) = 2mₚ + 2mₙ − B changes too.')},
  {k:'be8',micro:1,lin:1,win:[-100,300],pre:'E(⁸Be)',unit:'keV',name:XL('베릴륨-8의 바닥 상태 에너지','Ground-state energy of beryllium-8'),min:-1000,max:2000,log:false,step:0.1,fmt:v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)+' keV'+microTag('be8',v),
    desc:XL('헬륨-4 두 개가 붙은 베릴륨-8은 실제로는 두 헬륨보다 92 keV 무거워 10⁻¹⁶초 만에 다시 쪼개집니다. 그래서 별은 잠깐 생긴 ⁸Be에 세 번째 헬륨이 들어오는 호일 공명(삼중 알파 과정)으로만 탄소를 만듭니다. 이 값이 커지면 ⁸Be가 더 드물어져 탄소가 줄고, 0 아래(⁸Be가 안정)로 내리면 헬륨이 두 단계로 차근차근 탄소가 되어 호일 공명에 기대지 않아도 탄소·산소가 생깁니다 (Adams & Grohs 2017).',
      'Beryllium-8, two helium-4 nuclei stuck together, is really 92 keV heavier than the two heliums and falls apart in 10⁻¹⁶ s. So stars make carbon only when a third helium hits a fleeting ⁸Be through the Hoyle resonance (the triple-alpha process). Raising this makes ⁸Be rarer and carbon scarcer; pushing it below 0 (stable ⁸Be) lets helium turn into carbon in two easy steps, so carbon and oxygen form without relying on the Hoyle resonance (Adams & Grohs 2017).')},
  {k:'npair',micro:1,win:[0.8,1.25],pre:'a_P',ref:12,unit:'MeV',name:XL('원자핵의 짝짓기 에너지','Pairing energy of nuclei'),min:0.01,max:10,log:true,fmt:v=>'×'+sci(v,3)+microTag('npair',v),
    desc:XL('양성자끼리, 중성자끼리 둘씩 짝을 지으면 더 단단히 묶이는 효과입니다 (약 12 MeV/√A). 그래서 양성자·중성자 수가 모두 짝수인 원자핵이 흔하고, 둘 다 홀수인 안정한 원자핵은 중수소·리튬-6·붕소-10·질소-14 넷뿐입니다. 질소-14는 탄소-14보다 겨우 156 keV 가벼워 안정한데, 짝짓기 에너지가 약 2%만 세져도 질소-14가 탄소-14로 붕괴해 단백질·DNA의 재료인 질소가 사라집니다.',
      'Protons and neutrons bind more tightly in pairs (about 12 MeV/√A). That is why nuclei with even numbers of both are common, and only four stable nuclei have odd numbers of both: deuterium, lithium-6, boron-10 and nitrogen-14. Nitrogen-14 is stable because it is just 156 keV lighter than carbon-14; strengthen pairing by about 2% and nitrogen-14 decays into carbon-14, removing the nitrogen that proteins and DNA need.')},
  {k:'eg',micro:1,lin:1,win:[1.5,4.5],pre:'g',unit:XL('개','states'),name:XL('전자 한 자리에 들어가는 수 (파울리 배타 원리)','Electrons per orbital state (Pauli exclusion)'),min:1,max:8,log:false,step:1,fmt:v=>Math.round(v)+XL('개','')+microTag('eg',v),
    desc:XL('전자는 파울리 배타 원리 때문에 같은 상태에 하나씩만 들어가고, 스핀이 1/2이라 한 궤도에 2개가 들어갑니다. 그래서 전자 껍질의 정원이 2, 8, 18, …(= 2n²)이고, 탄소가 네 손으로 결합하는 주기율표가 생깁니다. 이 수를 바꾸면 껍질 정원이 g·n²로 바뀌어 주기율표와 화학이 달라지고, 그림의 전자 배치도 바뀝니다. 한 준위에 더 많이 들어가면 축퇴압이 약해져 백색왜성 한계(찬드라세카르 질량 ∝ g^(−1/2))도 낮아집니다.',
      'The Pauli exclusion principle puts one electron per state, and spin 1/2 gives two per orbital. So shells hold 2, 8, 18, … (= 2n²) and we get a periodic table where carbon bonds with four hands. Changing this number makes shells hold g·n², reshaping the periodic table, chemistry and the electron layout in the picture. More electrons per level also soften degeneracy pressure and lower the white-dwarf limit (Chandrasekhar mass ∝ g^(−1/2)).')},
  {k:'co',micro:1,win:[0.2,5],pre:'k',name:XL('탄소 → 산소 반응률 ¹²C(α,γ)¹⁶O','Carbon → oxygen reaction rate ¹²C(α,γ)¹⁶O'),min:0.01,max:100,log:true,fmt:v=>'×'+sci(v,3)+microTag('co',v),
    desc:XL('별의 헬륨 연소에서 막 생긴 탄소-12가 헬륨을 하나 더 붙잡아 산소-16이 되는 반응의 빠르기입니다. 이 값이 별이 남기는 탄소와 산소의 비율(지금 약 0.6 : 1)을 정해 "핵천체물리학의 성배"라 불립니다. 너무 빠르면 탄소가 거의 산소로 바뀌고, 너무 느리면 산소가 부족해 물이 드물어집니다. 생명에는 둘 다 필요합니다.',
      'How fast freshly made carbon-12 captures one more helium to become oxygen-16 during helium burning in stars. It sets the carbon-to-oxygen ratio stars leave behind (about 0.6 : 1 today) and is called the "holy grail of nuclear astrophysics". Too fast and carbon turns almost all into oxygen; too slow and oxygen, and so water, is scarce. Life needs both.')});
const DRAKES=[
  {k:'dR',pre:'R*',unit:_t[2475],name:_t[2476],min:1e-4,max:1e5,log:true,fmt:v=>(v<1?v.toFixed(2):v.toPrecision(3))+_t[2477],desc:_t[2478],auto:true},
  {k:'dfp',pre:'fp',unit:'%',name:_t[2479],min:1e-4,max:1,log:true,pct:1,fmt:v=>pct(v),desc:_t[2480]},
  {k:'dne',pre:'nₑ',unit:_t[1161],name:_t[2481],min:1e-4,max:1e3,log:true,fmt:v=>sci(v,2)+_t[1161],desc:_t[2482]},
  {k:'dfl',pre:'fₗ',unit:'%',name:_t[2483],min:1e-9,max:1,log:true,pct:1,fmt:v=>pct(v),desc:_t[2484]},
  {k:'dfi',pre:'fᵢ',unit:'%',name:_t[2485],min:1e-9,max:1,log:true,pct:1,fmt:v=>pct(v),desc:_t[2486]},
  {k:'dfc',pre:'f꜀',unit:'%',name:_t[2487],min:1e-9,max:1,log:true,pct:1,fmt:v=>pct(v),desc:_t[2488]},
  {k:'dL',pre:'L',unit:_t[573],name:_t[2489],min:1,max:1e15,log:true,fmt:v=>fmtYears(v),desc:_t[2490]},
];
function pct(v){if(v<1e-6)return sci(v*100,2)+'%';return v>=0.01?(v*100).toPrecision(3)+'%':v>=1e-4?(v*100).toPrecision(2)+'%':v.toExponential(0).replace('e-','×10⁻').replace(/⁻(\d+)/,(m,d)=>'⁻'+d.split('').map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''));}
const DPRE=[[_t[2491],{}],[_t[2492],{dR:1,dfp:0.35,dne:3,dfl:1,dfi:1,dfc:0.15,dL:1e4}],[_t[2493],{dR:3,dfp:1,dne:1,dfl:1,dfi:0.5,dfc:0.5,dL:1e7}],[_t[2494],{dR:1.5,dfp:0.5,dne:0.05,dfl:0.01,dfi:0.001,dfc:0.01,dL:1000}],[_t[2495],{dfl:1e-6,dfi:1e-6}]];
const drakePart=L=>{const o={};for(const k in DRAKE_DEF)o[k]=L[k]!=null?L[k]:DRAKE_DEF[k];return o;};
/* 학자들이 실제로 제안한 우주 모형 · 모든 곡률 모형은 Ωm + ΩΛ + Ωk = 1 을 만족하도록 맞춤 (H₀ 고정) */
const PRESETS=[[_t[2496],{}],
  [_t[2497],{dm:(1-OB0-ONU0)/(ODM0-ONU0),deOn:false}],
  [_t[2498],{dmOn:false,bary:1e-4,mnu:0,de:1/OL0}],
  [_t[2499],{dm:(2-OB0-ONU0)/(ODM0-ONU0),deOn:false,k:-1}],
  [_t[2500],{dm:(0.3-OB0-ONU0)/(ODM0-ONU0),de:1.70/OL0,k:-1}],
  [_t[2501],{dmOn:false,bary:1e-4,mnu:0,deOn:false,k:1}],
  [_t[2502],{dmOn:false,mnu:40,deOn:false}],
  [_t[2503],{w:-1.5}],
  [_t[2504],{pdOn:true,pdLog:31}],
  [_t[2505],{Q:0.1}],
  [_t[2506],{Q:10}],
  [_t[2507],{strong:1.005}],
  [_t[2508],{strong:1.06}],
  [_t[2509],{hs:2}]];
function lawSummary(L){const cf=CIVF.filter(d=>L[d.k]!=null&&L[d.k]!==LAW_DEF[d.k]).map(d=>' · '+d.name+' '+d.fmt(L[d.k]).split(' (')[0]).join('');return lawSummary1(L)+cf;}
function lawSummary1(L){const dk=DRAKES.some(d=>!d.auto&&L[d.k]!=null&&L[d.k]!==DRAKE_DEF[d.k])?_t[2510]+sci(drakeF(drakePart(L)),2)+')':'';return lawSummary0(L)+dk;}
function lawSummary0(L){if(lawDefault(L))return _t[2511];const p=[];for(const d of LAWS){if(d.sw&&L[d.sw]!==LAW_DEF[d.sw])p.push(d.name.split(' (')[0]+' '+(L[d.sw]?_t[775]:_t[776]));else if(d.k&&L[d.k]!==LAW_DEF[d.k]&&(!d.sw||L[d.sw]))p.push(d.name.split(' (')[0]+' '+d.fmt(L[d.k]));}return p.join(' · ');}
const numVal=(d,v)=>d.pct?v*100:d.ref!=null?v*d.ref:v;
function numStr(v){if(v==null||!isFinite(v))return'';if(v===0)return'0';const a=Math.abs(v);return a>=1e5||a<1e-3?v.toExponential(3).replace(/\.?0+e/,'e').replace('e+','e'):String(+v.toPrecision(5));}
function parseNum(str){let t=String(str).trim().replace(/[×x,\s%]/gi,'').replace(/[−–]/g,'-').replace(/10\^(-?\d+(\.\d+)?)/,'1e$1');const v=Number(t);return t===''||!isFinite(v)?null:v;}
// 레버를 움직였을 때 같은 줄의 입력칸과 '개별 기본값 설정' 버튼을 함께 갱신
// 법칙 이름 옆 실제 물리량 표시 (읽기 전용)
function nvalTxt(d,v){const x=numVal(d,v),a=Math.abs(x);return(d.pre?d.pre+' = ':'')+(a!==0&&(a>=1e5||a<1e-2)?sci(x,4):numStr(x))+(d.unit?' '+d.unit:'');}
function syncRow(el,d,v,def){const row=el.closest('.law');if(!row)return;const nv=row.querySelector('.nval');if(nv)nv.textContent=nvalTxt(d,v);const n=row.querySelector('.num');if(n&&document.activeElement!==n)n.value=numStr(numVal(d,v));const r=row.querySelector('.rst');if(r)r.disabled=v===def;row.classList.toggle('chg',v!==def);}
/* 예민한 법칙(win=[a,b]): 슬라이더 가운데 70%는 결과가 크게 바뀌는 구간 [a,b]를 자세히, 양 끝 15%씩은 극단적인 값 */
const WIN_E=150;
function winTo(d,v){const T=d.lin?(x=>x):Math.log,l=T(Math.max(v,d.min)),la=T(d.win[0]),lb=T(d.win[1]),l0=T(d.min),l1=T(d.max);
  return l<la?WIN_E*(l-l0)/(la-l0):l>lb?1000-WIN_E+WIN_E*(l-lb)/(l1-lb):WIN_E+(1000-2*WIN_E)*(l-la)/(lb-la);}
function winFrom(d,x){const T=d.lin?(x=>x):Math.log,E=d.lin?(x=>x):Math.exp,la=T(d.win[0]),lb=T(d.win[1]),l0=T(d.min),l1=T(d.max);
  return E(x<WIN_E?l0+(la-l0)*x/WIN_E:x>1000-WIN_E?lb+(l1-lb)*(x-1000+WIN_E)/WIN_E:la+(lb-la)*(x-WIN_E)/(1000-2*WIN_E));}
const toSl=(d,v)=>d.win?clamp(winTo(d,v),0,1000):d.sym?500+500*Math.sign(v)*Math.log(1+Math.abs(v)/d.sym)/Math.log(1+d.max/d.sym):d.log?(Math.log(v)-Math.log(d.min))/(Math.log(d.max)-Math.log(d.min))*1000:(v-d.min)/(d.max-d.min)*1000;
const fromSl=(d,x)=>{const u=x/500-1;let v=d.win?winFrom(d,x):d.sym?Math.sign(u)*d.sym*(Math.pow(1+d.max/d.sym,Math.abs(u))-1):d.log?Math.exp(Math.log(d.min)+x/1000*(Math.log(d.max)-Math.log(d.min))):d.min+x/1000*(d.max-d.min);if(d.step)v=Math.round(v/d.step)*d.step;else v=+v.toPrecision(d.win?4:3);if(d.k==='G'||d.k==='dm'||d.k==='bary'||d.k==='Q'||d.k==='fus'||d.k==='alpha'||d.k==='rad'||d.k==='weak'||d.k==='mp'||d.k==='nsym'||d.k==='nsurf'||d.k==='nr0'||d.k==='bhe'){if(Math.abs(v-1)<0.02)v=1;}if(d.k==='be8'&&Math.abs(v-91.84)<4)v=91.84;if(d.k==='w'&&Math.abs(v+1)<0.015)v=-1;if(d.k in DRAKE_DEF&&Math.abs(Math.log(v/DRAKE_DEF[d.k]))<0.06)v=DRAKE_DEF[d.k];if(d.k==='k'&&Math.abs(v)<0.0015)v=0;if(d.k==='de'&&Math.abs(v-1)<0.04)v=1;if(d.k==='de'&&Math.abs(v)<0.005)v=0;if(d.k==='mnu'&&Math.abs(Math.log(v/0.06))<0.06)v=0.06;if((d.k==='imf'||d.k==='tov')&&Math.abs(v-2.3)<0.025)v=2.3;return v;};
// 물리 법칙 섹션 (접고 펴기). 항목은 LAWS의 k 또는 sw 이름
const LAW_SECS=[
  {id:'mat',t:_t[2512],s:_t[2513],ks:['G','dm','bary','mwdm','mnu','pbh','rad']},
  {id:'exp',t:_t[2514],s:_t[2515],ks:['de','w','k']},
  {id:'seed',t:_t[2516],s:_t[2517],ks:['Q','ns']},
  {id:'nuc',t:_t[2518],s:_t[2519],ks:['fus','strong','weak','dnp','hoyle']},
  {id:'stel',t:XL('별의 탄생과 죽음','Birth and death of stars'),s:XL('초기 질량 함수 · 중성자별 최대 질량','Initial mass function · maximum neutron-star mass'),ks:['imf','tov']},
  {id:'atom',t:_t[2520],s:_t[2521],ks:['alpha','me']},
  {id:'far',t:_t[2522],s:_t[2523],ks:['gw','hawk','pdLog']},
  {id:'exo',t:XL('가설적 천체와 시공간','Hypothetical objects and spacetime'),s:XL('화이트홀 · 웜홀 · 우주 끈 · 쿼크별','White holes · wormholes · cosmic strings · quark stars'),ks:['wh','wm','cs','qs']}];
let lawSecClosed={};try{lawSecClosed=JSON.parse(localStorage.getItem('lawSecClosed')||'{}')||{};}catch(e){}
function lawSecSave(){try{localStorage.setItem('lawSecClosed',JSON.stringify(lawSecClosed));}catch(e){}}
const XSEE={wh:1,wm:1,cs:1,qs:1};
function lawRowHtml(d,i,L){const on=d.sw?L[d.sw]:true,changed=(d.sw&&L[d.sw]!==LAW_DEF[d.sw])||(d.k&&L[d.k]!==LAW_DEF[d.k]);
    return'<div class="law'+(changed?' chg':'')+'"><div class="lh"><b>'+esc(d.name)+infBtn(d.k||d.sw,d.name)+'</b>'+(d.k?'<span class="nval"'+(on?'':' style="opacity:.45"')+_t[2524]+esc(nvalTxt(d,L[d.k]))+'</span>':'')+'<button class="rst" data-rst="'+'L'+i+'"'+(changed?'':' disabled')+_t[2525]+(d.sw?'<button class="sw" data-sw="'+i+'" role="switch" aria-checked="'+on+'" aria-label="'+esc(d.name)+_t[2526]:'')+'</div>'+
    '<p>'+esc(d.desc)+'</p>'+(XSEE[d.k]?'<button class="act img xsee" data-xsee="'+d.k+'">'+XL('3D와 1인칭으로 구경하기','See it in 3D and first person')+'</button>':'')+(d.k?'<div class="lv">'+(d.win?_t[2527]:'')+'<input type="range" min="0" max="1000" data-lv="'+i+'" value="'+Math.round(toSl(d,L[d.k]))+'"'+(on?'':' disabled')+' aria-label="'+esc(d.name)+_t[2528]+(d.win?'<i class="winB" aria-hidden="true"></i></span>':'')+'<span class="lvE" data-le="'+i+'"'+(on?' tabindex="0" role="button"':' aria-disabled="true"')+_t[2529]+esc(d.fmt(L[d.k]))+'</span></div>':'')+'<div class="lnk" data-lnk="L'+i+'" hidden></div></div>';}
function lawSecHtml(L){const used=new Set();
  const html=LAW_SECS.map(S0=>{const items=S0.ks.map(k=>{const i=LAWS.findIndex(d=>(d.k||d.sw)===k);if(i>=0)used.add(i);return i;}).filter(i=>i>=0);
    const nChg=items.filter(i=>{const d=LAWS[i];return(d.sw&&L[d.sw]!==LAW_DEF[d.sw])||(d.k&&L[d.k]!==LAW_DEF[d.k]);}).length,cl=!!lawSecClosed[S0.id];
    return'<section class="lsec'+(cl?' closed':'')+'" data-sec="'+S0.id+'"><button class="lsecH" data-sec-t="'+S0.id+'" aria-expanded="'+!cl+'"><span class="lsA">▾</span><b>'+esc(S0.t)+'</b><small>'+esc(S0.s)+'</small><em>'+items.length+_t[1161]+(nChg?' · '+nChg+_t[2530]:'')+'</em></button><div class="lsecB">'+items.map(i=>lawRowHtml(LAWS[i],i,L)).join('')+'</div></section>';}).join('');
  const rest=LAWS.map((d,i)=>used.has(i)||d.micro?'':lawRowHtml(d,i,L)).join('');
  return _t[2531]+html+rest;}
function renderLaws(){
  const L=pendingLaw;
  $('presets').innerHTML=PRESETS.map((p,i)=>'<button class="chip" data-pre="'+i+'">'+esc(p[0])+'</button>').join('');
  $('lawList').innerHTML=lawSecHtml(L);
  $('drPre').innerHTML=DPRE.map((p,i)=>'<button class="chip" data-dpre="'+i+'">'+esc(p[0])+'</button>').join('');
  $('drList').innerHTML=DRAKES.map((d,i)=>{const v=L[d.k]!=null?L[d.k]:DRAKE_DEF[d.k],changed=v!==DRAKE_DEF[d.k];
    return'<div class="law sm'+(changed&&!d.auto?' chg':'')+(d.auto?' auto':'')+'"><div class="lh"><b>'+esc(d.name)+infBtn(d.k,d.name)+'</b>'+(d.auto?_t[2532]:'<label class="nbox">'+(d.pre?'<i>'+d.pre+' =</i>':'')+'<input class="num" data-ni="'+'D'+i+'" inputmode="decimal" spellcheck="false" value="'+numStr(numVal(d,v))+'"'+(true?'':' disabled')+' aria-label="'+esc(d.name)+_t[2533]+(d.unit?'<em>'+d.unit+'</em>':'')+'</label>'+'<button class="rst" data-rst="'+'D'+i+'"'+(changed?'':' disabled')+_t[2525])+'</div><p>'+esc(d.desc)+'</p><div class="lv"><input type="range" min="0" max="1000" data-dv="'+i+'" value="'+Math.round(clamp(toSl(d,clamp(v,d.min,d.max)),0,1000))+'"'+(d.auto?' disabled':'')+' aria-label="'+esc(d.name)+'"><span>'+esc(d.fmt(v))+'</span></div><div class="lnk" data-lnk="D'+i+'" hidden></div></div>';}).join('');
  decBox();civfBox();lawOutcome();atomRefresh(true);
}
// 문명 퇴보 (암흑기) 사전 설정: 스위치 + 빈도/깊이 레버
const CIVF=[{k:'hs',pre:'n',unit:_t[2534],name:_t[2535],min:1,max:12,log:false,step:1,fmt:v=>Math.round(v)+_t[2534]+(Math.round(v)===4?_t[2536]:''),desc:_t[2537]},
  {k:'zc',pre:'[Fe/H]₀',name:_t[2538],min:-4,max:1,log:false,step:0.05,fmt:v=>'[Fe/H]crit = '+(v>=0?'+':'−')+Math.abs(v).toFixed(2)+_t[2539]+pct(Math.pow(10,v))+_t[2540],desc:_t[2541]}];
function civfBox(){const L=pendingLaw;
  $('civfBox').innerHTML=CIVF.map((d,i)=>'<div class="law sm'+(L[d.k]!==LAW_DEF[d.k]?' chg':'')+'"><div class="lh"><b>'+esc(d.name)+infBtn(d.k,d.name)+'</b>'+'<label class="nbox">'+(d.pre?'<i>'+d.pre+' =</i>':'')+'<input class="num" data-ni="'+'V'+i+'" inputmode="decimal" spellcheck="false" value="'+numStr(numVal(d,L[d.k]))+'" aria-label="'+esc(d.name)+_t[2533]+(d.unit?'<em>'+d.unit+'</em>':'')+'</label>'+'<button class="rst" data-rst="'+'V'+i+'"'+(L[d.k]!==LAW_DEF[d.k]?'':' disabled')+_t[2525]+'</div><p>'+esc(d.desc)+'</p><div class="lv"><input type="range" min="0" max="1000" data-vv="'+i+'" value="'+Math.round(clamp(toSl(d,clamp(L[d.k],d.min,d.max)),0,1000))+'" aria-label="'+esc(d.name)+'"><span>'+esc(d.fmt(L[d.k]))+'</span></div></div>').join('');}
const DECS=[{k:'decR',ref:1.2,unit:_t[1413],name:_t[2542],min:1e-3,max:100,log:true,fmt:v=>_t[2543]+(1.2*v).toPrecision(2)+_t[772]},
  {k:'decD',pre:_t[2544],ref:37,unit:'%',name:_t[2545],min:0.01,max:10,log:true,fmt:v=>_t[2546]+Math.round(Math.min(95,12*v))+'~'+Math.round(Math.min(95,62*v))+_t[2547]}];
function decBox(){const L=pendingLaw,on=L.decOn!==false,chg=on!==LAW_DEF.decOn||DECS.some(d=>L[d.k]!==LAW_DEF[d.k]);
  $('decBox').innerHTML='<div class="law sm'+(chg?' chg':'')+_t[2548]+infBtn('dec',_t[2549])+'</b>'+'<button class="rst" data-rst="'+'Cs'+'"'+(on!==LAW_DEF.decOn?'':' disabled')+_t[2525]+'<button class="sw" data-dsw="1" role="switch" aria-checked="'+on+_t[2550]+
    DECS.map((d,i)=>'<div class="law sm'+(on&&L[d.k]!==LAW_DEF[d.k]?' chg':'')+'"><div class="lh"><b>'+esc(d.name)+infBtn('dec',d.name)+'</b>'+'<label class="nbox">'+(d.pre?'<i>'+d.pre+' =</i>':'')+'<input class="num" data-ni="'+'C'+i+'" inputmode="decimal" spellcheck="false" value="'+numStr(numVal(d,L[d.k]))+'"'+(on?'':' disabled')+' aria-label="'+esc(d.name)+_t[2533]+(d.unit?'<em>'+d.unit+'</em>':'')+'</label>'+'<button class="rst" data-rst="'+'C'+i+'"'+(L[d.k]!==LAW_DEF[d.k]?'':' disabled')+_t[2525]+'</div><div class="lv"><input type="range" min="0" max="1000" data-cv="'+i+'" value="'+Math.round(clamp(toSl(d,clamp(L[d.k],d.min,d.max)),0,1000))+'"'+(on?'':' disabled')+' aria-label="'+esc(d.name)+'"><span>'+esc(d.fmt(L[d.k]))+'</span></div></div>').join('');}
// R*: 물리 법칙에서 추정한 우리은하급 은하의 별 형성률 (기본 법칙 = 1.5개/년)
function rStarAuto(L,C){const tref=C.T0||Math.min(C.tFinal,13.8);let grow=0;try{grow=clamp(L.Q*C.DofT(tref)/DSTD,0,5);}catch(e){}
  const v=1.5*L.bary*Math.pow(grow,2)*L.G*(L.dmOn?Math.pow(Math.max(L.dm,0.05),0.3):0.25);return clamp(+v.toPrecision(3),0.001,5000);}
function syncRStar(C){const v=rStarAuto(pendingLaw,C||buildCosmo(pendingLaw));pendingLaw.dR=v;const inp=document.querySelector('#drList [data-dv="0"]');if(inp){const d=DRAKES[0];inp.value=Math.round(clamp(toSl(d,clamp(v,d.min,d.max)),0,1000));inp.nextElementSibling.textContent=d.fmt(v);}}
function drakeOut(){const L=drakeEff(pendingLaw),N=L.dR*L.dfp*L.dne*L.dfl*L.dfi*L.dfc*L.dL,F=drakeF(L),lf=L.dL/DRAKE_DEF.dL,effChg=Math.abs(L._fZ-1)>0.005||Math.abs(L._fH-1)>0.005||Math.abs(L._fS-1)>0.005;
  const X=(L.dfl/DRAKE_DEF.dfl)*(L.dfi/DRAKE_DEF.dfi)*(L.dfc/DRAKE_DEF.dfc),nb=Math.min(CIV_N*F*(1+Math.min(1,Math.max(0,(X-1)*0.3))*1.3),CIV_MAX),q=LIFE_P(L),pHz=1-Math.exp(-HZ_LAM(L));
  const born=nb<0.5?_t[2551]+nb.toPrecision(1)+_t[838]:_t[1267]+Math.round(nb)+_t[1161];const pc=v=>(v*100>=10?Math.round(v*100):+(v*100).toPrecision(2))+'%';
  $('drOut').innerHTML=rows([[_t[2552],'<b>'+(N>=1?sci(N,3):N.toPrecision(2))+_t[2553]+(N<1?_t[2554]:N<100?_t[2555]:_t[2556])+'<br><span class="mut">N = R*·fp·nₑ·fₗ·fᵢ·f꜀·L = '+[L.dR,L.dfp,L.dne,L.dfl,L.dfi,L.dfc].map(v=>v<0.01?v.toExponential(0):+v.toPrecision(2)).join(' × ')+' × '+sci(L.dL,2)+_t[573]+(effChg?_t[2557]:'')+'</span>'],
    [_t[2558],_t[2559]+pc(L.dfp)+_t[2560]+pc(0.95*L.dfp)+_t[2561]+pc(pHz)+_t[2562]+(HZ_LAM(L)/Math.max(pHz,1e-9)).toFixed(1)+_t[2563]],
    [_t[2564],_t[2565]+pc(q[0])+_t[2566]+pc(q[1])+_t[2567]+pc(q[2])+_t[2568]],
    [_t[2569],_t[2570]+born+(lawDefault(pendingLaw)?_t[2571]:'')],
    [_t[2572],lf===1?_t[2573]:_t[2574]+sci(lf,2)+(lf<0.01?_t[2575]:lf>100?_t[2576]:'')]]);}
let outT=0;
function erlCdfU(n,x){let t=Math.exp(-x),s=t;for(let k=1;k<n;k++){t*=x/k;s+=t;}return 1-s;}
function lawOutcome(){clearTimeout(outT);outT=setTimeout(()=>{
  const L=pendingLaw,C=buildCosmo(L),G=L.G,Gm=Math.pow(G,1.5),out=[];syncRStar(C);
  updLinks();document.querySelectorAll('#lawList .lvE').forEach(sp=>{if(sp.querySelector('input'))return;const d=LAWS[+sp.dataset.le];if(d&&d.k&&['alpha','strong','me','dnp','hoyle'].includes(d.k))sp.textContent=d.fmt(L[d.k]);});
  let fate;if(C.crunch)fate=_t[2577]+fmtGyr(C.turn)+_t[2578]+fmtGyr(C.crunch)+_t[2579];
  else if(C.rip)fate=_t[2580]+fmtGyr(C.rip)+_t[2581];
  else if(C.OL>0)fate=_t[2582];else fate=_t[2583];
  {const life=C.crunch||C.rip;if(life)fate+=_t[2584]+fmtGyr(life)+'</b> <span class="mut">('+sci(life*1e9,3)+_t[2585];
   else fate+=_t[2586]+sci(C.tFinal*1e9,1)+_t[2587]+(L.hawk?_t[2588]:_t[2589])+'</span>';}
  out.push([_t[2590],fate]);
  out.push([_t[2591],C.T0?fmtGyr(C.T0)+(C.T0?_t[2592]+(C.HofT(C.T0)*977.79).toFixed(1)+' km/s/Mpc':''):_t[2593]]);
  const K=starK(L);
  out.push([_t[900],C.tEq?fmtGyr(C.tEq)+' (z≈'+(1/C.aEq-1).toFixed(0)+')':_t[2594]]);
  out.push([_t[2595],fmtGyr(C.tRec)]);
  out.push([_t[2596],K.nofus==='deut'?_t[2597]:_t[2598]+(K.X*100).toFixed(1)+_t[2599]+(K.Yp*100).toFixed(1)+'%'+(K.hx<1&&K.nofus!=='ecap'?_t[2600]:'')]);
  if(K.nofus)out.push([_t[2601],K.nofus==='deut'?_t[2602]:K.nofus==='dnp'?_t[2603]:_t[2604]]);
  else if(K.pepOnly)out.push([_t[2601],_t[2605]]);
  {const a=smallF(1e9,L),b=smallF(1e12,L);if(Math.abs(a-1)>0.005||Math.abs(b-1)>0.005)out.push([_t[2606],_t[2607]+a.toFixed(2)+_t[2608]+b.toFixed(2)+(L.dmOn&&L.mwdm<1e3?_t[2609]+fmtMass(wdmMhm(L))+_t[2610]:'')]);
   const fp=pbhEff(L);if(fp>0)out.push([_t[2611],(fp>3e-3?'<b class="bad">':'<b>')+_t[2612]+pct(fp)+_t[2613]+(fp>0.01?_t[2614]:_t[2615])+_t[2616]+(fp>3e-3?_t[2617]:'')]);}
  if(L.whOn)out.push([XL('화이트홀','White holes'),XL('원시 화이트홀 <b>'+Math.round(L.wh)+'개</b>가 약 1.5억~600억 년 사이에 하나씩 분출한 뒤 블랙홀로 붕괴 · 은하 중심 블랙홀(4×10⁶ M☉)은 약 ','<b>'+Math.round(L.wh)+'</b> primordial white holes erupt one by one between ~150 Myr and ~60 Gyr, then collapse to black holes · a 4×10⁶ M☉ central black hole bounces into a white hole after about ')+fmtYears(whBounceT(4e6,L)*1e9)+XL(' 뒤 화이트홀로 반등','')]);
  if(L.wmOn)out.push([XL('웜홀','Wormholes'),XL('<b>'+Math.round(L.wm)+'쌍</b> · 목 반지름 0.01~100 AU · 목 하나를 열어 두려면 약 −5×10⁵ ~ −5×10⁹ M☉의 음의 질량 필요 (널 에너지 조건 위반)','<b>'+Math.round(L.wm)+' pairs</b> · throat radius 0.01–100 AU · holding one open takes about −5×10⁵ to −5×10⁹ M☉ of negative mass (violates the null energy condition)')+(C.rip?XL(' · 팬텀 에너지로 계속 커짐',' · keep growing on phantom energy'):'')]);
  {const a=L.imf!=null?L.imf:IMF0;if(a!==IMF0)out.push([XL('초기 질량 함수','Initial mass function'),XL('α = '+a.toFixed(2)+' · 8 M☉ 이상 별의 질량 비율 <b>'+(imfHi(a)*100).toFixed(1)+'%</b> (기본 '+(imfHi(IMF0)*100).toFixed(1)+'%) → 초신성·무거운 원소·되먹임 ','α = '+a.toFixed(2)+' · mass fraction in stars above 8 M☉ <b>'+(imfHi(a)*100).toFixed(1)+'%</b> (default '+(imfHi(IMF0)*100).toFixed(1)+'%) → supernovae, heavy elements, feedback ')+xr(imfR(L))]);}
  {const v=L.tov||2.3;if(v!==2.3)out.push([XL('중성자별 최대 질량','Maximum neutron-star mass'),'<b>'+v.toFixed(2)+' M☉</b> · '+(v<1.25?'<b class="bad">'+XL('초신성 뒤 중심핵이 모두 블랙홀 → 펄서·마그네타가 없음','every core left after a supernova becomes a black hole → no pulsars or magnetars')+'</b>':v<1.9?XL('중성자별 일부가 바로 블랙홀로 붕괴','some neutron stars collapse straight into black holes'):XL('중성자별끼리 충돌해도 중성자별로 남기 쉬움','merging neutron stars tend to stay neutron stars'))+(v>3.2?' · <b class="bad">'+XL('인과율 한계(약 3.2 M☉) 초과','beyond the causality limit (~3.2 M☉)')+'</b>':'')]);}
  if(L.csOn){const g=L.cs;out.push([XL('우주 끈','Cosmic strings'),'Gμ = <b>'+sci(g,2)+'</b> · η ≈ '+sci(Math.sqrt(g)*1.22e19,2)+' GeV · '+XL('은하 이중 상 간격 ~','galaxy double images ~')+fmtArc(4*Math.PI*g*206265)+(g>=1e-7?XL(' · 항적이 아직 은하가 아닌 헤일로의 첫 별 형성을 앞당김',' · wakes bring forward first star formation in halos not yet galaxies'):XL(' · 항적은 너무 약해 구조 형성에 영향 없음',' · wakes too weak to affect structure formation'))+(g>1.5e-7?' · <b class="bad">'+XL('CMB 관측 상한(1.5×10⁻⁷) 초과','above the CMB bound (1.5×10⁻⁷)')+'</b>':'')]);}
  if(L.qsOn)out.push([XL('쿼크별','Quark stars'),XL('새 중성자별의 <b>'+pct(L.qs)+'</b>가 쿼크 노바를 일으키며 쿼크별로 바뀜 · 1.4 M☉ 반지름 약 '+qsR(1.4).toFixed(1)+' km','<b>'+pct(L.qs)+'</b> of new neutron stars turn into quark stars in a quark nova · a 1.4 M☉ quark star has a radius of about '+qsR(1.4).toFixed(1)+' km')]);
  if(K.fCO<0.5&&!K.nofus)out.push([_t[2618],(K.fCO<1e-3?'<b class="bad">':'<b>')+_t[2619]+sci(1/K.fCO,2)+_t[2620]]);
  if(!K.nofus){const nh=Math.round(L.hs||4),LL=Object.assign({},LAW_DEF,DRAKE_DEF,L),fiD=clamp(LL.dfi,1e-15,0.999),kq=LIFE_P(LL)[1]/fiD;let x0=1e-6,x1=1e6;for(let i=0;i<120;i++){const m=Math.sqrt(x0*x1);if(erlCdfU(nh,m)<fiD)x0=m;else x1=m;}const a=5/Math.sqrt(x0*x1),Pk=W=>Math.min(1,kq*erlCdfU(nh,W/a));
    out.push([_t[2621]+nh+_t[838],_t[2622]+sci(a,2)+_t[2623]+pct(Pk(5))+_t[2624]+pct(Pk(1.8))+_t[2625]+pct(Pk(68))]);
    {const zc=L.zc!=null?L.zc:-1.5;out.push([_t[2626],_t[2627]+pct(Math.pow(10,zc))+' · [Fe/H]crit = '+(zc>=0?'+':'−')+Math.abs(zc).toFixed(2)+' + log(r/1 AU) (Johnson & Li 2012)']);}}
  if(Math.abs(K.Ry-1)>1e-3&&!K.nofus)out.push([_t[2628],_t[2629]+Math.round(273*K.Ry)+'~'+Math.round(373*K.Ry)+_t[2630]+sci(1/(K.Ry*K.Ry),2)+_t[2631]]);
  {const k=L.k||0;if(k===0)out.push([_t[2632],_t[2633]]);
    else{const A=Math.sqrt(3)/4*BOX*BOX,ex=A/(C.Rc*C.Rc)*180/Math.PI;out.push([_t[2632],(k<0?_t[2634]:_t[2635])+(C.Rc/1000).toFixed(1)+_t[2636]+(k<0?'+ ':'− ')+ex.toFixed(3)+'°'+(k<0?_t[2637]:'')]);}}
  const tf=firstGalT(L,C);
  out.push([_t[2638],tf!=null&&tf<C.tFinal?_t[1267]+fmtGyr(tf)+_t[1314]:_t[2639]]);
  const sunLife=tLife(Gm)*K.TK*(Gm<0.08?Infinity:1);out.push([_t[2640],K.nofus?_t[2641]:Gm<0.08?_t[2642]:_t[1267]+fmtYears(sunLife*1e9)]);
  if(!K.nofus)out.push([_t[2643],_t[2574]+sci(Math.pow(G,6)*K.LK>0?Lms(Math.max(Gm,0.08))*K.LK:0,2)]);
  out.push([_t[2644],K.nofus?_t[2645]:K.pf<0.005?_t[2646]:_t[1267]+Math.round(K.pf*100)+_t[2647]+(1-0.95*K.pf).toFixed(2)]);
  if(Math.abs(C.fnu-FNU0)>1e-6)out.push([_t[2648],(C.fnu*100).toFixed(1)+_t[2649]+nuSupp(1e10,C,L).toFixed(2)+_t[2650]+nuSupp(1e15,C,L).toFixed(2)]);
  out.push([_t[2651],(1.4/Gm).toFixed(2)+' M☉']);
  out.push([_t[2652],L.hawk?_t[1267]+sci(1.16e67*G*G,2)+_t[573]:_t[2653]]);
  {const M=microK(L),nucChg=['nsym','nsurf','nr0'].some(k=>(L[k]||1)!==1),chg=(L.mp||1)!==1||L.qdOn||M.fCh<1||(L.co||1)!==1||nucChg||(L.bhe||1)!==1||M.be8!==91.84;if(chg){const p=[];if(nucChg)p.push(XL('안정 원자핵 Z ≤ ','stable nuclei Z ≤ ')+Math.round(M.Zmax)+XL(' · 가장 단단한 A ≈ ',' · most bound A ≈ ')+M.Apk);if((L.bhe||1)!==1)p.push(XL('헬륨-4 결합 ×','helium-4 binding ×')+sci(L.bhe,3)+XL(' → 별 수명 ×',' → star lifetimes ×')+(M.qHe/QHE0).toFixed(2));if(M.be8!==91.84)p.push('E(⁸Be) '+M.be8.toFixed(1)+' keV'+(M.be8b?XL(' → ⁸Be 안정',' → stable ⁸Be'):XL(' → 탄소 ×',' → carbon ×')+(M.fBe>=0.01?M.fBe.toFixed(2):sci(M.fBe,1))));if((L.mp||1)!==1)p.push(XL('양성자 질량 ×','proton mass ×')+sci(L.mp,3)+' (μ = '+M.mu.toPrecision(4)+')');if(L.qdOn)p.push(XL('전기 반발/중력 ','repulsion/gravity ')+sci(M.qdR,2)+(M.qdR>=1?' → <b class="bad">'+XL('별이 생기지 않음','no stars form')+'</b>':''));if(M.fCh<1)p.push(XL('분자 화학 ×','molecular chemistry ×')+(M.fCh>=0.01?M.fCh.toFixed(2):sci(M.fCh,1))+(M.Zmax<8?XL(' (산소까지 안정하지 않음)',' (nuclei unstable up to oxygen)'):''));out.push([XL('원자의 구성 요소','Ingredients of atoms'),p.join(' · ')]);}}
  if(!lawDefault(L))out.push([_t[2370],_t[2654]]);
  $('lawOut').innerHTML=rows(out);drakeOut();
},60);}
const lawsEl=$('laws');
lawsEl.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-sec-t],[data-sec-all]');if(!t)return;
  if(t.dataset.secAll!=null){const cl=t.dataset.secAll==='0';LAW_SECS.forEach(s=>{lawSecClosed[s.id]=cl;});document.querySelectorAll('#lawList .lsec').forEach(x=>{x.classList.toggle('closed',cl);x.querySelector('.lsecH').setAttribute('aria-expanded',!cl);});}
  else{const id=t.dataset.secT,sec=t.closest('.lsec'),cl=!sec.classList.contains('closed');sec.classList.toggle('closed',cl);t.setAttribute('aria-expanded',!cl);lawSecClosed[id]=cl;}lawSecSave();});
lawsEl.addEventListener('input',e=>{const t=e.target;if(t.dataset.vv!=null){const d=CIVF[+t.dataset.vv];pendingLaw[d.k]=fromSl(d,+t.value);t.nextElementSibling.textContent=d.fmt(pendingLaw[d.k]);syncRow(t,d,pendingLaw[d.k],LAW_DEF[d.k]);return;}if(t.dataset.cv!=null){const d=DECS[+t.dataset.cv];pendingLaw[d.k]=fromSl(d,+t.value);t.nextElementSibling.textContent=d.fmt(pendingLaw[d.k]);syncRow(t,d,pendingLaw[d.k],LAW_DEF[d.k]);return;}if(t.dataset.dv!=null){const d=DRAKES[+t.dataset.dv];pendingLaw[d.k]=fromSl(d,+t.value);t.nextElementSibling.textContent=d.fmt(pendingLaw[d.k]);syncRow(t,d,pendingLaw[d.k],DRAKE_DEF[d.k]);drakeOut();return;}if(t.dataset.lv==null)return;const d=LAWS[+t.dataset.lv];pendingLaw[d.k]=fromSl(d,+t.value);const sp=t.closest('.lv').querySelector('.lvE');if(sp)sp.textContent=d.fmt(pendingLaw[d.k]);syncRow(t,d,pendingLaw[d.k],LAW_DEF[d.k]);lawOutcome();});
lawsEl.addEventListener('change',e=>{const t=e.target;if(!t.classList||!t.classList.contains('num'))return;const r=t.dataset.ni,i=+r.slice(1),d=r[0]==='L'?LAWS[i]:r[0]==='D'?DRAKES[i]:r[0]==='V'?CIVF[i]:DECS[i];
  let v=parseNum(t.value);if(v==null){renderLaws();return;}if(d.pct)v/=100;else if(d.ref!=null){v/=d.ref;if(Math.abs(v-1)<2e-3)v=1;}
  const lo=d.min,hi=d.max;let msg='';if(v<lo||v>hi){msg=(v<lo?_t[2655]:_t[2656])+_t[2657]+numStr(numVal(d,v<lo?lo:hi))+(d.unit?' '+d.unit:'')+(d.ref!=null?' ('+d.fmt(v<lo?lo:hi)+')':'');v=clamp(v,lo,hi);}
  if(d.log&&v<=0)v=lo;if(d.step)v=Math.round(v/d.step)*d.step;v=+v.toPrecision(6);
  pendingLaw[d.k]=v;renderLaws();if(msg)toast(_t[2658]+msg);});
{const zb=$('zBtn'),zh=$('zHelp');if(zb&&zh)zb.addEventListener('click',e=>{e.stopPropagation();zh.hidden=!zh.hidden;zb.setAttribute('aria-expanded',String(!zh.hidden));});}
// 레버 옆 ×n 직접 입력: 배율 항목(ref 있음)은 기본값 대비 배율, 나머지는 표시된 값 그대로
function lawEdit(sp){if(!sp||sp.getAttribute('aria-disabled')==='true'||sp.querySelector('input'))return;const d=LAWS[+sp.dataset.le],v=pendingLaw[d.k];
  const mul=d.ref!=null;sp.classList.add('ed');sp.innerHTML=(mul?'<i>×</i>':'')+'<input class="lvIn" inputmode="decimal" spellcheck="false" aria-label="'+esc(d.name)+_t[2659]+numStr(d.pct?v*100:v)+'">'+(!mul&&d.unit?'<i>'+d.unit+'</i>':'');
  const inp=sp.querySelector('input');inp.focus();inp.select();let done=false;
  const commit=ok=>{if(done)return;done=true;if(!ok){renderLaws();return;}let x=parseNum(inp.value);if(x==null){renderLaws();return;}if(d.pct)x/=100;if(mul&&Math.abs(x-1)<2e-3)x=1;
    const lo=d.min,hi=d.max;let msg='';if(x<lo||x>hi){const c=x<lo?lo:hi;msg=(x<lo?_t[2655]:_t[2656])+_t[2657]+d.fmt(c);x=c;}
    if(d.log&&x<=0)x=lo;if(d.step)x=Math.round(x/d.step)*d.step;x=+x.toPrecision(6);pendingLaw[d.k]=x;renderLaws();if(msg)toast(_t[2658]+msg);};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();commit(true);}else if(e.key==='Escape'){e.preventDefault();commit(false);}e.stopPropagation();});
  inp.addEventListener('blur',()=>commit(true));}
lawsEl.addEventListener('click',e=>{const sp=e.target.closest&&e.target.closest('.lvE');if(sp)lawEdit(sp);});
lawsEl.addEventListener('keydown',e=>{const sp=e.target.classList&&e.target.classList.contains('lvE')?e.target:null;if(sp&&(e.key==='Enter'||e.key===' ')){e.preventDefault();lawEdit(sp);}});
lawsEl.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('num'))e.target.blur();});
lawsEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.rst!=null){const r=b.dataset.rst,i=+r.slice(1);
    if(r==='Cs')pendingLaw.decOn=LAW_DEF.decOn;else if(r[0]==='V')pendingLaw[CIVF[i].k]=LAW_DEF[CIVF[i].k];else if(r[0]==='C')pendingLaw[DECS[i].k]=LAW_DEF[DECS[i].k];
    else if(r[0]==='D')pendingLaw[DRAKES[i].k]=DRAKE_DEF[DRAKES[i].k];
    else{const d=LAWS[i];if(d.sw)pendingLaw[d.sw]=LAW_DEF[d.sw];if(d.k)pendingLaw[d.k]=LAW_DEF[d.k];}
    renderLaws();return;}
  if(b.dataset.sw!=null){const d=LAWS[+b.dataset.sw];pendingLaw[d.sw]=!pendingLaw[d.sw];renderLaws();return;}
  if(b.dataset.dsw!=null){pendingLaw.decOn=pendingLaw.decOn===false;decBox();return;}
  if(b.dataset.pre!=null){pendingLaw=Object.assign({},LAW_DEF,drakePart(pendingLaw),PRESETS[+b.dataset.pre][1]);renderLaws();return;}
  if(b.dataset.dpre!=null){Object.assign(pendingLaw,DRAKE_DEF,DPRE[+b.dataset.dpre][1]);renderLaws();return;}
  if(b.id==='lawReset'){pendingLaw=Object.assign({},LAW_DEF,DRAKE_DEF);renderLaws();return;}
  if(b.id==='lawStart'){lawsEl.hidden=true;openModes();return;}
  if(b.id==='lawClose'&&V.started){lawsEl.hidden=true;V.playing=V.wasPlaying;syncPlay();}
});
function openLaws(){pendingLaw=Object.assign({},LAW_DEF,DRAKE_DEF,LAW);V.wasPlaying=V.playing;V.playing=false;syncPlay();$('lawClose').hidden=!V.started;lawsEl.hidden=false;renderLaws();}
/* ===== 법칙 자세히 보기: 원자의 구성 요소와 비율 (2D 그림 + 정상 범위 레버) =====
   레버는 본문과 같은 LAWS 항목(lawRowHtml)이라 입력·개별 기본값·스위치·직접 입력·정상 범위(win) 표시가 그대로 동작 */
const AT_GR=[
  {t:XL('양성자 p⁺','Proton p⁺'),c:'#ff7a6b',s:XL('원자핵의 양전하 · 질량이 별의 크기와 분자의 단단함을 정합니다','The positive charge of the nucleus · its mass sets the size of stars and the stiffness of molecules'),ks:['mp']},
  {t:XL('원자핵의 p · n 구성','p · n make-up of nuclei'),c:'#aab3c5',s:XL('원소마다 양성자와 중성자를 몇 개씩 담는지, 어디까지 안정한지를 정합니다 (액체 방울 모형)','How many protons and neutrons each element holds, and how far the stable elements go (liquid-drop model)'),ks:['nsym','nr0','nsurf','npair']},
  {t:XL('특정 원자','Specific nuclei'),c:'#ffc861',s:XL('헬륨-4는 별의 연료 효율을, 베릴륨-8은 탄소가 생기는 길을, 탄소→산소 반응은 둘의 비율을 정합니다','Helium-4 sets the fuel efficiency of stars, beryllium-8 the road to carbon, and carbon → oxygen their ratio'),ks:['bhe','be8','co']},
  {t:XL('전자와 전하 균형','Electrons and charge balance'),c:'#7dd3fc',s:XL('전자 껍질의 정원과, 전자 수 : 양성자 수 (원자 하나에 남는 알짜 전하)','How many electrons fit in a shell, and electrons : protons (the net charge left on each atom)'),ks:['eg','qd']}];
const AT_KS=AT_GR.flatMap(g=>g.ks);
const AT_EL=[['H',1,0,XL('수소','Hydrogen')],['He',2,2,XL('헬륨','Helium')],['Li',3,4,XL('리튬','Lithium')],['C',6,6,XL('탄소','Carbon')],['N',7,7,XL('질소','Nitrogen')],['O',8,8,XL('산소','Oxygen')],['Na',11,12,XL('나트륨','Sodium')],['Si',14,14,XL('규소','Silicon')],['Ca',20,20,XL('칼슘','Calcium')],['Fe',26,30,XL('철','Iron')],['Au',79,118,XL('금','Gold')],['Pb',82,126,XL('납','Lead')],['U',92,146,XL('우라늄','Uranium')]];
const atN=(el,K)=>el[1]<=2||!K.aOf?el[2]:Math.max(0,Math.round((el[1]+el[2])*K.aOf(el[1])/NUC0.aOf(el[1]))-el[1]);
const EL_SYM='H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
let atEl=3,atRaf=0,atT0=0,atK=null;
const atPop=document.createElement('div');atPop.id='atomPop';atPop.hidden=true;
atPop.innerHTML='<div class="apCard" role="dialog" aria-modal="true" aria-labelledby="apTitle"><button class="x" id="apX" aria-label="'+XL('닫기','Close')+'">×</button>'+
  '<h2 id="apTitle">'+XL('법칙 자세히 보기 · 원자의 구성 요소','Laws in detail · what atoms are made of')+'</h2>'+
  '<p class="note">'+XL('양성자·중성자·전자와 그 비율을 정합니다. 레버 가운데 밝은 구간이 정상 범위이고, 값은 본문의 같은 법칙과 연결됩니다. 설명은 눌러서 펼칩니다.','Set protons, neutrons, electrons and their proportions. The bright middle band of each lever is the normal range; values are linked to the main list. Tap a description to expand it.')+'</p>'+
  '<div class="apBody"><div class="apL"><div class="apEls" id="apEls" role="group" aria-label="'+XL('그림에 보일 원자','Atom to draw')+'"></div>'+
  '<canvas id="apCv" role="img" aria-label="'+XL('원자 그림','Picture of an atom')+'"></canvas><p class="apCap" id="apCap"></p>'+
  '<div class="apVer" id="apVer"></div><details class="apDet"><summary>'+XL('자세한 수치 보기','Show detailed numbers')+'</summary><div class="kv" id="apOut"></div></details></div><div class="apR"><div id="apList"></div></div></div>'+
  '<div class="apFoot"><button class="act" id="apReset">'+XL('원자 법칙만 기본값으로','Reset atomic laws only')+'</button><button class="primary" id="apDone">'+XL('완료','Done')+'</button></div></div>';
lawsEl.appendChild(atPop);
{const b=document.createElement('button');b.id='lawMicro';b.className='act';const r=$('lawReset');r.parentNode.insertBefore(b,r);}
const atChanged=L=>AT_KS.filter(k=>{const d=LAWS.find(x=>(x.k||x.sw)===k);return d&&((d.sw&&L[d.sw]!==LAW_DEF[d.sw])||(d.k&&L[d.k]!==LAW_DEF[d.k]));}).length;
function atomRefresh(full){const L=pendingLaw;if(!L)return;const n=atChanged(L),b=$('lawMicro');
  if(b){b.innerHTML='⚛ '+XL('법칙 자세히 보기','Laws in detail')+(n?'<small>'+n+XL('개 변경',' changed')+'</small>':'');b.classList.toggle('chg',n>0);}
  if(atPop.hidden)return;
  if(full){$('apEls').innerHTML=AT_EL.map((e,i)=>'<button class="chip'+(i===atEl?' on':'')+'" data-ael="'+i+'" aria-pressed="'+(i===atEl)+'"><b>'+e[0]+'</b> '+esc(e[3])+'</button>').join('');
    $('apList').innerHTML=AT_GR.map(g=>'<section class="apG"><h3><i style="background:'+g.c+'"></i>'+esc(g.t)+'</h3><small>'+esc(g.s)+'</small>'+g.ks.map(k=>{const i=LAWS.findIndex(d=>(d.k||d.sw)===k);return i<0?'':lawRowHtml(LAWS[i],i,L);}).join('')+'</section>').join('');
    updLinks();}
  atomStats();}
function atStatus(el,K){const Z=el[1],N=atN(el,K);
  if(Z===1&&K.nofus==='ecap')return['bad',XL('수소가 사라짐: 전자가 원자핵에 붙잡혀 양성자가 중성자로 바뀝니다 (p + e⁻ → n + ν, mₑ > Δm)','Hydrogen vanishes: the electron is captured and the proton turns into a neutron (p + e⁻ → n + ν, mₑ > Δm)')];
  if(Z>K.Zrel)return['bad',XL('원자가 될 수 없음: Zα > 1이라 가장 안쪽 전자가 원자핵에 빨려 들어갑니다','Cannot form an atom: with Zα > 1 the innermost electron falls into the nucleus')];
  if(Z>K.Zst)return Z<=K.Zst*1.2?['warn',XL('방사성 원자핵: 수십억 년에 걸쳐 천천히 붕괴합니다, 실제 우주의 우라늄처럼 (안정 한계 Z ≈ ','Radioactive nucleus: it slowly decays over billions of years, like uranium in our universe (stability limit Z ≈ ')+Math.max(0,Math.round(K.Zst))+')']:['bad',XL('원자핵이 불안정: 양성자끼리의 전기 반발이 핵력보다 커서 쪼개집니다 (안정 한계 Z ≈ ','Unstable nucleus: proton–proton repulsion beats the nuclear force and it splits (stability limit Z ≈ ')+Math.max(0,Math.round(K.Zst))+')'];
  if(Z>2&&K.fBind<1)return['bad',XL('원자핵이 묶이지 않음: 표면 장력이 너무 커서 탄소·산소 크기의 원자핵이 흩어집니다','Nucleus unbound: surface tension is so large that carbon- and oxygen-sized nuclei fly apart')];
  if(Z===7&&K.dN<=0)return['bad',XL('질소가 불안정: 짝짓기 에너지 때문에 질소-14가 탄소-14로 붕괴합니다 (단백질·DNA 재료 부족)','Nitrogen unstable: pairing makes nitrogen-14 decay into carbon-14 (no building block for proteins and DNA)')];
  if(Z===6&&K.be8b)return['ok',XL('안정한 원자 · ⁸Be가 안정해 호일 공명 없이도 쉽게 만들어집니다','Stable atom · stable ⁸Be makes it easy to form without the Hoyle resonance')];
  if(N>0&&K.Bd<=0)return['bad',XL('만들어질 수 없음: 중수소가 결합하지 않아 무거운 원자핵을 쌓는 첫 계단이 없습니다','Cannot be made: deuterium is unbound, so the first step toward heavier nuclei is missing')];
  if(N>0&&K.nofus==='dnp')return['warn',XL('별에서 만들어지지 않음: 중수소가 베타 붕괴해 별이 수소를 태우지 못합니다','Not made in stars: deuterium beta-decays, so stars cannot burn hydrogen')];
  if((Z===6||Z===8)&&K.fCO<0.03)return['warn',XL('매우 드묾: 호일 공명이 어긋나 별이 탄소·산소를 거의 만들지 못합니다','Very rare: the Hoyle resonance is off, so stars make almost no carbon or oxygen')];
  if(K.fMu<1)return['warn',XL('원자는 있지만 원자핵이 크게 흔들려 분자가 불안정합니다 (μ = ','Atoms exist, but nuclei jitter strongly and molecules are unstable (μ = ')+K.mu.toPrecision(3)+')'];
  return['ok',XL('안정한 원자','Stable atom')];}
function atomStats(){const L=pendingLaw,K=atK=starK(L),a=L.alpha||1,me=L.me||1,mp=L.mp||1,el=AT_EL[atEl],st=atStatus(el,K);
  const ok=(b,t)=>'<span class="'+(b===true?'ok':b===false?'no':'mid')+'">'+(b===true?'✓ ':b===false?'✗ ':'△ ')+t+'</span>';
  const fLife=K.hx*K.fCO*K.fCh;
  $('apVer').innerHTML=ok(K.nofus!=='ecap',XL('수소 원자','Hydrogen atoms'))+ok(!K.nofus,XL('별의 핵융합','Fusion in stars'))+ok(K.fSF>=1?true:K.fSF>0?null:false,XL('별의 탄생 (중력 > 전기 반발)','Star birth (gravity > repulsion)'))+
    ok(K.fCO>0.3&&K.fZ>0.5?true:K.fCO>0.03&&K.fZ>0?null:false,XL('탄소·산소','Carbon and oxygen'))+ok(K.fCh>=0.999?true:K.fCh>0?null:false,XL('분자 화학 (질소·전자 껍질 포함)','Molecular chemistry (incl. nitrogen, shells)'))+
    ok(fLife>0.5?true:fLife>0.01?null:false,XL('생명 단계 ×','Life step ×')+(fLife>=0.01?fLife.toFixed(2):sci(fLife,1)));
  $('apCap').innerHTML='<b class="'+st[0]+'">'+esc(el[3])+' ('+el[0]+'-'+(el[1]+atN(el,K))+') · '+esc(st[1])+'</b> <span class="mut">'+XL('(원자핵은 확대, 궤도 크기 ∝ 1/(α·mₑ), 속도 ∝ α, 떨림 ∝ μ^(−1/4))','(nucleus enlarged; orbit ∝ 1/(α·mₑ), speed ∝ α, jitter ∝ μ^(−1/4))')+'</span>';
  const nN=K.Yp/2*100,nP=100-nN,mn=938.272*mp+K.dn,sym=z=>z<1?'—':z<=118?EL_SYM[Math.max(0,Math.round(z)-1)]:XL('주기율표 너머','beyond the table'),Zm=Math.max(0,Math.min(K.Zst,K.Zrel));
  $('apOut').innerHTML=rows([
    [XL('입자 질량','Particle masses'),'mₚ = '+sci(938.272*mp,4)+' MeV · mₙ = '+sci(mn,4)+' MeV · mₑ = '+sci(0.511*me,3)+' MeV'],
    [XL('양성자/전자 질량비','Proton/electron mass ratio'),'μ = mₚ/mₑ = <b>'+K.mu.toPrecision(4)+'</b> → '+(K.fMu>=1?XL('원자핵이 제자리를 지켜 분자 모양이 안정 (영점 떨림 ','nuclei hold their places, molecules keep their shape (zero-point jitter ')+(K.zp*100).toFixed(0)+XL('% · 기준 15% 미만)','% · below 15%)'):K.fMu>0?XL('원자핵이 흔들려 분자 화학 ×','nuclei jitter, molecular chemistry ×')+K.fMu.toFixed(2):'<b class="bad">'+XL('분자·결정이 유지되지 않음','molecules and crystals cannot hold together')+'</b>')],
    [XL('원자 크기 (보어 반지름)','Atom size (Bohr radius)'),'a₀ = '+sci(0.529/(a*me),3)+' Å'+(a*me!==1?' (×'+sci(1/(a*me),3)+')':'')+XL(' · 수소 이온화 에너지 ',' · hydrogen ionization energy ')+sci(13.6*a*a*me,3)+' eV'],
    [XL('중성자 − 양성자','Neutron − proton'),'Δm = '+K.dn.toFixed(3)+' MeV · '+XL('중수소 결합 ','deuteron binding ')+'B_d = '+K.Bd.toFixed(3)+' MeV'+(K.nofus==='ecap'?' · <b class="bad">'+XL('mₑ > Δm: 수소가 전자 포획으로 사라짐','mₑ > Δm: hydrogen is lost to electron capture')+'</b>':K.nofus==='deut'?' · <b class="bad">'+XL('중수소가 결합하지 않음','deuterium is unbound')+'</b>':K.nofus==='dnp'?' · <b class="bad">'+XL('중수소가 붕괴함','deuterium decays')+'</b>':K.pepOnly?XL(' · pep 반응만 가능',' · only the pep reaction works'):'')],
    [XL('빅뱅 직후 재료 비율','Ingredients after the Big Bang'),XL('핵자 100개당 ','Per 100 nucleons: ')+'p '+nP.toFixed(1)+' : n '+nN.toFixed(1)+' : e '+nP.toFixed(1)+XL(' → 질량으로 수소 ',' → by mass hydrogen ')+(K.X*100).toFixed(1)+XL('% · 헬륨 ','% · helium ')+(K.Yp*100).toFixed(1)+'% · η = '+sci(6.1e-10*(L.bary||1),2)+XL(' (광자 하나당 핵자)',' (nucleons per photon)')],
    [XL('원자핵 구성','Make-up of nuclei'),AT_EL.filter(e=>['C','N','O','Fe','U'].includes(e[0])).map(e=>{const n=atN(e,K);return e[0]+'-'+(e[1]+n)+' ('+e[1]+'p : '+n+'n)';}).join(' · ')+XL(' · 무거운 원자핵의 n/p ',' · n/p of heavy nuclei ')+((K.aOf(82)-82)/82).toFixed(2)+XL(' (실제 1.54)',' (real 1.54)')],
    [XL('가장 단단한 원자핵','Most tightly bound nucleus'),'A ≈ '+K.Apk+' ('+(EL_SYM[Math.round(K.Zpk)-1]||'?')+') · '+XL('핵자당 ','per nucleon ')+K.BApk.toFixed(2)+' MeV'+(K.fPeak<1?' · <b class="bad">'+XL('산소 전에 봉우리 → 별이 산소를 거의 만들지 못함','peak before oxygen → stars make little oxygen')+'</b>':XL(' · 별의 핵융합이 여기서 멈춤',' · stellar fusion stops here'))],
    [XL('헬륨-4 · 베릴륨-8','Helium-4 · beryllium-8'),'B(⁴He) = '+(28.296*(L.bhe||1)).toFixed(2)+' MeV → '+XL('수소 연소 ','hydrogen burning ')+K.qHe.toFixed(2)+' MeV ('+XL('별 수명 ×','star lifetime ×')+(K.qHe/QHE0).toFixed(2)+') · E(⁸Be) = '+K.be8.toFixed(1)+' keV → '+(K.be8b?XL('안정 (탄소가 쉽게 생김)','stable (carbon forms easily)'):XL('탄소 생산 ×','carbon production ×')+(K.fBe>=0.01?K.fBe.toFixed(2):sci(K.fBe,1)))],
    [XL('질소 · 전자 껍질 · 탄소/산소','Nitrogen · shells · carbon/oxygen'),XL('질소-14 ','nitrogen-14 ')+(K.dN>0?XL('안정 (여유 ','stable (margin ')+(K.dN*1000).toFixed(0)+' keV)':'<b class="bad">'+XL('탄소-14로 붕괴','decays to carbon-14')+'</b>')+XL(' · 껍질 정원 ',' · shell capacity ')+[1,2,3,4].map(n=>K.eg*n*n).join(', ')+XL(' · 별이 남기는 탄소 : 산소 ≈ ',' · carbon : oxygen left by stars ≈ ')+K.cO.toPrecision(2)+' : 1'],
    [XL('가장 무거운 안정 원자핵','Heaviest stable nucleus'),'Z ≈ <b>'+Math.round(Zm)+'</b> ('+sym(Zm)+')'+(K.Zrel<K.Zst?XL(' · 상대론 한계 Z < 1/α',' · relativistic limit Z < 1/α'):XL(' · 핵력 대 전기 반발',' · nuclear force vs electric repulsion'))+(Zm<8?' · <b class="bad">'+XL('산소까지 안정하지 않음 → 물·유기물 없음','not stable up to oxygen → no water or organics')+'</b>':'')],
    [XL('전하 균형','Charge balance'),L.qdOn?'δ = '+sci(L.qd,2)+' → '+XL('전기 반발/중력 ','repulsion/gravity ')+'R = <b>'+sci(K.qdR,2)+'</b>'+(K.qdR>=1?' · <b class="bad">'+XL('가스가 스스로 뭉치지 못해 별이 생기지 않음','gas cannot pull itself together, so no stars form')+'</b>':K.qdR>0.01?XL(' · 별 형성 ×',' · star formation ×')+K.fSF.toFixed(2):XL(' · 영향 없음',' · no effect')):XL('원자는 정확히 중성 (전자 수 = 양성자 수, |q_p| = |q_e|)','atoms are exactly neutral (electrons = protons, |q_p| = |q_e|)')],
    [XL('별에 주는 영향','Effect on stars'),XL('별 질량 눈금(찬드라세카르) ×','stellar mass scale (Chandrasekhar) ×')+sci(1/gmOf(L),3)+XL(' · 같은 눈금 별의 밝기 ×',' · luminosity of a star on that scale ×')+sci(K.LK,3)+XL(', 수명 ×',', lifetime ×')+sci(K.TK,3)],
    [XL('생명에 주는 영향','Effect on life'),XL('생명 단계 통과 확률 ×','chance of passing the life step ×')+'<b>'+(fLife>=0.01?fLife.toFixed(2):sci(fLife,2))+'</b> = '+XL('수소 ','hydrogen ')+K.hx.toFixed(2)+XL(' × 탄소·산소 ',' × carbon·oxygen ')+K.fCO.toFixed(2)+XL(' × 분자 화학 ',' × molecular chemistry ')+K.fCh.toFixed(2)+XL(' · 물이 액체인 온도 ×',' · liquid-water temperatures ×')+sci(K.Ry,3)]]);
  atPop.querySelectorAll('.lvE').forEach(sp=>{if(sp.querySelector('input'))return;const d=LAWS[+sp.dataset.le];if(d&&d.k)sp.textContent=d.fmt(L[d.k]);});
  if(atPop.hidden||!atRaf)atDraw(performance.now());}
function atOpen(){atPop.hidden=false;atT0=performance.now();atomRefresh(true);const sc=atPop.querySelector('.apCard');if(sc)sc.scrollTop=0;cancelAnimationFrame(atRaf);const loop=now=>{if(atPop.hidden){atRaf=0;return;}atDraw(now);atRaf=requestAnimationFrame(loop);};atRaf=requestAnimationFrame(loop);$('apX').focus();}
function atClose(){if(atPop.hidden)return;atPop.hidden=true;cancelAnimationFrame(atRaf);atRaf=0;renderLaws();const b=$('lawMicro');if(b)b.focus();}
lawsEl.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.id==='lawMicro'){atOpen();return;}
  if(b.id==='apX'||b.id==='apDone'){atClose();return;}
  if(b.id==='apReset'){for(const k of AT_KS){const d=LAWS.find(x=>(x.k||x.sw)===k);if(!d)continue;if(d.sw)pendingLaw[d.sw]=LAW_DEF[d.sw];if(d.k)pendingLaw[d.k]=LAW_DEF[d.k];}renderLaws();return;}
  if(b.dataset.ael!=null){atEl=+b.dataset.ael;atomRefresh(true);}});
atPop.addEventListener('click',e=>{if(e.target===atPop){atClose();return;}const q=e.target.closest&&e.target.closest('.law>p');if(q)q.parentNode.classList.toggle('dOpen');});
lawsEl.addEventListener('input',()=>{if(!atPop.hidden)atomRefresh(false);else atomRefresh(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!atPop.hidden&&$('lawDoc').hidden&&!(e.target.classList&&e.target.classList.contains('lvIn'))){e.preventDefault();atClose();}});
/* 2D 원자 그림: 왼쪽(좁은 화면은 위) 원자, 오른쪽(아래) 재료 비율·질량·힘 */
function atDraw(now){const cv=$('apCv');if(!cv||atPop.hidden)return;const W=cv.clientWidth;if(!W)return;const wide=W>=760,Hc=wide?250:470;
  if(cv.style.height!==Hc+'px')cv.style.height=Hc+'px';const H=Hc,dpr=Math.min(2,window.devicePixelRatio||1);
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
  const L=pendingLaw,K=atK||starK(L),t=(now-atT0)/1000,a=L.alpha||1,me=L.me||1,el=AT_EL[atEl],Z=el[1],N=atN(el,K),A=Z+N,st=atStatus(el,K);
  const aw=wide?W*0.58:W,ah=wide?H:225,ax=aw/2,ay=ah/2+6,Ra=Math.min(aw,ah)*0.43,FONT="'Noto Sans KR',system-ui,sans-serif";
  /* 알짜 전하의 빛무리 (R이 클수록 붉게) */
  if(L.qdOn&&K.qdR>1e-6){const g=clamp((Math.log10(K.qdR)+6)/7,0,1),gr=c.createRadialGradient(ax,ay,Ra*0.2,ax,ay,Ra*1.15);gr.addColorStop(0,'rgba(255,90,90,'+(0.28*g)+')');gr.addColorStop(1,'rgba(255,90,90,0)');c.fillStyle=gr;c.fillRect(0,0,aw,ah);}
  /* 전자 껍질: 크기 ∝ a₀ = 1/(α·mₑ) (로그로 줄여 표시) */
  const sA=clamp(1+0.22*Math.log10(1/(a*me)),0.3,1.3),eg=Math.round(L.eg||2),caps=[1,4,9,16,25,36,49,64,81].map(x=>x*eg),sh=[];let rem=Z;for(const cp of caps){if(rem<=0)break;sh.push(Math.min(cp,rem));rem-=cp;}
  const nS=sh.length,rK=k=>Ra*sA*(nS===1?0.72:0.3+0.7*(k+1)/nS);
  const ecap=Z===1&&K.nofus==='ecap',fall=Z>K.Zrel,ph=(t%4)/4;
  c.lineWidth=1;for(let k=0;k<nS;k++){c.strokeStyle='rgba(125,211,252,'+(0.16+0.06*(nS-k)/nS)+')';c.setLineDash(ecap||fall&&k===0?[3,4]:[]);c.beginPath();c.arc(ax,ay,rK(k),0,TAU);c.stroke();}c.setLineDash([]);
  const reR=clamp(2.6*Math.pow(me,0.2)*(Z>30?0.75:1),1.4,6),om=0.9*clamp(Math.sqrt(a),0.25,4);
  /* 원자핵: 해바라기 배열, 양성자(빨강)·중성자(회색) 섞음 */
  const cA=Math.cbrt(A),Rn=Ra*(0.1+0.17*(cA-1)/(Math.cbrt(238)-1)),rn=Math.max(1.3,Rn*1.08/Math.sqrt(A));
  const jit=Math.min(Ra*0.4,Ra*0.018*Math.pow(K.zp/0.068,2)),jx=jit*(Math.sin(t*23.1)+0.6*Math.sin(t*37.7+1)),jy=jit*(Math.cos(t*19.3)+0.6*Math.sin(t*29.9+2));
  const unst=Z>K.Zst*1.2&&!fall,unb=N>0&&K.Bd<=0,blow=unst?Math.max(0,Math.sin(t*2.2))*0.9:0;
  c.save();if(unb)c.globalAlpha=0.38;
  for(let i=A-1;i>=0;i--){const isP=Math.floor((i+1)*Z/A)>Math.floor(i*Z/A),r0=Rn*Math.sqrt((i+0.5)/A),th=i*2.39996;
    let x=ax+jx+r0*Math.cos(th),y=ay+jy+r0*Math.sin(th);if(unst&&i>A*0.55){const f=1+blow*1.6*(i/A);x=ax+jx+(x-ax-jx)*f;y=ay+jy+(y-ay-jy)*f;}
    if(unb){x+=Math.cos(th)*Rn*0.6;y+=Math.sin(th)*Rn*0.6;}
    const cap=ecap&&ph>0.82,col=isP&&!cap?['#ffb3a8','#ff6b5a','#a8332a']:['#dfe4ee','#9aa3b5','#555d6e'];
    const g=c.createRadialGradient(x-rn*0.35,y-rn*0.35,rn*0.1,x,y,rn);g.addColorStop(0,col[0]);g.addColorStop(0.6,col[1]);g.addColorStop(1,col[2]);
    c.fillStyle=g;c.beginPath();c.arc(x,y,rn,0,TAU);c.fill();if(isP&&!cap&&rn>=5){c.fillStyle='rgba(255,255,255,.85)';c.font='bold '+Math.round(rn*1.1)+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('+',x,y+0.5);}}
  c.restore();
  /* 전자: 껍질마다 α에 비례해 돎 · 전자 포획이면 나선으로 떨어짐 */
  for(let k=0;k<nS;k++){const n=sh[k],r=rK(k),w=om/(k+1)*(k%2?-1:1);
    for(let j=0;j<n;j++){let ang=w*t+j*TAU/n+k*0.7,rr=r;
      if(ecap){rr=r*Math.max(0,1-ph/0.82);ang=w*t*(1+3*ph);if(ph>0.82)continue;}
      if(fall&&k===0&&j===0){const q=(t%3)/3;rr=r*(1-q);}
      const x=ax+jx*0.2+rr*Math.cos(ang),y=ay+jy*0.2+rr*Math.sin(ang),g=c.createRadialGradient(x,y,0,x,y,reR*2.4);
      g.addColorStop(0,'rgba(200,236,255,1)');g.addColorStop(0.35,'rgba(125,211,252,.9)');g.addColorStop(1,'rgba(125,211,252,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,reR*2.4,0,TAU);c.fill();}}
  /* 원자 이름·상태 */
  c.textAlign='left';c.textBaseline='top';c.font='600 13px '+FONT;c.fillStyle='#eef1f8';c.fillText(el[3]+' '+el[0]+'-'+A,12,10);
  c.font='11px '+FONT;c.fillStyle=st[0]==='ok'?'#86efac':st[0]==='warn'?'#ffc861':'#ff8a7a';c.fillText((st[0]==='ok'?'✓ ':st[0]==='warn'?'△ ':'✗ ')+(st[0]==='ok'?st[1]:st[1].split(/[:(]/)[0].trim()),12,28);
  c.fillStyle='#8e98ae';c.fillText('p⁺ '+Z+' · n⁰ '+N+' · e⁻ '+Z,12,44);
  c.textBaseline='bottom';c.fillText('a₀ ×'+sci(1/(a*me),2)+' · v ∝ α ×'+sci(a,2)+' · μ = '+K.mu.toPrecision(4),12,ah-8);
  /* 오른쪽(아래) 패널 */
  const px=wide?aw+6:12,py=wide?14:ah+6,pw=wide?W-aw-18:W-24;
  c.textBaseline='top';c.font='600 11.5px '+FONT;c.fillStyle='#d9c39a';c.fillText(XL('빅뱅 직후 핵자 100개당','Per 100 nucleons after the Big Bang'),px,py);
  const nN=K.Yp/2*100,nP=100-nN,bars=[['p⁺',nP,'#ff7a6b'],['n⁰',nN,'#aab3c5'],['e⁻',nP,'#7dd3fc']],bw=pw-70;
  bars.forEach((b,i)=>{const y=py+20+i*17;c.fillStyle='rgba(255,255,255,.06)';c.fillRect(px+24,y,bw,10);c.fillStyle=b[2];c.fillRect(px+24,y,Math.max(1,bw*b[1]/100),10);c.fillStyle='#c3cadb';c.font='11px '+FONT;c.fillText(b[0],px,y-1);c.fillText(b[1].toFixed(1),px+28+bw,y-1);});
  c.fillStyle='#8e98ae';c.fillText(XL('질량비 수소 ','H ')+(K.X*100).toFixed(1)+XL('% · 헬륨 ','% · He ')+(K.Yp*100).toFixed(1)+'%',px,py+72);
  /* 질량 (로그 눈금 0.01 MeV ~ 100 GeV) */
  const my=py+102;c.font='600 11.5px '+FONT;c.fillStyle='#d9c39a';c.fillText(XL('입자 질량 (로그 눈금)','Particle masses (log scale)'),px,my);
  const lx=v=>px+6+(pw-12)*clamp((Math.log10(v)+2)/7,0,1),ly=my+30;c.strokeStyle='rgba(255,255,255,.25)';c.beginPath();c.moveTo(px+6,ly);c.lineTo(px+pw-6,ly);c.stroke();
  c.font='9.5px '+FONT;c.fillStyle='#6b7489';c.textAlign='center';for(let e=-2;e<=5;e+=1){const x=lx(Math.pow(10,e));c.fillRect(x,ly-2,1,4);if(e%2===0||e===5)c.fillText(e===-2?'10 keV':e===0?'1 MeV':e===3?'1 GeV':e===5?'100 GeV':'',x,ly+5);}
  const mpV=938.272*(L.mp||1),pts=[['e⁻',0.511*me,'#7dd3fc',-1],['p⁺',mpV,'#ff7a6b',-1],['n⁰',mpV+K.dn,'#aab3c5',1]];
  for(const p of pts){const x=lx(p[1]);c.fillStyle=p[2];c.beginPath();c.arc(x,ly,4,0,TAU);c.fill();c.font='10.5px '+FONT;c.fillText(p[0],x+(p[0]==='n⁰'?9:p[0]==='p⁺'?-9:0),p[3]<0?ly-17:ly+5);}
  c.textAlign='left';
  /* 같은 물질 사이의 힘: 중력(안쪽) vs 전기 반발(바깥) */
  const fy=my+(wide?54:58);c.font='600 11.5px '+FONT;c.fillStyle='#d9c39a';c.fillText(XL('물질 사이의 힘','Force between lumps of matter'),px,fy);
  const R=L.qdOn?K.qdR:0,cx1=px+pw*0.3,cx2=px+pw*0.7,cy=fy+(wide?44:40),gL=Math.min(22,pw*0.1),eL=R<=0?0:gL*clamp((Math.log10(R)+6)/6,0,2.4),sep=R>=1?Math.min(pw*0.08,(t%2)*8):0;
  const blob=(x,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,cy,9,0,TAU);c.fill();};
  const arrow=(x0,x1,col)=>{if(Math.abs(x1-x0)<2)return;c.strokeStyle=col;c.fillStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(x0,cy);c.lineTo(x1,cy);c.stroke();const d=Math.sign(x1-x0);c.beginPath();c.moveTo(x1,cy);c.lineTo(x1-d*6,cy-4);c.lineTo(x1-d*6,cy+4);c.fill();c.lineWidth=1;};
  blob(cx1-sep,'#c9b48a');blob(cx2+sep,'#c9b48a');arrow(cx1-sep+11,cx1-sep+11+gL,'#8cc8ff');arrow(cx2+sep-11,cx2+sep-11-gL,'#8cc8ff');
  if(eL>0){arrow(cx1-sep-11,cx1-sep-11-eL,'#ff8a7a');arrow(cx2+sep+11,cx2+sep+11+eL,'#ff8a7a');}
  c.font='10.5px '+FONT;c.fillStyle='#8cc8ff';c.fillText(XL('중력','gravity'),px,cy+16);c.fillStyle=R>0?'#ff8a7a':'#6b7489';c.textAlign='right';
  c.fillText(R>0?XL('전기 반발 ','repulsion ')+'R = '+sci(R,2):XL('전기 반발 없음 (중성)','no repulsion (neutral)'),px+pw,cy+16);c.textAlign='left';
  if(R>=1){c.fillStyle='#ff8a7a';c.font='600 10.5px '+FONT;c.fillText(XL('→ 뭉치지 못하고 흩어짐','→ cannot clump, drifts apart'),px,cy+31);}
}
// 모드 선택 화면: 법칙을 고른 뒤, 빅뱅 직전에 한 번 더
const modesEl=$('modes');
function renderModeXt(){const el=$('modeXtBox');if(el)el.innerHTML=xtCtl(true);}
function syncIvBtn(){const b=$('tbIv');if(b){b.classList.toggle('on',MODE.iv);b.setAttribute('aria-pressed',String(MODE.iv));}}
function syncModes(){renderModeXt();syncIvBtn();$('modeIv').classList.toggle('on',MODE.iv);for(const k of ['xa','god','iv']){const b=modesEl.querySelector('[data-mode="'+k+'"]');b.setAttribute('aria-checked',String(MODE[k]));}$('modeXa').classList.toggle('on',MODE.xa);$('modeGod').classList.toggle('on',MODE.god);
  for(const r of modesEl.querySelectorAll('[data-goal]')){const on=r.dataset.goal===MODE.godGoal;r.classList.toggle('on',on);r.setAttribute('aria-checked',String(on));r.disabled=!MODE.god;}}
function openModes(){syncModes();modesEl.hidden=false;const f=$('modeStart');if(f)f.focus();}
modesEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mode==='iv'&&!MODE.iv){$('ivWarn').hidden=false;$('ivWarnOk').focus();return;}
  if(b.dataset.mode){MODE[b.dataset.mode]=!MODE[b.dataset.mode];syncModes();return;}
  if(b.dataset.goal){MODE.godGoal=b.dataset.goal;syncModes();return;}
  if(b.id==='modeBack'){modesEl.hidden=true;lawsEl.hidden=false;return;}
  if(b.id==='modeStart'){modesEl.hidden=true;renderModeXt();xtScrEl.hidden=false;const f=$('xtStart');if(f)f.focus();}});
/* 초월적 능력 화면 (모드 선택 다음) */
const xtScrEl=$('xtScr');
xtScrEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tog==='xftl'||b.dataset.tog==='xtm'||b.dataset.tog==='xfw'){const g={xftl:'ftl',xtm:'tm',xfw:'fw'}[b.dataset.tog];XT[g].on=!XT[g].on;renderModeXt();return;}
  if(b.dataset.xc){const C=XT.tm.conds,k=b.dataset.xc;if(C[k]&&Object.values(C).filter(Boolean).length<=1){toast(_t[2382]);return;}C[k]=!C[k];renderModeXt();return;}
  if(b.id==='xtBack'){xtScrEl.hidden=true;openModes();return;}
  if(b.id==='xtStart'){xtScrEl.hidden=true;GT.acc=0;GT.wander=null;GT.prot=null;startUniverse(pendingLaw,true);}});
/* 게임 중 개입 모드 켜기/끄기 (초월적 능력 버튼 바로 앞) */
$('tbIv')&&$('tbIv').addEventListener('click',()=>{if(!MODE.iv){$('ivWarn').hidden=false;$('ivWarnOk').focus();return;}MODE.iv=false;syncModes();closeIv();renderInfo(true);toast(_t[2660]);});
$('ivWarn').addEventListener('click',e=>{const b=e.target.closest('button');if(!b&&e.target!==$('ivWarn'))return;if(b&&b.id==='ivWarnOk'){MODE.iv=true;syncModes();if(V.started){renderInfo(true);toast(_t[2661]);}}$('ivWarn').hidden=true;});
function startUniverse(L,newSeed){outOff();w2Reset();
  if(newSeed)seed=(Math.random()*1e9)|0;GXC.clear();pops.length=popQ.length=0;cosmicQ.length=0;cosmicCur=null;SNAP=[];lastRec=-1e9;
  /* 앱이 열릴 때 만들어 둔 우주와 씨앗·법칙이 같으면, 그때부터 뒤에서 해 둔 계산(팽창, 재이온화, 거미줄, 은하 놓기)을 이어받음 */
  const S0=S.t===0&&!S.webOn&&S.webO?{o:webKey(S.webO),res:S.webRes,pop:S.pop,mcap:S.mcap,gr:S.gr,nSat:S.nSat,nMini:S.nMini}:null;COSR=S0?{k:popLaw(),c:COS,law:LAW}:null;const C0=COS;
  document.body.classList.add('simOn');initUniverse(seed,L);
  if(S0&&COS===C0&&S0.o===webKey(S.webO)){S.webRes=S0.res;if(S0.pop){S.pop=S0.pop;S.mcap=S0.mcap;S.gr=S0.gr;S.nSat=S0.nSat;S.nMini=S0.nMini;for(const g of S.pop.L)usedNames.add(g.name);}}
  webStart();OX.ed=true;if((navigator.deviceMemory||4)>=3&&typeof Worker!=='undefined'){outLoad().catch(()=>{});wxLoad().catch(()=>{WX.bad=true;});} /* 처음부터 전체를 보므로 바깥을 미리 준비 */EV_NORM=0.2;V.favs.clear();V.autoFav={};favQ.length=0;V.ended=false;V.qa=[];$('tbQa').hidden=true;if(V.panel==='qa')closePanel();$('ending').hidden=true;V.sel=null;V.follow=null;V.ff=null;V.replay=null;V.playing=true;V.started=true;V.mode='comoving';V.cx=BOX/2;V.cy=BOX/2;info.hidden=true;momReset();
  FR=viewFrame();V.scale=homeScale();syncSpeed();syncPlay();syncLiveBtn();fxStart('bang',performance.now());toast(lawDefault(L)?_t[2662]:_t[2663]+lawSummary(L));
}

/* ---------- 엔딩 ---------- */
function showEnding(){$('tbQa').hidden=false;
  const C=COS,R=allRec(),st=allStats();let title,kind,desc;
  if(C.crunch){kind=_t[922];title=_t[2664];desc=_t[2665];}
  else if(C.rip){kind=_t[934];title=_t[2666];desc=_t[2667];}
  else{kind=_t[2668];title=_t[2669];desc=_t[2670]+(LAW.hawk?_t[2671]:'')+_t[2672];}
  const yrs=T_END*1e9;
  const life=fmtGyr(T_END)+(yrs>=1e16?'':' <span class="mut">('+sci(yrs,3)+_t[2585]);
  const rec=[[_t[2673],life],[_t[2674],esc(lawSummary(LAW))],
    [_t[153],st.sn.toLocaleString('ko-KR')+_t[1413]],[_t[315],st.gmerge.toLocaleString('ko-KR')+_t[1413]],[_t[2675],st.gw.toLocaleString('ko-KR')+_t[1413]],
    [_t[2676],st.born.toLocaleString('ko-KR')+_t[2677]],
    R.ngal.v&&[_t[2678],(R.ngal.v+(S.outAll||0)).toLocaleString('ko-KR')+_t[2679]+fmtGyr(R.ngal.t)],
    R.sfr.v&&[_t[2680],R.sfr.v.toFixed(0)+_t[2681]+fmtGyr(R.sfr.t)],
    R.gal.v&&[_t[2682],esc(R.gal.name)+' · '+fmtMass(R.gal.v)+' ('+esc(R.gal.type)+', '+fmtGyr(R.gal.t)+')'],
    R.bh.v&&[_t[2683],esc(R.bh.name)+' · '+fmtMass(R.bh.v)],
    R.sbh.v&&[_t[2684],esc(R.sbh.name)+' · '+R.sbh.v.toFixed(1)+' M☉'],
    R.bigStar.v&&[_t[2685],esc(R.bigStar.name)+' · '+R.bigStar.v.toFixed(0)+' M☉ ('+fmtGyr(R.bigStar.t)+_t[2686]]].filter(Boolean);
  const ms=S.log.filter(e=>e.cat==='cosmo'||(e.pri>=5&&!e.minor)).slice(0,400);const seen=new Set(),mil=[];
  for(const e of ms){if(seen.has(e.title))continue;seen.add(e.title);mil.push(e);}
  const mine=S.log.filter(e=>e.title===_t[273]).length;
  $('endKind').textContent=kind;$('endTitle').textContent=title;$('endDesc').textContent=desc+(mine?_t[2687]+mine+_t[2688]:'');
  $('endRec').innerHTML=rec.map(([k,v])=>'<div class="k">'+esc(k)+'</div><div class="v">'+v+'</div>').join('');
  $('endMil').innerHTML=mil.map(e=>'<li><span class="ht">'+esc(fmtGyr(e.t))+'</span><b>'+esc(e.title)+'</b> <span class="mut">'+esc((e.detail||'').split(' · ')[0])+'</span></li>').join('');
  SND.sfx('swell',null,true);closePanel();info.hidden=true;$('ending').hidden=false;$('ending').querySelector('.card').scrollTop=0;
}
$('ending').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(V.fx&&V.fx.type!=='bang')fxEnd();
  if(b.id==='endRestart'){$('ending').hidden=true;startUniverse(LAW,true);}
  if(b.id==='endLaws'){$('ending').hidden=true;openLaws();}
  if(b.id==='endAnim'||b.id==='end3dGo'){ANIM.open();return;}
  if(b.id==='endClose'){$('ending').hidden=true;toast(_t[2689]);}
  if(b.id==='endQa'){$('ending').hidden=true;openPanel('qa');}});

const ABOUT=(_t[2690]+(BOX)+_t[2691]);

/* ---------- 루프 ---------- */
let last=performance.now(),panelT=0,lastVT=0;
function loop(now){
  if(typeof ANIM!=='undefined'&&ANIM.running&&!ANIM.live||walkOn()&&!grpOn()){if(walkOn())last=now;requestAnimationFrame(loop);return;} /* 1인칭 화면을 보는 동안 혼자 하는 우주는 멈춤 (단체 실행은 그리기만 쉼) */
  try{frame(now);SND.setMood(moodFor(VT()));SND.tick();}catch(err){console.error('frame error',err);errCount++;if(errCount<4)toast(_t[2692]);}
  requestAnimationFrame(loop);
}
let errCount=0;
/* ── 시작·종말 연출 (화면 위에 덧그림) ── */
const fxB=document.createElement('canvas'),fxX=fxB.getContext('2d');
const FX_DUR={bang:1900,crunch:2000,rip:2300,freeze:1000};
function fxStart(type,now){V.fx={type,t0:now};if(type==='rip'||type==='crunch'){const o=[V.showLabels,V.showCiv,V.favs,V.sel];V.showLabels=V.showCiv=false;V.favs=[];V.sel=null;V.clean=true;if(FR)render(FR,now);[V.showLabels,V.showCiv,V.favs,V.sel]=o;V.clean=false; /* 이름표 없이 한 번 그려 본을 뜸 */
  fxB.width=cv.width;fxB.height=cv.height;fxX.setTransform(1,0,0,1,0,0);fxX.drawImage(cv,0,0);const [x,y,R]=fxCenter();Object.assign(V.fx,{x,y,R});}}
function fxEnd(){V.fx=null;}
function fxCenter(){const [x,y]=toS(BOX/2,BOX/2);return[clamp(x,0,W),clamp(y,0,H),regR()*K()];}
function drawFx(now){const f=V.fx;if(!f||V.replay)return;const p=clamp((now-f.t0)/FX_DUR[f.type],0,1),[cx,cy,Rb]=f.R?[f.x,f.y,f.R]:fxCenter(),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
  const disc=(r,c,a)=>{if(!(a>0.003))return;const o=Math.min(r*0.10,40),g=ctx.createRadialGradient(cx,cy,0,cx,cy,r+o);g.addColorStop(0,'rgba('+c+','+a+')');g.addColorStop(r/(r+o)*0.96,'rgba('+c+','+a*0.94+')');g.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r+o,0,TAU);ctx.fill();};
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,Rb+1,0,TAU);ctx.clip();
  if(f.type==='bang'){ /* 빅뱅은 한 점에서 터진 폭발이 아니라 공간 전체가 늘어난 일이라 충격파, 빛줄기, 파편을 그리지 않음. 지금 보는 구역이 급팽창으로 커지는 동안 어디나 똑같이 밝고, 그 뒤로 식음 */
    const q=clamp(p/0.40,0,1),R=q>=1?Rb*1.2:Math.max(1.2,1.2*Math.pow(Rb/1.2,Math.pow(q,1.2))),hot=1-ss(0.34,1,p);
    if(q<1){ctx.fillStyle='#03050b';ctx.fillRect(0,0,W,H);}ctx.globalCompositeOperation='lighter';disc(R,'236,243,255',hot);if(q<1)disc(R*1.35,'150,185,255',0.22*hot);
    ctx.restore();if(p>=1)fxEnd();return;}
  if(f.type==='crunch'){ /* 대붕괴: 구역 전체가 점점 빠르게 줄면서 배경 복사가 검붉은빛에서 흰빛으로 달아오르고, 끝에는 어둠만 남음 */
    const tc=0.74;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
    if(p<tc){const q=p/tc,sc=Math.max(0.004,Math.pow(1-Math.pow(q,1.8),0.67)),h=Math.pow(q,1.5),c=bb(lerp(900,9000,h*h)).map(v=>v|0).join();ctx.save();ctx.beginPath();ctx.arc(cx,cy,Rb*sc,0,TAU);ctx.clip();ctx.translate(cx,cy);ctx.scale(sc,sc);ctx.translate(-cx,-cy);ctx.drawImage(fxB,0,0,fxB.width,fxB.height,0,0,W,H);ctx.restore();
      ctx.globalCompositeOperation='lighter';disc(Rb*sc,c,Math.min(1,h*1.15));disc(Rb*sc*1.8,c,0.25*h);}
    else{const q=(p-tc)/(1-tc),a=Math.pow(1-q,2);ctx.globalCompositeOperation='lighter';const R=Rb*(0.05+0.9*Math.pow(q,0.4)),g=ctx.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,'rgba(255,255,255,'+a+')');g.addColorStop(0.3,'rgba(226,236,255,'+a*0.5+')');g.addColorStop(1,'rgba(150,180,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}}
  else if(f.type==='rip'){ /* 대파열: 팽창이 끝없이 빨라져 모든 것이 서로에게서 멀어지고, 빛은 붉게 늘어나며 어두워짐 */
    ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);const s=Math.exp(4.2*Math.pow(p,2.4)),a=1-ss(0.35,0.96,p);if(a>0.004){ctx.imageSmoothingQuality='high';for(let i=0;i<5;i++){const k=s*(1+0.10*i*p*p);ctx.globalAlpha=a*[1,0.42,0.26,0.16,0.09][i]*(i?Math.min(1,p*4):1);ctx.globalCompositeOperation=i?'lighter':'source-over';ctx.save();ctx.translate(cx,cy);ctx.scale(k,k);ctx.translate(-cx,-cy);ctx.drawImage(fxB,0,0,fxB.width,fxB.height,0,0,W,H);ctx.restore();}
      ctx.globalAlpha=1;ctx.globalCompositeOperation='multiply';const r=ss(0.1,0.8,p);ctx.fillStyle='rgb(255,'+(255-150*r|0)+','+(255-200*r|0)+')';ctx.fillRect(0,0,W,H);}}
  else if(f.type==='freeze'){ /* 마지막 1초 동안 밝기를 0까지 서서히 낮춤 → 완전한 암흑 */
    ctx.restore();ctx.save();ctx.fillStyle='rgba(0,0,0,'+(p*p*(3-2*p))+')';ctx.fillRect(0,0,W,H);}
  ctx.restore();}
function frame(now){
  const rdt=Math.min(0.5,Math.max(0,(now-last)/1000)),dt=Math.min(0.1,rdt);last=now;if(window.__GFRAME)window.__GFRAME(now);if(!S.webOn&&S.webRes)popRun(10);
  const flowing=V.started&&V.playing&&!tlDrag;if(flowing)popNow+=dt*1000;
  if(V.started&&V.playing&&!tlDrag){
    V.evRate*=Math.exp(-dt/1.2);
    let gyrPerS=V.auto?(V.autoSpd=autoSpeed(dt)):speedMyr()/1000;
    // 자동 모드 · 재결합 이전: 10⁻⁴⁴초부터 1초에 약 10배씩 흐르는 로그 시간 (초기 사건과 시간이 맞도록)
    let earlyLog=false;
    if(V.auto&&!V.replay&&!V.ff&&S.Tc>T_RECK()&&S.t<0.002){earlyLog=true;const tp=1e-44/3.156e16,sub1=S.t<1/3.156e16,dps=earlyDps(Math.max(S.t,tp),sub1);
      gyrPerS=Math.max(S.t,tp)*(Math.pow(10,dps*dt)-1)/Math.max(dt,1e-3);V.autoSpd=gyrPerS;}
    const SLK=(typeof ANIM!=='undefined'&&ANIM.live&&!V.ff)?ANIM.slowK:1; /* 3D 보기 특수 사건 슬로모션 (1 = 보통 속도) */
    if(V.replay){const r=V.replay,prev=r.t;r.t+=gyrPerS*SLK*dt;
      if(r.t>=S.t){goLive();}else{const ev=eventsBetween(prev,r.t);countEvents(ev);for(const e of ev)addPopup(e,popNow);}}
    else if(S.t<T_END&&!window.__GVIEW){
      const KK=V.auto?AUTO_K[V.autoMode==null?1:V.autoMode]:1;
      /* 자동 모드에서만 초기 우주 속도 상한을 둠. 수동 모드는 고른 속도(1초당 ○년)를 그대로 지킴 */
      if(V.auto){if(S.Tc>T_RECK()*0.95&&!V.ff&&!earlyLog)gyrPerS=Math.min(gyrPerS,COS.tRec/1.2*KK);
        else if(!S.flags.firstStar&&!V.ff)gyrPerS=Math.min(gyrPerS,0.04*KK);V.autoSpd=gyrPerS;}
      const manual=!V.auto&&!V.ff;
      let d=manual?gyrPerS*SLK*rdt+(V.tDebt||0):gyrPerS*SLK*dt; /* 수동: 실제 흐른 시간 기준 (프레임이 느려도 속도 유지) */
      if(V.ff){const rem=V.ff.target-S.t;if(!V.ff.lin)V.ff.lin=Math.max(rem/6,1e-4);d=Math.max(d,rem*dt*1.6,V.ff.lin*dt);d=Math.min(d,rem);}
      if(earlyLog)d=gyrPerS*dt;
      const tB=S.t,hit=d>0&&advance(d,dt,(V.ff||d>0.05)?26:11);
      /* 한 프레임 계산 예산 안에 다 못 간 시간은 다음 프레임으로 넘김 (최대 1초 분량) → 실제 흐름이 표시 속도와 일치 */
      V.tDebt=manual&&!hit&&S.t<T_END?clamp(d-(S.t-tB),0,gyrPerS*SLK):0;
      if(manual&&!hit&&rdt>0&&SLK>0.999){const r=(S.t-tB)/rdt;V.realRate=V.realRate==null?r:V.realRate+(r-V.realRate)*Math.min(1,dt*1.5);V.realT=now;}
      if(V.ff&&S.t>=V.ff.target-1e-9){V.ff=null;toast(fmtGyr(S.t)+_t[2693]);}
      if(S.t>=T_END){V.playing=false;V.ff=null;syncPlay();if(!V.ended){V.ended=true;record(now,true);const ft=COS.crunch?'crunch':COS.rip?'rip':'freeze';render(FR,now);fxStart(ft,now);setTimeout(showEnding,FX_DUR[ft]+(ft==='freeze'?500:700));}}
    }
  }
  if(V.started&&!V.replay)record(now,false);
  godUpdate(dt,now);w2Step(dt,now);if(V.started&&!S.webOn&&!V.replay&&FR)outTick(FR,K(),now); /* 첫 은하가 생기기 전에 바깥 은하의 자리와 표본을 미리 준비 */
  coreSet(K());
  const fresh=window.__GVIEW?window.__GVIEW.fresh():(window.__GREC&&window.__GREC.t(),takeFresh());if(!V.replay){autoFav();countEvents(fresh);popFeed(fresh);momCheck(fresh);}
  FR=viewFrame();
  if(V.replay&&tlDrag)lastVT=VT();
  if(fresh.length&&V.panel==='log'&&!holdUI&&now-panelT>500){panelT=now;renderLog();}
  stepOff();LS.ride(FR);stepAnim(now);stepFollow();clampZoom();
  if(typeof ANIM!=='undefined'&&ANIM.live||walkOn())return;
  /* 시작 전 설정 화면(법칙·모드·초월적 능력)이 열려 있으면 뒤의 우주를 그리지 않음 (일부 기기에서 뒤 화면이 비쳐 깜빡이던 문제) */
  if(!V.started&&(!lawsEl.hidden||!modesEl.hidden||!$('xtScr').hidden))return;
    render(FR,now);drawFx(now);drawTimeline();hud(now);drawFavBar();
  if(V.sel===GOD&&!info.hidden&&now-(GT.infoT||0)>500){GT.infoT=now;renderInfo(false);}
  if(V.sel&&now-infoT>350){infoT=now;renderInfo(false);}
  if(V.panel==='fav'&&!holdUI&&now-panelT>2000){panelT=now;const sc=panel.scrollTop;renderPanel();panel.scrollTop=sc;}
  if(V.panel==='civ'&&!holdUI&&now-panelT>2000){panelT=now;const sc=panel.scrollTop;renderPanel();panel.scrollTop=sc;}
  if(V.panel==='search'&&!holdUI&&now-panelT>3000){panelT=now;const sc=panel.scrollTop;renderSearch();panel.scrollTop=sc;}
  if(V.panel==='nav'&&!holdUI&&now-panelT>2000){panelT=now;const sc=panel.scrollTop;renderPanel();panel.scrollTop=sc;}
}
// 한 프레임에 쓸 계산 시간을 정해 두고 작은 조각으로 나눠 진행 → 빠르게 진행해도 화면이 멈추지 않음
function advance(d,dt,budgetMs){
  const t0=performance.now(),mom=momLive()&&(momWait()?2:typeof MOMENT!=='undefined'?1:0);let rem=d,guard=0;
  if(mom===2||mom&&MOM.q.length)return true; /* 보여 줄 설명이 남아 있으면 시간을 보내지 않음 */
  while(rem>0&&S.t<T_END&&guard++<(mom&&S.t<0.02?4000:400)){
    const hmax=Math.min(0.02,0.06/Math.max(Math.abs(S.H),1e-6));
    let chunk=(S.a>8&&!S.contracting)?rem:Math.min(rem,hmax*(rem>hmax*400?60:rem>hmax*5?10:3)); /* 아주 빠르게 돌릴 때는 큰 조각으로 → 계산이 속도를 따라감 */
    if(mom)chunk=Math.min(chunk,Math.max(S.t*0.03,S.t<0.02?1e-50:d/4)); /* 멈출 때를 놓치지 않게 잘게 */
    chunk=Math.max(chunk,S.t*4e-16);
    if(webHold(chunk)){if(S.tGal-S.t>1e-9)chunk=(S.tGal-S.t)*0.5;else break;V.tDebt=0;}
    const before=S.t;
    try{const rd=dt*Math.min(1,chunk/d);if(window.__GREC)window.__GREC.s(chunk,rd,step);else step(chunk,rd);}catch(err){console.error('step error',err);errCount++;S.t=Math.min(S.t+chunk,T_END);}
    const adv=S.t-before;rem-=adv>0?adv:chunk;if(mom&&momStop())return true;
    if(performance.now()-t0>budgetMs)break;
  }
}
function eventsBetween(a,b){const L=allLog();let lo=0,hi=L.length;while(lo<hi){const m=(lo+hi)>>1;if(L[m].t<=a)lo=m+1;else hi=m;}const out=[];for(let i=lo;i<L.length&&L[i].t<=b&&out.length<40;i++)out.push(L[i]);return out;}
FR=viewFrame();resize();syncPlay();syncSpeed();syncLiveBtn();setAuto(true); // 기본값: 자동 속도
openLaws();
requestAnimationFrame(loop);
window.__V=V;window.__SNAP=()=>SNAP;
/* 바깥의 세계에 있는 천체를 고치거나 되살리는 일은 그 세계 안에서 */
{const wr=f=>function(o){return ofW2(o)?inW2(()=>f.apply(this,arguments)):f.apply(this,arguments);};civEvent=wr(civEvent);createCustomStar=wr(createCustomStar);reviveCiv=wr(reviveCiv);reviveDeadStar=wr(reviveDeadStar);releaseShadow=wr(releaseShadow);const ap=ivApply;ivApply=function(x){return ofW2(IVD.o)?inW2(()=>ap(x)):ap(x);};}
/* 단체 실행(group.js) 연결 고리: 팀원 우주의 기록·재현과 화면 권한 조정에 쓴다 */
window.__GRPI={S,V,LS,isW2:(n,a)=>ofW2(n==='ivApply'?IVD.o:a[0]),OX,WX,W2,WU,AL,inW2,ofW2,outGal,outAt:(X,i)=>{const D=Math.min(LAW.Q*FR.D,S.webIn.Dout[S.webIn.Dout.length-1]),p=outXY(X,i,D,VT(),outSh(D));return toS(p[0],p[1]);},MODE,XT,GOD,GT,IVD,lawsEl,modesEl,get LAW(){return LAW;},get COS(){return COS;},get T_END(){return T_END;},get SNAP(){return SNAP;},get seed(){return seed;},set seed(v){seed=v;},get pendingLaw(){return pendingLaw;},set pendingLaw(v){pendingLaw=v;},get popNow(){return popNow;},LAW_DEF,DRAKE_DEF,LAWS,lawSummary,get ANIM(){return typeof ANIM!=='undefined'?ANIM:null;},get FR(){return FR;},civPower,starProps,startUniverse,webHold,openLaws,renderLaws,openModes,step,takeFresh,countEvents,addPopup,showEnding,syncPlay,syncSpeed,setAuto,goLive,renderInfo,closeIv,toast,closePanel,hideInfo,showInfo,record,fxStart,render,fn:{ivApply,civEvent,createCustomStar,godMeet,godCreate,godSmite,godProtect,reviveCiv,reviveDeadStar,releaseShadow,startUniverse},setFn(n,f){switch(n){case'ivApply':ivApply=f;break;case'civEvent':civEvent=f;break;case'createCustomStar':createCustomStar=f;break;case'godMeet':godMeet=f;break;case'godCreate':godCreate=f;break;case'godSmite':godSmite=f;break;case'godProtect':godProtect=f;break;case'reviveCiv':reviveCiv=f;break;case'reviveDeadStar':reviveDeadStar=f;break;case'releaseShadow':releaseShadow=f;break;case'startUniverse':startUniverse=f;break;}}};
if(window.__GRP_READY)window.__GRP_READY(window.__GRPI);
/* 사이트 전용(site-overrides.js의 '생명 시뮬로 가져가기')이 읽는 값: 행성 정보 계산과 '지금 생명이 살고 있는지' 판정 (행성 정보 창과 같은 식) */
window.__UNI={VT,planetInfo,starProps,starTypeStr,civs:()=>AL('civs')||[],
  lifeNow(st,p,t){const pi=planetInfo(st,p,t);if(pi.status||!p.life)return 0;if(p.real)return pi.hab===_t[434]?3:0;if(!ROCKY(p.type))return 0;
    const age=t-st.tb;if(!(pi.T>195&&pi.T<345))return 0;if(p.godLife&&age<=0.6)return 1;if(age<=0.6)return 0;return p.life>=2&&age>2.2?p.life:1;},
  /* 종족 특징(speciesFor와 같은 조건)을 코드로: 생명 시뮬이 형질(유전자)로 옮길 때 쓴다. 문명이 있으면 그 종족 설명에서 사회 구조·수명을 읽는다 */
  species(st,p,t){const pi=planetInfo(st,p,t),gS=p.m/(p.r*p.r),T=pi.T/SK.Ry,starT=starProps(st,t).T;
    const civ=AL('civs').find(c=>c.planet===p&&c.t0<=t),sp=civ&&civ.species,L=(sp&&sp.lines)||[];
    const k={gS,grav:gS>1.6?'hi':gS<0.6?'lo':'mid',eye:starT<4000?'ir':starT>6500?'uv':'vis',tidal:!!p.tidal,aqua:p.water>0.85,
      clim:T<265?'cold':T>305?'hot':'mild',nh3:T<255,T:pi.T,starT,human:!!(civ&&civ.human),xa:!!(civ&&civ.xa)};
    const soc={669:'hive',670:'indiv',671:'matri',672:'mind'};
    for(const ln of L){for(const i in soc)if(ln.startsWith(_t[i])){k.soc=soc[i];const j=ln.indexOf(_t[673]);if(j>=0)k.life=parseFloat(ln.slice(j+_t[673].length).replace(/[^0-9.]/g,''));}}
    if(civ){const ai=[481,482,483,484,485,486,487].findIndex(i=>_t[i]===civ.traits.att);k.att=['peace','expand','hermit','trade','science','faith','home'][ai]||null;}
    return{k,name:sp?sp.name:'',lines:L.slice(),civ:civ?civ.name:''};}};

/* ---------- 소리: Web Audio로 실시간 합성 (외부 파일 없음) ---------- */
const SND=(()=>{
  let pref={on:true,music:0.55,sfx:0.7};
  try{const j=JSON.parse(localStorage.getItem('uniSnd')||'null');if(j)pref=Object.assign(pref,j);}catch(e){}
  const save=()=>{try{localStorage.setItem('uniSnd',JSON.stringify(pref));}catch(e){}};
  let ac=null,master,musicBus,sfxBus,verb,verbIn,noiseBuf,started=false,mood='early',nextChord=0,chordIdx=0,voices=[],twT=0,lastSfx={},sfxCount=0,sfxWin=0,animMode=false,windN=null;
  const mtof=m=>440*Math.pow(2,(m-69)/12);
  function init(){
    if(ac)return true;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
    try{ac=new AC();}catch(e){return false;}
    master=ac.createGain();master.gain.value=pref.on?1:0;
    const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.attack.value=0.01;comp.release.value=0.3;
    master.connect(comp);comp.connect(ac.destination);
    musicBus=ac.createGain();musicBus.gain.value=pref.music*0.5;musicBus.connect(master);
    sfxBus=ac.createGain();sfxBus.gain.value=pref.sfx*0.6;sfxBus.connect(master);
    // 잔향: 지수 감쇠 노이즈 임펄스
    verb=ac.createConvolver();const len=ac.sampleRate*4.5,ib=ac.createBuffer(2,len,ac.sampleRate);
    for(let c=0;c<2;c++){const d=ib.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2);}
    verb.buffer=ib;verbIn=ac.createGain();verbIn.gain.value=0.9;verbIn.connect(verb);verb.connect(master);
    noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const nd=noiseBuf.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    return true;
  }
  function unlock(){if(!init())return;if(ac.state==='suspended')ac.resume();if(!started){started=true;startWind();}}
  // 우주 배경의 바람 같은 노이즈 (시대에 따라 필터 변화)
  function startWind(){const n=ac.createBufferSource();n.buffer=noiseBuf;n.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=300;f.Q.value=0.7;
    const g=ac.createGain();g.gain.value=0.025;n.connect(f);f.connect(g);g.connect(musicBus);g.connect(verbIn);n.start();windN={f,g};}
  // 시대별 화성 (MIDI 음)
  const MOODS={
    early:{ch:[[38,45,52,57,64],[36,43,50,55,62],[41,48,55,60,67],[38,45,50,57,66]],dur:9,tw:[74,76,79,81,83,86],wind:[700,0.035],bright:1400},
    dark:{ch:[[33,40,45,48],[31,38,43,46],[29,36,41,45]],dur:12,tw:[69,72,76],wind:[180,0.03],bright:600},
    stellar:{ch:[[36,43,52,55,59,64],[33,40,48,52,55,60],[29,36,45,48,52,57],[31,38,47,50,55,62]],dur:8,tw:[72,74,76,79,81,84,86,88],wind:[420,0.02],bright:1800},
    degen:{ch:[[34,41,46,49,53],[32,39,44,48,51],[29,36,41,44,48],[31,38,43,46,50]],dur:11,tw:[65,68,70,72,75],wind:[230,0.03],bright:900},
    void:{ch:[[24,31,36],[26,33,36]],dur:16,tw:[60,63],wind:[90,0.04],bright:380},
    crunch:{ch:[[36,42,48,51],[35,41,47,50],[34,40,46,49]],dur:6,tw:[72,73,78],wind:[900,0.05],bright:1200},
    anim:{ch:[[36,43,50,55,59,62],[33,40,47,52,55,60],[29,36,43,48,52,57],[31,38,45,50,55,59],[28,35,43,47,52,55],[33,40,48,52,55,60]],dur:6,tw:[67,71,74,76,79,83,86],wind:[500,0.02],bright:2200}
  };
  function playChord(m,t0){
    const notes=m.ch[chordIdx%m.ch.length],dur=m.dur;chordIdx++;
    for(const v of voices){try{v.g.gain.cancelScheduledValues(t0);v.g.gain.setValueAtTime(v.g.gain.value,t0);v.g.gain.linearRampToValueAtTime(0,t0+dur*0.45);v.o.forEach(o=>o.stop(t0+dur*0.5));}catch(e){}}
    voices=[];
    notes.forEach((n,i)=>{const g=ac.createGain();g.gain.value=0;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=m.bright*(i===0?0.5:1);lp.Q.value=0.3;
      const pan=ac.createStereoPanner?ac.createStereoPanner():null;
      const os=[-6,5].map((det,k)=>{const o=ac.createOscillator();o.type=i===0?'sine':(k?'triangle':'sine');o.frequency.value=mtof(n);o.detune.value=det+(Math.random()*4-2);o.connect(lp);o.start(t0);return o;});
      lp.connect(g);if(pan){pan.pan.value=(i/(notes.length-1||1))*1.2-0.6;g.connect(pan);pan.connect(musicBus);pan.connect(verbIn);}else{g.connect(musicBus);g.connect(verbIn);}
      const peak=(i===0?0.07:0.045)/Math.sqrt(notes.length/4);
      g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(peak,t0+dur*0.4);g.gain.setValueAtTime(peak,t0+dur*0.75);
      voices.push({g,o:os});});
  }
  function twinkle(m,t0){const n=m.tw[(Math.random()*m.tw.length)|0];const o=ac.createOscillator();o.type='sine';o.frequency.value=mtof(n);
    const g=ac.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(0.03,t0+0.02);g.gain.exponentialRampToValueAtTime(0.0005,t0+2.5);
    o.connect(g);g.connect(musicBus);g.connect(verbIn);o.start(t0);o.stop(t0+2.6);}
  function tick(){ // 매 프레임 호출
    if(!ac||!started||!pref.on||ac.state!=='running')return;
    const m=MOODS[animMode?'anim':mood],t=ac.currentTime;
    if(t>=nextChord-0.05){playChord(m,Math.max(t,nextChord));nextChord=Math.max(t,nextChord)+m.dur*0.62;}
    if(t>twT){if(Math.random()<0.7)twinkle(m,t+0.05);twT=t+(animMode?0.5:1.3)+Math.random()*(animMode?1:2.6);}
    if(windN){windN.f.frequency.setTargetAtTime(m.wind[0],t,2);windN.g.gain.setTargetAtTime(m.wind[1],t,2);}
  }
  function setMood(k){if(k===mood||!MOODS[k])return;mood=k;if(ac&&started)nextChord=ac.currentTime+0.3;}
  function setAnim(on){animMode=on;chordIdx=0;if(ac)nextChord=ac.currentTime+0.1;}
  // ---- 효과음 ----
  function env(g,t,a,peak,d){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);}
  function noise(t,dur,type,f0,f1,q,peak,a,wet){const n=ac.createBufferSource();n.buffer=noiseBuf;const f=ac.createBiquadFilter();f.type=type;f.Q.value=q;
    f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=ac.createGain();env(g,t,a,peak,dur);
    n.connect(f);f.connect(g);g.connect(sfxBus);if(wet)g.connect(verbIn);n.start(t,Math.random());n.stop(t+a+dur+0.1);}
  function tone(t,type,f0,f1,dur,peak,a,wet){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
    const g=ac.createGain();env(g,t,a,peak,dur);o.connect(g);g.connect(sfxBus);if(wet)g.connect(verbIn);o.start(t);o.stop(t+a+dur+0.1);}
  function bell(t,f,peak,dur){const c=ac.createOscillator(),m=ac.createOscillator(),mg=ac.createGain(),g=ac.createGain();c.frequency.value=f;m.frequency.value=f*3.5;mg.gain.setValueAtTime(f*2.2,t);mg.gain.exponentialRampToValueAtTime(1,t+dur);
    m.connect(mg);mg.connect(c.frequency);c.connect(g);env(g,t,0.005,peak,dur);g.connect(sfxBus);g.connect(verbIn);c.start(t);m.start(t);c.stop(t+dur+0.1);m.stop(t+dur+0.1);}
  const FX={
    sn:(k)=>{const t=ac.currentTime;noise(t,1.6*k,'lowpass',6000,120,0.6,0.32*k,0.005,true);tone(t,'sine',90,28,1.4*k,0.45*k,0.005,false);},
    bigsn:()=>{const t=ac.currentTime;noise(t,3,'lowpass',9000,80,0.5,0.4,0.01,true);tone(t,'sine',70,22,2.6,0.6,0.01,false);tone(t+0.05,'sawtooth',55,30,1.5,0.06,0.01,true);},
    birth:()=>{const t=ac.currentTime,ns=[84,86,88,91,93,96];tone(t,'sine',mtof(ns[(Math.random()*ns.length)|0]),0,0.9,0.07,0.005,true);},
    death:()=>{const t=ac.currentTime;tone(t,'triangle',mtof(57+((Math.random()*5)|0)),mtof(45),1.2,0.06,0.01,true);},
    merge:()=>{const t=ac.currentTime;noise(t,2.2,'bandpass',180,1400,2.5,0.18,0.6,true);tone(t,'sine',55,41,2.4,0.2,0.5,true);},
    gw:()=>{const t=ac.currentTime;tone(t,'sine',35,420,0.45,0.22,0.2,true);tone(t+0.62,'sine',420,300,0.15,0.12,0.005,true);}, // 중력파 처프
    smbh:()=>{const t=ac.currentTime;tone(t,'sine',22,160,1.1,0.3,0.6,true);},
    cosmo:()=>{const t=ac.currentTime;[48,55,60,64,67].forEach((n,i)=>tone(t+i*0.04,'sine',mtof(n),mtof(n),3.4,0.06,0.9,true));noise(t,3,'bandpass',300,2500,1.5,0.06,1.4,true);},
    civ:()=>{const t=ac.currentTime;bell(t,mtof(79),0.12,2.4);bell(t+0.18,mtof(86),0.08,2.2);},
    war:()=>{const t=ac.currentTime;tone(t,'sine',120,45,0.5,0.5,0.003,true);noise(t,0.4,'lowpass',2500,200,0.8,0.25,0.003,true);tone(t+0.32,'sine',110,42,0.5,0.35,0.003,true);},
    peace:()=>{const t=ac.currentTime;[72,76,79].forEach((n,i)=>bell(t+i*0.12,mtof(n),0.07,2));},
    fav:()=>{const t=ac.currentTime;bell(t,mtof(91),0.06,1.2);},
    click:()=>{const t=ac.currentTime;tone(t,'sine',1800,1200,0.04,0.035,0.001,false);},
    bang:()=>{const t=ac.currentTime;noise(t,5,'lowpass',12000,60,0.4,0.6,0.01,true);tone(t,'sine',80,18,4.5,0.8,0.01,false);tone(t,'sawtooth',40,20,3,0.08,0.01,true);},
    swell:()=>{const t=ac.currentTime;[36,43,48,55,60,64,67,72].forEach((n,i)=>tone(t,i<2?'sine':'triangle',mtof(n),mtof(n),5,0.05,2.5,true));},
    crunch:()=>{const t=ac.currentTime;noise(t,3.5,'lowpass',80,9000,0.6,0.5,3,true);tone(t,'sine',20,200,3.5,0.4,3,true);},
    rip:()=>{const t=ac.currentTime;for(let i=0;i<6;i++)noise(t+i*0.35,0.5,'highpass',800+i*900,9000,1,0.25,0.005,true);tone(t,'sawtooth',60,600,2.4,0.08,0.05,true);},
    // 비밀: 그림자 추출 — 치지직 글리치 → 충격음 → 어두운 화음
    shadow:()=>{const t=ac.currentTime,hit=t+0.95;
      for(let i=0;i<16;i++){const tt=t+0.1+Math.random()*0.8,d=0.02+Math.random()*0.07;noise(tt,d,Math.random()<0.5?'highpass':'bandpass',1500+Math.random()*6000,800+Math.random()*9000,1+Math.random()*6,0.16+Math.random()*0.18,0.001,false);
        if(Math.random()<0.45)tone(tt,'square',200+Math.random()*1800,80+Math.random()*400,d,0.05,0.001,false);}
      noise(t+0.1,0.85,'bandpass',200,5000,2,0.12,0.8,true);tone(t+0.15,'sawtooth',40,180,0.8,0.05,0.75,true);
      /* 고정 순간: 쾅 대신 계단식으로 음정이 꺾이는 기계음(오토튠 느낌) + 치지직 잡음 */
      const robo=(t0,notes,stepDur,peak)=>{const o=ac.createOscillator(),o2=ac.createOscillator(),gate=ac.createGain(),lfo=ac.createOscillator(),lg=ac.createGain(),out=ac.createGain();
        o.type='square';o2.type='sawtooth';notes.forEach((n,i)=>{const f=mtof(n);o.frequency.setValueAtTime(f,t0+i*stepDur);o2.frequency.setValueAtTime(f*1.003,t0+i*stepDur);});
        lfo.type='square';lfo.frequency.value=28;lg.gain.value=0.5;gate.gain.value=0.5;lfo.connect(lg);lg.connect(gate.gain);
        const mix=ac.createGain();mix.gain.value=1;o.connect(mix);o2.connect(mix);mix.connect(gate);
        [[700,6,1],[1150,8,0.7],[2500,10,0.45]].forEach(([f,q,gn])=>{const bp=ac.createBiquadFilter(),g=ac.createGain();bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;g.gain.value=gn;gate.connect(bp);bp.connect(g);g.connect(out);});
        const dur=notes.length*stepDur;out.gain.setValueAtTime(0.0001,t0);out.gain.linearRampToValueAtTime(peak,t0+0.01);out.gain.setValueAtTime(peak,t0+dur-0.15);out.gain.exponentialRampToValueAtTime(0.0001,t0+dur+0.25);
        out.connect(sfxBus);out.connect(verbIn);[o,o2,lfo].forEach(x=>{x.start(t0);x.stop(t0+dur+0.3);});};
      robo(hit,[62,62,69,67,65,62,57,57],0.09,0.22);robo(hit+0.02,[50,50,57,55,53,50,45,45],0.09,0.14);
      for(let i=0;i<10;i++){const tt=hit+Math.random()*0.75,d=0.015+Math.random()*0.05;noise(tt,d,'highpass',2500+Math.random()*5000,1500+Math.random()*7000,1+Math.random()*4,0.12+Math.random()*0.12,0.001,false);}
      noise(hit,0.35,'bandpass',4000,900,1.2,0.16,0.002,false);
      [1460,1980].forEach(ms=>{const tt=t+ms/1000;for(let i=0;i<5;i++)noise(tt+Math.random()*0.1,0.02+Math.random()*0.03,'highpass',3000+Math.random()*4000,2000+Math.random()*6000,2,0.13,0.001,false);});},
    srel:()=>{const t=ac.currentTime;tone(t,'square',900,70,0.9,0.08,0.002,true);tone(t,'sawtooth',450,35,1.1,0.06,0.002,true);
      for(let i=0;i<12;i++){const tt=t+Math.random()*0.9,d=0.015+Math.random()*0.05;noise(tt,d,'highpass',2500+Math.random()*5000,1500+Math.random()*7000,1+Math.random()*4,0.14,0.001,false);}
      noise(t,1.0,'bandpass',3000,200,1.5,0.12,0.003,true);},
    arise:()=>{const t=ac.currentTime;tone(t,'sine',140,60,0.35,0.3,0.003,false);noise(t,0.12,'bandpass',2600,900,4,0.12,0.002,true);tone(t,'square',600,300,0.05,0.03,0.001,false);},
    srise:()=>{const t=ac.currentTime;noise(t,1.6,'bandpass',150,3000,1.8,0.18,0.9,true);tone(t,'sine',40,110,1.6,0.35,0.9,true);[50,57,62,65,69].forEach((n,i)=>bell(t+1+i*0.06,mtof(n+12),0.06,2.4));},
    fade:()=>{const t=ac.currentTime;tone(t,'sine',mtof(36),mtof(24),8,0.3,1,true);}
  };
  function sfx(k,arg,force){
    if(!ac||!pref.on||ac.state!=='running'||!FX[k])return;
    const now=performance.now();if(now-sfxWin>1000){sfxWin=now;sfxCount=0;}
    if(!force){const gap={birth:160,death:220,sn:140,click:30}[k]||350;if(now-(lastSfx[k]||0)<gap||sfxCount>=7)return;}
    lastSfx[k]=now;sfxCount++;try{FX[k](arg==null?1:arg);}catch(e){}
  }
  // 사건 → 효과음
  function ev(e){
    if(!e)return;const T=e.title||'';
    if(e.cat==='cosmo')return sfx('cosmo');
    if(e.cat==='civ'){if(_rx[27].test(T))return sfx('war');if(_rx[28].test(T))return sfx('peace');return sfx('civ');}
    if(e.cat==='sn'){return _rx[29].test(T)&&e.pri>=4?sfx('bigsn'):sfx('sn',e.pri>=4?1:0.6);}
    if(e.cat==='merge')return sfx('merge');
    if(e.cat==='bh'){if(_rx[30].test(T))return sfx('smbh');if(_rx[31].test(T))return sfx('gw');return sfx('death');}
    if(e.cat==='birth')return sfx('birth');
    if(e.cat==='death'||e.cat==='evo')return e.pri>=3?sfx('death'):null;
  }
  function apply(){if(!ac)return;const t=ac.currentTime;master.gain.setTargetAtTime(pref.on?1:0,t,0.08);musicBus.gain.setTargetAtTime(pref.music*0.5,t,0.1);sfxBus.gain.setTargetAtTime(pref.sfx*0.6,t,0.1);}
  return{unlock,tick,sfx,ev,setMood,setAnim,get pref(){return pref;},set(k,v){pref[k]=v;save();apply();if(k==='on'&&v)unlock();}};
})();
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>SND.unlock(),{capture:true,passive:true}));
function moodFor(t){
  if(COS.turn!=null&&t>COS.turn)return'crunch';
  if(COS.rip!=null&&S.flags.ripGal&&t>=S.flags.ripGal)return'crunch';
  if(t<3.8e-4)return'early';
  if(!S.flags.firstStar||t<S.flags.firstStar)return'dark';
  if(t<1e5)return'stellar';
  if(t<2e40)return'degen';
  return'void';
}

/* 소리 컨트롤 */
function syncSnd(){const b=$('zsnd');if(!b)return;const on=SND.pref.on;b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?_t[2694]:_t[2695]);b.innerHTML=on?'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>':'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';}
$('zsnd').addEventListener('click',()=>{SND.set('on',!SND.pref.on);syncSnd();if(V.panel==='set')renderPanel();toast(SND.pref.on?_t[2696]:_t[2697]);});
syncSnd();
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||!t.dataset.snd)return;const v=+t.value/100;SND.set(t.dataset.snd,v);if(t.nextElementSibling)t.nextElementSibling.textContent=t.value;});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.closest('#anim'))SND.sfx('click');},true);

/* ---------- 엔딩: 이 우주의 일생 · 시네마틱 3D 하이라이트 ----------
   레터박스 · 지수 시간 카운터 · 절차적 천체 클로즈업(구 렌더러, 입자 은하, 블랙홀 강착원반, 다이슨 스웜 등) */
const ANIM=(()=>{
  const el=$('anim'),cv=$('animCv'),C=cv.getContext('2d');
  let quality=1,avgDt=0.016,shots=[],si=0,shotT=0,running=false,paused=false,raf=0,last=0,W=0,H=0,DPR=1,cam=null,elapsed=0,totalDur=0,fired={},res=null;
  const TAU=Math.PI*2,SC=RAD/90;
  const hash=n=>{n=(n|0)*2654435761>>>0;n^=n>>>15;n=Math.imul(n,2246822519)>>>0;n^=n>>>13;return(n>>>0)/4294967296;};
  const ease=u=>u<0.5?2*u*u:1-Math.pow(-2*u+2,2)/2,easeO=u=>1-Math.pow(1-u,3),sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  let rs=12345;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296;};
  const gauss=()=>{let u=0,v=0;while(!u)u=rnd();v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v);};

  /* ===== 그림 창고: 작업자 스레드가 만든 그림(은하, 성운, 별의 자리)을 이름으로 보관 ===== */
  const PIC=new Map();let prN=9e3; /* 지금 부탁하는 그림의 급한 정도. 지금 장면이 가장 급하고 뒤 장면일수록 덜 급함 */
  function pic(key,msg,make){const e=PIC.get(key);if(e)return e;gxAsk(prN,msg(),r=>{PIC.set(key,make(r));});return null;}
  const cvOf=(im,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(im,w,h),0,0);return c;};
  function hsl2rgb(h,s,l){h/=360;const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)));};return[f(0),f(8),f(4)];}

  /* ===== 별과 행성: 본 화면과 같은 표면 지도(SURF)와 공 그리기(drawOrb)를 씀 ===== */
  const SPC={earth:{k:'earth',seed:1},lights:{k:'earth',seed:1,city:1},young:{k:'terra',seed:41,sea:0.7,cv:0.02,ice:85,sc:[10,34,50]},cmb:{k:'cmb',seed:4},giant:{k:'giant',seed:3,col:[255,132,54]},molten:{k:'lava',seed:3,hot:0.55},magma:{k:'lava',seed:3,hot:1},wd:{k:'star',seed:1,col:[214,226,255],gran:0,spot:0},moon:{k:'rock',seed:11,c0:[150,147,142],c1:[96,94,92]}},STC={};
  const SUNC=bb(5772).map(Math.round).join(','),HOTC='172,194,255';
  const getTex=(k,a)=>k==='star'?STC[a]||(STC[a]={k:'star',seed:2,col:a.split(',').map(Number),gran:a===HOTC?0:1,spot:a===SUNC?0.1:0}):SPC[k];
  const orbN=new Map(); /* 한 프레임 안에서 같은 표면을 몇 번째 그리는지 */
  /* o: {tex(표면), rot, light(빛의 방향, 없으면 스스로 빛남), limb(가장자리 어두워짐), atm·atmK(대기), nightK(도시 불빛), heat, dim, dissolve} */
  function drawSphere(x,y,R,o){if(!(R>0.4))return;const id=JSON.stringify(o.tex),nn=orbN.get(id)|0,p=prN;orbN.set(id,nn+1);prN=p+400;const T=SURF.get(o.tex,quality>0&&R*DPR>230?1024:512,prN);prN=p;const t0=performance.now();
    drawOrb(C,'an'+nn+id,x,y,R,T,{rot:o.rot||0,crot:o.crot||0,light:o.light||null,atm:o.atm,atmK:o.atmK,limb:o.limb,heat:o.heat,dim:o.dim,dissolve:o.dissolve,nightK:o.nightK,glow:o.glow,dpr:DPR},quality>0?sphCap:384);sphMs+=performance.now()-t0;}
  let sphMs=0,frMs=0,frN=0,sphCap=1024;
  /* 문명의 행성: 이번 우주에서 실제로 만들어진 그 행성의 표면 (본 화면과 같은 모습) */
  const LKC=new Map();
  function civLook(c,t){let e=LKC.get(c);if(e)return e;let L=null;try{const s=c.star,p=c.planet;L=plLook(s,p,planetInfo(s,p,Math.max(t,c.t0)),Math.max(t,c.t0),c);}catch(err){}
    if(!L||!L.o)L={o:{k:'terra',seed:1+(Math.round(c.hue||0)%97),sea:0.6,veg:[48,78,38],ice:74,city:[255,205,150]},atm:[90,150,255]};if(c.human)L={o:SPC.lights,atm:[90,150,255]};LKC.set(c,e=L);return e;}
  function civBall(c,t,x,y,R,o){const L=civLook(c,t);if(L.ring)ringAt(x,y,R,L.ring,0.36,-0.3,false);drawSphere(x,y,R,Object.assign({tex:L.o,atm:L.atm,atmK:L.atmK,crot:elapsed*0.004},o));if(L.ring)ringAt(x,y,R,L.ring,0.36,-0.3,true);}
  /* 고리: 뒤쪽 절반을 먼저, 행성을 그린 뒤 앞쪽 절반을 그림 */
  function ringAt(x,y,R,kind,q,an,front,dim){const L=RINGS[kind];if(!L||R<2)return;const a=L[0][0],b=L[L.length-1][0];C.save();C.translate(x,y);C.rotate(an);C.beginPath();C.rect(-b*R*1.02,front?0:-b*R,b*R*2.04,b*R);C.clip();C.scale(1,q);const g=C.createRadialGradient(0,0,a*R,0,0,b*R);for(const s of L)g.addColorStop((s[0]-a)/(b-a),'rgba('+s[1]+','+s[2]*(dim==null?1:dim)+')');C.globalCompositeOperation='source-over';C.fillStyle=g;C.beginPath();C.arc(0,0,b*R,0,TAU);C.arc(0,0,a*R,0,TAU,true);C.fill();C.restore();}

  /* ===== 빛무리 ===== */
  function glowSpr(r,g,b,hard){const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),I=x.createImageData(n,n),d=I.data;
    for(let j=0,o=0;j<n;j++)for(let i=0;i<n;i++,o+=4){const q=Math.min(1,Math.hypot(i+0.5-n/2,j+0.5-n/2)/(n/2)),w=clamp((1-q)*1.6,0,1),a=(hard?1.15*Math.exp(-q*q*9)+0.25*Math.exp(-q*4):0.95*Math.exp(-q*4.1)+0.35*Math.exp(-q*q*160))*w*w*(3-2*w),k=clamp(hard?1.25-q*5:1-q*12,0,1);
      d[o]=r+(255-r)*k;d[o+1]=g+(255-g)*k;d[o+2]=b+(255-b)*k;d[o+3]=255*Math.min(1,a);}x.putImageData(I,0,0);return c;}
  function glow(spr,x,y,R,a){if(!(R>0.4)||!(a>0))return;C.globalAlpha=Math.min(1,a);C.drawImage(res.spr[spr],x-R,y-R,R*2,R*2);C.globalAlpha=1;}
  function initRes(){if(res)return;
    res={gal:{},spr:{white:glowSpr(235,240,255),blue:glowSpr(150,185,255),warm:glowSpr(255,200,140),gold:glowSpr(255,216,140),orange:glowSpr(255,140,60),red:glowSpr(255,80,50),gas:glowSpr(140,110,220),pink:glowSpr(255,110,170),teal:glowSpr(90,230,220),green:glowSpr(110,255,180),hot:glowSpr(255,240,210,true)}};
    {const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(0.72,'rgba(255,255,255,0.96)');g.addColorStop(0.88,'rgba(255,255,255,0.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,n,n);res.spr.disc=c;}
    /* 배경의 별: 밝기는 실제 하늘처럼 어두운 별일수록 훨씬 많음 (밝기 F보다 밝은 별의 수 ∝ F^−1.4). 색은 맨눈으로 보이는 별들의 온도 */
    const TC=[3600,4400,5200,6200,7800,9800,14000,21000].map(T=>bb(T)),L=[];rs=90210;for(let i=0;i<2600;i++){const u=rnd()*2-1,th=rnd()*TAU,s=Math.sqrt(1-u*u);L.push([s*Math.cos(th),s*Math.sin(th),u,Math.min(1,0.011*Math.pow(rnd()+1e-4,-0.72)),(rnd()*rnd()*4+rnd()*4)|0]);}
    L.sort((a,b)=>a[4]-b[4]);res.stars=L;res.starC=TC.map(c=>'rgb('+c.map(v=>Math.round(v*0.75+64))+')');
    const g=document.createElement('canvas');g.width=g.height=200;const gx=g.getContext('2d'),gi=gx.createImageData(200,200);for(let i=0;i<gi.data.length;i+=4){const v=rnd()*255;gi.data[i]=gi.data[i+1]=gi.data[i+2]=v;gi.data[i+3]=255;}gx.putImageData(gi,0,0);res.grain=g;}

  /* ===== 입자 빛 그림: 입자마다의 빛을 실수 격자에 모은 뒤 필름처럼 눌러 그림. 겹칠수록 밝아지되 하얗게 타지 않음 ===== */
  const PLS=[0,1,2,3].map(()=>({w:0,h:0,A:null,im:null,c:document.createElement('canvas'),q:null,k:1}));let PL=PLS[0];
  function plBegin(mw,i){PL=PLS[i|0];const k=Math.min(DPR,mw/Math.max(W,H*0.8)),w=Math.max(2,Math.round(W*k)),h=Math.max(2,Math.round(H*k));if(PL.w!==w||PL.h!==h){PL.w=w;PL.h=h;PL.c.width=w;PL.c.height=h;PL.q=PL.c.getContext('2d');PL.im=PL.q.createImageData(w,h);PL.A=new Float32Array(w*h*3);}else PL.A.fill(0);PL.k=w/W;}
  function plDot(x,y,r,g,b){x=x*PL.k-0.5;y=y*PL.k-0.5;const i=Math.floor(x),j=Math.floor(y),w=PL.w;if(!(i>=0&&j>=0&&i<w-1&&j<PL.h-1))return;const a=x-i,c=y-j,A=PL.A,p=(j*w+i)*3,q=p+w*3,d=a*c,e=a-d,f=c-d,h=1-a-f;
    A[p]+=r*h;A[p+1]+=g*h;A[p+2]+=b*h;A[p+3]+=r*e;A[p+4]+=g*e;A[p+5]+=b*e;A[q]+=r*f;A[q+1]+=g*f;A[q+2]+=b*f;A[q+3]+=r*d;A[q+4]+=g*d;A[q+5]+=b*d;}
  function plEnd(ex,al){const A=PL.A,d=PL.im.data,n=PL.w*PL.h;for(let i=0,p=0,o=0;i<n;i++,p+=3,o+=4){const r=A[p],g=A[p+1],b=A[p+2],m=r>g?(r>b?r:b):(g>b?g:b);if(m<1e-4){d[o+3]=0;continue;}const v=1-Math.exp(-m*ex),s=255/m,w=v>0.75?(v-0.75)*2.2:0;d[o]=r*s+(255-r*s)*w;d[o+1]=g*s+(255-g*s)*w;d[o+2]=b*s+(255-b*s)*w;d[o+3]=255*v;}
    PL.q.putImageData(PL.im,0,0);C.globalCompositeOperation='lighter';C.globalAlpha=al==null?1:al;C.imageSmoothingQuality='high';C.drawImage(PL.c,0,0,W,H);C.globalAlpha=1;}

  /* ===== 은하: 본 화면과 같은 은하 그림을 기울여 그림 ===== */
  const GALO={home:{seed:5,morph:'disk',arms:4,pitch:0.22,spin:1,bar:true,bt:0.16,sf:0.85,dust:0.9},host:{seed:8,morph:'disk',arms:2,pitch:0.30,spin:1,bar:false,bt:0.30,sf:0.9,dust:1.0},first:{seed:7,morph:'irr',arms:2,pitch:0.4,spin:1,bar:false,bt:0,sf:1.15,dust:0.1},civhost:{seed:23,morph:'disk',arms:3,pitch:0.28,spin:1,bar:false,bt:0.14,sf:0.8,dust:0.8},
    mA:{seed:21,morph:'disk',arms:2,pitch:0.30,spin:1,bar:false,bt:0.20,sf:0.9,dust:0.8},mB:{seed:33,morph:'disk',arms:2,pitch:0.34,spin:1,bar:true,bt:0.15,sf:1.0,dust:0.8},wmA:{seed:41,morph:'disk',arms:2,pitch:0.26,spin:1,bar:false,bt:0.2,sf:0.8,dust:0.7},wmB:{seed:58,morph:'disk',arms:3,pitch:0.32,spin:-1,bar:true,bt:0.12,sf:1.0,dust:0.6}};
  const galaxyModel=(key,type)=>res.gal[key]||(res.gal[key]={key,type:type||'spiral',o:GALO[key]||GALO.home});
  const GN=()=>W*DPR>1500&&!GW.dead?1024:512;
  function galPic(G,red){const N=GN();return pic('g:'+G.key+(red?':r':'')+N,()=>({k:'gal',o:red?Object.assign({},G.o,{sf:0,dust:G.o.dust*0.35}):G.o,N}),r=>{const E=gxCv(r.im,r.N),D=gxCv(r.ds,r.N);if(red){const x=E.getContext('2d');x.globalCompositeOperation='multiply';x.fillStyle='rgb(255,150,100)';x.fillRect(0,0,r.N,r.N);}return{E,D};});}
  const galStars=(G,n)=>pic('s:'+G.key+n,()=>({k:'samp',o:G.o,n}),r=>r.p);
  const G_PA=-0.38; /* 화면에서 은하 원반의 긴지름 방향 */
  /* R = 눈에 보이는 원반의 반지름 (약 4 Rd), tilt = 기울기 (0 = 정면). o: {dim, red, bulge} */
  function drawGalaxy(G,cx,cy,R,tilt,yaw,time,o){o=o||{};const dim=o.dim==null?1:o.dim;if(dim<0.004)return;const q=Math.max(0.12,Math.cos(tilt)),pa=o.pa==null?G_PA:o.pa,s=R/4;
    C.save();C.globalCompositeOperation='lighter';C.imageSmoothingQuality='high';C.translate(cx,cy);C.rotate(pa);
    if(G.type==='elliptical'){const h=R*1.7;C.scale(1,0.76);C.globalAlpha=dim;C.drawImage(SPR_E,-h,-h,2*h,2*h);C.restore();C.globalAlpha=1;return;}
    const T=galPic(G,o.red),bt=G.o.bt,hs=GX.RM*s,rot=yaw+time*0.05*G.o.spin;
    if(bt>0){const rb=s*(0.22+1.1*bt)*6,qb=Math.sqrt(0.36+0.64*q*q);C.save();C.scale(1,qb);C.globalAlpha=dim*clamp(0.18+1.1*bt,0,0.9)*(o.red?0.6:1);C.drawImage(SPR_B,-rb,-rb,2*rb,2*rb);C.restore();}
    C.scale(1,q);if(T){if(q<0.8&&!o.red&&G.o.dust>0.2){C.save();C.beginPath();C.rect(-hs,0,2*hs,hs);C.clip();C.rotate(rot);C.globalCompositeOperation='source-over';C.globalAlpha=clamp((0.85-q)*2.2,0,1)*dim;C.drawImage(T.D,-hs,-hs,2*hs,2*hs);C.restore();}
      C.rotate(rot);C.globalAlpha=dim;C.drawImage(T.E,-hs,-hs,2*hs,2*hs);}
    C.restore();C.globalAlpha=1;}
  /* 별 하나하나로 그린 은하 (먼 미래): off = 이미 꺼진 별의 비율, red = 붉은 별만 남은 정도, out = 은하를 탈출한 별의 비율, sink = 중심 블랙홀로 끌려간 정도 */
  const STC3=[[1,0.80,0.55],[0.62,0.78,1.1],[1.0,0.62,0.75]];
  function drawStars(G,cx,cy,R,tilt,time,o){const P=galStars(G,14000);if(!P)return;const q=Math.max(0.12,Math.cos(tilt)),s=R/4,cp=Math.cos(G_PA),sp=Math.sin(G_PA),off=o.off||0,red=o.red||0,out=o.out||0,dim=o.dim==null?1:o.dim,rot=time*0.05,ca=Math.cos(rot),sa=Math.sin(rot);
    plBegin(1400);for(let i=0,p=0;p<P.length;i++,p+=3){const h=hash(i*7+3),k=P[p+2];let l=1;if(off>0){const q2=(h*0.92+(k?0:0.08)-off)/0.05;if(q2<0)continue;l=Math.min(1,q2);}
      let x=P[p]*ca-P[p+1]*sa,y=P[p]*sa+P[p+1]*ca,z=0;if(out>0){const e=hash(i*11+5),d=(out*1.12-e)/0.12;if(e>0.94){const f=1-sstep(0.2,1,out)*0.96,a=sstep(0.2,1,out)*5;const X=x*f*Math.cos(a)-y*f*Math.sin(a);y=x*f*Math.sin(a)+y*f*Math.cos(a);x=X;}else if(d>0){const r=Math.hypot(x,y)+0.2,a=hash(i*13)*TAU,v=(out*1.12-e)*(5+9*hash(i*17));x+=(x/r*0.5+Math.cos(a)*0.6-y/r*0.45)*v;y+=(y/r*0.5+Math.sin(a)*0.6+x/r*0.45)*v;z=(hash(i*19)-0.5)*v*1.1;}}
      const c=STC3[k],m=(0.35+3.6*Math.pow(hash(i*23+1),9))*l*dim,X=x*s,Y=(y*q-z)*s;plDot(cx+X*cp-Y*sp,cy+X*sp+Y*cp,(c[0]+(1-c[0])*red)*m,(c[1]+(0.42-c[1])*red)*m,(c[2]+(0.20-c[2])*red)*m);}
    plEnd(1.5);C.globalCompositeOperation='source-over';}

  /* ===== 블랙홀 (그림자 · 광자 고리 · 렌즈로 휜 강착원반 · 제트) ===== */
  function drawBH(x,y,Rs,time,o){o=o||{};if(o.jet)drawJet(C,x,y,Rs,Rs*15,-0.12,o.jet,time);
    if(o.hawking){C.globalCompositeOperation='lighter';glow('white',x,y,Rs*(2+o.hawking*6),0.3+o.hawking*0.7);}
    drawHole(C,x,y,Rs,time,{disk:o.disk==null?1:o.disk,dpr:DPR,rot:-0.12,inc:o.inc,T:o.T});C.globalAlpha=1;C.globalCompositeOperation='source-over';}

  /* ===== 성운: 입체로 계산한 그림 (hii 별 탄생 영역 · pn 행성상 성운 · snr 초신성 잔해 · wr 볼프–레이에별의 거품) ===== */
  function nebPic(kind,seed){const wide=kind==='hii',b=W*DPR>1500?1:0.75;return pic('n:'+kind+seed,()=>({k:'neb3',kind,seed,w:Math.round((wide?768:480)*b),h:Math.round(480*b)}),r=>({cv:cvOf(r.im,r.w,r.h),sl:r.sl}));}
  function nebDraw(kind,seed,x,y,R,a,rot,sy){if(!(a>0.004)||!(R>1))return;const N=nebPic(kind,seed);if(!N)return;C.save();C.globalCompositeOperation='lighter';C.globalAlpha=Math.min(1,a);C.imageSmoothingQuality='high';C.translate(x,y);if(rot)C.rotate(rot);if(sy)C.scale(1,sy);C.drawImage(N.cv,-R,-R,2*R,2*R);C.restore();}
  function spikes(x,y,len,a,col){if(a<=0)return;C.globalCompositeOperation='lighter';C.globalAlpha=1;for(let k=0;k<4;k++){const ang=k*Math.PI/2+0.2;const g=C.createLinearGradient(x,y,x+Math.cos(ang)*len,y+Math.sin(ang)*len);
      g.addColorStop(0,'rgba('+(col||'255,250,240')+','+a*0.7+')');g.addColorStop(0.35,'rgba('+(col||'255,250,240')+','+a*0.16+')');g.addColorStop(1,'rgba('+(col||'255,250,240')+',0)');C.strokeStyle=g;C.lineWidth=Math.max(0.8,len/130);C.beginPath();C.moveTo(x,y);C.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);C.stroke();}}
  const bl1=document.createElement('canvas'),bl2=document.createElement('canvas'),b1x=bl1.getContext('2d'),b2x=bl2.getContext('2d');
  function bloom(k){ // 축소-확대 블러를 두 단계로 겹쳐 밝은 부분만 번지게
    const w1=Math.max(2,Math.round(W/5)),h1=Math.max(2,Math.round(H/5)),w2=Math.max(2,Math.round(W/16)),h2=Math.max(2,Math.round(H/16));
    if(bl1.width!==w1){bl1.width=w1;bl1.height=h1;bl2.width=w2;bl2.height=h2;}
    b1x.globalCompositeOperation='copy';b1x.drawImage(cv,0,0,w1,h1);b2x.globalCompositeOperation='copy';b2x.drawImage(bl1,0,0,w2,h2);
    C.setTransform(1,0,0,1,0,0);C.globalCompositeOperation='screen';C.imageSmoothingEnabled=true;C.imageSmoothingQuality='high'; /* 스크린 합성: 어두운 곳에는 빛이 번지고, 이미 밝은 곳은 하얗게 타지 않음 */
    C.globalAlpha=0.34*k;C.drawImage(bl1,0,0,cv.width,cv.height);C.globalAlpha=0.46*k;C.drawImage(bl2,0,0,cv.width,cv.height);
    C.setTransform(DPR,0,0,DPR,0,0);C.globalAlpha=1;C.globalCompositeOperation='source-over';}

  /* ===== 부드러운 기체 층: 저해상도에 그린 뒤 확대해 자연스럽게 흐리게 ===== */
  /* 백색왜성이나 중성자별: 뜨겁고 작아서 푸르스름하게 빛남 */
  function degenStar(x,y,R,hue,a){a=a==null?1:a;C.globalCompositeOperation='lighter';glow('blue',x,y,R*5.5,0.42*a);glow('white',x,y,R*2.4,0.7*a);C.globalCompositeOperation='source-over';drawSphere(x,y,R,{tex:getTex('wd'),rot:elapsed*0.2,limb:0.25,dim:a});C.globalCompositeOperation='lighter';spikes(x,y,R*7,0.4*a,'214,228,255');C.globalAlpha=1;}
  /* 폭발로 퍼지는 물질: 조각마다 속도가 일정해 거리에 비례해 빨라지는 팽창 (상동 팽창). f(i, h) → [속도 0~1, 빨강, 초록, 파랑, 세로 납작함] */
  const EJN=9000,EJ=new Float32Array(EJN*3);for(let i=0;i<EJN;i++){const c=2*hash(i*3+1)-1,s=Math.sqrt(1-c*c),p=hash(i*5+2)*TAU;EJ[i*3]=s*Math.cos(p);EJ[i*3+1]=c;EJ[i*3+2]=s*Math.sin(p);}
  function ejecta(cx,cy,R,f,ex,an){const ca=Math.cos(an||0),sa=Math.sin(an||0),M=Math.max(W,H*0.8);for(const [n,kk] of [[25,0.30],[clamp(R*DPR*0.9,60,230),clamp(0.42*Math.pow(R*DPR*0.9/60,1.1),0.42,1.3)]]){plBegin(clamp(n*M/Math.max(R,20),60,1440),1);for(let i=0;i<EJN;i++){const q=f(i,EJ[i*3+1]);if(!q)continue;const x=EJ[i*3]*q[0]*R,y=EJ[i*3+1]*q[0]*R*(q[4]||1),l=kk*(n===25?1:0.25+1.6*Math.pow(hash(i*29+3),5));plDot(cx+x*ca-y*sa,cy+x*sa+y*ca,q[1]*l,q[2]*l,q[3]*l);}plEnd(ex);}}

  /* ===== 배경 별과 은하수 ===== */
  /* 장면마다 다른 자리에서 본 은하수: 그림 두 장을 뒤집고 기울여 씀 */
  const skyV=()=>sv?(sv.s.id|0)%4:(si*7+(si>>2))%4,skyPic=v=>pic('sky'+(v&1),()=>({k:'sky',w:W*DPR>1500?960:640,h:W*DPR>1500?600:400,seed:v&1?7:12,kind:'spiral'}),r=>cvOf(r.im,r.w,r.h));
  function starfield(a,drift){if(!(a>0))return;C.globalCompositeOperation='lighter';
    if(a>0.12){const v=skyV(),S=skyPic(v);if(S){const an=[0.10,-0.34,0.42,-0.12][v],k=Math.max(W/640,H/400)*(1.30+0.9*Math.abs(Math.sin(an))),w=640*k,h=400*k,px=Math.sin(elapsed*0.008*(drift||1))*(w-W)*0.36;C.save();C.globalAlpha=Math.min(1,a*0.62);C.imageSmoothingQuality='high';C.translate(W/2+px,H/2);C.rotate(an);if(v&2)C.scale(-1,1);C.drawImage(S,-w/2,-h/2,w,h);C.restore();}}
    const yw=elapsed*0.01*(drift||1),cy=Math.cos(yw),sy=Math.sin(yw),k=Math.max(0.8,Math.min(W,H)/900);let q=-1;
    for(const s of res.stars){const x=s[0]*cy-s[1]*sy,y=s[0]*sy+s[1]*cy;if(y<0)continue;if(s[4]!==q){q=s[4];C.fillStyle=res.starC[q];}const f=s[3],z=(f>0.5?1.9:f>0.2?1.5:f>0.06?1.15:0.85)*k,px=W/2+x*W*0.75,py=H/2-s[2]*H*0.75;C.globalAlpha=Math.min(1,a*(0.16+1.9*Math.sqrt(f)));C.fillRect(px-z/2,py-z/2,z,z);if(f>0.55)glow(q<3?'warm':'blue',px,py,z*4.5,a*0.5*f);}C.globalAlpha=1;}

  /* ===== 3D 우주 거미줄 =====
     본 화면의 암흑물질 지도(2차원)를 바깥에서 통째로 바라봄. 입체 거미줄(아래 volScene)이 아직 준비되지 않았거나 WebGL2를 쓸 수 없는 기기에서 씀
     은하는 이번 우주에 기록된 자리에 점으로 찍고, 평탄하면 둥근 판에, 공간이 휜 우주에서는 구면이나 말안장 면에 지도를 입힘
     시대에 따라 모습이 바뀜: 암흑 시대(붉은 중성 수소 안개) → 재이온화(이온화 거품이 안개를 걷어 냄) → 현재(은하단이 빛나는 거미줄) → 먼 미래(붉게 식음) */
  let WEB_RE=null;function webRe(){if(WEB_RE)return WEB_RE;const F=SNAP[SNAP.length-1]||SNAP[0];if(!F)return RAD;const d=[];for(let i=0;i<F.ng;i++){if(F.gi[i*4+1]&8)continue;d.push(Math.hypot(F.gf[i*GF]-CX,F.gf[i*GF+1]-CY));}d.sort((a,b)=>a-b);return WEB_RE=Math.max(RAD*0.86,d[Math.floor(d.length*0.95)]||RAD);}
  function project(x,y,z,c){x=(x-c.tx)/SC;y=(y-c.ty)/SC;z=(z-c.tz)/SC;const cy=Math.cos(c.yaw),sy=Math.sin(c.yaw),cp=Math.cos(c.pitch),sp=Math.sin(c.pitch);
    const x1=x*cy-y*sy,y1=x*sy+y*cy,y2=y1*cp-z*sp,z2=y1*sp+z*cp,d=c.dist+y2;if(d<1)return null;const f=c.fov/d;return[W/2+x1*f,H/2-z2*f,f,d];}
  function framesAt(t){const N=SNAP.length;if(!N)return null;if(t<SNAP[0].t)return{A:SNAP[0],B:null,q:0,pre:true};let lo=0,hi=N-1;if(t>=SNAP[hi].t)return{A:SNAP[hi],B:null,q:0};
    while(hi-lo>1){const m=(lo+hi)>>1;if(SNAP[m].t<=t)lo=m;else hi=m;}const A=SNAP[lo],B=SNAP[hi];return{A,B,q:(t-A.t)/((B.t-A.t)||1)};}
  function gmap(F){if(!F._gm){const m=new Map();for(let i=0;i<F.ng;i++)m.set(F.gl[i],i);F._gm=m;}return F._gm;}
  function kScale(t){let l=0;try{l=COS.lnaOfT(Math.max(t,1e-30));}catch(e){}return clamp(Math.exp(0.45*l),0.06,4);}
  let ERAC=null;
  function eraLook(t){if(!ERAC||ERAC.n!==S.log.length)ERAC={n:S.log.length,r0:byTitle(_t[965]),r2:byTitle(_t[969])};const fs=S.flags&&S.flags.firstStar||null,r0=ERAC.r0,r2=ERAC.r2,T0x=T0||13.8;
    const ion=r0&&r2?sstep(r0.t,r2.t,t):fs&&t>fs*3?1:0,lit=fs?sstep(fs*0.8,fs*1.6,t):0;
    const grow=fs?clamp(Math.log(Math.max(t,fs)/fs)/Math.log(Math.max(T0x/fs,1.5)),0,1.25):0.1;
    const age=t/T0x,old=sstep(3,60,age),dead=sstep(300,5000,age);
    return{ion,lit,grow,old,dead,fog:(1-ion)*(0.55+0.45*(1-lit*0.4)),young:lit*(1-sstep(0.25,0.8,age))};}
  /* 우주 거미줄도 공간 곡률 Ωk의 모양(이 우주의 모양 장면과 같은 곡면: 닫힌 = 구면 · 평탄 = 평면 · 열린 = 말안장) 위에 은하를 얹는다.
     거리·방향은 기록된 공동 좌표 그대로(방위 등거리 사상), 각도·이름표 같은 설명 없이 은하 빛만 */
  let WEB_G=null;function webGeo(){const Ok=LAW.k||0;if(WEB_G&&WEB_G.k===Ok)return WEB_G;WEB_G=shapeGeom(Ok<0?'closed':Ok>0?'open':'flat',Math.sqrt(Math.abs(Ok)));WEB_G.k=Ok;return WEB_G;}
  function webPt(x,y,k){const Re=webRe(),dx=x-CX,dy=y-CY,P=shapeP(webGeo(),Math.hypot(dx,dy)/Re,Math.atan2(dy,dx)),s=Re*k;return[CX+P[0]*s,CY+P[1]*s,P[2]*s];}
    /* 거미줄 지도: 구조가 자란 정도(D)가 달라질 때마다 작업자가 다시 만들고, 새 지도로 부드럽게 넘어감 */
  const WM={tr:null,cur:null,old:null},WFC=document.createElement('canvas'),WFX=WFC.getContext('2d'),FGC=document.createElement('canvas'),FGX=FGC.getContext('2d');
  function webTex(D){const tr=S.web;if(!tr)return null;if(WM.tr!==tr){WM.tr=tr;WM.cur=WM.old=null;}const c=WM.cur,N=GW.dead?256:W*DPR>1500?1024:640;
    if(!c||Math.abs(c.D-D)>0.035*Math.max(D,0.04)){const [wi,wf]=webAt(tr.Ds,D);webAsk(prN+(c?-200:900),tr,D,wi,wf,N,BOX,BOX/2,BOX/2,r=>{if(WM.tr!==tr)return;WM.old=WM.cur;const c0=gxCv(r.im,N),half=c=>{const n=c.width>>1,h=document.createElement('canvas');h.width=h.height=n;const x=h.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,n,n);return h;},c1=half(c0);WM.cur={M:[c0,c1,half(c1)],D,t:elapsed};});}
    return WM.cur;}
  const webPos=(x,y,k)=>{const w=webPt(x,y,k);return project(w[0],w[1],w[2],cam);};
  function drawWeb(t,o){o=o||{};const fr=framesAt(t);if(!fr)return;const A=fr.A,B=fr.B,q=fr.q,gf=A.gf,gi=A.gi,flat=webGeo().kind==='flat'||Math.abs(LAW.k||0)<0.004;
    const k=(o.k||kScale(t))*(o.shrink==null?1:o.shrink)*(1+(o.blow||0)*3),fadeA=(o.fade==null?1:o.fade)*(fr.pre?0.6:1),E=eraLook(t),xn=fr.pre||o.seed?1:B?lerp(A.xHI,B.xHI,q):A.xHI,D=Math.max(LAW.Q*(B?lerp(A.D,B.D,q):A.D),o.seed||0),T=webTex(D),n=Math.min(A.ng,20000);
    /* 1) 지도를 카메라 쪽으로 기울여 그림 */
    const fw=Math.min(1440,Math.round(W*DPR)),fk=fw/W,fh=Math.max(2,Math.round(H*fk));if(WFC.width!==fw||WFC.height!==fh){WFC.width=fw;WFC.height=fh;}
    WFX.setTransform(1,0,0,1,0,0);WFX.globalCompositeOperation='source-over';WFX.globalAlpha=1;WFX.fillStyle='#000';WFX.fillRect(0,0,fw,fh);
    if(T){const mx=WM.old?sstep(0,0.45,elapsed-T.t):1;if(mx>=1)WM.old=null;if(flat){webPlane(T,mx,k,fk,fw,fh);discMask(WFX,fk);}else webMesh(T,k,fk);}
    const heat=o.heat||0,cold=E.dead,dk=1-E.lit;
    /* 시대의 빛깔 */
    const tint=heat>0?[255,Math.round(lerp(215,150,sstep(0,0.6,heat))),Math.round(lerp(235,90,sstep(0,0.6,heat)))]:[Math.round(lerp(255,235,dk)),Math.round(lerp(lerp(255,170,dk),150,E.old)),Math.round(lerp(lerp(255,150,dk),120,E.old))];
    WFX.setTransform(1,0,0,1,0,0);WFX.globalAlpha=1;WFX.globalCompositeOperation='multiply';WFX.fillStyle='rgb('+tint+')';WFX.fillRect(0,0,fw,fh);
    C.globalCompositeOperation='lighter';C.imageSmoothingQuality='high';C.globalAlpha=Math.min(1,fadeA*(o.seed?o.vis:1)*(1-0.55*sstep(0.15,0.75,xn))*(0.62+0.38*Math.min(1,E.grow))*(1-0.8*cold)*(1-0.75*(o.blow||0)));C.drawImage(WFC,0,0,W,H);
    if(heat>0.3){C.globalAlpha=sstep(0.3,1,heat);C.drawImage(WFC,0,0,W,H);C.drawImage(WFC,0,0,W,H);}
    /* 2) 은하의 자리 */
    const mB=B?gmap(B):null;let big=[];plBegin(1440);
    for(let i=0;i<n;i++){const p=i*GF,fl=gi[i*4+1];if(fl&8)continue;let x=gf[p],y=gf[p+1];const g=A.gl[i];if(B){const j=mB.get(g);if(j!=null){x=lerp(x,B.gf[j*GF],q);y=lerp(y,B.gf[j*GF+1],q);}}
      if(o.blow){const a=hash((g&&g.id||i)*7)*TAU,r=o.blow*o.blow*140*hash(i*5);x+=Math.cos(a)*r;y+=Math.sin(a)*r;}
      if(!o.blow&&Math.hypot(x-CX,y-CY)>1.03*webRe())continue;const P=webPos(x,y,k);if(!P||P[0]<-160||P[0]>W+160||P[1]<-160||P[1]>H+160)continue;const Ms=gf[p+9],near=clamp(P[2]/3,0.6,1.5);if(!(fl&1)||!(Ms>0))continue;
      const l=clamp(0.10*Math.pow(Ms/1e9,0.36),0.03,3.2)*near*near*fadeA*(1-0.85*cold)*(1+7*E.young);let c=(fl&4)?[1,0.98,0.95]:(fl&2)?[1,0.78,0.52]:[0.66,0.80,1.1];if(E.young>0.5&&!(fl&4))c=[0.62,0.78,1.15];if(E.old>0.3)c=[1,lerp(c[1],0.45,E.old),lerp(c[2],0.24,E.old)];if(heat>0.2)c=[1,lerp(0.6,1,heat),lerp(0.35,1,heat)];
      plDot(P[0],P[1],c[0]*l,c[1]*l,c[2]*l);if(l>0.5)big.push([P[0],P[1],l,c]);}
    plEnd(1.7);C.globalCompositeOperation='lighter';big.sort((a,b)=>b[2]-a[2]);for(const g of big.slice(0,260))glow(g[3][2]>1?'blue':g[3][2]>0.8?'white':'warm',g[0],g[1],(1.6+3.4*Math.sqrt(g[2]))*Math.min(W,H)/800,0.42*Math.min(1,g[2]));
    /* 3) 중성 수소 안개: 은하가 몰린 곳부터 자외선이 이온화 거품을 만들어 안개를 걷어 냄 (본 화면과 같은 재이온화 지도) */
    if(xn>0.004&&!o.blow){const I=ionTile(xn,1,D,prN-50);if(I){const w=Math.min(960,Math.max(2,Math.round(W/2))),kk=w/W,h=Math.max(2,Math.round(H*kk)),al=Math.min(1,fadeA*(o.fog==null?1:o.fog));if(FGC.width!==w||FGC.height!==h){FGC.width=w;FGC.height=h;}
      FGX.setTransform(1,0,0,1,0,0);FGX.globalAlpha=1;FGX.globalCompositeOperation='copy';FGX.fillStyle='#000';FGX.fillRect(0,0,w,h);if(flat){webPlane(I,1,k,kk,w,h,FGX,[[0,1,I.dx/BOX,I.dy/BOX]]);discMask(FGX,kk);}else webMesh(I,k,kk,FGX);
      C.globalCompositeOperation='lighter';C.imageSmoothingQuality='high';C.globalAlpha=al;C.drawImage(FGC,0,0,W,H);}}
    C.globalAlpha=1;C.globalCompositeOperation='source-over';}
  /* 평탄한 우주: 화면의 가로줄마다 지도의 한 줄을 늘여 붙인 뒤, 둥근 판만 남김 (discMask) */
  const WLY=[[0,1,0,0],[7,0.30,0.37,0.21],[-7,0.30,0.71,0.63]]; /* 층마다 [높이, 밝기, 지도에서 어긋난 자리] */
  function webPlane(T,mx,k,fk,fw,fh,X,LY){X=X||WFX;const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch),fov=cam.fov,dist=cam.dist,cs=Math.cos(cam.yaw),sn=Math.sin(cam.yaw),U=BOX/SC*k,st=LY?1:2; /* U = 상자 한 변의 길이 */
    for(const [zr,al,ox,oy] of LY||(quality>0?WLY:WLY.slice(0,1))){const z0=zr*Math.min(1,k),X0=(CX-cam.tx)/SC+(ox-0.5)*U,Y0=(CY-cam.ty)/SC+(oy-0.5)*U,xr=cs*X0-sn*Y0,yr=sn*X0+cs*Y0,num=dist*sp-z0;if(num<=1)continue;X.globalCompositeOperation='lighter';
      const draw=(M,a)=>{const pt=M.map(c=>X.createPattern(c,'repeat'));for(let Y=0;Y<fh;Y+=st){const s=(H/2-(Y+st/2)/fk)/fov,den=s*cp-sp;if(den>-0.03)continue;const y1=(z0*cp+s*z0*sp-s*dist)/den,d=dist+y1*cp-z0*sp;if(d<5)continue;const fg=clamp(1.3-d/(dist*3),0,1);if(fg<=0)continue;
          const f=fov/d*fk,g=-den*den*fk*fov/num,l=f*U/M[0].width,lv=l<0.36?2:l<0.72?1:0,N=M[lv].width,m=f*U/N,n=g*U/N; /* f, g = 이 줄에서 가로와 세로의 배율 */
          pt[lv].setTransform({a:cs*m,b:sn*n,c:-sn*m,d:cs*n,e:fw/2+f*xr,f:Y+st/2+g*(yr-y1)});X.fillStyle=pt[lv];X.globalAlpha=a*al*fg;X.fillRect(0,Y,fw,st);}};
      if(WM.old&&mx<1)draw(WM.old.M,1-mx);draw(T.M,WM.old?mx:1);}}
  /* 휜 우주: 지도를 작은 세모로 나누어 곡면에 입힘 */
  function webMesh(T,k,fk,X){X=X||WFX;const cv=T.M[0],N=cv.width,Re=webRe(),nr=12,na=36,V=[];for(let i=0;i<=nr;i++){const r=[];for(let j=0;j<=na;j++){const a=j/na*TAU,x=CX+Math.cos(a)*Re*1.02*i/nr,y=CY+Math.sin(a)*Re*1.02*i/nr,P=webPos(x,y,k);r.push(P?[P[0]*fk,P[1]*fk,x/BOX*N,y/BOX*N,P[3]]:null);}V.push(r);}
    const tri=[];for(let i=0;i<nr;i++)for(let j=0;j<na;j++){const a=V[i][j],b=V[i+1][j],c=V[i+1][j+1],d=V[i][j+1];if(a&&b&&c)tri.push([a,b,c]);if(i&&a&&c&&d)tri.push([a,c,d]);}tri.sort((p,q)=>q[0][4]+q[1][4]+q[2][4]-p[0][4]-p[1][4]-p[2][4]);
    X.globalCompositeOperation='source-over';for(const [a,b,c] of tri){const mx=(a[0]+b[0]+c[0])/3,my=(a[1]+b[1]+c[1])/3,ux=b[2]-a[2],uy=b[3]-a[3],vx=c[2]-a[2],vy=c[3]-a[3],dt=ux*vy-vx*uy;if(Math.abs(dt)<1e-6)continue;const px=b[0]-a[0],py=b[1]-a[1],qx=c[0]-a[0],qy=c[1]-a[1],A=(px*vy-qx*uy)/dt,B=(qx*ux-px*vx)/dt,E=(py*vy-qy*uy)/dt,F=(qy*ux-py*vx)/dt;
      X.save();X.beginPath();for(const p of [a,b,c]){const dx=p[0]-mx,dy=p[1]-my,l=Math.hypot(dx,dy)||1;X.lineTo(p[0]+dx/l*0.9,p[1]+dy/l*0.9);}X.closePath();X.clip();X.transform(A,E,B,F,a[0]-A*a[2]-B*a[3],a[1]-E*a[2]-F*a[3]);X.drawImage(cv,0,0);X.restore();}}
  /* 둥근 판의 바깥쪽을 부드럽게 지움 */
  function discMask(X,fk){const Re=webRe();let mx=1,y0=1e9,y1=-1e9;for(let j=0;j<64;j++){const a=j/64*TAU,P=project(CX+Math.cos(a)*Re,CY+Math.sin(a)*Re,0,cam);if(!P)return;mx=Math.max(mx,Math.abs(P[0]-W/2));y0=Math.min(y0,P[1]);y1=Math.max(y1,P[1]);}
    const a=mx*fk,b=Math.max(1,(y1-y0)/2*fk),x=W/2*fk,y=(y0+y1)/2*fk;X.save();X.globalCompositeOperation='destination-in';X.globalAlpha=1;X.setTransform(a,0,0,b,x,y);const g=X.createRadialGradient(0,0,0,0,0,1.05);g.addColorStop(0,'#000');g.addColorStop(0.84,'#000');g.addColorStop(1,'rgba(0,0,0,0)');X.fillStyle=g;X.fillRect(-x/a-1,-y/b-1,W*fk/a+2,H*fk/b+2);X.globalCompositeOperation='destination-over';X.fillStyle='#000';X.fillRect(-x/a-1,-y/b-1,W*fk/a+2,H*fk/b+2);X.restore();} /* 바깥은 검게 채움: 비워 두면 뒤에 곱하는 색이 그대로 칠해짐 */

  /* ===== 입체 우주 거미줄 (vol.js, 결말을 처음 열 때 받음) =====
     본 화면의 지도를 위아래로 이어 붙인 3차원 중력 계산을 이 우주의 공간 모양(닫힌 = 구면 · 평탄 = 평면 · 열린 = 말안장)을 따라 휘게 하고, 바깥에서 통째로 바라봄.
     은하는 이번 우주에 기록된 은하를, 3차원 계산에서 제가 태어난 물질이 옮겨 간 자리에 찍음.
     계산이 아직이거나 WebGL2를 쓸 수 없으면 본 화면의 지도(2차원)를 같은 자리에서 본 모습으로 보여 줌 */
  const VW={V:null,job:null,ld:null,bad:false,up:{},vol:null,ms:0,n:0,last:null,t:0,fd:0.016,slow:0,fast:0};
  const volLoad=()=>typeof VOL!=='undefined'?Promise.resolve():VW.ld||(VW.ld=new Promise((ok,no)=>{const s=document.createElement('script');s.src='vol.js?v='+(window.UNI_VER||'');s.onload=()=>ok();s.onerror=()=>{s.remove();VW.ld=null;no();};document.head.appendChild(s);}));
  const wrB=d=>d-BOX*Math.round(d/BOX); /* 계산 상자는 이어져 있음 */
  const volGeo=()=>Math.abs(LAW.k||0)<0.004?{kind:'flat'}:webGeo(),volHalf=G=>G.kind==='closed'?Math.min(0.15,0.045+0.075/G.th):G.kind==='open'?0.15*(1-0.35*G.kv):0.15; /* 판의 반 두께 (영역의 반지름 = 1) */
  /* 장면들에 필요한 시대(성장 인자 D)를 골라 계산을 부탁함. R = 재이온화 무렵, P = 오늘날, E = 마지막 */
  function volPlan(){const I=S.webIn;if(!I)return null;const L=shots.filter(s=>s.sc==='dark'||s.sc==='web'||s.sc==='end'&&s.end!=='freeze');if(!L.length)return null;
    const sg=sigC(COS,LAW),s1=sg.at(Math.log10(2.2e14)),Dc=I.Dout[I.Dout.length-1],D1=I.Dout[I.iref],gD=t=>Math.min(LAW.Q*COS.DofT(t),Dc),re=L.find(s=>s.reion),pr=L.find(s=>s.sc==='web'&&!s.reion),en=L.find(s=>s.sc==='end');
    const DR=Math.max(I.Dout[0]*1.02,Math.min(D1,re?gD(Math.sqrt(re.t0*re.t1)):0.16*D1)),st=[{k:'R',D:DR,max:40,sm:re?sg.at(8.5):0}];if(![s1,DR,D1].every(v=>isFinite(v)&&v>0))return null;
    if(pr)st.push({k:'P',D:Math.max(DR,gD(pr.t0)),max:400});
    if(en){const D=gD(en.end==='crunch'?T_END*0.97:en.t0),b=st[st.length-1].D;if(!pr||D>b*1.12)st.push({k:'E',D:Math.max(D,b),max:400});}
    const gi=new Map(),gal=[];for(const s of L)for(const t of [s.t0,s.t1]){const f=framesAt(t);if(f)for(const g of f.A.gl)if(g&&g.wp!=null&&!gi.has(g)){gi.set(g,gal.length);gal.push(g.wp);}}
    const N=navigator.deviceMemory&&navigator.deviceMemory<=2||VW.V.max<384?128:192;return{gi,s1,o:{N,Nz:N/4,box:BOX,web:{tab:I.tab,seed:I.seed,Dout:I.Dout,iref:I.iref},seed:(S.seed^0x3C6EF372)|0,D0:Math.min(0.12/s1,DR*0.85),dD:0.075/s1,gal,st}};}
  function volStart(){if(VW.bad||typeof Worker==='undefined')return;volLoad().then(()=>{if(!running||sv||VW.job)return;if(!VW.V||VW.V.dead){VW.V=VOL.view();VW.up={};if(!VW.V){VW.bad=true;return;}}
      const P=volPlan();if(!P)return;const key=JSON.stringify([P.o.st,P.o.N,P.o.gal.length]);let R=S.vol;if(!R||R.key!==key)R=S.vol={key,gi:P.gi,s1:P.s1,o:P.o,m:{},n:{},done:false};if(VW.vol!==R){VW.vol=R;VW.up={};}
      if(R.done)return volFine(R);const job=VW.job=VOL.start(wsrc('physSrc'),P.o,m=>{if(VW.job!==job)return;if(m.k==='end'||m.k==='fail'){VW.job=null;R.done=true;if(m.k==='end')volFine(R);return;}if(m.g)volRel(m,R);R.m[m.k]=m;});},()=>{});}
  /* 이어서 한 칸 0.98 Mpc로 다시 계산 (약 370 MB를 쓰므로 기억 장치 8 GB 이상인 기기에서만). 만들어지는 대로 부드럽게 바꿔 끼움 */
  function volFine(R){const nv=navigator;if(R.fine||VW.bad||VW.job||!VW.V||VW.V.max<512||R.o.N<192||typeof WebAssembly==='undefined'||(nv.hardwareConcurrency||4)<4||(nv.deviceMemory?nv.deviceMemory<8:matchMedia('(pointer:coarse)').matches))return;
    const job=VW.job=VOL.start(wsrc('physSrc'),Object.assign({},R.o,{f:1}),m=>{if(VW.job!==job)return;if(m.k==='end'||m.k==='fail'){VW.job=null;R.fine=true;return;}volRel(m,R);R.n[m.k]=m;});}
  function volStop(){if(VW.job){VW.job.stop();VW.job=null;}if(VW.V){VW.V.free();VW.V=null;}VW.up={};VW.last=null;VW.vol=null;VW.xf=null;VW.sl=0;}
  /* 은하의 자리를 화면 한가운데에서 잰 값으로. 가운데 = 본 화면의 가운데에 있던 물질이 3차원 계산에서 옮겨 간 자리 */
  function volRel(m,R){const w=S.web,g=m.g,n=g.length/3;let ox=BOX/2,oy=BOX/2;if(w){const [i,f]=webAt(w.Ds,m.D);ox=w.ox[i]+wrB(w.ox[i+1]-w.ox[i])*f;oy=w.oy[i]+wrB(w.oy[i+1]-w.oy[i])*f;
      const dx=[],dy=[];for(const [G,j] of R.gi){if(!G.px)continue;const x=G.px[i]+(G.px[i+1]-G.px[i])*f-CX,y=G.py[i]+(G.py[i+1]-G.py[i])*f-CY;if(x*x+y*y<1600){dx.push(wrB(g[j*3]-ox-x));dy.push(wrB(g[j*3+1]-oy-y));}}
      if(dx.length>4){const md=a=>{a.sort((p,q)=>p-q);return a[a.length>>1];};ox+=md(dx);oy+=md(dy);}}
    m.cx=ox;m.cy=oy;for(let j=0;j<n;j++){g[j*3]=wrB(g[j*3]-ox);g[j*3+1]=wrB(g[j*3+1]-oy);}}
  /* 만들어진 덩어리를 한 화면에 하나씩 그래픽 메모리로 옮김 */
  function volTick(){const V=VW.V,R=VW.vol;if(!V||!R||VW.bad)return;if(V.dead){VW.V=VOL.view();VW.up={};VW.xf=null;VW.sl=0;if(!VW.V)VW.bad=true;return;}
    for(const k of ['L','R','Q','P','E']){const m=R.m[k];if(m&&!VW.up[k]){if(m.f){const i=VW.sl||0;if(!V.slab(k,m.d,m.n,m.nz,i)){VW.sl=i+1;return;}VW.sl=0;}else V.put(k,m.d,m.n,m.nz);if(m.x)V.put(k+'x',m.x,m.n>>2,m.nz>>2);VW.up[k]=1;if(k==='R'&&!VW.ms)volProbe();return;}}
    if(VW.xf){if(performance.now()-VW.xf.t<1500)return;V.ren('O');V.ren('Ox');VW.xf=null;}
    for(const k of ['R','P','E']){const m=R.n[k];if(!m)continue;const i=VW.sl||0;if(!V.slab('N',m.d,m.n,m.nz,i)){VW.sl=i+1;return;}VW.sl=0;V.put('Nx',m.x,m.n>>2,m.nz>>2);V.ren(k,'O');V.ren(k+'x','Ox');V.ren('N',k);V.ren('Nx',k+'x');VW.xf={k,t:performance.now(),m:R.m[k]};R.m[k]=m;delete R.n[k];return;}}
  const volHas=(...a)=>!VW.bad&&!!VW.V&&!VW.V.dead&&!!VW.vol&&a.every(k=>!k||VW.up[k]);
  /* 이 기기에서 백만 점을 그리는 데 걸리는 시간(ms)을 재서 해상도를 고름 */
  function volProbe(){const V3=volCam({dur:6},0.6,0),o={A:'R',F:[VOL.LOOK.now],lk:'probe',bri:1,op:0.2};let t=0;for(let i=0;i<2;i++){const t0=performance.now();volImg(V3,o,0.06);VW.V.wait();t=performance.now()-t0;}VW.ms=clamp((t-0.5)/0.06,8,4000);if(VW.ms>2500)VW.bad=true;}
  /* 카메라: 모양 전체(두께까지)가 시계와 단추를 뺀 빈 자리에 다 들어오도록 거리와 자리를 맞춤 */
  function volRect(){const c=$('aCap').getBoundingClientRect(),ok=c.width>20,ct=ok?c.top:H*0.66,cr=ok?c.right:W*0.5;if(H>W*1.1)return[W*0.04,Math.max(92,H*0.12),W*0.96,Math.max(H*0.5,Math.min(H*0.66,ct-8)),0,H];const bar=Math.max(0,(H-W/2.2)/2);return[Math.min(cr*0.7,W*0.27),Math.max(bar+H*0.015,Math.min(94,H*0.16)),W*0.975,H-Math.min(136,H*0.28),cr,ct];}
  function volP(G,rho,phi,h){const c=Math.cos(phi),s=Math.sin(phi);if(G.kind==='closed'){const a=rho*G.th,r=G.R+h,k=G.sc;return[k*r*Math.sin(a)*c,k*r*Math.sin(a)*s,k*(r*Math.cos(a)-G.R*G.zc)];}
    if(G.kind==='open'){const k=G.sc,x=rho*c,y=rho*s,q=h/Math.sqrt(1+G.kv*G.kv*rho*rho);return[k*(x-G.kv*x*q),k*(y+G.kv*y*q),k*((x*x-y*y)*G.kv*0.5+q)];}return[rho*c,rho*s,h];}
  function volCam(sh,yaw,z){const G=volGeo(),port=H>W*1.1,ky=W+'|'+H+'|'+(LAW.k||0);let F=sh._vf;
    if(!F||F.ky!==ky){const el=G.kind==='flat'?(port?0.80:0.55):G.kind==='open'?(port?0.54:0.44):lerp(port?0.50:0.42,0.70,sstep(1.5,2.4,G.th)),ce=Math.cos(el),se=Math.sin(el),hh=volHalf(G)*0.85,dist=4.5,rc=volRect();let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
      for(let i=0;i<=6;i++){const a=yaw+sh.dur*0.06*i/6,c=Math.cos(a),s=Math.sin(a);const nr=G.kind==='closed'?12:4;for(let r=1;r<=nr;r++)for(let j=0;j<40;j++)for(const h of [-hh,hh]){const p=volP(G,r/nr,j/40*TAU,h),b=p[0]*s+p[1]*c,d=dist+b*ce-p[2]*se,x=(p[0]*c-p[1]*s)/d,y=-(b*se+p[2]*ce)/d;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
      const f=Math.min((rc[2]-rc[0])/(x1-x0),(rc[3]-rc[1])/(y1-y0)),hw=f*(x1-x0)/2,hv=f*(y1-y0)/2;let mx=(rc[0]+rc[2])/2,my=(rc[1]+rc[3])/2;
      if(!port){mx=Math.min(rc[2]-hw,Math.max(mx,rc[4]+16+hw));if(mx-hw<rc[4]-10)my=Math.max(rc[1]+hv,Math.min(my,rc[5]-10-hv));} /* 남는 자리가 있으면 설명 카드를 피해 오른쪽이나 위로 */
      F=sh._vf={ky,el,dist,f,mx,my,ux:(x0+x1)/2,uy:(y0+y1)/2,w:(x1-x0)/2*1.10,h:(y1-y0)/2*1.12};}
    const f=F.f*Math.exp(z||0),V={yaw,el:F.el,cy:Math.cos(yaw),sy:Math.sin(yaw),ce:Math.cos(F.el),se:Math.sin(F.el),dist:F.dist,f,ox:F.mx-f*F.ux,oy:F.my-f*F.uy};
    V.R=[Math.max(0,F.mx-F.w*f),Math.max(0,F.my-F.h*f),Math.min(W,F.mx+F.w*f),Math.min(H,F.my+F.h*f)];return V;}
  /* 덩어리를 그림으로. px = 그릴 점의 수 (백만). 결과는 VW.V.cv의 왼쪽 아래 귀퉁이 */
  function volImg(V3,o,px){const V=VW.V,G=volGeo(),m=VW.vol.m,xf=VW.xf&&VW.xf.k===o.A&&!o.B&&VW.xf.m;if(xf)o=Object.assign({},o,{A:'O',B:o.A,mix:sstep(0,1,(performance.now()-VW.xf.t)/1200),conB:o.con});const a=xf||m[o.A],b=o.B&&m[o.B],Re=webRe(),R=V3.R,rw=Math.max(2,R[2]-R[0]),rh=Math.max(2,R[3]-R[1]),s=Math.min(Math.min(1.5,devicePixelRatio||1),Math.sqrt(px*1e6/(rw*rh))),w=Math.max(2,Math.round(rw*s)),h=Math.max(2,Math.round(rh*s)),cv=V.cv;
    if(cv.width<w||cv.height<h||cv.width>w*2||cv.height>h*2){cv.width=Math.ceil(w*1.12);cv.height=Math.ceil(h*1.12);}V.lut(o.lk,[o.F[0],o.F[1]||o.F[0],o.F[2]||o.F[0]]);
    const f=o.mix||0,c=a.cx!=null?a:b&&b.cx!=null?b:m.R||a,d=b&&b.cx!=null?b:c,cx=c.cx+wrB(d.cx-c.cx)*f,cy=c.cy+wrB(d.cy-c.cy)*f,sc=G.sc||1,vx=BOX/(m.R.n)/Re*sc*(VW.ms>250?1.45:1);
    const ok=V.draw({w,h,A:o.A,B:o.B,Q:'Q',X:a.x?o.A+'x':'Rx',Y:b?o.B+'x':null,uR:[(V3.ox-R[0])*s,(R[3]-V3.oy)*s,V3.f*s,V3.dist],uC:[V3.cy,V3.sy,V3.ce,V3.se],uG:[G.th||G.kv||0,sc,(G.R||0)*(G.zc||0)*sc,(G.R||0)*sc],uH:[volHalf(G),o.edge||0.92,o.rag==null?0.12:o.rag,G.kind==='flat'?0:G.kind==='closed'?1:2],
      uO:[cx/BOX,cy/BOX,Re/BOX,4*Re/BOX],uM:[f,o.bri,o.op,o.th||0],uI:[o.fog||0,o.rim||0,o.dim==null?0.35:o.dim,o.A==='P'||o.A==='E'?0.218:0.317],uS:[vx*1.3,vx*3.4,(VW.n*0.618034)%1,o.con==null?1:o.con],uJ:[o.conB==null?1:o.conB,0,0,0]});return ok?{w,h,R}:null;}
  /* 가장자리 선: 이 우주의 모양이 눈에 들어오게 아주 옅게 */
  function volRim(V3,a){const G=volGeo(),fr=new Path2D(),bk=new Path2D(),pts=[],col=G.kind==='closed'?'255,196,160':G.kind==='open'?'190,175,255':'150,195,255';C.globalCompositeOperation='lighter';
    if(G.kind==='closed'&&G.th>2.6)return;for(let j=0;j<=120;j++)pts.push(volP(G,1,j/120*TAU,0));shPath(G,V3,pts,fr,bk);C.globalAlpha=1;C.lineWidth=1.2;C.strokeStyle='rgba('+col+','+0.14*a+')';C.stroke(fr);C.strokeStyle='rgba('+col+','+0.06*a+')';C.stroke(bk);}
  /* 은하: 기록된 은하를 제 물질이 있는 자리에 별빛의 세기대로 */
  function volGals(V3,t,D,o,al){const fr=framesAt(t);if(!fr||fr.pre)return;const A=fr.A,B=fr.B,q=fr.q,gf=A.gf,gi=A.gi,G=volGeo(),hh=volHalf(G)*0.92,Re=webRe(),R=VW.vol,E=eraLook(t),heat=o.heat||0,mB=B?gmap(B):null,big=[],n=Math.min(A.ng,20000),sz=Math.min(W,H)/800,near=V3.dist-1;
    const L=['R','P','E'].map(k=>R&&R.m[k]).filter(Boolean);let a=L[0]||null,b=null,f=0;for(let i=1;i<L.length;i++)if(D>L[i-1].D){a=L[i-1];b=L[i];f=clamp((D-a.D)/Math.max(b.D-a.D,1e-9),0,1);}
    plBegin(1440);for(let i=0;i<n;i++){const p=i*GF,fl=gi[i*4+1],Ms=gf[p+9];if(fl&8||!(fl&1)||!(Ms>0))continue;const g=A.gl[i],j=a?R.gi.get(g):null;let x,y,z=0;
      if(j!=null){x=a.g[j*3];y=a.g[j*3+1];z=a.g[j*3+2];if(b){x+=wrB(b.g[j*3]-x)*f;y+=wrB(b.g[j*3+1]-y)*f;z+=(b.g[j*3+2]-z)*f;}}else{x=gf[p]-CX;y=gf[p+1]-CY;if(B){const k=mB.get(g);if(k!=null){x=lerp(x,B.gf[k*GF]-CX,q);y=lerp(y,B.gf[k*GF+1]-CY,q);}}}
      if(o.blow){const w=hash((g&&g.id||i)*7)*TAU,r=o.blow*o.blow*140*hash(i*5);x+=Math.cos(w)*r;y+=Math.sin(w)*r;}
      const rho=Math.hypot(x,y)/Re;if(rho>1.03&&!o.blow)continue;const r=shRot(volP(G,rho,Math.atan2(y,x),clamp(z/Re,-hh,hh)),V3),P=shProj(r,V3);if(!P||P[0]<-9||P[0]>W+9||P[1]<-9||P[1]>H+9)continue;
      const l=clamp(0.17*Math.pow(Ms/1e9,0.36),0.05,2.6)*al*(1+5*E.young)*Math.exp(-0.55*(P[2]-near));let c=(fl&4)?[1,0.98,0.95]:(fl&2)?[1,0.78,0.52]:[0.66,0.80,1.1];if(E.young>0.5&&!(fl&4))c=[0.62,0.78,1.15];if(heat>0.2)c=[1,lerp(0.6,1,heat),lerp(0.35,1,heat)];
      plDot(P[0],P[1],c[0]*l,c[1]*l,c[2]*l);if(l>0.42)big.push([P[0],P[1],l,c]);}
    plEnd(1.7);C.globalCompositeOperation='lighter';big.sort((p,q)=>q[2]-p[2]);for(const g of big.slice(0,240))glow(g[3][2]>1?'blue':g[3][2]>0.8?'white':'warm',g[0],g[1],(1.4+2.8*Math.sqrt(g[2]))*sz,0.40*Math.min(1,g[2]));}
  /* 한 장면: 입체 거미줄 + 은하. 아직 계산 중이면 지도로 시작해, 준비되는 대로 부드럽게 넘어감 */
  const volYaw=()=>volGeo().kind==='open'?0.08:0.55; /* 열린 우주는 말안장이 잘 보이는 옆쪽에서 */
  function volScene(sh,t,dt,o){const fade=o.fade==null?1:o.fade,rdy=volHas(o.A,o.B,o.fog&&'Q')&&volHas('R'),now=performance.now(),rt=Math.min(0.05,(now-VW.t)/1000);VW.t=now;if(shotT<0.1||sh.va==null)sh.va=rdy?1:0;else sh.va=clamp(sh.va+rt*(rdy?1.4:-4),0,1);const V3=volCam(sh,volYaw()+shotT*0.06,o.z);
    const fr=framesAt(t),D=fr?LAW.Q*(fr.B?lerp(fr.A.D,fr.B.D,fr.q):fr.A.D):0,g=sh.va;
    if(g<1){const r0=webRe()/SC;cam={tx:CX,ty:CY,tz:0,dist:V3.dist*r0,yaw:V3.yaw,pitch:V3.el,fov:V3.f};C.save();C.translate(V3.ox-W/2,V3.oy-H/2);drawWeb(t,Object.assign({k:1},o.w2,{fade:fade*(1-g)}));C.restore();}
    let cam3=V3;if(g>0&&rdy){const bud=clamp(15/VW.ms,0.10,0.95),skip=Math.min(4,Math.ceil(VW.ms*bud/26)),L=VW.last;if(!L||L.sh!==sh||VW.n%skip===0||!L.im){const im=volImg(V3,o,bud);VW.last={sh,V3,im};}VW.n++;
      const l=VW.last;cam3=l.V3;if(l.im){const {w,h,R}=l.im,cv=VW.V.cv;C.globalCompositeOperation='lighter';C.imageSmoothingQuality='high';C.globalAlpha=fade*g;C.drawImage(cv,0,cv.height-h,w,h,R[0],R[1],R[2]-R[0],R[3]-R[1]);C.globalAlpha=1;}
      volRim(cam3,fade*g*(o.rimA==null?1:o.rimA));volGals(cam3,t,D,o,fade*g);
      /* 화면이 밀리면 그리는 점의 수를 줄이고, 여유가 있으면 늘림 */
      VW.fd=VW.fd*0.92+Math.min(0.25,dt||0.016)*0.08;if(VW.fd>0.044){if(++VW.slow>24){VW.ms=Math.min(4000,VW.ms*1.3);VW.slow=0;}VW.fast=0;}else if(VW.fd<0.021){if(++VW.fast>90){VW.ms=Math.max(8,VW.ms*0.85);VW.fast=0;}VW.slow=0;}}
    C.globalAlpha=1;C.globalCompositeOperation='source-over';}
  /* 물질이 훨씬 심하게 뭉친 우주(σ₈가 큼)에서는 대비를 조금 눌러, 거미줄이 하얗게 뭉개지지 않게 */
  const volCon=k=>{const R=VW.vol,m=R&&R.m[k];return m&&R.s1?clamp(Math.pow(0.85/Math.max(m.D*R.s1,1e-3),0.4),0.72,1.08):1;};
  const xhiAt=t=>{const f=framesAt(t);return!f||f.pre?1:f.B?lerp(f.A.xHI,f.B.xHI,f.q):f.A.xHI;};
  function webCrunch(sh,t,dt,s2,bg,T,fade){const h=clamp(Math.log(T/60)/Math.log(50),0,1),kh=Math.round(h*30)/30,hasP=VW.vol&&VW.vol.m.P,hasE=VW.vol&&VW.vol.m.E;let A=hasP?'P':'E',B=null,mix=0;if(hasP&&hasE){const D=Math.min(LAW.Q*COS.DofT(t),hasE.D);mix=clamp((D-hasP.D)/Math.max(hasE.D-hasP.D,1e-9),0,1);if(mix>0.98){A='E';mix=0;}else if(mix>0.02)B='E';else mix=0;}
    const F=typeof VOL==='undefined'?null:VOL.LOOK.hot(kh);volScene(sh,t,dt,{A,B,mix,con:volCon(A),conB:B?volCon(B):1,lk:'hot'+kh,F:[F],bri:2.6+1.2*h+2.5*bg,op:0.5,heat:h,fade,z:0.30*Math.log(s2),w2:{heat:clamp(0.25+0.6*bg,0,1)}});}
  function webRip(sh,t,dt,blow,fade){const A=VW.vol&&VW.vol.m.E?'E':'P';volScene(sh,t,dt,{A,con:volCon(A),lk:'now',F:[typeof VOL==='undefined'?null:VOL.LOOK.now],bri:3*(1-0.55*blow),op:0.4,blow,fade,z:1.25*blow,rimA:1-blow,w2:{blow}});}

  /* ===== 이 우주의 공간 모양: 공간 곡률 Ωk → 닫힌 우주(구면) · 평탄한 우주(평면) · 열린 우주(말안장) =====
     3차원 공간을 한 차원 줄여 2차원 면으로 그린 모습(고무판 비유). 보이는 조각의 반지름은 허블 반지름 c/H₀,
     곡률 반지름은 R = c/(H₀√|Ωk|) → 조각이 휘는 정도 κ = (c/H₀)/R = √|Ωk|. 닫힌 우주는 κ ≥ π이면 우주 전체가 한 구면에 다 들어옴.
     열린 우주의 쌍곡면은 3차원에 통째로 넣을 수 없어(힐베르트 정리) 가운데 곡률이 같은 말안장 z = (x² − y²)/2R로 그리고, 많이 휘면 높이를 tanh로 눌러 화면에 담음.
     면 위에는 이번 우주에서 실제로 기록된 은하 배치(공동 좌표)를 중심에서의 거리·방향을 지켜 얹는다(방위 등거리 사상). */
  const fmtGly=g=>!isFinite(g)?'∞':EN_FLAG?(g<1e4?(+g.toPrecision(3)).toLocaleString('en-US'):sci(g,3))+' billion ly':(g*10<1e5?Math.round(g*10).toLocaleString('ko-KR'):sci(g*10,3))+'억 광년';
  // 외접원 반지름 r0(곡률 반지름 단위)인 정삼각형의 내각 합(도): 구면·쌍곡 코사인 법칙 → cos A = cos a/(1+cos a), cosh 판은 cosh a/(1+cosh a)
  function triSum(kind,r0){if(kind==='flat'||r0<1e-6)return 180;let cA;
    if(kind==='closed'){const ca=Math.cos(r0)**2-0.5*Math.sin(r0)**2;cA=ca<=-0.999999?-1:ca/(1+ca);}
    else{const ch=Math.cosh(r0)**2+0.5*Math.sinh(r0)**2;cA=isFinite(ch)?ch/(1+ch):1;}
    return 3*Math.acos(clamp(cA,-1,1))*180/Math.PI;}
  function shapeFrame(tg){let F=null,b=Infinity; /* 장면 시각 tg에 가장 가까운, 은하가 있는 기록 화면. 없으면 은하가 가장 많던 화면 */
    for(const x of SNAP){if(!(x.nGal>0))continue;const d=Math.abs(Math.log(Math.max(x.t,1e-30)/tg));if(d<b){b=d;F=x;}}
    if(!F){let n=0;for(const x of SNAP)if((x.nGal||0)>n){n=x.nGal;F=x;}}return F||SNAP[SNAP.length-1]||null;}
  function shapeGeom(kind,kap){const G={kind};
    if(kind==='closed'){const th=Math.min(kap,Math.PI);G.th=th;if(th<1e-4){G.kind='flat';return G;}G.R=1/th;G.zc=(1+Math.cos(th))/2;G.sc=th<Math.PI/2?th/Math.sin(th):th;}
    else if(kind==='open'){const kv=Math.tanh(kap);G.kv=kv;G.sc=1/(1+0.25*kv);}
    return G;}
  function shapeXY(G,x,y){if(G.kind==='open'){const k=G.sc;return[k*x,k*y,k*(x*x-y*y)*G.kv*0.5];}return[x,y,0];}
  function shapeP(G,rho,phi){const c=Math.cos(phi),s=Math.sin(phi);
    if(G.kind==='closed'){const a=rho*G.th,r=G.R*Math.sin(a),k=G.sc;return[k*r*c,k*r*s,k*G.R*(Math.cos(a)-G.zc)];}
    return shapeXY(G,rho*c,rho*s);}
  const shRot=(p,V)=>[p[0]*V.cy-p[1]*V.sy,p[0]*V.sy+p[1]*V.cy,p[2]];
  function shProj(r,V){const d=V.dist+r[1]*V.ce-r[2]*V.se;if(d<0.2)return null;const f=V.f/d;return[V.ox+r[0]*f,V.oy-(r[1]*V.se+r[2]*V.ce)*f,d];}
  function shFace(G,r,V){if(G.kind!=='closed')return true;const cz=-G.sc*G.R*G.zc,nx=r[0],ny=r[1],nz=r[2]-cz;
    return nx*(0-r[0])+ny*(-V.dist*V.ce-r[1])+nz*(V.dist*V.se-r[2])>0;}
  function shapeData(sh){if(sh._sd)return sh._sd;const F=sh.F,out={g:[],feat:[]};sh._sd=out;if(!F)return out;
    const gf=F.gf,gi=F.gi,n=F.ng,d=[];for(let i=0;i<n;i++){if(gi[i*4+1]&8)continue;d.push(Math.hypot(gf[i*GF]-CX,gf[i*GF+1]-CY));}d.sort((a,b)=>a-b);
    const Re=Math.max(RAD*0.25,d[Math.floor(d.length*0.95)]||RAD),byI=new Map();let iBig=-1,iBH=-1;
    for(let i=0;i<n;i++){const o=i*GF,fl=gi[i*4+1];if(fl&8)continue;const dx=gf[o]-CX,dy=gf[o+1]-CY,rho=Math.hypot(dx,dy)/Re;if(rho>1.04)continue;const formed=fl&1,Ms=gf[o+9];
      const e={i,rho,phi:Math.atan2(dy,dx),formed,R:formed?clamp((Math.log10(Math.max(Ms,1))-7)*0.85,0.5,6):1.2,spr:(fl&4)?'white':(fl&2)?'warm':'blue',L:clamp(gf[o+20]||1,0.08,1)};out.g.push(e);byI.set(i,e);
      if(formed&&(iBig<0||Ms>gf[iBig*GF+9]))iBig=i;if(formed&&gf[o+10]>0&&(iBH<0||gf[o+10]>gf[iBH*GF+10]))iBH=i;}
    const gname=i=>{const g=F.gl[i];return g&&g.name||'';};
    const feat=(i,kind,title,detail,col)=>{const e=byI.get(i);if(!e||out.feat.length>=6)return;out.feat.push({e,kind,title,detail,col,v:0});};
    if(S.real&&S.mw){const i=F.gl.indexOf(S.mw);if(i>=0)feat(i,'home',XL('우리 은하','Milky Way'),XL('태양과 지구가 있는 은하','home of the Sun and Earth'),'125,211,252');}
    const civ=AL('civs').filter(c=>!c.human&&c.star&&c.star.g).sort((a,b)=>a.t0-b.t0)[0];
    if(civ){const i=F.gl.indexOf(civ.star.g);if(i>=0)feat(i,'civ',civ.name,XL('외계 문명의 고향 은하 · ','home galaxy of an alien civilization · ')+gname(i),'110,255,180');}
    if(iBig>=0)feat(iBig,'big',XL('가장 무거운 은하','Most massive galaxy'),gname(iBig)+XL(' · 별 ',' · stars ')+fmtMass(gf[iBig*GF+9]),'255,210,110');
    if(iBH>=0)feat(iBH,'smbh',XL('가장 무거운 블랙홀','Most massive black hole'),XL('초대질량 · ','supermassive · ')+fmtMass(gf[iBH*GF+10])+' · '+gname(iBH),'255,170,90');
    let sb=-1,sm=0,ls=-1,lm=0;for(let j=0;j<F.ns;j++){const k=F.sk[j]&3,gj=F.sg[j];if(gj<0||!byI.has(gj))continue;const s=F.sl[j];if(!s)continue;
      if(k===3){if(s.mrem>sm){sm=s.mrem;sb=j;}}else if(k===0){const Lj=F.sf[j*4+3];if(Lj>lm){lm=Lj;ls=j;}}}
    if(sb>=0)feat(F.sg[sb],'sbh',XL('항성 블랙홀','Stellar black hole'),F.sl[sb].name+' · '+fmtMass(sm),'255,150,120');
    if(ls>=0)feat(F.sg[ls],'star',XL('가장 밝은 별','Brightest star'),F.sl[ls].name+' · '+sci(lm,3)+' L☉','255,245,220');
    return out;}
  function shPath(G,V,pts,fr,bk){let prev=null,pf=true;for(const p of pts){const r=shRot(p,V),P=shProj(r,V),fc=shFace(G,r,V);if(prev&&P){const q=fc&&pf?fr:bk;q.moveTo(prev[0],prev[1]);q.lineTo(P[0],P[1]);}prev=P;pf=fc;}}
  function drawShape(sh,u){
    const port=H>W*1.1,bar=port?0:Math.max(0,(H-W/2.2)/2),vh=port?H*0.5:H-bar*2,mm=Math.min(W,vh),D=shapeData(sh),kap=sh.kap*ease(sstep(0.05,0.42,u)),G=shapeGeom(sh.kind,kap);
    const full=G.kind==='closed'&&G.th>2.2,el=full?0.36:G.kind==='closed'?0.44:G.kind==='open'?0.68:0.55;
    if(sh.yaw0==null){const f0=D.feat[0];sh.yaw0=(sh.kind==='open'?Math.PI/4:f0?-Math.PI/2-f0.e.phi:-Math.PI/2-0.5-Math.PI/3)-0.1*sh.dur*0.55;} /* 열린 우주는 말안장이 잘 보이는 대각선 방향에서 */
    const yaw=sh.yaw0+shotT*0.1,V={cy:Math.cos(yaw),sy:Math.sin(yaw),ce:Math.cos(el),se:Math.sin(el),dist:4.5,f:mm*(full?0.36:0.42)*4.5,ox:W/2+(W>mm*1.5?W*0.1:0),oy:port?H*0.43:H/2+(full?-mm*0.02:mm*0.01)};
    starfield(0.3,0.3);
    const col=sh.kind==='closed'?'255,170,120':sh.kind==='open'?'175,155,255':'140,200,255',ga=sstep(0,0.12,u);
    C.globalCompositeOperation='lighter';
    if(G.kind==='closed'&&G.th>1.2){const c=shProj(shRot([0,0,-G.sc*G.R*G.zc],V),V);if(c){const Rp=G.sc*G.R*V.f/c[2],g=C.createRadialGradient(c[0],c[1],Rp*0.2,c[0],c[1],Rp*1.05);
      g.addColorStop(0,'rgba('+col+',0.02)');g.addColorStop(0.85,'rgba('+col+','+(0.07*sstep(1.2,2.4,G.th))+')');g.addColorStop(1,'rgba('+col+',0)');C.fillStyle=g;C.beginPath();C.arc(c[0],c[1],Rp*1.05,0,TAU);C.fill();}}
    /* 격자: 동심원(중심에서 같은 거리) + 방사선(같은 방향) */
    const fr=new Path2D(),bk=new Path2D(),rim=new Path2D(),rimB=new Path2D();
    for(let k=1;k<=6;k++){const pts=[];for(let j=0;j<=96;j++)pts.push(shapeP(G,k/6,j/96*TAU));k===6?shPath(G,V,pts,rim,rimB):shPath(G,V,pts,fr,bk);}
    for(let j=0;j<24;j++){const pts=[];for(let k=0;k<=36;k++)pts.push(shapeP(G,k/36,j/24*TAU));shPath(G,V,pts,fr,bk);}
    C.lineWidth=1;C.strokeStyle='rgba('+col+','+0.07*ga+')';C.stroke(bk);C.strokeStyle='rgba('+col+','+0.1*ga+')';C.stroke(rimB);
    C.strokeStyle='rgba('+col+','+0.22*ga+')';C.stroke(fr);C.lineWidth=1.6;C.strokeStyle='rgba('+col+','+0.45*ga+')';C.stroke(rim);
    /* 은하: 이번 우주의 기록된 배치 */
    const gk=mm/720,showG=sstep(0.02,0.2,u);
    for(const e of D.g){const r=shRot(shapeP(G,e.rho,e.phi),V),P=shProj(r,V);if(!P)continue;const back=!shFace(G,r,V),dz=V.dist/P[2];
      if(!e.formed){glow('red',P[0],P[1],Math.min(8,3*dz*gk),0.05*showG*(back?0.3:1));continue;}
      glow(e.spr,P[0],P[1],Math.min(16,Math.max(0.8,e.R*1.15*dz*gk)),0.85*e.L*showG*(back?0.22:1));}
    /* 금색 정삼각형: 면의 곡률이 내각의 합을 바꿈 (닫힌 > 180° · 평탄 = 180° · 열린 < 180°) */
    const ta=sstep(0.42,0.56,u);let sum=180;
    C.globalAlpha=1; /* 은하 glow가 남긴 투명도 초기화 */
    if(ta>0){const r0=G.kind==='closed'?Math.min(0.62,1/G.th):0.62,vt=[0,1,2].map(i=>0.5+i*TAU/3),tf=new Path2D(),tb=new Path2D();
      for(let i=0;i<3;i++){const a=vt[i],b=vt[(i+1)%3],pts=[];
        for(let k=0;k<=40;k++){const s=k/40;
          if(G.kind==='closed'){const v=(ph)=>{const q=r0*G.th;return[Math.sin(q)*Math.cos(ph),Math.sin(q)*Math.sin(ph),Math.cos(q)];},A=v(a),B=v(b),w=Math.acos(clamp(A[0]*B[0]+A[1]*B[1]+A[2]*B[2],-1,1)),sw=Math.sin(w)||1e-9,
              ka=Math.sin((1-s)*w)/sw,kb=Math.sin(s*w)/sw,x=A[0]*ka+B[0]*kb,y=A[1]*ka+B[1]*kb,z=A[2]*ka+B[2]*kb,k2=G.sc*G.R;pts.push([k2*x,k2*y,k2*(z-G.zc)]);}
          else{const pull=G.kind==='open'?1-0.34*Math.tanh(G.kv*0.9)*4*s*(1-s):1,x=(r0*Math.cos(a)*(1-s)+r0*Math.cos(b)*s)*pull,y=(r0*Math.sin(a)*(1-s)+r0*Math.sin(b)*s)*pull;pts.push(shapeXY(G,x,y));}}
        shPath(G,V,pts,tf,tb);}
      C.lineCap='round';C.lineWidth=4;C.strokeStyle='rgba(255,200,90,'+0.12*ta+')';C.stroke(tf);C.lineWidth=1.8;C.strokeStyle='rgba(255,215,120,'+0.9*ta+')';C.stroke(tf);C.lineWidth=1.2;C.strokeStyle='rgba(255,215,120,'+0.3*ta+')';C.stroke(tb);C.lineCap='butt';
      sum=triSum(G.kind,r0*(G.kind==='closed'?G.th:kap));
      const c0=shProj(shRot(shapeP(G,0,0),V),V);if(c0){const fs=Math.max(11,Math.round(mm*0.02));C.globalCompositeOperation='source-over';C.font='600 '+fs+'px "IBM Plex Sans KR",system-ui,sans-serif';C.textAlign='center';
        const tx=XL('내각의 합 ','angle sum ')+sum.toFixed(1)+'°';C.globalAlpha=ta;C.lineWidth=3;C.strokeStyle='rgba(0,0,0,0.8)';C.strokeText(tx,c0[0],c0[1]+fs*0.35);C.fillStyle='#ffd77a';C.fillText(tx,c0[0],c0[1]+fs*0.35);C.globalAlpha=1;C.globalCompositeOperation='lighter';}}
    /* 보이는 조각의 가장자리 = 허블 반지름 */
    if(!full){const pc=-Math.PI/2-yaw,P=shProj(shRot(shapeP(G,1,pc),V),V);if(P){const fs=Math.max(10,Math.round(mm*0.017));C.globalCompositeOperation='source-over';C.font='500 '+fs+'px "IBM Plex Sans KR",system-ui,sans-serif';C.textAlign='center';C.globalAlpha=0.75*sstep(0.3,0.45,u);C.fillStyle='rgb('+col+')';C.fillText(XL('허블 반지름 c/H₀','Hubble radius c/H₀'),P[0],P[1]+fs*1.5);C.globalAlpha=1;C.globalCompositeOperation='lighter';}}
    /* 표본 천체: 표시 + 이름표 */
    const la=sstep(0.3,0.46,u),L=[],off=mm*0.03;
    for(const f of D.feat){const r=shRot(shapeP(G,f.e.rho,f.e.phi),V),P=shProj(r,V);if(!P)continue;const vis=shFace(G,r,V);f.v+=((vis?1:0)-f.v)*0.12;const a=la*f.v;if(a<0.02)continue;
      let x=P[0],y=P[1];const k=f.kind;
      if(k==='sbh'||k==='star'){const nx=x+(k==='sbh'?off:-off),ny=y-off*0.8;C.globalAlpha=0.5*a;C.strokeStyle='rgba('+f.col+',1)';C.lineWidth=1;C.beginPath();C.moveTo(x,y);C.lineTo(nx,ny);C.stroke();x=nx;y=ny;}
      if(k==='smbh'||k==='sbh'){C.globalAlpha=a;const rs=Math.max(2,mm*(k==='smbh'?0.007:0.0045));drawBH(x,y,rs,elapsed,{disk:k==='smbh'?0.85:0.45});C.globalCompositeOperation='lighter';}
      else if(k==='star'){glow('white',x,y,mm*0.014,0.9*a);glow('hot',x,y,mm*0.005,a);spikes(x,y,mm*0.03,0.45*a);}
      else{glow(k==='home'?'blue':k==='civ'?'green':'gold',x,y,mm*0.02,0.5*a);C.globalAlpha=0.8*a;C.strokeStyle='rgba('+f.col+',1)';C.lineWidth=1.3;C.beginPath();C.arc(x,y,mm*0.016,0,TAU);C.stroke();}
      L.push({x,y,f,a});}
    C.globalAlpha=1;
    if(L.length){const fs=Math.max(11,Math.round(mm*0.019)),fs2=Math.max(10,Math.round(fs*0.82)),gap=fs*2.7,top=bar+fs*1.6,bot=H-bar-fs*3.2;
      if(W<640){const arr=L.slice().sort((a,b)=>a.x-b.x);let ly=H*0.13;for(const l of arr){const lx=12;
          C.globalCompositeOperation='source-over';C.textAlign='left';C.font='600 '+fs+'px "IBM Plex Sans KR",system-ui,sans-serif';const tw=C.measureText(l.f.title).width;
          C.globalAlpha=0.5*l.a;C.strokeStyle='rgba('+l.f.col+',1)';C.lineWidth=1;C.beginPath();C.moveTo(lx+tw+6,ly-fs*0.35);C.lineTo(l.x,l.y-mm*0.015);C.stroke();
          C.lineWidth=3;C.strokeStyle='rgba(0,0,0,0.85)';C.globalAlpha=l.a;C.strokeText(l.f.title,lx,ly);C.fillStyle='rgb('+l.f.col+')';C.fillText(l.f.title,lx,ly);
          C.font='400 '+fs2+'px "IBM Plex Sans KR",system-ui,sans-serif';C.globalAlpha=0.85*l.a;C.strokeText(l.f.detail,lx,ly+fs2*1.3);C.fillStyle='#d8dee9';C.fillText(l.f.detail,lx,ly+fs2*1.3);ly+=gap;}}
      else for(const sd of[-1,1]){const arr=L.filter(l=>(l.x<V.ox?-1:1)===sd).sort((a,b)=>a.y-b.y);let last=-1e9;for(const l of arr){l.ly=Math.max(l.y-fs*0.3,last+gap,top);last=l.ly;}
        const b2=sd<0&&V.ox>W/2?Math.min(bot,H*0.56):bot; /* 넓은 화면: 왼쪽 아래 자막 상자를 피함 */
        let over=arr.length?arr[arr.length-1].ly-b2:0;for(let i=arr.length-1;i>=0&&over>0;i--){arr[i].ly-=over;if(i>0)over=arr[i-1].ly-(arr[i].ly-gap);}
        for(const l of arr){const lx=sd>0?Math.min(W-12,Math.max(l.x+mm*0.07,V.ox+mm*0.36)):Math.max(12,Math.min(l.x-mm*0.07,V.ox-mm*0.36));
          C.globalCompositeOperation='source-over';C.globalAlpha=0.55*l.a;C.strokeStyle='rgba('+l.f.col+',1)';C.lineWidth=1;C.beginPath();C.moveTo(l.x+sd*mm*0.017,l.y);C.lineTo(lx-sd*6,l.ly-fs*0.35);C.lineTo(lx-sd*2,l.ly-fs*0.35);C.stroke();
          C.textAlign=sd>0?'left':'right';C.lineWidth=3;C.strokeStyle='rgba(0,0,0,0.85)';
          C.font='600 '+fs+'px "IBM Plex Sans KR",system-ui,sans-serif';C.globalAlpha=l.a;C.strokeText(l.f.title,lx,l.ly);C.fillStyle='rgb('+l.f.col+')';C.fillText(l.f.title,lx,l.ly);
          C.font='400 '+fs2+'px "IBM Plex Sans KR",system-ui,sans-serif';C.globalAlpha=0.85*l.a;C.strokeText(l.f.detail,lx,l.ly+fs2*1.3);C.fillStyle='#d8dee9';C.fillText(l.f.detail,lx,l.ly+fs2*1.3);}}
      C.globalAlpha=1;}
    C.globalCompositeOperation='source-over';C.globalAlpha=1;}

  /* ===== 장면 목록 ===== */
  const find=f=>S.log.find(f),byTitle=t=>find(e=>e.title===t),cosT=t=>{const tl=t.toLowerCase(),c=(S.cosmic||[]).find(x=>x.title.toLowerCase().indexOf(tl)>=0);return c?c.t:null;};
  const short=d=>(d||'').split(' · ').slice(0,2).join(' · ');
  function buildShots(){
    const L=[],add=o=>{if(o&&o.t0!=null&&isFinite(o.t0)&&o.t0<=T_END)L.push(o);};
    const tRec=cosT(_t[2068])||3.7e-4,real=S.real,civs=AL('civs')||[],ko=n=>Math.round(n).toLocaleString('ko-KR');
    const Kof=c=>{try{return civPower(c,Math.min(T_END,c.tEnd||T_END)).K;}catch(e){return null;}};
    add({sc:'bang',t0:0,t1:1e-43,dur:6,title:_t[2698],sub:_t[2699]});
    add({sc:'plasma',t0:1e-43,t1:tRec*0.5,dur:8,title:_t[2700],sub:'',caps:(S.cosmic||[]).filter(c=>c.t>0&&c.t<tRec*0.5).map(c=>c.title+(c.detail?' — '+short(c.detail):''))});
    add({sc:'cmb',t0:tRec*0.7,t1:tRec*2,dur:6.5,title:_t[2701],sub:_t[2702]});
    const fs=byTitle(_t[258]),fsn=byTitle(_t[155]);
    add({sc:'dark',t0:tRec*2,t1:fs?fs.t*0.9:0.1,dur:5,title:_t[1188],sub:_t[2703]+XL(' · 실제 밀도 차이는 몇 %쯤이라 잘 보이게 키워 그림',' · real density contrasts are only a few percent, enlarged here to be seen')});
    if(fs)add({sc:'star',t0:fs.t,t1:fsn?fsn.t:fs.t*1.02,dur:7,col:'200,215,255',R:0.24,sn:!!fsn,title:_t[2704],sub:short(fs.detail)+_t[2705]+(fsn?_t[2706]:'')});
    const fg=byTitle(_t[247]);
    if(fg)add({sc:'galaxy',t0:fg.t,t1:fg.t*1.3,dur:6,gtype:'irregular',gkey:'first',title:_t[247],sub:(short(fg.detail)?short(fg.detail)+' · ':'')+_t[2707]});
    const qso=byTitle(_t[292]);
    if(qso)add({sc:'bh',t0:qso.t,t1:qso.t*1.1,dur:6.5,jet:1,title:_t[292],sub:(short(qso.detail)?short(qso.detail)+' · ':'')+_t[2708]});
    const re=byTitle(_t[969]);
    if(re)add({sc:'web',t0:re.t*0.5,t1:re.t,dur:6,reion:1,title:_t[1222],sub:_t[2709]});
    const noon=byTitle(_t[906]);
// (하이라이트에서 제외)     if(noon)add({sc:'web',t0:noon.t*0.6,t1:noon.t*1.3,dur:6,title:'우주 별 형성률 정점 (z ≈ 2)',sub:'우주 평균 별 형성률 밀도 ~0.1 M☉/yr/Mpc³ (Madau & Dickinson 2014) · 이후 지수적으로 감소'});
// (하이라이트에서 제외)     if(pisn)add({sc:'star',t0:pisn.t*0.995,t1:pisn.t,dur:6,col:'255,235,215',R:0.3,sn:true,pisn:true,title:'쌍불안정성 초신성',sub:short(pisn.detail)+' · 헬륨 핵 ~65–130 M☉에서 γ → e⁺e⁻ 쌍생성으로 압력 감소 → 열핵 폭주, 잔해 없음 · 방출 ⁵⁶Ni 최대 수십 M☉'});
    const grb=find(e=>e.title&&e.title.indexOf(_t[2710])>=0&&e.wx!=null);
    if(grb)add({sc:'grb',t0:grb.t*0.999,t1:grb.t,dur:5.5,title:_t[2711],sub:short(grb.detail)+_t[2712]});
    const big=allRec().gal&&allRec().gal.name,mg=S.log.filter(e=>e.cat==='merge'&&e.wx!=null),maj=mg.filter(e=>e.pri>=4&&_rx[32].test(e.detail||''));
    const m1=maj.filter(e=>big&&(e.detail||'').indexOf(big)>=0).pop()||maj[Math.floor(maj.length*0.5)]||mg[Math.floor(mg.length*0.4)];
    if(m1)add({sc:'merger',t0:m1.t*0.97,t1:m1.t*1.05,dur:8,title:_t[315],sub:short(m1.detail)+_t[2713]});
    const wdm=find(e=>e.title===_t[189]&&_rx[33].test(e.detail||''))||find(e=>e.title===_t[201]);
    if(wdm)add({sc:'wdmerge',t0:wdm.t*0.9999,t1:wdm.t,dur:8,title:wdm.title===_t[201]?_t[201]:_t[2714],sub:short(wdm.detail)+_t[2715]});
    const kn=find(e=>e.title&&e.title.indexOf(_t[2716])>=0);
    if(kn)add({sc:'kilonova',t0:kn.t*0.9999,t1:kn.t,dur:7,title:_t[202],sub:short(kn.detail)+_t[2717]});
    const sb=find(e=>e.title===_t[319]&&e.t>1);
    if(sb)add({sc:'bhmerge',t0:sb.t*0.999,t1:sb.t,dur:7,title:_t[2718],sub:short(sb.detail)+_t[2719]+(allRec().bh.v?_t[2720]+fmtMass(allRec().bh.v):'')});
    const sun=S.famous&&S.famous.sun,sunB=byTitle(_t[363]);
    if(real&&sun&&sunB){add({sc:'sunbirth',t0:sun.tb,t1:sun.tb+0.01,dur:6.5,title:_t[2721],sub:_t[2722]});
      add({sc:'earth',t0:sun.tb+0.01,t1:Math.min(T_END,T0||13.8),dur:9,title:_t[392],sub:'',caps:[_t[2723],_t[2724],_t[2725],_t[2726],_t[2727],_t[2728]]});}
    const hum=civs.find(c=>c.human);
    if(hum){const K=Kof(hum);add({sc:'civ',t0:hum.t0,t1:Math.min(T_END,hum.t0+0.00002),dur:6.5,civ:hum,earth:true,title:_t[2729],sub:_t[2730]+(hum.dead?_t[2731]+fmtYears((hum.tEnd-hum.t0)*1e9):'')+(K!=null&&hum.dead?_t[2732]+K.toFixed(2):'')});}
    const others=civs.filter(c=>!c.human).sort((a,b)=>a.t0-b.t0);
    if(others.length){const fc=others[0],K=Kof(fc);add({sc:'civ',t0:fc.t0,t1:fc.t0*1.01,dur:6.5,civ:fc,title:_t[2733]+fc.name,sub:fc.species.name+_t[2734]+fc.planet.name+' ('+fc.g0name+')'+(K!=null?_t[2735]+K.toFixed(2):'')});}
    const k2=civs.filter(c=>c.tSpace!=null&&c.tSpace!==Infinity&&c.tSpace<=T_END).sort((a,b)=>a.tSpace-b.tSpace)[0];
    if(k2)add({sc:'dyson',t0:k2.tSpace,t1:Math.min(T_END,k2.tSpace*1.01+1e-4),dur:7,civ:k2,title:_t[2736],sub:k2.name+_t[2737]});
    const wide=others.filter(c=>c.colonies&&c.colonies.length).sort((a,b)=>(b.colonies.length)-(a.colonies.length))[0];
    if(wide){const K=Kof(wide);add({sc:'galciv',t0:wide.t0,t1:Math.min(T_END,wide.tEnd||T_END),dur:7,civ:wide,title:_t[2738]+wide.name,sub:wide.species.name+_t[2739]+wide.colonies.length+_t[2740]+(K!=null?_t[1863]+K.toFixed(2):'')+_t[2741]});}
    const war=find(e=>e.cat==='civ'&&e.contact&&_rx[34].test(e.title||''));
    if(war)add({sc:'war',t0:war.t,t1:war.t*1.0001,dur:6,civ:war.contact[0],civ2:war.contact[1],title:_t[2742],sub:short(war.detail)});
    if(T0&&T_END>T0*1.02){const f=SNAP.find(x=>x.t>=T0)||SNAP[SNAP.length-1]||{};add({sc:'web',t0:T0,t1:T0*1.05,dur:6,title:_t[912],sub:'H₀ = '+(COS.HofT(T0)*977.8).toFixed(1)+' km/s/Mpc · Ωm = '+COS.Om.toFixed(3)+', ΩΛ = '+COS.OL.toFixed(3)+_t[2743]+ko(f.nGal||0)+_t[1161]+XL(' · 화면에 담은 지름 약 ',' · about ')+fmtGly(2*webRe()*3.26156e-3)+XL('',' across')});}
    { /* 이 우주의 공간 모양 (공간 곡률 Ωk) */
      const tP=Math.min(tRec*2*0.9999,T_END*0.5),F=shapeFrame(T0&&T0<=T_END?T0:T_END),Ok=LAW.k||0,kind=Ok<0?'closed':Ok>0?'open':'flat',kap=Math.sqrt(Math.abs(Ok)),Rg=kap>0?1/(H0*kap):Infinity;
      const sum=triSum(kind,kind==='closed'?Math.min(0.62*kap,1):0.62*kap),nm=kind==='closed'?XL('닫힌 우주','closed universe'):kind==='open'?XL('열린 우주','open universe'):XL('평탄한 우주','flat universe');
      const caps=[XL('3차원 공간을 한 차원 줄여 2차원 면으로 그린 모습 · 면 위의 빛은 이번 우주에 실제로 기록된 은하 배치','Space drawn with one dimension removed, as a 2D sheet · the lights are the galaxy layout actually recorded in this run'),
        kind==='closed'?XL('양의 곡률: 공의 겉면처럼 끝은 없지만 크기는 유한 · 한 방향으로 곧장 가면 제자리로 돌아옴 · 우주 한 바퀴 2πR ≈ ','Positive curvature: like the surface of a ball, finite yet without edge · go straight on and you come back · once around 2πR ≈ ')+fmtGly(TAU*Rg)+(kap>=Math.PI?XL(' · 우주 전체가 허블 반지름보다 작아 한 구면에 다 보임',' · the whole universe is smaller than the Hubble radius, so all of it fits on one sphere'):'')
        :kind==='open'?XL('음의 곡률: 말안장처럼 휘어 끝없이 펼쳐짐 · 멀리 갈수록 원의 둘레와 넓이가 평면보다 빨리 커짐 (쌍곡면은 3차원에 다 넣을 수 없어 가운데만 말안장으로 그림)','Negative curvature: bent like a saddle and endless · circles grow faster with distance than on a plane (a hyperbolic plane cannot fit whole in 3D, so its middle is drawn as a saddle)')
        :XL('곡률 0: 끝없이 펼쳐진 평면(유클리드 기하) · 평행선은 끝까지 평행','Zero curvature: an endless plane (Euclidean geometry) · parallel lines stay parallel'),
        XL('금색 삼각형의 내각의 합 ≈ ','Gold triangle angle sum ≈ ')+sum.toFixed(1)+XL('° (평면이면 180°) · 휘는 정도 √|Ωk| = 허블 반지름(','° (180° on a plane) · bending √|Ωk| = Hubble radius (')+fmtGly(1/H0)+XL(') ÷ 곡률 반지름 = ',') ÷ curvature radius = ')+(+kap.toPrecision(3))];
      /* 모든 우주에 꼭 넣음: 암흑 시대 장면 바로 앞. 면 위의 은하는 현재(T₀)에 가장 가까운 기록(T₀ 전에 끝난 우주는 끝 무렵, 은하가 없으면 가장 많던 기록) */
      add({sc:'shape',t0:tP,t1:tP,dur:12,F,kind,kap,title:XL('이 우주의 모양 · ','The shape of this universe · ')+nm+(kind!=='flat'&&Math.abs(Ok)<0.005?XL(' (거의 평탄)',' (nearly flat)'):''),caps,
        sub:'Ωk = '+(Ok>0?'+':Ok<0?'−':'')+sci(Math.abs(Ok),3)+' · Ω = 1 − Ωk = '+(Ok>1?'−':'')+sci(Math.abs(1-Ok),3)+' · '+XL('곡률 반지름 R = c/(H₀√|Ωk|) ≈ ','curvature radius R = c/(H₀√|Ωk|) ≈ ')+fmtGly(Rg)});}
    if(real&&sun&&sun.st){const rg=sun.st.find(x=>x.k==='rgb'),wd=sun.st.find(x=>x.k==='wd');
      if(rg&&sun.tb+rg.a<=T_END)add({sc:'redgiant',t0:sun.tb+rg.a,t1:sun.tb+rg.b,dur:7,title:_t[2744],sub:_t[2745]});
      if(wd&&sun.tb+wd.a<=T_END)add({sc:'wd',t0:sun.tb+wd.a,t1:sun.tb+wd.a+2,dur:6,title:_t[2746],sub:_t[2747]});}
// (하이라이트에서 제외)     const lg=cosT('국부 은하군 고립');if(lg)add({sc:'web',t0:lg*0.7,t1:lg*1.3,dur:5.5,kscale:1.8,title:'국부 은하군 고립',sub:'가속 팽창으로 결속되지 않은 은하들이 우주 사건 지평선 밖으로 · 중력 결속계(국부 은하군)는 병합해 하나의 타원은하로'});
    const se=cosT(_t[964]);if(se)add({sc:'dimgal',t0:se*0.3,t1:se,dur:7,title:_t[2748],sub:_t[2749]});
    const bd=cosT(_t[2750]);if(bd)add({sc:'bdwarf',t0:bd*0.5,t1:bd*2,dur:6,title:_t[2750],sub:_t[2751]});
    if(T_END>5e9&&!wdm)add({sc:'wdmerge',t0:3e9,t1:3.05e9,dur:7.5,small:true,title:_t[2752],sub:_t[2753]});
    const ev=cosT(_t[946]);if(ev)add({sc:'evap',t0:ev*0.3,t1:ev*2,dur:7,title:_t[2754],sub:_t[2755]});
    if(LAW.pdOn){const tp=Math.pow(10,LAW.pdLog)/1e9;if(tp<=T_END)add({sc:'decay',t0:tp*0.3,t1:tp*3,dur:6.5,title:_t[2082],sub:_t[2756]+sup(LAW.pdLog)+_t[2757]});}
// (하이라이트에서 제외)     const be=cosT('항성질량 블랙홀 증발');if(be&&LAW.hawk)add({sc:'evaporate',t0:be*0.2,t1:be,dur:7,small:true,title:'호킹 복사 · 항성질량 블랙홀 증발',sub:'T_H = ħc³ / 8πGMk_B ≈ 6×10⁻⁸ K × (M☉/M) · 증발 시간 ∝ M³ · 10 M☉ → ~10⁶⁹ 년'});
    const sbe=cosT(_t[974]);if(sbe&&LAW.hawk)add({sc:'evaporate',t0:sbe*0.2,t1:sbe,dur:7,title:_t[974],sub:_t[2758]});
    // ---- 추가 장면 연결 ----
    if(fs){const tn=noon?noon.t*0.55:(fg?fg.t*1.7:fs.t*3);add({sc:'nursery',t0:tn,t1:tn*1.05,dur:6.5,title:_t[2759],sub:_t[2760]});}
    if(fsn){const pe=find(e=>e.title===_t[186]),tp=fsn.t*1.4;add({sc:'pulsar',t0:tp,t1:tp*1.02,dur:6,title:_t[2761],sub:_t[2762]+(pe?_t[2763]:'')});}
    const wre=find(e=>e.title===_t[72]);if(wre)add({sc:'wr',t0:wre.t,t1:wre.t*1.0002,dur:6,title:_t[72],sub:short(wre.detail)+_t[2764]});
    const tde=find(e=>e.title===_t[971]);if(tde)add({sc:'tde',t0:tde.t*0.9999,t1:tde.t,dur:7,title:_t[971],sub:short(tde.detail)+_t[2765]});
    if(noon||T0){const tl=noon?noon.t*2.1:T0*0.6;if(tl<T_END)add({sc:'lens',t0:tl,t1:tl*1.05,dur:6.5,title:_t[2766],sub:_t[2767]+(LAW.dmOn===false?'':_t[2768])+_t[2769]});}
    {const dst=real&&sun?sun:(others.length?others[0].star:null);if(dst&&dst.tb!=null)add({sc:'disk',t0:dst.tb+(real&&sun?0.004:Math.min(0.004,Math.max(1e-6,(others[0].t0-dst.tb)*0.01))),t1:dst.tb+0.006,dur:6.5,title:_t[2770]+(real&&sun?'':' · '+dst.name),sub:_t[2771]});}
    const megaOf=k=>{let best=null;for(const c of civs){const x=(c.mega||[]).find(q=>q.k===k);if(x&&(!best||x.t<best.t))best={c,t:x.t};}return best;};
    const eng=megaOf('engine');if(eng)add({sc:'engine',t0:eng.t,t1:eng.t*1.0001+1e-6,dur:6.5,civ:eng.c,title:_t[2772]+eng.c.name,sub:_t[2773]});
    const brn=megaOf('brain');if(brn)add({sc:'brain',t0:brn.t,t1:brn.t*1.0001+1e-6,dur:6.5,civ:brn.c,title:_t[2774]+brn.c.name,sub:_t[2775]});
    {let dk=null;for(const c of civs)for(const d of c.dks||[])if(!dk||d.depth>dk.d.depth)dk={c,d};
      if(dk)add({sc:'darkage',t0:dk.d.t0,t1:dk.d.te,dur:6.5,civ:dk.c,earth:!!dk.c.human,back:!dk.d.die,title:_t[2776]+dk.c.name,sub:dk.d.why+_t[2777]+Math.round(dk.d.depth*100)+_t[807]+fmtYears((dk.d.te-dk.d.t0)*1e9)+_t[1448]+(dk.d.die?_t[2778]:_t[2779])});}
    {let tw=null;for(const c of civs){const h=(c.hist||[]).find(x=>x.tm);if(h&&(!tw||h.t<tw.h.t))tw={c,h};}
      let tc=null;for(const c of civs)if(c.tm!=null&&c.tm<=T_END&&(!tc||c.tm<tc.tm))tc=c; // 타임머신 문명 전용 연출 (가장 먼저 개발한 문명)
      if(tc){const n=(tc.hist||[]).filter(x=>x.tm).length;add({sc:'tmach',t0:tc.tm,t1:tc.tm*1.0001+1e-6,dur:8.5,civ:tc,earth:!!tc.human,title:_t[2222]+' · '+tc.name,sub:_t[2781]+(n?(EN_FLAG?'turned back time '+n+(n>1?' times':' time')+' and rewrote its history':'시간을 '+n+'번 되돌려 역사를 고쳐 씀'):(EN_FLAG?'can now travel back in time':'시간을 거슬러 갈 수 있게 됨'))});}
      else if(tw)add({sc:'timewarp',t0:tw.h.t,t1:tw.h.t*1.0001+1e-6,dur:6.5,civ:tw.c,earth:!!tw.c.human,title:_t[2780]+tw.c.name,sub:_t[2781]+(tw.h.text||_t[2782])});}
    {let fc=null;for(const c of civs)if(c.fw!=null&&c.fw<=T_END&&(!fc||c.fw<fc.fw))fc=c; // 트루먼 쇼 문명 전용 연출
      if(fc){const nh=civHidN(fc,T_END);add({sc:'truman',t0:fc.fw,t1:fc.fw*1.0001+1e-6,dur:9,civ:fc,earth:!!fc.human,title:_t[2234]+' · '+fc.name,
        sub:(EN_FLAG?'Hypothetical rule "The Truman Show" · realizes the Universe is a simulation and notices the observer beyond the screen':'가상의 규칙 "트루먼 쇼" · 이 우주가 시뮬레이션임을 깨닫고 화면 밖의 관찰자를 알아챔')+(fc.erased!=null?(EN_FLAG?' · eventually deleted its own records':' · 끝내 스스로 기록을 지움'):nh?(EN_FLAG?' · hid '+nh+' kinds of its information':' · 자기 정보 '+nh+'가지를 숨김'):'')});}}
    {const fc2=civs.filter(c=>c.ftl!=null).sort((a,b)=>a.ftl-b.ftl)[0];if(fc2)add({sc:'ftl',t0:fc2.ftl,t1:fc2.ftl*1.0001+1e-6,dur:6,civ:fc2,title:_t[2783]+fc2.name,sub:_t[2784]+cMul(fc2.vF)+_t[2785]});}
    const endK=COS.crunch?'crunch':COS.rip?'rip':'freeze';
    {const lg=S.log||[],fw=x=>lg.find(e=>e.title===x);
     const wb=fw(XL('블랙홀 → 화이트홀 양자 반등','Black hole → white hole quantum bounce')),wp=fw(XL('첫 화이트홀 분출','First white hole erupts'));
     if(wp)add({sc:'whitehole',t0:wp.t,t1:wp.t*1.1,dur:7,title:XL('화이트홀 분출','White hole eruption'),sub:short(wp.detail)+XL(' · 시간을 거꾸로 돌린 블랙홀: 들어갈 수 없고 내뿜기만 하다가, 이어들리 불안정성으로 블랙홀로 무너짐',' · a time-reversed black hole: nothing gets in, everything pours out, until the Eardley instability collapses it into a black hole')});
     if(wb)add({sc:'whitehole',bounce:1,t0:wb.t,t1:wb.t*1.05,dur:7.5,title:XL('블랙홀 → 화이트홀 반등','Black hole → white hole bounce'),sub:short(wb.detail)+XL(' · 플랑크 밀도에서 튕겨 나옴, τ ∝ M² (해거드·로벨리 2015)',' · rebounds at Planck density, τ ∝ M² (Haggard & Rovelli 2015)')});
     const wl=fw(XL('원시 웜홀이 은하들을 잇다','Primordial wormholes link galaxies')),wc=lg.find(e=>e.title===XL('웜홀 통과 · 먼 은하 식민','Through a wormhole · distant galaxy colonized')),wx=fw(XL('연대기 보호 · 웜홀 파괴','Chronology protection · wormhole destroyed'));
     if(wc)add({sc:'wormhole',civ:wc.civ,t0:wc.t,t1:wc.t*1.0001+1e-6,dur:7.5,title:XL('웜홀을 건넌 문명','A civilization crosses a wormhole'),sub:short(wc.detail)+XL(' · 이색 물질(음의 에너지)이 받친 목을 지나 먼 은하로 (모리스·손 1988)',' · through a throat held open by exotic negative-energy matter (Morris & Thorne 1988)')});
     else if(wl)add({sc:'wormhole',t0:wl.t,t1:wl.t*1.05,dur:7.5,title:XL('원시 웜홀','Primordial wormholes'),sub:short(wl.detail)+XL(' · 먼 두 은하를 잇는 시공간의 지름길',' · shortcuts through spacetime joining distant galaxies')});
     if(wx)add({sc:'wormhole',cpc:1,t0:wx.t,t1:wx.t*1.0001+1e-6,dur:7.5,title:XL('연대기 보호','Chronology protection'),sub:short(wx.detail)+XL(' · 타임머신이 되려는 순간 진공 요동이 폭주해 웜홀이 끊어짐 (호킹 1992)',' · as it is about to become a time machine, runaway vacuum fluctuations sever the wormhole (Hawking 1992)')});}
    add({sc:'end',end:endK,t0:endK==='freeze'?T_END*0.3:T_END*0.85,t1:T_END,dur:9,title:endK==='crunch'?_t[922]:endK==='rip'?_t[934]:_t[2786],
      sub:endK==='crunch'?_t[2787]:endK==='rip'?_t[2788]:_t[2789]});
    L.sort((a,b)=>a.t0-b.t0);
    for(let i=1;i<L.length;i++)if(L[i].t0<L[i-1].t1)L[i-1].t1=Math.max(L[i-1].t0,L[i].t0);
    L.unshift({sc:'title',t0:0,t1:0,dur:4.5,title:_t[2790],sub:lawSummary(LAW)+' · H₀ = '+(COS.T0?(COS.HofT(COS.T0)*977.8).toFixed(1):'–')+' km/s/Mpc · Ωb = '+COS.Ob.toFixed(3)+' · Ωdm = '+COS.Odm.toFixed(3)+' · ΩΛ = '+COS.OL.toFixed(3)+_t[2791]+fmtGyr(T_END)});
    const st=allStats();L.push({sc:'credits',t0:T_END,t1:T_END,dur:10,title:_t[2792]+fmtGyr(T_END),sub:[_t[2793]+ko(st.sn)+_t[1413],_t[2794]+ko(st.gmerge)+_t[1413],_t[2795]+ko(st.gw)+_t[1413],civs.length?_t[2796]+civs.length+_t[1161]:_t[2797]].join(' · ')});
    return L;}

  /* ===== 먼 미래 · 항성 효과 (팽창 플레어 고리, 냉각 코로나, 붕괴 입자, 중력파 물결, 호킹 입자, 팽창하는 별밭) ===== */
  function corona(x,y,R,stops,a){if(R<1||a<=0)return;const g=C.createRadialGradient(x,y,R*0.04,x,y,R);for(const s of stops)g.addColorStop(s[0],s[1]);C.globalCompositeOperation='lighter';C.globalAlpha=Math.min(1,a);C.fillStyle=g;C.beginPath();C.arc(x,y,R,0,TAU);C.fill();C.globalAlpha=1;}
  /* 중력파를 눈에 보이게 나타낸 물결. 도는 쌍성은 두 갈래 나선(궤도의 두 배 진동수), 합쳐진 뒤에는 퍼지는 고리 */
  function gwSpiral(x,y,R0,R1,w,turns,q,rgb,a){C.globalCompositeOperation='lighter';C.strokeStyle='rgb('+rgb+')';C.lineCap='butt';for(const s of [0,Math.PI])for(let g=0;g<3;g++)for(let j=0;j<10;j++){C.globalAlpha=a*[1,0.42,0.16][g]*Math.pow(1-j/10,1.3)*Math.min(1,(j+0.6)/1.6);C.lineWidth=[1.2,5,14][g];C.beginPath();for(let k=0;k<=12;k++){const v=(j*12+k)/120,r=R0+(R1-R0)*v,p=w+s-v*turns*TAU;C.lineTo(x+Math.cos(p)*r,y+Math.sin(p)*r*q);}C.stroke();}C.globalAlpha=1;}
  function gwRings(x,y,R0,span,rgb,n,a,q){q=q||0.94;C.globalCompositeOperation='lighter';C.strokeStyle='rgb('+rgb+')';for(let i=0;i<n;i++){const v=(elapsed*0.22+i/n)%1,r=R0+v*span,f=a*(1-v)*(1-v)*sstep(0,0.08,v);for(let g=0;g<3;g++){C.globalAlpha=f*[1,0.42,0.16][g];C.lineWidth=[1.2,6,18][g]*(1-0.5*v);C.beginPath();C.ellipse(x,y,r,r*q,0,0,TAU);C.stroke();}}C.globalAlpha=1;}
  function drawJetThin(x,y,L,an,a){if(!(a>0))return;C.save();C.translate(x,y);C.rotate(an);C.globalCompositeOperation='lighter';C.globalAlpha=1;for(const [w,k] of [[0.07,0.30],[0.028,0.8]]){const g=C.createLinearGradient(0,0,0,-L);g.addColorStop(0,'rgba(200,220,255,'+a*k+')');g.addColorStop(0.5,'rgba(160,190,255,'+a*k*0.45+')');g.addColorStop(1,'rgba(140,170,255,0)');C.fillStyle=g;C.beginPath();C.moveTo(-L*0.006,0);C.lineTo(-L*w,-L);C.lineTo(L*w,-L);C.lineTo(L*0.006,0);C.fill();}C.restore();}
  function hawkParticles(x,y,R,n,span,rgb,a){C.globalCompositeOperation='lighter';C.fillStyle='rgb('+rgb+')';for(let i=0;i<n*5;i++){const v=(elapsed*(0.25+0.3*hash(i*5))+hash(i*7+3))%1,g=hash(i*13+1)*TAU+elapsed*0.05,d=R*1.05+Math.pow(v,1.15)*span,s=0.7+1.5*hash(i*17)*(1-v);C.globalAlpha=a*0.8*(1-v)*(1-v)*sstep(0,0.08,v);C.fillRect(x+Math.cos(g)*d-s/2,y+Math.sin(g)*d-s/2,s,s);}C.globalAlpha=1;}
  function decayParticles(x,y,R,n,span,a,rgb){const c=(rgb||'192,132,252').split(',').map(v=>+v/255);plBegin(1000); // 표면 여기저기에서 튀어나와 흩어지는 붕괴 생성물
    for(let i=0;i<n*9;i++){const v=(elapsed*(0.10+0.14*hash(i*5))+hash(i*7+3))%1,g=hash(i*13+1)*TAU,s=Math.sqrt(hash(i*17)),d=R*s+(R*(1.02-s)+span)*Math.pow(v,1.1),l=a*0.85*(1-v)*(1-v)*sstep(0,0.06,v)*(0.35+1.8*Math.pow(hash(i*23),4)),w=hash(i*29)<0.35?0.6:0;plDot(x+Math.cos(g)*d,y+Math.sin(g)*d,l*lerp(c[0],1,w),l*lerp(c[1],1,w),l*lerp(c[2],1,w));}plEnd(1.5);C.globalAlpha=1;}
  let WS=null;function warpStars(a,spd){if(!WS){WS=[];for(let i=0;i<700;i++)WS.push({x:hash(i*11)*2-1,y:hash(i*13)*2-1,s:0.4+hash(i*17)*1.6,b:0.3+hash(i*19)*0.7});}
    if(a<=0)return;const cx=W/2,cy=H/2,M=Math.max(W,H)*0.6,k=1+spd;C.globalCompositeOperation='lighter';C.lineCap='round';
    for(const p of WS){const ox=p.x,oy=p.y;p.x*=k;p.y*=k;if(Math.abs(p.x)>1.3||Math.abs(p.y)>1.3){p.x=(Math.random()-0.5)*0.25;p.y=(Math.random()-0.5)*0.25;continue;} // 가속 팽창: 멀수록 빨리 멀어짐
      const r=Math.hypot(p.x,p.y),tw=0.8+0.2*Math.sin(elapsed*2+p.s*9);C.globalAlpha=a*p.b*tw*clamp(r*3,0,1);C.strokeStyle='#dbe7ff';C.lineWidth=p.s;C.beginPath();C.moveTo(cx+ox*M,cy+oy*M);C.lineTo(cx+p.x*M+0.01,cy+p.y*M);C.stroke();}
    C.lineCap='butt';C.globalAlpha=1;}
  /* ===== 시간 표기 (지수 카운터) ===== */
  const SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';const sup=n=>String(n).split('').map(c=>c==='-'?'⁻':SUP[c]).join('');
  function bigTime(t){const yr=t*1e9;if(t<=0)return'0';const sec=yr*3.156e7;
    if(sec<1){const e=Math.floor(Math.log10(sec));return'10'+sup(e)+_t[2798];}
    if(sec<60)return sec.toFixed(sec<10?1:0)+_t[2798];if(sec<3600)return Math.round(sec/60)+_t[2799];if(sec<86400*2)return Math.round(sec/3600)+_t[2800];if(yr<1)return Math.round(sec/86400)+_t[2801];
    if(yr<1e15)return Math.round(yr).toLocaleString('ko-KR')+_t[2802];const e=Math.floor(Math.log10(yr)),m=yr/Math.pow(10,e);return(m>=1.05?m.toFixed(1)+' × ':'')+'10'+sup(e)+_t[2802];}

  const sciN=v=>{if(!isFinite(v))return'∞';const a=Math.abs(v);if(a===0)return'0';if(a>=1e5||a<1e-2){const e=Math.floor(Math.log10(a)),m=v/Math.pow(10,e);return(Math.abs(m-1)<0.05?'':m.toFixed(1)+'×')+'10'+sup(e);}return a>=100?Math.round(v).toLocaleString('ko-KR'):(+v.toPrecision(3)).toString();};
  function lnaAt(t){try{return COS.lnaOfT(Math.max(t,1e-46));}catch(e){return 0;}}
  function readout(t){const la=lnaAt(t),lg=la/Math.LN10;const T=2.7255*Math.exp(-la);let H=null;try{H=COS.HofT(Math.max(t,1e-40))*977.8;}catch(e){}
    const parts=[];if(lg<-0.0005)parts.push('z = '+sciN(Math.exp(-la)-1));
    if(Math.abs(lg)>200){parts.push('log₁₀ a ≈ '+sciN(lg));parts.push('log₁₀ T_CMB ≈ −'+sciN(lg-0.435));}
    else{parts.push('a = '+(Math.abs(lg)>4?'10'+sup(Math.round(lg)):sciN(Math.exp(la))));parts.push('T_CMB = '+(T>=1e4||T<1e-2?sciN(T):(+T.toPrecision(3)).toLocaleString('ko-KR'))+' K');}if(H!=null&&isFinite(H))parts.push('H = '+sciN(H)+' km/s/Mpc');return parts.join('   ');}
  function eraLabel(t){try{const la=lnaAt(t),e=eraOf(t,{z:Math.exp(-la)-1,Tc:2.7255*Math.exp(-la)});return e[0]+' · '+e[1];}catch(err){return'';}}
  /* ===== 프레임 ===== */
  /* 우주의 끝은 마지막 순간에 일이 몰리므로 남은 시간을 자릿수로 줄여 감. 대파열: 은하가 풀리는 때 ≈ 6천만 년 전, 행성계 ≈ 석 달 전, 행성 ≈ 30분 전 (Caldwell 외 2003) */
  function simT(sh,u){if(sh.t1===sh.t0)return sh.t0;if(sh.end==='crunch')return T_END*(1-0.15*Math.pow(10,-6.4*u));
    if(sh.end==='rip'){const f=x=>Math.log10(0.15*T_END/x),a=Math.max(0.6,f(0.06)),b=f(2.5e-10),c=f(5.7e-14);return T_END*(1-0.15*Math.pow(10,-(u<0.34?a*u/0.34:u<0.64?lerp(a,b,(u-0.34)/0.30):lerp(b,c,Math.min(1,(u-0.64)/0.31)))));}const a=Math.max(sh.t0,1e-46),b=Math.max(sh.t1,1e-46);return Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*u);}
  function fx(k,once){if(fired[si+k])return;fired[si+k]=1;SND.sfx(once,null,true);}
  function draw(dt){
    const sh=shots[si];if(!sh)return;const u=clamp(shotT/sh.dur,0,1),t=simT(sh,u),m=Math.min(W,H);
    C.setTransform(DPR,0,0,DPR,0,0);C.globalCompositeOperation='source-over';C.globalAlpha=1;C.fillStyle='#000';C.fillRect(0,0,W,H);
    const port=H>W*1.1,cx=W*(port?0.5:0.53),cy=H*(port?0.42:0.47),push=1+u*0.08; // 천천히 다가가는 카메라. 주인공이 왼쪽 아래(세로 화면은 아래)의 자막에 가리지 않게 자리를 조금 옮김
    bloomK+=((quality>0?1:0)-bloomK)*Math.min(1,dt*1.5); // 블룸을 갑자기 켜고 끄지 않는다
    const SCN=SCENES[sh.sc];if(SCN)SCN(sh,u,t,dt,cx,cy,m*push);
    C.globalAlpha=1;if(bloomK>0.02)bloom((sh.sc==='credits'||sh.sc==='title'?0.5:1)*bloomK);
    post(sh,u,t);}
  function streak(x,y,L,a,rgb){if(!(a>0)||!(L>1))return;C.save();C.globalCompositeOperation='lighter';C.globalAlpha=1;C.translate(x,y);for(const [h,k] of [[0.012,0.55],[0.004,0.8]]){C.save();C.scale(1,h);const g=C.createRadialGradient(0,0,0,0,0,L);g.addColorStop(0,'rgba('+rgb+','+Math.min(1,a*k)+')');g.addColorStop(0.25,'rgba('+rgb+','+Math.min(1,a*k)*0.42+')');g.addColorStop(1,'rgba('+rgb+',0)');C.fillStyle=g;C.fillRect(-L,-L,2*L,2*L);C.restore();}C.restore();}
  function lensFlare(x,y,a){if(a<=0)return;C.globalCompositeOperation='lighter';const dx=W/2-x,dy=H/2-y,mm=Math.min(W,H);
    for(const g of[[0.3,0.05,'teal',0.22],[0.55,0.022,'gas',0.4],[0.8,0.09,'blue',0.14],[1.15,0.035,'warm',0.3],[1.45,0.13,'pink',0.1],[1.7,0.018,'white',0.35]])glow(g[2],x+dx*g[0],y+dy*g[0],mm*g[1],a*g[3]);
    streak(x,y,W*0.55,a*0.45,'200,220,255');C.globalAlpha=1;} // 카메라 렌즈 속 반사광(고스트)
  /* 엔딩 심볼 (글자 대신): 되감기 · 가림 · 삭제 · 지켜보는 눈 */
  function symRewind(x,y,sz,a,col){C.globalAlpha=a;C.fillStyle=col;C.strokeStyle=col;C.lineWidth=Math.max(1.5,sz*0.08);
    for(const ox of[-sz*1.55,-sz*0.85]){C.beginPath();C.moveTo(x+ox,y);C.lineTo(x+ox+sz*0.75,y-sz*0.5);C.lineTo(x+ox+sz*0.75,y+sz*0.5);C.closePath();C.fill();}
    const cx2=x+sz*0.9,r=sz*0.62;C.beginPath();C.arc(cx2,y,r,0,TAU);C.stroke(); // 시계: 바늘이 거꾸로 돎
    const am=-elapsed*6,ah=-elapsed*0.5;C.beginPath();C.moveTo(cx2,y);C.lineTo(cx2+Math.sin(am)*r*0.8,y-Math.cos(am)*r*0.8);C.moveTo(cx2,y);C.lineTo(cx2+Math.sin(ah)*r*0.5,y-Math.cos(ah)*r*0.5);C.stroke();
    C.beginPath();C.arc(cx2,y,r*1.32,-2.3,-0.9);C.stroke();const ex=cx2+Math.cos(-2.3)*r*1.32,ey=y+Math.sin(-2.3)*r*1.32;C.beginPath();C.moveTo(ex-sz*0.2,ey-sz*0.05);C.lineTo(ex,ey);C.lineTo(ex+sz*0.05,ey-sz*0.22);C.stroke();}
  function symBan(x,y,r,a,col){C.globalAlpha=a;C.strokeStyle=col;C.lineWidth=Math.max(1.5,r*0.22);C.beginPath();C.arc(x,y,r,0,TAU);C.stroke();C.beginPath();C.moveTo(x-r*0.7,y-r*0.7);C.lineTo(x+r*0.7,y+r*0.7);C.stroke();}
  function symDeleted(x,y,r,a,col){C.globalAlpha=a;C.strokeStyle=col;C.lineWidth=Math.max(2,r*0.12);C.strokeRect(x-r,y-r,r*2,r*2);C.beginPath();C.moveTo(x-r*0.62,y-r*0.62);C.lineTo(x+r*0.62,y+r*0.62);C.moveTo(x+r*0.62,y-r*0.62);C.lineTo(x-r*0.62,y+r*0.62);C.stroke();}
  function symEye(x,y,w,a,col,open){const h=w*0.42*open;C.globalAlpha=a;C.strokeStyle=col;C.fillStyle=col;C.lineWidth=Math.max(1.5,w*0.05);
    C.beginPath();C.moveTo(x-w,y);C.quadraticCurveTo(x,y-h*2,x+w,y);C.quadraticCurveTo(x,y+h*2,x-w,y);C.closePath();C.stroke();
    if(open>0.15){const ir=Math.min(w*0.36,h*0.95);C.beginPath();C.arc(x,y,ir,0,TAU);C.stroke();C.beginPath();C.arc(x,y,ir*0.45,0,TAU);C.fill();}}
  /* ===== 뜨거운 플라스마로 가득 찬 우주: 중심이 없고, 어디에서 보아도 사방이 똑같이 멀어짐. 색 = 그 시각의 온도 ===== */
  const turbPic=()=>pic('turb',()=>({k:'turb',N:512,seed:2}),r=>{const n=r.w,d=r.im,a=new Uint8ClampedArray(n*n*4),m=new Uint8ClampedArray(n*n*4);for(let i=0;i<n*n*4;i+=4){const v=d[i];a[i]=a[i+1]=a[i+2]=255;a[i+3]=v;m[i]=m[i+1]=m[i+2]=138+v*0.46;m[i+3]=255;}return{a:cvOf(a,n,n),m:cvOf(m,n,n)};});
  /* 얼룩은 빛과 물질이 한 몸이던 시절의 소리 파동. 크기가 다른 얼룩을 겹쳐 두고 z가 커질수록 다가오게 해, 어디서 보아도 사방이 멀어지는 팽창을 보여 줌 */
  const PSC=document.createElement('canvas'),PSX=PSC.getContext('2d');
  function plasmaSky(T,br,z,con,al){const w=Math.min(480,Math.max(2,Math.round(W/3))),h=Math.max(2,Math.round(w*H/W)),M=Math.max(w,h),n=4,fr=z-Math.floor(z);if(PSC.width!==w||PSC.height!==h){PSC.width=w;PSC.height=h;}
    const TB=con>0?hotTile(Math.min(T,40000),elapsed*0.55,con*1.5,prN):null,c=bb(Math.min(T,40000));PSX.setTransform(1,0,0,1,0,0);PSX.globalCompositeOperation='source-over';PSX.globalAlpha=1;PSX.fillStyle='rgb('+c.map(v=>v|0)+')';PSX.fillRect(0,0,w,h);
    if(TB){PSX.imageSmoothingQuality='high';let sum=0;for(let i=n-1;i>=0;i--){const s=M*0.18*Math.pow(2,i+fr)/TB.width,id=Math.floor(z)-i,q=Math.sin(Math.PI*(i+fr)/n),wt=q*q;sum+=wt;if(wt<0.002)continue;const pt=PSX.createPattern(TB,'repeat'),a=hash(id*5+3)*TAU,ca=Math.cos(a)*s,sa=Math.sin(a)*s;pt.setTransform({a:ca,b:sa,c:-sa,d:ca,e:w/2,f:h/2});PSX.globalAlpha=wt/sum;PSX.fillStyle=pt;PSX.fillRect(0,0,w,h);}}
    C.globalCompositeOperation='source-over';C.imageSmoothingQuality='high';C.globalAlpha=al==null?1:al;C.drawImage(PSC,0,0,W,H);if(br!==1){C.globalAlpha=Math.min(1,Math.abs(br-1))*(al==null?1:al);C.fillStyle=br>1?'#fff':'#000';C.fillRect(0,0,W,H);}
    C.globalAlpha=1;C.globalCompositeOperation='source-over';}
  /* 초신성: 섬광 → 식어 가는 불덩이 → 실처럼 얽힌 잔해 */
  function boom(cx,cy,R0,Rm,v,seed,spec){v=Math.max(0,v);const e=1-Math.pow(1-v,2.2),R=R0+(Rm-R0)*e,fb=1-sstep(0.20,0.66,v),cool=sstep(0.02,0.50,v);
    if(fb>0.01){const a=[lerp(1,1,cool),lerp(0.97,0.46,cool),lerp(0.95,0.18,cool)],col=k=>'rgba('+(255*lerp(1,a[0],k)|0)+','+(255*lerp(1,a[1],k)|0)+','+(255*lerp(1,a[2],k)|0)+',',pg=C.createRadialGradient(cx,cy,0,cx,cy,R*1.22),p=fb*(1-0.45*cool);
      for(const [q,b,k] of [[0,0.92,0.35],[0.42,0.80,0.55],[0.66,0.52,0.85],[0.80,0.24,1],[0.91,0.075,1],[1,0,1]])pg.addColorStop(q,col(k)+(b*p).toFixed(3)+')');C.globalCompositeOperation='lighter';C.globalAlpha=1;C.fillStyle=pg;C.beginPath();C.arc(cx,cy,R*1.22,0,TAU);C.fill(); /* 빛이 새어 나오는 광구: 가장자리로 갈수록 옅어짐 */
      ejecta(cx,cy,R,(i,y)=>{const h=hash(i*7),s=Math.cbrt(hash(i*11))*(0.80+0.34*Math.pow(hash(i*17),2.5)),l=(0.35+1.6*hash(i*13)**4)*fb*(1.3-0.75*s)*0.42;return[s,a[0]*l,a[1]*l*(0.8+0.4*h),a[2]*l*(0.7+0.6*h)];},0.7*(1-0.5*v));}
    nebDraw('snr',seed,cx,cy,R/0.80,sstep(0.12,0.6,v)*0.72,seed);
    const g=Math.max(0,1-v*4.2);if(g>0){C.globalCompositeOperation='lighter';glow('white',cx,cy,R*2.6+Rm*0.3,g);glow('hot',cx,cy,R*1.5,g);}
    const fl=Math.max(0,1-v*12);if(fl>0){C.globalCompositeOperation='source-over';C.globalAlpha=fl*fl*0.85;C.fillStyle=spec||'#f4f7ff';C.fillRect(0,0,W,H);}C.globalAlpha=1;}
  /* 원시 행성계 원반: 안쪽은 뜨거워 희고 바깥은 차가워 붉음 (T ∝ r^−½). 자라는 행성이 제 궤도의 물질을 걷어 내 틈이 생김 */
  const DGAP=[[0.27,0.020],[0.45,0.026],[0.62,0.022],[0.80,0.030]];
  function diskHalf(cx,cy,R,tilt,ang,open,al,front){C.save();C.translate(cx,cy);C.rotate(ang);C.beginPath();C.rect(-R*1.1,front?0:-R*1.1,R*2.2,R*1.1);C.clip();C.scale(1,tilt);C.globalCompositeOperation='lighter';const g=C.createRadialGradient(0,0,0,0,0,R),N=110;
      for(let i=0;i<=N;i++){const q=i/N,r=Math.max(q,0.03);let a=0.92*Math.pow(1-q,0.75)*(0.86+0.10*Math.sin(q*61)+0.06*Math.sin(q*143+1))*sstep(0.035,0.075,q);for(let k=0;k<4;k++)a*=1-open[k]*0.94*Math.exp(-Math.pow((q-DGAP[k][0])/DGAP[k][1],2))+open[k]*0.18*Math.exp(-Math.pow((q-DGAP[k][0]-DGAP[k][1]*2.3)/DGAP[k][1],2));
        const c=bb(clamp(1500*Math.pow(r/0.16,-0.42),1050,5200));g.addColorStop(q,'rgba('+(c[0]|0)+','+(c[1]*0.92|0)+','+(c[2]*0.86|0)+','+clamp(a*al*(front?1:0.86),0,1).toFixed(4)+')');}
      C.fillStyle=g;C.beginPath();C.arc(0,0,R,0,TAU);C.fill();C.restore();}
  function diskGrain(cx,cy,R,tilt,ang,open,al){const ca=Math.cos(ang),sa=Math.sin(ang);plBegin(1200);for(let i=0;i<9000;i++){const q=0.08+0.90*Math.sqrt(hash(i*3));let a=0.30*al*(1-q*0.8);for(let k=0;k<4;k++)a*=1-open[k]*0.95*Math.exp(-Math.pow((q-DGAP[k][0])/DGAP[k][1],2));if(a<0.01)continue;const th=hash(i*7)*TAU+elapsed*0.10/Math.pow(q,1.5),x=Math.cos(th)*q*R,y=Math.sin(th)*q*R*tilt+(hash(i*11)-0.5)*q*R*0.03;plDot(cx+x*ca-y*sa,cy+x*sa+y*ca,a,a*(0.80-0.35*q),a*(0.58-0.44*q));}plEnd(1.6);}
  /* ===== 은하 병합: 두 은하의 중력 속에서 별 하나하나가 움직이는 길을 직접 계산 (Toomre & Toomre 1972와 같은 제한 다체 계산) =====
     길이 = 큰 은하의 원반 눈금 길이 Rd(약 3 kpc), 속도 = 큰 은하의 회전 속도(약 220 km/s), 시간 단위 ≈ 1,300만 년.
     은하의 중력 = 회전 속도가 평평한 암흑 헤일로 (a = V²r/(r²+c²), 한계 반지름 밖은 점질량). 헤일로가 겹치면 동역학적 마찰로 궤도가 줄어 합쳐짐 */
  function mgNew(pa,pb){const G=[{V2:1,c:0.45,rt:13,x:0,y:0,z:0,u:0,v:0,w:0},{V2:0.62,c:0.35,rt:10,x:0,y:0,z:0,u:0,v:0,w:0}],nA=pa.length/3|0,nB=pb.length/3|0,n=nA+nB,M={G,n,nA,t:0,x:new Float32Array(n),y:new Float32Array(n),z:new Float32Array(n),u:new Float32Array(n),v:new Float32Array(n),w:new Float32Array(n),k:new Uint8Array(n)};
    const mA=G[0].V2*G[0].rt,mB=G[1].V2*G[1].rt,mt=mA+mB,d0=22,b=6.2,sp=Math.sqrt(2*mt/d0)*0.80,qx=-Math.sqrt(1-(b/d0)**2),qy=b/d0; /* 약하게 묶인 궤도로 다가옴 */
    G[0].x=d0*mB/mt;G[1].x=-d0*mA/mt;G[0].u=qx*sp*mB/mt;G[0].v=qy*sp*mB/mt;G[1].u=-qx*sp*mA/mt;G[1].v=-qy*sp*mA/mt;
    const put=(P,g,i0,sc,inc,nod,sg)=>{const ci=Math.cos(inc),si=Math.sin(inc),cn=Math.cos(nod),sn=Math.sin(nod);for(let i=0;i<P.length/3;i++){const j=i0+i,x=P[i*3]*sc,y=P[i*3+1]*sc,r=Math.hypot(x,y)||0.01,zz=(hash(j*3+1)+hash(j*5+2)-1)*0.16*sc,vc=Math.sqrt(g.V2*r*r/(r*r+g.c*g.c)),j1=(hash(j*7+3)-0.5)*0.16,j2=(hash(j*11+5)-0.5)*0.16,vx=(-y/r*sg+j1)*vc,vy=(x/r*sg+j2)*vc;
        const y1=y*ci-zz*si,z1=y*si+zz*ci,v1=vy*ci,w1=vy*si;M.x[j]=g.x+x*cn-y1*sn;M.y[j]=g.y+x*sn+y1*cn;M.z[j]=g.z+z1;M.u[j]=g.u+vx*cn-v1*sn;M.v[j]=g.v+vx*sn+v1*cn;M.w[j]=g.w+w1;M.k[j]=P[i*3+2];}};
    put(pa,G[0],0,1,0.30,0.6,1);put(pb,G[1],nA,0.78,-0.95,1.9,1);return M;}
  function mgStep(M,dt){const [A,B]=M.G,{x,y,z,u,v,w,n}=M;
    /* 은하 둘의 운동 (서로의 퍼진 질량 + 마찰) */
    const dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,r2=dx*dx+dy*dy+dz*dz,r=Math.sqrt(r2)+1e-6,mA=A.V2*A.rt,mB=B.V2*B.rt,mt=mA+mB,over=Math.min(1,Math.pow(r/11,1.2)),f=mt*over/(r2+1.2)/r,du=B.u-A.u,dv=B.v-A.v,dw=B.w-A.w,fr=0.075*Math.exp(-r/6.5)*(r<1.6?2.2:1);
    const ax=-f*dx-fr*du,ay=-f*dy-fr*dv,az=-f*dz-fr*dw,kA=-mB/mt,kB=mA/mt;A.u+=ax*kA*dt;A.v+=ay*kA*dt;A.w+=az*kA*dt;B.u+=ax*kB*dt;B.v+=ay*kB*dt;B.w+=az*kB*dt;A.x+=A.u*dt;A.y+=A.v*dt;A.z+=A.w*dt;B.x+=B.u*dt;B.y+=B.v*dt;B.z+=B.w*dt;
    const g=(G,x,y,z)=>0,ca=A.c*A.c,cb=B.c*B.c,ra=A.rt,rb=B.rt,va=A.V2*dt,vb=B.V2*dt,Ax=A.x,Ay=A.y,Az=A.z,Bx=B.x,By=B.y,Bz=B.z;
    for(let i=0;i<n;i++){const px=x[i],py=y[i],pz=z[i];let a=Ax-px,b=Ay-py,c=Az-pz,q=a*a+b*b+c*c,k=va/(q+ca);if(q>ra*ra)k*=ra/Math.sqrt(q);let sx=a*k,sy=b*k,sz=c*k;a=Bx-px;b=By-py;c=Bz-pz;q=a*a+b*b+c*c;k=vb/(q+cb);if(q>rb*rb)k*=rb/Math.sqrt(q);sx+=a*k;sy+=b*k;sz+=c*k;
      const uu=u[i]+=sx,vv=v[i]+=sy,ww=w[i]+=sz;x[i]=px+uu*dt;y[i]=py+vv*dt;z[i]=pz+ww*dt;}
    M.t+=dt;M.r=r;}
  /* ===== 조석 파괴: 블랙홀(유사 뉴턴 중력 a = GM/(r−rs)², Paczyński & Wiita 1980) 곁을 지나는 별의 조각들이 저마다의 길을 감 =====
     길이 = 슈바르츠실트 반지름 rs. 조석 반지름에 닿기 전까지는 별이 한 덩어리로 움직이고, 그 뒤로는 조각마다 에너지가 달라 절반은 달아나고 절반은 되돌아와
     서로 부딪치며 식어 원반이 됨 (Rees 1988) */
  function tdNew(n){const GM=0.5,r0=34,rp=5.2,L=rp*Math.sqrt(2*GM/(rp-1)),v0=Math.sqrt(2*GM/(r0-1)),vt=L/r0,f0=-2.30,T={n,GM,t:0,fr:false,x:new Float32Array(n),y:new Float32Array(n),z:new Float32Array(n),u:new Float32Array(n),v:new Float32Array(n),w:new Float32Array(n),h:new Float32Array(n),a:new Uint8Array(n)},vr=-Math.sqrt(v0*v0-vt*vt),c0=Math.cos(f0),s0=Math.sin(f0);
    T.S={x:r0*c0,y:r0*s0,u:vr*c0-vt*s0,v:vr*s0+vt*c0,R:1.55}; /* 멀리서 속도 0으로 떨어져 온 별 (포물선 궤도) */
    for(let i=0;i<n;i++){const c=2*hash(i*3+1)-1,s=Math.sqrt(1-c*c),p=hash(i*5+2)*TAU,r=Math.pow(hash(i*7+3),0.62)*T.S.R;T.x[i]=r*s*Math.cos(p);T.y[i]=r*s*Math.sin(p);T.z[i]=r*c;T.a[i]=1;}
    return T;}
  function tdStep(T,dt){const {S,n,x,y,z,u,v,w,h,a,GM}=T;T.t+=dt;
    if(!T.fr){const r=Math.hypot(S.x,S.y),g=-GM/((r-1)*(r-1)*r)*dt;S.u+=S.x*g;S.v+=S.y*g;S.x+=S.u*dt;S.y+=S.v*dt;T.r=r;
      if(r<7.6){T.fr=true;T.tf=T.t;const c=S.x/r,s=S.y/r;for(let i=0;i<n;i++){const p=x[i]*c+y[i]*s,q=-x[i]*s+y[i]*c,p2=p*1.45,q2=q*0.92;x[i]=S.x+p2*c-q2*s;y[i]=S.y+p2*s+q2*c;z[i]*=0.8;u[i]=S.u;v[i]=S.v;w[i]=0;}}return;}
    for(let i=0;i<n;i++){if(!a[i])continue;const X=x[i],Y=y[i],Z=z[i],r=Math.sqrt(X*X+Y*Y+Z*Z);if(r<1.6){a[i]=0;continue;}const g=-GM/((r-1)*(r-1)*r)*dt;u[i]+=X*g;v[i]+=Y*g;w[i]+=Z*g;
      /* 되돌아온 조각은 줄기끼리 부딪쳐 원 궤도로 눌러앉으며 뜨거워짐 */
      const tt=T.t-T.tf-150;if(tt>0&&r<24){const vc=Math.sqrt(GM*r)/(r-1),q=1/Math.hypot(X,Y),k=dt*0.013*Math.min(1,tt/250)*Math.min(1,12/r),tu=-Y*q*vc,tv=X*q*vc,du=tu-u[i],dv=tv-v[i];u[i]+=du*k;v[i]+=dv*k;w[i]-=(w[i]+Z*0.02)*k;h[i]+=((du*du+dv*dv)*2.2+0.55*Math.min(1,9/r)-h[i])*k*1.4;}
      x[i]=X+u[i]*dt;y[i]=Y+v[i]*dt;z[i]=Z+w[i]*dt;}}
  const lensPic=()=>{const w=W*DPR>1500?1120:720;return pic('lens',()=>({k:'lens',w,h:Math.round(w*0.625),seed:3}),r=>cvOf(r.im,r.w,r.h));};
  const SCENES={
    title(sh,u){starfield(0.6*sstep(0,0.4,u),0.5);},
    bang(sh,u,t,dt,cx,cy,m){fx('b','bang');const a=sstep(0,0.035,u);plasmaSky(4e4,2-sstep(0.02,0.55,u),2+easeO(u)*5.5,0.5+0.5*sstep(0.1,0.7,u),a);},
    plasma(sh,u,t,dt,cx,cy,m){const T=2.7255*Math.exp(-lnaAt(t));plasmaSky(T,1,7.5+u*2.6,1);},
    cmb(sh,u,t,dt,cx,cy,m){fx('c','cosmo');const fog=1-sstep(0.10,0.46,u),R=m*0.36*(1+u*0.06);
      C.globalCompositeOperation='lighter';glow('orange',cx,cy,R*1.9,0.20);C.globalCompositeOperation='source-over';drawSphere(cx,cy,R,{tex:getTex('cmb'),rot:elapsed*0.012,limb:0.16});
      if(fog>0)plasmaSky(3000,1,10.1+u*1.5,1,fog);C.globalAlpha=1;},
    /* 이때의 밀도 차이는 많아야 몇 %라서, 나중에 거미줄이 될 자리를 대비를 크게 높여 서서히 드러냄. 처음에는 갓 식은 가스가 스스로 붉게 빛남 (배경 온도 T ∝ 1/a) */
    dark(sh,u,t,dt){const Tc=2.7255*Math.exp(-lnaAt(t)),w=Math.round(sstep(600,1900,Tc)*24)/24,K=typeof VOL==='undefined'?null:VOL.LOOK;
      volScene(sh,Math.max(t,SNAP.length?SNAP[0].t:t),dt,{A:'L',B:'R',mix:0.95*ease(sstep(0.05,0.9,u)),con:0.45+0.55*sstep(0,0.55,u),lk:'dark'+w,F:K&&[K.lin(w),K.ember],bri:4.0+0.9*u,op:0.5,z:0.03*u,w2:{seed:0.20*LAW.Q,vis:0.10+0.50*u,fog:0.95-0.25*u}});},
    web(sh,u,t,dt){const K=typeof VOL==='undefined'?null:VOL.LOOK;
      if(sh.reion)volScene(sh,t,dt,{A:'R',lk:'ion',F:K&&[K.ion,K.ion,K.fog],bri:4.4,op:0.5,fog:1,rim:2.4,th:1.03-1.06*xhiAt(t),z:0.03*u,w2:{reion:1}});
      else volScene(sh,t,dt,{A:'P',con:volCon('P'),lk:'now',F:K&&[K.now],bri:2.6,op:0.5,z:0.04*u,w2:{}});},
    star(sh,u,t,dt,cx,cy,m){const snAt=sh.sn?0.62:2,pre=clamp(u/snAt,0,1),R=m*sh.R*0.72; /* 첫 별이 켜질 때 하늘에는 아직 다른 별이 없음 */
      const TB=turbPic();if(TB){const a=0.55*sstep(0,0.25,u);C.save();C.globalCompositeOperation='lighter';const pt=C.createPattern(TB.a,'repeat');pt.setTransform({a:m/430,b:0.25,c:-0.25,d:m/430,e:elapsed*3,f:0});C.globalAlpha=1;const g=C.createRadialGradient(cx,cy,R,cx,cy,m*0.95);g.addColorStop(0,'rgba(70,96,190,'+0.42*a+')');g.addColorStop(0.45,'rgba(96,60,120,'+0.20*a+')');g.addColorStop(1,'rgba(90,34,24,0)');C.fillStyle=g;C.fillRect(0,0,W,H);C.globalCompositeOperation='multiply';C.fillStyle='rgb(150,150,150)';C.fillRect(0,0,W,H);C.globalCompositeOperation='overlay';C.globalAlpha=0.55;C.fillStyle=pt;C.fillRect(0,0,W,H);C.restore();}
      if(u<snAt){C.globalCompositeOperation='lighter';glow('blue',cx,cy,R*4.2,0.75);glow('white',cx,cy,R*2.1,0.55);C.globalCompositeOperation='source-over';C.globalAlpha=1;drawSphere(cx,cy,R*(1-0.03*pre),{tex:getTex('star',HOTC),rot:elapsed*0.05,limb:0.34});C.globalCompositeOperation='lighter';glow('white',cx,cy,R*1.75,0.62);spikes(cx,cy,R*4.2,0.32,'205,220,255');
        if(sh.sn&&u>snAt-0.05){C.globalCompositeOperation='lighter';glow('white',cx,cy,R*2.6,(u-(snAt-0.05))/0.05);}}
      else{fx('s','bigsn');boom(cx,cy,R*0.6,m*0.46,(u-snAt)/(1-snAt),3);}
      C.globalAlpha=1;},
    galaxy(sh,u,t,dt,cx,cy,m){starfield(0.10);drawGalaxy(galaxyModel(sh.gkey||'home',sh.gtype||'spiral'),cx,cy,m*(0.36+0.08*u),0.75,0.2,elapsed,{});},
    bh(sh,u,t,dt,cx,cy,m){starfield(0.35);fx('q','smbh');drawGalaxy(galaxyModel('host','spiral'),cx,cy,m*1.0,1.25,0,elapsed*0.6,{dim:0.34,pa:-0.12});const R=m*0.050*(1+u*0.5);C.globalCompositeOperation='lighter';glow('blue',cx,cy,m*0.62,0.30);drawBH(cx,cy,R,elapsed,{jet:sh.jet?sstep(0.1,0.5,u):0,T:7200});},
    grb(sh,u,t,dt,cx,cy,m){starfield(0.6);const c=0.45,pf=sstep(0.30,c,u);
      if(u<c){const R=m*0.10*(1-u*0.5);C.globalCompositeOperation='lighter';glow('blue',cx,cy,R*4,0.7);C.globalCompositeOperation='source-over';drawSphere(cx,cy,R,{tex:getTex('star',HOTC),rot:elapsed*0.3,limb:0.32});spikes(cx,cy,R*4.5,0.4,'205,220,255');if(pf>0){C.globalCompositeOperation='lighter';glow('white',cx,cy,m*(0.1+pf*0.4),pf);}}
      else{fx('g','bigsn');const v=(u-c)/(1-c),e=easeO(Math.min(1,v*1.6)),an=0.33; /* 별을 뚫고 나온 폭 몇 도의 가는 제트. 뒤이어 별의 겉층이 극초신성으로 퍼짐 */
        boom(cx,cy,m*0.03,m*0.30,v*0.85,9,'#e9e6ff');
        C.save();C.globalCompositeOperation='lighter';C.translate(cx,cy);C.rotate(an);for(const s of[-1,1]){const L=m*1.15*e,k=(s<0?1:0.45)*(1-0.35*v);for(const [w,a] of [[0.085,0.10],[0.050,0.24],[0.020,0.75]]){const g=C.createLinearGradient(0,0,0,s*L);g.addColorStop(0,'rgba(255,255,255,'+a*k+')');g.addColorStop(0.35,'rgba(206,200,255,'+a*0.8*k+')');g.addColorStop(1,'rgba(140,130,255,0)');C.fillStyle=g;C.beginPath();C.moveTo(-m*0.002,0);C.lineTo(-L*w,s*L);C.lineTo(L*w,s*L);C.lineTo(m*0.002,0);C.fill();}
          for(let i=0;i<9;i++){const q=(i/9+elapsed*0.55)%1,y=s*L*q,r=L*(0.010+0.045*q);const g=C.createRadialGradient(0,y,0,0,y,r*1.6);g.addColorStop(0,'rgba(235,232,255,'+0.55*k*(1-q)+')');g.addColorStop(1,'rgba(160,150,255,0)');C.fillStyle=g;C.fillRect(-r*2,y-r*2,4*r,4*r);}}
        C.restore();glow('white',cx,cy,m*0.09,0.9*(1-0.5*v));}
      C.globalAlpha=1;},
    merger(sh,u,t,dt,cx,cy,m){starfield(0.40);fx('m','merge');const pa=galStars(galaxyModel('mA'),15000),pb=galStars(galaxyModel('mB'),9000),fz=sstep(0.72,1,u);if(!pa||!pb)return;
      const TE=112,want=u*TE;let M=sh._m;if(!M||M.t>want+1.5)M=sh._m=mgNew(pa,pb);const t0=performance.now();while(M.t<want-0.05&&performance.now()-t0<(want-M.t>9?26:9))mgStep(M,0.1);
      const s=m*(0.034+0.010*sstep(0.45,1,u)),ti=0.55,ct=Math.cos(ti),st=Math.sin(ti),ya=elapsed*0.02,ca=Math.cos(ya),sa=Math.sin(ya),burst=1+1.6*Math.exp(-Math.pow((M.t-22)/9,2))+3.2*Math.exp(-Math.pow((M.t-62)/13,2)),old=sstep(74,110,M.t);
      const C3=[[1,0.79,0.54,1],[0.60,0.77,1.12,burst*(1-0.9*old)],[1.05,0.42,0.62,burst*(1-old)]];
      for(const G of M.G){const x=G.x*ca-G.y*sa,y=G.x*sa+G.y*ca;C.globalCompositeOperation='lighter';glow('warm',cx+x*s,cy-(y*ct-G.z*st)*s,s*(G===M.G[0]?3.2:2.4),0.5);}
      plBegin(1440);for(let i=0;i<M.n;i++){const X=M.x[i]*ca-M.y[i]*sa,Y=M.x[i]*sa+M.y[i]*ca,c=C3[M.k[i]],l=(0.55+6*Math.pow(hash(i*17+1),14))*c[3]*0.62;plDot(cx+X*s,cy-(Y*ct-M.z[i]*st)*s,c[0]*l,c[1]*l,c[2]*l);}plEnd(1.0);
      if(fz>0)drawGalaxy({type:'elliptical',o:{}},cx,cy,m*0.30,0.5,0,0,{dim:fz*0.8});C.globalAlpha=1;},
    kilonova(sh,u,t,dt,cx,cy,m){starfield(0.6);const pre=0.55;
      if(u<pre){const v=u/pre,r=m*0.22*Math.pow(1-v,0.5)+m*0.010*(1-sstep(0.9,1,v)),w=elapsed*1.6+Math.pow(v,3)*26,q=0.42;gwSpiral(cx,cy,r*1.25,m*0.95,w,1.4+3.2*v*v,q,'170,200,255',0.16+0.34*v);
        const tail=[[0,1],[Math.PI,1]];for(const [ph] of tail)for(let k=10;k>0;k--){const a=w+ph-k*0.02*(1+v*4);C.globalCompositeOperation='lighter';glow('blue',cx+Math.cos(a)*r,cy+Math.sin(a)*r*q,m*0.012,0.05*(1-k/11)*v*3);}
        for(const ph of [0,Math.PI]){const a=w+ph;degenStar(cx+Math.cos(a)*r,cy+Math.sin(a)*r*q,m*0.0095);}if(v>0.3)fx('w','gw');}
      else{fx('k','bigsn');const v=(u-pre)/(1-pre),e=1-Math.pow(1-v,2),cool=sstep(0.02,0.8,v); /* 극 쪽은 란타넘족이 적어 푸르게, 적도 쪽은 많아 붉게 빛나고 며칠 만에 붉게 식음 (AT2017gfo) */
        C.globalCompositeOperation='lighter';glow('blue',cx,cy,m*(0.12+0.38*e),0.55*(1-cool));glow('red',cx,cy,m*(0.10+0.42*e),0.40*cool*(1-0.5*v));{const R=m*(0.03+0.40*e)*1.12,g=C.createRadialGradient(cx,cy,0,cx,cy,R),q=(1-0.75*v)*0.62;g.addColorStop(0,'rgba(255,'+(214-90*cool|0)+','+(190-150*cool|0)+','+q+')');g.addColorStop(0.5,'rgba(255,'+(170-90*cool|0)+','+(130-100*cool|0)+','+q*0.62+')');g.addColorStop(0.82,'rgba(230,'+(120-60*cool|0)+','+(100-70*cool|0)+','+q*0.20+')');g.addColorStop(1,'rgba(200,60,30,0)');C.globalAlpha=1;C.fillStyle=g;C.beginPath();C.arc(cx,cy,R,0,TAU);C.fill();}
        ejecta(cx,cy,m*(0.03+0.40*e),(i,y)=>{const h=hash(i*7),s=Math.cbrt(hash(i*11)),pol=sstep(0.45,0.85,Math.abs(y)),l=(0.5+1.4*h*h)*(1.15-0.75*s)*(1.35-0.75*v)*0.62,b=pol*(1-0.75*cool);return[s*(pol?1:0.82)*(0.95+0.1*h),lerp(1,0.55,b)*l,lerp(0.42-0.16*cool,0.78,b)*l,lerp(0.16-0.08*cool,1.1,b)*l];},0.85,0.5);
        if(v<0.6){const L=m*0.9*easeO(Math.min(1,v*4));drawJet(C,cx,cy,m*0.008,L,0.5,0.55*(1-v/0.6),elapsed);}
        const f=Math.max(0,1-v*8);if(f>0){C.globalCompositeOperation='source-over';C.globalAlpha=f*0.85;C.fillStyle='#eef2ff';C.fillRect(0,0,W,H);}C.globalCompositeOperation='lighter';glow('white',cx,cy,m*0.12,1-0.7*v);}
      C.globalAlpha=1;},
    bhmerge(sh,u,t,dt,cx,cy,m){starfield(0.6);const pre=0.62,q=0.40;
      if(u<pre){const v=u/pre,r=m*0.25*Math.pow(1-v,0.45)+m*0.045*(1-sstep(0.86,1,v)),w=elapsed*0.9+Math.pow(v,3)*22;gwSpiral(cx,cy,r*1.5,m*1.05,w,1.3+2.8*v*v,q,'180,204,255',0.14+0.36*v*v);
        const P=[0,Math.PI].map((p,k)=>[cx+Math.cos(w+p)*r*(k?1.15:0.85),cy+Math.sin(w+p)*r*q*(k?1.15:0.85),m*0.030*(k?0.80:1),Math.sin(w+p)]).sort((a,b)=>a[3]-b[3]);for(const p of P)drawBH(p[0],p[1],p[2],elapsed+p[2],{disk:0.75,T:6200});if(v>0.5)fx('w','gw');}
      else{fx('x','gw');const v=(u-pre)/(1-pre),ring=Math.exp(-v*9)*Math.sin(v*70)*0.06; /* 합쳐진 뒤 지평선이 떨리다 가라앉음 (링다운) */
        gwRings(cx,cy,m*0.1,m*1.1,'205,220,255',6,0.5*Math.exp(-v*2.4),q);drawBH(cx,cy,m*(0.040+0.012*easeO(Math.min(1,v*2.5)))*(1+ring),elapsed,{disk:lerp(0.55,0.85,sstep(0,0.6,v)),T:6200});C.globalCompositeOperation='lighter';}
      C.globalAlpha=1;},
    wdmerge(sh,u,t,dt,cx,cy,m){starfield(sh.small?0.12:0.6);const pre=0.60,q=0.42,R=m*0.036;
      if(u<pre){const v=u/pre,r=Math.max(m*0.24*Math.pow(1-v,0.45),R*1.1),w=elapsed*0.9+Math.pow(v,3)*20,ta=sstep(0.72,1,v);gwSpiral(cx,cy,r*1.5,m*0.9,w,1.3+2.2*v*v,q,'180,215,255',0.12+0.24*v);
        const a1=w,a2=w+Math.PI,x1=cx+Math.cos(a1)*r,y1=cy+Math.sin(a1)*r*q,x2=cx+Math.cos(a2)*r,y2=cy+Math.sin(a2)*r*q;
        if(ta>0){plBegin(520,1);for(let i=0;i<5200;i++){const h=hash(i*3),l=h*ta*2.6,a=a2+l*1.25+0.5*(hash(i*7)-0.5)*(0.15+0.5*h),rr=r*(1-0.62*h)+R*1.1*(hash(i*11)-0.5),b=0.55*(1-h*0.5)*ta;plDot(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*q,b*0.75,b*0.92,b*1.15);}plEnd(0.9);} /* 가벼운 쪽이 먼저 조석력에 부서져 무거운 쪽을 감쌈 */
        C.globalCompositeOperation='source-over';const A=()=>degenStar(x1,y1,R,0,1),B=()=>{C.save();C.translate(x2,y2);C.rotate(Math.atan2((y1-y2)/q,x1-x2));C.scale(1+0.45*ta,1-0.22*ta);degenStar(0,0,R*1.12,0,1-0.75*ta);C.restore();};if(Math.sin(a1)<0){A();B();}else{B();A();}if(v>0.4)fx('w','gw');}
      else{fx('k','bigsn');boom(cx,cy,R*2,m*0.44,(u-pre)/(1-pre),5,'#f2f8ff');}
      C.globalAlpha=1;},
    sunbirth(sh,u,t,dt,cx,cy,m){starfield(0.7);nebDraw('hii',5,cx-m*0.15,cy+m*0.1,m*1.25,0.26*(1-u*0.6),0.4,0.7);const ig=sstep(0.25,0.62,u),R=m*0.046,tl=0.24,an=-0.16,op=[0,0,0,0].map((_,k)=>0.55*sstep(0.62+k*0.05,1,u));
      diskHalf(cx,cy,m*0.46,tl,an,op,0.95,false);for(const s of[-1,1]){C.save();C.translate(cx,cy);C.rotate(an);const L=m*0.42*sstep(0.08,0.4,u),g=C.createLinearGradient(0,0,0,s*L);g.addColorStop(0,'rgba(190,214,255,'+0.42*(1-0.7*ig)+')');g.addColorStop(1,'rgba(150,186,255,0)');C.globalCompositeOperation='lighter';C.fillStyle=g;C.beginPath();C.moveTo(-m*0.003,0);C.lineTo(-L*0.05,s*L);C.lineTo(L*0.05,s*L);C.lineTo(m*0.003,0);C.fill();C.restore();}
      C.globalCompositeOperation='lighter';glow('orange',cx,cy,m*0.26,0.6*(1-ig));glow('gold',cx,cy,R*5,0.35+0.5*ig);C.globalCompositeOperation='source-over';C.globalAlpha=1;drawSphere(cx,cy,R*(1.25-0.25*ig),{tex:ig<0.5?getTex('giant'):getTex('star',SUNC),rot:elapsed*0.05,limb:0.6});if(ig>0){fx('i','birth');spikes(cx,cy,R*5*ig,0.45*ig,'255,240,220');}
      diskHalf(cx,cy,m*0.46,tl,an,op,0.95,true);diskGrain(cx,cy,m*0.46,tl,an,op,0.8);C.globalAlpha=1;},
    earth(sh,u,t,dt,cx,cy,m){starfield(0.75);const R=m*0.31,p=u*6,LL=[0.756,0.252,0.604],rot=elapsed*0.018;C.globalCompositeOperation='lighter';glow('white',W*0.97,cy-m*0.30,m*0.10,0.5);glow('warm',W*0.97,cy-m*0.30,m*0.5,0.18);
      /* 장면이 자막의 시대를 따라감: 마그마 바다 → 거대 충돌 → 산소 없는 바다 행성 → 산소가 쌓인 뒤 → 캄브리아기(육지는 아직 맨땅) → 공룡 시대 끝 */
      const SG=[[0,{tex:SPC.magma,atm:[255,150,90],atmK:0.55,glow:1}],[1.55,{tex:SPC.molten,atm:[255,150,90],atmK:0.5,glow:0.9}],[2.0,{tex:SPC.young,atm:[232,176,128],atmK:0.9}],[3.05,{tex:{k:'terra',seed:47,sea:0.62,ice:62},atm:[90,150,255]}],[4.9,{tex:SPC.earth,atm:[90,150,255]}]];
      const ma=elapsed*0.16,near=lerp(1.45,1.95,sstep(1.8,4,p)),mx=cx+Math.cos(ma)*R*near,my=cy+Math.sin(ma)*R*0.36*near,mA=sstep(1.75,2.05,p),moon=()=>{if(mA<=0)return;C.globalCompositeOperation='source-over';C.globalAlpha=mA;drawSphere(mx,my,R*0.27,{tex:p<2.15?SPC.molten:SPC.moon,rot:0.1,light:LL});C.globalAlpha=1;};
      if(Math.sin(ma)<0)moon();
      let k=0;while(k<SG.length-1&&p>=SG[k+1][0])k++;const f=k?sstep(SG[k][0],SG[k][0]+0.42,p):1;C.globalCompositeOperation='source-over';C.globalAlpha=1;if(f<1)drawSphere(cx,cy,R,Object.assign({rot,crot:elapsed*0.004,light:LL},SG[k-1][1]));C.globalAlpha=f;drawSphere(cx,cy,R,Object.assign({rot,crot:elapsed*0.004,light:LL},SG[k][1]));C.globalAlpha=1;
      if(p>0.75&&p<2.3){const v=p-0.85,vi=0.42,q=clamp(v/vi,0,1),ix=cx+R*0.86,iy=cy-R*0.42,tx=lerp(cx+R*3.4,ix+R*0.30,q*q),ty=lerp(cy-R*1.3,iy-R*0.14,q*q);
        if(v<vi+0.03){C.globalAlpha=sstep(-0.1,0.02,v);drawSphere(tx,ty,R*0.53,{tex:SPC.molten,rot:elapsed*0.05,light:LL,glow:0.7});C.globalAlpha=1;}
        else{fx('t','bigsn');const d=clamp((v-vi)/0.95,0,1),fl=1-sstep(0,0.4,d);C.globalCompositeOperation='lighter';glow('hot',ix,iy,R*(0.9+1.2*d),fl);glow('orange',ix,iy,R*(1.5+1.6*d),0.8*(1-d));
          /* 튀어나온 바위 증기와 마그마가 지구를 도는 고리가 되고, 로슈 한계 밖에서 뭉쳐 달이 됨 */
          plBegin(700,1);const go=1-sstep(0.72,1,d);for(let i=0;i<5200;i++){const h=hash(i*3),g=hash(i*7),a0=-0.45+(h-0.5)*0.9,rr=R*(1.05+(0.35+1.5*g)*easeO(Math.min(1,d*1.6))),a=a0-(0.6+2.6*d)*3.2/Math.pow(rr/R,1.5)*d*1.6,x=Math.cos(a)*rr,sy=Math.sin(a),y=sy*rr*lerp(0.85,0.30,sstep(0,0.55,d))+(hash(i*11)-0.5)*R*0.10*(1-d*0.6);if(sy<0&&Math.hypot(x,y)<R)continue;const b=go*(0.55-0.32*d)*(0.4+1.2*hash(i*13));plDot(lerp(cx+x,mx,sstep(0.6,1,d)*g),lerp(cy+y,my,sstep(0.6,1,d)*g),b,b*(0.60-0.18*d),b*(0.30-0.16*d));}plEnd(1.1);}}
      if(Math.sin(ma)>=0)moon();
      if(p>5.25){const v=p-5.25,e=sstep(0,0.05,v)*(1-sstep(0.05,0.42,v)),ix=cx-R*0.26,iy=cy-R*0.20;if(e>0){C.globalCompositeOperation='lighter';glow('hot',ix,iy,R*(0.10+0.32*sstep(0,0.4,v)),e);glow('orange',ix,iy,R*(0.2+0.6*sstep(0,0.4,v)),0.6*e);}if(v>0.02)fx('d','sn');}
      C.globalAlpha=1;},
    civ(sh,u,t,dt,cx,cy,m){starfield(0.75);fx('v','civ');const c=sh.civ,R=m*0.31,L=[0.85,0.15,0.5],lt=Math.hypot(...L),LL=L.map(x=>x/lt),hue=Math.round(c.hue||150),lc=sh.earth?'255,214,150':hsl2rgb((hue+180)%360,0.9,0.72).map(Math.round).join(','); // 기술 문명: 밤의 불빛이 번지고, 로켓이 궤도로 올라 고리를 이룬다
      const lit=sstep(0.08,0.6,u),orb=sstep(0.35,0.95,u),sxp=W*0.97,syp=cy-m*0.32;
      C.globalCompositeOperation='lighter';glow('warm',sxp,syp,m*0.6,0.20);glow('white',sxp,syp,m*0.11,0.8);
      const ring=front=>{const N=Math.floor(900*orb);for(let i=0;i<N;i++){const th=hash(i*7+1)*TAU+elapsed*(0.12+hash(i*3)*0.06),rr=R*(1.22+hash(i*11)*0.22+(i%5===0?0.18:0)),sn=Math.sin(th);if((sn>0)!==front)continue;
          const x=cx+Math.cos(th)*rr,y=cy+sn*rr*0.22-Math.cos(th)*rr*0.05;if(!front&&Math.hypot(x-cx,y-cy)<R)continue;const tw=hash(i+((elapsed*6)|0))<0.01;C.globalAlpha=(front?0.9:0.45)*Math.min(1,orb*1.5);C.fillStyle=tw?'#fff':'rgb('+lc+')';const s2=tw?2.2:1.1+hash(i*5)*0.8;C.fillRect(x-s2/2,y-s2/2,s2,s2);
          if(i%97===0)glow('hot',x,y,m*0.012,0.5*orb);}};
      ring(false);C.globalCompositeOperation='source-over';C.globalAlpha=1;
      civBall(c,t,cx,cy,R,{nightK:0.15+lit*1.5,rot:elapsed*0.03,light:LL});C.globalCompositeOperation='lighter';
      C.lineCap='round';for(let i=0;i<16;i++){const ph=((elapsed*0.16+hash(i*13))%1),on=sstep(0.25+hash(i*5)*0.3,0.3+hash(i*5)*0.3,u);if(on<=0)continue; // 발사 궤적: 지표에서 솟아 궤도로 휘어 들어감
        const a0=Math.PI*0.75+hash(i*17)*Math.PI*0.9,trail=8;let px=null,py=null;for(let k=0;k<=trail;k++){const q=Math.max(0,ph-(trail-k)*0.012),r=R*(1+0.35*Math.pow(q,0.6)),a=a0+q*1.6;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*(0.35+0.65*(1-q));
          if(px!=null){C.globalAlpha=on*(1-ph)*k/trail*0.85;C.strokeStyle='rgb(255,'+(200+k*6)+','+(150+k*12)+')';C.lineWidth=0.6+k*0.25;C.beginPath();C.moveTo(px,py);C.lineTo(x,y);C.stroke();}px=x;py=y;}
        glow('hot',px,py,m*0.01,on*(1-ph));}C.lineCap='butt';
      ring(true);lensFlare(sxp,syp,0.30);C.globalAlpha=1;},
    dyson(sh,u,t,dt,cx,cy,m){starfield(0.5);fx('y','civ');const R=m*0.12,cover=sstep(0.05,0.9,u),hue=Math.round(sh.civ.hue||150); // 다이슨 스웜: 항성을 감싸는 수십억 개의 집광판
      corona(cx,cy,R*3.4,[[0,'rgba(255,240,210,0.9)'],[0.3,'rgba(255,190,90,0.45)'],[0.65,'rgba(255,120,40,0.15)'],[1,'rgba(0,0,0,0)']],0.75*(1-cover*0.6));
      C.globalCompositeOperation='lighter';glow('gold',cx,cy,R*4.5,0.6*(1-cover*0.65));
      C.globalCompositeOperation='source-over';drawSphere(cx,cy,R,{tex:getTex('star',SUNC),rot:elapsed*0.03,limb:0.6,dim:1-cover*0.55});
      const N=Math.floor(7000*cover),pz=R/62,pl=[cx+m*0.42,cy+m*0.16];C.globalCompositeOperation='source-over';const glints=[];
      for(let i=0;i<N;i++){const inc=hash(i*3)*Math.PI,node=hash(i*7)*TAU,rr=R*(1.35+hash(i*11)*0.5),a=hash(i*13)*TAU+elapsed*(0.5/Math.sqrt(rr/R));
        const x0=Math.cos(a)*rr,y0=Math.sin(a)*rr,y1=y0*Math.cos(inc),z1=y0*Math.sin(inc),xr=x0*Math.cos(node)-y1*Math.sin(node),yr=x0*Math.sin(node)+y1*Math.cos(node);
        const front=z1>0,onDisc=Math.hypot(xr,yr*0.9)<R;if(!front&&onDisc)continue;const sp=0.5+0.5*Math.sin(a*3+i); // 판의 기울기에 따라 반사광이 달라짐
        C.fillStyle=front&&onDisc?'#1c1612':front?'rgb('+Math.round(150+100*sp)+','+Math.round(110+80*sp)+','+Math.round(60+40*sp)+')':'#7a6448';C.globalAlpha=front?0.95:0.55;C.fillRect(cx+xr-pz,cy+yr*0.9-pz*0.7,pz*2,pz*1.4);
        if(front&&!onDisc&&hash(i+((elapsed*5)|0))<0.004)glints.push([cx+xr,cy+yr*0.9]);}
      C.globalCompositeOperation='lighter';for(const g of glints){glow('hot',g[0],g[1],R*0.12,0.9);streak(g[0],g[1],R*0.5,0.5,'255,230,190');}
      C.lineCap='round';for(let i=0;i<26;i++){const ph=(elapsed*0.35+hash(i*19))%1,ang=hash(i*23)*TAU,rr=R*(1.4+hash(i*29)*0.4),tx=cx+Math.cos(ang)*rr,ty=cy+Math.sin(ang)*rr*0.6; // 행성 공장에서 날아오는 건설 드론
        const x=pl[0]+(tx-pl[0])*ph,y=pl[1]+(ty-pl[1])*ph-Math.sin(ph*Math.PI)*m*0.06;C.globalAlpha=0.7*Math.sin(ph*Math.PI)*Math.min(1,cover*3);C.strokeStyle='hsl('+hue+',85%,70%)';C.lineWidth=1;C.beginPath();C.moveTo(x,y);C.lineTo(x-(tx-pl[0])*0.03,y-(ty-pl[1])*0.03);C.stroke();}C.lineCap='butt';
      {const bw=cover*sstep(0.45,0.7,u);if(bw>0){const g=C.createLinearGradient(cx+R*1.5,cy,pl[0],pl[1]);g.addColorStop(0,'rgba(255,220,150,0)');g.addColorStop(1,'rgba(255,230,170,'+0.5*bw+')');C.globalAlpha=1;C.strokeStyle=g;C.lineWidth=m*0.004;C.beginPath();C.moveTo(cx+R*1.5,cy+R*0.3);C.lineTo(pl[0],pl[1]);C.stroke();glow('gold',pl[0],pl[1],m*0.03,0.8*bw);}} // 모은 에너지를 행성으로 송신
      C.globalAlpha=0.35*cover;C.strokeStyle='hsl('+hue+',80%,65%)';C.lineWidth=1;C.beginPath();C.ellipse(cx,cy,R*2.3,R*0.5,0.2,0,TAU);C.stroke();C.globalAlpha=1;},
    galciv(sh,u,t,dt,cx,cy,m){starfield(0.45);fx('z','civ');const G=galaxyModel('civhost','spiral'),R=m*0.46,ti=0.80,P=galStars(G,14000),f=sstep(0,1,u);drawGalaxy(G,cx,cy,R,ti,0.4,elapsed,{});
      if(P){ /* 모항성에서 시작해 가까운 별부터 차례로 번짐. 은하가 돌면서 번진 자리는 나선으로 늘어짐 */const q=Math.cos(ti),s=R/4,cp=Math.cos(G_PA),sp=Math.sin(G_PA),c=hsl2rgb(sh.civ.hue||150,0.85,0.62).map(v=>v/255),rf=0.15+6.6*f;plBegin(1200);
        for(let i=0,p=0;p<P.length;i++,p+=3){const x0=P[p],y0=P[p+1],r=Math.hypot(x0,y0)+0.05,a=Math.atan2(y0,x0)+1.5*f*(Math.min(2.2/r,2.4)-1),d=Math.hypot(r*Math.cos(a)-1.9,r*Math.sin(a)-1.1)*(0.92+0.16*hash(i*3));if(d>rf)continue;const l=(0.45+0.9*sstep(0,0.35,1-Math.min(1,(rf-d)/0.5)))*(0.6+0.8*hash(i*7)),ca=Math.cos(0.4+elapsed*0.05),sa=Math.sin(0.4+elapsed*0.05),X=(x0*ca-y0*sa)*s,Y=(x0*sa+y0*ca)*q*s;plDot(cx+X*cp-Y*sp,cy+X*sp+Y*cp,c[0]*l,c[1]*l,c[2]*l);}plEnd(1.3);}
      C.globalAlpha=1;},
    war(sh,u,t,dt,cx,cy,m){starfield(0.5);fx('r','war');const s0a=p=>Math.sin(p*Math.PI);const c=sh.civ,R=m*0.22,L=[0.8,0.2,0.55],lt=Math.hypot(...L),LL=L.map(x=>x/lt),hue=Math.round(c.hue||150),h2=Math.round((sh.civ2&&sh.civ2.hue)||10); // 성간 전쟁
      const px=cx-m*0.2,py=cy+m*0.02,ex=cx+m*0.42,ey=cy-m*0.22,fight=sstep(0.12,0.3,u),big=sstep(0.6,0.63,u)*(1-sstep(0.63,0.8,u));
      const sk=big*m*0.01;cx+=0;const jx=sk*(hash((elapsed*60)|0)-0.5)*2,jy=sk*(hash(((elapsed*60)|0)+5)-0.5)*2;
      C.globalCompositeOperation='lighter';glow('red',ex+m*0.1,ey-m*0.05,m*0.35,0.18);
      C.globalCompositeOperation='source-over';if(sh.civ2)civBall(sh.civ2,t,ex+m*0.12,ey-m*0.12,R*0.32,{nightK:1.2,rot:elapsed*0.04,light:LL}); // 침공군의 모성
      civBall(c,t,px+jx,py+jy,R,{nightK:1.3,rot:elapsed*0.03,light:LL});
      C.globalCompositeOperation='lighter';
      const ships=[];for(let i=0;i<22;i++){const ph=((elapsed*0.09+hash(i*3))%1),lane=(hash(i*7)-0.5)*m*0.35,s0=[ex,ey+lane*0.6],s1=[px+R*1.6,py+lane*0.9],q=sstep(0,1,ph),x=s0[0]+(s1[0]-s0[0])*q,y=s0[1]+(s1[1]-s0[1])*q+Math.sin(q*Math.PI)*lane*0.3;ships.push([x,y,ph,i]); // 함대: 엔진 불꽃을 끌며 접근
        const al=Math.min(1,fight*1.5)*Math.sin(ph*Math.PI),dx=(s0[0]-s1[0]),dy=(s0[1]-s1[1]),L=m*(0.018+0.05*hash(i*5))/Math.hypot(dx,dy),g=C.createLinearGradient(x,y,x+dx*L,y+dy*L);g.addColorStop(0,'rgba(196,220,255,'+(0.75*al).toFixed(3)+')');g.addColorStop(1,'rgba(120,160,255,0)');C.globalAlpha=1;C.strokeStyle=g;C.lineWidth=1.1;C.beginPath();C.moveTo(x,y);C.lineTo(x+dx*L,y+dy*L);C.stroke();glow('blue',x,y,m*0.007,al*0.8);} // 감속하느라 진행 방향 앞으로 내뿜는 분사
      for(let i=0;i<6;i++){const fire=Math.sin(elapsed*(1.7+hash(i)*1.3)+i*1.7);if(fire<0.9||fight<0.3)continue;const s=ships[(i*3)%ships.length],k=(fire-0.9)*10*s0a(s[2]);glow('white',s[0],s[1],m*0.012*(1+k),k);glow('hot',s[0],s[1],m*0.03*k,k*0.7);} // 맞은 함선의 섬광. 진공에서는 광선이 옆에서 보이지 않음
      for(let i=0;i<9;i++){const p0=elapsed*0.20+hash(i*53),ph=p0%1,a=hash(i*59+Math.floor(p0)*7)*TAU,rr=R*0.80*Math.sqrt(hash(i*61+Math.floor(p0)*3)),x=px+jx+Math.cos(a)*rr,y=py+jy+Math.sin(a)*rr,nz=Math.sqrt(Math.max(0.05,1-rr*rr/(R*R)));if(fight<0.4)break; // 지표 충돌: 섬광 → 달아오른 구덩이가 식음
        C.save();C.translate(x,y);C.rotate(a);C.scale(nz,1);const f=Math.exp(-ph*9),c=Math.exp(-ph*2.4)*(1-ph);glow('white',0,0,R*(0.05+0.22*f),f);glow('hot',0,0,R*(0.05+0.16*ph),c*0.95);glow('red',0,0,R*(0.10+0.24*ph),c*0.7);C.restore();}
      if(big>0){C.save();C.beginPath();C.arc(px+jx,py+jy,R*1.02,0,TAU);C.clip();glow('hot',px+R*0.35,py-R*0.2,R*(0.6+big),big);C.restore();glow('white',px+R*0.35,py-R*0.2,R*(0.5+0.5*big),big);glow('hot',px+R*0.2,py-R*0.1,R*(1.6+big),big*0.55);C.globalCompositeOperation='source-over';C.globalAlpha=big*0.22;C.fillStyle='#ffe9d0';C.fillRect(0,0,W,H);} // 결정타
      C.globalAlpha=1;},
    redgiant(sh,u,t,dt,cx,cy,m){starfield(0.6);const kz=0.56,R=m*kz*(0.05+easeO(u)*0.62)*(1+0.012*Math.sin(elapsed*1.2)),gx=cx+m*(W>H*1.1?0.02:-0.12),LL=[-0.98,0,0.196];
      corona(gx,cy,R*2.1,[[0,'rgba(255,190,120,0.55)'],[0.47,'rgba(255,120,50,0.34)'],[0.62,'rgba(214,70,28,0.12)'],[1,'rgba(120,20,10,0)']],0.8);C.globalCompositeOperation='source-over';C.globalAlpha=1;drawSphere(gx,cy,R,{tex:getTex('giant'),rot:elapsed*0.008,limb:0.72});
      const ex=gx+m*0.60*kz,er=m*0.021,pa=clamp((ex+er*2-(gx+R))/(er*4),0,1),sc=sstep(0.25,0.6,u);
      if(pa>0){C.globalCompositeOperation='source-over';C.globalAlpha=pa;if(sc<1)drawSphere(ex,cy,er,{tex:getTex('earth'),rot:elapsed*0.03,light:LL,atm:[90,150,255],atmK:1-sc});if(sc>0){C.globalAlpha=pa*sc;drawSphere(ex,cy,er,{tex:getTex('molten'),rot:elapsed*0.03,light:LL});}if(pa<1){C.globalCompositeOperation='lighter';glow('hot',ex,cy,er*3,(1-pa)*pa*2.5);}}else fx('e','sn');C.globalAlpha=1;},
    wd(sh,u,t,dt,cx,cy,m){starfield(0.7);nebDraw('pn',2,cx,cy,m*(0.44+u*0.12),1-u*0.35,0);degenStar(cx,cy,m*0.007);C.globalAlpha=1;},
    dimgal(sh,u,t,dt,cx,cy,m){starfield(0.35*(1-u));const G=galaxyModel('home','spiral'),R=m*0.46,ti=0.80,f=sstep(0.04,0.50,u);drawGalaxy(G,cx,cy,R,ti,0,elapsed,{dim:1-f});drawStars(G,cx,cy,R,ti,elapsed,{dim:0.35+0.65*f,red:sstep(0.1,0.6,u),off:sstep(0.15,1,u)*0.90});},
    bdwarf(sh,u,t,dt,cx,cy,m){starfield(0.05);const R=m*0.16,T=lerp(5200,900,sstep(0,0.85,u)),c=bb(T),d=Math.pow(1-sstep(0,0.92,u),1.5);C.globalCompositeOperation='lighter';glow(T>4000?'warm':T>2400?'orange':'red',cx,cy,R*2.6,0.55*d);C.globalCompositeOperation='source-over';C.globalAlpha=1;
      drawSphere(cx,cy,R,{tex:SPC.moon2||(SPC.moon2={k:'ice',seed:9,red:0.1}),rot:elapsed*0.01,light:[-0.6,0.5,0.62],dim:0.10});C.globalAlpha=d;drawSphere(cx,cy,R,{tex:getTex('star',[1,2,3].map((_,i)=>Math.round(c[i]/24)*24).join(',')),rot:elapsed*0.01,limb:0.5,dim:Math.max(0.05,d)});C.globalAlpha=1;},
    evap(sh,u,t,dt,cx,cy,m){starfield(0.06);drawStars(galaxyModel('home','spiral'),cx,cy,m*0.42,0.86,elapsed,{dim:0.7,red:1,off:0.35,out:easeO(u)*0.95});drawBH(cx,cy,m*0.022,elapsed,{disk:0.10+0.45*sstep(0.35,0.9,u),T:5200});C.globalAlpha=1;},
    decay(sh,u,t,dt,cx,cy,m){const R=m*0.17;starfield(0.03);corona(cx,cy,R*2.2,[[0,'rgba(150,170,255,0.30)'],[1,'rgba(0,0,0,0)']],0.4+0.5*Math.min(1,u*2));C.globalCompositeOperation='source-over';drawSphere(cx,cy,R,{tex:SPC.moon2||(SPC.moon2={k:'ice',seed:9,red:0.1}),rot:elapsed*0.01,light:[-0.6,0.5,0.62],dim:0.35,dissolve:u*1.05});decayParticles(cx,cy,R,90,m*0.75,0.75*sstep(0,0.15,u));C.globalCompositeOperation='lighter';
      for(let i=0;i<400;i++){const v=(u*1.5+hash(i))%1;if(hash(i*3)>u*1.2)continue;const a=hash(i*5)*TAU,rr=R*(0.6+v*2.5);C.globalAlpha=0.6*(1-v);C.fillStyle=i%2?'#ffd2f0':'#cfe6ff';C.fillRect(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,1.5,1.5);}C.globalAlpha=1;},
    evaporate(sh,u,t,dt,cx,cy,m){const hk=Math.pow(u,6),R=m*(sh.small?0.05:0.08)*(1-Math.pow(u,4)*0.98);
      if(u<0.93){starfield(0.04);corona(cx,cy,R*2.7,[[0,'rgba(0,0,0,0)'],[0.36,'rgba(255,251,235,0.55)'],[0.5,'rgba(245,158,11,0.45)'],[0.8,'rgba(180,83,9,0.12)'],[1,'rgba(0,0,0,0)']],0.6);drawBH(cx,cy,R,elapsed,{disk:0,hawking:hk});hawkParticles(cx,cy,R,26+Math.round(hk*60),m*0.32,'253,224,71',0.55+hk*0.45);}
      else{fx('h','bigsn');const v=(u-0.93)/0.07;C.globalCompositeOperation='lighter';glow('hot',cx,cy,m*0.3*v+4,1-v*0.7);C.globalAlpha=sstep(0,0.18,v)*(1-v)*0.75;C.fillStyle='#fff';C.fillRect(0,0,W,H);}
      C.globalCompositeOperation='lighter';for(let i=0;i<120;i++){const v=(elapsed*0.3+hash(i))%1,a=hash(i*3)*TAU,rr=R*1.2+v*m*0.4;C.globalAlpha=(0.15+hk*0.6)*(1-v);C.fillStyle='#e9eeff';C.fillRect(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,1.2,1.2);}C.globalAlpha=1;},
    /* ---- 화이트홀 · 웜홀 (물리 법칙 '가설적 시공간') ---- */
    whitehole(sh,u,t,dt,cx,cy,m){starfield(0.45);const bn=sh.bounce,R=m*0.05;let w=1;
      if(bn){const b=sstep(0.18,0.32,u);if(u<0.32){drawBH(cx,cy,R*(1-b*0.7),elapsed,{disk:1-b});C.globalCompositeOperation='lighter';glow('white',cx,cy,R*(1+b*3),b*0.6);}
        if(u>=0.3){fx('x','bigsn');const v=sstep(0.3,0.36,u)*(1-sstep(0.36,0.55,u));C.globalCompositeOperation='lighter';C.globalAlpha=v*0.65;C.fillStyle='#fff';C.fillRect(0,0,W,H);}w=sstep(0.3,0.42,u);}
      else{fx('x','bigsn');w=sstep(0,0.12,u);}
      const col=sh.bounce?1:1-sstep(0.78,0.92,u); // 원시 화이트홀: 이어들리 불안정성으로 끝에 블랙홀로 무너짐
      if(w>0&&col>0){const a=w*col;C.globalCompositeOperation='lighter';
        glow('blue',cx,cy,m*0.35,0.35*a);glow('white',cx,cy,R*3.2,0.95*a);
        /* 시간을 거꾸로 돌린 블랙홀: 원반의 물질은 안에서 밖으로 나선을 그리며 빠져나가고, 껍질은 사방으로 퍼짐. 들어갈 수는 없고 나오기만 함 */
        plBegin(1440);for(let i=0;i<5200;i++){const v=(hash(i*3)+elapsed*0.12)%1,rr=R*(0.9+v*9.5),th=hash(i*7)*TAU-elapsed*(1.6/Math.sqrt(rr/R))-v*3.4,l=a*0.75*(1-v)*(1-v)*(0.4+1.4*hash(i*19));plDot(cx+Math.cos(th)*rr,cy+Math.sin(th)*rr*0.22,l*lerp(1,0.55,v),l*lerp(1,0.78,v),l*1.1);}
        for(let i=0;i<6500;i++){const v=(hash(i*11)+elapsed*0.16)%1,ph=hash(i*13)*TAU+elapsed*0.1,ct=hash(i*17)*2-1,st2=Math.sqrt(1-ct*ct),rr=R*0.8+v*m*0.62*(0.7+0.3*hash(i*23)),z=st2*Math.sin(ph),pz=1/(1.6-z*0.4),l=a*0.55*Math.pow(1-v,1.6)*pz*(0.3+1.6*hash(i*29)**3);plDot(cx+st2*Math.cos(ph)*rr*pz,cy+(ct*0.9+z*0.15)*rr*pz,l*lerp(1,0.5,v),l*lerp(1,0.76,v),l*1.15);}plEnd(1.5);glow('white',cx,cy,R*1.5,a);spikes(cx,cy,R*6,0.4*a,'214,232,255');}
      if(!sh.bounce&&u>0.8){const k=sstep(0.8,0.95,u);drawBH(cx,cy,R*0.8*k,elapsed,{disk:k*0.8});}
      C.globalAlpha=1;C.globalCompositeOperation='source-over';},
    wormhole(sh,u,t,dt,cx,cy,m){starfield(0.35);fx('w','gw');
      const el=0.42,sE=Math.sin(el),cE=Math.cos(el),Ro=m*0.55,HZ=m*0.3,yaw=elapsed*0.08;
      const brk=sh.cpc?sstep(0.55,0.8,u):0,b=m*0.06*(1-brk*0.97); // 연대기 보호: 진공 요동이 커지며 목이 끊어짐
      const zOf=r=>HZ*Math.log(r/b+Math.sqrt(r*r/(b*b)-1))/Math.log(Ro/b+Math.sqrt(Ro*Ro/(b*b)-1)); // 플람 포물면처럼 r = b·cosh(z/b) 형태의 매립 도형
      const P=(r,ph,s)=>{const z=s*zOf(Math.max(r,b*1.0001)),a=ph+yaw;return[cx+r*Math.cos(a),cy+r*Math.sin(a)*sE-z*cE];};
      C.globalCompositeOperation='lighter';C.lineWidth=1;
      const NR=14,NP=28;
      for(const s of[1,-1]){for(let k=0;k<=NR;k++){const r=b*Math.pow(Ro/b,k/NR),z=s*zOf(Math.max(r,b*1.0001));C.globalAlpha=(k===0?0.9:0.32)*(1-brk*0.5);C.strokeStyle=k===0?'rgb(200,170,255)':'rgb(140,120,230)';C.beginPath();C.ellipse(cx,cy-z*cE,r,r*sE,0,0,TAU);C.stroke();}
        C.globalAlpha=0.22;C.strokeStyle='rgb(140,120,230)';for(let j=0;j<NP;j++){const ph=j*TAU/NP;C.beginPath();for(let k=0;k<=NR;k++){const q=P(b*Math.pow(Ro/b,k/NR),ph,s);k?C.lineTo(q[0],q[1]):C.moveTo(q[0],q[1]);}C.stroke();}}
      // 양쪽 시트 위의 두 은하 (먼 두 곳)
      const GA=galaxyModel('wmA','spiral'),GB=galaxyModel('wmB','spiral'),pa=P(Ro*0.78,Math.PI*0.9-yaw,1),pb=P(Ro*0.78,-Math.PI*0.1-yaw,-1);
      drawGalaxy(GA,pa[0],pa[1],m*0.12,1.14,0.3,elapsed,{pa:0});drawGalaxy(GB,pb[0],pb[1],m*0.12,1.14,-0.4,elapsed,{pa:0});
      C.globalCompositeOperation='lighter';glow('gas',cx,cy,b*3.5,0.5*(1-brk));
      // 목을 지나가는 빛(또는 문명의 우주선)
      if(!sh.cpc||u<0.55){const s0=(u*1.6)%1,tr=[];for(let k=0;k<14;k++){const ss=s0-k*0.012;if(ss<0)break;const top=ss<0.5,f=top?1-ss*2:(ss-0.5)*2,r=b+(Ro*0.78-b)*f*f;tr.push(P(r,top?Math.PI*0.9-yaw:-Math.PI*0.1-yaw,top?1:-1));}
        const cl=sh.civ?'hsl('+Math.round(sh.civ.hue||150)+',90%,70%)':'#fff4d6';tr.forEach((q,k)=>{C.globalAlpha=1-k/14;C.fillStyle=cl;const z=k?1.5:3;C.fillRect(q[0]-z/2,q[1]-z/2,z,z);});if(tr[0])glow(sh.civ?'green':'white',tr[0][0],tr[0][1],m*0.025,0.8);}
      if(sh.cpc&&u>0.4){const v=sstep(0.4,0.8,u);for(let i=0;i<500;i++){const a=hash(i*5)*TAU+elapsed*(hash(i)*4-2),rr=m*0.06*(0.4+hash(i*9)*1.4)*(1+Math.sin(elapsed*9+i)*0.2*v);C.globalAlpha=0.5*v*hash(i*7+Math.floor(elapsed*20));C.fillStyle=i%2?'#ffc8f0':'#ffffff';C.fillRect(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*sE,1.5,1.5);}
        if(u>0.78){fx('c','bigsn');const f=sstep(0.78,0.82,u)*(1-sstep(0.84,1,u));C.globalAlpha=f*0.7;C.fillStyle='#fff';C.fillRect(0,0,W,H);}}
      C.globalAlpha=1;C.globalCompositeOperation='source-over';},
    /* ---- 추가 장면 ---- */
    nursery(sh,u,t,dt,cx,cy,m){fx('n','birth');const N=nebPic('hii',5);starfield(0.35);if(!N)return; // 별 탄생 영역: 빛나는 가스, 어두운 먼지 기둥, 차례로 켜지는 어린 별
      const k=Math.max(W/N.cv.width,H/N.cv.height)*(1.02+0.07*u),w=N.cv.width*k,h=N.cv.height*k,x0=cx-w/2+m*0.02*(u-0.5),y0=cy-h/2-m*0.02*(u-0.5);C.globalCompositeOperation='source-over';C.globalAlpha=1;C.imageSmoothingQuality='high';C.drawImage(N.cv,x0,y0,w,h);
      C.globalCompositeOperation='lighter';const L=N.sl,z=m/900;for(let i=0;i<L.length;i+=7){const n=i/7,on=n<150?sstep(n/150*0.72,n/150*0.72+0.10,u):1;if(on<=0)continue;const x=x0+L[i]*w,y=y0+L[i+1]*h,a=L[i+3]*on,r=L[i+2]*z;if(x<-20||y<-20||x>W+20||y>H+20)continue;const s=L[i+6]>0.99?'blue':L[i+6]>0.85?'white':'warm';glow(s,x,y,r*(n<150?4.2:3.0)*(1+1.2*(on<1?1-on:0)),a);if(n<150&&L[i+2]>1.5)spikes(x,y,r*15,0.55*a,'205,220,255');}
      C.globalAlpha=1;},
    disk(sh,u,t,dt,cx,cy,m){starfield(0.7);const tl=0.42,R=m*0.48,an=-0.22,op=[0,1,2,3].map(k=>sstep(0.10+k*0.14,0.42+k*0.14,u)),ca=Math.cos(an),sa=Math.sin(an);
      const plan=front=>{for(let k=0;k<4;k++){const o=op[k];if(o<=0.05)continue;const r=R*DGAP[k][0],th=elapsed*0.10/Math.pow(DGAP[k][0],1.5)+k*2.1;if((Math.sin(th)>0)!==front)continue;const X=r*Math.cos(th),Y=r*Math.sin(th)*tl,x=cx+X*ca-Y*sa,y=cy+X*sa+Y*ca;C.globalCompositeOperation='lighter';glow('orange',x,y,m*0.018,0.55*o);glow('hot',x,y,m*0.006,0.9*o);}};
      diskHalf(cx,cy,R,tl,an,op,1,false);plan(false);for(const s of[-1,1])drawJetThin(cx,cy,m*0.34*(1-0.5*u),an+(s>0?Math.PI:0),0.40*(1-u*0.6));C.globalCompositeOperation='lighter';glow('gold',cx,cy,m*0.13,0.75);glow('hot',cx,cy,m*0.030,1);spikes(cx,cy,m*0.12,0.5,'255,236,206');diskHalf(cx,cy,R,tl,an,op,1,true);diskGrain(cx,cy,R,tl,an,op,1);plan(true);C.globalAlpha=1;},
    pulsar(sh,u,t,dt,cx,cy,m){starfield(0.6);nebDraw('snr',2,cx,cy,m*(0.50+u*0.06),0.95,0.25);C.globalCompositeOperation='lighter';
      const spin=elapsed*5,ax=0.42,bx=Math.cos(spin)*0.62,by=-0.70,bz=Math.sin(spin)*0.62; /* 안쪽 고리와 제트 (찬드라가 본 게성운 중심) */
      C.save();C.translate(cx,cy);C.rotate(ax);for(let k=0;k<3;k++){const ph=(k/3+elapsed*0.05)%1,r=m*(0.030+0.085*ph);for(const [w,al] of [[0.020,0.06],[0.010,0.10],[0.004,0.12]]){C.globalAlpha=al*Math.sin(Math.PI*ph);C.strokeStyle='rgb(170,205,255)';C.lineWidth=m*w;C.beginPath();C.ellipse(0,0,r,r*0.42,0,0,TAU);C.stroke();}}C.restore();
      for(const sd of[1,-1]){const dx=bx*sd,dy=by*sd,ln=Math.hypot(dx,dy)||1,L=m*0.55*ln,br=0.12+0.62*Math.pow(clamp(bz*sd*0.9+0.45,0,1),2),ux=dx/ln,uy=dy/ln,w=L*0.055,g=C.createLinearGradient(cx,cy,cx+ux*L,cy+uy*L);g.addColorStop(0,'rgba(210,228,255,'+br+')');g.addColorStop(0.5,'rgba(150,190,255,'+br*0.35+')');g.addColorStop(1,'rgba(120,170,255,0)');C.globalAlpha=1;C.fillStyle=g;C.beginPath();C.moveTo(cx,cy);C.lineTo(cx+ux*L-uy*w,cy+uy*L+ux*w);C.lineTo(cx+ux*L+uy*w,cy+uy*L-ux*w);C.fill();}
      const pu=Math.pow(Math.max(0,Math.sin(spin)),24);glow('blue',cx,cy,m*0.07,0.55);glow('white',cx,cy,m*(0.018+pu*0.06),1);spikes(cx,cy,m*(0.06+pu*0.12),0.4+pu*0.4,'214,230,255');C.globalAlpha=1;},
    tde(sh,u,t,dt,cx,cy,m){starfield(0.6);const s=m*0.0165,q=0.44;let T=sh._d;const want=u<0.30?lerp(40,142,u/0.30):142+Math.pow((u-0.30)/0.70,1.25)*760;if(!T||T.t>want+4)T=sh._d=tdNew(14000); // 조석 파괴 사건
      const t0=performance.now();while(T.t<want&&performance.now()-t0<(want-T.t>60?26:9))tdStep(T,T.t<190?0.25:0.5);const an=-0.18,ca=Math.cos(an),sa=Math.sin(an),PR=(x,y,z)=>{const X=x*s,Y=-(y*q-z*0.9)*s;return[cx+X*ca-Y*sa,cy+X*sa+Y*ca];},ds=sstep(330,860,T.t);
      if(!T.fr){const p=PR(T.S.x,T.S.y,0),R=T.S.R*s,k=sstep(16,7.6,T.r),a=Math.atan2(-(T.S.y*q),T.S.x)+an;drawBH(cx,cy,s*2.6,elapsed,{disk:0});C.globalCompositeOperation='lighter';glow('gold',p[0],p[1],R*4,0.6);C.save();C.translate(p[0],p[1]);C.rotate(a);C.scale(1+0.5*k,1-0.12*k);C.rotate(-a);C.globalCompositeOperation='source-over';C.globalAlpha=1;drawSphere(0,0,R,{tex:getTex('star',SUNC),rot:elapsed*0.05,limb:0.6});C.restore();spikes(p[0],p[1],R*4,0.35,'255,240,220');}
      else{fx('t','sn');const age=T.t-T.tf,fade=1/(1+age/260),f=Math.max(0,1-age/26);C.globalCompositeOperation='lighter';if(f>0)glow('hot',cx,cy,m*0.16,f*0.8);if(ds>0)glow('blue',cx,cy,m*0.42,0.35*ds);drawBH(cx,cy,s*2.6,elapsed,{disk:ds,T:9000,inc:1.25});
        for(const [w,ii,ex,kk,ra,rb] of [[80,3,0.8,0.050,20,60],[190,2,0.8,0.16,9,34],[460,1,0.8,0.26,0,26],[1300,0,0.9,0.20,0,14]]){plBegin(w,ii); /* 성긴 곳은 크고 흐린 덩이로, 빽빽한 곳은 잘게 그려 기체처럼 보이게 함 */for(let i=0;i<T.n;i++){if(!T.a[i])continue;const x=T.x[i],y=T.y[i],r2=x*x+y*y,rq=Math.sqrt(r2);if(y>0&&r2<30&&ds>0.2)continue;const lw=(ra?sstep(ra*0.5,ra,rq):1)*(ii===3?1:1-0.96*sstep(rb*0.7,rb*1.6,rq));if(lw<0.02)continue;const P=PR(x,y,T.z[i]+(hash(i*5)-0.5)*0.5*Math.min(4,age/60)),h=clamp(T.h[i]*1.6,0,1),l=kk*lw*(0.55+0.9*fade+0.8*h)*(1-0.55*ds*(r2<500?1:0))*(r2>300?Math.pow(300/r2,0.45):1);plDot(P[0],P[1],l*lerp(1,0.80,h),l*lerp(0.56,0.88,h),l*lerp(0.26,1.1,h));}plEnd(ex);}}
      C.globalAlpha=1;},
    wr(sh,u,t,dt,cx,cy,m){starfield(0.7);nebDraw('wr',2,cx,cy,m*(0.50+u*0.08),0.95,0.1);const R=m*0.030; // 울프-레이에 별: 강한 항성풍이 만든 거품
      plBegin(900,0);for(let i=0;i<5200;i++){const c=2*hash(i*3)-1,s=Math.sqrt(1-c*c),a=hash(i*7)*TAU,p=(hash(i*11)+elapsed*0.10)%1,r=R*(1+11*p),b=0.30*(1-p)*(1-p);plDot(cx+Math.cos(a)*s*r,cy+c*r,b*0.72,b*0.86,b*1.15);}plEnd(1.2);
      C.globalCompositeOperation='lighter';glow('blue',cx,cy,R*6,0.75);glow('white',cx,cy,R*2.6,0.6);C.globalCompositeOperation='source-over';C.globalAlpha=1;drawSphere(cx,cy,R,{tex:getTex('star',HOTC),rot:elapsed*0.06,limb:0.30});spikes(cx,cy,R*8,0.6,'208,222,255');C.globalAlpha=1;},
    lens(sh,u,t,dt,cx,cy,m){const P=lensPic();starfield(0.12);if(!P)return; // 은하단과 중력 렌즈: 렌즈 방정식을 풀어 그린 그림
      const k=Math.max(W/P.width,H/P.height)*(1.02+0.10*u),wd=P.width*k,h=P.height*k;C.globalCompositeOperation='lighter';C.globalAlpha=1;C.imageSmoothingQuality='high';C.drawImage(P,(W-wd)/2,(H-h)/2,wd,h);C.globalAlpha=1;},
    engine(sh,u,t,dt,cx,cy,m){starfield(0.5,3);fx('g','civ');const R=m*0.1,sx=cx-m*0.14+easeO(u)*m*0.16,Rm=R*2.5,cover=sstep(0.03,0.6,u),hue=Math.round(sh.civ.hue||150); // 스텔라 엔진: 한쪽을 가린 거울이 복사압을 몰아 항성을 민다
      C.globalCompositeOperation='lighter';glow('gold',sx,cy,R*4.2,0.6);
      {const L=m*0.7,g=C.createLinearGradient(sx,cy,sx-L,cy);g.addColorStop(0,'rgba(255,225,160,'+0.5*cover+')');g.addColorStop(1,'rgba(255,190,110,0)');C.fillStyle=g;C.beginPath();C.moveTo(sx,cy-R*0.9);C.lineTo(sx-L,cy-R*3.2);C.lineTo(sx-L,cy+R*3.2);C.lineTo(sx,cy+R*0.9);C.fill();}
      const panel=front=>{for(let i=0;i<5200;i++){if(hash(i*3)>cover)continue;const phi=Math.acos(1-hash(i*7)*0.62),psi=hash(i*11)*TAU,z=Math.sin(phi)*Math.sin(psi);if((z>0)!==front)continue;
          const x=sx+Rm*Math.cos(phi)+z*Rm*0.22,y=cy+Rm*Math.sin(phi)*Math.cos(psi),pz=R/44,gl=hash(i+((elapsed*3)|0))<0.004;C.globalAlpha=front?0.9:0.75;C.fillStyle=gl?'#fff':front?'#3a3128':'#f1cf8e';C.fillRect(x-pz,y-pz*0.8,pz*1.8,pz*1.5);}};
      C.globalCompositeOperation='source-over';panel(false);drawSphere(sx,cy,R,{tex:getTex('star',SUNC),rot:elapsed*0.03,limb:0.6});panel(true);
      C.globalCompositeOperation='lighter';for(let k=0;k<3;k++){const a=elapsed*(0.5-k*0.12)+k*2,rr=R*(3.6+k*1.3);glow(k?'blue':'warm',sx+Math.cos(a)*rr,cy+Math.sin(a)*rr*0.28,m*0.008,0.9);}
      {const jt=cover*sstep(0.2,0.45,u);if(jt>0){C.globalCompositeOperation='lighter';C.lineCap='round'; // 반대쪽으로 뿜는 플라스마 분사(추력)
        for(let i=0;i<180;i++){const ph=(elapsed*1.1+hash(i*3))%1,spread=(hash(i*7)-0.5)*(0.04+ph*0.22),L2=m*0.9*ph,x=sx-R*1.05-L2,y=cy+spread*L2*1.4+Math.sin(elapsed*9+i)*ph*m*0.004;
          C.globalAlpha=jt*(1-ph)*0.8;C.strokeStyle=ph<0.25?'#ffffff':ph<0.6?'#a8d4ff':'#7a7cff';C.lineWidth=1+(1-ph)*2.5;C.beginPath();C.moveTo(x,y);C.lineTo(x+m*0.03*(1-ph),y);C.stroke();}
        glow('white',sx-R*1.15,cy,R*0.6,jt);glow('blue',sx-R*1.6,cy,R*1.4,jt*0.6);streak(sx-R*1.1,cy,m*0.6,jt*0.6,'170,200,255');C.lineCap='butt';}
       const bs=cover*sstep(0.35,0.6,u);if(bs>0){C.globalCompositeOperation='lighter';for(let k=0;k<3;k++){C.globalAlpha=bs*(0.35-k*0.09);C.strokeStyle=k?'#ffcf8a':'#fff1d6';C.lineWidth=2.5-k*0.6;C.beginPath(); // 앞쪽 성간 물질과 부딪혀 생기는 활 모양 충격파
          for(let j=-20;j<=20;j++){const yy=j/20,x=sx+Rm*(1.45+k*0.25)-Math.pow(Math.abs(yy),1.6)*Rm*(0.9+k*0.3)+Math.sin(elapsed*2+j*0.4)*m*0.002,y=cy+yy*Rm*(1.5+k*0.3);j===-20?C.moveTo(x,y):C.lineTo(x,y);}C.stroke();}}}
      C.globalAlpha=0.5*cover;C.strokeStyle='hsl('+hue+',80%,65%)';C.lineWidth=1;C.setLineDash([6,8]);C.beginPath();C.moveTo(sx+Rm*1.2,cy);C.lineTo(sx+Rm*1.2+m*0.25,cy);C.stroke();C.setLineDash([]);C.globalAlpha=1;},
    brain(sh,u,t,dt,cx,cy,m){starfield(0.5);fx('g','civ');const R=m*0.06; // 매트리오시카 브레인: 겹겹의 껍질
      C.globalCompositeOperation='lighter';glow('red',cx,cy,m*0.55,0.25*sstep(0.3,1,u));glow('gold',cx,cy,R*4,0.6*(1-u*0.5));
      const shell=(k,front)=>{const Rk=R*(1.9+k*1.25),cov=sstep(k*0.2,k*0.2+0.38,u);if(cov<=0)return;const N=4200+k*3000,rot=elapsed*(0.22/(k+1))*(k%2?1:-1),cr=Math.cos(rot),sr=Math.sin(rot),ti=0.35+k*0.12,ct=Math.cos(ti),st=Math.sin(ti),pz=Rk*0.0125;
        C.globalCompositeOperation='source-over';for(let i=0;i<N;i++){if(hash(i*3+k*101)>cov*0.72)continue;const y0=1-2*(i+0.5)/N,r0=Math.sqrt(1-y0*y0),a=i*2.399963,x1=r0*Math.cos(a)*cr-r0*Math.sin(a)*sr,z1=r0*Math.cos(a)*sr+r0*Math.sin(a)*cr,y2=y0*ct-z1*st,z2=y0*st+z1*ct;if((z2>0)!==front)continue;
          const gl=hash(i+k*31+((elapsed*5)|0))<0.004;C.globalAlpha=front?0.92:0.55;C.fillStyle=gl?'#fff4dc':front?['#4a3018','#48201a','#3a141c','#2a0e18'][k]:['#ffcf8a','#ff9a5a','#e0553f','#a02a38'][k];C.fillRect(cx+x1*Rk-pz,cy+y2*Rk-pz,pz*1.9,pz*1.9);}};
      for(let k=3;k>=0;k--)shell(k,false);C.globalCompositeOperation='source-over';drawSphere(cx,cy,R,{tex:getTex('star',SUNC),rot:elapsed*0.03,limb:0.6});for(let k=0;k<4;k++)shell(k,true);C.globalAlpha=1;},
    darkage(sh,u,t,dt,cx,cy,m){starfield(0.6);const c=sh.civ,R=m*0.3,L=[-0.72,0.12,0.42],lt=Math.hypot(...L),LL=L.map(x=>x/lt),hue=Math.round(c.hue||150); // 문명의 퇴보: 밤의 불빛이 꺼져 감
      const k=sh.back?1-sstep(0.08,0.45,u)*(1-sstep(0.62,0.95,u)):1-sstep(0.08,0.7,u);if(u>0.1)fx('k','fade');
      C.globalCompositeOperation='lighter';glow('warm',-W*0.02,cy-m*0.1,m*0.5,0.3);C.globalCompositeOperation='source-over';
      civBall(c,t,cx,cy,R,{nightK:1.5*k+0.001,rot:elapsed*0.02,light:LL});
      C.globalCompositeOperation='lighter';for(let i=0;i<60;i++){const on=clamp(k*60-i,0,1);if(on<=0)continue;const a=hash(i*5)*TAU+elapsed*(0.3+hash(i)*0.4),rr=R*(1.15+hash(i*3)*0.5);C.globalAlpha=0.8*on;C.fillStyle=sh.earth?'#ffe6b0':'hsl('+((hue+180)%360)+',90%,75%)';C.fillRect(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*0.3,1.5,1.5);}
      for(let i=0;i<14;i++){const ph=(hash(i*9)+elapsed*0.12)%1,a=hash(i*17)*TAU,d=1-k;if(d<=0.1)break;const r0=R*(1.35-ph*0.36),x=cx+Math.cos(a)*r0,y=cy+Math.sin(a)*r0*0.5;C.globalAlpha=d*0.7*Math.sin(ph*Math.PI);C.strokeStyle='#ffb070';C.lineWidth=1.2;C.beginPath();C.moveTo(x,y);C.lineTo(x+Math.cos(a)*R*0.05,y+Math.sin(a)*R*0.025);C.stroke();glow('orange',x,y,R*0.04,d*0.8*Math.sin(ph*Math.PI));} // 버려진 궤도 시설의 추락
      {const d=1-k;if(d>0.05){for(let i=0;i<26;i++){const a=hash(i*71)*TAU,rr=R*0.92*Math.sqrt(hash(i*73)),x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;if(x>cx+R*0.25)continue;const f=0.5+0.5*Math.sin(elapsed*(3+hash(i)*4)+i); // 밤 쪽에서 타오르는 불길
          glow('red',x,y,R*0.07*(0.6+f*0.6),d*0.55*f);glow('orange',x,y,R*0.025,d*0.7*f);}
        C.globalCompositeOperation='source-over';const vg=C.createRadialGradient(cx,cy,R*0.9,cx,cy,Math.hypot(W,H)*0.6);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(20,4,0,'+0.55*d+')');C.globalAlpha=1;C.fillStyle=vg;C.fillRect(0,0,W,H);C.globalCompositeOperation='lighter';}}
      C.globalAlpha=1;},
    timewarp(sh,u,t,dt,cx,cy,m){const c=sh.civ,R=m*0.24,rev=sstep(0.18,0.45,u)*(1-sstep(0.78,0.95,u)),hue=Math.round(c.hue||150),L=[0.8,0.2,0.55],lt=Math.hypot(...L),LL=L.map(x=>x/lt); // 시간 역행
      starfield(0.6);sh._r=(sh._r==null?0:sh._r)+dt*(0.05-rev*0.7);if(rev>0.3)fx('w','cosmo');
      C.globalCompositeOperation='lighter';C.strokeStyle='#a9b6ff';for(let k=0;k<5;k++){const ph=((k/5-elapsed*0.16)%1+1)%1,rr=R*(1.12+ph*2.6),al=rev*0.30*ph*(1-ph)*4;for(let g=0;g<4;g++){C.globalAlpha=al*[0.30,0.20,0.12,0.07][g];C.lineWidth=m*[0.006,0.016,0.034,0.060][g];C.beginPath();C.arc(cx,cy,rr,0,TAU);C.stroke();}} // 안쪽으로 되감기는 물결
      const o={nightK:1.3,rot:sh._r,light:LL};
      C.globalCompositeOperation='source-over';C.globalAlpha=1;civBall(c,t,cx,cy,R,o);
      if(rev>0.05){C.globalCompositeOperation='lighter';for(const sd of[-1,1]){C.globalAlpha=0.13*rev;o.rot=sh._r+sd*0.03*rev;civBall(c,t,cx+sd*R*0.07*rev,cy,R,o);}}
      const fl=sstep(0.74,0.8,u)*(1-sstep(0.8,0.98,u));if(fl>0){C.globalAlpha=fl*0.5;C.fillStyle='#e9dcff';C.fillRect(0,0,W,H);}C.globalAlpha=1;},
    ftl(sh,u,t,dt,cx,cy,m){const w=sstep(0.12,0.5,u)*(1-sstep(0.84,1,u)),hue=Math.round(sh.civ.hue||150);starfield(0.6*(1-w*0.9));if(w>0.3)fx('f','swell'); // 초광속 항행
      sh._p=(sh._p||0)+dt*(0.08+w*1.4);C.globalCompositeOperation='lighter';
      for(let i=0;i<900;i++){const a=hash(i*7)*TAU,ph=(hash(i*3)+sh._p*(0.5+hash(i)))%1,r0=m*(0.03+ph*ph*1.15),len=m*(0.003+w*0.4*ph*ph);C.globalAlpha=(0.2+0.6*w)*ph;C.strokeStyle=ph<0.35?'#bcd4ff':ph<0.7?'#ffffff':'#ffd9b8';C.lineWidth=0.6+ph*1.6;C.beginPath();C.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0*0.8);C.lineTo(cx+Math.cos(a)*(r0+len),cy+Math.sin(a)*(r0+len)*0.8);C.stroke();}
      glow('blue',cx,cy,m*(0.08+w*0.3),0.55*w);glow('white',cx,cy,m*0.03,0.5*w);
      const sx=cx+m*0.02*Math.sin(elapsed*0.7),sy=cy+m*0.16,S2=m*0.05;C.globalAlpha=0.35+0.4*w;C.strokeStyle='hsl('+hue+',85%,70%)';C.lineWidth=1.5;C.beginPath();C.ellipse(sx,sy,S2*(1.5+w*0.6),S2*(0.6-w*0.15),0,0,TAU);C.stroke(); // 워프 버블
      glow('teal',sx,sy+S2*0.25,S2*(0.5+w*0.5),0.8);C.globalCompositeOperation='source-over';C.globalAlpha=1;C.fillStyle='#10141c';C.beginPath();C.moveTo(sx,sy-S2*0.55);C.lineTo(sx+S2*0.28,sy+S2*0.25);C.lineTo(sx,sy+S2*0.12);C.lineTo(sx-S2*0.28,sy+S2*0.25);C.closePath();C.fill();C.strokeStyle='rgba(200,215,240,0.8)';C.lineWidth=1;C.stroke();C.globalAlpha=1;},
    tmach(sh,u,t,dt,cx,cy,m){const c=sh.civ,hue=Math.round(c.hue||150),L=[0.8,0.2,0.55],lt=Math.hypot(...L),LL=L.map(x=>x/lt); // 타임머신: 시계 고리 조립 → 시간 소용돌이 → 역사 되감기 → 섬광 → 새로 쓰인 시간선
      const asm=sstep(0.02,0.24,u),spin=sstep(0.16,0.4,u),vort=sstep(0.32,0.5,u)*(1-sstep(0.74,0.79,u)),fl=sstep(0.74,0.765,u)*(1-sstep(0.765,0.88,u)),aft=sstep(0.79,0.95,u);
      sh._r=(sh._r==null?0:sh._r)+dt*(0.05-vort*1.4);sh._s=(sh._s||0)+dt*(0.2+spin*2.5+vort*6);sh._q=(sh._q||0)+dt*(0.3+spin*2.2-vort*9);
      if(spin>0.2)fx('ta','swell');if(vort>0.3)fx('tb','cosmo');if(fl>0.05)fx('tc','bang');
      const shk=vort*m*0.004*(0.5+0.5*Math.sin(elapsed*37));cx+=shk*Math.sin(elapsed*53);cy+=shk*Math.cos(elapsed*47);
      const R=m*(0.19-0.025*vort),o={nightK:1.4,rot:sh._r,light:LL};
      starfield(0.55*(1-vort*0.85));C.globalCompositeOperation='lighter';
      if(vort>0){ // 시간 소용돌이: 안쪽으로 빨려 드는 다각형 터널과 로그 나선 빛줄기 (거꾸로 흐르는 시간)
        for(let k=0;k<28;k++){const ph=((k/28-sh._s*0.07)%1+1)%1,z=Math.pow(ph,2.2),rr=m*(0.05+z*1.35),rot=sh._s*0.12+ph*3.4;
          C.globalAlpha=vort*0.5*Math.sin(ph*Math.PI);C.strokeStyle='hsl('+Math.round(285-ph*100)+',90%,'+Math.round(55+ph*20)+'%)';C.lineWidth=0.6+z*3.2;C.beginPath();
          for(let j=0;j<=12;j++){const a=rot+j/12*TAU,x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr*0.86;j?C.lineTo(x,y):C.moveTo(x,y);}C.stroke();}
        C.lineCap='round';for(let i=0;i<260;i++){const ph=((hash(i*13+1)-sh._s*0.11*(0.6+hash(i*7+2)))%1+1)%1,d=m*(0.03+ph*ph*1.25),a=(i%6)/6*TAU+Math.log(d/m*25+1)*1.9-sh._s*0.3,d2=d*(1.06+ph*0.08),a2=a+0.05+ph*0.06;
          C.globalAlpha=vort*0.85*ph;C.strokeStyle=ph<0.45?'#c9a8ff':ph<0.8?'#a6ecff':'#fff1c9';C.lineWidth=0.6+ph*2;C.beginPath();C.moveTo(cx+Math.cos(a)*d,cy+Math.sin(a)*d*0.86);C.lineTo(cx+Math.cos(a2)*d2,cy+Math.sin(a2)*d2*0.86);C.stroke();}C.lineCap='butt';
        glow('gas',cx,cy,m*(0.3+0.4*vort),0.55*vort);glow('blue',cx,cy,m*0.6*vort,0.22*vort);}
      // 거대한 시계판: 바늘이 처음엔 앞으로, 소용돌이가 열리면 거꾸로 맹렬히 돈다
      const D=R*2.75,da=asm*(1-fl)*(1-aft*0.7);if(da>0){C.globalAlpha=0.22*da;C.strokeStyle='#d9c2ff';C.lineWidth=m*0.002;C.beginPath();C.arc(cx,cy,D,0,TAU*asm);C.stroke();
        for(let i=0;i<60;i++){const a=-Math.PI/2+i/60*TAU;if(i/60>asm)break;const l=i%5?0.025:0.06;C.globalAlpha=(i%5?0.25:0.55)*da;C.beginPath();C.moveTo(cx+Math.cos(a)*D,cy+Math.sin(a)*D);C.lineTo(cx+Math.cos(a)*D*(1-l),cy+Math.sin(a)*D*(1-l));C.stroke();}
        for(const hd of[[0.95,0.0035,1,'#fff1c9'],[0.7,0.006,1/12,'#ffd27a']]){const a=-Math.PI/2+sh._q*hd[2];C.globalAlpha=0.6*da*spin;C.strokeStyle=hd[3];C.lineWidth=m*hd[1];C.lineCap='round';C.beginPath();C.moveTo(cx+Math.cos(a)*R*1.05,cy+Math.sin(a)*R*1.05);C.lineTo(cx+Math.cos(a)*D*hd[0],cy+Math.sin(a)*D*hd[0]);C.stroke();C.lineCap='butt';glow('gold',cx+Math.cos(a)*D*hd[0],cy+Math.sin(a)*D*hd[0],m*0.02,0.6*da*spin);}}
      // 행성을 감싸는 태엽 고리 (뒤쪽 절반 → 행성 → 앞쪽 절반 순서로 그려 입체감)
      const RG=[[1.38,0.3,-0.38,'255,210,122',1],[1.64,0.36,0.24,'196,161,255',-1.6],[1.92,0.26,-0.12,'143,208,255',2.3],[2.25,0.4,0.5,'255,170,220',-0.8]];
      const rings=front=>{const ra=(1-fl)*(1-aft);for(let i=0;i<RG.length;i++){const g=RG[i],a0=sstep(0.02+i*0.04,0.14+i*0.04,u);if(a0<=0||ra<=0)continue;
          const rx=R*g[0]*(1+0.05*vort),ry=rx*g[1],tl=g[2]+0.12*Math.sin(elapsed*0.4+i),ct=Math.cos(tl),st=Math.sin(tl),s0=front?0:Math.PI;
          C.globalAlpha=(0.3+0.45*spin+0.25*vort)*ra*(front?1:0.5);C.strokeStyle='rgb('+g[3]+')';C.lineWidth=m*(0.002+0.0025*spin);C.beginPath();C.ellipse(cx,cy,rx,ry,tl,s0,s0+Math.PI*a0);C.stroke();
          for(let j=0;j<24;j++){const th=j/24*TAU+sh._q*g[4]*0.25,sn=Math.sin(th);if((sn>0)!==front)continue;
            const px=Math.cos(th)*rx,py=sn*ry,x=cx+px*ct-py*st,y=cy+px*st+py*ct,big=j%6===0;glow(big?'hot':'gold',x,y,m*(big?0.016:0.007)*(1+vort),(big?0.9:0.6)*ra*a0*(front?1:0.5));}}};
      rings(false);
      C.globalCompositeOperation='source-over';C.globalAlpha=1;civBall(c,t,cx,cy,R,o);
      if(vort>0.05){C.globalCompositeOperation='lighter';const r0=sh._r;for(let k=1;k<=2;k++){const a=sh._s*0.9+k*2.1;C.globalAlpha=0.32*vort/k;o.rot=r0+k*0.06*vort;civBall(c,t,cx+Math.cos(a)*R*0.12*k*vort,cy+Math.sin(a)*R*0.09*k*vort,R*(1+0.04*k),o);}o.rot=r0;} // 지나간 순간들의 잔상
      C.globalCompositeOperation='lighter';rings(true);
      if(vort>0.05){const yb=Math.pow(10,2+7*sstep(0.34,0.74,u));C.globalCompositeOperation='source-over';C.shadowColor='#b48cff';C.shadowBlur=m*0.03;symRewind(cx,cy-R*1.75,m*0.042,Math.min(1,vort*1.4),'#efe4ff');C.shadowBlur=0;C.globalAlpha=1;} // 거슬러 가는 시간
      C.globalCompositeOperation='lighter';
      if(fl>0){const sw=sstep(0.75,0.95,u);C.globalAlpha=fl*0.65;C.fillStyle='#efe4ff';C.fillRect(0,0,W,H);glow('hot',cx,cy,m*(0.2+sw*1.2),fl);
        C.globalAlpha=(1-sw)*0.9;C.strokeStyle='#ffe9b0';C.lineWidth=m*0.01*(1-sw)+1;C.beginPath();C.arc(cx,cy,R*(1.1+sw*5),0,TAU);C.stroke();
        C.lineCap='round';for(let i=0;i<70;i++){const a=hash(i*31+5)*TAU,d=R*(1.3+sw*(2+hash(i*17)*5)),l=R*0.12*(1-sw);C.globalAlpha=(1-sw)*0.9;C.strokeStyle=i%3?'#ffd27a':'#c4a1ff';C.lineWidth=1.6;C.beginPath();C.moveTo(cx+Math.cos(a)*d,cy+Math.sin(a)*d);C.lineTo(cx+Math.cos(a+0.08)*(d+l),cy+Math.sin(a+0.08)*(d+l));C.stroke();}C.lineCap='butt';} // 깨져 흩어지는 시간 고리 파편
      if(aft>0){const ex=R*1.55,ey=ex*0.3;C.globalAlpha=0.7*aft;C.strokeStyle='#ffe4a0';C.lineWidth=m*0.003;C.beginPath();C.ellipse(cx,cy,ex,ey,-0.18,0,TAU*aft);C.stroke(); // 새로 쓰인 시간선
        for(let i=0;i<40;i++){const v=((elapsed*0.12+hash(i*7))%1),a=hash(i*11)*TAU,d=R*(1.1+v*1.6);C.globalAlpha=aft*(1-v)*0.8;glow('gold',cx+Math.cos(a)*d,cy+Math.sin(a)*d*0.7,m*0.006,aft*(1-v));}
        if(u<0.9&&hash(Math.floor(elapsed*20))>0.75){C.globalAlpha=0.25;o.rot=sh._r+0.15;civBall(c,t,cx+R*0.05,cy,R,o);o.rot=sh._r;}} // 고쳐 쓴 역사의 잔떨림
      C.globalAlpha=1;},
    truman(sh,u,t,dt,cx,cy,m){const c=sh.civ,hue=Math.round(c.hue||150),L=[0.8,0.2,0.55],lt=Math.hypot(...L),LL=L.map(x=>x/lt); // 트루먼 쇼: 각성 → 하늘이 무대 세트(격자 돔)로 드러남 → 화면(제4의 벽)을 두드려 금이 감 → "우리는 당신을 봅니다" → 모자이크로 숨어 버림
      const wake=sstep(0.03,0.2,u),grid=sstep(0.18,0.4,u),hit=[0.44,0.5,0.56].map(x=>sstep(x,x+0.025,u)),crack=(hit[0]+hit[1]+hit[2])/3,msg=sstep(0.56,0.62,u)*(1-sstep(0.74,0.78,u)),hide=sstep(0.74,0.92,u),gone=sh.civ.erased!=null?sstep(0.9,0.99,u):0;
      if(grid>0.2)fx('ua','swell');for(let i=0;i<3;i++)if(hit[i]>0.05)fx('uk'+i,i===2?'rip':'shadow');if(hide>0.05)fx('uh','crunch');
      let bump=0;for(let i=0;i<3;i++){const x=u-[0.44,0.5,0.56][i];if(x>0&&x<0.04)bump=Math.max(bump,1-x/0.04);}const sk=bump*m*0.012;cx+=sk*(hash(Math.floor(elapsed*60))-0.5)*2;cy+=sk*(hash(Math.floor(elapsed*60)+7)-0.5)*2;
      const R=m*0.17,o={nightK:0.8+1.2*wake,rot:elapsed*0.03,light:LL};
      starfield(0.6*(1-grid*0.6));C.globalCompositeOperation='lighter';
      if(grid>0){const yaw=elapsed*0.05,pitch=0.35,RD=m*0.95,cyw=Math.cos(yaw),syw=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),scan=(u-0.18)/0.22*H*1.3-H*0.15; // 하늘의 정체: 거대한 격자 돔 (무대 세트)
        const P=(la,lo)=>{let x=Math.cos(la)*Math.cos(lo),z=Math.cos(la)*Math.sin(lo),y=Math.sin(la);const x2=x*cyw-z*syw,z2=x*syw+z*cyw,y2=y*cp-z2*sp,z3=y*sp+z2*cp;return[cx+x2*RD,cy-y2*RD*0.92,z3];};
        C.lineWidth=1;const seg=(a,b)=>{const ym=(a[1]+b[1])/2,boost=Math.exp(-Math.pow((ym-scan)/(m*0.06),2));const al=grid*(0.12+0.3*(a[2]+b[2]>0?0.4:1))*(ym<scan+m*0.05?1:0)+boost*0.9*(1-sstep(0.4,0.5,u));if(al<=0.01)return;C.globalAlpha=Math.min(1,al);C.strokeStyle=boost>0.3?'#e8fbff':'#5fe3ff';C.beginPath();C.moveTo(a[0],a[1]);C.lineTo(b[0],b[1]);C.stroke();};
        for(let i=-5;i<=5;i++){const la=i/6*Math.PI/2;let p=P(la,0);for(let j=1;j<=48;j++){const q=P(la,j/48*TAU);seg(p,q);p=q;}}
        for(let j=0;j<24;j++){const lo=j/24*TAU;let p=P(-Math.PI/2,lo);for(let i=1;i<=24;i++){const q=P(-Math.PI/2+i/24*Math.PI,lo);seg(p,q);p=q;}}
        for(let i=0;i<70;i++){const la=(hash(i*3+1)-0.5)*Math.PI*0.9,lo=hash(i*5+2)*TAU,p=P(la,lo),on=hash(i*7+Math.floor(elapsed*3))>0.5;if(p[1]>scan)continue;C.globalAlpha=grid*(on?0.9:0.25);C.fillStyle=i%4?'#bff6ff':'#ffd27a';const s=m*0.004*(p[2]<0?1.5:0.9);C.fillRect(p[0]-s,p[1]-s,s*2,s*2);}} // 별이 사실은 무대 조명(픽셀)
      for(let k=0;k<6;k++){const ph=((elapsed*0.35+k/6)%1),rr=R*(1.05+ph*ph*6);C.globalAlpha=wake*(1-hide)*0.5*(1-ph);C.strokeStyle='hsl('+((hue+180)%360)+',90%,72%)';C.lineWidth=1+3*(1-ph);C.beginPath();C.arc(cx,cy,rr,0,TAU);C.stroke();} // 관찰자를 향해 퍼지는 신호
      glow('teal',cx,cy,R*(1.6+wake*0.8),0.35*wake*(1-hide));
      C.globalCompositeOperation='source-over';C.globalAlpha=1-gone;civBall(c,t,cx,cy,R,o);C.globalAlpha=1;
      C.globalCompositeOperation='lighter';{const ex=cx+R*0.25,ey=cy-R*0.15;for(let i=0;i<24;i++){const a=i/24*TAU+elapsed*0.2;C.globalAlpha=wake*(1-hide)*0.35*(0.5+0.5*Math.sin(elapsed*3+i));C.strokeStyle='#e9fdff';C.lineWidth=1;C.beginPath();C.moveTo(ex,ey);C.lineTo(ex+Math.cos(a)*m*0.6,ey+Math.sin(a)*m*0.6*0.7);C.stroke();}} // 행성에서 화면 쪽으로 겨눈 탐지 광선
      if(hide>0&&gone<1){const S=R*2.6,x0=cx-S/2,y0=cy-S/2,blk=Math.max(1,R*0.32*hide),n=Math.max(3,Math.round(S/blk)),cvs=C.canvas; // 정보 은폐: 행성이 모자이크로 가려짐
        const pc=sh._pc||(sh._pc=document.createElement('canvas'));pc.width=pc.height=n;const px=pc.getContext('2d');px.imageSmoothingEnabled=true;px.drawImage(cvs,Math.max(0,x0*DPR),Math.max(0,y0*DPR),S*DPR,S*DPR,0,0,n,n);
        C.globalCompositeOperation='source-over';C.imageSmoothingEnabled=false;C.globalAlpha=sstep(0,0.15,hide)*(1-gone);C.drawImage(pc,0,0,n,n,x0,y0,S,S);C.imageSmoothingEnabled=true;
        const keys=HIDE_KEYS.slice(0,6);
        for(let i=0;i<keys.length;i++){const k=sstep(0.76+i*0.025,0.8+i*0.025,u);if(k<=0)continue;const y=cy-R*1.1+i*R*0.44,bw=R*2.3*k,bx=cx-R*1.15;C.globalAlpha=0.92*(1-gone);C.fillStyle='#050608';C.fillRect(bx,y,bw,R*0.3);
          if(k>0.9)symBan(bx+R*0.24,y+R*0.15,R*0.1,0.9*(1-gone),'#ff6b6b');}C.globalAlpha=1;}
      if(gone>0){C.globalCompositeOperation='source-over';symDeleted(cx,cy,m*0.045,gone,'#ff6b6b');C.globalAlpha=1;}
      if(crack>0){const ox=cx+m*0.36,oy=cy-m*0.2;if(!sh._cr){sh._cr=[];for(let b=0;b<16;b++){let a=b/16*TAU+hash(b*9+1)*0.3,x=0,y=0;const pts=[[0,0]],ln=0.25+hash(b*5+3)*0.75;for(let s=0;s<9;s++){a+=(hash(b*41+s*7)-0.5)*0.6;const st2=m*0.07*ln*(0.6+hash(b*13+s));x+=Math.cos(a)*st2;y+=Math.sin(a)*st2;pts.push([x,y]);}sh._cr.push(pts);}}
        C.globalCompositeOperation='source-over'; // 화면(제4의 벽) 유리에 간 금: 문명이 안쪽에서 두드림
        for(let w=0;w<2;w++){C.strokeStyle=w?'rgba(235,250,255,0.95)':'rgba(0,0,0,0.6)';C.lineWidth=w?1.2:3;C.globalAlpha=1;
          for(let b=0;b<sh._cr.length;b++){const lvl=b%3,k=hit[lvl]*(b<5?1:hit[Math.min(2,lvl+1)]*0.5+0.5);if(k<=0)continue;const pts=sh._cr[b],nn=Math.max(1,Math.floor(pts.length*k));C.beginPath();C.moveTo(ox,oy);for(let i=1;i<nn;i++)C.lineTo(ox+pts[i][0],oy+pts[i][1]);C.stroke();}
          for(let r=1;r<=3;r++){if(hit[r-1]<0.5)continue;C.beginPath();for(let b=0;b<sh._cr.length;b++){const p=sh._cr[b][Math.min(r*2,sh._cr[b].length-1)];b?C.lineTo(ox+p[0],oy+p[1]):C.moveTo(ox+p[0],oy+p[1]);}C.closePath();C.globalAlpha=w?0.5:0.4;C.stroke();}}
        C.globalCompositeOperation='lighter';glow('white',ox,oy,m*(0.04+bump*0.25),0.6*crack+bump);}
      if(msg>0){const op=sstep(0.56,0.66,u)*(Math.sin(elapsed*1.3)>0.97?0.15:1);C.globalCompositeOperation='source-over';
        const tx=cx,ty=cy-R*1.85;for(const q of[['#ff3b6b',-2],['#3bf0ff',2],['#ffffff',0]])symEye(tx+q[1]*(1+bump*4),ty,m*0.065,msg*(q[1]?0.55:1),q[0],op);C.globalAlpha=1;} // 관찰자에게 보내는 메시지
      const gl=grid*0.25*(hash(Math.floor(elapsed*9))>0.82?1:0)+bump*0.9+0.7*sstep(0.72,0.75,u)*(1-sstep(0.75,0.82,u));
      if(gl>0.05){const cvs=C.canvas;C.globalCompositeOperation='source-over';C.globalAlpha=1;for(let i=0;i<Math.round(4+gl*10);i++){const y=hash(i*17+Math.floor(elapsed*24)*31)*H,hh=H*(0.01+hash(i*23+Math.floor(elapsed*24))*0.05),dx=(hash(i*29+Math.floor(elapsed*24)*7)-0.5)*m*0.12*gl;
          C.drawImage(cvs,0,y*DPR,W*DPR,hh*DPR,dx,y,W,hh);}
        C.globalCompositeOperation='lighter';C.globalAlpha=0.08*gl;C.fillStyle='#3bf0ff';C.fillRect(0,0,W,H);} // 신호 잡음 · 화면 찢김
      C.globalAlpha=1;},
    end(sh,u,t,dt,cx,cy,m){
      if(sh.end==='crunch'){fx('n','crunch');const l0=COS.lnaOfT(simT(sh,0)),la=COS.lnaOfT(t),s2=Math.exp(0.35*(la-l0)),T=2.725*Math.exp(-la),bg=sstep(450,2300,T);
        /* 대붕괴: 은하들이 몰려드는 동안 배경 복사가 T ∝ 1/a로 실제 계산값만큼 달아오름. 검붉은빛 → 주황 → 흰빛. 별 표면보다 뜨거워지면 별도 녹아 다시 플라스마가 됨 */
        if(T<5200)webCrunch(sh,t,dt,s2,bg,T,1-sstep(2300,5200,T));if(bg>0){const h=Math.pow(bg,1.6);if(h>=0.995)plasmaSky(T,1,1.5-u*1.2,0.30*sstep(2600,6000,T),1);else{const c=bb(Math.max(T,800));C.globalCompositeOperation='lighter';C.globalAlpha=h;C.fillStyle='rgb('+c.map(v=>v|0)+')';C.fillRect(0,0,W,H);}}
        const fl=sstep(0.86,1,u);if(fl>0){C.globalCompositeOperation='source-over';C.globalAlpha=fl;C.fillStyle='#fff';C.fillRect(0,0,W,H);}}
      else if(sh.end==='rip'){fx('n','rip');const wf=1-sstep(0.10,0.34,u),gi=sstep(0.24,0.36,u)*(1-sstep(0.60,0.68,u)),si=sstep(0.60,0.68,u); /* 대파열: 은하단 → 은하 → 행성계 → 행성 순으로 묶는 힘이 짐 */
        if(wf>0.01)webRip(sh,t,dt,ease(Math.min(1,u*2.4)),wf);
        if(gi>0){const v=clamp((u-0.34)/0.32,0,1);drawStars(galaxyModel('home','spiral'),cx,cy,m*0.42,0.86,elapsed,{out:v*1.05,dim:(1-0.7*v)*gi*1.4});}
        if(si>0){const v=clamp((u-0.64)/0.36,0,1),sx=cx-m*0.44-W*0.9*v*v,R=m*0.21,br=sstep(0.34,0.98,v);C.globalCompositeOperation='lighter';if(sx>-m*0.6){glow('white',sx,cy-m*0.05,m*0.10,0.9*si);glow('warm',sx,cy-m*0.05,m*0.45,0.35*si);}
          C.globalCompositeOperation='source-over';C.globalAlpha=si;drawSphere(cx+m*0.1,cy,R*(1+0.10*br),{tex:getTex('earth'),rot:elapsed*0.03,light:[-0.94,0.16,0.30],atm:[90,150,255],atmK:1-br,dissolve:br*1.08});C.globalAlpha=1;
          if(br>0){plBegin(1440);for(let i=0;i<9000;i++){const s=0.35+0.65*Math.cbrt(hash(i*11)),q=br*(0.5+1.6*hash(i*13))-0.25*(1-s);if(q<=0)continue;const r=R*(s+q*q*3.2),h=hash(i*17),l=0.50*si*(1-0.7*br)*(0.4+1.6*Math.pow(hash(i*19),4))/(1+q*q*2),k=h<0.45?[1.1,0.45,0.14]:h<0.75?[0.62,0.50,0.40]:[0.42,0.58,0.90];plDot(cx+m*0.1+EJ[(i%EJN)*3]*r,cy+EJ[(i%EJN)*3+1]*r,k[0]*l,k[1]*l,k[2]*l);}plEnd(1.5);}
          const bk=sstep(0.90,1,v);if(bk>0){C.globalCompositeOperation='source-over';C.globalAlpha=bk;C.fillStyle='#000';C.fillRect(0,0,W,H);}}C.globalAlpha=1;}
      else{fx('n','fade');warpStars(0.55*(1-sstep(0.7,1,u))+0.08,0.004*(0.3+u*2)*Math.min(1,dt*60));corona(cx,cy,m*0.6,[[0,'rgba(56,189,248,0.08)'],[1,'rgba(0,0,0,0)']],1);
        C.globalCompositeOperation='lighter';for(let i=0;i<90;i++){const off=0.08+hash(i*7)*0.62,a=1-sstep(off,off+0.04,u),x=hash(i*11)*W,y=hash(i*13)*H;if(a<=0){const f=sstep(off,off+0.015,u)*(1-sstep(off+0.015,off+0.06,u));if(f>0)glow('red',x,y,m*0.012,f*0.7);continue;} // 남은 별들이 하나씩 붉게 식으며 꺼짐
          const col=hash(i*17)<0.6?'red':'orange';glow(col,x,y,m*(0.004+hash(i*19)*0.006),a*(0.55+0.25*Math.sin(elapsed*0.7+i)));}
        const last=1-sstep(0.62,0.9,u);if(last>0){const pu=0.85+0.15*Math.sin(elapsed*1.3);glow('red',cx,cy,m*0.12*last,0.5*last*pu);glow('orange',cx,cy,m*0.03,last*pu);streak(cx,cy,W*0.45*last,0.5*last,'255,140,90');} // 우주의 마지막 빛
        if(u>0.2&&Math.random()<0.04){glow('white',Math.random()*W,Math.random()*H,6,0.6);} // 블랙홀 증발의 호킹 섬광
        if(u>0.9){C.globalCompositeOperation='source-over';C.globalAlpha=sstep(0.9,1,u)*0.9;C.fillStyle='#000';C.fillRect(0,0,W,H);}}
      C.globalAlpha=1;},
    shape(sh,u){drawShape(sh,u);},
    credits(sh,u){starfield(0.45*(1-u*0.5));}
  };
  function post(sh,u,t){
    C.globalCompositeOperation='source-over';C.globalAlpha=1;
    // 비네트
    const vg=C.createRadialGradient(W/2,H/2,Math.min(W,H)*0.35,W/2,H/2,Math.hypot(W,H)*0.6);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,'+(sh.sc==='bang'||sh.sc==='plasma'?0.16:0.40)+')');C.fillStyle=vg;C.fillRect(0,0,W,H);
    // 필름 그레인
    C.globalAlpha=0.05;C.globalCompositeOperation='overlay';const gx=-Math.random()*200,gy=-Math.random()*200;for(let y=gy;y<H;y+=200)for(let x=gx;x<W;x+=200)C.drawImage(res.grain,x,y);
    C.globalCompositeOperation='source-over';C.globalAlpha=1;
    // 장면 전환 페이드
    const fi=sh.sc==='bang'?1:sstep(0,1,shotT/0.9),fo=si===shots.length-1?1:sstep(0,1,(sh.dur-shotT)/0.9),f=Math.min(fi,fo);if(f<1){C.fillStyle='rgba(0,0,0,'+(1-f)+')';C.fillRect(0,0,W,H);}
    // 레터박스
    const bar=(H>W*1.1?0:1)*Math.max(0,(H-W/2.2)/2)*sstep(0,0.03,elapsed/Math.max(1,totalDur)*10);C.fillStyle='#000';C.fillRect(0,0,W,bar);C.fillRect(0,H-bar,W,bar);
    // 글자
    const cap=$('aCap'),tm=$('aTime');let sub=sh.sub,capA=1;if(sh.caps&&sh.caps.length){const n=sh.caps.length,i=Math.min(n-1,Math.floor(u*n)),w=u*n-i;sub=sh.caps[i]+(sh.sub?' · '+sh.sub:'');capA=Math.min(i>0?sstep(0,0.14,w):1,i<n-1?1-sstep(0.86,1,w):1);}
    const kick=sh.sc==='title'||sh.sc==='credits'?'':eraLabel(t);const html='<div class="aKick">'+esc(kick)+'</div><h2>'+esc(sh.title)+'</h2><p>'+esc(sub||'')+'</p>';if(cap.dataset.h!==html){cap.innerHTML=html;cap.dataset.h=html;}if(cap.lastChild)cap.lastChild.style.opacity=capA;
    cap.style.opacity=Math.min(clamp((shotT-0.4)/0.8,0,1),fo);cap.classList.toggle('center',sh.sc==='title'||sh.sc==='credits');
    const tt=sh.sc==='title'||sh.sc==='credits'?'':bigTime(t);if(tm.dataset.v!==tt){tm.textContent=tt;tm.dataset.v=tt;}tm.style.opacity=Math.min(fi,fo);
    const dd=$('aData'),dv=sh.sc==='title'||sh.sc==='credits'?'':readout(t);if(dd.dataset.v!==dv){dd.textContent=dv;dd.dataset.v=dv;}dd.style.opacity=Math.min(fi,fo)*0.9;
    $('aBarI').style.width=(100*(elapsed/totalDur)).toFixed(1)+'%';$('aCnt').textContent=(si+1)+' / '+shots.length;syncChap();}

  /* ===== 항성 이미지 보기: 선택한 별을 실시간 3D로 (자전·공전·진화·문명 반영) ===== */
  let sv=null;
  const gSpr=T=>T>9000?'blue':T>6500?'white':T>5000?'warm':T>4200?'gold':T>3300?'orange':'red';
  function bodyR(o,P,m){const k=o.kind;if(k==='bh')return m*0.03;if(k==='ns')return m*0.011;if(k==='wd')return m*0.018;return m*clamp(0.05*Math.pow(Math.max(P.R,0.01),0.28),0.02,0.3);}
  function svBody(o,P,x,y,R,dim,m){const k=o.kind;
    if(k==='bh'){const bin=o.comp&&!o.comp.dead&&(o.comp.kind==='bh'||o.comp.kind==='ns');if(bin)gwSpiral(x,y,R*3,R*16,elapsed*1.2,1.6,0.6,'180,204,255',0.3); // 밀집 쌍성: 중력파 방출
      drawBH(x,y,R,elapsed,{disk:o.comp&&!o.comp.dead&&o.comp.kind==='star'?0.85:0,T:6800});C.globalAlpha=1;return;}
    if(k==='ns'){C.globalCompositeOperation='lighter';const a=elapsed*5;for(const sg of[-1,1]){const ex=x+Math.cos(a)*sg*R*9,ey=y-sg*R*13+Math.sin(a)*sg*R*3,g=C.createLinearGradient(x,y,ex,ey);g.addColorStop(0,'rgba(180,235,255,0.85)');g.addColorStop(1,'rgba(120,180,255,0)');C.strokeStyle=g;C.lineWidth=R*0.8;C.lineCap='round';C.beginPath();C.moveTo(x,y);C.lineTo(ex,ey);C.stroke();}C.lineCap='butt';degenStar(x,y,R);return;}
    if(k==='wd'){if(P.T>6500){degenStar(x,y,R,0,clamp(0.35+Math.log10(P.T/1000)*0.5,0.25,1));return;}
      const v=visT(P.T);C.globalCompositeOperation='lighter';glow(gSpr(P.T),x,y,R*4,0.5*v);C.globalCompositeOperation='source-over';C.globalAlpha=1;drawSphere(x,y,R,{tex:stLook(o,P).o,limb:0.3,rot:elapsed*0.1,dim:(0.05+0.95*v)*dim});
      if(v<0.3){C.strokeStyle='rgba(150,166,196,'+(0.4*(1-v/0.3)).toFixed(3)+')';C.lineWidth=1;C.beginPath();C.arc(x,y,R,0,TAU);C.stroke();}return;}
    const g=gSpr(P.T),ga=clamp(0.5+0.1*Math.log10(P.L+1e-4),0.12,0.8)*dim,puls=(P.k==='agb'||P.note==='mira'||P.note==='ceph')?1+0.035*Math.sin(elapsed*1.7):1;
    C.globalCompositeOperation='lighter';glow(g,x,y,R*3.4,ga);glow('white',x,y,R*1.5,ga*0.55);
    const lk=stLook(o,P),giant=P.k==='rgb'||P.k==='agb'||P.k==='rsg';if(giant)corona(x,y,R*2.1,[[0,'rgba(255,190,120,0.55)'],[0.47,'rgba(255,120,50,0.34)'],[0.62,'rgba(214,70,28,0.12)'],[1,'rgba(120,20,10,0)']],0.7*dim); /* 거성: 천천히 흘러 나가는 바깥층의 빛 */
    C.globalCompositeOperation='source-over';C.globalAlpha=1;drawSphere(x,y,R*puls,{tex:lk.o,limb:lk.limb,rot:elapsed*(P.T>8000?0.05:0.02),dim});
    if(R<m*0.12)spikes(x,y,R*4.2,0.4*ga);C.globalAlpha=1;}
  function svDraw(dt){
    const s0=sv.s,t=V.replay?VT():S.t;let s=s0;if(V.replay){const vo=viewObj(s0);if(vo.ok)s=vo.o;else{s=Object.create(s0);
      if(t>=s0.tb&&!(s0.deathT!=null&&t>=s0.deathT)){ // 기록 화면 사이의 시점: 진화 단계를 시간으로 다시 계산
        const rem=s0.remT!=null&&t>=s0.remT,k0=s0.kind==='gone'?(s0.prevKind||'star'):s0.kind;s.dead=false;s.kind=rem?k0:'star';if(s.kind==='star')s.si=stageIdxAt(s0,t-s0.tb);}
      else{s.kind='gone';s.goneWhy=vo.msg;}}}sv.cur=s;sv.t=t;
    const m=Math.min(W,H),kind=s.kind;
    C.setTransform(DPR,0,0,DPR,0,0);C.globalCompositeOperation='source-over';C.globalAlpha=1;C.fillStyle='#000';C.fillRect(0,0,W,H);starfield(0.5,0.3);
    if(!sv.drag)sv.yaw+=dt*0.05;sv.zoom+=(sv.zt-sv.zoom)*(1-Math.exp(-dt*4));const z=sv.zoom;
    const kindChg=kind!==sv.kind;if(kindChg)sloKind(sv.kind,kind,s0);
    if(kind!==sv.kind){if(kind==='wd'&&sv.kind==='star'){sv.pn=elapsed;SND.sfx('cosmo',null,true);}else if(sv.kind==='star'||kind==='gone'){sv.boom=elapsed;sv.boomR=Math.min(sv.lastR||m*0.08,m*0.2);SND.sfx('bigsn',null,true);sv.focus=null;sv.zt=1;}sv.kind=kind;}
    const P=kind==='gone'?null:starProps(s,t),SP=Math.max(0.05,Math.sin(sv.pitch)),CP=Math.cos(sv.pitch),cyw=Math.cos(sv.yaw),syw=Math.sin(sv.yaw);
    sv.ox+=(sv.fx-sv.ox)*(1-Math.exp(-dt*5));sv.oy+=(sv.fy-sv.oy)*(1-Math.exp(-dt*5));
    const cx=W/2-sv.ox*z,cy=H/2-sv.oy*z;
    const proj=(r,th)=>{const x=r*Math.cos(th),y=r*Math.sin(th),xr=x*cyw-y*syw,yr=x*syw+y*cyw;return[cx+xr,cy+yr*SP,yr*CP,xr,yr];};
    const civs=AL('civs').filter(c=>c.star===s0&&civState(c,t).alive),dyC=civs.find(c=>{const ph=civState(c,t).ph;return ph==='stellar'||ph==='galactic';});
    if(dyC){if(sv.dys===0)svBanner(dyC.name+_t[2803]);sv.dyHue=Math.round(dyC.hue||150);}sv.dys=clamp(sv.dys+(dyC&&kind==='star'?dt/7:-dt/4),0,1);
    const bodies=[];let Rs=0,inner=m*z*0.03;
    if(P){Rs=bodyR(s,P,m)*z;sv.lastR=Rs;inner=Rs;const cover=sv.dys;
      bodies.push({d:0,x:cx,y:cy,R:Rs,o:null,lab:s.name,f:()=>{svBody(s,P,cx,cy,Rs,1-cover*0.5,m);
        if(cover>0){const N=Math.floor(1700*cover),R=Math.max(Rs,m*0.02);C.globalCompositeOperation='source-over';
          for(let i=0;i<N;i++){const inc=hash(i*3)*Math.PI,node=hash(i*7)*TAU,rr=R*(1.35+hash(i*11)*0.5),a=hash(i*13)*TAU+elapsed*(0.5/Math.sqrt(rr/R));const x0=Math.cos(a)*rr,y0=Math.sin(a)*rr,y1=y0*Math.cos(inc),z1=y0*Math.sin(inc),xr=x0*Math.cos(node)-y1*Math.sin(node),yr=x0*Math.sin(node)+y1*Math.cos(node);
            const front=z1>0,on=Math.hypot(xr,yr*0.9)<R;if(!front&&on)continue;const gl=hash(i+((elapsed*4)|0))<0.015;C.fillStyle=gl?'#fff':front&&on?'#1c1612':front?'#d8b27a':'#7a6448';C.globalAlpha=front?0.95:0.55;const pz=Math.max(1,R/45);C.fillRect(cx+xr-pz,cy+yr*0.9-pz*0.7,pz*2,pz*1.4);}
          C.globalCompositeOperation='lighter';C.globalAlpha=0.5*cover;C.strokeStyle='hsl('+sv.dyHue+',80%,65%)';C.lineWidth=1;C.beginPath();C.ellipse(cx,cy,R*2.3,R*0.5,0.2,0,TAU);C.stroke();C.globalAlpha=1;}}});}
    const cp=P&&s.comp&&!s.comp.dead&&s.binA?s.comp:null;
    if(cp){const Pc=starProps(cp,t),Rc=bodyR(cp,Pc,m)*z,rc=Rs+Rc+m*z*(0.035+0.03*Math.log10(1+s.binA)),q=proj(rc,elapsed*0.5/(1+Math.log10(1+s.binA)));
      C.globalCompositeOperation='source-over';C.strokeStyle='rgba(255,215,160,0.22)';C.lineWidth=1;C.setLineDash([4,6]);C.beginPath();C.ellipse(cx,cy,rc,rc*SP,0,0,TAU);C.stroke();C.setLineDash([]);
      bodies.push({d:q[2],x:q[0],y:q[1],R:Rc,o:cp,rel:[q[3],q[4]*SP],lab:cp.name+_t[1179],f:()=>svBody(cp,Pc,q[0],q[1],Rc,1,m)});inner=rc+Rc;}
    const pl=P?genPlanets(s0):null;let nVis=0;const seen=new Map();
    if(pl){const vis=[];for(const p of pl){const pi=planetInfo(s,p,t);if(pi.status)continue;if(kind==='star'&&P.R*0.00465>pi.a)continue;vis.push([p,pi]);}nVis=vis.length;
      if(nVis){const la=vis.map(v=>Math.log(v[1].a)),l0=Math.min(...la),l1=Math.max(...la),r0=inner*1.2+m*z*0.07,r1=Math.max(r0+m*z*0.12,Math.min(W*0.46,m*0.8)*z),amin=Math.exp(l0);
        vis.forEach(([p,pi],i)=>{const r=nVis===1?(r0+r1)/2:r0+(r1-r0)*(la[i]-l0)/(l1-l0||1),q=proj(r,strH(p.name)*TAU+elapsed*(0.45*Math.pow(amin/pi.a,0.7)+0.035));
          C.globalCompositeOperation='source-over';C.strokeStyle=sv.focus===p?'rgba(255,205,120,0.5)':'rgba(170,185,220,0.2)';C.lineWidth=1;C.beginPath();C.ellipse(cx,cy,r,r*SP,0,0,TAU);C.stroke();
          const Rp=m*z*clamp(0.007+0.0062*Math.pow(p.r,0.62),0.009,0.036);seen.set(p,[q[3]/z,q[4]*SP/z,Rp/z,pi.a]);const civ=civs.find(c=>c.planet===p),lk=plLook(s,p,pi,t,civ),ln=Math.hypot(q[3],q[4])||1,L=[-q[3]/ln,q[4]*SP/ln,-q[4]*CP/ln];
          bodies.push({d:q[2],x:q[0],y:q[1],R:Rp,o:p,rel:[q[3],q[4]*SP],lab:p.name+(civ?' · '+civ.name:''),civ,f:()=>{if(q[0]<-Rp*3||q[0]>W+Rp*3||q[1]<-Rp*3||q[1]>H+Rp*3)return;
            if(lk.ring)ringAt(q[0],q[1],Rp,lk.ring,SP*0.9,0.25,false);
            C.globalCompositeOperation='source-over';drawSphere(q[0],q[1],Rp,{tex:lk.o,atm:lk.atm,atmK:lk.atmK,nightK:1.2,light:L,crot:elapsed*0.003,rot:p.tidal?0.25:elapsed*0.05*((p.rot||1)<0?-1:1)+strH(p.name)});
            if(lk.ring)ringAt(q[0],q[1],Rp,lk.ring,SP*0.9,0.25,true);
            if(civ&&civState(civ,t).ph!=='planet'){C.globalCompositeOperation='lighter';for(let j=0;j<24;j++){const a=hash(j*5)*TAU+elapsed*(0.3+hash(j)*0.4),rr=Rp*(1.2+hash(j*3)*0.5);C.globalAlpha=0.8;C.fillStyle='hsl('+((civ.hue+180)%360)+',90%,75%)';C.fillRect(q[0]+Math.cos(a)*rr,q[1]+Math.sin(a)*rr*0.3,1.5,1.5);}C.globalAlpha=1;}}});});}}
    // 행성상 성운 · 초신성 잔해
    const pnA=P&&P.k==='pn'?1:sv.pn!=null?Math.max(0,1-(elapsed-sv.pn)/12):0;
    if(pnA>0)nebDraw('pn',1+(s0.id|0)%4,cx,cy,m*z*0.40*(sv.pn!=null?0.55+0.45*sstep(0,8,elapsed-sv.pn):1),pnA);
    if(sv.snr!=null){const a=Math.max(0,1-(elapsed-sv.snr)/45)*0.55;if(a>0&&sv.boom==null)nebDraw('snr',1+(s0.id|0)%4,cx,cy,m*z*0.40*(1+(elapsed-sv.snr-6)*0.012),a*1.7,1+(s0.id|0)%4);}
    bodies.sort((a,b)=>a.d-b.d);for(const b of bodies){C.globalAlpha=1;b.f();}C.globalAlpha=1;
    if(sv.boom!=null){const v=(elapsed-sv.boom)/6;if(v>=1){sv.boom=null;}else{if(sv.snr==null||sv.snr<sv.boom)sv.snr=sv.boom;boom(cx,cy,sv.boomR*0.6,m*z*0.32,v,1+(s0.id|0)%4);}}
    sloPlanets(seen,kindChg);sloDebris(cx,cy,z);
    bloomK+=((quality>0?1:0)-bloomK)*Math.min(1,dt*1.5);if(bloomK>0.02)bloom(0.9*bloomK);
    C.globalCompositeOperation='source-over';C.globalAlpha=1;const vg=C.createRadialGradient(W/2,H/2,m*0.4,W/2,H/2,Math.hypot(W,H)*0.6);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,0.6)');C.fillStyle=vg;C.fillRect(0,0,W,H);
    sloBars();
    // 이름표 · 초점
    C.font='500 11px "IBM Plex Sans KR",sans-serif';C.textBaseline='middle';
    let f=null;for(const b of bodies){if(b.x<0||b.y<0||b.x>W||b.y>H)continue;C.fillStyle=b.civ?'hsla('+b.civ.hue+',90%,76%,0.95)':b.o?'rgba(210,218,236,0.8)':'rgba(255,236,200,0.9)';C.fillText(b.lab,b.x+Math.min(b.R,m*0.25)*0.75+7,b.y-Math.min(b.R,m*0.25)*0.75-4);if(b.o&&b.o===sv.focus)f=b;}
    if(sv.focus&&f){sv.fx=f.rel[0]/z;sv.fy=f.rel[1]/z;}else{sv.fx=0;sv.fy=0;if(sv.focus&&!f){sv.focus=null;sv.zt=1;}}
    sv.bodies=bodies;
    if(elapsed-sv.hudT>0.25){sv.hudT=elapsed;svHud(P,civs,pl?pl.length:0,nVis);}
    sloUpdate(dt,s0,t,P,kind,seen);
  }

  /* ── 특수 사건 슬로모션 ──
     3D 보기에서 적색거성 팽창 · 초신성 · 행성 파괴 같은 사건이 오면 시간을 느리게 흘린다.
     ① 시뮬 시간(우주의 나이): 사건 직전에는 남은 시간에 비례해 감속(자동차가 정지선 앞에서 서서히 멈추듯),
        팽창 단계는 최소 몇 초에 걸쳐 보이도록 늘이고, 사건 직후 몇 초는 가장 느린 속도로 붙든다.
     ② 화면 연출 시간(elapsed): 폭발·잔해 연출과 자전·공전을 함께 느리게 돌려 '슬로모션'처럼 보이게 한다.
     둘 다 로그 눈금에서 부드럽게 바뀌고, 사건이 끝나면 원래 속도로 천천히 돌아온다. */
  const L2=(ko,en)=>EN_FLAG?en:ko;
  const SLO={on:true,k:1,vis:1,hold:0,whyHold:'',why:'',deb:[],seen:null,txt:'',gone:new Set()};
  try{SLO.on=localStorage.getItem('uni-slowmo')!=='0';}catch(e){}
  const SLO_MIN=0.01,SLO_TB=1.0; // 최저 1/100배속 · 감속 거리(현재 속도로 1초 안에 닿을 거리부터 감속)
  const SLO_LAB={rgb:['적색거성 팽창','Red giant swelling'],rsg:['적색초거성 팽창','Red supergiant swelling'],agb:['점근거성가지 · 외피 팽창','AGB · envelope swelling'],pn:['행성상 성운 방출','Planetary nebula ejection'],
    lbv:['고광도 청색변광성 분출','LBV eruption'],wr:['울프-레이에 항성풍','Wolf–Rayet wind'],wd:['백색왜성 탄생','White dwarf birth'],ns:['초신성 → 중성자별','Supernova → neutron star'],bh:['초신성 → 블랙홀','Supernova → black hole'],none:['쌍불안정성 초신성','Pair-instability supernova']};
  const SLO_DUR={rgb:14,rsg:12,agb:12,pn:8,lbv:8,wr:8}; // 그 단계를 실제 시간으로 최소 몇 초에 걸쳐 보여 줄지
  function sloLab(k,s){if(k==='bh'&&s.fate&&s.fate.sn==='fail')return L2('블랙홀 직접 붕괴','Direct collapse to a black hole');const l=SLO_LAB[k];return l?L2(l[0],l[1]):'';}
  function sloReset(){SLO.k=1;SLO.vis=1;SLO.hold=0;SLO.deb=[];SLO.seen=null;SLO.gone=new Set();SLO.why='';SLO.txt='';const e=$('svSlo');if(e){e.classList.remove('on');e.textContent='';}sloBtn();}
  function sloBtn(){const b=$('svSloBtn');if(!b)return;const t=SLO.on?L2('슬로모션 켬','Slow-mo on'):L2('슬로모션 끔','Slow-mo off');if(b.textContent!==t)b.textContent=t;b.setAttribute('aria-pressed',SLO.on);
    b.title=L2('적색거성·초신성·행성 파괴 같은 사건이 오면 자동으로 느리게 보여 줍니다','Automatically slows time down for red giants, supernovae, planet destruction and similar events');}
  function sloLive(){return SLO.on&&V.playing&&!V.ff&&!tlDrag;}
  function sloKind(prev,kind,s){if(!sloLive())return;let w='';
    if(kind==='wd'&&prev==='star')w=L2('행성상 성운 방출 → 백색왜성 탄생','Planetary nebula → white dwarf');
    else if(kind==='ns')w=L2('초신성 폭발 → 중성자별','Supernova → neutron star');
    else if(kind==='bh')w=prev==='star'&&s.fate&&s.fate.sn==='fail'?L2('블랙홀 직접 붕괴','Direct collapse to a black hole'):prev==='star'?L2('초신성 폭발 → 블랙홀','Supernova → black hole'):L2('병합 → 블랙홀','Merger → black hole');
    else if(kind==='gone')w=prev==='wd'?L2('Ia형 초신성 · 백색왜성 완전 파괴','Type Ia supernova · white dwarf destroyed'):prev==='star'?L2('별의 최후 · 완전히 소멸','The star’s end · completely destroyed'):L2('천체 소멸','Object destroyed');
    if(!w)return;SLO.hold=kind==='wd'?4:7;SLO.whyHold=w;}
  function sloPlanets(seen,kindChg){const prev=SLO.seen;SLO.seen=seen;
    if(!prev||kindChg||!sloLive()||!sv||sv.kind!=='star')return;
    for(const [p,v] of prev)if(!seen.has(p)&&!SLO.gone.has(p)){SLO.gone.add(p);SLO.deb.push({x:v[0],y:v[1],R:v[2],t0:elapsed,id:(strH(p.name)*997)|0});
      SLO.hold=Math.max(SLO.hold,4.5);SLO.whyHold=L2('행성 파괴 · ','Planet destroyed · ')+p.name+L2(' (팽창한 별에 삼켜짐)',' (engulfed by the swollen star)');}}
  function sloDebris(cx,cy,z){if(!SLO.deb.length)return;C.globalCompositeOperation='lighter';
    SLO.deb=SLO.deb.filter(d=>{const u=(elapsed-d.t0)/5;if(u>=1||u<0)return false;const x=cx+d.x*z,y=cy+d.y*z,R=Math.max(d.R*z,2),fade=1-u;
      glow('hot',x,y,R*(2+7*easeO(Math.min(1,u*3))),0.9*Math.max(0,1-u*4)); // 섬광
      glow('orange',x,y,R*(3+6*u),0.45*fade);
      for(let i=0;i<40;i++){const a=hash(d.id*7+i*13)*TAU,sp=0.5+hash(d.id+i*29)*1.5,r=R*(1+easeO(u)*7*sp); // 흩어지는 파편
        glow(i%3?'orange':'red',x+Math.cos(a)*r,y+Math.sin(a)*r*0.85,R*(0.22+0.35*hash(i*3+d.id))*(1-u*0.6),0.65*fade);}
      C.globalAlpha=0.55*fade;C.strokeStyle='rgba(255,190,120,1)';C.lineWidth=1.2;C.beginPath();C.arc(x,y,R*(1.5+easeO(u)*9),0,TAU);C.stroke(); // 충격파 고리
      return true;});
    C.globalAlpha=1;C.globalCompositeOperation='source-over';}
  function sloAmt(){return clamp(Math.log(1/Math.min(SLO.k,SLO.vis))/Math.log(6),0,1);}
  function sloBars(){const a=sloAmt();if(a<0.01)return;const h=Math.round(H*0.06*sstep(0,1,a));C.globalCompositeOperation='source-over';C.globalAlpha=0.85;C.fillStyle='#000';C.fillRect(0,0,W,h);C.fillRect(0,H-h,W,h);C.globalAlpha=1;} // 영화식 레터박스
  function sloUpdate(dt,s0,t,P,kind,seen){
    const base=V.auto?V.autoSpd:speedMyr()/1000,live=SLO.on&&!V.ff&&!tlDrag&&base>0;let tgt=1,why='',vis=1,hard=1; // live: 멈춤 중에도 계산해 두어야 재생 첫 프레임에 사건을 건너뛰지 않음
    if(live){
      if(kind==='star'&&s0.st&&t>=s0.tb){const i=stageIdxAt(s0,t-s0.tb),cur=s0.st[i];
        // ① 지금 진행 중인 팽창·분출 단계를 최소 SLO_DUR초에 걸쳐 보이도록 늘임
        if(cur.k==='wd'||cur.k==='ns'||cur.k==='bh'||cur.k==='none'){tgt=0;why=sloLab(cur.k,s0)+L2(' 임박',' imminent');} // 최후의 순간이 지났지만 시뮬이 아직 처리하기 전
        const D=SLO_DUR[cur.k];if(D&&isFinite(cur.b)){const k=(cur.b-cur.a)/D/base;if(k<tgt){tgt=k;why=sloLab(cur.k,s0);}}
        // ② 다가오는 사건: 남은 시간이 '지금 속도로 SLO_TB초 거리' 안에 들어오면 남은 시간에 비례해 감속
        for(let j=i+1;j<s0.st.length;j++){const k=s0.st[j].k;if(!SLO_LAB[k])continue;const rem=s0.tb+s0.st[j].a-t;if(rem>0){const kk=rem/(base*SLO_TB);if(kk<tgt){tgt=kk;why=sloLab(k,s0)+L2(' 임박',' imminent');}}break;}
        // ③ 팽창하는 별의 반지름이 행성 궤도의 70%를 넘으면 감속 (100%가 되면 삼켜짐)
        if(P)for(const [p,v] of seen){const r=P.R*0.00465/v[3];if(r>0.7){const kk=(1-r)/0.3;if(kk<tgt){tgt=kk;why=L2('행성 삼킴 임박 · ','Planet about to be engulfed · ')+p.name;}}}}
      hard=tgt; // ①②③은 남은 거리로 이미 부드럽게 변하므로 바로 적용 (늦으면 사건을 지나쳐 버림)
      // ④ 방금 일어난 사건: 몇 초 동안 가장 느린 속도로 붙듦
      if(SLO.hold>0){tgt=0;why=SLO.whyHold;}
    }
    if(V.playing)SLO.hold=Math.max(0,SLO.hold-dt);
    if(SLO.on){if(sv.boom!=null){const v=(elapsed-sv.boom)/6;vis=Math.min(vis,0.25+0.75*sstep(0.3,1,v));} // 폭발 앞부분을 1/4배속으로
      if(sv.pn!=null&&elapsed-sv.pn<4)vis=Math.min(vis,0.45);if(SLO.deb.length)vis=Math.min(vis,0.5);}
    const a=Math.log(clamp(tgt,SLO_MIN,1)),b=Math.log(SLO.k);SLO.k=Math.min(Math.exp(b+(a-b)*(1-Math.exp(-dt*(a<b?6:1.3)))),Math.max(hard,SLO_MIN)); // 로그 눈금에서 부드럽게: 빨리 느려지고 천천히 돌아옴
    SLO.vis+=(vis-SLO.vis)*(1-Math.exp(-dt*(vis<SLO.vis?8:1.5)));
    const e=$('svSlo');if(!e)return;const on=SLO.k<0.93||SLO.vis<0.93;if(why)SLO.why=why;
    if(on){const f=1/SLO.k,ft=f<1.5?'':' · '+L2('시간 ','time ')+'1/'+(f<10?f.toFixed(1):Math.round(f))+L2('배속','×'),txt='◐ '+L2('슬로모션','Slow motion')+ft+(SLO.why?' — '+SLO.why:'');
      if(txt!==SLO.txt){e.textContent=txt;SLO.txt=txt;}}else SLO.why='';
    e.classList.toggle('on',on);}
  function svBanner(txt){const b=$('svBan');b.textContent=txt;b.classList.add('on');clearTimeout(svBanner.t);svBanner.t=setTimeout(()=>b.classList.remove('on'),5000);}
  function svHud(P,civs,nPl,nVis){const s=sv.cur||sv.s,t=sv.t==null?S.t:sv.t,num=v=>v>=1e4||v<0.01?sci(v,2):(+v.toPrecision(3)).toLocaleString('ko-KR');
    if(s.hist&&s.hist.length!==sv.hn){if(sv.hn>=0&&s.hist.length>sv.hn&&!V.replay){const h=s.hist[s.hist.length-1];svBanner(fmtGyr(h.t)+' · '+h.text);}sv.hn=s.hist.length;}
    const R=[];if(P){if(s.kind!=='bh'){R.push([_t[1344],Math.round(P.T).toLocaleString('ko-KR')+' K']);R.push([_t[1343],num(P.L)+' L☉']);}
      R.push([_t[1345],P.R>=0.05?num(P.R)+' R☉':Math.round(P.R*695700).toLocaleString('ko-KR')+' km']);R.push([_t[1309],num(P.M)+' M☉']);R.push([_t[1285],fmtGyr(P.age)]);}
    else R.push([_t[1270],s.goneWhy||_t[2804]]);
    if(s.comp&&!s.comp.dead)R.push([_t[1351],s.comp.name+(s.binA?' · '+num(s.binA)+' AU':'')]);
    R.push([_t[2349],nPl?(nVis===nPl?nPl+_t[1161]:nVis+_t[2805]+nPl+_t[838]):_t[2365]]);
    for(const c of civs){let K='';try{K=' · K≈'+civPower(c,t).K.toFixed(2);}catch(e){}R.push([_t[991],c.name+K]);}
    R.push([_t[2806],fmtGyr(t)+(V.replay?_t[2807]:'')]);
    const h='<h2>'+esc(s.name)+'</h2><div class="svT">'+esc(s.kind==='gone'?_t[79]:starTypeStr(s,t))+'</div>'+R.map(r=>'<div class="svR"><span>'+r[0]+'</span><b>'+esc(r[1])+'</b></div>').join('');
    const el2=$('svHud');if(el2.dataset.h!==h){el2.innerHTML=h;el2.dataset.h=h;}
    const pb=$('svPause'),pt=V.playing?_t[2808]:_t[2809];if(pb.textContent!==pt)pb.textContent=pt;}
  function svFrame(ts){if(!running||!sv)return;raf=requestAnimationFrame(svFrame);if(walkOn()){last=ts;return;}const dt=Math.min(0.05,(ts-last)/1000||0);avgDt=avgDt*0.95+Math.min(0.2,(ts-last)/1000||0)*0.05;if(elapsed>3){quality=avgDt>0.055?0:avgDt<0.03?1:quality;adaptRes();}last=ts;elapsed+=dt*SLO.vis;orbN.clear();prN=9e3;try{svDraw(dt);if(sv&&sv.kind==='star'){prN=2e3;nebPic(sv.s.m0>8?'snr':'pn',1+(sv.s.id|0)%4);}}catch(e){console.error(e);}gxTick();}
  function openStar(s,focusP){if(running)return;initRes();WEB_RE=null;ERAC=null;dprCap=3;sphCap=1024;slowN=fastN=0;elapsed=0;avgDt=0.016;quality=1;
    sloReset();sv={s,kind:s.kind,yaw:0.6,pitch:0.42,zoom:1,zt:1,ox:0,oy:0,fx:0,fy:0,focus:null,dys:0,dyHue:150,hn:-1,hudT:-1,boom:null,pn:null,snr:null,bodies:[],drag:false};
    if(AL('civs').some(c=>c.star===s&&['stellar','galactic'].includes(civState(c,S.t).ph)&&civState(c,S.t).alive))sv.dys=1;
    if(focusP){sv.focus=focusP;sv.zt=5;}
    resize();el.classList.add('sv');el.hidden=false;running=true;paused=false;last=performance.now();raf=requestAnimationFrame(svFrame);}
  {const pts=new Map();let pin=null,tap0=null;
    cv.addEventListener('pointerdown',e=>{if(!sv)return;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1){tap0=[e.clientX,e.clientY,false];sv.drag=true;}if(pts.size===2){const [a,b]=[...pts.values()];pin={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:sv.zt};if(tap0)tap0[2]=true;}});
    cv.addEventListener('pointermove',e=>{if(!sv||!pts.has(e.pointerId))return;const p=pts.get(e.pointerId),c=[e.clientX,e.clientY];pts.set(e.pointerId,c);
      if(pts.size===1){if(tap0&&Math.hypot(c[0]-tap0[0],c[1]-tap0[1])>6)tap0[2]=true;if(tap0&&tap0[2]){sv.yaw+=(c[0]-p[0])*0.006;sv.pitch=clamp(sv.pitch+(c[1]-p[1])*0.005,0.06,1.5);}}
      else if(pts.size===2&&pin){const [a,b]=[...pts.values()];sv.zt=clamp(pin.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pin.d,0.5,16);}});
    const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(pts.size<2)pin=null;if(pts.size===0){if(sv)sv.drag=false;
        if(sv&&tap0&&!tap0[2]&&e.type==='pointerup'){let best=null,bd=1e9;for(const b of sv.bodies){const d=Math.hypot(b.x-e.clientX,b.y-e.clientY)-Math.max(b.R,16);if(d<0&&d<bd){bd=d;best=b;}}
          if(best&&best.o&&best.rel){sv.focus=best.o;sv.zt=Math.max(sv.zt,best.o.kind?2.2:5);}else{sv.focus=null;sv.zt=1;}}tap0=null;}};
    cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    cv.addEventListener('wheel',e=>{if(!sv)return;e.preventDefault();sv.zt=clamp(sv.zt*Math.exp(-e.deltaY*0.0012),0.5,16);},{passive:false});}

  /* ===== 재생 제어 ===== */
  // 렌더 해상도: 창이 작아도 내부 버퍼를 최소 1920×1080으로 올려 선명하게 그린다 (느리면 자동으로 낮춤)
  let dprCap=3,slowN=0,fastN=0,bloomK=1,pendRes=false;
  function applyRes(){if(sv)resize();else pendRes=true;}
  function resize(){W=innerWidth;H=innerHeight;
    const lo=Math.max(2560/Math.max(W,1),1440/Math.max(H,1)),hi=Math.max(lo,3072/Math.max(W,1),1728/Math.max(H,1)); // 내부 버퍼 최소 2560×1440
    DPR=clamp(clamp(devicePixelRatio||1,lo,hi),Math.min(1,devicePixelRatio||1),dprCap);
    const w=Math.max(2,Math.round(W*DPR)),h=Math.max(2,Math.round(H*DPR));
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
    cv.style.width=W+'px';cv.style.height=H+'px';
    C.imageSmoothingEnabled=true;C.imageSmoothingQuality='high';}
  function adaptRes(){ // 프레임이 밀리면 해상도를 한 단계 낮추고, 여유가 생기면 되돌린다
    if(avgDt>0.045&&quality===0){if(++slowN>30&&dprCap>1){dprCap=Math.max(1,Math.min(dprCap,DPR)-0.35);slowN=0;fastN=0;applyRes();}fastN=0;}
    else if(avgDt<0.026){if(++fastN>180&&dprCap<3){dprCap=Math.min(3,dprCap+0.35);fastN=0;slowN=0;applyRes();}slowN=0;}
    else{slowN=0;fastN=0;}}
  function frame(ts){if(!running)return;raf=requestAnimationFrame(frame);let dt=Math.min(0.05,(ts-last)/1000||0);last=ts;if(paused)dt=0;
    if(!paused){avgDt=avgDt*0.95+Math.min(0.2,(ts-(frame._p||ts))/1000)*0.05;if(elapsed>3){quality=avgDt>0.05?0:avgDt<0.03?1:quality;adaptRes();}}frame._p=ts;
    shotT+=dt;elapsed+=dt;const sh=shots[si];if(pendRes&&shotT<0.12){pendRes=false;resize();}if(sh&&shotT>=sh.dur){if(si<shots.length-1){si++;shotT=0;}else{shotT=sh.dur;if(!paused){paused=true;syncBtns();}}}
    const _f=performance.now();orbN.clear();prN=9e3;try{draw(dt);for(let i=1;i<4;i++)if(shots[si+i]){prN=8e3-i*1e3;need(shots[si+i]);}volTick();}catch(e){console.error(e);}gxTick();frMs+=performance.now()-_f;frN++;SND.tick();}
  /* 뒤에 나올 장면의 그림을 미리 부탁함. 작업자가 하나씩 만들어 두므로 재생이 끊기지 않음 */
  function need(sh){const g=(k,r)=>galPic(galaxyModel(k),r),st=(k,n)=>galStars(galaxyModel(k),n),sf=o=>SURF.get(o,quality>0?1024:512,prN),sun=getTex('star',SUNC),hot=getTex('star',HOTC),cv2=c=>c&&sf(civLook(c,sh.t0).o),bh=(R,T,i)=>holeGet(i||1.33,T||4600,holeN(R,DPR)),m=Math.min(W,H);
    if(!['bang','plasma','cmb','dark','web','star','galaxy','lens','shape'].includes(sh.sc)){skyPic(0);skyPic(1);}
    switch(sh.sc){case'title':case'bang':case'plasma':hotTile(4e4,0,1,prN);break;case'cmb':sf(SPC.cmb);hotTile(3e3,0,1,prN);break;case'dark':case'web':if(volHas('R')&&(sh.sc==='dark'||volHas(sh.reion?'Q':'P')))break;ionGet(prN);if(!['dark','web','end'].includes(shots[si].sc)||shots[si]===sh)webTex(LAW.Q*(framesAt(Math.max(sh.t0,SNAP[0].t))||{A:SNAP[0]}).A.D);break;
      case'star':sf(hot);nebPic('snr',3);turbPic();break;case'galaxy':g(sh.gkey||'home');break;case'bh':g('host');bh(m*0.05,7200);break;case'grb':sf(hot);nebPic('snr',9);break;case'merger':st('mA',15000);st('mB',9000);break;case'bhmerge':bh(m*0.03,6200);bh(m*0.045,6200);break;case'wdmerge':sf(SPC.wd);nebPic('snr',5);break;case'kilonova':sf(SPC.wd);break;
      case'sunbirth':sf(SPC.giant);sf(sun);nebPic('hii',5);break;case'earth':sf(SPC.magma);sf(SPC.molten);sf(SPC.young);sf({k:'terra',seed:47,sea:0.62,ice:62});sf(SPC.earth);sf(SPC.moon);break;case'civ':case'darkage':case'timewarp':case'tmach':case'truman':cv2(sh.civ);break;case'war':cv2(sh.civ);cv2(sh.civ2);break;
      case'dyson':case'engine':case'brain':sf(sun);break;case'galciv':g('civhost');st('civhost',14000);break;case'redgiant':sf(SPC.giant);sf(SPC.earth);sf(SPC.molten);break;case'wd':nebPic('pn',2);sf(SPC.wd);break;case'dimgal':case'evap':g('home');st('home',14000);break;case'end':if(sh.end==='rip'){st('home',14000);sf(sun);}break;
      case'nursery':nebPic('hii',5);break;case'pulsar':nebPic('snr',2);break;case'wr':nebPic('wr',2);sf(hot);break;case'tde':sf(sun);bh(m*0.043,9000,1.25);break;case'lens':lensPic();break;case'wormhole':g('wmA');g('wmB');break;}}
  /* 재생 전에 앞쪽 장면의 그림이 다 될 때까지 (길어야 7초) 기다림 */
  const FKIND=['star','giant','earth','terra','rock','lava','cmb','ice'],warmed=()=>!OGL||OGL.warm(FKIND.concat(shots.flatMap(q=>[q.civ,q.civ2]).filter(Boolean).map(c=>civLook(c,c.t0).o.k)));
  let prepTok=0;
  function prep(done){const tok=++prepTok,pe=$('aPrep'),t0=performance.now();pe.hidden=false;
    (function tick(){if(tok!==prepTok||!running){pe.hidden=true;return;}const e=performance.now()-t0;orbN.clear();gxWant=null;for(let i=0;i<4;i++)if(shots[si+i]){prN=9e3-i*1e3;try{need(shots[si+i]);}catch(x){}}const left=!!gxWant||!GW.idle||!warmed()||!!OGL&&OGL.busy;gxTick();if(OGL)for(let i=0;i<3;i++)OGL.tick();
      pe.querySelector('i').style.width=(100*(1-Math.exp(-e/2200))).toFixed(1)+'%';if(!left||e>7000){pe.hidden=true;done();}else setTimeout(tick,30);})();}
  function syncBtns(){$('aPause').textContent=paused?(si===shots.length-1&&shotT>=shots[si].dur?_t[2810]:_t[2089]):_t[2811];}
  /* ===== 장(章) 단추: 우주의 시대별로 묶어 바로 이동 · 시대마다 강조색 ===== */
  const CH_DEF=[[_t[2812],'#ffd27a'],[_t[2813],'#7fd3ff'],[_t[2814],'#a3e635'],[_t[991],'#f0abfc'],[_t[2815],'#c084fc'],[_t[2369],'#38bdf8']];
  const CIVSC=new Set(['civ','dyson','galciv','war','engine','brain','darkage','timewarp','ftl','tmach','truman']);
  function chapOf(sh){if(sh.sc==='title')return 0;if(sh.sc==='end'||sh.sc==='credits')return 5;if(CIVSC.has(sh.sc))return 3;const tR=cosT(_t[2068])||3.7e-4;if(sh.t0<tR*2.5)return 0;if(sh.t0<1.2)return 1;if(sh.t0<=(T0||13.8)*1.02)return 2;return 4;}
  function mmss(s){s=Math.round(s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
  function buildChaps(){let acc=0;const first={};shots.forEach((sh,i)=>{sh.ch=chapOf(sh);sh.at=acc;acc+=sh.dur;if(first[sh.ch]==null)first[sh.ch]=i;});
    const ks=Object.keys(first).map(Number).sort((x,y)=>x-y);
    $('aChap').innerHTML=ks.map((c,j)=>'<button data-chap="'+c+'" style="--c:'+CH_DEF[c][1]+'"><span class="sn">STAGE '+String(j+1).padStart(2,'0')+' · '+mmss(shots[first[c]].at)+'</span><span class="nm">'+esc(CH_DEF[c][0])+'</span></button>').join('');curCh=-1;}
  let curCh=-1;
  function syncChap(){const sh=shots[si];if(!sh||sh.ch===curCh)return;curCh=sh.ch;el.style.setProperty('--acc',CH_DEF[curCh][1]);for(const b of $('aChap').children)b.classList.toggle('on',+b.dataset.chap===curCh);
    const on=$('aChap').querySelector('.on');if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest',inline:'nearest'});}
  function goShot(i){elapsed=shots[i].at;si=i;shotT=0;for(const k in fired)if(parseInt(k,10)>=i)delete fired[k];syncChap();syncBtns();}
  function open(){if(!SNAP.length){toast(_t[2816]);return;}
    initRes();WEB_RE=null;dprCap=3;sphCap=1024;slowN=fastN=0;shots=buildShots();si=0;shotT=0;elapsed=0;fired={};totalDur=shots.reduce((a,s)=>a+s.dur,0);buildChaps();syncChap();cam={tx:CX,ty:CY,tz:0,dist:170,yaw:0.3,pitch:0.5,fov:600};
    resize();el.hidden=false;running=true;paused=false;syncBtns();C.setTransform(1,0,0,1,0,0);C.fillStyle='#000';C.fillRect(0,0,cv.width,cv.height);
    volStart();prep(()=>{if(!running)return;SND.setAnim(true);avgDt=0.016;last=performance.now();raf=requestAnimationFrame(frame);});}
  function close(){running=false;prepTok++;volStop();PIC.clear();LKC.clear();WM.cur=WM.old=WM.tr=null;$('aPrep').hidden=true;cancelAnimationFrame(raf);el.hidden=true;el.classList.remove('sv');sv=null;sloReset();SND.setAnim(false);}
  function jump(d){if(d>0){if(si<shots.length-1){elapsed+=shots[si].dur-shotT;si++;shotT=0;}}else{elapsed-=shotT;if(shotT<1&&si>0){si--;elapsed-=shots[si].dur;}shotT=0;elapsed=Math.max(0,elapsed);for(const k in fired)if(k.startsWith(String(si)))delete fired[k];}}
  addEventListener('resize',()=>{if(running)resize();});
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.id==='svWalk'){const f=sv&&sv.focus;walkGo(!sv?null:!f?sv.s:f.kind?f:planetObj(sv.s,f));return;}
    if(b.id==='svClose'){close();return;}if(b.id==='svPause'){V.playing=!V.playing;syncPlay();return;}
    if(b.id==='svSloBtn'){SLO.on=!SLO.on;try{localStorage.setItem('uni-slowmo',SLO.on?'1':'0');}catch(err){}sloBtn();if(!SLO.on){SLO.hold=0;}return;}
    if(b.id==='aClose')close();else if(b.id==='aPause'){if(paused&&si===shots.length-1&&shotT>=shots[si].dur){si=0;shotT=0;elapsed=0;fired={};}paused=!paused;syncBtns();}
    else if(b.id==='aSkip')jump(1);else if(b.id==='aPrev')jump(-1);
    else if(b.dataset.chap!=null){const c=+b.dataset.chap,i=shots.findIndex(s=>s.ch===c);if(i>=0)goShot(i);}});
  addEventListener('keydown',e=>{if(!running)return;if(sv){if(e.key==='Escape')close();return;}if(e.key==='Escape')close();else if(e.key===' '){e.preventDefault();$('aPause').click();}else if(e.key==='ArrowRight')jump(1);else if(e.key==='ArrowLeft')jump(-1);});
  return{open,close,openStar,get live(){return!!sv;},get slowK(){return sv&&SLO.on?SLO.k:1;},_sv:()=>sv,get running(){return running;},_shots:()=>shots,_seek:(i,tt)=>{si=i;shotT=tt||0;},_vol:()=>VW,_dbg:()=>({sphPerFr:+(sphMs/Math.max(frN,1)).toFixed(1),drawPerFr:+(frMs/Math.max(frN,1)).toFixed(1),_r:(sphMs=frMs=frN=0),prep:!$('aPrep').hidden,pics:PIC.size,paused,quality,dprCap:+dprCap.toFixed(2),DPR:+DPR.toFixed(2),avgDt:+avgDt.toFixed(4),sc:shots[si]&&shots[si].sc})};
})();
window.__SND=SND;window.__ANIM=ANIM;

/* ---------- 홈 화면 · 예시 우주로 진행하는 튜토리얼 ---------- */
const HOME=(()=>{
  const el=$('home'),body=$('homeBody'),co=$('coach'),box=$('coBox'),card=$('coCard');let step=-1,tick=0,again=false;
  const lawsEl2=$('laws');
  /* 노란 칸으로 짚을 대상: 선택자 · 요소를 돌려주는 함수 · 여러 요소(합친 영역) */
  const Q=s=>()=>document.querySelector(s),ROW=ni=>()=>{const x=document.querySelector(ni[0]==='L'?'[data-lv="'+ni.slice(1)+'"]':'[data-ni="'+ni+'"]');return x?x.closest('.law'):null;},
    SW=i=>()=>{const x=document.querySelector('#lawList [data-sw="'+i+'"]');return x?x.closest('.law'):null;},ALL=(...f)=>()=>f.map(g=>typeof g==='string'?document.querySelector(g):g()).filter(Boolean),
    GRP=n=>()=>document.querySelectorAll('#modeXtBox .grp')[n]||null,
    PANEL=(p,fn)=>()=>{if(fn)fn();openPanel(p);renderPanel();};
  const STEPS=[
   /* ── 1부 · 물리 법칙 화면 ── */
   {sel:null,pos:'center',title:_t[2817],html:_t[2818],enter(){pendingLaw=Object.assign({},LAW_DEF,DRAKE_DEF);openLaws();}},
   {sel:'#presets',pos:'bottom',title:_t[2819],html:_t[2820]},
   {sel:ROW('L0'),pos:'bottom',title:_t[2821],html:_t[2822]},
   {sel:ALL('.lsecTools',Q('.lsec[data-sec="mat"] .lsecH')),pos:'bottom',title:_t[2823],html:_t[2824]},
   {sel:ALL(ROW('L1'),ROW('L2')),pos:'bottom',title:_t[2825],html:_t[2826]},
   {sel:ALL(ROW('L20'),ROW('L10')),pos:'top',title:_t[2827],html:_t[2828]},
   {sel:ALL(ROW('L3'),ROW('L4'),ROW('L5')),pos:'bottom',title:_t[2829],html:_t[2830]},
   {sel:ALL(ROW('L6'),ROW('L19')),pos:'top',title:_t[2831],html:_t[2832]},
   {sel:ALL(ROW('L7'),ROW('L12'),ROW('L11')),pos:'top',title:_t[2833],html:_t[2834]},
   {sel:ALL(ROW('L17'),ROW('L18')),pos:'top',title:_t[2835],html:_t[2836]},
   {sel:ALL(ROW('L24'),ROW('L25')),pos:'top',title:XL('물리 법칙 ⑩ 별의 탄생과 죽음','Physical laws ⑩ Birth and death of stars'),html:XL('<b>초기 질량 함수 기울기 α</b>(기본 2.3, 크루파 2001)는 갓 태어난 별들의 질량 분포 dN/dM ∝ M<sup>−α</sup>를 정합니다. α가 작으면 8 M☉ 이상의 무거운 별이 늘어 초신성·블랙홀·무거운 원소가 많아지고, 초신성이 가스를 날려 보내는 되먹임도 세집니다. 크면 붉은 왜성이 대부분인 어둡고 조용한 은하가 됩니다.<br><br><b>중성자별 최대 질량(TOV 한계)</b>(기본 2.3 M☉)은 중성자의 축퇴압이 중력을 버틸 수 있는 상한입니다. 낮추면 초신성 뒤에 남는 중심핵이 모두 블랙홀이 되고(0.71 M☉: 오펜하이머–볼코프 1939), 높이면 가벼운 블랙홀 대신 무거운 중성자별이 남습니다. 약 3.2 M☉를 넘으면 소리가 빛보다 빨라야 하므로 인과율 경고가 뜹니다. 두 레버 모두 가운데 밝은 띠가 관측과 이론이 허용하는 구간(α 1.7~3.0, 1.2~3.2 M☉)입니다.','The <b>initial mass function slope α</b> (default 2.3, Kroupa 2001) sets the birth mass distribution of stars, dN/dM ∝ M<sup>−α</sup>. A smaller α means more stars above 8 M☉: more supernovae, black holes and heavy elements, and stronger supernova feedback blowing gas away. A larger α gives dim, quiet galaxies made mostly of red dwarfs.<br><br>The <b>maximum neutron-star mass (TOV limit)</b> (default 2.3 M☉) is the most that neutron degeneracy pressure can hold up. Lower it and every core left after a supernova becomes a black hole (0.71 M☉: Oppenheimer–Volkoff 1939); raise it and heavy neutron stars are left instead of light black holes. Above about 3.2 M☉ sound would have to outrun light, so a causality warning appears. On both levers the bright middle band is the range observations and theory allow (α 1.7–3.0, 1.2–3.2 M☉).')},
   {sel:ALL(ROW('L8'),ROW('L13')),pos:'top',title:_t[2837],html:_t[2838]},
   {sel:ALL(SW(14),SW(15),ROW('L16')),pos:'top',title:_t[2839],html:_t[2840]},
   {sel:ALL(ROW('L22'),ROW('L23'),ROW('L26'),ROW('L27')),pos:'top',title:XL('물리 법칙 ⑬ 가설적 천체와 시공간','Physical laws ⑬ Hypothetical objects and spacetime'),html:XL('아직 관측되지 않았지만 이론이 허용하는 천체 네 가지입니다. 모두 꺼진 채로 시작하고 <b>스위치</b>로 켭니다.<br>· <b>화이트홀</b>: 블랙홀을 시간 역전한 천체로, 아무것도 들어갈 수 없고 내뿜기만 합니다. 빅뱅 때 팽창이 늦게 시작된 \'지연된 핵\'이 원시 화이트홀로 분출해 근처 은하에 가스를 뿌린 뒤 블랙홀로 무너지고, 블랙홀은 양자 반등으로 화이트홀이 되어 터집니다.<br>· <b>통과 가능한 웜홀</b>: 이색 물질로 목을 받친 시공간의 지름길입니다. 두 입구가 서로 다른 은하에 놓이고, 은하를 채운 문명이 건너가 먼 은하를 식민화합니다. 이색 물질이 바닥나거나 타임머신이 되려 하면 무너집니다(호킹의 연대기 보호 추측).<br>· <b>우주 끈</b>: 대칭이 깨질 때 남은 1차원 결함으로, 옅은 금빛 선이 빛의 0.1~0.3배 속도로 지나갑니다. 끈 바로 뒤(각도 8πGμ 안쪽)의 은하가 둘로 보이는 중력 렌즈를 만들고, 장력 Gμ가 10⁻⁷을 넘으면 지나간 자리의 아직 은하가 아닌 헤일로에서 첫 별이 더 일찍 생깁니다.<br>· <b>쿼크별</b>: 새 중성자별 가운데 정한 비율이 쿼크 노바를 일으키며 기묘 물질 별로 바뀝니다.<br>레버는 차례로 화이트홀 수, 웜홀 쌍의 수, 끈의 장력, 쿼크별 비율입니다.','Four objects that theory allows but nobody has observed yet. All start switched off; turn them on with the <b>switch</b>.<br>· <b>White holes</b>: time-reversed black holes; nothing can enter, they only pour out. \'Lagging cores\' whose Big Bang expansion started late erupt as primordial white holes, spray gas onto nearby galaxies and collapse into black holes, and black holes quantum-bounce into exploding white holes.<br>· <b>Traversable wormholes</b>: shortcuts through spacetime propped open by exotic matter. The two mouths sit in different galaxies, and civilizations that fill their galaxy cross them to colonize distant galaxies. They collapse when the exotic matter runs out or when they are about to become a time machine (Hawking\'s chronology protection).<br>· <b>Cosmic strings</b>: one-dimensional defects left when a symmetry broke; faint golden lines sweep past at 0.1–0.3 c. They lens galaxies just behind them (within 8πGμ) into double images, and above a tension Gμ of 10⁻⁷ their wakes make halos that are not yet galaxies form their first stars earlier.<br>· <b>Quark stars</b>: the chosen fraction of newborn neutron stars turn into strange-matter stars in a quark nova.<br>The levers set, in order, the number of white holes, wormhole pairs, string tension and quark-star fraction.')},
   {sel:'#lawOut',pos:'top',title:_t[2841],html:_t[2842]},
   {sel:ALL('#drPre','#drList'),pos:'top',title:_t[2843],html:_t[2844]},
   {sel:'#drOut',pos:'top',title:_t[2845],html:_t[2846]},
   {sel:'#civfBox',pos:'top',title:_t[2847],html:_t[2848]},
   {sel:'#decBox',pos:'top',title:_t[2849],html:_t[2850]},
   {sel:ALL('#lawStart','#lawReset'),pos:'top',title:_t[2851],html:_t[2852],enter(){pendingLaw=Object.assign({},LAW_DEF,DRAKE_DEF);renderLaws();}},
   /* ── 2부 · 모드 ── */
   {sel:'#modeXa',pos:'bottom',title:_t[2853],html:_t[2854],enter(){MODE.xa=false;MODE.god=false;MODE.iv=false;XT.ftl.on=false;XT.tm.on=false;XT.fw.on=false;lawsEl2.hidden=true;$('xtScr').hidden=true;syncModes();modesEl.hidden=false;}},
   {sel:'#modeGod',pos:'bottom',title:_t[2855],html:_t[2856]},
   {sel:'#modeIv',pos:'top',title:_t[2857],html:_t[2858]},
   {sel:'#modeStart',pos:'top',title:_t[2859],html:_t[2860]},
   /* ── 3부 · 초월적 능력 ── */
   {sel:GRP(0),pos:'bottom',title:_t[2861],html:_t[2862],enter(){modesEl.hidden=true;renderModeXt();$('xtScr').hidden=false;}},
   {sel:GRP(1),pos:'top',title:_t[2863],html:_t[2864]},
   {sel:GRP(2),pos:'top',title:_t[2865],html:_t[2866]},
   {sel:ALL('.xtLive','#xtStart'),pos:'top',title:_t[2867],html:_t[2868]},
   /* ── 4부 · 시뮬레이션 화면 ── */
   {sel:null,pos:'bottom',title:_t[880],html:_t[2869],enter(){lawsEl2.hidden=true;modesEl.hidden=true;$('xtScr').hidden=true;seed=20261113;V.auto=true;startUniverse(Object.assign({},LAW_DEF,DRAKE_DEF),false);const a=$('autoBtn');if(a)a.setAttribute('aria-checked','true');}},
   {sel:'#hud',pos:'bottom',title:_t[2870],html:_t[2871]},
   {sel:ALL('#play','#slower','#speed','#faster','#speedTxt','#momBtn'),pos:'top',title:_t[2872],html:_t[2873]},
   {sel:ALL('#autoBtn','#autoMode'),pos:'top',title:_t[2874],html:_t[2875]},
   {sel:'#tl',pos:'top',title:_t[2876],html:_t[2877]},
   {sel:null,pos:'bottom',title:_t[2878],html:_t[2879],enter(){V.playing=true;syncPlay();V.ff={target:0.6};},ready:()=>!V.ff&&S.t>=0.59,wait:_t[2880]},
   {sel:'#favBar',pos:'bottom',title:_t[2881],html:_t[2882],enter(){V.playing=true;syncPlay();V.ff={target:T0||13.8};},ready:()=>!V.ff&&S.t>=(T0||13.8)-0.01,done(){V.playing=false;syncPlay();},wait:_t[2883]},
   {sel:'#zoom',pos:'bottom',title:_t[2884],html:_t[2885],enter(){V.playing=false;syncPlay();const s=S.famous&&S.famous.sun;if(s&&inFrame(s)){showInfo(s);zoomPreset('gal');}}},
   {sel:null,pos:'bottom',title:_t[2886],html:_t[2887],enter(){const s=S.famous&&S.famous.sun;if(s&&inFrame(s)){if(V.sel!==s)showInfo(s);zoomPreset('star');}}},
   {sel:'#info',pos:'bottom',title:_t[2888],html:_t[2889],enter(){const s=S.famous&&S.famous.sun;if(s&&V.sel!==s&&inFrame(s))showInfo(s);}},
   {sel:'#iActs',pos:'bottom',title:_t[2890],html:_t[2891]},
   {sel:'#iActs',pos:'bottom',title:XL('천체 정보 창 ③ 3D 보기와 슬로모션','Object details ③ 3D view and slow motion'),html:XL('<b>이미지로 보기</b>로 연 3D 화면에서는 적색거성 팽창, 초신성, 행성이 삼켜지거나 부서지는 순간이 오면 <b>시간이 저절로 느려집니다</b>(최저 1/100배속). 사건 직전에는 정지선 앞의 자동차처럼 서서히 감속하고, 부풀어 오르는 단계는 십여 초에 걸쳐 보여 주며, 폭발 직후 몇 초는 가장 느린 속도로 붙듭니다. 그동안 오른쪽 위에 \'◐ 슬로모션 · 시간 1/25배속 — 초신성 폭발\' 같은 안내가 뜨고 위아래에 검은 띠가 들어옵니다. 아래 <b>슬로모션 켬/끔</b> 버튼으로 끌 수 있고, 설정은 기억됩니다. 3D 화면은 끌어서 회전, 휠·두 손가락으로 확대하고, 천체를 누르면 그 천체로 이동합니다.','In the 3D view opened with <b>View as image</b>, <b>time slows down on its own</b> when a red giant swells, a supernova goes off or a planet is swallowed or destroyed (down to 1/100 speed). It brakes gradually before the event like a car at a stop line, stretches swelling phases over a dozen seconds, and holds the slowest speed for a few seconds after an explosion. Meanwhile a note such as \'◐ Slow motion · time 1/25× — supernova\' appears at the top right with black bars above and below. Turn it off with the <b>Slow-mo on/off</b> button at the bottom; the choice is remembered. Drag to rotate the 3D view, use the wheel or two fingers to zoom, and tap an object to fly to it.')},
   {sel:'#info',pos:'bottom',title:XL('행성 정보 · 생명 시뮬로 가져가기','Planet details · bring it to the life sim'),html:XL('이번에는 <b>지구</b>를 골랐습니다. 행성 정보 창에는 공전·자전 주기, 표면 온도, 거주 가능성, 그리고 지금 생명이 사는지가 나옵니다. 살아 있는 보통 별의 행성에는 맨 아래에 <b>생명 진화 시뮬레이션</b>으로 가는 버튼이 붙습니다. 지금 생명이 사는 행성은 <b>🧬 생명 거주 행성을 생명 시뮬로 가져가기</b>로 강조되고, 다른 행성은 <b>이 조건으로 항성/행성 생성</b>입니다.<br><br>누르면 모항성의 질량·금속 함량·이 우주에서의 수명과 지난 나이, 행성의 궤도·질량·자전·바다·위성·표면 온도가 생명 시뮬의 설정으로 넘어갑니다. 지적 생명이 사는 행성이면 그 종족의 특징(체격·눈·피부·대사·사회 구조 등)이 첫 유전체가 됩니다. 튜토리얼 중에는 누르지 말고 <b>다음</b>으로 넘어가세요.','This time <b>Earth</b> is selected. A planet window shows orbital and rotation periods, surface temperature, habitability and whether life lives there now. Planets of living ordinary stars get a button at the bottom that leads to the <b>life evolution simulation</b>. Planets with life now are highlighted as <b>🧬 Bring this inhabited planet to the life sim</b>; others say <b>Create this star/planet in the life sim</b>.<br><br>Pressing it carries the host star\'s mass, metallicity, lifetime in this universe and how much of it has passed, and the planet\'s orbit, mass, rotation, ocean, moons and surface temperature over to the life sim\'s settings. If intelligent life lives there, that species\' traits (build, eyes, skin, metabolism, social structure…) become the first genome. During the tutorial, don\'t press it; just go <b>Next</b>.'),enter(){const s=S.famous&&S.famous.sun,c=s&&AL('civs').find(c=>c.star===s&&c.planet);if(c&&inFrame(s))showInfo(planetObj(s,c.planet));}},
   {sel:'#panel',pos:'bottom',title:_t[2892],html:_t[2893],enter:PANEL('nav',()=>{$('zfit').click();})},
   {sel:'#panel',pos:'bottom',title:_t[2894],html:_t[2895],enter:PANEL('search')},
   {sel:'#panel',pos:'bottom',title:_t[2896],html:_t[2897],enter:PANEL('log')},
   {sel:'#panel',pos:'bottom',title:_t[2898],html:_t[2899],enter:PANEL('fav')},
   {sel:'#panel',pos:'bottom',title:_t[2900],html:_t[2901],enter:PANEL('civ',()=>{V.civTab='list';})},
   {sel:'#panel',pos:'bottom',title:_t[2902],html:_t[2903],enter:PANEL('civ',()=>{V.civTab='rel';})},
   {sel:'#panel',pos:'bottom',title:_t[2904],html:_t[2905],enter:PANEL('xt')},
   {sel:'#panel',pos:'bottom',title:_t[2906],html:_t[2907],enter:PANEL('set')},
   {sel:'#panel',pos:'bottom',title:_t[2908],html:_t[2909],enter:PANEL('about')},
   {sel:null,pos:'center',title:_t[2910],html:_t[2911],enter(){closePanel();}},
   {sel:null,pos:'center',title:XL('여럿이 함께 · 단체 실행','Together · group play'),html:XL('시작 화면의 <b>👥 단체 실행</b>으로 여럿이 함께 할 수 있습니다. 한 명이 <b>관리/관전자(MS) 코드</b>(영어 대문자 + 숫자 5자리)를 만들고, 팀원은 그 코드와 닉네임으로 들어옵니다. MS가 <b>시뮬 설정 시작</b>을 누르면 팀원은 각자 물리 법칙 → 모드 → 초월적 능력을 자유롭게 오가며 고르고, 마지막 버튼 자리의 <b>조정 완료</b>를 누릅니다. 모두 완료하면 함께 시작하고, MS가 강제로 시작할 수도 있습니다.<br><br>MS는 모든 우주를 <b>분할 화면</b>으로 지켜보고, 한 명을 누르면 그 우주의 모든 탭과 과거 재생을 쓸 수 있습니다. 그동안 그 팀원의 재생·속도는 MS가 정합니다. MS는 개입·빨리 감기·3D 하이라이트를 쓸 수 없습니다. 모든 우주가 끝나면 MS는 법칙과 결과를 비교하는 <b>그룹 통계</b>를 열거나 <b>새 게임</b>을 시작합니다.','Use <b>👥 Group play</b> on the start screen to play together. One person creates a <b>managing spectator (MS) code</b> (5 capital letters and digits) and teammates join with that code and a nickname. When the MS presses <b>Start simulation setup</b>, each teammate moves freely between laws → modes → transcendent abilities, then presses <b>Ready</b> where the last button used to be. Everyone starts together once all are ready, or when the MS forces the start.<br><br>The MS watches every universe in a <b>split view</b>; clicking one opens all of its tabs and lets the MS replay its past. Meanwhile the MS controls play and speed for that teammate. The MS cannot interfere, fast-forward or use the 3D highlight. When every universe has ended, the MS can open <b>group statistics</b> comparing laws and outcomes, or start a <b>new game</b>.')},
   {sel:null,pos:'center',final:true,title:_t[2912],html:_t[2913]},
  ];
  /* 짚는 대상 요소들 (선택자 · 함수 · 배열) */
  function targets(st){if(!st||!st.sel)return[];let t=typeof st.sel==='function'?st.sel():document.querySelector(st.sel);if(!t)return[];if(!Array.isArray(t))t=[t];
    t.forEach(e=>{const sc=e&&e.closest&&e.closest('.lsec.closed');if(sc){sc.classList.remove('closed');const b=sc.querySelector('.lsecH');if(b)b.setAttribute('aria-expanded','true');}}); /* 접힌 묶음 안의 칸이면 펼쳐서 보여 줌 */
    return t.filter(e=>e&&!e.hidden&&getComputedStyle(e).display!=='none');}
  /* 노란 칸 바깥을 덮는 네 장의 막 (칸이 없으면 화면 전체) — 칸 안쪽과 설명 창만 누를 수 있음 */
  const blk=[0,1,2,3].map(()=>{const d=document.createElement('div');d.className='coBlk';co.appendChild(d);return d;});
  ['pointerdown','pointerup','click','dblclick','wheel','touchstart','touchmove','contextmenu','mousedown'].forEach(ev=>blk.forEach(d=>d.addEventListener(ev,e=>{e.preventDefault();e.stopPropagation();},{passive:false})));
  let hole=null;
  function setBlk(x,y,w,h){const s=(d,a,b,c,e)=>{d.style.cssText='left:'+a+'px;top:'+b+'px;width:'+Math.max(0,c)+'px;height:'+Math.max(0,e)+'px';};
    if(w==null){s(blk[0],0,0,innerWidth,innerHeight);for(let i=1;i<4;i++)s(blk[i],0,0,0,0);hole=null;return;}
    s(blk[0],0,0,innerWidth,y);s(blk[1],0,y+h,innerWidth,innerHeight-y-h);s(blk[2],0,y,x,h);s(blk[3],x+w,y,innerWidth-x-w,h);hole={x,y,w,h};}
  function place(){
    const st=STEPS[step];if(!st)return;let r=null;
    for(const t of targets(st)){const q=t.getBoundingClientRect();if(q.width<=2||q.height<=2)continue;r=r?{left:Math.min(r.left,q.left),top:Math.min(r.top,q.top),right:Math.max(r.right,q.right),bottom:Math.max(r.bottom,q.bottom)}:{left:q.left,top:q.top,right:q.right,bottom:q.bottom};}
    if(r){const p=6,x=Math.max(4,r.left-p),y=Math.max(4,r.top-p),w=Math.min(innerWidth-4,r.right+p)-x,h=Math.min(innerHeight-4,r.bottom+p)-y;box.style.cssText='display:block;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';setBlk(x,y,w,h);}
    else{box.style.display='none';setBlk();}
    let pos=st.pos;if(r&&pos!=='center'){const mid=(r.top+r.bottom)/2;pos=mid>innerHeight*0.55?'top':mid<innerHeight*0.4?'bottom':st.pos;}
    card.className='coCard '+pos;
    const nb=card.querySelector('[data-c="next"]');if(nb&&st.ready){const ok=st.ready();if(ok&&nb.disabled){nb.disabled=false;nb.textContent=_t[2914];if(st.done)st.done();const w=card.querySelector('.coWait');if(w)w.remove();}}
  }
  function show(){
    const st=STEPS[step];try{if(st.enter)st.enter();}catch(e){console.error(e);}
    {const tg=targets(st);if(tg.length&&((lawsEl2&&!lawsEl2.hidden)||!$('xtScr').hidden||!modesEl.hidden))tg[0].scrollIntoView({block:st.pos==='top'?'start':'center'});}
    const waiting=st.ready&&!st.ready();
    card.innerHTML=_t[2915]+(step+1)+' / '+STEPS.length+_t[2916]+st.title+'</h3><p>'+st.html+'</p>'+(waiting?'<div class="coWait">'+st.wait+'</div>':'')+
      (st.final?_t[2917]:'<div class="coBtns"><button class="primary" data-c="next"'+(waiting?' disabled':'')+'>'+(waiting?_t[2918]:_t[2914])+'</button></div>');
    if(st.ready&&!waiting&&st.done)st.done();
    place();}
  /* 튜토리얼 중 키보드: 설명 창과 노란 칸 안의 요소에서만 동작 */
  addEventListener('keydown',e=>{if(step<0||co.hidden)return;const t=e.target;if(card.contains(t))return;
    if(e.key==='Tab'||e.key==='Shift')return;
    if(t&&t!==document.body&&targets(STEPS[step]).some(x=>x.contains(t)))return;
    e.stopPropagation();e.preventDefault();},true);
  function startTour(){el.hidden=true;co.hidden=false;step=0;show();clearInterval(tick);tick=setInterval(place,250);}
  function endTour(mode){clearInterval(tick);co.hidden=true;step=-1;
    if(!V.started){openLaws();return;}
    if(mode==='own'){closePanel();openLaws();}else{lawsEl2.hidden=true;V.ff=null;if(mode==='keep'){V.playing=true;syncPlay();}}}
  function renderHome(){body.innerHTML=_t[2919]+(again?_t[2920]:_t[2921])+'</button></div><p class="hmNote">'+(again?_t[2922]:_t[2923].replace('{N}',STEPS.length))+'</p>';}
  function open(isAgain){again=!!isAgain;el.hidden=false;renderHome();}
  function close(){el.hidden=true;if(V.tutPlay){V.tutPlay=false;V.playing=true;syncPlay();}}
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!b.dataset.h)return;if(b.dataset.h==='yes'){V.tutPlay=false;startTour();}else close();});
  card.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!b.dataset.c)return;const c=b.dataset.c;
    if(c==='next'){if(step<STEPS.length-1){step++;show();}}else if(c==='skip')endTour(V.started?'stay':'laws');else endTour(c);});
  return{open,close,start(){V.tutPlay=false;startTour();},get touring(){return step>=0;}};
})();
if(typeof OPT!=='undefined'&&OPT&&OPT.tour)HOME.start(); // 홈 화면(언어·튜토리얼 선택)은 앱이 시작되기 전에 따로 뜬다

})();


document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||!t.dataset.xt)return;const [g,k]=t.dataset.xt.split('.'),x=+t.value/1000,o=XT[g];let txt;
  if(k==='n'){o.n=+(0.5*Math.pow(100,x)).toPrecision(2);txt=fwN(o.n);}else if(k==='max'){const n=Math.round(x*10)+1;o.max=n>10?Infinity:n;txt=n>10?_t[2226]:_t[2225]+n+_t[772];}else if(k==='k'){o.k=Math.round((0.5+x*3.5)*20)/20;txt='K ≥ '+o.k.toFixed(2);}else if(k==='p'){o.p=Math.round(x*100)/100;txt=Math.round(o.p*100)+'%';}else if(k==='e'){o.e=Math.round(x*100)/100;txt=Math.round(o.e*100)+'%';}else{o.v=Math.max(1.1,+Math.pow(10,x*4).toPrecision(2));txt=cMul(o.v);}
  if(t.nextElementSibling)t.nextElementSibling.textContent=txt;});

}
