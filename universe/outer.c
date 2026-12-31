/* 바깥 은하 수백만 개 키우기 (outer.js의 grow와 같은 계산을 네 개씩 묶어서)
   은하 하나의 한 걸음: 성장사 M(t) → 자라는 빠르기 → 유체 계산에서 얻은 별 형성률 표 (헤일로 질량 × 자라는 비율 × 들어온 가스) → 남는 들쭉날쭉함 → 별의 양과 평균 나이
   오르내림의 파동 sin(ωt + φ)는 sin·cos의 덧셈으로 풀어, 파동마다 은하의 cosφ, sinφ만 갖고 있으면 됨
   clang --target=wasm32 -O3 -msimd128 -ffast-math -fno-builtin -nostdlib -Wl,--no-entry -Wl,--export-dynamic -fvisibility=hidden -Wl,-z,stack-size=65536 -Wl,--max-memory=268435456 -o outer.wasm outer.c */
#define EX __attribute__((visibility("default")))
typedef float F;typedef unsigned U;
#define NG 8192 /* 한 번에 다루는 은하 */
#define NT (2240+504+56+561*3) /* 한 시각의 표 */
#define NS 12
extern unsigned char __heap_base;static unsigned long top=0;
static void*al(unsigned long b){if(!top)top=(unsigned long)&__heap_base;top=(top+15)&~15ul;unsigned long p=top;top+=b;long nd=(long)((top+65535)>>16)-(long)__builtin_wasm_memory_size(0);if(nd>0&&__builtin_wasm_memory_grow(0,nd)==(unsigned long)-1)return 0;return(void*)p;}
EX F lF[NG],u0[NG],us[NG],tI[NG],Ms[NG],sf[NG],tm[NG],ev[4*32768],IV[6004],SL[8193],hd[16];EX U sd[NG];static F cs[NS][NG],sn[NS][NG],un[NG],nn[NG],lm[NG],rr[NG],lg[NG],ln[NG],st[NG];static F*tb[2048];
EX F*p_lF(void){return lF;}EX F*p_u0(void){return u0;}EX F*p_us(void){return us;}EX F*p_tI(void){return tI;}EX F*p_Ms(void){return Ms;}EX F*p_sf(void){return sf;}EX F*p_tm(void){return tm;}EX F*p_ev(void){return ev;}EX F*p_IV(void){return IV;}EX F*p_SL(void){return SL;}EX U*p_sd(void){return sd;}
/* 시각의 표 하나의 자리. 앞의 16칸: um, us, lt, lk, gk, fb, gf, h, tm, om, t */
EX F*tab(int i){if(i<0||i>=2048)return 0;if(!tb[i])tb[i]=al((NT+16)*4);return tb[i];}
static const U PQ[NS]={6301,6311,6317,6323,6329,6203,6211,6217,6221,6283,6271,6257};
static const F OM[NS]={0.30f,0.92f,1.64f,2.59f,4.36f,1,4,7,11,0.8f,2.6f,7},AM[NS]={1,1,1,1,1,0.7071f,0.7071f,0.7071f,0.7071f,1,0.8f,0.5f};
static const F G0[8]={-2.6f,-2,-1.5f,-1.1f,-0.8f,-0.5f,-0.25f,0},U0[5]={-1.15f,-0.65f,-0.2f,0.2f,0.75f};
static F GD[8],UD[5];static unsigned char GI[131],UI[97];
static inline F sinT(double x){double q=x*(8192/6.283185307179586);long i=(long)__builtin_floor(q);F f=(F)(q-i);int k=i&8191;return SL[k]+(SL[k+1]-SL[k])*f;}
/* 빠른 지수·로그 (상대 오차 10⁻⁵쯤): 네 개씩 묶여 돎 */
static inline F expf_(F x){x*=1.44269504f;x=x<-120?-120:x>120?120:x;F i=__builtin_floorf(x),f=x-i;F p=1.f+f*(0.69314718f+f*(0.24022651f+f*(0.05550411f+f*(0.00961813f+f*(0.00133336f+f*0.00015469f)))));union{int i;F f;}u;u.i=((int)i+127)<<23;return p*u.f;}
static inline F logf_(F x){union{F f;int i;}u;u.f=x;int e=((u.i-0x3f3504f3)>>23);u.i-=e<<23;F m=u.f-1.f,s=m/(2.f+m),z=s*s;return e*0.69314718f+2.f*s*(1.f+z*(0.33333333f+z*(0.2f+z*(0.14285714f+z*0.11111111f))));}
EX void init(void){for(int i=0;i<7;i++)GD[i]=1/(G0[i+1]-G0[i]);for(int i=0;i<4;i++)UD[i]=1/(U0[i+1]-U0[i]);for(int i=0;i<130;i++){int c=0;while(c<6&&G0[c+1]<=-2.6f+(i+0.5f)*0.02f)c++;GI[i]=c;}for(int i=0;i<96;i++){int d=0;while(d<3&&U0[d+1]<=-1.15f+(i+0.5f)*0.02f)d++;UI[i]=d;}}
/* 은하 n개를 마디 a → b까지. ne: 가라앉은 위성의 수, ei: 이미 더한 것까지. 돌려주는 값: 새 ei */
EX int run(int n,int a,int b,int ne,int ei,F iu,int nu){
  for(int k=0;k<NS;k++)for(int i=0;i<n;i++){double p=(sd[i]%PQ[k])*1e-3;sn[k][i]=AM[k]*sinT(p);cs[k][i]=AM[k]*sinT(p+1.5707963267948966);}
  for(int q=a;q<b;q++){const F*T=tb[q],um=T[0],us_=T[1],lk=T[3],gk=T[4],fb=T[5],gf=T[6],hh=0.59f*T[7],t=T[8],om=T[9],te=T[10]+T[7];const F*A=T+16,*BT=A+2240,*WN=BT+504,*C=WN+56,*RA=C+561,*RB=RA+561;const double lt=T[2];F S[NS],K[NS];for(int k=0;k<NS;k++){S[k]=sinT(OM[k]*lt);K[k]=sinT(OM[k]*lt+1.5707963267948966);}
    for(int i=0;i<n;i++)un[i]=um+us_*(S[0]*cs[0][i]+K[0]*sn[0][i]+S[1]*cs[1][i]+K[1]*sn[1][i]+S[2]*cs[2][i]+K[2]*sn[2][i]+S[3]*cs[3][i]+K[3]*sn[3][i]+S[4]*cs[4][i]+K[4]*sn[4][i]);
    for(int i=0;i<n;i++)nn[i]=S[5]*cs[5][i]+K[5]*sn[5][i]+S[6]*cs[6][i]+K[6]*sn[6][i]+S[7]*cs[7][i]+K[7]*sn[7][i]+S[8]*cs[8][i]+K[8]*sn[8][i];
    for(int i=0;i<n;i++)st[i]=S[9]*cs[9][i]+K[9]*sn[9][i]+S[10]*cs[10][i]+K[10]*sn[10][i]+S[11]*cs[11][i]+K[11]*sn[11][i];
    for(int i=0;i<n;i++){F x=(u0[i]-us[i]*om)*iu;x=x<0?0:x;int k=(int)x;k=k>nu?nu:k;F f=x-k;f=f>1?1:f;F l=IV[k]+(IV[k+1]-IV[k])*f,y=(l-5.6f)*50;int j=(int)y;j=j>559?559:j;f=y-j;lm[i]=l+C[j]+(C[j+1]-C[j])*f;rr[i]=l>=lF[i]+0.5f?0:us[i]*(RA[j]+(RA[j+1]-RA[j])*f)+RB[j]+(RB[j+1]-RB[j])*f;}
    for(int i=0;i<n;i++)lg[i]=rr[i]>1e-12f?logf_(rr[i]>1e-12f?rr[i]:1.f)*0.4342944819f+lk:-9.f;
    for(int i=0;i<n;i++){F x=(lm[i]-5)*5;x=x<0?0:x>54.999f?54.999f:x;int j=(int)x;F e=x-j,g=lg[i],u=un[i];int c=g<=-2.6f?0:g>=-0.001f?6:GI[(int)((g+2.6f)*50)],d=u<=-1.15f?0:u>=0.75f?3:UI[(int)((u+1.15f)*50)];F h=(g-G0[c])*GD[c],r=(u-U0[d])*UD[d];h=h<0?0:h>1?1:h;r=r<0?0:r>1?1:r;const F*z=A+(j*8+c)*5+d,*w=z+40;
      F a0=(z[0]*(1-r)+z[1]*r)*(1-h)+(z[5]*(1-r)+z[6]*r)*h,a1=(w[0]*(1-r)+w[1]*r)*(1-h)+(w[5]*(1-r)+w[6]*r)*h,L=a0*(1-e)+a1*e-gf;if(L>-2.996f){F cp=logf_((rr[i]>0?rr[i]*gk:0)+0.05f);if(L>cp)L=cp;}
      F W=WN[j]*(1-e)+WN[j+1]*e,v=W<=0?nn[i]:W>=1?st[i]:__builtin_sqrtf(1-W)*nn[i]+__builtin_sqrtf(W)*st[i],b=(v+2)*2;b=b<0?0:b>7.999f?7.999f:b;int bi=(int)b;F f=b-bi;const F*o=BT+j*9+bi;ln[i]=L+(o[0]*(1-f)+o[1]*f)*(1-e)+(o[9]*(1-f)+o[10]*f)*e+fb+lm[i]*2.302585093f;}
    for(int i=0;i<n;i++){F s=t>tI[i]||u0[i]<=us[i]*om?0:expf_(ln[i]),dm=s*hh,m0=Ms[i],m1=m0+dm;sf[i]=s;tm[i]=m1>0?(tm[i]*m0+t*dm)/m1:0;Ms[i]=m1;}
    while(ei<ne&&ev[ei*4]<te){int i=(int)ev[ei*4+1];F m=ev[ei*4+2]*0.9816f;if(m>0){F m0=Ms[i];tm[i]=(tm[i]*m0+0.6f*ev[ei*4]*m)/(m0+m);Ms[i]=m0+m;}ei++;}}
  return ei;}
