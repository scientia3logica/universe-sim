/* 우주 거미줄의 계산기: web.c(중력) + 기본 거미줄에 필요한 것들 */
#include "web.c"
EX F*p_rho(void){return RHO;}EX F*p_z(void){return Zp;}
/* RHO의 백색 잡음 → 파동 (RE, IM): 기본 격자의 처음 요동 */
EX F*noise(void){zf(RHO,RE,IM,(long)NM*NM,&ZM);fxy(RE,IM,NM,NZ/2,&PM,1);long n=(long)NM*NM*NZ/2;for(long p=0;p<n;p++){SR[p]=RE[p];SI[p]=IM[p];}return SR;}
EX void dens(void){deposit();}
