/* 사전 조정 단계(항성·행성·유전체·시뮬레이션)의 i 버튼과 정보 창.
   각 항목: '이 시뮬레이션에서는'(엔진이 이 값을 어떻게 쓰는지) → 값을 하나만 바꿔 엔진 진단(E.diagnose)을 다시 돌린 비교표 → 접힌 계산식 → 관련 논문(정식 출판본).
   ui.js(또는 ui.en.js)의 window.EVO_TL 연결 고리를 쓴다. 줄(.row)은 자주 다시 그려지므로 MutationObserver로 i 버튼을 다시 붙인다. */
(function(){
'use strict';
const U=window.EVO_TL;if(!U||!U.E)return;
const E=U.E,GI=U.GI,esc=U.esc;
const EN=window.EVO_LANG==='en';
const T=(ko,en)=>EN?en:ko;
const fx=(v,d)=>Number(v).toFixed(d);
const sig=v=>{const a=Math.abs(v);return a>=100?fx(v,0):a>=10?fx(v,1):a>=1?fx(v,2):a>=0.01?fx(v,3):v===0?'0':v.toExponential(1);};

/* ---------- 관련 논문 (모두 학술지에 정식 출판된 논문) ---------- */
const P={
 kop13:['Kopparapu, R. K. et al.',2013,'Habitable zones around main-sequence stars: new estimates','ApJ 765, 131','https://arxiv.org/abs/1301.6674'],
 shi16:['Shields, A. L., Ballard, S. & Johnson, J. A.',2016,'The habitability of planets orbiting M-dwarf stars','Physics Reports 663, 1','https://arxiv.org/abs/1610.05765'],
 seg10:['Segura, A. et al.',2010,'The effect of a strong stellar flare on the atmospheric chemistry of an Earth-like planet orbiting an M dwarf','Astrobiology 10, 751','https://arxiv.org/abs/1006.0022'],
 gou81:['Gough, D. O.',1981,'Solar interior structure and luminosity variations','Solar Physics 74, 21','https://doi.org/10.1007/BF00151270'],
 bar17:['Barnes, R.',2017,'Tidal locking of habitable exoplanets','Celestial Mechanics and Dynamical Astronomy 129, 509','https://arxiv.org/abs/1708.02981'],
 spi09:['Spiegel, D. S., Menou, K. & Scharf, C. A.',2009,'Habitable climates: the influence of obliquity','ApJ 691, 596','https://arxiv.org/abs/0807.4180'],
 yan13:['Yang, J., Cowan, N. B. & Abbot, D. S.',2013,'Stabilizing cloud feedback dramatically expands the habitable zone of tidally locked planets','ApJ Letters 771, L45','https://arxiv.org/abs/1307.0515'],
 las93:['Laskar, J., Joutel, F. & Robutel, P.',1993,'Stabilization of the Earth’s obliquity by the Moon','Nature 361, 615','https://doi.org/10.1038/361615a0'],
 wal81:['Walker, J. C. G., Hays, P. B. & Kasting, J. F.',1981,'A negative feedback mechanism for the long-term stabilization of Earth’s surface temperature','J. Geophys. Res. 86, 9776','https://doi.org/10.1029/JC086iC10p09776'],
 lyo14:['Lyons, T. W., Reinhard, C. T. & Planavsky, N. J.',2014,'The rise of oxygen in Earth’s early ocean and atmosphere','Nature 506, 307','https://doi.org/10.1038/nature13068'],
 rot01:['Rothschild, L. J. & Mancinelli, R. L.',2001,'Life in extreme environments','Nature 409, 1092','https://doi.org/10.1038/35059215'],
 val06:['Valencia, D., O’Connell, R. J. & Sasselov, D.',2006,'Internal structure of massive terrestrial planets','Icarus 181, 545','https://arxiv.org/abs/astro-ph/0511150'],
 tar10:['Tarduno, J. A. et al.',2010,'Geodynamo, solar wind, and magnetopause 3.4 to 3.45 billion years ago','Science 327, 1238','https://doi.org/10.1126/science.1183445'],
 pav00:['Pavlov, A. A. et al.',2000,'Greenhouse warming by CH₄ in the atmosphere of early Earth','J. Geophys. Res. 105, 11981','https://doi.org/10.1029/1999JE001134'],
 rei17:['Reinhard, C. T. et al.',2017,'Evolution of the global phosphorus cycle','Nature 541, 386','https://doi.org/10.1038/nature20772'],
 hal17:['Halevy, I. & Bachan, A.',2017,'The geologic history of seawater pH','Science 355, 1069','https://ui.adsabs.harvard.edu/abs/2017Sci...355.1069H'],
 kia07:['Kiang, N. Y. et al.',2007,'Spectral signatures of photosynthesis. II. Coevolution with other stars and the atmosphere on extrasolar worlds','Astrobiology 7, 252','https://arxiv.org/abs/astro-ph/0701391'],
 mar08:['Martin, W., Baross, J., Kelley, D. & Russell, M. J.',2008,'Hydrothermal vents and the origin of life','Nature Reviews Microbiology 6, 805','https://doi.org/10.1038/nrmicro1991'],
 cat05:['Catling, D. C. et al.',2005,'Why O₂ is required by complex life on habitable planets and the concept of planetary “oxygenation time”','Astrobiology 5, 415','https://doi.org/10.1089/ast.2005.5.415'],
 iml13:['Imlay, J. A.',2013,'The molecular mechanisms and physiological consequences of oxidative stress: lessons from a model bacterium','Nature Reviews Microbiology 11, 443','https://doi.org/10.1038/nrmicro3032'],
 bro04:['Brown, J. H. et al.',2004,'Toward a metabolic theory of ecology','Ecology 85, 1771','https://doi.org/10.1890/03-9000'],
 gil01:['Gillooly, J. F. et al.',2001,'Effects of size and temperature on metabolic rate','Science 293, 2248','https://pubmed.ncbi.nlm.nih.gov/11567137/'],
 fis16:['Fischer, W. W., Hemp, J. & Johnson, J. E.',2016,'Evolution of oxygenic photosynthesis','Annual Review of Earth and Planetary Sciences 44, 647','https://ui.adsabs.harvard.edu/abs/2016AREPS..44..647F'],
 kri13:['Krisko, A. & Radman, M.',2013,'Biology of extreme radiation resistance: the way of Deinococcus radiodurans','Cold Spring Harbor Perspectives in Biology 5, a012765','https://doi.org/10.1101/cshperspect.a012765'],
 len11:['Lennon, J. T. & Jones, S. E.',2011,'Microbial seed banks: the ecological and evolutionary implications of dormancy','Nature Reviews Microbiology 9, 119','https://doi.org/10.1038/nrmicro2504'],
 lan10:['Lane, N. & Martin, W.',2010,'The energetics of genome complexity','Nature 467, 929','https://doi.org/10.1038/nature09486'],
 gro07:['Grosberg, R. K. & Strathmann, R. R.',2007,'The evolution of multicellularity: a minor major transition?','Annual Review of Ecology, Evolution, and Systematics 38, 621','https://scilit.com/publications/de87cf0ce03a6dd5b94dd44fa3328f85'],
 lyn16:['Lynch, M. et al.',2016,'Genetic drift, selection and the evolution of the mutation rate','Nature Reviews Genetics 17, 704','https://doi.org/10.1038/nrg.2016.104'],
 rez02:['Reznick, D., Bryant, M. J. & Bashey, F.',2002,'r- and K-selection revisited: the role of population regulation in life-history evolution','Ecology 83, 1509','https://www.scilit.net/publications/c9d86bdca42a6ff2d855750f286aff35'],
 ott09:['Otto, S. P.',2009,'The evolutionary enigma of sex','American Naturalist 174, S1','https://doi.org/10.1086/599084'],
 map05:['Mappes, J., Marples, N. & Endler, J. A.',2005,'The complex business of survival by aposematism','Trends in Ecology & Evolution 20, 598','https://researchonline.jcu.edu.au/29248/'],
 ste09:['Stevens, M. & Merilaita, S.',2009,'Animal camouflage: current issues and new perspectives','Phil. Trans. R. Soc. B 364, 423','https://pmc.ncbi.nlm.nih.gov/articles/PMC2674078/'],
 hof14:['Hoffman, B. M. et al.',2014,'Mechanism of nitrogen fixation by nitrogenase: the next stage','Chemical Reviews 114, 4041','https://pmc.ncbi.nlm.nih.gov/articles/PMC4012840/'],
 alp06:['Alpert, P.',2006,'Constraints of tolerance: why are desiccation-tolerant organisms so small or rare?','J. Exp. Biol. 209, 1575','https://cob.silverchair.com/jeb/article/209/9/1575/16947/'],
 och00:['Ochman, H., Lawrence, J. G. & Groisman, E. A.',2000,'Lateral gene transfer and the nature of bacterial innovation','Nature 405, 299','https://doi.org/10.1038/35012500'],
 nil94:['Nilsson, D.-E. & Pelger, S.',1994,'A pessimistic estimate of the time required for an eye to evolve','Proc. R. Soc. B 256, 53','https://lup.lub.lu.se/record/1728468'],
 rot05:['Roth, G. & Dicke, U.',2005,'Evolution of the brain and intelligence','Trends in Cognitive Sciences 9, 250','https://pubmed.ncbi.nlm.nih.gov/15866152/'],
 pay09:['Payne, J. L. et al.',2009,'Two-phase increase in the maximum size of life over 3.5 billion years reflects biological innovation and environmental opportunity','PNAS 106, 24','https://pmc.ncbi.nlm.nih.gov/articles/PMC2607246/'],
 ken97:['Kenrick, P. & Crane, P. R.',1997,'The origin and early evolution of plants on land','Nature 389, 33','https://doi.org/10.1038/37918'],
 ron07:['Ronce, O.',2007,'How does it feel to be like a rolling stone? Ten questions about dispersal evolution','Annual Review of Ecology, Evolution, and Systematics 38, 231','https://doi.org/10.1146/annurev.ecolsys.38.091206.095611'],
 fin04:['Finnerty, J. R. et al.',2004,'Origins of bilateral symmetry: Hox and dpp expression in a sea anemone','Science 304, 1335','https://scilit.com/publications/150c72625603385597b24888ebfdd632'],
 mon13:['Monahan-Earley, R., Dvorak, A. M. & Aird, W. C.',2013,'Evolutionary origins of the blood vascular system and endothelium','J. Thromb. Haemost. 11 (Suppl 1), 46','https://pmc.ncbi.nlm.nih.gov/articles/PMC5378490/'],
 din07:['Dingle, H. & Drake, V. A.',2007,'What is migration?','BioScience 57, 113','https://doi.org/10.1641/B570206'],
 smi74:['Smith, C. C. & Fretwell, S. D.',1974,'The optimal balance between size and number of offspring','American Naturalist 108, 499','https://doi.org/10.1086/282929'],
 cla10:['Clarke, A. & Pörtner, H.-O.',2010,'Temperature, metabolic power and the evolution of endothermy','Biological Reviews 85, 703','https://nora.nerc.ac.uk/id/eprint/12183/'],
 sch10:['Schulte, P. et al.',2010,'The Chicxulub asteroid impact and mass extinction at the Cretaceous-Paleogene boundary','Science 327, 1214','https://ui.adsabs.harvard.edu/abs/2010Sci...327.1214S'],
 rau82:['Raup, D. M. & Sepkoski, J. J.',1982,'Mass extinctions in the marine fossil record','Science 215, 1501','https://ui.adsabs.harvard.edu/abs/1982Sci...215.1501R'],
 fv05:['Fischer, D. A. & Valenti, J.',2005,'The planet-metallicity correlation','ApJ 622, 1102','https://ui.adsabs.harvard.edu/abs/2005ApJ...622.1102F'],
 wp02:['Williams, D. M. & Pollard, D.',2002,'Earth-like worlds on eccentric orbits: excursions beyond the habitable zone','International Journal of Astrobiology 1, 61','https://pure.psu.edu/en/publications/earth-like-worlds-on-eccentric-orbits-excursions-beyond-the-habit/'],
 zc17:['Zahnle, K. J. & Catling, D. C.',2017,'The cosmic shoreline: the evidence that escape determines which planets have atmospheres','ApJ 843, 122','https://arxiv.org/abs/1702.03386'],
 bal14:['Balbus, S. A.',2014,'Dynamical, biological and anthropic consequences of equal lunar and solar angular radii','Proc. R. Soc. A 470, 20140263','https://arxiv.org/abs/1406.0323'],
 ore08:['Oren, A.',2008,'Microbial life at high salt concentrations: phylogenetic and metabolic diversity','Saline Systems 4, 2','https://pmc.ncbi.nlm.nih.gov/articles/PMC2329653/'],
 tyr99:['Tyrrell, T.',1999,'The relative influences of nitrogen and phosphorus on oceanic primary production','Nature 400, 525','https://doi.org/10.1038/22941'],
 hol06:['Holland, H. D.',2006,'The oxygenation of the atmosphere and oceans','Phil. Trans. R. Soc. B 361, 903','https://pmc.ncbi.nlm.nih.gov/articles/PMC1578726/'],
 now06:['Nowak, M. A.',2006,'Five rules for the evolution of cooperation','Science 314, 1560','https://scilit.net/publications/64c88a1865e6a2e7e58906806ec5bee9'],
 mor07:['Moran, N. A.',2007,'Symbiosis as an adaptive process and source of phenotypic complexity','PNAS 104, 8627','https://pmc.ncbi.nlm.nih.gov/articles/PMC1876439/'],
 por07:['Porter, S. M.',2007,'Seawater chemistry and early carbonate biomineralization','Science 316, 1302','https://scilit.com/publications/5bef3b3f2aee6a1798ac845d9fe40438'],
 ben02:['Bengtson, S.',2002,'Origins and early evolution of predation','The Paleontological Society Papers 8, 289','https://www.cambridge.org/core/journals/the-paleontological-society-papers/article/origins-and-early-evolution-of-predation/54E8168EC25E08AFCAEF69C63A49C491'],
 abe11:['Abe, Y. et al.',2011,'Habitable zone limits for dry planets','Astrobiology 11, 443','https://vpl.uw.edu/publication/habitable-zone-limits-for-dry-planets-astrobiology-2011'],
};

/* ---------- 비교표의 열 ---------- */
const area=c=>c.area||0;
function meanCell(d,arr,onlyOcean){const s=d.s,C=s.cell;let a=0,w=0;for(let c=0;c<arr.length;c++){if(onlyOcean&&!C.ocean[c])continue;a+=arr[c]*C.area[c];w+=C.area[c];}return w?a/w:0;}
const ratio=(a,b)=>{if(!(b>1e-12))return a>1e-12?'↑':'0×';const r=a/b;return (r>=100?fx(r,0):r>=10?fx(r,1):fx(r,2))+'×';};
const verdOf=d=>{if(d.s.evap)return ['bad',T('바다 끓음','ocean boiled')];if(d.via>0.6&&d.net>0.045&&d.viable>0.08)return ['ok',T('살아남음','survives')];if(d.via>0.25&&d.net>-0.01)return ['warn',T('아슬아슬','borderline')];return ['bad',T('멸종 위험','likely extinct')];};
const fmtGen=y=>y<1/52?fx(y*365,1)+T('일',' d'):y<1?fx(y*52,1)+T('주',' wk'):E.fmtYears(y);
const COL={
 ts:[T('평균 표면 온도','Mean surface temp'),d=>d.s.evap?T('끓음','boiled'):fx(d.s.clim.Ts-273.15,1)+'°C'],
 ice:[T('얼음 덮인 비율','Ice cover'),d=>Math.round(d.s.clim.ice*100)+'%'],
 uv:[T('지표 자외선 (지금=1×)','Surface UV (now = 1×)'),(d,b)=>ratio(d.s.rad.uv,b.s.rad.uv)],
 part:[T('입자 방사선 (지금=1×)','Particle radiation (now = 1×)'),(d,b)=>ratio(d.s.rad.part,b.s.rad.part)],
 lum:[T('별 밝기 (태양=1)','Star luminosity (Sun = 1)'),d=>sig(d.s.star.L)],
 life:[T('별 주계열 수명','Star main-sequence life'),d=>E.fmtYears(d.s.starB.tau*1e9)],
 light:[T('받는 빛 (지구=1)','Light received (Earth = 1)'),d=>sig(d.s.S)],
 chem:[T('바다 화학에너지 (지금=1×)','Ocean chemical energy (now = 1×)'),(d,b)=>ratio(meanCell(d,d.s.cell.capC,1),meanCell(b,b.s.cell.capC,1))],
 tdeep:[T('열수구 물 온도 (최고)','Vent water temp (max)'),d=>{let m=-1e9;const C=d.s.cell;for(let c=0;c<C.Tdeep.length;c++)if(C.ocean[c]&&C.Tdeep[c]>m)m=C.Tdeep[c];return m<-1e8?'—':fx(m-273.15,0)+'°C';}],
 grav:[T('표면 중력 (지구=1)','Surface gravity (Earth = 1)'),d=>fx(d.s.pb.g,2)+' g'],
 boil:[T('물 끓는점','Boiling point'),d=>fx(d.s.clim.Tb-273.15,0)+'°C'],
 co2f:[T('광합성 CO₂ 효율','Photosynthesis CO₂ factor'),d=>Math.round(d.s.atm.CO2/(d.s.atm.CO2+3e-4)*100)+'%'],
 o2a:[T('산소 호흡 효율','Aerobic O₂ factor'),d=>Math.round(d.s.rad.o2a*100)+'%'],
 rng:[T('평균 온도 변동 폭','Mean temperature swing'),d=>fx(meanCell(d,d.s.cell.rng),0)+' K'],
 coast:[T('해안에 필요한 육상 적응','Land adaptation needed on coasts'),d=>fx(d.s.coastThr,2)],
 phF:[T('바다 생산 배율','Ocean production factor'),d=>fx(d.s.phF,2)+'×'],
 feF:[T('화학합성 먹이 배율','Chemosynthesis food factor'),d=>fx(d.s.feF,2)+'×'],
 fePool:[T('산소를 먼저 삼킬 철 (O₂ 환산)','Iron sink for O₂'),d=>d.s.fePool>0?fx(d.s.fePool*1000,2)+' mbar':T('없음','none')],
 verd:[T('첫 생명 판정','First-life verdict'),d=>{const v=verdOf(d);return `<span class="lI_${v[0]}">${esc(v[1])}</span>`;},1],
 area:[T('살 수 있는 면적','Livable area'),d=>Math.round(d.viable*100)+'%'],
 via:[T('가장 좋은 곳 적합도','Fitness at best spot'),d=>Math.round(d.via*100)+'%'],
 net:[T('에너지 수지 (단계당)','Energy balance (per step)'),d=>(d.net>=0?'+':'')+fx(d.net*100,1)+'%'],
 cost:[T('유지비 (단계당)','Upkeep (per step)'),d=>fx(d.ph.cost*100,1)+'%'],
 stress:[T('가장 큰 부담','Largest stress'),d=>{let k='',v=0.05;for(const x in d.parts)if(d.parts[x]>v){v=d.parts[x];k=x;}return k?E.SNAMES[k]:T('없음','none');}],
 best:[T('가장 좋은 곳','Best spot'),d=>d.place],
 pAtk:[T('공격력','Attack'),d=>fx(d.ph.atk,2)],
 pDef:[T('방어력','Defense'),d=>fx(d.ph.def,2)],
 pRep:[T('번식 확률 (단계당)','Breeding chance (per step)'),d=>Math.round(d.ph.repro*100)+'%'],
 pInf:[T('새끼 사망 확률','Offspring loss'),d=>Math.round(d.ph.infant*100)+'%'],
 pGen:[T('한 세대 길이','Generation time'),d=>fmtGen(d.ph.genY)],
 pSig:[T('돌연변이 폭 σ','Mutation step σ'),d=>fx(d.ph.sigma,3)],
 pDisp:[T('새끼가 퍼지는 거리 (최대 칸)','Offspring spread (max cells)'),d=>fx(d.ph.disp*3+1,1)],
 pTtol:[T('실제 온도 내성 폭','Effective temp tolerance'),d=>'±'+fx(d.ph.ttol,0)+' K'],
 pBmax:[T('저장 상한','Biomass cap'),d=>fx(d.ph.Bmax,1)],
};
const ENV=['ts','ice','uv','verd','area'],GEN=['verd','area','net','cost','stress'];

/* ---------- 항목별 내용 ----------
   e: 이 시뮬레이션에서는, f: 계산식(접힘), v: 비교할 값, c: 열, r: 논문 */
const D={
'star.mass':{v:[0.15,0.5,0.8,1.2,2],c:['lum','life','light','ts','uv','verd','area'],r:['kop13','shi16','kia07'],
 e:[T('별 질량 M 하나로 광도·반지름·표면 온도·수명이 모두 정해집니다. 광도는 0.43 M☉ 미만에서 0.23·M^2.3, 2 M☉까지 M⁴, 그 위로는 1.4·M^3.5로 계산하고, 수명은 10억 년 × 10·M/L입니다. 그래서 질량이 2배면 광도는 16배, 수명은 1/8이 됩니다.','The star mass M alone sets luminosity, radius, surface temperature and lifetime. Luminosity is 0.23·M^2.3 below 0.43 M☉, M⁴ up to 2 M☉ and 1.4·M^3.5 above; lifetime is 10 Gyr × M/L. Doubling the mass makes the star 16 times brighter and cuts its life to 1/8.'),
  T('표면 온도는 빛의 색을 정해 광합성 색소 효율표와 자외선 비율(플랑크 분포에서 320 nm보다 짧은 몫)을 바꿉니다. 질량을 바꾸면 플레어 세기가 자동으로 바뀌고(0.35 M☉ 미만 85%, 0.6 미만 55%, 0.85 미만 25%, 그 위 8%), 같은 궤도에서 조석 고정 여부도 다시 계산됩니다. 표도 같은 방식으로 계산했습니다.','Surface temperature sets the colour of the light, which changes the pigment efficiency table and the UV share (the part of the Planck spectrum below 320 nm). Changing mass also resets flare activity (85% below 0.35 M☉, 55% below 0.6, 25% below 0.85, 8% above) and re-checks tidal locking at the same orbit. The table applies the same rules.')],
 f:['L = 0.23·M^2.3 (M<0.43) · M⁴ (M<2) · 1.4·M^3.5 (≤ 32000·M)','R = M^0.8 (M<1) · M^0.57 · T = 5778 K × (L/R²)^¼ · τ = 10 Gyr × M/L',T('받는 빛 S = L(t)/a² · 평형 온도 = 278.6 K × S^¼ / (1−e²)^⅛','Light S = L(t)/a² · equilibrium temp = 278.6 K × S^¼ / (1−e²)^⅛')]},
'star.age0':{v:[0.1,1,3,4.6,8],c:['lum','light','ts','ice','verd','area'],r:['gou81','kop13'],
 e:[T('생명이 시작될 때 별이 수명의 몇 분의 몇을 지났는지(f = 나이/수명)로 그때의 광도를 정합니다. 주계열 동안 광도는 처음의 72%에서 수명 끝 128%까지 직선으로 밝아지고, 반지름은 0.9배에서 1.15배로, 온도는 0.985배에서 1.015배로 바뀝니다.','The fraction of its life the star has used when life begins (f = age / lifetime) sets its luminosity at that moment. On the main sequence luminosity rises linearly from 72% to 128% of the base value, radius from 0.9× to 1.15× and temperature from 0.985× to 1.015×.'),
  T('f가 1을 넘으면 준거성·적색거성으로 부풀어 광도가 최대 1500배 넘게 커지고, 1.12를 넘으면 백색왜성(8 M☉보다 무거우면 초신성)이 됩니다. 시뮬레이션은 이 나이에서 출발해 흐른 시간만큼 별이 계속 밝아지므로, 늦게 시작할수록 남은 시간이 짧습니다.','Past f = 1 the star swells into a subgiant and red giant (luminosity up to 1500× or more); past 1.12 it becomes a white dwarf (or a supernova above 8 M☉). The run starts at this age and the star keeps brightening as time passes, so a later start leaves less time.')],
 f:['f = age / τ','f ≤ 1: L = L₀(0.72 + 0.56f), T = T₀(0.985 + 0.03f), R = R₀(0.9 + 0.25f)','1 < f ≤ 1.12: x = (f−1)/0.12, L = 1.3·L₀·1500^(x²)']},
'star.metal':{v:[-1,-0.5,0,0.25,0.5],c:['chem','tdeep','verd','area','net'],r:['fv05','mar08'],
 e:[T('금속 함량 [Fe/H]는 이 엔진에서 열수구의 화학 에너지에만 쓰입니다. 지도 모든 칸의 화학 에너지에 10^(0.5×[Fe/H])를 곱하므로 +0.5면 1.78배, −1이면 0.32배가 됩니다. 이 값은 화학합성 생물이 나눠 가질 먹이 상한과 열수구 주변의 깊은 물 온도에도 그대로 이어집니다. 별의 광도와 색에는 영향을 주지 않습니다(단순화).','Metallicity [Fe/H] is used only for hydrothermal chemical energy in this engine. Every cell’s chemical energy is multiplied by 10^(0.5×[Fe/H]): 1.78× at +0.5, 0.32× at −1. This carries into the food cap that chemosynthesisers share and into deep-water temperature around vents. It does not change the star’s brightness or colour (a simplification).')],
 f:['chem = chem₀ × 10^(0.5·[Fe/H])',T('화학 먹이 상한 capC = chem × 0.55 × 칸 면적 × 화산 활동/1.2','Chemical food cap capC = chem × 0.55 × cell area × volcanism/1.2'),T('열수구 물 온도 = 바닥 기본 온도 + 48 × min(1.6, chem) × 화산 활동/1.2 K','Vent water temp = deep base + 48 × min(1.6, chem) × volcanism/1.2 K')]},
'star.flare':{v:[0,0.1,0.3,0.6,0.9],c:['uv','part','verd','area'],r:['seg10','shi16'],
 e:[T('플레어 세기 F(0–1)는 세 곳에 들어갑니다. ① 대기 위 자외선이 S × (자외선 비율 + 0.9F)가 되고 ② 입자 방사선이 (0.25 + 1.4F) × √S × (1 − 자기장 차폐) × e^(−0.6√P)가 되며 ③ 시뮬레이션 중 대기가 우주로 새는 속도에 2F만큼 가중됩니다.','Flare activity F (0–1) enters in three places: ① top-of-atmosphere UV becomes S × (UV share + 0.9F); ② particle radiation becomes (0.25 + 1.4F) × √S × (1 − magnetic shielding) × e^(−0.6√P); ③ during the run, atmospheric escape gets an extra 2F weight.'),
  T('또 시뮬레이션 중 ‘초거대 플레어’ 사건이 1억 년당 평균 0.6F번 일어나, 그 순간 자외선·입자에 (4F + 2)만큼이 더해지고 약한 개체군이 죽습니다.','During the run a “superflare” event also strikes on average 0.6F times per 100 Myr, adding (4F + 2) to UV and particles for that moment and killing vulnerable populations.')],
 f:[T('지표 자외선 = S × (UV비율 + 0.9F) × e^(−오존) × e^(−0.25√P)','Surface UV = S × (UV share + 0.9F) × e^(−ozone) × e^(−0.25√P)'),T('입자 = (0.25 + 1.4F) × √S × e^(−1.5B) × e^(−0.6√P), 바다에서는 1/4','Particles = (0.25 + 1.4F) × √S × e^(−1.5B) × e^(−0.6√P), ×¼ in the ocean')]},
'planet.a':{v:[0.5,0.8,1.2,1.5,2.5],c:['light','ts','ice','uv','verd','area'],r:['kop13','bar17','yan13'],
 e:[T('궤도 반지름 a는 받는 빛 S = L/a²(지구=1)를 정하고, 평형 온도는 S^¼에 비례합니다. 그 위에서 얼음·구름 반사율과 온실 효과를 12번 되풀이해 맞춰 평균 표면 온도를 얻습니다. a를 0.9 AU로 당기면 빛은 1.23배, 평형 온도는 약 5% 오릅니다.','The orbital radius a sets the light received, S = L/a² (Earth = 1); equilibrium temperature scales as S^¼. Ice and cloud albedo and the greenhouse effect are then iterated 12 times to get the mean surface temperature. Moving to 0.9 AU gives 1.23× the light and about 5% higher equilibrium temperature.'),
  T('조석 고정 시간은 a⁶에 비례해(지구·태양 기준 1.6조 년) 가까우면 자동으로 고정되고, 그때 하루는 공전 주기 √(a³/M)와 같아집니다. 별이 적색거성으로 부풀어 반지름이 a를 넘으면 행성은 삼켜집니다.','Tidal-locking time scales with a⁶ (1.6 trillion years for Earth around the Sun), so close orbits lock automatically and the day equals the orbital period √(a³/M). If the star swells past a as a red giant, the planet is engulfed.')],
 f:['S = L/a² · Teq₀ = 278.6 K × S^¼ / (1−e²)^⅛',T('Ts = Teq₀ × (1−A)^¼ × (1 + 0.75τ)^¼ (12번 반복)','Ts = Teq₀ × (1−A)^¼ × (1 + 0.75τ)^¼ (12 iterations)'),T('조석 고정 시간 = 1.6×10¹² 년 × a⁶ × (M/R³) / M★²','Locking time = 1.6×10¹² yr × a⁶ × (M/R³) / M★²')]},
'planet.ecc':{v:[0,0.1,0.3,0.5,0.7],c:['ts','rng','verd','area'],r:['wp02','kop13'],
 e:[T('이심률 e는 연평균 빛을 1/√(1−e²)배로 늘려 행성을 조금 데웁니다(평형 온도 식의 (1−e²)^⅛). 위도별 일사량을 1년 24구간으로 나눠 계산할 때 근일점·원일점 차이 (1 + e·cos L)²도 넣습니다.','Eccentricity e raises the year-averaged light by 1/√(1−e²), warming the planet slightly (the (1−e²)^⅛ term). The 24-step yearly insolation by latitude also includes the perihelion–aphelion factor (1 + e·cos L)².'),
  T('또 모든 칸의 온도 변동 폭에 40e/(1 + 0.3√P) K를 더합니다. 생물은 변동 폭의 35%를 추가로 견뎌야 하므로, 이심률이 크면 온도 내성 폭이 넓어야 합니다.','It also adds 40e/(1 + 0.3√P) K to every cell’s temperature swing. Organisms must tolerate an extra 35% of the swing, so high eccentricity demands wider temperature tolerance.')],
 f:['Teq₀ ∝ S^¼ / (1−e²)^⅛',T('변동 폭 += 40e × 1/(1 + 0.3√P)','Swing += 40e × 1/(1 + 0.3√P)'),T('온도 스트레스 = max(0, |T − 최적| + 0.35 × 변동 폭 − 내성) / 9','Temp stress = max(0, |T − optimum| + 0.35 × swing − tolerance) / 9')]},
'planet.lock':{v:[0,1],c:['ts','rng','verd','area'],r:['bar17','yan13','shi16'],
 e:[T('조석 고정이면 한쪽 면만 별을 향합니다. 칸마다 일사량을 위도 평균 대신 낮 면은 4·cos(위도)·cos(경도), 밤 면은 0으로 놓고, 대기가 열을 나르는 만큼 1/(1 + 1.4√P)로 낮·밤 온도 차를 줄입니다. 일교차와 계절 변동은 0이 됩니다.','When locked, one face always points at the star. Each cell gets 4·cos(lat)·cos(lon) on the day side and 0 on the night side instead of a latitude average, and the day–night contrast is reduced by 1/(1 + 1.4√P) as the atmosphere carries heat. Daily and seasonal swings become zero.'),
  T('고정되면 빙하기·온화한 기후 사건이 일어나지 않습니다. 별에 너무 가까우면 강제로 고정되고, 너무 멀면 고정할 수 없습니다(조석 고정 시간이 행성 나이의 1/10보다 짧으면 강제, 10배보다 길면 불가). 표는 이 제한과 상관없이 두 경우를 모두 계산했습니다.','Locked planets get no ice-age or mild-climate events. Too close to the star the lock is forced; too far it is impossible (forced if the locking time is under 1/10 of the planet’s age, impossible if over 10×). The table computes both cases regardless of that limit.')],
 f:[T('고정: q = 4·cos φ·cos λ (낮 면), 0 (밤 면)','Locked: q = 4·cos φ·cos λ (day side), 0 (night side)'),T('칸 온도 = Ts + (Ts·q^¼ − Ts·⟨q^¼⟩) × 1/(1 + 1.4√P)','Cell temp = Ts + (Ts·q^¼ − Ts·⟨q^¼⟩) × 1/(1 + 1.4√P)')]},
'planet.tilt':{v:[0,10,23.4,45,80],c:['rng','ts','verd','area'],r:['spi09','las93'],
 e:[T('자전축 기울기 ε는 위도별 일사량을 1년 24구간으로 계산할 때 태양 적위 δ = asin(sin ε · sin L)에 들어갑니다. 각 위도의 연평균 일사량이 그 지역 온도를, 가장 많은 때와 가장 적은 때의 차이가 계절 온도 폭을 정합니다.','Axial tilt ε enters the solar declination δ = asin(sin ε · sin L) in the 24-step yearly insolation by latitude. The yearly mean at each latitude sets local temperature, and the gap between the highest and lowest months sets the seasonal swing.'),
  T('기울기가 크면 극지방이 여름에 뜨거워지고 계절 폭이 넓어집니다. 그러면 온도 내성 폭이 좁은 생물이 살 곳이 줄어듭니다.','A large tilt heats the poles in summer and widens seasons, shrinking the room for organisms with a narrow temperature tolerance.')],
 f:['δ = asin(sin ε · sin L)',T('Q = (1+e·cosL)²/(1−e²)² / π × (h₀·sinφ·sinδ + cosφ·cosδ·sin h₀) × 4','Q = (1+e·cosL)²/(1−e²)² / π × (h₀·sinφ·sinδ + cosφ·cosδ·sin h₀) × 4'),T('계절 폭 = Ts × (Qmax^¼ − Qmin^¼) × 1/(1+0.55√P) × 1/(1+0.3√P)','Seasonal swing = Ts × (Qmax^¼ − Qmin^¼) × 1/(1+0.55√P) × 1/(1+0.3√P)')]},
'planet.rot':{v:[6,24,96,500,3000],c:['rng','verd','area'],r:['yan13','shi16'],
 e:[T('하루 길이는 일교차로 들어갑니다. 일교차 = min(150, 7·√(하루/24시간)) / (1 + √P) K이므로 하루가 4배 길어지면 일교차가 2배가 됩니다. 이 값이 칸의 온도 변동 폭에 더해지고, 생물은 그 35%를 추가로 견뎌야 합니다(바다에서는 변동 폭이 0.4배 이하로 줄어듭니다).','Day length enters through the daily temperature range = min(150, 7·√(day/24 h)) / (1 + √P) K, so a day 4× longer doubles it. It is added to each cell’s swing, and organisms must tolerate an extra 35% of the swing (the ocean cuts the swing to 0.4× or less).'),
  T('조석 고정이면 하루는 공전 주기로 고정되고 일교차 항은 0이 됩니다.','When tidally locked, the day equals the orbital period and the daily term is zero.')],
 f:[T('일교차 = min(150, 7√(하루/24)) / (1 + √P)','Daily range = min(150, 7√(day/24)) / (1 + √P)')]},
'planet.mass':{v:[0.1,0.5,1,3,8],c:['grav','verd','area','stress'],r:['val06','zc17'],
 e:[T('행성 질량 M으로 반지름 R = M^0.28(지구=1), 표면 중력 g = M/R², 탈출 속도 11.2·√(M/R) km/s를 계산합니다. 중력은 육지 생물의 골격 부담 (log₁₀ 몸 크기 + 2.2)/3 × √g − 골격 − 0.25에 들어가, 무거운 행성일수록 큰 육상 동물이 버티기 어렵습니다.','Planet mass M gives radius R = M^0.28 (Earth = 1), surface gravity g = M/R² and escape speed 11.2·√(M/R) km/s. Gravity enters the land skeleton load (log₁₀ body size + 2.2)/3 × √g − skeleton − 0.25, so heavier planets make large land animals harder.'),
  T('시뮬레이션 중에는 대기가 우주로 새는 속도를 g로 나누므로 가벼운 행성은 대기를 빨리 잃습니다. 조석 고정 시간에도 M/R³로 들어갑니다. 표는 지금 유전체 기준이라, 작고 물에 사는 생물이면 판정이 거의 바뀌지 않습니다.','During the run atmospheric escape is divided by g, so light planets lose air faster. It also enters the locking time as M/R³. The table uses the current genome, so a small aquatic organism barely changes verdict.')],
 f:['R = M^0.28 · g = M/R² · v_esc = 11.2·√(M/R) km/s',T('중력 스트레스(육지) = max(0, (log₁₀크기 + 2.2)/3 × √g − 골격 − 0.25) × 1.6','Gravity stress (land) = max(0, (log₁₀size + 2.2)/3 × √g − skeleton − 0.25) × 1.6')]},
'planet.mag':{v:[0,0.3,1,2,4],c:['part','verd','area'],r:['tar10','shi16'],
 e:[T('자기장 B(지구=1)는 입자 방사선 차폐율 1 − e^(−1.5B)로 들어갑니다. 지구(1)는 78%, 2면 95%를 막고, 0이면 하나도 못 막습니다. 남은 입자 방사선은 땅에는 그대로, 바다에는 1/4만 닿습니다.','Magnetic field B (Earth = 1) shields particle radiation by 1 − e^(−1.5B): 78% at Earth’s value, 95% at 2, none at 0. What gets through hits land fully and the ocean at 1/4.'),
  T('방사선 스트레스 = max(0, 자외선 + 입자 − 1.5 × 방사선 내성 − 0.12) × 1.1입니다. 시뮬레이션 중에는 대기 유출도 같은 비율로 줄이고, B > 0.1이면 ‘자기장 역전’ 사건이 1억 년당 평균 0.15번 일어나 잠시 차폐가 약해집니다.','Radiation stress = max(0, UV + particles − 1.5 × radiation resistance − 0.12) × 1.1. During the run escape is cut by the same factor, and with B > 0.1 a “field reversal” event happens 0.15 times per 100 Myr on average, briefly weakening the shield.')],
 f:[T('차폐 = 1 − e^(−1.5B)','Shield = 1 − e^(−1.5B)'),T('입자 = (0.25 + 1.4F) × √S × (1 − 차폐) × e^(−0.6√P)','Particles = (0.25 + 1.4F) × √S × (1 − shield) × e^(−0.6√P)')]},
'planet.volc':{v:[0,0.5,1,2,3],c:['chem','tdeep','verd','area','net'],r:['wal81','mar08'],
 e:[T('화산·지각 활동 V(지구=1)는 세 곳에 들어갑니다. ① 화학합성 먹이 상한이 V/1.2배 ② 열수구 주변 깊은 물이 48 × chem × V/1.2 K만큼 뜨거워짐 ③ 탄산염-규산염 순환에서 CO₂ 공급량이 V배(시작할 때 풍화와 균형이 맞도록 기준을 잡습니다).','Volcanism V (Earth = 1) enters three places: ① the chemosynthesis food cap scales by V/1.2; ② vent water heats by 48 × chem × V/1.2 K; ③ CO₂ supply in the carbonate–silicate cycle scales by V (balanced against weathering at the start).'),
  T('시뮬레이션 중에는 ‘범람 현무암’과 ‘열수구 활성화’ 사건이 1억 년당 각각 0.08V번씩 일어납니다.','During the run “flood basalt” and “vent surge” events each happen 0.08V times per 100 Myr.')],
 f:[T('capC = chem × 0.55 × 면적 × V/1.2','capC = chem × 0.55 × area × V/1.2'),T('열수구 물 = 바닥 기본 + 48 × min(1.6, chem) × V/1.2 K','Vent water = deep base + 48 × min(1.6, chem) × V/1.2 K'),T('풍화 = k × (1 + 1.5·습도) × (pCO₂/0.0004)^0.3 × e^((Ts−288)/13), 시작 시 k = 1.2×10⁻⁴ × V / 풍화','Weathering = k × (1 + 1.5·humidity) × (pCO₂/0.0004)^0.3 × e^((Ts−288)/13), k set so it equals 1.2×10⁻⁴ × V at start')]},
'planet.moon':{v:[0,0.5,1,2,3],c:['coast','rng','verd','area'],r:['las93','bal14'],
 e:[T('위성 조석 세기 T(지구=1)는 해안 칸에서 살 수 있는 육상 적응 문턱을 정합니다: 0.22 + 0.06 × max(0, 1 − T) − 0.02 × min(1.5, max(0, T − 1)). T가 0이면 0.28, 1이면 0.22, 2.5면 0.19로 낮아져, 조간대가 넓을수록 바다 생물이 뭍에 오르기 쉽습니다.','Tidal strength T (Earth = 1) sets the land-adaptation threshold for coastal cells: 0.22 + 0.06 × max(0, 1 − T) − 0.02 × min(1.5, max(0, T − 1)). It is 0.28 at T = 0, 0.22 at 1 and 0.19 at 2.5, so wider tidal zones make it easier for sea life to come ashore.'),
  T('위성이 약하면 자전축이 흔들리는 것으로 보고 모든 칸의 온도 변동 폭에 1 + 0.2 × max(0, 1 − T)를 곱합니다(위성이 없으면 1.2배).','A weak moon lets the axis wobble, so every cell’s swing is multiplied by 1 + 0.2 × max(0, 1 − T) (1.2× with no moon).')],
 f:[T('해안 문턱 = 0.22 + 0.06·max(0,1−T) − 0.02·min(1.5, max(0,T−1))','Coast threshold = 0.22 + 0.06·max(0,1−T) − 0.02·min(1.5, max(0,T−1))'),T('서식지 스트레스(해안) = max(0, 문턱 − 육상 적응) × 3.2','Habitat stress (coast) = max(0, threshold − land adaptation) × 3.2')]},
'planet.pres':{v:[0.1,0.5,1,3,10],c:['ts','boil','uv','verd','area'],r:['kop13','shi16'],
 e:[T('총 기압 P(bar)는 기후 곳곳에 들어갑니다. 온실 광학 두께 τ에 0.5√P(압력 넓어짐)가 더해지고, 물의 끓는점이 1/(1/373.15 − ln P / 4890) K로 바뀝니다. 지표 투과율 e^(−0.15·P^0.7), 자외선 감쇠 e^(−0.25√P), 입자 감쇠 e^(−0.6√P), 위도·낮밤 온도 차 완화 1/(1 + 0.55√P)도 모두 P로 정해집니다.','Total pressure P (bar) is everywhere in the climate. It adds 0.5√P (pressure broadening) to the greenhouse optical depth τ and moves the boiling point to 1/(1/373.15 − ln P / 4890) K. Surface transmission e^(−0.15·P^0.7), UV damping e^(−0.25√P), particle damping e^(−0.6√P) and the smoothing of latitude and day–night contrasts 1/(1 + 0.55√P) all depend on P.'),
  T('각 기체의 부분 압력은 비율 × P이므로, 기압을 올리면 같은 비율의 CO₂·메탄·산소도 함께 늘어납니다. 표면 온도가 끓는점 − 5 K를 넘으면 바다가 끓어 증발합니다(폭주 온실).','Each gas’s partial pressure is its share × P, so raising P also raises CO₂, methane and oxygen at the same shares. If the surface passes the boiling point − 5 K, the ocean boils away (runaway greenhouse).')],
 f:['τ = 0.5√P + min(1,√P) × (0.34·log₂(1 + pCO₂/0.0004) + 0.08·log₂(1 + pCH₄/2×10⁻⁶)) + 0.9·log₂(1 + pH₂O)',T('끓는점 = 1 / (1/373.15 − ln P / 4890) K','Boiling point = 1 / (1/373.15 − ln P / 4890) K')]},
'planet.co2':{v:[0.01,0.04,0.4,4,30],c:['ts','ice','co2f','verd','area'],r:['wal81','kop13'],
 e:[T('CO₂ 비율 × 총 기압 = 부분 압력 pCO₂(bar). 온실 τ에 0.34 × log₂(1 + pCO₂/0.0004)가 더해져, CO₂가 2배 될 때마다 거의 같은 만큼 따뜻해집니다(로그 법칙).','CO₂ share × total pressure = partial pressure pCO₂ (bar). It adds 0.34 × log₂(1 + pCO₂/0.0004) to τ, so each doubling warms by roughly the same amount (the log law).'),
  T('광합성 효율에는 pCO₂/(pCO₂ + 0.0003)이 곱해집니다(1 bar 대기에서 0.04%면 57%, 1%면 97%). 시뮬레이션 중에는 풍화가 온도와 pCO₂^0.3에 비례해 CO₂를 빼내고 화산이 보충해 온도를 천천히 안정시킵니다.','Photosynthesis is multiplied by pCO₂/(pCO₂ + 0.0003) (57% at 0.04% in a 1 bar atmosphere, 97% at 1%). During the run weathering removes CO₂ in proportion to temperature and pCO₂^0.3 while volcanoes resupply it, slowly stabilising temperature.')],
 f:['Δτ = 0.34 × log₂(1 + pCO₂/0.0004) × min(1,√P)',T('광합성 배율 = pCO₂ / (pCO₂ + 0.0003)','Photosynthesis factor = pCO₂ / (pCO₂ + 0.0003)')]},
'planet.ch4':{v:[0.00001,0.0002,0.01,0.1,2],c:['ts','ice','verd','area'],r:['pav00','lyo14'],
 e:[T('메탄 부분 압력 pCH₄는 온실 τ에 0.08 × log₂(1 + pCH₄/2×10⁻⁶)를 더합니다. 계수는 CO₂의 약 1/4이지만 기준 농도가 200배 낮아 적은 양으로도 효과가 큽니다. 시뮬레이션 중에는 산소가 메탄을 분해하고, 혐기성 생물과 메탄 하이드레이트 분출이 메탄을 보탭니다.','Methane partial pressure pCH₄ adds 0.08 × log₂(1 + pCH₄/2×10⁻⁶) to τ. The coefficient is about 1/4 of CO₂’s, but the reference level is 200× lower, so small amounts matter. During the run oxygen destroys methane while anaerobes and hydrate releases add it.')],
 f:['Δτ = 0.08 × log₂(1 + pCH₄/2×10⁻⁶) × min(1,√P)']},
'planet.o2':{v:[0,0.1,1,10,21,35],c:['uv','o2a','verd','area','stress'],r:['lyo14','cat05','hol06'],
 e:[T('산소 부분 압력 pO₂는 세 가지를 정합니다. ① 오존: 자외선 감쇠 지수 6 × (pO₂/0.21)^0.3 — 0.21 bar면 e^−6(약 0.25%만 통과), 산소가 없으면 감쇠도 없습니다. ② 산소 독성 = min(1, pO₂/0.08). ③ 호흡 효율 = pO₂/(pO₂ + 0.004).','Oxygen partial pressure pO₂ sets three things: ① ozone, with UV attenuation exponent 6 × (pO₂/0.21)^0.3 (e^−6, about 0.25% let through, at 0.21 bar; none without O₂); ② oxygen toxicity = min(1, pO₂/0.08); ③ aerobic efficiency = pO₂/(pO₂ + 0.004).'),
  T('호기성 생물은 에너지를 0.2 + 2.2 × 호흡 효율배로 얻고, 큰 몸의 산소 요구도 이것으로 채웁니다. 산소가 0.3% 이하로 시작하면 바다의 녹은 철이 광합성 산소를 먼저 흡수하는 단계부터 진행됩니다.','Aerobes gain energy × (0.2 + 2.2 × efficiency), which also feeds the oxygen demand of large bodies. Starting at 0.3% O₂ or less, dissolved ocean iron first absorbs photosynthetic oxygen.')],
 f:[T('오존 = 6 × (pO₂/0.21)^0.3 · 지표 자외선 ∝ e^(−오존)','Ozone = 6 × (pO₂/0.21)^0.3 · surface UV ∝ e^(−ozone)'),T('독성 o2s = min(1, pO₂/0.08) · 호흡 o2a = pO₂/(pO₂ + 0.004)','Toxicity o2s = min(1, pO₂/0.08) · aerobic o2a = pO₂/(pO₂ + 0.004)')]},
'planet.cloud':{v:[0,0.25,0.5,0.75,1],c:['ts','ice','verd','area'],r:['yan13','kop13'],
 e:[T('구름양 c는 행성 반사율 A = 0.4c + (1 − c) × 지표 반사율로 들어가 행성을 식힙니다(지표 반사율: 바다 0.07, 육지 0.25, 얼음 0.62). 또 지표에 닿는 빛을 (1 − 0.3c)배로 줄여 광합성에 쓸 빛도 줄입니다.','Cloud cover c enters albedo as A = 0.4c + (1 − c) × surface albedo, cooling the planet (surface albedo: ocean 0.07, land 0.25, ice 0.62). It also cuts light at the surface by (1 − 0.3c), leaving less for photosynthesis.')],
 f:['A = 0.4c + (1−c) × ((0.07·ocean + 0.25·land)(1−ice) + 0.62·ice)',T('지표 투과 = e^(−0.15·P^0.7) × (1 − 0.3c)','Surface transmission = e^(−0.15·P^0.7) × (1 − 0.3c)')]},
'planet.ocean':{v:[5,30,50,71,95],c:['ts','verd','area','best'],r:['abe11','kop13'],
 e:[T('바다 면적은 지형 높이 분포에서 해수면을 정해 그만큼의 칸을 바다로 만듭니다. 반사율에서 바다(0.07)와 육지(0.25) 비율이 바뀌고, 대륙이 넓을수록 안쪽이 메마릅니다(건조 계수 1.3 − 0.6 × min(1, 바다/70%)).','Ocean cover picks a sea level from the terrain height distribution and floods that share of cells. It shifts the albedo mix between ocean (0.07) and land (0.25), and wider continents dry out further inland (dryness factor 1.3 − 0.6 × min(1, ocean/70%)).'),
  T('바다가 0%면 바다 생물이 살 곳이 없고, 100%면 육지가 없습니다. 같은 무작위 시드라도 해수면이 바뀌므로 해안선 모양이 달라집니다.','At 0% sea life has nowhere to live; at 100% there is no land. With the same random seed the coastline still changes because the sea level moves.')],
 f:[T('해수면 = 높이 분포의 (바다%) 백분위','Sea level = the (ocean %) percentile of terrain height'),T('건조도 = min(1, (바다까지 칸 − 1)/5) × 건조 계수 × (1 − 0.6·습도)','Dryness = min(1, (cells to sea − 1)/5) × dryness factor × (1 − 0.6·humidity)')]},
'planet.salinity':{v:[0,10,35,100,200],c:['verd','via','area','stress'],r:['ore08','rot01'],
 e:[T('바다 염도는 생물의 최적 염도와 비교됩니다. 바다 칸은 이 값을, 해안은 절반을, 육지·민물은 2‰를 씁니다. 허용 폭 w = 12 + 0.35 × 최적 염도이고, 차이가 w를 넘은 만큼 스트레스가 생깁니다.','Ocean salinity is compared with the organism’s optimum. Ocean cells use this value, coasts half of it, and land or fresh water 2‰. The tolerance is w = 12 + 0.35 × optimum, and stress grows with the excess beyond w.')],
 f:[T('염도 스트레스 = max(0, |염도 − 최적| − w)/w × 1.2 × (1 − 항상성)','Salt stress = max(0, |salinity − optimum| − w)/w × 1.2 × (1 − homeostasis)')]},
'planet.ph':{v:[3,5,7,8.2,11],c:['verd','via','area','stress'],r:['hal17','rot01'],
 e:[T('바다 pH는 생물의 최적 pH와 비교됩니다. 차이가 1.4를 넘으면 (|차이| − 1.4)/1.3만큼 스트레스가 생깁니다. 육지 칸은 바다 pH 대신 흙의 pH(5–9, 지형마다 다름)를 씁니다. 범람 현무암 같은 사건은 바다 pH를 최대 0.8 낮춥니다.','Ocean pH is compared with the organism’s optimum; beyond a difference of 1.4, stress = (|difference| − 1.4)/1.3. Land cells use soil pH (5–9, varying with terrain) instead. Events like flood basalts lower ocean pH by up to 0.8.')],
 f:[T('pH 스트레스 = max(0, |pH − 최적| − 1.4)/1.3 × (1 − 항상성)','pH stress = max(0, |pH − optimum| − 1.4)/1.3 × (1 − homeostasis)')]},
'planet.iron':{v:[0.001,1,10,50,500],c:['feF','fePool','verd','area'],r:['hol06','lyo14'],
 e:[T('녹은 철(µM)은 두 곳에 들어갑니다. ① 바다 화학합성 먹이에 0.85 + 0.15 × log₁₀(1 + Fe)/log₁₀ 51을 곱합니다(50 µM에서 1, 거의 0이면 0.85). ② 산소 0.3% 이하로 시작하면 광합성 산소를 먼저 흡수하는 철 저장량이 0.0015 × min(20, Fe/50) bar(산소 환산)가 됩니다.','Dissolved iron (µM) enters twice: ① ocean chemosynthesis food is multiplied by 0.85 + 0.15 × log₁₀(1 + Fe)/log₁₀ 51 (1 at 50 µM, 0.85 near zero); ② when starting at 0.3% O₂ or less, an iron sink of 0.0015 × min(20, Fe/50) bar (O₂ equivalent) absorbs photosynthetic oxygen first.'),
  T('저장량이 바닥나야 대기에 산소가 쌓이기 시작하므로(대산화 사건), 철이 많을수록 산소 증가가 늦어집니다.','Oxygen only builds up once that sink is used up (the Great Oxidation), so more iron delays the rise of oxygen.')],
 f:[T('철 배율 = 0.85 + 0.15·log₁₀(1+Fe)/log₁₀51','Iron factor = 0.85 + 0.15·log₁₀(1+Fe)/log₁₀51'),T('철 저장량 = 0.0015 × min(20, Fe/50) bar (시작 산소 ≤ 0.3%일 때)','Iron sink = 0.0015 × min(20, Fe/50) bar (if starting O₂ ≤ 0.3%)')]},
'planet.phos':{v:[0.1,0.5,2,5,20],c:['phF','verd','area','net'],r:['rei17','tyr99'],
 e:[T('인산염은 모노 식으로 생산 상한을 정합니다. 배율 = 0.25 + 0.75 × (P/(P + 0.5))/0.8 — 2 µM에서 1, 0.5 µM에서 0.72, 20 µM에서 1.16입니다. 바다 칸의 광합성·화학합성 먹이 상한에 이 배율을, 육지에는 1 + 0.3 × (배율 − 1)을 곱합니다. 질소 고정 이득에도 인 배율(최대 1.2)이 붙습니다.','Phosphate sets the production cap through a Monod law: factor = 0.25 + 0.75 × (P/(P + 0.5))/0.8 — 1 at 2 µM, 0.72 at 0.5 µM, 1.16 at 20 µM. Ocean photosynthesis and chemosynthesis caps get this factor; land gets 1 + 0.3 × (factor − 1). The nitrogen-fixation bonus is also capped by it (up to 1.2).')],
 f:[T('인 배율 = 0.25 + 0.75 × (P/(P+0.5)) / 0.8','P factor = 0.25 + 0.75 × (P/(P+0.5)) / 0.8')]},

/* ---- 유전체 ---- */
'g.photo':{v:[0,0.3,0.6,0.9],c:GEN.concat(['best']),r:['kia07','fis16'],
 e:[T('광합성 비중 wP(세 영양 방식의 합 = 1)만큼 빛에서 에너지를 얻습니다. 얻는 양 = 바이오매스 × wP × 그 칸의 빛 × 색소 효율 × 성장 배율 × 0.7이고, 같은 칸의 광합성 생물들이 칸의 빛 상한을 나눠 가집니다. 여기에 (0.55 + 0.45 × 산소 발생형) × CO₂ 효율이 곱해집니다.','The photosynthesis share wP (the three nutrition shares sum to 1) is the fraction of energy taken from light: gain = biomass × wP × cell light × pigment efficiency × growth factor × 0.7, with all photosynthesisers in a cell sharing its light cap. It is multiplied by (0.55 + 0.45 × oxygenic) × CO₂ factor.'),
  T('하나를 바꾸면 나머지 두 비중이 비율대로 줄거나 늘어 합이 1로 유지됩니다. 세 방식을 고르게 섞을수록 0.045 × (1 − wP² − wC² − wH²)의 유지비가 붙습니다.','Changing one rescales the other two so the sum stays 1. Mixing all three evenly costs 0.045 × (1 − wP² − wC² − wH²) in upkeep.')],
 f:[T('광합성 수입 = B·wP·빛·색소효율·gainMul·0.7·(0.55+0.45·산소발생)·pCO₂/(pCO₂+0.0003)','Photo gain = B·wP·light·pigment eff·gainMul·0.7·(0.55+0.45·oxygenic)·pCO₂/(pCO₂+0.0003)')]},
'g.chemo':{v:[0,0.3,0.6,0.9],c:GEN.concat(['best']),r:['mar08','rot01'],
 e:[T('화학합성 비중 wC만큼 그 칸의 화학 에너지를 씁니다. 바다에서는 0.3 + 0.7 × 수심 선호배, 육지 온천에서는 0.5배이고, 칸의 화학 먹이 상한을 나눠 가집니다. 화학 에너지는 열수구(지형 노이즈 상위 8%) 근처에서만 크고, 별 금속 함량·화산 활동·녹은 철·인산염이 키웁니다.','The chemosynthesis share wC draws on the cell’s chemical energy: × (0.3 + 0.7 × depth preference) in the ocean, × 0.5 at land hot springs, sharing the cell’s chemical food cap. Chemical energy is large only near vents (top 8% of a noise field) and grows with metallicity, volcanism, dissolved iron and phosphate.')],
 f:[T('화학합성 수입 = B·wC·(0.3+0.7·수심)·gainMul·0.7 (칸 상한 capC를 나눠 가짐)','Chemo gain = B·wC·(0.3+0.7·depth)·gainMul·0.7 (sharing the cell cap capC)')]},
'g.hetero':{v:[0,0.3,0.6,0.9],c:GEN.concat(['pAtk']),r:['ben02','bro04'],
 e:[T('섭취 비중 wH는 두 갈래로 나뉩니다. 사체 분해 몫 = wH × (1 − 0.7 × 포식성)으로 칸에 쌓인 사체를 먹고(원핵 1.05배, 진핵 0.8배 × 먹이 찾기 능력), 포식 몫 = wH × 포식성이 사냥을 정합니다.','The ingestion share wH splits two ways: scavenging = wH × (1 − 0.7 × predation) eats dead matter piled in the cell (× 1.05 for prokaryotes, × 0.8 × foraging for eukaryotes), and hunting = wH × predation drives attacks.'),
  T('처음에는 사체가 없으므로 시작 전 진단은 섭취 수입을 0.03 × wH로 작게 잡습니다. 그래서 섭취 비중을 크게 하면 표에서는 에너지 수지가 나빠 보이지만, 생태계가 생긴 뒤에는 유리해질 수 있습니다.','There is no dead matter at the start, so the pre-run check counts ingestion as just 0.03 × wH. A large share therefore looks costly in the table but can pay off once an ecosystem exists.')],
 f:[T('분해 수입 = B·wH·(1−0.7·포식)·gainMul·0.5 (사체 D × 0.6 한도)','Scavenge gain = B·wH·(1−0.7·pred)·gainMul·0.5 (limit D × 0.6)')]},
'g.oxygenic':{v:[0,1],c:GEN,r:['fis16','lyo14'],
 e:[T('산소 발생형이면 광합성 효율 배율이 0.55에서 1.0으로 올라가고 유지비가 0.004 늘어납니다. 시뮬레이션 중에는 산소 발생 광합성 생산량만큼 대기 산소가 늘어나(바다의 녹은 철이 먼저 흡수) 오존층이 생기고 자외선이 줄며, 산소에 약한 혐기성 생물은 독성 스트레스를 받습니다.','Oxygenic photosynthesis raises the efficiency factor from 0.55 to 1.0 and adds 0.004 upkeep. During the run oxygenic production adds O₂ to the air (after dissolved iron absorbs its share), building ozone and cutting UV while oxygen-sensitive anaerobes suffer toxicity.')],
 f:[T('효율 배율 = 0.55 + 0.45 × 산소발생(0/1)','Efficiency factor = 0.55 + 0.45 × oxygenic (0/1)')]},
'g.pigment':{v:[450,550,680,850,1000],c:GEN,r:['kia07','fis16'],
 e:[T('색소 흡수 파장 λ는 별 스펙트럼으로 만든 효율표에서 값을 찾습니다. 효율 = 별빛 광자 분포에 폭 55 nm 가우스 흡수띠를 곱한 값 ÷ 태양빛을 680 nm 색소로 받을 때의 값(최대 1.3)입니다. 그래서 차가운 적색왜성 주위에서는 적외선 쪽 색소가 유리합니다.','The pigment wavelength λ is looked up in an efficiency table built from the star’s spectrum: efficiency = star photons × a Gaussian band 55 nm wide ÷ the value for a 680 nm pigment under sunlight (max 1.3). Around cool red dwarfs, infrared-shifted pigments win.'),
  T('바다에서는 수심별로 물의 흡수 e^(−k(λ)·z)가 곱해져, 깊을수록 푸른빛 쪽이 유리합니다. 1100 nm보다 길면 e^(−(λ−1100)/60), 380 nm보다 짧으면 e^(−(380−λ)/35)만큼 더 줄어듭니다.','In water the absorption e^(−k(λ)·z) at each depth is applied, so blue wins deeper down. Beyond 1100 nm efficiency drops by e^(−(λ−1100)/60), below 380 nm by e^(−(380−λ)/35).')],
 f:[T('효율(λ) = Σ 광자(l)·e^(−(l−λ)²/(2·55²))·물투과(l,z) / 태양 680 nm 기준','Eff(λ) = Σ photons(l)·e^(−(l−λ)²/(2·55²))·water(l,z) / solar 680 nm reference')]},
'g.aerobic':{v:[0,1,2],c:GEN,r:['cat05','lan10'],
 e:[T('호흡 방식은 에너지 배율을 정합니다. 호기성: 0.2 + 2.2 × 호흡 효율(산소 0.21 bar면 약 2.4배, 산소가 없으면 0.2배), 통성: max(1, 0.75 × 같은 값), 혐기성: 1. 큰 몸의 산소 요구는 호흡 값(0 / 0.55 / 1) × 호흡 효율 × 순환계 배율로 채웁니다.','Respiration sets an energy factor: aerobic 0.2 + 2.2 × O₂ efficiency (about 2.4× at 0.21 bar, 0.2× without O₂), facultative max(1, 0.75 × that), anaerobic 1. The oxygen demand of large bodies is met by respiration value (0 / 0.55 / 1) × O₂ efficiency × circulation factor.'),
  T('산소 독성은 호기성이면 받지 않고, 통성이면 40%만 받습니다. 진핵형이 호기·통성이면 산소가 충분할 때(효율 > 30%) 미토콘드리아 보너스 1.25배를 얻습니다. 통성은 유지비 +0.006.','Aerobes take no oxygen toxicity, facultatives 40%. Eukaryotic aerobes and facultatives get a 1.25× mitochondria bonus when O₂ efficiency exceeds 30%. Facultative upkeep +0.006.')],
 f:[T('호기성 aerF = 0.2 + 2.2·o2a · 통성 = max(1, 0.75·(0.2+2.2·o2a)) · 혐기성 = 1','Aerobic aerF = 0.2 + 2.2·o2a · facultative = max(1, 0.75·(0.2+2.2·o2a)) · anaerobic = 1'),T('산소 부족 = max(0, 요구 − 호흡값·o2a·1.05·순환) × 2.2','O₂ shortage = max(0, need − resp·o2a·1.05·circ) × 2.2')]},
'g.o2tol':{v:[0,0.3,0.6,1],c:GEN,r:['iml13','cat05'],
 e:[T('산소 독성 스트레스 = 산소 독성 × (1 − 내성) × (1 − 호흡 보호) × 1.6이고, 산소 독성 = min(1, pO₂/0.08)입니다. 호흡 보호는 호기성 1, 통성 0.6, 혐기성 0입니다. 내성마다 유지비 0.01이 붙어, 산소가 없는 행성에서는 비용만 듭니다.','Oxygen toxicity stress = toxicity × (1 − tolerance) × (1 − respiration protection) × 1.6, with toxicity = min(1, pO₂/0.08) and protection 1 (aerobic), 0.6 (facultative) or 0 (anaerobic). Each unit costs 0.01 upkeep, so on an oxygen-free planet it is pure cost.')],
 f:[T('산소 스트레스 = min(1, pO₂/0.08) × (1−내성) × (1−보호) × 1.6','O₂ stress = min(1, pO₂/0.08) × (1−tol) × (1−protection) × 1.6')]},
'g.growth':{v:[0.1,0.3,0.6,0.9],c:GEN.concat(['pRep']),r:['bro04','gil01'],
 e:[T('성장 속도 G는 흡수 배율 0.55 + 0.9G(원핵 +0.08)와 번식 확률(+0.32G)을 올리지만, 유지비 0.026G가 붙습니다. 몸 크기 배율 (크기/1 µm)^−0.06이 흡수와 유지비 모두에 곱해집니다(클라이버 법칙).','Growth rate G raises the uptake factor 0.55 + 0.9G (+0.08 for prokaryotes) and breeding chance (+0.32G), but costs 0.026G upkeep. A size factor (size/1 µm)^−0.06 multiplies both uptake and upkeep (Kleiber’s law).')],
 f:[T('gainMul = (0.55 + 0.9G + 원핵 0.08) × (1 − 0.25·휴면) × fK','gainMul = (0.55 + 0.9G + 0.08 prokaryote) × (1 − 0.25·dormancy) × fK'),'fK = (size / 1 µm)^−0.06']},
'g.storage':{v:[0,0.3,0.6,1],c:['verd','net','cost','pBmax'],r:['bro04','len11'],
 e:[T('에너지 저장 S는 바이오매스 상한을 2.6 + 5S + 1.5 × 다세포성으로 올려 굶주림을 오래 버티게 합니다. 유지비 0.008S가 붙습니다. 시작 전 진단에는 유지비만 보이고, 효과는 시뮬레이션 중 먹이가 모자랄 때 나타납니다.','Energy storage S raises the biomass cap to 2.6 + 5S + 1.5 × multicellularity, letting populations ride out famine, at 0.008S upkeep. The pre-run check shows only the cost; the benefit appears when food runs short during the run.')],
 f:[T('Bmax = 2.6 + 5S + 1.5·다세포','Bmax = 2.6 + 5S + 1.5·multicell')]},
'g.topt':{v:[260,288,315,350,380],c:GEN.concat(['best']),r:['gil01','cla10','rot01'],
 e:[T('최적 온도와 그 칸의 온도 차이로 온도 스트레스를 계산합니다: max(0, |T − 최적| + 0.35 × 변동 폭 − 내성 폭)/9 × (1 − 항상성). 바다에서는 수면과 바닥 온도를 수심 선호로 섞고, 변동 폭은 0.4 × (1 − 0.85 × 수심)배로 줄어듭니다.','Temperature stress compares the optimum with the cell temperature: max(0, |T − optimum| + 0.35 × swing − tolerance)/9 × (1 − homeostasis). In the ocean, surface and bottom temperatures are blended by depth preference and the swing shrinks by 0.4 × (1 − 0.85 × depth).'),
  T('진핵형은 335 K(약 62 °C)부터, 모든 생물은 420 K부터 추가 벌점을 받고, 육지가 끓는점을 넘으면 +4가 더해집니다.','Eukaryotes take an extra penalty from 335 K (about 62 °C), everything from 420 K, and land above the boiling point adds +4.')],
 f:[T('온도 스트레스 = max(0, |T−최적| + 0.35·변동 − 내성)/9 × (1−항상성) + 진핵 (T−335)/8 + (T−420)/10','Temp stress = max(0, |T−opt| + 0.35·swing − tol)/9 × (1−homeo) + eukaryote (T−335)/8 + (T−420)/10')]},
'g.ttol':{v:[5,10,20,35,55],c:GEN.concat(['pTtol']),r:['cla10','rot01'],
 e:[T('실제 온도 내성 폭 = 유전자 값 + 28 × 유효 항온성 + 8 × 신경(그늘·굴을 찾는 행동)입니다. 이 폭 안의 온도 차이는 스트레스가 없고, 넘는 만큼 9 K마다 1씩 스트레스가 쌓입니다. 유지비 0.016 × (폭/60).','Effective tolerance = gene value + 28 × effective endothermy + 8 × neural (finding shade or burrows). Differences inside it cause no stress; beyond it, stress grows by 1 per 9 K. Upkeep 0.016 × (width/60).')],
 f:[T('내성 = ttol + 28·항온 + 8·신경','Tolerance = ttol + 28·endothermy + 8·neural')]},
'g.phopt':{v:[3,5,7,9,11],c:GEN,r:['hal17','rot01'],
 e:[T('pH 스트레스 = max(0, |pH − 최적| − 1.4)/1.3 × (1 − 항상성). 바다 칸은 바다 pH(산성화 사건이면 최대 −0.8), 육지 칸은 흙 pH 5–9를 씁니다. 유지비는 없습니다.','pH stress = max(0, |pH − optimum| − 1.4)/1.3 × (1 − homeostasis), using ocean pH (down to −0.8 during acidification events) in the sea and soil pH 5–9 on land. No upkeep.')],
 f:[T('항상성 = 진핵 0.3·다세포, 원핵 0.2','Homeostasis = eukaryote 0.3·multicell, prokaryote 0.2')]},
'g.saltopt':{v:[0,10,35,100,200],c:GEN,r:['ore08','rot01'],
 e:[T('염도 스트레스 = max(0, |염도 − 최적| − w)/w × 1.2 × (1 − 항상성)이고 허용 폭 w = 12 + 0.35 × 최적입니다. 바다는 설정 염도, 해안은 절반, 육지는 2‰로 보므로, 최적을 낮추면 뭍에 오르기 쉽고 바다에서는 불리해집니다.','Salt stress = max(0, |salinity − optimum| − w)/w × 1.2 × (1 − homeostasis), with w = 12 + 0.35 × optimum. The sea uses the set salinity, coasts half, land 2‰, so a low optimum helps on land and hurts at sea.')],
 f:['w = 12 + 0.35 × saltopt']},
'g.radres':{v:[0,0.4,0.8,1],c:GEN,r:['kri13','rot01'],
 e:[T('방사선 스트레스 = max(0, 자외선 + 입자 − 1.5 × 내성 − 0.12) × 1.1. 자외선은 바다에서 e^(−5(0.12 + 수심))로, 외피가 (1 − 0.4 × 외피)로 줄이고, 입자는 바다에서 1/4이 됩니다. 유지비 0.014 × 내성.','Radiation stress = max(0, UV + particles − 1.5 × resistance − 0.12) × 1.1. UV is cut by e^(−5(0.12 + depth)) in water and by (1 − 0.4 × armour); particles are 1/4 at sea. Upkeep 0.014 × resistance.')],
 f:[T('방사선 스트레스 = max(0, UV·물·외피 + 입자 − 1.5·내성 − 0.12) × 1.1','Rad stress = max(0, UV·water·armour + particles − 1.5·res − 0.12) × 1.1')]},
'g.depth':{v:[0,0.15,0.4,0.7,1],c:GEN.concat(['best']),r:['kia07','mar08'],
 e:[T('수심 선호 d(0 = 수면, 1 = 바닥)는 실제 깊이 0.2 + 40d² m에 해당합니다. ① 빛: 그 깊이까지 물이 흡수한 뒤의 색소 효율 ② 화학합성: 0.3 + 0.7d배 ③ 온도: 수면·바닥 온도를 d로 섞고 변동 폭 (1 − 0.85d)배 ④ 자외선: e^(−5(0.12 + d))배.','Depth preference d (0 = surface, 1 = bottom) maps to 0.2 + 40d² m. It sets ① pigment efficiency after water absorption at that depth, ② chemosynthesis × (0.3 + 0.7d), ③ temperature blended between surface and bottom with swing × (1 − 0.85d), ④ UV × e^(−5(0.12 + d)).')],
 f:[T('깊이 = 0.2 + 40d² m · 물 온도 = 수면 + (바닥 − 수면)·d','Depth = 0.2 + 40d² m · water temp = surface + (bottom − surface)·d')]},
'g.habitat':{v:[0,0.3,0.5,0.7,1],c:GEN.concat(['best']),r:['ken97','bal14'],
 e:[T('육상 적응 h. 바다 칸에서는 max(0, h − 0.5) × 2.6, 육지 칸에서는 max(0, 문턱 − h) × 3.2의 스트레스를 받습니다. 문턱은 해안 0.22(위성 조석에 따라 0.19–0.28), 내륙 0.55입니다. 즉 0.5 이하면 바다에, 0.55 이상이면 내륙까지 살 수 있습니다.','Land adaptation h: ocean cells give max(0, h − 0.5) × 2.6 stress, land cells max(0, threshold − h) × 3.2, with thresholds 0.22 on coasts (0.19–0.28 with tides) and 0.55 inland. So h ≤ 0.5 lives at sea and h ≥ 0.55 reaches the interior.'),
  T('내륙은 바다에서 멀수록 메말라 건조 스트레스도 따로 받습니다.','Inland cells also bring separate dryness stress that grows with distance from the sea.')],
 f:[T('바다: max(0, h−0.5)·2.6 · 육지: max(0, 문턱−h)·3.2','Sea: max(0, h−0.5)·2.6 · land: max(0, threshold−h)·3.2')]},
'g.dormancy':{v:[0,0.3,0.6,1],c:GEN,r:['len11','alp06'],
 e:[T('휴면 능력(포자 생식이면 +0.2)은 ① 흡수 배율 (1 − 0.25 × 휴면) ② 적합도가 0.5 미만일 때 유지비 (1 − 0.45 × 휴면)배 ③ 환경 사망 확률 (1 − 0.6 × 휴면)배 ④ 방어 +0.15 × 휴면 ⑤ 소행성 피해 (1 − 0.5 × 휴면)배 ⑥ 건조 내성 최소 0.6 × 휴면으로 들어갑니다.','Dormancy (+0.2 with spores) enters ① uptake × (1 − 0.25 × dormancy), ② upkeep × (1 − 0.45 × dormancy) when fitness < 0.5, ③ environmental death × (1 − 0.6 × dormancy), ④ defence +0.15 × dormancy, ⑤ impact damage × (1 − 0.5 × dormancy), ⑥ drought tolerance at least 0.6 × dormancy.')],
 f:[T('사망 확률 = (1 − 적합도) × 0.22 × (1 − 0.6·휴면)','Death chance = (1 − fitness) × 0.22 × (1 − 0.6·dormancy)')]},
'g.size':{v:[1e-6,1e-5,1e-4,1e-2,1],c:GEN.concat(['pGen']),r:['pay09','bro04'],
 e:[T('몸 크기 S(m)는 여러 곳에 들어갑니다. 크기 배율 (S/1 µm)^−0.06이 흡수와 유지비 모두에 곱해지고(클라이버 법칙), 세대 길이 = 0.008년 × (S/1 µm)^0.25 × 10^(1 − 2 × 성숙 속도)가 됩니다.','Body size S (m) is used widely. The factor (S/1 µm)^−0.06 multiplies uptake and upkeep (Kleiber’s law), and generation time = 0.008 yr × (S/1 µm)^0.25 × 10^(1 − 2 × maturity).'),
  T('필요한 다세포성 = (log₁₀S + 4)/4.5이고, 모자라는 만큼 0.5배가 유지비, 2배가 스트레스입니다(원핵형은 log₁₀S > −4.7부터 추가 부담). 산소 요구 (log₁₀S + 3.3)/4.3, 육지 중력 부담 (log₁₀S + 2.2)/3 × √g도 커집니다.','Required multicellularity = (log₁₀S + 4)/4.5; any shortfall adds 0.5× to upkeep and 2× to stress (prokaryotes take extra load above log₁₀S = −4.7). Oxygen demand (log₁₀S + 3.3)/4.3 and land gravity load (log₁₀S + 2.2)/3 × √g also rise.')],
 f:['fK = (S/1µm)^−0.06 · genY = 0.008 × (S/1µm)^0.25 × 10^(1−2m)',T('다세포 부족 = max(0, (log₁₀S+4)/4.5 − 다세포) + 원핵 0.8·max(0, log₁₀S+4.7)','Multicell deficit = max(0, (log₁₀S+4)/4.5 − multicell) + prokaryote 0.8·max(0, log₁₀S+4.7)')]},
'g.cell':{v:[0,1],c:GEN,r:['lan10','och00'],
 e:[T('진핵형이면 ① 다세포성 상한이 풀리고(원핵형은 0.35까지) ② 유지비 +0.014 ③ 원핵형 보너스(흡수 +0.08, 번식 +0.08)가 사라지고 ④ 335 K 이상에서 추가 열 스트레스를 받고 ⑤ 통째로 삼키는 사냥이 가능해지며(원핵형은 공격력 0.35배) ⑥ 산소 호흡이면 미토콘드리아 보너스 1.25배 ⑦ 수평 유전자 전달은 0.15배가 됩니다.','Eukaryotes ① unlock multicellularity (prokaryotes cap at 0.35), ② pay +0.014 upkeep, ③ lose the prokaryote bonus (+0.08 uptake, +0.08 breeding), ④ take extra heat stress above 335 K, ⑤ can engulf prey (prokaryote attack × 0.35), ⑥ get a 1.25× mitochondria bonus when aerobic, ⑦ do horizontal gene transfer at 0.15×.'),
  T('원핵형은 극한 환경 항상성 0.2를 고정으로 받고, 진핵형은 0.3 × 다세포성을 받습니다.','Prokaryotes get a fixed homeostasis of 0.2 against extremes; eukaryotes get 0.3 × multicellularity.')],
 f:[T('항상성 = 진핵 0.3·다세포, 원핵 0.2 · 다세포 = 진핵 m, 원핵 min(m, 0.35)','Homeostasis = eukaryote 0.3·m, prokaryote 0.2 · multicell = eukaryote m, prokaryote min(m, 0.35)')]},
'g.multicell':{v:[0,0.3,0.6,1],c:GEN,r:['gro07','pay09'],
 e:[T('다세포성 m(원핵형은 0.35까지)은 큰 몸의 필요조건이고(부족분이 비용·스트레스), 진핵형이면 항상성 0.3m으로 스트레스를 줄입니다. 키(빛 경쟁) = (log₁₀크기 + 4)/4.5 × m, 바이오매스 상한 +1.5m, 신경은 m까지만, 공격력 × (1 + 0.3m). 유지비 0.012m.','Multicellularity m (≤ 0.35 for prokaryotes) is required by large bodies (shortfall costs upkeep and stress) and, in eukaryotes, gives 0.3m homeostasis against stress. Height for light competition = (log₁₀size + 4)/4.5 × m, biomass cap +1.5m, neural capped at m, attack × (1 + 0.3m). Upkeep 0.012m.'),
  T('m > 0.5인데 출아·단위생식·유성생식이 없으면 번식 확률이 절반이 됩니다.','With m > 0.5 and no budding, parthenogenesis or sex, breeding chance is halved.')],
 f:[T('키 = clamp((log₁₀크기+4)/4.5, 0, 1.4) × m × (1 + 0.35·순환계)','Height = clamp((log₁₀size+4)/4.5, 0, 1.4) × m × (1 + 0.35·circulation)')]},
'g.skeleton':{v:[0,1,2,3],c:GEN.concat(['pDef']),r:['por07','pay09'],
 e:[T('육지 중력 스트레스 = max(0, (log₁₀크기 + 2.2)/3 × √g − 골격 − 0.25) × 1.6이고, 골격 값은 없음 0, 정수압 0.22, 외골격 0.5, 내골격 0.9입니다. 바다에서는 중력 부담이 없습니다.','Land gravity stress = max(0, (log₁₀size + 2.2)/3 × √g − skeleton − 0.25) × 1.6 with skeleton values none 0, hydrostatic 0.22, exoskeleton 0.5, endoskeleton 0.9. There is no gravity load at sea.'),
  T('외골격은 탈피 한계로 log₁₀크기 > −0.5(약 30 cm)부터 추가 벌점을 받는 대신 방어 +0.25를 줍니다. 유지비는 0 / 0.008 / 0.024 / 0.02입니다.','Exoskeletons take an extra moulting penalty above log₁₀size = −0.5 (about 30 cm) but add +0.25 defence. Upkeep 0 / 0.008 / 0.024 / 0.02.')],
 f:[T('외골격 추가 = max(0, log₁₀크기 + 0.5) × 1.2','Exoskeleton extra = max(0, log₁₀size + 0.5) × 1.2')]},
'g.armor':{v:[0,0.3,0.6,1],c:GEN.concat(['pDef']),r:['ben02','por07'],
 e:[T('외피·껍질 a는 방어 +0.5a, 자외선 (1 − 0.4a)배로 들어가고 유지비 0.024a가 붙습니다. 방어는 포식자의 성공 확률 0.62/(1 + e^(−5(공격 − 방어)))를 낮춥니다.','Armour a adds +0.5a defence and multiplies UV by (1 − 0.4a), at 0.024a upkeep. Defence lowers a predator’s success chance 0.62/(1 + e^(−5(attack − defence))).')],
 f:[T('방어 = 0.5·외피 + 외골격 0.25 + 0.6·독 + 0.45·위장 + 0.35·운동·감각 + 0.25·사회 + 0.15·휴면 + 0.3·신경','Defence = 0.5·armour + exo 0.25 + 0.6·toxin + 0.45·camo + 0.35·motility·sensing + 0.25·social + 0.15·dormancy + 0.3·neural')]},
'g.motility':{v:[0,0.3,0.6,1],c:GEN.concat(['pAtk','pDef']),r:['ben02','din07'],
 e:[T('운동성 M은 이동 확률 0.02 + 0.28M, 사냥 공격력 +0.6M, 방어 +0.35 × M × 감각으로 들어갑니다. 큰 몸의 산소 요구에 max(섭취 비중, M)이 반영되고, 계절 이동 효과 = 이동 성향 × M입니다. 유지비 0.028M.','Motility M sets move chance 0.02 + 0.28M, attack +0.6M and defence +0.35 × M × sensing. Oxygen demand of large bodies uses max(ingestion share, M), and seasonal migration works as migration × M. Upkeep 0.028M.')],
 f:[T('공격력 = 포식 × (0.45 + 0.6·운동 + 0.45·감각 + 0.8·신경) × (1 + 0.3·다세포) × (원핵 0.35)','Attack = pred × (0.45 + 0.6·motility + 0.45·sensing + 0.8·neural) × (1 + 0.3·multicell) × (prokaryote 0.35)')]},
'g.sensing':{v:[0,0.2,0.5,1],c:GEN.concat(['pAtk','pDef']),r:['nil94','rot05'],
 e:[T('감각 s가 0.25를 넘으면 움직일 때 주변 3곳을 살펴 더 나은 칸으로 갑니다(아니면 무작위 이동). 먹이 찾기 +0.2s, 사냥 공격력 +0.45s, 방어 +0.35 × 운동성 × s로 들어가고 유지비 0.02s가 붙습니다.','Above 0.25, sensing s lets a moving population check 3 neighbouring cells and pick the best (otherwise it moves randomly). It adds +0.2s foraging, +0.45s attack and +0.35 × motility × s defence, at 0.02s upkeep.')],
 f:[T('먹이 찾기 = 1 + 0.45·신경 + 0.2·감각 + 0.5·신경·사회','Foraging = 1 + 0.45·neural + 0.2·sensing + 0.5·neural·social')]},
'g.neural':{v:[0,0.3,0.6,1],c:GEN.concat(['pAtk','pTtol']),r:['rot05','bro04'],
 e:[T('신경 n(다세포성까지만 발현)은 가장 비싼 형질로 유지비 0.065·n^1.5가 듭니다. 대신 먹이 찾기 1 + 0.45n + 0.5n × 사회성, 온도 내성 +8n, 사냥 +0.8n, 방어 +0.3n을 주고, 모든 환경 스트레스를 (1 − 0.25n)배로 줄입니다(위험한 곳을 피하고 피난처를 찾음). 문명 후보를 고를 때도 쓰입니다.','Neural complexity n (capped at multicellularity) is the most expensive trait at 0.065·n^1.5 upkeep. It gives foraging 1 + 0.45n + 0.5n × social, +8n temperature tolerance, +0.8n attack and +0.3n defence, and scales all environmental stress by (1 − 0.25n) (avoiding danger, finding refuge). It also drives civilisation candidates.')],
 f:[T('스트레스 합 × (1 − 0.25·신경) · 유지비 0.065·신경^1.5','Total stress × (1 − 0.25·neural) · upkeep 0.065·neural^1.5')]},
'g.thermo':{v:[0,1,2],c:GEN.concat(['pTtol']),r:['cla10','gil01'],
 e:[T('유효 항온성 = 값(0 / 0.5 / 1) × clamp((log₁₀크기 + 3)/2, 0, 1)이므로 1 mm 미만에서는 0, 10 cm 이상에서는 전부 효과가 납니다. 온도 내성 폭 +28 × 유효값, 유지비 0.05 × 유효값입니다.','Effective endothermy = value (0 / 0.5 / 1) × clamp((log₁₀size + 3)/2, 0, 1): zero below 1 mm, full above 10 cm. It adds +28 × effective value to tolerance at 0.05 × effective value upkeep.')],
 f:[T('유효 항온 = 값 × clamp((log₁₀크기+3)/2, 0, 1)','Effective = value × clamp((log₁₀size+3)/2, 0, 1)')]},
'g.symmetry':{v:[0,1,2],c:['verd','area','net','cost'],r:['fin04'],
 e:[T('체형은 모습과 분류 이름에만 반영되고, 생존·에너지 계산식에는 들어가지 않습니다. 그래서 표의 값이 바뀌지 않습니다. 유전 거리(새 종 판정)에는 다른 유전자처럼 포함됩니다.','Body plan only changes appearance and naming; it is not in any survival or energy formula, so the table does not change. It still counts in genetic distance (species splits) like any other gene.')],
 f:[T('유전 거리 = √(Σ(차이²)/유전자 수)','Genetic distance = √(Σ(difference²)/number of genes)')]},
'g.hue':{v:[0,120,240],c:['verd','area','net','cost'],r:['map05','ste09'],
 e:[T('체색은 지도와 그림의 색에만 쓰이고 생존 계산에는 들어가지 않습니다. 그래서 표의 값이 바뀌지 않습니다. 유전 거리에서는 가중치 0.3으로 계산됩니다. 독이 있으면 그림에서 경고색이, 위장하면 칙칙한 색이 됩니다.','Body colour only tints the map and drawings; survival does not use it, so the table does not change. It counts with weight 0.3 in genetic distance. Toxic organisms are drawn with warning colours, camouflaged ones duller.')],
 f:[T('유전 거리에서 체색 가중치 = 0.3','Hue weight in genetic distance = 0.3')]},
'g.repro':{v:[1,2,4,16,32,33],c:['verd','net','cost','pRep','pInf'],r:['ott09','lyn16'],
 e:[T('생식 방식은 여러 개를 함께 고를 수 있습니다. 분열: 1 mm 미만이면 번식 +0.1, 크면 −0.05. 출아: +0.04. 포자: 휴면 +0.2, 확산 +0.25, 육지에서 새끼 사망 0.7배. 체외수정: 확산 +0.1, 물(바다·해안)에서만 짝짓기. 체내수정: 새끼 사망 0.6배, 유지비 +0.01.','Several modes can be combined. Fission: +0.1 breeding below 1 mm, −0.05 above. Budding: +0.04. Spores: dormancy +0.2, dispersal +0.25, offspring loss on land × 0.7. External fertilisation: dispersal +0.1, mating only in water (sea or coast). Internal fertilisation: offspring loss × 0.6, upkeep +0.01.'),
  T('유성생식이 있으면 유지비 +0.012, 밀집할 때 질병 피해가 0.2배가 되고, 무성생식과 함께면 절반만 유성으로 번식합니다. 방식마다 유지비 +0.004가 붙습니다.','Having sex adds +0.012 upkeep and cuts crowding disease to 0.2×; combined with an asexual mode, half of the births are sexual. Each mode adds +0.004 upkeep.')],
 f:[T('번식 확률 = 0.1 + 0.32·성장 + 0.14·log₁₀(자손)/4 + 분열·출아·원핵 보정','Breeding = 0.1 + 0.32·growth + 0.14·log₁₀(offspring)/4 + fission/budding/prokaryote terms')]},
'g.fecund':{v:[1,10,100,1000,10000],c:['verd','net','pRep','pInf'],r:['smi74','rez02'],
 e:[T('한 번에 낳는 자손 수 F는 번식 확률에 +0.14 × log₁₀F/4를 더하지만, 새끼 사망 확률 0.32 × log₁₀F/4 × (1 − 양육) × (체내수정이면 0.6)도 함께 올립니다. 많이 낳을수록 번식은 잦고 대부분이 죽는 r 전략이 됩니다.','Offspring per brood F adds +0.14 × log₁₀F/4 to breeding chance but also raises offspring loss 0.32 × log₁₀F/4 × (1 − parental care) × (0.6 with internal fertilisation): the r strategy of breeding often and losing most young.')],
 f:[T('새끼 사망 = 0.32·log₁₀F/4·(1−양육)·(체내 0.6)','Offspring loss = 0.32·log₁₀F/4·(1−care)·(internal 0.6)')]},
'g.parental':{v:[0,0.3,0.6,1],c:['verd','net','cost','pInf'],r:['smi74','rez02'],
 e:[T('양육 투자 P는 새끼 사망을 (1 − P)배로 줄이고, 자손에게 주는 몫을 바이오매스의 0.4 + 0.15P로 늘립니다. 유지비 0.02P가 붙습니다.','Parental care P multiplies offspring loss by (1 − P) and raises the share of biomass given to each offspring to 0.4 + 0.15P, at 0.02P upkeep.')],
 f:[T('자손 몫 = 0.4 + 0.15·양육','Offspring share = 0.4 + 0.15·care')]},
'g.maturity':{v:[0,0.25,0.5,0.75,1],c:['verd','net','pGen','pSig'],r:['rez02','lyn16'],
 e:[T('성숙 속도 m은 세대 길이에 10^(1 − 2m)을 곱합니다(m = 0이면 10배, 1이면 0.1배). 세대가 짧으면 한 단계에 더 많은 세대가 지나 돌연변이 폭 σ가 커집니다(log₁₀(단계당 세대 + 1)/9에 비례). 유지비는 없습니다.','Maturity speed m multiplies generation time by 10^(1 − 2m) (10× at 0, 0.1× at 1). Shorter generations pack more generations into each step, enlarging the mutation step σ (∝ log₁₀(generations per step + 1)/9). No upkeep.')],
 f:['genY = 0.008 yr × (size/1µm)^0.25 × 10^(1−2m)']},
'g.mutrate':{v:[1e-11,1e-9,1e-8,1e-7,1e-6],c:['verd','via','pSig'],r:['lyn16','ott09'],
 e:[T('돌연변이율 μ는 돌연변이 폭 σ = 0.036 × √(μ/10⁻⁸) × clamp(log₁₀(단계당 세대 + 1)/9, 0.15, 1.3) × 진화 배율(최대 0.6)을 정합니다. 너무 높으면 오류 문턱(아이겐) 부담 0.03 × max(0, log₁₀(μ/10⁻⁷)) + 0.18 × max(0, log₁₀(μ/10⁻⁶))가 스트레스에 바로 더해집니다.','Mutation rate μ sets the mutation step σ = 0.036 × √(μ/10⁻⁸) × clamp(log₁₀(generations per step + 1)/9, 0.15, 1.3) × evolution speed (max 0.6). Too high, an error-threshold (Eigen) load 0.03 × max(0, log₁₀(μ/10⁻⁷)) + 0.18 × max(0, log₁₀(μ/10⁻⁶)) is added straight to stress.')],
 f:['σ = 0.036·√(μ/10⁻⁸)·clamp(log₁₀(gens+1)/9, 0.15, 1.3)·evo',T('오류 부담 = 0.03·max(0, log₁₀(μ/10⁻⁷)) + 0.18·max(0, log₁₀(μ/10⁻⁶))','Error load = 0.03·max(0, log₁₀(μ/10⁻⁷)) + 0.18·max(0, log₁₀(μ/10⁻⁶))')]},
'g.dispersal':{v:[0,0.3,0.6,1],c:['verd','net','cost','pDisp'],r:['ron07'],
 e:[T('확산 d(포자 +0.25, 체외수정 +0.1, 최대 1.3)는 새끼가 태어날 때 반올림(3d × 난수 + 0 또는 1)칸 떨어진 곳에 놓이게 합니다. 멀리 퍼질수록 새 서식지를 빨리 찾지만, 맞지 않는 곳에 떨어질 위험도 커집니다. 유지비 0.008d.','Dispersal d (+0.25 spores, +0.1 external fertilisation, max 1.3) places each newborn round(3d × random + 0 or 1) cells away. Wider spread finds new habitat faster but also lands more young in unsuitable places. Upkeep 0.008d.')],
 f:[T('거리 = round(3·d·난수 + {0,1})칸','Distance = round(3·d·random + {0,1}) cells')]},
'g.aggress':{v:[0,0.3,0.6,1],c:['verd','net','cost','pAtk'],r:['ben02','bro04'],
 e:[T('포식성 a × 섭취 비중 = 포식 성향이고, 0.08 이상이면 같은 칸의 다른 개체군을 사냥합니다. 성공 확률 0.62/(1 + e^(−5(공격 − 방어)))로, 먹이 바이오매스의 최대 60%를 빼앗아 16% × 호흡 효율만큼 얻습니다(먹이사슬 에너지 전달 효율 10–20%).','Predation a × ingestion share is the hunting drive; above 0.08 a population attacks others in its cell. Success chance 0.62/(1 + e^(−5(attack − defence))); it takes up to 60% of the prey’s biomass and keeps 16% × respiration factor (food-chain transfer efficiency of 10–20%).'),
  T('사체 분해 몫은 (1 − 0.7a)로 줄어듭니다. 시작 전에는 먹이가 없으므로 표에는 공격력만 바뀌고, 효과는 시뮬레이션 중에 나타납니다.','The scavenging share shrinks by (1 − 0.7a). Before the run there is no prey, so the table only shows attack changing; the effect appears during the run.')],
 f:[T('성공 = 0.62 / (1 + e^(−5·(공격·(1+무리) − 방어)))','Success = 0.62 / (1 + e^(−5·(attack·(1+pack) − defence)))')]},
'g.social':{v:[0,0.3,0.6,1],c:['verd','net','cost','pDef'],r:['now06','rot05'],
 e:[T('사회성 S는 방어 +0.25S와 먹이 찾기 +0.5 × 신경 × S를 주고, 0.4를 넘으면 무리 사냥(공격 × (1 + 0.6S), 자기보다 큰 먹이 허용)을 합니다. 유지비 0.008S.','Sociality S adds +0.25S defence and +0.5 × neural × S foraging; above 0.4 it enables pack hunting (attack × (1 + 0.6S), larger prey allowed). Upkeep 0.008S.')],
 f:[T('무리 = 사회성 > 0.4이면 0.6·사회성','Pack = 0.6·social if social > 0.4')]},
'g.toxin':{v:[0,0.3,0.6,1],c:['verd','net','cost','pDef'],r:['map05'],
 e:[T('독 t는 방어 +0.6t를 주고, 잡아먹히면 포식자가 빼앗은 양 × 0.5t만큼 손해를 봅니다. 유지비 0.022t.','Toxin t adds +0.6t defence, and a predator that eats it loses 0.5t × the amount taken. Upkeep 0.022t.')],
 f:[T('포식자 순이득 = 빼앗은 양 × (0.16·효율 − 0.5·독)','Predator net gain = taken × (0.16·efficiency − 0.5·toxin)')]},
'g.camo':{v:[0,0.3,0.6,1],c:['verd','net','cost','pDef'],r:['ste09'],
 e:[T('위장 c는 방어 +0.45c를 주고 유지비 0.012c가 붙습니다. 독(0.6)보다 효과는 작지만 싸서, 포식자가 많은 환경에서 유리합니다.','Camouflage c adds +0.45c defence at 0.012c upkeep: weaker than toxin (0.6) but cheaper, useful where predators abound.')],
 f:['def += 0.45·camo']},
'g.symbio':{v:[0,0.3,0.6,1],c:['verd','net','cost'],r:['mor07','lan10'],
 e:[T('공생 성향 y가 0.05를 넘으면, 같은 칸의 6개체 안에 영양 방식이 크게 다른 이웃(광합성·섭취 비중 차이 합 > 0.8)이 있을 때 수입이 (1 + 0.3y)배가 됩니다. 시작 전에는 이웃이 없어 표에는 비용만 보입니다.','Above 0.05, symbiosis y multiplies income by (1 + 0.3y) when one of the first 6 neighbours in the cell has a very different diet (photosynthesis + ingestion share difference > 0.8). Before the run there are no neighbours, so the table shows only cost.')],
 f:[T('공생 배율 = 1 + 0.3·y (조건 충족 시)','Symbiosis factor = 1 + 0.3·y (when the condition holds)')]},
'g.nfix':{v:[0,0.3,0.6,1],c:['verd','net','cost'],r:['hof14','tyr99'],
 e:[T('질소 고정 n은 생산자 몫 n × (광합성 + 화학합성 비중)만큼 효과를 냅니다. 수입 × (1 + 0.3 × 고정량 × N₂/(N₂ + 0.05) × (1 − 0.7 × 호흡 효율 × (1 − 0.6 × 다세포)) × 바다 인 배율(최대 1.2)) — 산소가 효소를 망가뜨리고, 인이 부족하면 소용이 적습니다. 유지비 0.02n(N₂ 하나에 ATP 16개). 시작 전 진단에는 비용만 보입니다.','Nitrogen fixation n acts through the producer share n × (photo + chemo share): income × (1 + 0.3 × fixation × N₂/(N₂ + 0.05) × (1 − 0.7 × O₂ efficiency × (1 − 0.6 × multicell)) × ocean P factor (max 1.2)). Oxygen poisons the enzyme and low phosphate limits it. Upkeep 0.02n (16 ATP per N₂). The pre-run check shows only the cost.')],
 f:[T('질소 배율 = 1 + 0.3·n·(wP+wC)·N₂/(N₂+0.05)·(1−0.7·o2a·(1−0.6·m))·min(1.2, 인 배율)','N factor = 1 + 0.3·n·(wP+wC)·N₂/(N₂+0.05)·(1−0.7·o2a·(1−0.6·m))·min(1.2, P factor)')]},
'g.dryTol':{v:[0,0.3,0.6,1],c:GEN,r:['alp06','ken97'],
 e:[T('육지 칸의 건조 스트레스 = 건조도 × 0.6 × (1 − 건조 내성)이고, 건조도 = min(1, (바다까지 칸 − 1)/5) × 대륙 계수 × (1 − 0.6 × 흙 습도)입니다. 실제 내성 = max(유전자, 0.6 × 휴면). 유지비 0.01 × 내성. 해안에서만 사는 생물이면 표에 거의 변화가 없습니다.','Land dryness stress = dryness × 0.6 × (1 − drought tolerance), with dryness = min(1, (cells to sea − 1)/5) × continent factor × (1 − 0.6 × soil humidity). Effective tolerance = max(gene, 0.6 × dormancy). Upkeep 0.01 × tolerance. Coast-only organisms see little change.')],
 f:[T('건조 스트레스 = 건조도 × 0.6 × (1 − max(내성, 0.6·휴면))','Dry stress = dryness × 0.6 × (1 − max(tol, 0.6·dormancy))')]},
'g.vasc':{v:[0,1,2],c:GEN,r:['mon13','ken97'],
 e:[T('순환·수송계 v(0 / 0.5 / 1)는 진핵형이고 다세포성이 0.3–0.7을 넘어가며 켜집니다. 산소 공급이 1 + 0.6v배가 되어 큰 몸의 산소 부족을 줄이고, 키(빛 경쟁)가 (1 + 0.35v)배가 됩니다. 유지비 0.016 × v × 다세포.','Circulation v (0 / 0.5 / 1) switches on for eukaryotes as multicellularity rises from 0.3 to 0.7. Oxygen delivery becomes 1 + 0.6v, easing shortage in big bodies, and height for light competition × (1 + 0.35v). Upkeep 0.016 × v × multicell.')],
 f:[T('유효 순환 = v × 진핵 × clamp((다세포 − 0.3)/0.4, 0, 1)','Effective = v × eukaryote × clamp((multicell − 0.3)/0.4, 0, 1)')]},
'g.hgt':{v:[0,0.3,0.6,1],c:['verd','net','cost','pSig'],r:['och00'],
 e:[T('수평 유전자 전달 h(진핵형은 0.15배)는 돌연변이 폭을 (1 + 0.6h)배로 키우고, 번식할 때 확률 0.06h로 같은 칸 다른 종의 유전자 하나를 그대로 받아 옵니다. 유지비 0.006h.','Horizontal gene transfer h (× 0.15 in eukaryotes) enlarges the mutation step by (1 + 0.6h), and at each birth, with chance 0.06h, copies one gene from another species in the same cell. Upkeep 0.006h.')],
 f:['σ × (1 + 0.6·h_eff)']},
'g.migrate':{v:[0,0.3,0.6,1],c:GEN,r:['din07'],
 e:[T('계절 이동 효과 = 성향 × 운동성 × clamp((log₁₀크기 + 3)/2, 0, 1)이고, 온도 변동 폭을 (1 − 0.6 × 효과)배로 줄입니다(혹독한 철을 다른 곳에서 보냄). 움직이지 못하거나 1 mm보다 작으면 효과가 없습니다. 유지비 0.012 × 성향.','Migration effect = drive × motility × clamp((log₁₀size + 3)/2, 0, 1); it multiplies the temperature swing by (1 − 0.6 × effect) (spending the harsh season elsewhere). No effect without motility or below 1 mm. Upkeep 0.012 × drive.')],
 f:[T('변동 폭 × (1 − 0.6·이동)','Swing × (1 − 0.6·migration)')]},

/* ---- 시뮬레이션 ---- */
'sim.impact':{sim:'impact',v:[0,0.2,0.5,1,3],r:['sch10','rau82'],
 e:[T('값 λ는 지름 2 km 이상 소행성이 1억 년당 떨어지는 평균 횟수입니다. 매 단계 확률 1 − e^(−λ·Δt/1억 년)로 충돌이 일어나고, 지름은 N(>D) ∝ D^−1.5 분포(2–25 km)에서 뽑으므로 10 km 이상은 전체의 약 9%입니다. 자연 사건 빈도 배율의 영향은 받지 않습니다.','λ is the mean number of impacts by asteroids ≥ 2 km per 100 Myr. Each step an impact happens with probability 1 − e^(−λ·Δt/100 Myr); diameter is drawn from N(>D) ∝ D^−1.5 (2–25 km), so about 9% are 10 km or larger. The natural-event multiplier does not affect it.'),
  T('두꺼운 대기는 지름 0.05 × P^0.75 km보다 작은 것을 태웁니다. 충돌하면 약 0.045 × D^1.1의 비율로 개체군이 사라지고(10 km면 약 57%, 크고 뭍에 사는 생물일수록 더), 먼지가 D/11만큼 햇빛을 가려 표면이 최대 14 K 식습니다.','Thick air burns up anything smaller than 0.05 × P^0.75 km. An impact removes about 0.045 × D^1.1 of populations (about 57% at 10 km, more for large land dwellers), and dust of D/11 dims the sun, cooling the surface by up to 14 K.')],
 f:['P(step) = 1 − e^(−λ·tick/10⁸)','N(>D) ∝ D^−1.5 → P(D ≥ 10 km) = 5^−1.5 ≈ 0.089',T('소멸 비율 ≈ 0.045 × D^1.1 × (0.8–1.2)','Kill fraction ≈ 0.045 × D^1.1 × (0.8–1.2)')]},
'sim.events':{sim:'events',v:[0,0.5,1,2,3],r:['rau82','sch10'],
 e:[T('자연 사건 빈도 배율 m은 소행성 충돌을 뺀 모든 자연 사건의 발생률에 곱해집니다. 사건마다 1억 년당 기본 발생률이 있고(감마선 폭발 0.04, 근접 초신성 0.05, 빙하기 0.15, 범람 현무암 0.08 × 화산 활동, 초거대 플레어 0.6 × 플레어 등), 매 단계 1 − e^(−발생률 × m × Δt/1억 년)의 확률로 일어납니다.','The natural-event multiplier m scales every natural event except asteroid impacts. Each event has a base rate per 100 Myr (gamma-ray burst 0.04, nearby supernova 0.05, ice age 0.15, flood basalt 0.08 × volcanism, superflare 0.6 × flare, and so on), and fires each step with probability 1 − e^(−rate × m × Δt/100 Myr).'),
  T('표는 지금 행성 조건으로 각 사건의 발생률을 더해, 10억 년 동안 평균 몇 번 일어나는지 계산했습니다(전염병은 개체군이 200개를 넘었다고 가정). 0이면 자연 사건이 모두 꺼집니다.','The table sums each event’s rate under the current planet to give the average count over 1 Gyr (assuming more than 200 populations for plagues). At 0 all natural events are off.')],
 f:[T('P(사건, 단계) = 1 − e^(−발생률 × m × tick/10⁸)','P(event, step) = 1 − e^(−rate × m × tick/10⁸)')]},
'sim.evo':{sim:'evo',v:[0.2,0.5,1,2,5],r:['lyn16','nil94'],
 e:[T('진화 속도 배율 k는 연속 유전자의 돌연변이 폭 σ(최대 0.6)에 곱해지고, 선택형 유전자가 바뀔 확률(1%, 세포 구조는 0.5%), 생식 방식 비트가 바뀔 확률(1.2%), 큰 도약 돌연변이 확률(2.5%)에도 곱해집니다. 생존 계산에는 들어가지 않습니다.','The evolution-speed multiplier k scales the mutation step σ of continuous genes (max 0.6) and the chances of switching option genes (1%, 0.5% for cell type), flipping reproduction bits (1.2%) and making a big jump (2.5%). It is not in any survival formula.'),
  T('표의 ‘새 종까지’ 값은 선택이 없을 때 순수한 무작위 걸음만으로 유전 거리가 종 기준에 닿는 데 필요한 번식 횟수의 대략치입니다. 실제로는 자연선택이 방향을 정해 주므로 더 빠를 수 있습니다.','The “to a new species” column estimates how many births pure random drift needs to reach the species distance, with no selection. Real runs can be faster because selection gives direction.')],
 f:['σ = min(0.6, 0.036·√(μ/10⁻⁸)·clamp(log₁₀(gens+1)/9, 0.15, 1.3)·k)',T('표류 거리 ≈ σ·√(0.3·n·연속 유전자 수/전체 유전자 수) → n ≈ (기준/σ)² × 전체/(0.3 × 연속)','Drift distance ≈ σ·√(0.3·n·continuous/total genes) → n ≈ (threshold/σ)² × total/(0.3 × continuous)')]},
'sim.spec':{sim:'spec',v:[0.05,0.1,0.15,0.2,0.3],r:['lyn16','ott09'],
 e:[T('새로 태어난 개체군의 유전체가 그 종의 대표 유전체에서 이 거리보다 멀어지면 새 종이 됩니다. 거리 = √(Σ 차이² / 유전자 수)이고(체색 가중치 0.3, 생식 방식은 다른 비트 수/7 × 0.6), 이 값의 2.6배를 넘으면 새 속(屬) 이름을 붙입니다.','A newborn population becomes a new species when its genome is farther than this distance from its species’ reference genome. Distance = √(Σ difference² / number of genes) (hue weighted 0.3, reproduction as differing bits/7 × 0.6); beyond 2.6× this value it also gets a new genus name.'),
  T('생존 계산에는 영향이 없고, 종 수 세기·계통수·이름만 바뀝니다. 작게 하면 종이 잘게 나뉘어 종 수가 많아집니다.','It does not affect survival, only species counts, the tree and names. Smaller values split species more finely.')],
 f:['d = √(Σᵢ wᵢ·(gᵢ − refᵢ)² / N)',T('새 종: d > 기준 · 새 속: d > 2.6 × 기준','New species: d > threshold · new genus: d > 2.6 × threshold')]},
};

/* ---------- 비교표 계산 ---------- */
function cloneCfg(c){return {star:Object.assign({},c.star),planet:Object.assign({},c.planet),sim:Object.assign({},c.sim),genome:new Float32Array(c.genome)};}
function syncLock(c){if(!(c.planet.a>0)||!(c.planet.mass>0))return;const r=E.tidalLock(c.star,c.planet);if(r.zone==='forced')c.planet.lock=1;else if(r.zone==='never')c.planet.lock=0;if(c.planet.lock>0.5)c.planet.rot=r.Porb;}
function applyVal(c,key,v){
 const [ns,k]=key.split('.');
 if(ns==='star'){c.star[k]=v;if(k==='mass')c.star.flare=E.flareAuto(v);syncLock(c);}
 else if(ns==='planet'){c.planet[k]=v;
  if(k==='co2'||k==='ch4'||k==='o2'){const o=['co2','ch4','o2'].filter(x=>x!==k);const rest=o.reduce((s,x)=>s+c.planet[x],0);if(v+rest>100&&rest>0){const f=Math.max(0,100-v)/rest;for(const x of o)c.planet[x]*=f;}}
  if(k!=='lock')syncLock(c);}
 else if(ns==='g'){const i=GI[k],g=c.genome,G=E.GENES[i];
  if(G.share){const o=E.SHARE.filter(j=>j!==i);let rest=0;for(const j of o)rest+=g[j];g[i]=v;for(const j of o)g[j]=rest>1e-6?g[j]/rest*(1-v):(1-v)/o.length;}
  else g[i]=E.toNorm(i,v);}
}
function labelOf(key,v,c){const [ns,k]=key.split('.');
 if(ns==='star'){const p=U.STAR_P.find(x=>x.k===k);return p&&p.f?p.f(v):String(v);}
 if(ns==='planet'){if(k==='lock')return v>0.5?T('고정됨','locked'):T('고정 안 됨','not locked');const p=U.PLANET_G.flatMap(x=>x.items).find(x=>x.k===k);return p&&p.f?p.f(v):String(v);}
 if(ns==='g'){const i=GI[k];return U.fmtGene(i,E.toReal(i,c.genome[i]),c.genome);}
 return String(v);}
function curVal(key,c){const [ns,k]=key.split('.');if(ns==='star')return c.star[k];if(ns==='planet')return c.planet[k];if(ns==='sim')return c.sim[k];const i=GI[k];return E.toReal(i,c.genome[i]);}
const same=(a,b)=>Math.abs(a-b)<=1e-9+1e-3*Math.max(Math.abs(a),Math.abs(b));

function envTable(key,it,box,tok){
 const base=cloneCfg(U.cfg);const cols=it.c||ENV;const rows=[];
 rows.push({lab:labelOf(key,curVal(key,base),base),cur:1,cfg:base});
 const cv=curVal(key,base);
 for(const v of it.v){if(same(v,cv))continue;const c=cloneCfg(U.cfg);applyVal(c,key,v);rows.push({lab:labelOf(key,v,c),cfg:c});}
 rows.sort((a,b)=>a.cur?-1:b.cur?1:0);
 box.innerHTML=`<p class="lI_wait">${T('엔진으로 계산하는 중…','Running the engine…')}</p>`;
 let b0=null;const out=[];let i=0;
 const step=()=>{if(tok!==openTok)return;const r=rows[i];let d;try{d=E.diagnose(r.cfg);}catch(e){d=null;}
  if(i===0)b0=d;out.push({r,d});i++;
  if(i<rows.length){setTimeout(step,0);return;}
  const head=`<tr><th>${T('값','Value')}</th>${cols.map(k=>`<th>${esc(COL[k][0])}</th>`).join('')}</tr>`;
  const body=out.map(({r,d})=>`<tr class="${r.cur?'lI_cur':''}"><th>${esc(r.lab)}${r.cur?`<small>${T('지금','now')}</small>`:''}</th>${cols.map(k=>{if(!d||!b0)return '<td>—</td>';const v=COL[k][1](d,b0);return `<td>${COL[k][2]?v:esc(v)}</td>`;}).join('')}</tr>`).join('');
  box.innerHTML=`<div class="lI_w"><table class="lI_t"><thead>${head}</thead><tbody>${body}</tbody></table></div><p class="lI_n">${key.startsWith('g.')?T('첫 줄(노란 글씨)이 지금 설정입니다. 다른 줄은 이 유전자 하나만 바꾸고 항성·행성·다른 유전자는 그대로 둔 채, 시작 전 진단(아래쪽 판정 카드와 같은 계산)을 다시 돌린 결과입니다. 에너지 수지와 유지비는 바이오매스 대비 한 단계당 비율입니다.','The first row (yellow) is your current setting. Each other row changes only this gene, keeps the star, planet and other genes, and reruns the pre-run check (the same calculation as the verdict card). Energy balance and upkeep are per step, relative to biomass.'):T('첫 줄(노란 글씨)이 지금 설정입니다. 다른 줄은 이 값 하나만 바꾸고 나머지는 그대로 둔 채, 시작 전 진단(아래쪽 판정 카드와 같은 계산)을 지금 유전체로 다시 돌린 결과입니다. ‘지금=1×’ 열은 첫 줄에 대한 배수입니다.','The first row (yellow) is your current setting. Each other row changes only this value, keeps everything else, and reruns the pre-run check (the same calculation as the verdict card) with your current genome. “now = 1×” columns are multiples of the first row.')}</p>`;
 };
 setTimeout(step,30);
}

function simTable(key,it,box){
 const c0=U.cfg,k=it.sim;let head=[],rows=[];
 const cv=c0.sim[k];const vals=[cv].concat(it.v.filter(v=>!same(v,cv)));
 const fmtS=v=>k==='impact'?fx(v,2)+T('회/1억 년','/100 Myr'):k==='spec'?fx(v,3):fx(v,2)+'×';
 if(k==='impact'){
  head=[T('10억 년 평균 충돌','Impacts per Gyr'),T('그중 10 km 이상','Of which ≥ 10 km'),T('10억 년간 10 km급이 한 번도 없을 확률','Chance of no 10 km impact in 1 Gyr')];
  rows=vals.map(v=>{const n=v*10,n10=n*Math.pow(5,-1.5);return [fx(n,1),fx(n10,2),Math.round(Math.exp(-n10)*100)+'%'];});
 }else if(k==='events'){
  let d=null;try{d=E.diagnose(cloneCfg(c0));}catch(e){}
  const s=d?Object.create(d.s):null;if(s)s.agents={length:999};
  const sum={bad:0,good:0,event:0};
  if(s)for(const key2 in E.EV){if(key2==='impact')continue;const ev=E.EV[key2];let r=0;try{r=ev.rate(s)||0;}catch(e){}if(r>0)sum[ev.kind==='good'?'good':ev.kind==='bad'?'bad':'event']+=r;}
  head=[T('10억 년 동안 나쁜 사건','Harmful events per Gyr'),T('좋은 사건','Helpful events'),T('그 밖의 변화','Other changes')];
  rows=vals.map(v=>[fx(sum.bad*v*10,1),fx(sum.good*v*10,1),fx(sum.event*v*10,1)]);
 }else{
  const g=new Float32Array(c0.genome);const nCont=E.GENES.filter(G=>G.type==='cont').length,NG=E.NG;
  const mk=(evo,spec)=>{const ph=E.pheno(g,{cfg:Object.assign({},c0.sim,{evo})});const sg=Math.max(1e-6,ph.sigma);const n=Math.pow(spec/sg,2)*NG/(0.3*nCont);const steps=n/Math.max(0.02,ph.repro);return {sg,n,steps,yrs:steps*c0.sim.tick};};
  head=[T('돌연변이 폭 σ','Mutation step σ'),T('새 종까지 번식 횟수 (표류만)','Births to a new species (drift only)'),T('걸리는 시간 (대략)','Time needed (rough)')];
  rows=vals.map(v=>{const r=k==='evo'?mk(v,c0.sim.spec):mk(c0.sim.evo,v);return [fx(r.sg,3),r.n<1e6?Math.round(r.n).toLocaleString():r.n.toExponential(1),E.fmtYears(r.yrs)];});
 }
 const h=`<tr><th>${T('값','Value')}</th>${head.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>`;
 const b=rows.map((r,i)=>`<tr class="${i===0?'lI_cur':''}"><th>${esc(fmtS(vals[i]))}${i===0?`<small>${T('지금','now')}</small>`:''}</th>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('');
 box.innerHTML=`<div class="lI_w"><table class="lI_t"><thead>${h}</thead><tbody>${b}</tbody></table></div><p class="lI_n">${T('첫 줄(노란 글씨)이 지금 설정입니다. 다른 줄은 이 값 하나만 바꿔 엔진 식으로 계산한 값입니다.','The first row (yellow) is your current setting. Other rows change only this value and apply the engine’s formulas.')}</p>`;
}

/* ---------- 정보 창 ---------- */
let openTok=0;
function paperHTML(ids){return `<ol class="lI_p">${ids.map(id=>{const p=P[id];if(!p)return '';return `<li>${esc(p[0])} (${p[1]}). <a href="${esc(p[4])}" target="_blank" rel="noopener">${esc(p[2])}</a>. <i>${esc(p[3])}</i>.</li>`;}).join('')}</ol>`;}
function openInfo(key,row){
 const it=D[key];if(!it)return;const tok=++openTok;
 const lab=row?row.querySelector('label'):null;let name='';
 if(lab){const c=lab.cloneNode(true);c.querySelectorAll('.xbadge,.lInf,.sw').forEach(x=>x.remove());name=c.textContent.trim();}
 if(!name&&row){const t=row.querySelector('.tgl span span');if(t)name=t.textContent.trim();}
 const out=row?row.querySelector('output'):null;const cur=out?out.textContent.trim():'';
 const html=`<div class="dectag">${T('정보','Info')}</div><h2 class="np">${esc(name||key)}</h2>${cur?`<div class="ds">${T('지금','Now')}: ${esc(cur)}</div>`:''}
 <div class="lI"><h3>${T('이 시뮬레이션에서는','In this simulation')}</h3>${it.e.map(p=>`<p>${esc(p)}</p>`).join('')}
 <h4>${T('값을 바꾸면 이렇게 달라집니다','What changes when you change the value')}</h4><div id="lInfTb"></div>
 <details class="lI_d"><summary>${T('계산식으로 자세히 보기','Show the formulas')}</summary>${it.f.map(p=>`<p class="mono">${esc(p)}</p>`).join('')}</details>
 <h4>${T('관련 논문','Related papers')}</h4>${paperHTML(it.r)}</div>`;
 U.openSheet(html,sh=>{const box=sh.querySelector('#lInfTb');if(it.sim)simTable(key,it,box);else envTable(key,it,box,tok);});
}

/* ---------- i 버튼 붙이기 ---------- */
function keyOfRow(row){const id=row.id||'';let m;
 if((m=id.match(/^p_(star|planet|sim)_(\w+)$/)))return m[1]+'.'+m[2];
 if((m=id.match(/^g_(\w+)$/)))return 'g.'+m[1];return null;}
function scan(){scanQ=0;const C=document.getElementById('ctrls');if(!C)return;
 C.querySelectorAll('.row[id]').forEach(row=>{if(row.querySelector(':scope .lInf'))return;const key=keyOfRow(row);if(!key||!D[key])return;
  const b=document.createElement('button');b.type='button';b.className='lInf';b.textContent='i';b.setAttribute('aria-label',T('정보','Info'));b.dataset.linf=key;
  const lab=row.querySelector('.rl label');
  if(lab){const bd=lab.querySelector('.xbadge');lab.insertBefore(b,bd||null);}
  else{const tg=row.querySelector('.tgl');if(!tg)return;b.classList.add('tg');row.classList.add('lInfR');row.insertBefore(b,tg.nextSibling);}
 });}
let scanQ=0;const queue=()=>{if(!scanQ)scanQ=requestAnimationFrame(scan);};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.lInf');if(!b)return;e.preventDefault();e.stopPropagation();openInfo(b.dataset.linf,b.closest('.row'));},true);
new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
queue();

const st=document.createElement('style');st.textContent=`
.lInf{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin-left:6px;padding:0;border-radius:50%;border:1px solid rgba(125,211,252,.55);background:rgba(125,211,252,.08);color:#9fd8f7;font:italic 600 11.5px/1 Georgia,serif;vertical-align:1px;cursor:pointer}
.lInf:hover,.lInf:focus-visible{background:rgba(125,211,252,.22);color:#e6f6ff}
.row.lInfR{position:relative}.row.lInfR>.tgl{padding-right:0}.row>.lInf.tg{position:absolute;top:10px;right:58px;margin:0}
.row.lInfR>.tgl>span{padding-right:30px}
.lI h3{font-size:15px;margin:14px 0 6px}.lI h4{font-size:13px;margin:14px 0 6px;color:#cfe6f3}.lI p{font-size:13.5px;line-height:1.6;margin:0 0 8px;color:var(--ink,#d8e2ea)}
.lI_w{overflow-x:auto;border:1px solid rgba(125,211,252,.18);border-radius:8px;margin:0 0 6px}
.lI_t{border-collapse:collapse;font-size:12px;line-height:1.4;min-width:100%}
.lI_t th,.lI_t td{padding:5px 8px;border-bottom:1px solid rgba(125,211,252,.1);text-align:left;white-space:nowrap;color:#c3cadb}
.lI_t thead th{color:#9fd8f7;font-weight:600;white-space:normal;min-width:76px;background:rgba(125,211,252,.06)}
.lI_t tbody th{color:#eef1f8;font-weight:600;position:sticky;left:0;background:#0a131c;z-index:1}
.lI_t thead th:first-child{position:sticky;left:0;background:#0d1822;z-index:2}
.lI_t tr.lI_cur th{color:#ffc861}.lI_t tr.lI_cur td{background:rgba(255,200,97,.05)}
.lI_t small{display:block;font-weight:400;font-size:10.5px;color:#a8925c}
.lI_ok{color:#4fe3b0}.lI_warn{color:#ffc861}.lI_bad{color:#ff8f8f}
.lI_n{font-size:11.5px!important;color:#8b9aa7!important}.lI_wait{font-size:12.5px!important;color:#8b9aa7!important}
.lI_d{margin:6px 0 4px}.lI_d summary{cursor:pointer;font-size:12.5px;color:#9fd8f7;padding:4px 0}.lI_d p{font-size:12.5px!important;overflow-x:auto}
.lI_p{margin:0;padding-left:20px;font-size:12.5px;line-height:1.55;color:#aab7c2}.lI_p li{margin:0 0 6px}.lI_p a{color:#9fd8f7}
`;document.head.appendChild(st);
window.EVO_INFO={D,P,openInfo};
})();
