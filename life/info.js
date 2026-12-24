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
 hur00:['Hurley, J. R., Pols, O. R. & Tout, C. A.',2000,'Comprehensive analytic formulae for stellar evolution as a function of mass and metallicity','MNRAS 315, 543','https://arxiv.org/abs/astro-ph/0001295'],
 tou96:['Tout, C. A. et al.',1996,'Zero-age main-sequence radii and luminosities as analytic functions of mass and metallicity','MNRAS 281, 257','https://ui.adsabs.harvard.edu/abs/1996MNRAS.281..257T/abstract'],
 sch08:['Schröder, K.-P. & Smith, R. C.',2008,'Distant future of the Sun and Earth revisited','MNRAS 386, 155','https://arxiv.org/abs/0801.4031'],
 kop14:['Kopparapu, R. K. et al.',2014,'Habitable zones around main-sequence stars: dependence on planetary mass','ApJ Letters 787, L29','https://arxiv.org/abs/1404.5292'],
 hex22:['Haqq-Misra, J. & Hayworth, B. P. C.',2022,'An energy balance model for rapidly and synchronously rotating terrestrial planets','Planetary Science Journal 3, 32','https://arxiv.org/abs/2201.02685'],
 nor81:['North, G. R., Cahalan, R. F. & Coakley, J. A.',1981,'Energy balance climate models','Reviews of Geophysics 19, 91','https://doi.org/10.1029/RG019i001p00091'],
 wk97:['Williams, D. M. & Kasting, J. F.',1997,'Habitable planets with high obliquities','Icarus 129, 254','https://pure.psu.edu/en/publications/habitable-planets-with-high-obliquities/'],
 thai:['Sergeev, D. E. et al.',2022,'The TRAPPIST-1 Habitable Atmosphere Intercomparison (THAI). II. Moist cases—the two waterworlds','Planetary Science Journal 3, 212','https://arxiv.org/abs/2109.11459'],
 rib05:['Ribas, I. et al.',2005,'Evolution of the solar activity over time and effects on planetary atmospheres. I. High-energy irradiances (1–1700 Å)','ApJ 622, 680','https://arxiv.org/abs/astro-ph/0412253'],
 kt18:['Krissansen-Totton, J., Arney, G. N. & Catling, D. C.',2018,'Constraining the climate and ocean pH of the early Earth with a geological carbon cycle model','PNAS 115, 4105','https://pmc.ncbi.nlm.nih.gov/articles/PMC5910859'],
 she20:['Sherwood, S. C. et al.',2020,'An assessment of Earth’s climate sensitivity using multiple lines of evidence','Reviews of Geophysics 58, e2019RG000678','https://ui.adsabs.harvard.edu/abs/2020RvGeo..5800678S'],
 far80:['Farquhar, G. D., von Caemmerer, S. & Berry, J. A.',1980,'A biochemical model of photosynthetic CO₂ assimilation in leaves of C₃ species','Planta 149, 78','https://doi.org/10.1007/BF00386231'],
 cok22:['Cooke, G. J. et al.',2022,'A revised lower estimate of ozone columns during Earth’s oxygenated history','Royal Society Open Science 9, 211165','https://arxiv.org/abs/2102.11675'],
 alc19:['Alcott, L. J., Mills, B. J. W. & Poulton, S. W.',2019,'Stepwise Earth oxygenation is an inherent property of global biogeochemical cycling','Science 366, 1333','https://eprints.whiterose.ac.uk/152586'],
 len16:['Lenton, T. M. et al.',2016,'Earliest land plants created modern levels of atmospheric oxygen','PNAS 113, 9704','https://eprints.whiterose.ac.uk/id/eprint/102812/'],
 pon17:['Ponce-Toledo, R. I. et al.',2017,'An early-branching freshwater cyanobacterium at the origin of plastids','Current Biology 27, 386','https://pmc.ncbi.nlm.nih.gov/articles/PMC5650054'],
 gol06:['Goldblatt, C., Lenton, T. M. & Watson, A. J.',2006,'Bistability of atmospheric oxygen and the Great Oxidation','Nature 443, 683','https://doi.org/10.1038/nature05169'],
 lie75:['Lieth, H.',1975,'Modeling the primary productivity of the world','Primary Productivity of the Biosphere (Springer), 237','https://doi.org/10.1007/978-3-642-80913-2_12'],
 tak08:['Takai, K. et al.',2008,'Cell proliferation at 122°C and isotopically heavy CH₄ production by a hyperthermophilic methanogen under high-pressure cultivation','PNAS 105, 10949','https://doi.org/10.1073/pnas.0712334105'],
 str97:['Straile, D.',1997,'Gross growth efficiencies of protozoan and metazoan zooplankton and their dependence on food concentration, predator-prey weight ratio, and taxonomic group','Limnology and Oceanography 42, 1375','https://doi.org/10.4319/lo.1997.42.6.1375'],
 bru17:['Brugger, J., Feulner, G. & Petri, S.',2017,'Baby, it’s cold outside: climate model simulations of the effects of the asteroid impact at the end of the Cretaceous','Geophysical Research Letters 44, 419','https://ui.adsabs.harvard.edu/abs/2017GeoRL..44..419B/abstract'],
 neu01:['Neukum, G., Ivanov, B. A. & Hartmann, W. K.',2001,'Cratering records in the inner solar system in relation to the lunar reference system','Space Science Reviews 96, 55','https://elib.dlr.de/18259/'],
 geh03:['Gehrels, N. et al.',2003,'Ozone depletion from nearby supernovae','ApJ 585, 1169','https://arxiv.org/abs/astro-ph/0211361'],
 pir14:['Piran, T. & Jimenez, R.',2014,'Possible role of gamma ray bursts on life extinction in the Universe','Physical Review Letters 113, 231102','https://arxiv.org/abs/1409.2506'],
 fla13:['Flament, N., Coltice, N. & Rey, P. F.',2013,'The evolution of the ⁸⁷Sr/⁸⁶Sr of marine carbonates does not constrain continental growth','Precambrian Research 229, 177','https://hal.archives-ouvertes.fr/hal-00829915v1'],
 bin18:['Bindeman, I. N. et al.',2018,'Rapid emergence of subaerial landmasses and onset of a modern hydrologic cycle 2.5 billion years ago','Nature 557, 545','https://www.nature.com/articles/s41586-018-0131-1'],
 nak22:['Nakayama, A., Ikoma, M. & Terada, N.',2022,'Survival of terrestrial N₂–O₂ atmospheres in violent XUV environments through efficient atomic line radiative cooling','ApJ 937, 72','https://ui.adsabs.harvard.edu/abs/2022ApJ...937...72N'],
 kno11:['Knoll, A. H.',2011,'The multiple origins of complex multicellularity','Annual Review of Earth and Planetary Sciences 39, 217','https://annualreviews.org/doi/pdf/10.1146/annurev.earth.031208.100209'],
 kai17:['Kaiho, K. & Oshima, N.',2017,'Site of asteroid impact changed the history of life on Earth: the low probability of mass extinction','Scientific Reports 7, 14855','https://www.nature.com/articles/s41598-017-14199-x'],
 cyr93:['Cyr, H. & Pace, M. L.',1993,'Magnitude and patterns of herbivory in aquatic and terrestrial ecosystems','Nature 361, 148','https://link.springer.com/article/10.1038/361148a0'],
 her09:['Herculano-Houzel, S.',2009,'The human brain in numbers: a linearly scaled-up primate brain','Frontiers in Human Neuroscience 3, 31','https://pmc.ncbi.nlm.nih.gov/articles/PMC2776484'],
 bro06:['Brose, U. et al.',2006,'Consumer–resource body-size relationships in natural food webs','Ecology 87, 2411','https://researchonline.jcu.edu.au/3866/'],
 laa14:['Laakso, T. A. & Schrag, D. P.',2014,'Regulation of atmospheric oxygen during the Proterozoic','Earth and Planetary Science Letters 388, 81','https://dschrag.scholars.harvard.edu/file_url/420'],
 fie98:['Field, C. B. et al.',1998,'Primary production of the biosphere: integrating terrestrial and oceanic components','Science 281, 237','https://escholarship.org/uc/item/9gm7074q'],
 str21:['Strassert, J. F. H. et al.',2021,'A molecular timescale for eukaryote evolution with implications for the origin of red algal-derived plastids','Nature Communications 12, 1879','https://pmc.ncbi.nlm.nih.gov/articles/PMC7994803'],
 hom18:['Homann, M. et al.',2018,'Microbial life and biogeochemical cycling on land 3,220 million years ago','Nature Geoscience 11, 665','https://www.nature.com/articles/s41561-018-0190-9'],
 far22:['Farhat, M. et al.',2022,'The resonant tidal evolution of the Earth–Moon distance','Astronomy & Astrophysics 665, L1','https://arxiv.org/pdf/2207.00438'],
 kt17:['Krissansen-Totton, J. & Catling, D. C.',2017,'Constraining climate sensitivity and continental versus seafloor weathering using an inverse geological carbon cycle model','Nature Communications 8, 15423','https://pmc.ncbi.nlm.nih.gov/articles/PMC5458154'],
 mac19:['Macdonald, F. A. et al.',2019,'Arc-continent collisions in the tropics set Earth’s climate state','Science 364, 181','https://ui.adsabs.harvard.edu/abs/2019Sci...364..181M'],
 mw17:['Macdonald, F. A. & Wordsworth, R.',2017,'Initiation of Snowball Earth with volcanic sulfur aerosol emissions','Geophysical Research Letters 44, 1938','https://dash.harvard.edu/entities/publication/73120379-33c3-6bd4-e053-0100007fdf3b'],
 abb10:['Abbot, D. S. & Pierrehumbert, R. T.',2010,'Mudball: surface dust and Snowball Earth deglaciation','J. Geophys. Res. 115, D03104','https://earthref.org/ERR/126469'],
 jud24:['Judd, E. J. et al.',2024,'A 485-million-year history of Earth’s surface temperature','Science 385, eadk3705','https://par.nsf.gov/servlets/purl/10587582'],
 ols13:['Olson, S. L., Kump, L. R. & Kasting, J. F.',2013,'Quantifying the areal extent and dissolved oxygen concentrations of Archean oxygen oases','Chemical Geology 362, 35','https://pure.psu.edu/en/publications/quantifying-the-areal-extent-and-dissolved-oxygen-concentrations-/'],
 spe15:['Speijer, D., Lukeš, J. & Eliáš, M.',2015,'Sex is a ubiquitous, ancient, and inherent attribute of eukaryotic life','PNAS 112, 8827','https://pmc.ncbi.nlm.nih.gov/articles/PMC4517231'],
 fal05:['Falkowski, P. G. et al.',2005,'The rise of oxygen over the past 205 million years and the evolution of large placental mammals','Science 309, 2202','https://catz.ocean.dal.ca/memg/pubs/Falkowski_et_al%20Science2005.pdf'],
 des03:['Dessert, C. et al.',2003,'Basalt weathering laws and the impact of basalt weathering on the global carbon cycle','Chemical Geology 202, 257','https://home.uevora.pt/~cribeiro/CO2Seq/Dessert%20et%20al%202003%20Basalt%20weathering%20and%20C%20Sequestration.pdf'],
 yan19:['Yang, H. & Yang, J.',2019,'How do planetary radius and gravity influence the surface climate of Earth-like planets?','arXiv 1910.06479','https://arxiv.org/abs/1910.06479'],
 mar10:['Marosvölgyi, M. A. & van Gorkom, H. J.',2010,'Cost and color of photosynthesis','Photosynthesis Research 103, 105','https://pmc.ncbi.nlm.nih.gov/articles/PMC2807594'],
 leh21:['Lehmer, O. R. et al.',2021,'The peak absorbance wavelength of photosynthetic pigments around other stars from spectral optimization','Frontiers in Astronomy and Space Sciences 8, 689441','https://www.frontiersin.org/articles/10.3389/fspas.2021.689441'],
 ben79:['Bennett, A. F. & Ruben, J. A.',1979,'Endothermy and activity in vertebrates','Science 206, 649','https://scilit.net/publications/eca07673d1a6e33622cc4a024b14bdc4'],
 gra19:['Grady, J. M. et al.',2019,'Metabolic asymmetry and the global diversity of marine predators','Science 363, eaat4220','https://par.nsf.gov/biblio/10111346'],
 ara22:['Araújo, R. et al.',2022,'Inner ear biomechanics reveals a Late Triassic origin for mammalian endothermy','Nature 607, 726','https://par.nsf.gov/biblio/10353000'],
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
 co2f:[T('육지 광합성 CO₂ 효율','Land photosynthesis CO₂ factor'),d=>Math.round(E.co2Land(d.s)*100)+'%'],
 o2a:[T('산소 호흡 효율','Aerobic O₂ factor'),d=>Math.round(d.s.rad.o2a*100)+'%'],
 rng:[T('평균 온도 변동 폭','Mean temperature swing'),d=>fx(meanCell(d,d.s.cell.rng),0)+' K'],
 coast:[T('해안에 필요한 육상 적응','Land adaptation needed on coasts'),d=>fx(d.s.coastThr,2)],
 phF:[T('바다 생산 배율','Ocean production factor'),d=>fx(d.s.phF,2)+'×'],
 feF:[T('화학합성 먹이 배율','Chemosynthesis food factor'),d=>fx(d.s.feF,2)+'×'],
 fePool:[T('산소를 먼저 삼킬 철 (O₂ 환산)','Iron sink for O₂'),d=>d.s.fePool>0?fx(d.s.fePool,2)+' bar':T('없음','none')],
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
'star.mass':{v:[0.15,0.5,0.8,1.2,2],c:['lum','life','light','ts','uv','verd','area'],r:['hur00','tou96','kop14'],
 e:[T('별의 질량 M이 광도·반지름·표면 온도·수명을 정합니다. 천문학자들이 실제로 쓰는 항성 진화 맞춤식 SSE(별 내부 구조를 수백 번 계산한 결과를 식으로 옮긴 것)를 그대로 넣었습니다. 태양을 넣으면 나이 45.7억 년에 광도 1.00, 주계열 수명 약 110억 년이 나옵니다.','The star’s mass M sets its luminosity, radius, surface temperature and lifetime. The engine uses SSE, the stellar-evolution fitting formulas astronomers actually use (hundreds of interior models condensed into equations). For the Sun it gives luminosity 1.00 at 4.57 Gyr and a main-sequence life of about 11 Gyr.'),
  T('무거운 별일수록 훨씬 밝고 빨리 죽습니다. 연료(수소)는 질량만큼 늘지만 태우는 속도는 질량의 3~4제곱으로 늘기 때문입니다. 0.1 M☉ 근처의 아주 가벼운 별은 식만으로는 어긋나서 프록시마·트라피스트-1의 관측값에 맞춰 보정했습니다. 온도는 빛의 색을 바꿔 색소 효율과 자외선 비율도 바꾸고, 질량을 바꾸면 플레어 세기와 조석 고정 여부도 다시 정해집니다.','Heavier stars are far brighter and die sooner: fuel grows with mass, but the burning rate grows as its 3rd–4th power. Very light stars near 0.1 M☉ drift off the formulas, so they are corrected to the observed Proxima and TRAPPIST-1. Temperature sets the colour of the light (pigment efficiency, UV share); changing mass also resets flares and tidal locking.'),
  T('별빛의 색은 기후도 바꿉니다. 푸른빛은 공기가 잘 튕겨 내고, 붉은빛은 수증기와 얼음이 잘 먹습니다. 그래서 바다가 끓기 시작하는 햇빛은 태양과 견줘 3000 K 붉은 별에서 0.86배, 6800 K 흰 별에서 1.12배입니다(논문 값은 0.83배와 1.13배).','The colour of starlight also changes the climate. Air reflects blue light well, while water vapor and ice absorb red light. Compared with the Sun, the light at which oceans boil is 0.86× around a 3000 K red star and 1.12× around a 6800 K white star (published values: 0.83× and 1.13×).')],
 f:[T('영년 주계열 L(M,Z), R(M,Z): Tout 외(1996)의 유리식 · 주계열 진화와 수명: Hurley 외(2000) 식 4–24','Zero-age L(M,Z), R(M,Z): rational functions of Tout et al. (1996) · main-sequence evolution and lifetime: Hurley et al. (2000) eqs 4–24'),'T = 5772 K × (L/R²)^¼',T('받는 빛 S = L(t)/a²','Light received S = L(t)/a²')]},
'star.age0':{v:[0.1,1,3,4.6,8],c:['lum','light','ts','ice','verd','area'],r:['gou81','hur00','sch08'],
 e:[T('별은 나이가 들수록 밝아집니다. 중심의 수소가 헬륨으로 바뀌며 입자 수가 줄고, 그만큼 중심이 눌려 뜨거워져 핵융합이 빨라지기 때문입니다. 태양은 태어났을 때 지금의 약 73%였고, 약 100억 년에는 1.9배쯤 됩니다. 이 곡선은 별의 질량과 금속 함량에 따라 다르게 계산됩니다.','Stars brighten with age: as hydrogen turns into helium the core holds fewer particles, contracts, heats up and burns faster. The Sun started at about 73% of today’s output and reaches about 1.9× at 10 Gyr. The curve is computed separately for each mass and metallicity.'),
  T('주계열이 끝나면 준거성과 적색거성으로 부풀고, 마지막에는 백색왜성(8 M☉보다 무거우면 초신성 뒤 중성자별·블랙홀)이 됩니다. 거성이 행성 궤도까지 부풀면(태양은 약 1 AU) 행성은 삼켜집니다. 늦게 시작할수록 남은 시간이 짧습니다.','After the main sequence the star swells into a subgiant and red giant and ends as a white dwarf (above 8 M☉, a supernova leaving a neutron star or black hole). If the giant reaches the planet’s orbit (about 1 AU for the Sun) the planet is swallowed. A later start leaves less time.')],
 f:['log(L/L₀) = α_L·τ + β_L·τ^η + (log(L_TMS/L₀) − α_L − β_L)·τ² − ΔL',T('τ = 나이/주계열 수명 (Hurley 외 2000, 식 12)','τ = age / main-sequence lifetime (Hurley et al. 2000, eq. 12)')]},
'star.metal':{v:[-1,-0.5,0,0.25,0.5],c:['lum','life','chem','tdeep','verd','area'],r:['hur00','fv05','mar08'],
 e:[T('금속 함량 [Fe/H]는 이제 별 자체도 바꿉니다. 금속이 많으면 별 속이 빛을 잘 못 통과시켜(불투명도) 같은 질량이라도 조금 어둡고 차갑고 오래 삽니다. 금속이 적은 별은 반대로 밝고 뜨겁고 일찍 늙습니다.','Metallicity [Fe/H] now changes the star itself. More metals make the interior more opaque, so a star of the same mass is a little dimmer, cooler and longer-lived; metal-poor stars are brighter, hotter and age sooner.'),
  T('행성에서는 열수구의 화학 에너지에 10^(0.5×[Fe/H])를 곱합니다(+0.5면 1.78배, −1이면 0.32배). 철이 많은 행성일수록 물과 반응해 에너지를 낼 재료가 많다는 단순화입니다.','On the planet, vent chemical energy is multiplied by 10^(0.5×[Fe/H]) (1.78× at +0.5, 0.32× at −1), a simplification of having more reactive iron and sulfur in the rock.')],
 f:['Z = 0.02 × 10^[Fe/H]','chem = chem₀ × 10^(0.5·[Fe/H])',T('열수구 물 온도 = 바닥 기본 온도 + 48 × min(1.6, chem) × 화산 활동/1.2 K','Vent water temp = deep base + 48 × min(1.6, chem) × volcanism/1.2 K')]},
'star.flare':{v:[0,0.1,0.3,0.6,0.9],c:['uv','part','verd','area'],r:['seg10','rib05','zc17'],
 e:[T('플레어 세기 F(0–1)는 세 곳에 들어갑니다. ① 대기 위 자외선 = S × (별빛의 자외선 비율 + 0.9F) ② 입자 방사선 = (0.25 + 1.4F) × √S × (1 − 자기장 차폐) × 대기 차폐 ③ 대기를 데워 우주로 날려 보내는 X선·극자외선(XUV)이 (1 + 0.5F)배가 됩니다.','Flare activity F (0–1) enters three places: ① UV above the air = S × (stellar UV share + 0.9F); ② particle radiation = (0.25 + 1.4F) × √S × (1 − magnetic shielding) × air shielding; ③ the X-ray and extreme-UV light (XUV) that heats and strips the upper air is multiplied by (1 + 0.5F).'),
  T('‘초거대 플레어’ 사건은 1억 년당 평균 0.6F번 일어나 그 순간 자외선·입자에 (4F + 2)가 더해집니다.','“Superflare” events strike on average 0.6F times per 100 Myr, adding (4F + 2) to UV and particles for that moment.')],
 f:[T('지표 자외선 = S × (자외선 비율 + 0.9F) × e^(−오존) × e^(−0.25√P)','Surface UV = S × (UV share + 0.9F) × e^(−ozone) × e^(−0.25√P)'),T('입자 = (0.25 + 1.4F) × √S × e^(−1.5B) × e^(−0.6√(P/g)), 바다에서는 1/4','Particles = (0.25 + 1.4F) × √S × e^(−1.5B) × e^(−0.6√(P/g)), ×¼ in the ocean'),T('XUV ∝ L × 나이^(−1.23) (포화 이후, Ribas 외 2005)','XUV ∝ L × age^(−1.23) (after saturation, Ribas et al. 2005)')]},
'planet.a':{v:[0.5,0.8,1.2,1.5,2.5],c:['light','ts','ice','uv','verd','area'],r:['kop14','hex22','nor81'],
 e:[T('궤도 반지름 a는 받는 빛 S = L/a²(지구 = 1)를 정합니다. 표면 온도는 행성을 위도 32개 띠로 나눠, 띠마다 “받는 햇빛 = 내보내는 적외선 + 옆 띠로 흘러가는 열”이 맞아떨어질 때까지 푼 값입니다(에너지 균형 모형). 적외선과 반사율은 전문 대기 복사 모형으로 미리 계산해 둔 표에서 읽습니다.','The orbital radius a sets the light received, S = L/a² (Earth = 1). Surface temperature comes from an energy-balance model: the planet is cut into 32 latitude bands and solved until, in each, absorbed sunlight = outgoing infrared + heat flowing to its neighbours. Infrared and albedo are read from tables pre-computed with a professional radiative–convective model.'),
  T('그래서 실제 행성의 갈림길이 저절로 나타납니다. 햇빛을 약 8% 줄이면 얼음이 빛을 반사해 더 추워지는 악순환으로 눈덩이 행성이 되고, 한 번 얼면 원래 밝기로 돌아와도 녹지 않습니다. 약 12% 늘리면 수증기가 열을 가둬 바다가 끓는 폭주 온실이 됩니다. 조석 고정 시간은 a⁶에 비례해 가까우면 자동으로 고정됩니다.','Real planetary tipping points therefore emerge by themselves. Cut sunlight by about 8% and ice reflects ever more light until the whole planet freezes, and it stays frozen even if the light returns. Add about 12% and water vapour traps heat until the oceans boil (runaway greenhouse). Tidal-locking time scales with a⁶, so close orbits lock automatically.')],
 f:['S = L/a²',T('띠 i: S·q_i·(1 − A_i) = OLR(T_i, P, CO₂, CH₄, H₂O) − ∇·(D∇T)','Band i: S·q_i·(1 − A_i) = OLR(T_i, P, CO₂, CH₄, H₂O) − ∇·(D∇T)'),T('조석 고정 시간 = 1.6×10¹² 년 × a⁶ × (M/R³) / M★²','Locking time = 1.6×10¹² yr × a⁶ × (M/R³) / M★²')]},
'planet.ecc':{v:[0,0.1,0.3,0.5,0.7],c:['ts','rng','verd','area'],r:['wp02','nor81'],
 e:[T('이심률 e가 크면 별에 가까울 때 아주 많은 빛을, 멀 때 적은 빛을 받습니다. 케플러 방정식을 1년 48구간으로 풀어 위도마다 계절별 햇빛을 계산합니다. 연평균은 1/√(1−e²)배로 늘어납니다.','A large eccentricity e means intense light near the star and little when far. Kepler’s equation is solved at 48 points of the year to get the seasonal light at every latitude. The yearly mean rises by 1/√(1−e²).'),
  T('온도가 얼마나 출렁이는지는 열을 담는 능력에 달려 있습니다. 바다는 열용량이 커서 몇 도만, 대륙 안쪽은 수십 도까지 바뀝니다. 생물은 이 변동 폭의 35%를 추가로 견뎌야 합니다.','How far temperature swings depends on heat capacity: the ocean changes by a few degrees, continental interiors by tens. Organisms must tolerate an extra 35% of that swing.')],
 f:[T('⟨빛⟩ = S/√(1−e²)','⟨light⟩ = S/√(1−e²)'),T('계절 진폭 ≈ 햇빛 진폭 / √((B + ν)² + (ωC)²), C = 열용량','Seasonal amplitude ≈ light amplitude / √((B + ν)² + (ωC)²), C = heat capacity')]},
'planet.lock':{v:[0,1],c:['ts','rng','verd','area'],r:['yan13','thai','bar17'],
 e:[T('조석 고정이면 한쪽 면만 별을 향합니다. 이때는 위도 대신 “별이 머리 위에 있는 지점에서 잰 각도”로 32개 띠를 나눠 풀어, 낮 쪽 한가운데가 가장 따뜻하고 밤 쪽이 얼어붙은 ‘눈알’ 모양 기후가 나옵니다. 대기가 밤 쪽으로 나르는 열은 3차원 기후 모형 4개의 비교 실험(THAI)의 온도(낮 중심 약 19°C, 밤 중심 약 −78°C, 평균 −32°C)에 맞췄습니다.','When locked, one face always points at the star. The 32 bands are then angles from the substellar point, giving an “eyeball” climate: warmest at the centre of the day side, frozen at night. Heat carried to the night side is tuned to the THAI comparison of four 3-D climate models (about 19°C at the substellar point, −78°C at the antistellar point, −32°C mean).'),
  T('천천히 도는 바다 행성은 낮 한가운데에 두꺼운 구름이 생겨 햇빛을 반사합니다. 그래서 지구보다 훨씬 많은 빛을 받아도 폭주 온실을 피할 수 있습니다. 조석 고정 시간이 행성 나이의 1/10보다 짧으면 강제로 고정되고 10배보다 길면 고정할 수 없습니다.','On slowly rotating ocean worlds thick clouds build under the star and reflect its light, so they can avoid a runaway at far more light than Earth receives. The lock is forced if the locking time is under 1/10 of the planet’s age and impossible if over 10×.')],
 f:[T('고정: q(θ) = 4·cos θ (낮 면), 0 (밤 면), θ = 항성 직하점에서 잰 각도','Locked: q(θ) = 4·cos θ (day side), 0 (night side), θ = angle from the substellar point'),T('느린 자전 구름: 자전 2일부터 켜져 12일에 완전히(Yang 외 2013)','Slow-rotation clouds: switch on from a 2-day spin, full at 12 days (Yang et al. 2013)')]},
'planet.tilt':{v:[0,10,23.4,45,80],c:['rng','ts','verd','area'],r:['spi09','nor81','las93'],
 e:[T('자전축 기울기 ε는 위도별 햇빛의 연평균과 계절 변화를 정합니다. 기울기가 약 54°를 넘으면 1년 평균으로는 극지방이 적도보다 햇빛을 더 받습니다.','Axial tilt ε sets both the yearly mean light and the seasons at each latitude. Above about 54° the poles receive more light per year than the equator.'),
  T('계절 온도 폭은 땅과 바다의 열용량을 따로 두고 계산합니다. 지구를 넣으면 시베리아 같은 고위도 대륙은 약 60~80 K, 바다는 5~10 K로 실제와 비슷하게 나옵니다.','Seasonal swings are computed with separate heat capacities for land and sea. For Earth this gives about 60–80 K over high-latitude continents like Siberia and 5–10 K over the ocean, close to reality.')],
 f:['sin δ = sin ε · sin ν',T('Q = 4/(π r²) × (h₀·sinφ·sinδ + cosφ·cosδ·sin h₀)','Q = 4/(π r²) × (h₀·sinφ·sinδ + cosφ·cosδ·sin h₀)'),T('C(땅) ≈ 1.3×10⁷, C(바다 혼합층 50 m) ≈ 2.2×10⁸ J/m²/K','C(land) ≈ 1.3×10⁷, C(50 m ocean mixed layer) ≈ 2.2×10⁸ J/m²/K')]},
'planet.rot':{v:[6,24,96,500,3000],c:['ts','rng','verd','area'],r:['yan13','wk97','far22'],
 e:[T('자전은 두 가지를 바꿉니다. ① 열 나르기: 빨리 돌면 코리올리 힘이 바람을 옆으로 휘게 해 열이 극까지 잘 못 갑니다. 느리게 돌면 위도별 온도 차가 줄어듭니다. ② 일교차: 하루가 길수록 낮에 더 데워지고 밤에 더 식습니다.','Rotation changes two things: ① heat transport, since fast spin lets the Coriolis force turn winds sideways so less heat reaches the poles, while slow spin evens out latitudes; ② the day–night swing, which grows with longer days.'),
  T('비가 내리는 띠(적도 상승 기류)와 사막 띠(하강 기류)의 폭도 자전이 느릴수록 넓어집니다. 하루가 며칠보다 길면 낮 쪽에 두꺼운 구름이 생겨 행성을 식힙니다.','The rain belt (rising air at the equator) and desert belts (sinking air) also widen with slower rotation. When days last more than a couple of Earth days, thick dayside clouds form and cool the planet.'),
  T('여기서 정하는 값은 시작할 때의 하루입니다. 달이 있으면 밀물이 바다 바닥에 끌리면서 하루가 조금씩 길어집니다. 원시 지구형은 약 12시간에서 시작해 40억 년 뒤 24시간이 됩니다. 지층에 남은 기록(32억 년 전 13~15시간, 14억 년 전 18.7시간, 6.2억 년 전 22시간)과 1시간 안팎으로 맞습니다.','The value set here is the length of day at the start. With a moon, tides drag on the sea floor and the day slowly grows longer. The early Earth starts at about 12 hours and reaches 24 hours after 4 billion years, within about an hour of the record in rocks (13–15 h 3.2 billion years ago, 18.7 h at 1.4 and 22 h at 0.62).')],
 f:[T('열 확산 D = 0.6 × X × (하루/24시간)^0.8 (0.25–9배) W/m²/K, X ≈ (기압 ÷ (중력 × 반지름²))^0.4','Heat diffusion D = 0.6 × X × (day/24 h)^0.8 (0.25–9×) W/m²/K, X ≈ (pressure ÷ (gravity × radius²))^0.4'),T('일교차 ∝ 햇빛 / (열관성 × √(2π/하루) + 복사·대기 교환)','Daily range ∝ light / (thermal inertia × √(2π/day) + radiative and air exchange)'),T('달까지의 거리 x (지금 = 1): d(x^6.5)/dt = 0.416 × (하루/24시간)² × R⁵/√M (10억 년당)','Distance to the moon x (today = 1): d(x^6.5)/dt = 0.416 × (day/24 h)² × R⁵/√M per Gyr'),T('자전 속도 = 처음 값 − 4.93 × (√x − √x₀)/(√M·R²) (각운동량 보존, 지금 지구 = 1)','Spin rate = initial − 4.93 × (√x − √x₀)/(√M·R²) (angular momentum conserved, Earth today = 1)')]},
'planet.mass':{v:[0.1,0.5,1,3,8],c:['grav','ts','verd','area','stress'],r:['val06','zc17','nak22','kop14','yan19'],
 e:[T('행성 질량 M으로 반지름 R = M^0.28(지구 = 1), 표면 중력 g = M/R², 탈출 속도 11.2·√(M/R) km/s를 계산합니다. 뼈가 견디는 힘은 굵기(길이²)에, 몸무게는 부피(길이³)에 비례하므로, 같은 골격으로 버틸 수 있는 몸길이는 중력에 반비례합니다. 중력이 2배면 견디는 몸길이가 절반입니다.','Planet mass M gives radius R = M^0.28 (Earth = 1), surface gravity g = M/R² and escape speed 11.2·√(M/R) km/s. Bone strength grows with cross-section (length²) but weight with volume (length³), so the body length a skeleton can carry is inversely proportional to gravity: double gravity, half the length.'),
  T('대기를 지키는 힘은 탈출 속도의 4제곱으로 커집니다. 실제 태양계와 외계 행성에서 대기가 있는 행성과 없는 행성을 가르는 ‘우주 해안선’입니다. 화성만 한 행성은 젊은 별의 강한 XUV에 대기를 빨리 잃습니다.','The ability to hold an atmosphere grows as escape speed to the 4th power, the “cosmic shoreline” that separates bodies with and without air in the Solar System and beyond. A Mars-sized planet quickly loses its air to a young star’s strong XUV.'),
  T('중력이 세면 기압이 같아도 위에 얹힌 공기의 양(기압 ÷ 중력)이 적어서 온실 효과가 약해집니다. 그래서 지구보다 5배 무거운 행성은 같은 햇빛에서 더 춥고, 바다가 끓으려면 햇빛이 7%쯤 더 강해야 합니다(논문 값도 7%). 행성이 크면 적도의 열이 극까지 가는 길이 멀어 극은 더 추워집니다. 다만 적도와 극의 온도 차가 커질수록 폭풍이 세져 열을 더 나르므로 그 차이가 끝없이 벌어지지는 않습니다.','With stronger gravity, the same pressure means less air overhead (pressure ÷ gravity), so the greenhouse effect weakens. A planet 5 times as heavy as Earth is colder in the same light, and its oceans boil only when the light is about 7% stronger (published models also give 7%). On a larger planet the heat of the equator has farther to travel, so the poles get colder. But a larger contrast between equator and poles also drives stronger storms that carry more heat, so the gap does not grow without limit.')],
 f:['R = M^0.28 · g = M/R² · v_esc = 11.2·√(M/R) km/s',T('중력 스트레스(육지) = max(0, (log₁₀(크기 × g) + 2.2)/3 − 골격 − 0.25) × 1.6','Gravity stress (land) = max(0, (log₁₀(size × g) + 2.2)/3 − skeleton − 0.25) × 1.6'),T('유출이 켜지는 XUV ≈ 900 × (v_esc/11.2)⁴ × (1 + 4·CO₂ 비율) (지금 지구가 받는 양 = 1, Nakayama 외 2022)','Escape switches on at XUV ≈ 900 × (v_esc/11.2)⁴ × (1 + 4·CO₂ share) (Earth today = 1, Nakayama et al. 2022)')]},
'planet.mag':{v:[0,0.3,1,2,4],c:['part','verd','area'],r:['tar10','zc17'],
 e:[T('자기장 B(지구 = 1)는 입자 방사선 차폐율 1 − e^(−1.5B)로 들어갑니다. 지구(1)는 78%, 2면 95%를 막습니다. 남은 입자 방사선은 땅에는 그대로, 바다에는 1/4만 닿습니다. 두꺼운 대기도 함께 막아 주므로 지구에서 자기장이 약해져도 생물이 곧바로 죽지는 않습니다.','Magnetic field B (Earth = 1) shields particle radiation by 1 − e^(−1.5B): 78% at Earth’s value, 95% at 2. What gets through hits land fully and the ocean at 1/4. Thick air shields too, so on Earth a weaker field does not kill life outright.'),
  T('대기 유출에서는 항성풍이 이온을 쓸어 가는 느린 유출만 막습니다. 젊은 별의 강한 XUV가 대기를 통째로 날리는 빠른 유출은 자기장으로 막지 못합니다(최근 연구의 결론). B > 0.1이면 자기장이 오래 약해지는 사건이 1억 년당 0.06번 일어납니다.','For escape, the field stops only the slow loss of ions to the stellar wind. It cannot stop the fast bulk outflow driven by a young star’s XUV, in line with recent work. With B > 0.1, a long weak-field episode happens 0.06 times per 100 Myr.')],
 f:[T('차폐 = 1 − e^(−1.5B)','Shield = 1 − e^(−1.5B)'),T('이온 유출 = 2×10⁻⁶ × XUV × (1 − 차폐) / (v_esc/11.2)² bar/백만 년','Ion loss = 2×10⁻⁶ × XUV × (1 − shield) / (v_esc/11.2)² bar/Myr')]},
'planet.volc':{v:[0,0.5,1,2,3],c:['chem','tdeep','verd','area','net'],r:['wal81','kt17','mac19','mw17','des03','jud24','cat05'],
 e:[T('화산·지각 활동 V(지구 = 1)는 행성의 온도 조절 장치입니다. 화산이 CO₂를 내놓고(지금 지구 약 0.07 bar/백만 년에 해당, 대부분 바다가 흡수), 더울수록 빨라지는 암석 풍화가 CO₂를 되가져갑니다. 이 되먹임을 매 단계 균형식으로 풀어, 별이 밝아져도 CO₂가 저절로 줄며 온도를 지킵니다.','Volcanism V (Earth = 1) drives the planet’s thermostat. Volcanoes release CO₂ (about 0.07 bar/Myr on Earth today, mostly taken up by the ocean) and rock weathering, faster when warm, removes it. Solving this feedback each step lets CO₂ fall by itself as the star brightens, holding the temperature.'),
  T('행성 내부는 시간이 지나며 식으므로 화산 활동도 함께 줄어듭니다(40억 년 전 화산 CO₂는 지금의 약 2.4배). 뭍이 좁은 행성에서는 바다 밑 현무암이 풍화의 일부를 대신 맡습니다. 화산의 환원 기체는 산소를 먹기 때문에, 화산이 약해져야 대산화 사건이 일어납니다. 화학합성 먹이와 열수구 온도도 V에 비례합니다.','The interior cools with time, so volcanism declines too (volcanic CO₂ was about 2.4× today’s 4 billion years ago). On planets with little land, basalt under the sea does part of the weathering instead. Volcanic gases consume oxygen, so the Great Oxidation happens only once volcanism has weakened. Chemosynthesis food and vent heat also scale with V.'),
  T('판이 움직이면 풍화되기 쉬운 땅이 늘었다 줄었다 합니다. 열대에서 산맥이 솟으면 CO₂가 빨리 줄어 추워지고, 대륙이 낮으면 더워집니다. 그래서 지구의 기온은 지난 4.85억 년 동안 11~36°C 사이를 오갔습니다. 여기서는 5.5억 년과 1.7억 년의 두 흐름을 더해 풍화를 반에서 두 배까지 바꿉니다. 큰 화산이 열대의 땅에 터지면 새 현무암이 CO₂를 빨아들입니다. 이때 성층권에 퍼진 황산 안개가 몇 년 동안 햇빛을 3~8% 가리면, 이미 추운 행성은 눈덩이가 되기도 합니다. 7억 1700만 년 전 스터티안 눈덩이 지구가 그렇게 시작됐다는 설명이 있습니다.','As plates move, the amount of easily weathered land rises and falls. Mountains rising in the tropics draw CO₂ down and cool the planet; low continents let it warm. That is why Earth’s temperature has moved between 11 and 36°C over the last 485 million years. Here two cycles of 550 and 170 million years change weathering between half and double. When huge eruptions strike tropical land, fresh basalt soaks up CO₂. If the sulfuric acid haze spread through the stratosphere blocks 3–8% of the sunlight for a few years, an already cold planet can tip into a snowball. One explanation has the Sturtian snowball Earth starting this way 717 million years ago.')],
 f:[T('풍화 = k × w × (1 + 1.5·토양·뿌리) × (pCO₂/0.0004)^0.4 × e^((Ts−288)/22) × (0.35 + 0.65 × 육지/0.29)','Weathering = k × w × (1 + 1.5·soil·roots) × (pCO₂/0.0004)^0.4 × e^((Ts−288)/22) × (0.35 + 0.65 × land/0.29)'),T('땅의 풍화도 w = exp(0.35·sin(t/5.5억 년) + 0.35·sin(t/1.7억 년) − 0.2) × (1 + 갓 쏟아진 현무암)','Weatherability w = exp(0.35·sin(t/550 Myr) + 0.35·sin(t/170 Myr) − 0.2) × (1 + fresh basalt)'),T('화산 CO₂ = 0.07·V·(나이/45.7억 년)^(−0.42) bar/백만 년, 시작할 때 풍화와 균형','Volcanic CO₂ = 0.07·V·(age/4.57 Gyr)^(−0.42) bar/Myr, balanced with weathering at the start'),T('열수구 물 = 바닥 기본 + 48 × min(1.6, chem) × V/1.2 K','Vent water = deep base + 48 × min(1.6, chem) × V/1.2 K')]},
'planet.moon':{v:[0,0.5,1,2,3.8],c:['coast','rng','verd','area'],r:['las93','bal14','far22'],
 e:[T('위성 조석 세기 T(지구=1)는 해안 칸에서 살 수 있는 육상 적응 문턱을 정합니다: 0.22 + 0.06 × max(0, 1 − T) − 0.02 × min(1.5, max(0, T − 1)). T가 0이면 0.28, 1이면 0.22, 2.5면 0.19로 낮아져, 조간대가 넓을수록 바다 생물이 뭍에 오르기 쉽습니다.','Tidal strength T (Earth = 1) sets the land-adaptation threshold for coastal cells: 0.22 + 0.06 × max(0, 1 − T) − 0.02 × min(1.5, max(0, T − 1)). It is 0.28 at T = 0, 0.22 at 1 and 0.19 at 2.5, so wider tidal zones make it easier for sea life to come ashore.'),
  T('위성이 약하면 자전축이 흔들리는 것으로 보고 모든 칸의 온도 변동 폭에 1 + 0.2 × max(0, 1 − T)를 곱합니다(위성이 없으면 1.2배). 여기서 정하는 값은 시작할 때의 세기입니다. 달은 조석 마찰로 조금씩 멀어지므로, 원시 지구형은 지금의 3.8배에서 시작해 40억 년 뒤 1배가 됩니다.','A weak moon lets the axis wobble, so every cell’s swing is multiplied by 1 + 0.2 × max(0, 1 − T) (1.2× with no moon). The value set here applies at the start. Tidal friction slowly pushes a moon away, so the early Earth starts at 3.8× and falls to 1× after 4 billion years.')],
 f:[T('해안 문턱 = 0.22 + 0.06·max(0,1−T) − 0.02·min(1.5, max(0,T−1))','Coast threshold = 0.22 + 0.06·max(0,1−T) − 0.02·min(1.5, max(0,T−1))'),T('서식지 스트레스(해안) = max(0, 문턱 − 육상 적응) × 8','Habitat stress (coast) = max(0, threshold − land adaptation) × 8')]},
'planet.pres':{v:[0.1,0.5,1,3,10],c:['ts','boil','uv','verd','area'],r:['hex22','zc17'],
 e:[T('총 기압 P(bar)는 온실 효과를 키웁니다. 압력이 높으면 기체 분자가 서로 부딪혀 적외선을 흡수하는 파장 폭이 넓어지기 때문입니다. 반대로 공기 분자가 푸른빛을 흩어(레일리 산란) 햇빛을 되돌려 보내는 효과도 함께 계산합니다. 두꺼운 대기는 열을 잘 날라 적도와 극의 온도 차를 줄입니다.','Total pressure P (bar) strengthens the greenhouse: colliding molecules absorb infrared over wider bands. It also scatters blue light back to space (Rayleigh scattering), which is included. Thick air carries heat well and evens out equator and poles.'),
  T('물의 끓는점도 정합니다(1 bar 100°C, 0.1 bar 46°C). 표면이 끓는점 근처까지 뜨거워지면 바다가 증발합니다. 자외선과 입자 방사선도 두꺼운 대기일수록 덜 닿습니다.','It also sets the boiling point (100°C at 1 bar, 46°C at 0.1 bar); if the surface nears it, the ocean evaporates. Thicker air also blocks more UV and particles.')],
 f:[T('OLR, 반사율 = 기압 0.1–10 bar 표에서 보간(HEXTOR). 그 위는 금성(92 bar, 464°C)에 맞춰 연장','OLR and albedo are interpolated from tables for 0.1–10 bar (HEXTOR), extended beyond to match Venus (92 bar, 464°C)'),T('끓는점 = 1 / (1/373.15 − ln P / 4890) K','Boiling point = 1 / (1/373.15 − ln P / 4890) K')]},
'planet.co2':{v:[0.01,0.04,0.4,4,30],c:['ts','ice','co2f','verd','area'],r:['hex22','she20','far80'],
 e:[T('부분 압력 pCO₂ = 비율 × 총 기압입니다. CO₂가 2배가 되면 지구 조건에서 약 3.3°C 따뜻해집니다(여러 증거로 평가한 실제 값 2.6~3.9°C 안). 온실 효과뿐 아니라 수증기가 늘고 얼음이 줄어드는 되먹임까지 모형 안에서 저절로 계산된 값입니다.','Partial pressure pCO₂ = share × total pressure. Doubling CO₂ warms an Earth-like planet by about 3.3°C, inside the assessed real range of 2.6–3.9°C. This includes feedbacks from more water vapour and less ice, which arise within the model.'),
  T('육지 광합성은 루비스코 효소의 경쟁으로 계산합니다. 루비스코는 CO₂ 대신 산소를 잘못 붙잡기도 해서, CO₂가 적고 산소가 많으면 손해를 봅니다. 잎이 겹겹이 우거진 숲에서는 빛이 모자라므로 전자 전달 한계식을 씁니다. CO₂가 280에서 560 ppm으로 늘면 생산이 약 35% 늘고, 아주 적은 CO₂에서는 CO₂를 모아 쓰는 C₄ 식물이 버팁니다. 바다 플랑크톤은 CO₂를 농축하므로 적은 양으로도 충분합니다. CO₂가 늘면 바다는 산성이 됩니다(10배에 pH 약 0.5 하락).','Land photosynthesis follows competition at the enzyme Rubisco, which sometimes grabs O₂ instead of CO₂, so low CO₂ with high O₂ hurts. Dense canopies are short of light, so the electron-transport-limited equation is used: going from 280 to 560 ppm raises production by about 35%, and at very low CO₂ C₄ plants that concentrate CO₂ hold on. Ocean plankton concentrate CO₂ and need little. More CO₂ acidifies the sea (about −0.5 pH per tenfold increase).')],
 f:[T('육지: min(1.1, 4.57 × (0.7·pCO₂ − Γ*) / (2.8·pCO₂ + 8Γ*)), Γ* = 43 µbar × O₂/0.21, 바닥은 C₄ 식물 0.42 × pCO₂/(pCO₂ + 30 µbar)','Land: min(1.1, 4.57 × (0.7·pCO₂ − Γ*) / (2.8·pCO₂ + 8Γ*)), Γ* = 43 µbar × O₂/0.21, floor set by C₄ plants 0.42 × pCO₂/(pCO₂ + 30 µbar)'),T('바다: pCO₂ / (pCO₂ + 50 µbar)','Ocean: pCO₂ / (pCO₂ + 50 µbar)')]},
'planet.ch4':{v:[0.00001,0.0002,0.01,0.1,2],c:['ts','ice','verd','area'],r:['pav00','hex22','lyo14'],
 e:[T('메탄이 막는 적외선은 복사 모형의 계산값을 씁니다(1 ppm 약 1, 100 ppm 약 12, 0.1% 약 18 W/m²). 메탄이 CO₂의 10%를 넘게 많아지면 주황색 유기물 안개가 생겨 오히려 온실 효과가 줄어듭니다(토성의 위성 타이탄처럼).','The infrared trapped by methane comes from radiative-model results (about 1 W/m² at 1 ppm, 12 at 100 ppm, 18 at 0.1%). When methane exceeds about 10% of CO₂, an orange organic haze forms and weakens the greenhouse, as on Titan.'),
  T('시뮬레이션 중 메탄은 메탄 생성균이 만든 양과 대기에서 사라지는 속도의 균형으로 정해집니다. 산소가 생기면 수명이 수만 년에서 약 10년으로 짧아져 메탄이 급감하고, 행성이 갑자기 식어 눈덩이 지구가 되기도 합니다. 실제로 약 24억 년 전 대산화 사건 무렵 지구가 얼어붙었습니다.','During the run methane is the balance between what methanogens make and how fast the air destroys it. Once oxygen appears its lifetime falls from tens of thousands of years to about ten, methane collapses and the planet can suddenly freeze over, as Earth did around the Great Oxidation about 2.4 billion years ago.')],
 f:[T('메탄 = (시작값 + 1.2 mbar × 메탄 생성균 활동) / (1 + (pO₂/0.0001)^0.9)','CH₄ = (initial + 1.2 mbar × methanogen activity) / (1 + (pO₂/0.0001)^0.9)')]},
'planet.o2':{v:[0,0.1,1,10,21,35],c:['uv','o2a','verd','area','stress'],r:['cok22','gol06','ols13','alc19','len16','pon17','hol06'],
 e:[T('산소는 ① 오존층을 만들어 자외선을 막고 ② 산소에 약한 생물에게 독이 되며 ③ 호흡의 연료가 됩니다. 오존의 양은 최신 3차원 대기 화학 모형(WACCM6) 결과를 씁니다: 산소가 지금의 10%면 오존은 약 60%, 1%면 약 24%만 생깁니다.','Oxygen ① builds an ozone layer that blocks UV, ② poisons sensitive life and ③ fuels respiration. Ozone follows a recent 3-D atmospheric chemistry model (WACCM6): at 10% of today’s oxygen there is about 60% of today’s ozone, at 1% only about 24%.'),
  T('시뮬레이션 중 산소는 수지 계산으로 바뀝니다. 들어오는 것: 썩지 않고 땅에 묻힌 유기물만큼 남는 산소(지금 지구 약 0.057 bar/백만 년). 나가는 것: 화산의 환원 기체, 땅에 드러난 옛 유기물의 산화(√산소에 비례). 그래서 바다 미생물만 있을 때는 지금의 1~15% 수준에 머물고, 육지 식물이 퍼져야 지금 수준까지 오릅니다. 대산화 이전에는 메탄이 산소를 곧바로 태워 대기에 거의 남지 않고(지금의 10만분의 1 아래), 남세균이 사는 얕은 바다에만 산소가 고입니다.','During the run oxygen follows a budget. In: oxygen left over from organic matter buried before it rots (about 0.057 bar/Myr today). Out: volcanic gases and the oxidation of old organic matter exposed on land (∝ √O₂). With only ocean microbes it therefore stalls at about 1–15% of today’s level, and reaches modern levels once land plants spread. Before the Great Oxidation methane burns oxygen at once, so almost none stays in the air (under 1/100,000 of today’s) and it builds up only in shallow seas where cyanobacteria live.'),
  T('산소가 계단처럼 오르는 까닭은 바다의 인입니다. 깊은 바다에 산소가 없으면 녹은 철이 인을 붙잡아 가라앉히므로 플랑크톤이 굶고 매장도 줄어, 산소가 낮은 채로 오래 머뭅니다. 산소가 깊은 바다까지 닿으면 인이 돌아와 오르는 속도가 빨라집니다. 두 번째 도약에는 육상 식물이 필요하고, 그 조상은 삼킨 남세균을 살려 둔 진핵세포(엽록체의 탄생)입니다. 이 사건은 우연이라 끝내 일어나지 않는 행성도 있습니다.','Oxygen climbs in steps because of phosphorus in the sea. While the deep ocean lacks oxygen, dissolved iron traps phosphorus and carries it down, plankton starve, burial drops and oxygen stays low for a long time. Once oxygen reaches the deep sea, phosphorus returns and the rise speeds up. The second jump needs land plants, whose ancestor was a eukaryotic cell that kept a swallowed cyanobacterium alive (the birth of the chloroplast). That event is a matter of chance, so on some planets it never happens.')],
 f:[T('dO₂/dt = 매장(바다 0.019 × 인 + 육지 식물 0.038 × 산불) − 화산 환원 기체 − 0.05·√(pO₂/0.21) bar/백만 년','dO₂/dt = burial (ocean 0.019 × phosphorus + land plants 0.038 × fire) − volcanic reductants − 0.05·√(pO₂/0.21) bar/Myr'),T('인 = 0.5 + 0.5·x²/(1 + x²), x = pO₂/0.085 · 산불 = 산소가 대기의 23%를 넘으면 1에서 0.1까지 감소','Phosphorus = 0.5 + 0.5·x²/(1 + x²), x = pO₂/0.085 · fire falls from 1 toward 0.1 once oxygen exceeds 23% of the air'),T('자외선 ∝ e^(−6 × 오존^0.55) · 독성 = min(1, pO₂/0.08) · 호흡 = pO₂/(pO₂ + 0.004)','UV ∝ e^(−6 × ozone^0.55) · toxicity = min(1, pO₂/0.08) · respiration = pO₂/(pO₂ + 0.004)')]},
'planet.cloud':{v:[0,0.25,0.5,0.75,1],c:['ts','ice','verd','area'],r:['yan13','nor81'],
 e:[T('구름은 두 가지 일을 합니다. 햇빛을 반사해 식히고, 적외선을 붙잡아 데웁니다. 지구에서는 식히는 쪽이 더 커서, 구름양을 늘리면 온도가 내려갑니다. 해가 낮게 뜨는 고위도일수록 구름이 빛을 더 많이 반사합니다.','Clouds do two things: they reflect sunlight (cooling) and trap infrared (warming). On Earth the cooling wins, so more cloud lowers the temperature. At high latitudes, where the sun is low, clouds reflect more.'),
  T('구름은 상승 기류가 있는 적도와 폭풍이 잦은 중위도에 많고, 공기가 가라앉는 아열대와 뭍 위에는 적게 둡니다. 구름양 60%에서 지구의 반사율은 위성 관측값(약 0.29)과 같게 나옵니다. 구름은 지표에 닿는 빛도 (1 − 0.3 × 구름양)배로 줄입니다.','Cloud is placed thicker over the rising air of the equator and the storm belts of mid-latitudes, and thinner over the sinking air of the subtropics and over land. At 60% cloud, Earth’s albedo comes out at the satellite value of about 0.29. Clouds also cut light at the surface by (1 − 0.3 × cover).')],
 f:[T('구름 반사율 = −0.078 + 0.535 × 태양 천정각(라디안), 0.05–0.85','Cloud albedo = −0.078 + 0.535 × solar zenith angle (radians), 0.05–0.85'),T('구름이 붙잡는 적외선 = 49 W/m² × 구름양 × 표면 방출/240','Infrared trapped by cloud = 49 W/m² × cover × surface emission/240')]},
'planet.ocean':{v:[5,30,50,71,95],c:['ts','verd','area','best'],r:['abe11','lie75'],
 e:[T('바다 면적은 지형 높이 분포에서 해수면을 정해 그만큼의 칸을 바다로 만듭니다. 판이 움직이는 행성은 가벼운 대륙과 무거운 해양 지각의 높이가 두 무리로 갈리므로, 칸의 높이를 실제 지구의 넓이 분포에 맞춥니다(얕은 대륙붕은 바다의 7.5%뿐입니다). 바다는 어두워서 빛을 잘 흡수하고(반사율은 태양 높이에 따라 3~40%), 수증기를 공급해 온실 효과를 키웁니다. 사막 행성은 건조해서 수증기 온실이 약하고, 그래서 더 많은 빛에도 폭주 온실을 견딥니다.','Ocean cover picks a sea level from the terrain and floods that share of cells. On planets with moving plates, light continents and dense ocean crust form two groups of elevations, so cell heights follow the real Earth’s distribution (shallow shelves are only 7.5% of the ocean). Water is dark (3–40% reflective depending on sun height) and supplies vapour that strengthens the greenhouse. Desert planets are dry, with a weak vapour greenhouse, so they resist a runaway at higher light.'),
  T('육지에서는 비의 양을 위도(적도 상승 기류·아열대 사막), 기온, 바다까지의 거리로 계산하고, 증발량과 비교해 건조 지수를 냅니다. 육지 생산량은 기온과 강수 중 더 모자란 쪽이 정합니다(마이애미 모형).','On land, rainfall depends on latitude (rising air at the equator, subtropical deserts), temperature and distance from the sea; compared with evaporation it gives an aridity index. Land productivity is set by whichever is scarcer, warmth or rain (the Miami model).')],
 f:[T('건조도 = 1 − (강수/증발산)/0.65','Dryness = 1 − (rain/evaporation)/0.65'),T('육지 생산 = min(3000/(1 + e^(1.315−0.119T)), 3000(1 − e^(−0.000664·강수))) g/m²/년','Land production = min(3000/(1 + e^(1.315−0.119T)), 3000(1 − e^(−0.000664·rain))) g/m²/yr')]},
'planet.grow':{v:[0,12,24,40],c:['ts','area','best'],r:['fla13','bin18','kt18'],
 e:[T('40억 년 전 지구에는 대륙이 거의 없었습니다. 맨틀이 뜨거워 대륙이 낮게 떠 있었고 넓이도 좁아, 바다 위로 드러난 땅은 행성의 몇 %뿐이었습니다. 맨틀이 식으며 약 25억 년 전 무렵 지금 땅의 3분의 2가량이 빠르게 드러났습니다. 이 값은 40억 년 동안 새로 드러나는 땅의 넓이(행성 넓이 기준)입니다.','Four billion years ago Earth had almost no dry land. The mantle was hot, so continents floated low and were small, and only a few percent of the planet stood above the sea. As the mantle cooled, about two thirds of today’s land emerged quickly around 2.5 billion years ago. This value is the area of land that emerges over 4 billion years, as a share of the planet.'),
  T('땅이 드러나면 암석 풍화가 빨라져 CO₂가 줄고, 풍화가 바다에 인을 보태며, 생물이 뭍에 오를 자리가 생깁니다. 바다가 뭍으로 바뀐 칸의 생물은 물러난 해안선을 따라 옮겨 갑니다. 아래 표는 시작 순간만 계산하므로 값이 바뀌지 않습니다.','Emerging land speeds up rock weathering and lowers CO₂, and gives life a place to come ashore. Organisms in cells that turn from sea to land move with the retreating shoreline. The table below covers only the starting moment, so its values do not change.')],
 f:[T('바다 넓이(t) = 시작값 − 성장 × [σ((t − 15억 년)/4억 년) − σ(0)]/[1 − σ(0)], σ(x) = 1/(1 + e^(−x))','Ocean area(t) = start − growth × [σ((t − 1.5 Gyr)/0.4 Gyr) − σ(0)]/[1 − σ(0)], σ(x) = 1/(1 + e^(−x))')]},
'planet.salinity':{v:[0,10,35,100,200],c:['verd','via','area','stress'],r:['ore08','rot01'],
 e:[T('바다 염도는 생물의 최적 염도와 비교됩니다. 바다 칸은 이 값을, 해안은 절반을, 육지·민물은 2‰를 씁니다. 허용 폭 w = 12 + 0.35 × 최적 염도이고, 차이가 w를 넘은 만큼 스트레스가 생깁니다.','Ocean salinity is compared with the organism’s optimum. Ocean cells use this value, coasts half of it, and land or fresh water 2‰. The tolerance is w = 12 + 0.35 × optimum, and stress grows with the excess beyond w.')],
 f:[T('염도 스트레스 = max(0, |염도 − 최적| − w)/w × 1.2 × (1 − 항상성)','Salt stress = max(0, |salinity − optimum| − w)/w × 1.2 × (1 − homeostasis)')]},
'planet.ph':{v:[3,5,7,8.2,11],c:['verd','via','area','stress'],r:['hal17','rot01'],
 e:[T('바다 pH는 생물의 최적 pH와 비교됩니다. 차이가 1.4를 넘으면 (|차이| − 1.4)/1.3만큼 스트레스가 생깁니다. 육지 칸은 바다 pH 대신 흙의 pH(5–9, 지형마다 다름)를 씁니다. CO₂가 10배가 되면 약 0.5, 범람 현무암 같은 사건에는 최대 0.6이 더 내려갑니다.','Ocean pH is compared with the organism’s optimum; beyond a difference of 1.4, stress = (|difference| − 1.4)/1.3. Land cells use soil pH (5–9, varying with terrain) instead. A tenfold rise in CO₂ lowers it by about 0.5, and events like flood basalts by up to 0.6 more.')],
 f:[T('pH 스트레스 = max(0, |pH − 최적| − 1.4)/1.3 × (1 − 항상성)','pH stress = max(0, |pH − optimum| − 1.4)/1.3 × (1 − homeostasis)')]},
'planet.iron':{v:[0.001,1,10,50,500],c:['feF','fePool','verd','area'],r:['hol06','lyo14'],
 e:[T('산소가 없던 바다에는 철이 녹아 있었습니다. 광합성으로 나온 산소는 먼저 이 철을 녹슬게 하고, 녹은 바닥에 쌓여 오늘날 철광석의 대부분인 줄무늬 철광층이 됐습니다. 산소 0.3% 이하로 시작하면 산소 1.2 bar에 해당하는 철(50 µM 기준)이 산소를 먼저 삼킵니다. 열수구가 뿜는 철이 많을수록 화산의 환원 기체도 산소를 더 많이 먹습니다.','Before oxygen, the sea held dissolved iron. Oxygen from photosynthesis rusted it first, and the rust settled into the banded iron formations that hold most of today’s iron ore. Starting at 0.3% O₂ or less, iron equal to 1.2 bar of oxygen (at 50 µM) swallows oxygen first. More iron from vents also means volcanic reductants eat more oxygen.'),
  T('화학합성 먹이에도 0.85 + 0.15 × log₁₀(1 + Fe)/log₁₀ 51을 곱합니다.','Chemosynthesis food is also multiplied by 0.85 + 0.15 × log₁₀(1 + Fe)/log₁₀ 51.')],
 f:[T('철 배율 = 0.85 + 0.15·log₁₀(1+Fe)/log₁₀51','Iron factor = 0.85 + 0.15·log₁₀(1+Fe)/log₁₀51'),T('철 저장량 = 1.2 × min(3, Fe/50) bar (산소 환산), 남는 산소의 60%를 흡수','Iron sink = 1.2 × min(3, Fe/50) bar (O₂ equivalent), taking 60% of surplus oxygen')]},
'planet.phos':{v:[0.1,0.5,2,5,20],c:['phF','verd','area','net'],r:['rei17','tyr99'],
 e:[T('인산염은 모노 식으로 생산 상한을 정합니다. 배율 = 0.25 + 0.75 × (P/(P + 0.5))/0.8 — 2 µM에서 1, 0.5 µM에서 0.72, 20 µM에서 1.16입니다. 바다 칸의 광합성·화학합성 먹이 상한에 이 배율을, 육지에는 1 + 0.3 × (배율 − 1)을 곱합니다. 질소 고정 이득에도 인 배율(최대 1.2)이 붙습니다.','Phosphate sets the production cap through a Monod law: factor = 0.25 + 0.75 × (P/(P + 0.5))/0.8 — 1 at 2 µM, 0.72 at 0.5 µM, 1.16 at 20 µM. Ocean photosynthesis and chemosynthesis caps get this factor; land gets 1 + 0.3 × (factor − 1). The nitrogen-fixation bonus is also capped by it (up to 1.2).')],
 f:[T('인 배율 = 0.25 + 0.75 × (P/(P+0.5)) / 0.8','P factor = 0.25 + 0.75 × (P/(P+0.5)) / 0.8')]},

/* ---- 유전체 ---- */
'g.photo':{v:[0,0.3,0.6,0.9],c:GEN.concat(['best']),r:['kia07','fis16','fie98'],
 e:[T('광합성 비중 wP(세 영양 방식의 합 = 1)의 1.5제곱만큼 빛을 얻습니다. 1.5제곱인 까닭은 여러 방식을 조금씩 하면 세포막과 효소를 나눠 써야 해서, 하나에 몰두하는 쪽보다 효율이 떨어지기 때문입니다. 이웃한 네 칸을 묶은 지역에 드는 빛을 그곳의 광합성 생물들이 나눠 가집니다.','Light is gathered in proportion to the photosynthesis share wP (the three shares sum to 1) to the power 1.5. Doing a little of everything means sharing membranes and enzymes, so it is less efficient than specialising. Photosynthesisers share the light falling on a region of four neighbouring cells.'),
  T('바다에서는 영양분이 승부를 가릅니다. 영양분이 묽은 먼바다에서는 겉면이 넓은 작은 세포가, 넉넉한 연안에서는 큰 조류가 빛을 더 차지합니다. 뭍에서는 키가 큰 쪽이 빛을 먼저 받고, 비와 기온이 생산의 상한을 정합니다. 지금 지구에서는 바다와 뭍이 한 해에 만드는 유기물이 485억 톤과 564억 톤으로 비슷합니다.','In the sea nutrients decide the contest. Small cells with a large surface win in nutrient-poor open water, and large algae win along rich coasts. On land the taller plant takes light first, and rain and warmth cap production. On Earth today sea and land make similar amounts of organic matter, 48.5 and 56.4 billion tonnes of carbon a year.')],
 f:[T('광합성 수입 = B·wP^1.5·빛·색소효율·gainMul·1.1 (지역의 빛을 나눠 가짐) × 광합성 방식 × f(CO₂) × 호흡 방식','Photo gain = B·wP^1.5·light·pigment eff·gainMul·1.1 (sharing regional light) × type × f(CO₂) × respiration'),T('바다 빛 경쟁력 = clamp(e^(2·ln(영양분)·(log₁₀크기 + 6)), 0.03, 3), 40 µm보다 크면 가라앉아 불리','Sea competitiveness = clamp(e^(2·ln(nutrients)·(log₁₀size + 6)), 0.03, 3), cells above 40 µm sink')]},
'g.chemo':{v:[0,0.3,0.6,0.9],c:GEN.concat(['best']),r:['mar08','rot01'],
 e:[T('화학합성 비중 wC의 1.5제곱만큼 그 칸의 화학 에너지를 씁니다. 바다에서는 0.3 + 0.7 × 수심 선호배, 육지 온천에서는 0.5배이고, 칸의 화학 먹이 상한을 나눠 가집니다. 화학 에너지는 열수구(지형 노이즈 상위 8%) 근처에서만 크고, 별 금속 함량·화산 활동·녹은 철·인산염이 키우며, 행성 내부가 식을수록 줄어듭니다.','The chemosynthesis share wC, to the power 1.5, draws on the cell’s chemical energy: × (0.3 + 0.7 × depth preference) in the ocean, × 0.5 at land hot springs, sharing the cell’s chemical food cap. Chemical energy is large only near vents (top 8% of a noise field), grows with metallicity, volcanism, dissolved iron and phosphate, and fades as the interior cools.'),
  T('산소가 있으면 황화수소와 메탄을 태워 같은 재료에서 에너지를 두 배 넘게 뽑습니다(호기성 2.4배, 통성 1.65배). 그래서 산소가 풍부한 바다의 열수구가 더 북적입니다.','With oxygen, burning hydrogen sulfide and methane yields more than twice the energy from the same supply (aerobic 2.4×, facultative 1.65×), so vents in an oxygen-rich sea are busier.')],
 f:[T('화학합성 수입 = B·wC^1.5·(0.3+0.7·수심)·gainMul·1.1 × 0.75 × 호흡 배율 (칸 상한 capC를 나눠 가짐)','Chemo gain = B·wC^1.5·(0.3+0.7·depth)·gainMul·1.1 × 0.75 × respiration factor (sharing the cell cap capC)'),T('호흡 배율 = 혐기성 1 · 통성 max(1, 1.65·o2a) · 호기성 0.2 + 2.2·o2a','Respiration factor = anaerobic 1 · facultative max(1, 1.65·o2a) · aerobic 0.2 + 2.2·o2a')]},
'g.hetero':{v:[0,0.3,0.6,0.9],c:GEN.concat(['pAtk']),r:['ben02','bro04','cyr93'],
 e:[T('섭취 비중 wH는 두 갈래로 나뉩니다. 분해 능력 = (wH × (1 − 포식성))^1.5로 칸에 쌓인 죽은 유기물을 먹고, 사냥 성향 = wH × 포식성이 살아 있는 먹이를 노립니다. 세균은 몸 밖으로 소화 효소를 내보내 분해를 잘하고(1.2배), 돌아다니는 큰 동물은 부스러기만 먹습니다(바다 0.35배, 뭍 0.45배).','The ingestion share wH splits two ways. Decomposing ability = (wH × (1 − predation))^1.5 eats dead matter in the cell, and the hunting drive = wH × predation goes after living prey. Bacteria digest outside their cells and decompose well (× 1.2), while large moving animals only pick up scraps (× 0.35 at sea, × 0.45 on land).'),
  T('삼킨 먹이의 80%까지 소화하고, 산소로 숨 쉬면 그 에너지를 거의 다, 발효로 버티면 4분의 1만 씁니다. 처음에는 죽은 유기물이 없으므로 시작 전 진단은 섭취 수입을 작게 잡습니다. 그래서 표에서는 에너지 수지가 나빠 보이지만, 생태계가 생긴 뒤에는 유리해질 수 있습니다.','Up to 80% of what is swallowed is digested. Aerobic respiration uses nearly all of that energy, fermentation only a quarter. There is no dead matter at the start, so the pre-run check counts ingestion as very small: a large share looks costly in the table but can pay off once an ecosystem exists.')],
 f:[T('분해 수입 = min(B·(wH·(1−포식))^1.5·gainMul·0.8·먹이 찾기, 내 몫의 유기물) × 0.8 × 에너지 배율','Scavenge gain = min(B·(wH·(1−pred))^1.5·gainMul·0.8·foraging, my share of dead matter) × 0.8 × energy factor'),T('에너지 배율 = 혐기성 0.25 · 통성 max(0.25, 0.75·o2a) · 호기성 0.05 + 0.95·o2a','Energy factor = anaerobic 0.25 · facultative max(0.25, 0.75·o2a) · aerobic 0.05 + 0.95·o2a')]},
'g.oxygenic':{v:[0,1],c:GEN,r:['fis16','lyo14','laa14'],
 e:[T('산소 발생형은 물을 재료로 쓰므로 어디서나 빛만 있으면 됩니다. 비산소형은 물 대신 수소·황화수소·녹은 철을 쓰는데, 이 재료는 화산과 열수구가 대는 양에 묶여 있어서 무리가 커질수록 효율이 떨어집니다. 산소 발생형이 나오기 전의 생물권이 훨씬 작았던 까닭입니다.','The oxygenic type uses water, so it works wherever there is light. The anoxygenic type uses hydrogen, hydrogen sulfide or dissolved iron instead, and volcanoes and vents supply only so much of these, so its efficiency falls as its numbers grow. That is why the biosphere was much smaller before oxygenic photosynthesis.'),
  T('물을 쪼개려면 서로 다른 두 광계와 망간 촉매가 모두 있어야 합니다. 그래서 시뮬레이션에서는 광합성 세균에서 드문 혁신이 48번 차례로 쌓여야 나타나고, 지구처럼 약 10억 년이 걸립니다. 여기서 산소 발생형을 고르면 처음부터 갖고 시작합니다.','Splitting water takes two different photosystems and a manganese catalyst. In the simulation 48 rare innovations must add up one after another in photosynthetic bacteria, which takes about a billion years, as on Earth. Choosing oxygenic here starts with all of them.')],
 f:[T('비산소형 효율 = 0.75 / (1 + 비산소 광합성 총량/45) · 산소 발생형 = 1, 유지비 +0.004','Anoxygenic efficiency = 0.75 / (1 + total anoxygenic photosynthesis/45) · oxygenic = 1, upkeep +0.004'),T('혁신이 하나 이루어질 확률 = 0.052 × 단계(백만 년), 48번','Chance of one innovation = 0.052 × step (Myr), 48 needed')]},
'g.pigment':{v:[450,550,680,850,1000],c:GEN,r:['kia07','mar10','leh21','fis16'],
 e:[T('색소마다 잘 받는 빛의 파장 λ가 있습니다. 색소는 자기 파장(폭 55 nm)의 빛을 가장 잘 받고, 더 짧은 파장의 빛은 보조 색소가 모아 넘겨줍니다. 그래서 λ가 길수록 모을 수 있는 광자가 많지만, 광자 하나의 에너지는 작아집니다. 물을 쪼개는 광합성은 약 730 nm보다 긴 빛으로는 힘이 모자라서, 장치를 더 붙여야 하고 효율이 절반으로 떨어집니다.','Each pigment has a wavelength λ of light that it catches best. A pigment catches light near its own wavelength (55 nm wide) best, and accessory pigments gather shorter wavelengths and pass the energy on. A longer λ can therefore collect more photons, but each photon carries less energy. Light longer than about 730 nm is too weak for splitting water, so extra machinery is needed and efficiency halves.'),
  T('이 식을 풀면 태양 둘레의 땅에서는 약 690 nm가 가장 유리합니다. 실제 엽록소 a가 받는 파장이 680~700 nm입니다. 물을 쪼개지 않는 세균은 약 840 nm로, 실제 세균엽록소 a의 800~870 nm와 맞습니다. 3000 K 붉은 별에서는 약 1000 nm가 됩니다. 이 색소들은 처음부터 정해 준 것이 아니라 진화하면서 저절로 이 파장으로 모입니다.','Solving this gives about 690 nm as the best choice on land under the Sun, and real chlorophyll a works at 680–700 nm. For bacteria that do not split water it gives about 840 nm, matching the 800–870 nm of real bacteriochlorophyll a. Around a 3000 K red star it is about 1000 nm. These colours are not set in advance: pigments drift to these wavelengths as life evolves.'),
  T('물은 긴 파장부터 먹으므로 깊을수록 짧은 파장이 유리합니다(1 m 깊이 약 600 nm, 5 m 약 510 nm, 12 m 약 480 nm). 실제 바다에서도 깊어질수록 피코시아닌(620 nm), 피코에리트린(560 nm), 카로티노이드(490 nm)를 차례로 씁니다. 푸른빛이 강한 F형 별에서는 논문(Lehmer 외 2021)이 푸른 색소를 예측하지만, 이 시뮬레이션은 붉은 색소를 고릅니다.','Water absorbs long wavelengths first, so shorter ones win with depth (about 600 nm at 1 m, 510 nm at 5 m and 480 nm at 12 m). Real seas also shift with depth from phycocyanin (620 nm) to phycoerythrin (560 nm) and carotenoids (490 nm). Around bluish F stars a published model (Lehmer et al. 2021) predicts blue pigments, but this simulation still picks red ones.')],
 f:[T('쓸모(λ) = Σ 광자(l) × [g + 0.25·(1 − g)·(l < λ)] ÷ 태양빛에서 680 nm 색소의 값 × U(λ), g = e^(−(l−λ)²/(2·55²))','Use(λ) = Σ photons(l) × [g + 0.25·(1 − g)·(l < λ)] ÷ value of a 680 nm pigment in sunlight × U(λ), g = e^(−(l−λ)²/(2·55²))'),T('U(λ) = 0.5 + 0.5/(1 + e^((λ−728)/11)) (물을 쪼갤 때) · 1/(1 + e^((λ−1040)/25)) (쪼개지 않을 때)','U(λ) = 0.5 + 0.5/(1 + e^((λ−728)/11)) (splitting water) · 1/(1 + e^((λ−1040)/25)) (not splitting water)'),T('바다: 광자(l)에 물의 흡수 e^(−k(l)·깊이)를 곱함','Sea: photons(l) are multiplied by the absorption of water e^(−k(l)·depth)')]},
'g.aerobic':{v:[0,1,2],c:GEN,r:['cat05','lan10','str97'],
 e:[T('호흡 방식은 먹이에서 에너지를 얼마나 뽑는지를 정합니다. 산소로 숨 쉬면 삼킨 먹이의 에너지를 거의 다 쓰지만, 발효는 약 4분의 1만 쓰고 나머지를 메탄이나 젖산으로 내보냅니다. 대신 산소 없이 사는 세포는 느리게 살아 유지비가 0.65배(통성 0.85배)입니다.','Respiration sets how much energy is drawn from food. With oxygen nearly all of it is used; fermentation uses about a quarter and throws the rest away as methane or lactic acid. In return, cells living without oxygen live slowly, with 0.65× upkeep (0.85× if facultative).'),
  T('세포 하나는 산소가 지금의 약 0.5%(1 mbar)만 되어도 절반의 힘을 내지만, 큰 몸은 산소를 몸속까지 날라야 해서 20 mbar쯤은 있어야 합니다. 진핵형이 호기·통성이면 산소가 충분할 때 미토콘드리아 덕분에 먹는 속도가 1.35배입니다. 산소 독성은 호기성이면 받지 않고, 통성이면 40%만 받습니다.','A single cell reaches half power at only about 0.5% of today’s oxygen (1 mbar), but large bodies must carry oxygen deep inside and need around 20 mbar. Aerobic or facultative eukaryotes feed 1.35× faster thanks to mitochondria when oxygen is sufficient. Aerobes take no oxygen toxicity, facultatives 40%.')],
 f:[T('o2a = pO₂/(pO₂ + 0.001) (세포) · o2b = pO₂/(pO₂ + 0.02) (큰 몸)','o2a = pO₂/(pO₂ + 0.001) (cells) · o2b = pO₂/(pO₂ + 0.02) (large bodies)'),T('산소 부족 = max(0, 요구 − 호흡값·o2b·1.15·순환) × 4','O₂ shortage = max(0, need − resp·o2b·1.15·circ) × 4')]},
'g.o2tol':{v:[0,0.3,0.6,1],c:GEN,r:['iml13','cat05'],
 e:[T('산소 독성 스트레스 = 산소 독성 × (1 − 내성) × (1 − 호흡 보호) × 1.6이고, 산소 독성 = min(1, pO₂/0.08)입니다. 호흡 보호는 호기성 1, 통성 0.6, 혐기성 0입니다. 내성마다 유지비 0.01이 붙어, 산소가 없는 행성에서는 비용만 듭니다.','Oxygen toxicity stress = toxicity × (1 − tolerance) × (1 − respiration protection) × 1.6, with toxicity = min(1, pO₂/0.08) and protection 1 (aerobic), 0.6 (facultative) or 0 (anaerobic). Each unit costs 0.01 upkeep, so on an oxygen-free planet it is pure cost.')],
 f:[T('산소 스트레스 = min(1, pO₂/0.08) × (1−내성) × (1−보호) × 1.6','O₂ stress = min(1, pO₂/0.08) × (1−tol) × (1−protection) × 1.6')]},
'g.growth':{v:[0.1,0.3,0.6,0.9],c:GEN.concat(['pRep']),r:['bro04','gil01'],
 e:[T('성장 속도 G는 흡수 배율 0.55 + 0.9G(최대 +0.08: 먹고 사는 원핵생물이나 광합성하는 진핵생물)와 번식 확률(+0.32G)을 올리지만, 유지비 0.026G가 붙습니다. 몸 크기 배율 (크기/1 µm)^−0.06이 흡수와 유지비 모두에 곱해집니다(클라이버 법칙).','Growth rate G raises the uptake factor 0.55 + 0.9G (up to +0.08 for feeding prokaryotes or photosynthetic eukaryotes) and breeding chance (+0.32G), but costs 0.026G upkeep. A size factor (size/1 µm)^−0.06 multiplies both uptake and upkeep (Kleiber’s law).')],
 f:[T('gainMul = (0.55 + 0.9G + 최대 0.08) × (1 − 0.25·휴면) × fK × (1 − (0.45·외피 + 0.3·독)(1 − 0.7·다세포))','gainMul = (0.55 + 0.9G + up to 0.08) × (1 − 0.25·dormancy) × fK × (1 − (0.45·armour + 0.3·toxin)(1 − 0.7·multicell))'),'fK = (size / 1 µm)^−0.06']},
'g.storage':{v:[0,0.3,0.6,1],c:['verd','net','cost','pBmax'],r:['bro04','len11'],
 e:[T('에너지 저장 S는 바이오매스 상한을 2.6 + 5S + 1.5 × 다세포성으로 올려 굶주림을 오래 버티게 합니다. 유지비 0.008S가 붙습니다. 시작 전 진단에는 유지비만 보이고, 효과는 시뮬레이션 중 먹이가 모자랄 때 나타납니다.','Energy storage S raises the biomass cap to 2.6 + 5S + 1.5 × multicellularity, letting populations ride out famine, at 0.008S upkeep. The pre-run check shows only the cost; the benefit appears when food runs short during the run.')],
 f:[T('Bmax = 2.6 + 5S + 1.5·다세포','Bmax = 2.6 + 5S + 1.5·multicell')]},
'g.topt':{v:[260,280,293,303,320,350,380],c:GEN.concat(['best']),r:['gil01','tak08','cla10'],
 e:[T('최적 온도와 그 칸의 온도 차이로 스트레스를 계산합니다. 더운 쪽이 추운 쪽보다 약 1.6배 가파릅니다. 효소는 추우면 느려질 뿐이지만, 더우면 단백질이 풀려 망가지기 때문입니다. 얼음 밑 바닷물은 −1.9°C에 머뭅니다.','Stress compares the optimum with the local temperature. The hot side is about 1.6 times steeper than the cold side: cold only slows enzymes, but heat unfolds and destroys proteins. Water under ice stays at −1.9°C.'),
  T('생명의 한계도 실제 기록을 씁니다. 모든 생물 122°C(메탄 생성균 기록), 진핵세포 약 62°C, 다세포 동식물 약 49°C부터 벌점을 받고, 여름에도 −17°C를 못 넘는 곳에서는 액체 물이 없어 자라지 못합니다. 최적 온도가 높을수록 대사가 빨라 세대도 짧아집니다.','Real limits apply: penalties start at 122°C for all life (a methanogen’s record), about 62°C for eukaryotes and 49°C for multicellular bodies, and nothing grows where even summer stays below −17°C, for lack of liquid water. A higher optimum also means faster metabolism and shorter generations.')],
 f:[T('온도 스트레스 = max(0, |T−최적| + 0.35·변동 − 내성)/(더우면 7, 추우면 11) × (1−항상성) + 한계 벌점','Temp stress = max(0, |T−opt| + 0.35·swing − tol)/(7 if hot, 11 if cold) × (1−homeo) + limit penalties'),T('세대 ∝ e^(0.65 eV/k × (1/T − 1/293))','Generation ∝ e^(0.65 eV/k × (1/T − 1/293))')]},
'g.ttol':{v:[5,10,20,35,55],c:GEN.concat(['pTtol']),r:['cla10','rot01'],
 e:[T('실제 온도 내성 폭 = 유전자 값 + 28 × 유효 항온성 + 8 × 신경(그늘·굴을 찾는 행동)입니다. 이 폭 안의 온도 차이는 스트레스가 없고, 넘으면 더운 쪽은 7 K마다, 추운 쪽은 11 K마다 1씩 쌓입니다. 열수구 굴뚝의 벽에는 2°C부터 350°C까지 온도가 층을 이루므로, 깊은 열수구에 사는 미생물은 저마다 맞는 층을 고릅니다. 유지비 0.016 × (폭/60).','Effective tolerance = gene value + 28 × effective endothermy + 8 × neural (finding shade or burrows). Differences inside it cause no stress; beyond it, stress grows by 1 per 7 K on the hot side and per 11 K on the cold side. The wall of a vent chimney is layered from 2°C to 350°C, so deep vent microbes pick the layer that suits them. Upkeep 0.016 × (width/60).')],
 f:[T('내성 = ttol + 28·항온 + 8·신경','Tolerance = ttol + 28·endothermy + 8·neural')]},
'g.phopt':{v:[3,5,7,9,11],c:GEN,r:['hal17','rot01'],
 e:[T('pH 스트레스 = max(0, |pH − 최적| − 1.4)/1.3 × (1 − 항상성). 바다 칸은 바다 pH(CO₂가 10배면 −0.5, 산성화 사건이면 최대 −0.6), 육지 칸은 흙 pH 5–9를 씁니다. 유지비는 없습니다.','pH stress = max(0, |pH − optimum| − 1.4)/1.3 × (1 − homeostasis), using ocean pH (−0.5 per tenfold CO₂, down to −0.6 more during acidification events) in the sea and soil pH 5–9 on land. No upkeep.')],
 f:[T('항상성 = 진핵 0.12 + 0.25·다세포, 원핵 0.2','Homeostasis = eukaryote 0.12 + 0.25·multicell, prokaryote 0.2')]},
'g.saltopt':{v:[0,10,35,100,200],c:GEN,r:['ore08','rot01'],
 e:[T('염도 스트레스 = max(0, |염도 − 최적| − w)/w × 1.2 × (1 − 항상성)이고 허용 폭 w = 12 + 0.35 × 최적입니다. 바다는 설정 염도, 해안은 절반, 육지는 2‰로 보므로, 최적을 낮추면 뭍에 오르기 쉽고 바다에서는 불리해집니다.','Salt stress = max(0, |salinity − optimum| − w)/w × 1.2 × (1 − homeostasis), with w = 12 + 0.35 × optimum. The sea uses the set salinity, coasts half, land 2‰, so a low optimum helps on land and hurts at sea.')],
 f:['w = 12 + 0.35 × saltopt']},
'g.radres':{v:[0,0.4,0.8,1],c:GEN,r:['kri13','rot01'],
 e:[T('방사선 스트레스 = max(0, 자외선 + 입자 − 1.5 × 내성 − 0.12) × 1.1. 자외선은 바다에서 e^(−5(0.12 + 수심))로, 외피가 (1 − 0.4 × 외피)로 줄이고, 입자는 바다에서 1/4이 됩니다. 유지비 0.014 × 내성.','Radiation stress = max(0, UV + particles − 1.5 × resistance − 0.12) × 1.1. UV is cut by e^(−5(0.12 + depth)) in water and by (1 − 0.4 × armour); particles are 1/4 at sea. Upkeep 0.014 × resistance.')],
 f:[T('방사선 스트레스 = max(0, UV·물·외피 + 입자 − 1.5·내성 − 0.12) × 1.1','Rad stress = max(0, UV·water·armour + particles − 1.5·res − 0.12) × 1.1')]},
'g.depth':{v:[0,0.15,0.4,0.7,1],c:GEN.concat(['best']),r:['kia07','mar08'],
 e:[T('수심 선호 d(0 = 수면, 1 = 바닥)는 실제 깊이 0.2 + 40d² m에 해당합니다. ① 빛: 그 깊이까지 물이 흡수한 뒤의 색소 효율 ② 화학합성: 0.3 + 0.7d배 ③ 온도: 수면·바닥 온도를 d로 섞고 변동 폭 (1 − 0.85d)배 ④ 자외선: e^(−5(0.12 + d))배.','Depth preference d (0 = surface, 1 = bottom) maps to 0.2 + 40d² m. It sets ① pigment efficiency after water absorption at that depth, ② chemosynthesis × (0.3 + 0.7d), ③ temperature blended between surface and bottom with swing × (1 − 0.85d), ④ UV × e^(−5(0.12 + d)).')],
 f:[T('깊이 = 0.2 + 40d² m · 물 온도 = 수면 + (바닥 − 수면)·d','Depth = 0.2 + 40d² m · water temp = surface + (bottom − surface)·d')]},
'g.habitat':{v:[0,0.3,0.5,0.7,1],c:GEN.concat(['best']),r:['ken97','bal14','hom18'],
 e:[T('육상 적응 h. 바다 칸에서는 max(0, h − 0.5) × 2.6, 해안 칸에서는 max(0, 문턱 − h) × 8, 내륙 칸에서는 max(0, 0.42 − h) × 3.2의 스트레스를 받습니다. 해안 문턱은 0.22(위성 조석에 따라 0.19–0.28)입니다. 즉 0.5 이하면 바다에서, 0.42 이상이면 내륙에서 살 수 있고, 그 사이는 물과 뭍을 오가는 생물입니다. 바닷말은 마른 땅에 필요한 유전자가 갖춰질 때까지 뭍에 자리 잡지 못합니다.','Land adaptation h: ocean cells give max(0, h − 0.5) × 2.6 stress, coastal cells max(0, threshold − h) × 8 and inland cells max(0, 0.42 − h) × 3.2. The coastal threshold is 0.22 (0.19–0.28 with tides). So h ≤ 0.5 lives at sea, h ≥ 0.42 lives inland, and values in between move between water and land. Seaweeds cannot settle on land until the genes for dry ground are in place.'),
  T('동물은 몸의 설계도 다음에 공기로 숨 쉬는 기관, 마르지 않는 살갗, 몸무게를 받치는 다리가 더 갖춰져야 물가를 떠납니다(혁신 62번). 균류처럼 한자리에 붙어사는 생물은 그보다 먼저 오를 수 있습니다.','After the body blueprint, animals still need air-breathing organs, skin that does not dry out and legs that carry weight before they can leave the shore (62 innovations). Life that stays put, like fungi, can come ashore earlier.'),
  T('내륙은 바다에서 멀수록 메말라 건조 스트레스도 따로 받습니다.','Inland cells also bring separate dryness stress that grows with distance from the sea.')],
 f:[T('바다: max(0, h−0.5)·2.6 · 해안: max(0, 문턱−h)·8 · 내륙: max(0, 0.42−h)·3.2','Sea: max(0, h−0.5)·2.6 · coast: max(0, threshold−h)·8 · inland: max(0, 0.42−h)·3.2')]},
'g.dormancy':{v:[0,0.3,0.6,1],c:GEN,r:['len11','alp06'],
 e:[T('휴면 능력(포자 생식이면 +0.2)은 ① 흡수 배율 (1 − 0.25 × 휴면) ② 적합도가 0.5 미만일 때 유지비 (1 − 0.45 × 휴면)배 ③ 환경 사망 확률 (1 − 0.6 × 휴면)배 ④ 방어 +0.15 × 휴면 ⑤ 소행성 피해 (1 − 0.5 × 휴면)배 ⑥ 건조 내성 최소 0.6 × 휴면으로 들어갑니다.','Dormancy (+0.2 with spores) enters ① uptake × (1 − 0.25 × dormancy), ② upkeep × (1 − 0.45 × dormancy) when fitness < 0.5, ③ environmental death × (1 − 0.6 × dormancy), ④ defence +0.15 × dormancy, ⑤ impact damage × (1 − 0.5 × dormancy), ⑥ drought tolerance at least 0.6 × dormancy.')],
 f:[T('사망 확률 = (1 − 적합도) × 0.22 × (1 − 0.6·휴면)','Death chance = (1 − fitness) × 0.22 × (1 − 0.6·dormancy)')]},
'g.size':{v:[1e-6,1e-5,1e-4,1e-2,1],c:GEN.concat(['pGen']),r:['pay09','bro04','bro06'],
 e:[T('몸 크기 S(m)는 여러 곳에 들어갑니다. 크기 배율 (S/1 µm)^−0.06이 흡수와 유지비 모두에 곱해지고, 돌아다니는 동물은 몸이 커질수록 같은 무게를 지탱하는 먹이가 더 줄어듭니다(클라이버 법칙). 세대 길이는 0.008년 × (S/1 µm)^0.5 × 10^(1 − 2 × 성숙 속도)이고, 온도가 높을수록 짧아집니다.','Body size S (m) is used widely. The factor (S/1 µm)^−0.06 multiplies uptake and upkeep, and the larger a moving animal, the less food it needs per unit of mass (Kleiber’s law). Generation time is 0.008 yr × (S/1 µm)^0.5 × 10^(1 − 2 × maturity), shorter when warmer.'),
  T('필요한 다세포성은 30 cm까지 (log₁₀S + 4)/5.5로 늘고 그 뒤로는 거의 늘지 않습니다(쥐와 고래는 세포 종류가 비슷합니다). 모자라는 만큼 0.5배가 유지비, 2배가 스트레스입니다. 세균은 물질을 확산으로만 나르므로 2 µm보다 커지면 손해입니다. 산소 요구와 육지의 중력 부담도 커지고, 순환계가 없으면 산소가 스며드는 깊이(약 5 mm × √산소)를 넘는 만큼 부담이 더해집니다. 포식자는 자기 몸길이의 약 10분의 1인 먹이를 가장 잘 잡습니다.','Required multicellularity rises as (log₁₀S + 4)/5.5 up to 30 cm and hardly at all beyond (a mouse and a whale have similar kinds of cells); any shortfall adds 0.5× to upkeep and 2× to stress. Bacteria move material only by diffusion, so growing beyond 2 µm is a loss. Oxygen demand and gravity load on land also rise, and without circulation any size beyond the depth oxygen can diffuse (about 5 mm × √oxygen) adds stress. Predators do best on prey about a tenth of their own length.')],
 f:['fK = (S/1µm)^−0.06 · genY = 0.008 × (S/1µm)^0.5 × 10^(1−2m)',T('다세포 부족 = max(0, min((log₁₀S+4)/5.5, 0.636 + 0.05·(log₁₀S+0.5)) − 다세포) + 원핵 0.4·max(0, log₁₀S+5.7)','Multicell deficit = max(0, min((log₁₀S+4)/5.5, 0.636 + 0.05·(log₁₀S+0.5)) − multicell) + prokaryote 0.4·max(0, log₁₀S+5.7)')]},
'g.cell':{v:[0,1],c:GEN,r:['lan10','str21','och00'],
 e:[T('진핵형이면 ① 다세포성 상한이 풀리고(원핵형은 0.35까지) ② 큰 세포가 될 수 있고(원핵형은 2 µm부터 손해) ③ 통째로 삼키는 사냥이 가능해지며(원핵형은 공격력 0.35배, 성공률 0.3배) ④ 산소로 숨 쉬면 미토콘드리아 덕분에 1.35배 빨리 먹고 ⑤ 유전자를 섞고 복제해 쓰므로 적응이 1.4배 빠릅니다. 대신 유지비 +0.014, 62°C 이상에서 추가 열 스트레스, 수평 유전자 전달 0.15배입니다.','Eukaryotes ① unlock multicellularity (prokaryotes cap at 0.35), ② can be large cells (prokaryotes lose out beyond 2 µm), ③ can engulf prey (prokaryotes attack × 0.35 and succeed × 0.3), ④ feed 1.35× faster with mitochondria when aerobic, ⑤ adapt 1.4× faster by shuffling and duplicating genes. In return they pay +0.014 upkeep, take extra heat stress above 62°C and do horizontal gene transfer at 0.15×.'),
  T('시뮬레이션 중에 원핵에서 진핵으로 바뀌는 일은 매우 드뭅니다. 지구에서도 세균이 다른 세균을 받아들여 미토콘드리아로 삼은 사건은 단 한 번뿐이었습니다. 막을 구부리는 세포 골격, 공생, 유전자 이동 같은 드문 단계 8개가 차례로 이루어져야 하고, 산소가 있으면 서른 배쯤 빨라집니다. 성공하면 되돌아가지 않습니다.','During the run, turning from prokaryote to eukaryote is very rare. On Earth one microbe taking in another and keeping it as a mitochondrion happened only once. Eight rare steps, such as a skeleton that bends the membrane, the partnership itself and gene transfer, must happen one after another, about thirty times faster with oxygen. Once done it never reverts.')],
 f:[T('단계 하나의 확률 = 0.033 × 단계(백만 년) × (0.03 + pO₂/(pO₂ + 0.0015)), 8번','Chance of one step = 0.033 × step (Myr) × (0.03 + pO₂/(pO₂ + 0.0015)), 8 needed'),T('항상성 = 진핵 0.12 + 0.25·다세포, 원핵 0.2','Homeostasis = eukaryote 0.12 + 0.25·m, prokaryote 0.2')]},
'g.multicell':{v:[0,0.3,0.6,1],c:GEN,r:['gro07','kno11','pay09'],
 e:[T('다세포성 m(원핵형은 0.35까지)은 큰 몸의 필요조건이고(부족분이 비용·스트레스), 진핵형이면 항상성 0.12 + 0.25m으로 스트레스를 줄입니다. 키(빛 경쟁) = (log₁₀크기 + 5)/5.5 × m^0.7, 바이오매스 상한 +1.5m, 신경은 m까지만, 공격력 × (1 + 0.3m). 유지비 0.012m. 몸이 0.03 mm보다 작으면 세포가 일을 나눠 맡을 자리가 없어 m이 낮게 작동합니다.','Multicellularity m (≤ 0.35 for prokaryotes) is required by large bodies (shortfall costs upkeep and stress) and, in eukaryotes, gives 0.12 + 0.25m homeostasis against stress. Height for light competition = (log₁₀size + 5)/5.5 × m^0.7, biomass cap +1.5m, neural capped at m, attack × (1 + 0.3m). Upkeep 0.012m. Bodies under 0.03 mm have no room for cells to divide the work, so m works at a lower level.'),
  T('세포가 뭉친 덩어리는 쉽게 생기지만, 세포마다 다른 일을 맡는 몸은 지구에서 여섯 갈래뿐이고 진핵세포가 나온 뒤로도 약 10억 년이 걸렸습니다. 그래서 시뮬레이션에서는 붙고 신호하고 유전자를 켜고 끄는 혁신이 차례로 쌓여야 m이 0.4를 넘습니다(바닷말 28번, 동물 48번, 육상 식물 53번).','Clumps of cells form easily, but bodies whose cells do different jobs arose in only six lineages on Earth and took about a billion years after the first eukaryotes. So in the simulation innovations for sticking together, signalling and switching genes on and off must add up before m can exceed 0.4 (28 for seaweeds, 48 for animals, 53 for land plants).')],
 f:[T('키 = clamp((log₁₀크기+5)/5.5, 0, 1.25) × m^0.7 × (1 + 0.35·순환계)','Height = clamp((log₁₀size+5)/5.5, 0, 1.25) × m^0.7 × (1 + 0.35·circulation)'),T('혁신이 하나 이루어질 확률 = 0.0345 × 단계(백만 년)','Chance of one innovation = 0.0345 × step (Myr)')]},
'g.skeleton':{v:[0,1,2,3],c:GEN.concat(['pDef']),r:['por07','pay09'],
 e:[T('육지 중력 스트레스 = max(0, (log₁₀(크기 × g) + 2.2)/3 − 골격 − 0.25) × 1.6이고, 골격 값은 없음 0, 정수압 0.22, 외골격 0.5, 내골격 0.9입니다. 바다에서는 중력 부담이 없습니다.','Land gravity stress = max(0, (log₁₀(size × g) + 2.2)/3 − skeleton − 0.25) × 1.6 with skeleton values none 0, hydrostatic 0.22, exoskeleton 0.5, endoskeleton 0.9. There is no gravity load at sea.'),
  T('외골격은 작은 몸에 방어 +0.25를 주지만 몸이 클수록 짐이 됩니다. 3 cm부터 부담이 조금씩 붙고 2 m를 넘으면 급격히 커지며, 방어 효과도 0.1까지 줄어듭니다. 내골격은 몸이 클수록 빨리 달아나고 세게 사냥하게 해 줍니다(30 cm에서 방어 +0.35 × 운동성, 공격 1.2배). 식물은 이 한계가 없고, 관다발 벽에 쌓인 목질이 뼈 노릇을 합니다. 시뮬레이션에서는 동물의 설계도가 갖춰진 직후 짧은 기간에 골격의 모든 형태가 쏟아져 나옵니다(캄브리아 폭발). 유지비는 0 / 0.008 / 0.024 / 0.02입니다.','An exoskeleton gives small bodies +0.25 defence but becomes a burden with size: the load grows slowly from 3 cm, steeply beyond 2 m, and the defence shrinks to 0.1. An inner skeleton lets larger bodies flee faster and hunt harder (at 30 cm, defence +0.35 × motility and attack × 1.2). Plants are free of that limit, and the lignin in their vessel walls acts as bone. In a run, every kind of skeleton appears within a short time once the animal blueprint is in place (the Cambrian explosion). Upkeep 0 / 0.008 / 0.024 / 0.02.')],
 f:[T('외골격 부담 = 0.25 × max(0, log₁₀크기 + 1.5) + 1.2 × max(0, log₁₀크기 − 0.3)','Exoskeleton load = 0.25 × max(0, log₁₀size + 1.5) + 1.2 × max(0, log₁₀size − 0.3)')]},
'g.armor':{v:[0,0.3,0.6,1],c:GEN.concat(['pDef']),r:['ben02','por07'],
 e:[T('외피·껍질 a는 방어 +0.5a, 자외선 (1 − 0.4a)배로 들어가고 유지비 0.024a가 붙습니다. 방어는 포식자의 성공 확률 0.9/(1 + e^(−5(공격 + 0.5 − 방어)))를 낮춥니다. 두꺼운 껍질은 양분을 빨아들이는 겉면도 가려서, 단세포 생물은 흡수가 최대 45% 줄어듭니다. 그래서 잘 자라는 종과 잘 막는 종이 함께 삽니다.','Armour a adds +0.5a defence and multiplies UV by (1 − 0.4a), at 0.024a upkeep. Defence lowers a predator’s success chance 0.9/(1 + e^(−5(attack + 0.5 − defence))). Thick shells also cover the surface that takes in nutrients, cutting uptake of single cells by up to 45%, so fast growers and well-defended species coexist.')],
 f:[T('방어 = 0.5·외피 + 외골격 0.25 + 0.6·독 + 0.45·위장(큰 몸) + 0.35·운동·감각 + 0.25·사회(다세포) + 0.15·휴면 + 0.3·신경','Defence = 0.5·armour + exo 0.25 + 0.6·toxin + 0.45·camo (large bodies) + 0.35·motility·sensing + 0.25·social (multicellular) + 0.15·dormancy + 0.3·neural')]},
'g.motility':{v:[0,0.3,0.6,1],c:GEN.concat(['pAtk','pDef']),r:['ben02','din07'],
 e:[T('운동성 M은 이동 확률 0.02 + 0.28M, 사냥 공격력 +0.6M, 방어 +0.35 × M × 감각으로 들어갑니다. 큰 몸의 산소 요구에 max(섭취 비중, M)이 반영되고, 계절 이동 효과 = 이동 성향 × M입니다. 유지비 0.028M.','Motility M sets move chance 0.02 + 0.28M, attack +0.6M and defence +0.35 × M × sensing. Oxygen demand of large bodies uses max(ingestion share, M), and seasonal migration works as migration × M. Upkeep 0.028M.')],
 f:[T('공격력 = 포식 × (0.45 + 0.6·운동 + 0.45·감각 + 0.8·신경) × (1 + 0.3·다세포) × (원핵 0.35)','Attack = pred × (0.45 + 0.6·motility + 0.45·sensing + 0.8·neural) × (1 + 0.3·multicell) × (prokaryote 0.35)')]},
'g.sensing':{v:[0,0.2,0.5,1],c:GEN.concat(['pAtk','pDef']),r:['nil94','rot05'],
 e:[T('감각 s가 0.25를 넘으면 움직일 때 주변 3곳을 살펴 더 나은 칸으로 갑니다(아니면 무작위 이동). 먹이 찾기 +0.2s, 사냥 공격력 +0.45s, 방어 +0.35 × 운동성 × s로 들어가고 유지비 0.02s가 붙습니다.','Above 0.25, sensing s lets a moving population check 3 neighbouring cells and pick the best (otherwise it moves randomly). It adds +0.2s foraging, +0.45s attack and +0.35 × motility × s defence, at 0.02s upkeep.')],
 f:[T('먹이 찾기 = 1 + 0.45·신경 + 0.2·감각 + 0.5·신경·사회','Foraging = 1 + 0.45·neural + 0.2·sensing + 0.5·neural·social')]},
'g.neural':{v:[0,0.3,0.6,1],c:GEN.concat(['pAtk','pTtol']),r:['rot05','her09','bro04'],
 e:[T('뉴런의 수는 몸 크기를 따릅니다. 1 mm 선충은 302개, 1 cm 꿀벌은 약 100만 개, 8 cm 생쥐는 약 7천만 개, 사람은 860억 개입니다. 그래서 신경 n은 0.25 + 0.235 × (log₁₀크기 + 3)과 다세포성 가운데 작은 쪽까지만 작동합니다. 0.85가 온전히 작동하려면 몸이 약 36 cm는 되어야 합니다.','Neuron number follows body size: 302 in a 1 mm nematode, about a million in a 1 cm honey bee, about 70 million in an 8 cm mouse and 86 billion in a human. So neural complexity n works only up to 0.25 + 0.235 × (log₁₀size + 3) or multicellularity, whichever is lower. A value of 0.85 needs a body of about 36 cm to work in full.'),
  T('신경은 가장 비싼 형질로 유지비 0.065·n^1.5가 들고, 뇌가 커지면 산소도 더 필요합니다. 대신 먹이 찾기 1 + 0.45n + 0.5n × 사회성, 온도 내성 +8n, 사냥 +0.8n, 방어 +0.3n을 주고, 모든 환경 스트레스를 (1 − 0.25n)배로 줄입니다. 문명 후보를 고를 때도 쓰입니다.','It is the most expensive trait at 0.065·n^1.5 upkeep, and a large brain needs more oxygen. It gives foraging 1 + 0.45n + 0.5n × social, +8n temperature tolerance, +0.8n attack and +0.3n defence, and scales all environmental stress by (1 − 0.25n). It also drives civilisation candidates.')],
 f:[T('작동하는 신경 = min(신경, 다세포, 0.25 + 0.235·(log₁₀크기 + 3))','Effective neural = min(neural, multicell, 0.25 + 0.235·(log₁₀size + 3))'),T('스트레스 합 × (1 − 0.25·신경) · 유지비 0.065·신경^1.5','Total stress × (1 − 0.25·neural) · upkeep 0.065·neural^1.5')]},
'g.thermo':{v:[0,1,2],c:GEN.concat(['pTtol']),r:['ben79','gra19','ara22','cla10','fal05'],
 e:[T('작은 몸은 부피에 비해 겉면이 넓어 열을 금세 잃습니다. 그래서 가장 작은 온혈동물도 뭍에서는 몇 cm이고, 열을 훨씬 빨리 빼앗는 물속에서는 수십 cm입니다. 이 시뮬에서 체온 조절은 뭍에서 5 mm부터 켜져 4 cm에서, 물속에서는 13 cm부터 켜져 1 m에서 온전히 작동합니다.','Small bodies have a large surface for their volume and lose heat quickly. Even the smallest warm-blooded animals are a few centimetres long on land and tens of centimetres in water, which carries heat away much faster. Here thermoregulation switches on from 5 mm and is full at 4 cm on land, and from 13 cm to 1 m in water.'),
  T('온도 내성 폭을 28 K 넓혀 주지만 유지비 0.2가 붙습니다. 온혈동물은 같은 무게의 변온동물보다 에너지를 몇 배에서 열 배 넘게 쓰기 때문입니다. 한 번에 먹을 수 있는 양의 여유도 30% 줄어듭니다. 쉬는 동안에도 산소를 많이 쓰므로 순환계가 있어야 하고, 산소가 0.05~0.1 bar보다 옅으면 살기 어렵습니다.','It widens temperature tolerance by 28 K at 0.2 upkeep, because warm-blooded animals use several to more than ten times the energy of cold-blooded ones of the same mass. The margin between what they can eat and what they need also shrinks by 30%. They use much oxygen even at rest, so they need a circulatory system and struggle where oxygen is thinner than about 0.05–0.1 bar.'),
  T('그 값은 추위에서 돌려받습니다. 변온동물은 추울수록 근육이 느려지지만 온혈동물은 그대로라, 주위가 5°C면 먹이를 1.5배 잘 찾고 1.4배 세게 공격하며 더 잘 달아납니다. 물범, 돌고래, 펭귄이 찬 바다에 많은 까닭입니다. 털이나 깃털, 네 칸 심장, 콧속의 열 교환 구조가 차례로 갖춰져야 나타납니다(혁신 63번). 지구에서는 약 2억 3천만 년 전의 일입니다.','The cold pays it back. Cold-blooded muscles slow down in the cold and warm-blooded ones do not, so at 5°C they find food 1.5× better, attack 1.4× harder and escape more easily. That is why seals, dolphins and penguins thrive in cold seas. Hair or feathers, a four-chambered heart and heat-saving passages in the nose must come together first (63 innovations). On Earth this happened about 230 million years ago.')],
 f:[T('유효 항온 = 값 × clamp((log₁₀크기 + 2.3)/0.9, 0, 1) (뭍), clamp((log₁₀크기 + 0.9)/0.9, 0, 1) (물)','Effective = value × clamp((log₁₀size + 2.3)/0.9, 0, 1) on land, clamp((log₁₀size + 0.9)/0.9, 0, 1) in water'),T('내성 +28 × 유효 항온 · 유지비 0.2 × 유효 항온','Tolerance +28 × effective · upkeep 0.2 × effective'),T('추위의 이점 c = 유효 항온 × clamp((30°C − 기온)/25, 0, 1.2) · 먹이 찾기 × (1 + 0.5c) · 공격 × (1 + 0.4c)','Edge in the cold c = effective × clamp((30°C − temperature)/25, 0, 1.2) · foraging × (1 + 0.5c) · attack × (1 + 0.4c)')]},
'g.symmetry':{v:[0,1,2],c:['verd','area','net','cost'],r:['fin04'],
 e:[T('체형은 모습과 분류 이름에만 반영되고, 생존·에너지 계산식에는 들어가지 않습니다. 그래서 표의 값이 바뀌지 않습니다. 유전 거리(새 종 판정)에는 다른 유전자처럼 포함됩니다.','Body plan only changes appearance and naming; it is not in any survival or energy formula, so the table does not change. It still counts in genetic distance (species splits) like any other gene.')],
 f:[T('유전 거리 = √(Σ(차이²)/유전자 수)','Genetic distance = √(Σ(difference²)/number of genes)')]},
'g.hue':{v:[0,120,240],c:['verd','area','net','cost'],r:['map05','ste09'],
 e:[T('체색은 지도와 그림의 색에만 쓰이고 생존 계산에는 들어가지 않습니다. 그래서 표의 값이 바뀌지 않습니다. 유전 거리에서는 가중치 0.3으로 계산됩니다. 독이 있으면 그림에서 경고색이, 위장하면 칙칙한 색이 됩니다.','Body colour only tints the map and drawings; survival does not use it, so the table does not change. It counts with weight 0.3 in genetic distance. Toxic organisms are drawn with warning colours, camouflaged ones duller.')],
 f:[T('유전 거리에서 체색 가중치 = 0.3','Hue weight in genetic distance = 0.3')]},
'g.repro':{v:[1,2,4,16,32,33],c:['verd','net','cost','pRep','pInf'],r:['ott09','spe15','lyn16'],
 e:[T('생식 방식은 여러 개를 함께 고를 수 있습니다. 분열: 0.1 mm 미만이면 번식 +0.1, 크면 −0.05. 출아: +0.04. 포자: 휴면 +0.2, 확산 +0.25, 육지에서 새끼 사망 0.7배. 체외수정: 확산 +0.1, 물(바다·해안)에서만 짝짓기. 체내수정: 새끼 사망 0.6배, 유지비 +0.01.','Several modes can be combined. Fission: +0.1 breeding below 0.1 mm, −0.05 above. Budding: +0.04. Spores: dormancy +0.2, dispersal +0.25, offspring loss on land × 0.7. External fertilisation: dispersal +0.1, mating only in water (sea or coast). Internal fertilisation: offspring loss × 0.6, upkeep +0.01.'),
  T('유성생식이 있으면 유지비 +0.012, 밀집할 때 질병 피해가 0.2배가 되고, 무성생식과 함께면 절반만 유성으로 번식합니다. 방식마다 유지비 +0.004가 붙습니다. 난자와 정자를 만드는 감수분열은 진핵세포만의 것이라, 원핵형에서는 단위생식과 수정이 작동하지 않습니다. 첫 진핵세포는 유성생식 능력을 갖고 태어납니다.','Having sex adds +0.012 upkeep and cuts crowding disease to 0.2×; combined with an asexual mode, half of the births are sexual. Each mode adds +0.004 upkeep. Meiosis, which makes eggs and sperm, belongs to eukaryotes alone, so parthenogenesis and fertilisation do nothing in prokaryotes. The first eukaryote is born able to reproduce sexually.')],
 f:[T('번식 확률 = 0.1 + 0.32·성장 + 0.14·log₁₀(자손)/4 + 분열·출아·원핵 보정','Breeding = 0.1 + 0.32·growth + 0.14·log₁₀(offspring)/4 + fission/budding/prokaryote terms')]},
'g.fecund':{v:[1,10,100,1000,10000],c:['verd','net','pRep','pInf'],r:['smi74','rez02'],
 e:[T('한 번에 낳는 자손 수 F는 번식 확률에 +0.14 × log₁₀F/4를 더하지만, 새끼 사망 확률 0.32 × log₁₀F/4 × (1 − 양육) × (체내수정이면 0.6)도 함께 올립니다. 많이 낳을수록 번식은 잦고 대부분이 죽는 r 전략이 됩니다.','Offspring per brood F adds +0.14 × log₁₀F/4 to breeding chance but also raises offspring loss 0.32 × log₁₀F/4 × (1 − parental care) × (0.6 with internal fertilisation): the r strategy of breeding often and losing most young.')],
 f:[T('새끼 사망 = 0.32·log₁₀F/4·(1−양육)·(체내 0.6)','Offspring loss = 0.32·log₁₀F/4·(1−care)·(internal 0.6)')]},
'g.parental':{v:[0,0.3,0.6,1],c:['verd','net','cost','pInf'],r:['smi74','rez02'],
 e:[T('양육 투자 P는 새끼 사망을 (1 − P)배로 줄이고, 자손에게 주는 몫을 바이오매스의 0.4 + 0.15P로 늘립니다. 유지비 0.02P가 붙습니다.','Parental care P multiplies offspring loss by (1 − P) and raises the share of biomass given to each offspring to 0.4 + 0.15P, at 0.02P upkeep.')],
 f:[T('자손 몫 = 0.4 + 0.15·양육','Offspring share = 0.4 + 0.15·care')]},
'g.maturity':{v:[0,0.25,0.5,0.75,1],c:['verd','net','pGen','pSig'],r:['rez02','lyn16'],
 e:[T('성숙 속도 m은 세대 길이에 10^(1 − 2m)을 곱합니다(m = 0이면 10배, 1이면 0.1배). 세대가 짧으면 한 단계에 더 많은 세대가 지나 돌연변이 폭 σ가 커집니다(log₁₀(단계당 세대 + 1)/9에 비례). 유지비는 없습니다.','Maturity speed m multiplies generation time by 10^(1 − 2m) (10× at 0, 0.1× at 1). Shorter generations pack more generations into each step, enlarging the mutation step σ (∝ log₁₀(generations per step + 1)/9). No upkeep.')],
 f:['genY = 0.008 yr × (size/1µm)^0.5 × 10^(1−2m)']},
'g.mutrate':{v:[1e-11,1e-9,1e-8,1e-7,1e-6],c:['verd','via','pSig'],r:['lyn16','ott09'],
 e:[T('돌연변이율 μ는 돌연변이 폭 σ = 0.036 × √(μ/10⁻⁸) × clamp(log₁₀(단계당 세대 + 1)/9, 0.15, 1.3) × 진화 배율(진핵생물은 1.4배, 최대 0.6)을 정합니다. 너무 높으면 오류 문턱(아이겐) 부담 0.03 × max(0, log₁₀(μ/10⁻⁷)) + 0.18 × max(0, log₁₀(μ/10⁻⁶))가 스트레스에 바로 더해집니다.','Mutation rate μ sets the mutation step σ = 0.036 × √(μ/10⁻⁸) × clamp(log₁₀(generations per step + 1)/9, 0.15, 1.3) × evolution speed (1.4× in eukaryotes, max 0.6). Too high, an error-threshold (Eigen) load 0.03 × max(0, log₁₀(μ/10⁻⁷)) + 0.18 × max(0, log₁₀(μ/10⁻⁶)) is added straight to stress.')],
 f:['σ = 0.036·√(μ/10⁻⁸)·clamp(log₁₀(gens+1)/9, 0.15, 1.3)·evo',T('오류 부담 = 0.03·max(0, log₁₀(μ/10⁻⁷)) + 0.18·max(0, log₁₀(μ/10⁻⁶))','Error load = 0.03·max(0, log₁₀(μ/10⁻⁷)) + 0.18·max(0, log₁₀(μ/10⁻⁶))')]},
'g.dispersal':{v:[0,0.3,0.6,1],c:['verd','net','cost','pDisp'],r:['ron07'],
 e:[T('확산 d(포자 +0.25, 체외수정 +0.1, 최대 1.3)는 새끼가 태어날 때 반올림(3d × 난수 + 0 또는 1)칸 떨어진 곳에 놓이게 합니다. 멀리 퍼질수록 새 서식지를 빨리 찾지만, 맞지 않는 곳에 떨어질 위험도 커집니다. 유지비 0.008d.','Dispersal d (+0.25 spores, +0.1 external fertilisation, max 1.3) places each newborn round(3d × random + 0 or 1) cells away. Wider spread finds new habitat faster but also lands more young in unsuitable places. Upkeep 0.008d.')],
 f:[T('거리 = round(3·d·난수 + {0,1})칸','Distance = round(3·d·random + {0,1}) cells')]},
'g.aggress':{v:[0,0.3,0.6,1],c:['verd','net','cost','pAtk'],r:['ben02','bro06','cyr93'],
 e:[T('포식성 a × 섭취 비중 = 포식 성향이고, 0.08 이상이면 다른 개체군을 잡아먹습니다. 한 단계 동안 보통 여덟 번, 몸이 클수록 더 자주, 더 넓은 곳에서 먹이를 만납니다. 자기 몸길이의 약 10분의 1인 먹이를 가장 잘 잡고, 드문 먹이는 찾기 어렵습니다. 삼키는 사냥은 진핵세포의 몫이라 세균은 성공률이 0.3배입니다.','Predation a × ingestion share is the hunting drive; above 0.08 a population eats others. In one step it meets prey about eight times, more often and over a wider area for larger bodies. It does best on prey about a tenth of its own length, and rare prey is hard to find. Engulfing is a eukaryotic skill, so bacteria succeed only 0.3× as often.'),
  T('먹힐 수 있는 양은 먹이가 그 단계에 새로 자란 양을 넘지 못합니다. 풀에서는 절반 남짓, 나무에서는 잎과 열매뿐이라 15%쯤입니다. 고기는 80%, 조류는 70%, 섬유질이 많은 육상 식물은 35~50%를 소화합니다. 이빨이 사냥에 맞춰질수록(a가 0.6을 넘으면) 풀은 먹지 못합니다. 시작 전에는 먹이가 없으므로 표에는 공격력만 바뀝니다.','What is eaten can never exceed what the prey grew in that step: a little over half of grass, but only about 15% of a tree, its leaves and fruit. Predators digest 80% of meat, 70% of algae and 35–50% of fibrous land plants. Teeth shaped for hunting (a above 0.6) cannot handle grass. Before the run there is no prey, so the table only shows attack changing.')],
 f:[T('성공 = 0.9/(1 + e^(−5·(공격·(1+무리) + 0.5 − 방어))) × n²/(n²+1) × 먹이 찾기 × (원핵 0.3)','Success = 0.9/(1 + e^(−5·(attack·(1+pack) + 0.5 − defence))) × n²/(n²+1) × foraging × (prokaryote 0.3)')]},
'g.social':{v:[0,0.3,0.6,1],c:['verd','net','cost','pDef'],r:['now06','rot05'],
 e:[T('사회성 S는 방어 +0.25S(다세포일 때)와 먹이 찾기 +0.5 × 신경 × S를 주고, 0.4를 넘으면 무리 사냥(공격 × (1 + 0.6S), 자기보다 큰 먹이 허용)을 합니다. 유지비 0.008S.','Sociality S adds +0.25S defence (in multicellular life) and +0.5 × neural × S foraging; above 0.4 it enables pack hunting (attack × (1 + 0.6S), larger prey allowed). Upkeep 0.008S.')],
 f:[T('무리 = 사회성 > 0.4이면 0.6·사회성','Pack = 0.6·social if social > 0.4')]},
'g.toxin':{v:[0,0.3,0.6,1],c:['verd','net','cost','pDef'],r:['map05'],
 e:[T('독 t는 방어 +0.6t를 주고, 잡아먹히면 포식자가 빼앗은 양 × 0.5t만큼 손해를 봅니다. 유지비 0.022t에 더해, 단세포 생물은 독을 만드느라 흡수가 최대 30% 줄어듭니다.','Toxin t adds +0.6t defence, and a predator that eats it loses 0.5t × the amount taken. Upkeep is 0.022t, and in single cells making toxin also cuts uptake by up to 30%.')],
 f:[T('포식자 순이득 = 빼앗은 양 × (소화율(0.35~0.8)·에너지 배율 − 0.5·독)','Predator net gain = taken × (digestibility (0.35–0.8)·energy factor − 0.5·toxin)')]},
'g.camo':{v:[0,0.3,0.6,1],c:['verd','net','cost','pDef'],r:['ste09'],
 e:[T('위장 c는 방어 +0.45c를 주고 유지비 0.012c가 붙습니다. 눈으로 사냥하는 상대에게만 통하므로 몸이 0.05 mm부터 효과가 켜져 1 mm에서 온전해집니다. 독(0.6)보다 효과는 작지만 싸서, 포식자가 많은 환경에서 유리합니다.','Camouflage c adds +0.45c defence at 0.012c upkeep. It works only against hunters that use eyes, so it switches on from 0.05 mm and is full at 1 mm: weaker than toxin (0.6) but cheaper, useful where predators abound.')],
 f:['def += 0.45·camo·clamp((log₁₀size + 4.3)/1.3, 0, 1)']},
'g.symbio':{v:[0,0.3,0.6,1],c:['verd','net','cost'],r:['mor07','lan10'],
 e:[T('공생 성향 y가 0.05를 넘으면, 같은 칸의 6개체 안에 영양 방식이 크게 다른 이웃(광합성·섭취 비중 차이 합 > 0.8)이 있을 때 수입이 (1 + 0.3y)배가 됩니다. 시작 전에는 이웃이 없어 표에는 비용만 보입니다.','Above 0.05, symbiosis y multiplies income by (1 + 0.3y) when one of the first 6 neighbours in the cell has a very different diet (photosynthesis + ingestion share difference > 0.8). Before the run there are no neighbours, so the table shows only cost.')],
 f:[T('공생 배율 = 1 + 0.3·y (조건 충족 시)','Symbiosis factor = 1 + 0.3·y (when the condition holds)')]},
'g.nfix':{v:[0,0.3,0.6,1],c:['verd','net','cost'],r:['hof14','tyr99'],
 e:[T('질소 고정 n은 생산자 몫 n × (광합성 + 화학합성 비중)만큼 효과를 냅니다. 이 효소는 세균에게만 있어서 진핵생물은 공생 성향만큼만 얻습니다(콩과 식물의 뿌리혹세균처럼). 수입 × (1 + 0.3 × 고정량 × N₂/(N₂ + 0.05) × (1 − 0.7 × 호흡 효율 × (1 − 0.6 × 다세포)) × 바다 인 배율(최대 1.2)) — 산소가 효소를 망가뜨리고, 인이 부족하면 소용이 적습니다. 유지비 0.02n(N₂ 하나에 ATP 16개). 시작 전 진단에는 비용만 보입니다.','Nitrogen fixation n acts through the producer share n × (photo + chemo share). Only bacteria have the enzyme, so eukaryotes gain it only in proportion to their symbiosis trait (like root-nodule bacteria in legumes): income × (1 + 0.3 × fixation × N₂/(N₂ + 0.05) × (1 − 0.7 × O₂ efficiency × (1 − 0.6 × multicell)) × ocean P factor (max 1.2)). Oxygen poisons the enzyme and low phosphate limits it. Upkeep 0.02n (16 ATP per N₂). The pre-run check shows only the cost.')],
 f:[T('질소 배율 = 1 + 0.3·n·(wP+wC)·N₂/(N₂+0.05)·(1−0.7·o2a·(1−0.6·m))·min(1.2, 인 배율)','N factor = 1 + 0.3·n·(wP+wC)·N₂/(N₂+0.05)·(1−0.7·o2a·(1−0.6·m))·min(1.2, P factor)')]},
'g.dryTol':{v:[0,0.3,0.6,1],c:GEN,r:['alp06','ken97'],
 e:[T('육지 칸의 건조 스트레스 = 건조도 × 0.75 × (1 − 건조 내성)이고, 건조도 = (1 − (강수/증발산)/0.65) × (1 − 0.35 × 흙 습도)입니다. 실제 내성 = max(유전자, 0.6 × 휴면). 유지비 0.01 × 내성. 키 큰 식물은 물을 높이 끌어올려야 해서 부담이 최대 1.8배입니다. 해안에서만 사는 생물이면 표에 거의 변화가 없습니다.','Land dryness stress = dryness × 0.75 × (1 − drought tolerance), with dryness = (1 − (rain/evaporation)/0.65) × (1 − 0.35 × soil humidity). Effective tolerance = max(gene, 0.6 × dormancy). Tall plants must lift water high, so their load is up to 1.8×. Upkeep 0.01 × tolerance. Coast-only organisms see little change.')],
 f:[T('건조 스트레스 = 건조도 × 0.75 × (1 − max(내성, 0.6·휴면))','Dry stress = dryness × 0.75 × (1 − max(tol, 0.6·dormancy))')]},
'g.vasc':{v:[0,1,2],c:GEN,r:['mon13','ken97'],
 e:[T('순환·수송계 v(0 / 0.5 / 1)는 진핵형이고 다세포성이 0.3–0.7을 넘어가며 켜집니다. 산소 공급이 1 + 0.6v배가 되어 큰 몸의 산소 부족을 줄이고, 키(빛 경쟁)가 (1 + 0.35v)배가 됩니다. 순환계가 없으면 약 5 mm × √산소보다 큰 몸은 산소가 스미지 못해 부담이 늘지만, 혈관은 그 한계를 수천 배로 넓힙니다. 식물에서는 관다발 벽의 목질이 골격 노릇도 합니다. 유지비 0.016 × v × 다세포.','Circulation v (0 / 0.5 / 1) switches on for eukaryotes as multicellularity rises from 0.3 to 0.7. Oxygen delivery becomes 1 + 0.6v, easing shortage in big bodies, and height for light competition × (1 + 0.35v). Without it, bodies larger than about 5 mm × √oxygen cannot be reached by diffusion; vessels push that limit out thousands of times. In plants the lignin in vessel walls also serves as a skeleton. Upkeep 0.016 × v × multicell.')],
 f:[T('유효 순환 = v × 진핵 × clamp((다세포 − 0.3)/0.4, 0, 1)','Effective = v × eukaryote × clamp((multicell − 0.3)/0.4, 0, 1)')]},
'g.hgt':{v:[0,0.3,0.6,1],c:['verd','net','cost','pSig'],r:['och00'],
 e:[T('수평 유전자 전달 h(진핵형은 0.15배)는 돌연변이 폭을 (1 + 0.6h)배로 키우고, 번식할 때 확률 0.06h로 같은 칸 다른 종의 유전자 하나를 그대로 받아 옵니다. 유지비 0.006h.','Horizontal gene transfer h (× 0.15 in eukaryotes) enlarges the mutation step by (1 + 0.6h), and at each birth, with chance 0.06h, copies one gene from another species in the same cell. Upkeep 0.006h.')],
 f:['σ × (1 + 0.6·h_eff)']},
'g.migrate':{v:[0,0.3,0.6,1],c:GEN,r:['din07'],
 e:[T('계절 이동 효과 = 성향 × 운동성 × clamp((log₁₀크기 + 3)/2, 0, 1)이고, 온도 변동 폭을 (1 − 0.6 × 효과)배로 줄입니다(혹독한 철을 다른 곳에서 보냄). 움직이지 못하거나 1 mm보다 작으면 효과가 없습니다. 유지비 0.012 × 성향.','Migration effect = drive × motility × clamp((log₁₀size + 3)/2, 0, 1); it multiplies the temperature swing by (1 − 0.6 × effect) (spending the harsh season elsewhere). No effect without motility or below 1 mm. Upkeep 0.012 × drive.')],
 f:[T('변동 폭 × (1 − 0.6·이동)','Swing × (1 − 0.6·migration)')]},

/* ---- 시뮬레이션 ---- */
'sim.impact':{sim:'impact',v:[0,0.3,0.6,1,2,4],r:['sch10','kai17','bru17','neu01'],
 e:[T('값 λ는 공룡을 멸종시킨 것 같은 지름 10 km급 이상 소행성이 1억 년당 떨어지는 평균 횟수입니다(지금 지구 약 1). 작은 것일수록 훨씬 잦아서(N(>D) ∝ D^−2.35) 5 km 이상은 5.1배 많습니다. 달 크레이터 연대에 따라, 태어난 지 10억 년이 안 된 행성계에서는 최대 8배까지 잦습니다.','λ is the mean number of dinosaur-killer impacts (10 km or larger) per 100 Myr, about 1 on Earth today. Smaller ones are far more common (N(>D) ∝ D^−2.35), so 5 km or larger are 5.1 times as frequent. Following dated lunar craters, rates are up to 8 times higher in systems younger than 1 Gyr.'),
  T('피해는 크기만큼이나 떨어진 자리에 달렸습니다. 유기물과 황이 많은 바위에 떨어져야 그을음과 황산 안개가 햇빛을 오래 가립니다. 이 시뮬에서는 다섯 번에 한 번이 그런 자리입니다. 지름 10 km가 그런 곳에 떨어지면 동물 집단의 약 90%가, 다른 곳이면 15%쯤이 죽습니다.','Damage depends on where it lands as much as on size. Only rock rich in organic matter and sulfur produces the soot and sulfuric-acid haze that blocks sunlight for years; here one impact in five hits such a site. A 10 km asteroid kills about 90% of animal populations there, but only about 15% elsewhere.'),
  T('먼지와 그을음의 겨울은 약 15년으로 짧지만 육지가 최대 26°C까지 식습니다. 큰 동물이 가장 약하고, 씨앗·홀씨로 쉬는 식물, 찌꺼기를 먹는 생물, 깊은 물의 생물은 덜 죽으며, 세균은 거의 멀쩡합니다. 화석 기록에 남은 대멸종의 모습과 같습니다.','The winter of dust and soot lasts only about 15 years but cools land by up to 26°C. Large animals suffer most; plants that rest as seeds or spores, detritus feeders and deep-water life suffer less, and bacteria are nearly unharmed, as in the fossil record of mass extinctions.')],
 f:['P(step) = 1 − e^(−5.1·λ·f(t)·tick/10⁸)',T('f(t) = min(8, 1 + 15.4·e^(−6.93·(나이 − 1.07)))','f(t) = min(8, 1 + 15.4·e^(−6.93·(age − 1.07)))'),T('세기 = 0.985/(1 + (9/D′)^5), D′ = D × 1.25 (취약한 자리) 또는 0.6 · 살아남을 확률 = (1 − 세기)^약함, 약함 = 동물 1~1.6, 식물 0.55, 단세포 진핵 0.5, 세균 0.08','Severity = 0.985/(1 + (9/D′)^5), D′ = D × 1.25 (vulnerable site) or 0.6 · survival = (1 − severity)^frailty, frailty = animals 1–1.6, plants 0.55, single-celled eukaryotes 0.5, bacteria 0.08')]},
'sim.events':{sim:'events',v:[0,0.5,1,2,3],r:['rau82','geh03','pir14'],
 e:[T('자연 사건 빈도 배율 m은 소행성 충돌을 뺀 모든 자연 사건의 발생률에 곱해집니다. 1억 년당 기본 발생률은 실제 추정치에 맞췄습니다: 오존층을 부수는 감마선 폭발 0.1, 근접 초신성 0.15, 대규모 범람 현무암 0.4 × 화산 활동, 초거대 플레어 0.6 × 플레어 등입니다.','The natural-event multiplier m scales every natural event except impacts. Base rates per 100 Myr follow published estimates: ozone-destroying gamma-ray burst 0.1, nearby supernova 0.15, large flood basalt 0.4 × volcanism, superflare 0.6 × flare, and so on.'),
  T('효과가 지속되는 시간도 실제 규모입니다. 먼지 겨울 약 15년, 오존층 파괴 약 30년, 온난화와 바다 산성화 약 20만 년, 해양 무산소 약 60만 년입니다. 보통 한 단계(100만 년)보다 짧아서, 그 단계에 충격으로 많은 생물이 죽고 다음 단계에는 환경이 회복됩니다.','Durations are realistic too: impact winter about 15 years, ozone loss about 30 years, warming and acidification about 200,000 years, ocean anoxia about 600,000 years. Most are shorter than one step (1 Myr): they kill in a single shock, then the environment recovers.')],
 f:[T('P(사건, 단계) = 1 − e^(−발생률 × m × tick/10⁸)','P(event, step) = 1 − e^(−rate × m × tick/10⁸)'),T('충격 사망 확률 = (1 − 적합도) × (0.22 + 0.25 × 재난 세기)','Shock death chance = (1 − fitness) × (0.22 + 0.25 × disaster strength)')]},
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
  head=[T('10억 년 평균 충돌 (5 km 이상)','Impacts per Gyr (≥ 5 km)'),T('그중 10 km 이상','Of which ≥ 10 km'),T('10억 년간 10 km급이 한 번도 없을 확률','Chance of no 10 km impact in 1 Gyr')];
  rows=vals.map(v=>{const n10=v*10,n=n10*5.1;return [fx(n,1),fx(n10,1),fx(Math.exp(-n10)*100,n10>4?2:0)+'%'];});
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

/* ---------- 실제 관측과 비교 ---------- */
// 창을 열 때마다 엔진의 물리(phys.js)로 다시 계산한다. 끝의 숫자 1: 이 값에 맞춰 계수를 정한 항목, 0: 맞추지 않았는데 나온 값, 2: 발표된 항성 모형 공식
const OCB=[1,1,.75,.35,.3,.3,.42,.45,.45,.5,.6,.62,.66,.72,.75,.77,.76,.76,.77,.77,.78,.77,.8,.88,.95,.97,.98,.99,.9,.4,.05,0]; // 실제 지구의 위도별 바다 비율(북→남)
function checkRows(){
 const H=window.EVO_PHYS,C=t=>fx(t-273.15,0)+'°C',earth=o=>H.climate(Object.assign({S:1,P:1,pCO2:2.8e-4,pCH4:7e-7,cloud:.6,oc:OCB,ocean:.71,ecc:.0167,tilt:23.44,rot:24,g:1,R:1,Tstar:5772,Porb:8766},o));
 const sun=H.star(1,0),tr=H.star(0.0898,0.04),e=earth({}),d=earth({pCO2:5.6e-4,T:e.T});
 let lo=0,hi=0,t=e.T;for(let k=1;k<=16&&!lo;k++){const r=earth({S:1-k/100,T:t});t=r.T;if(r.ice>0.95)lo=k;}t=e.T;for(let k=1;k<=25&&!hi;k++){const r=earth({S:1+k/100,T:t});t=r.T;if(r.Ts>400)hi=k;}
 const mars=H.climate({S:.431,P:.00636,pCO2:.006,pCH4:0,cloud:.05,ocean:0,ecc:.093,tilt:25,rot:24.6,g:.378,R:.532,Tstar:5772,Porb:16488}),
  ven=H.climate({S:1.911,P:92,pCO2:88.8,pCH4:0,cloud:1,ocean:0,ecc:.007,tilt:3,rot:2802,g:.905,R:.95,Tstar:5772,Porb:5393}),
  tl=H.climate({S:900/1361,P:1,pCO2:4e-4,pCH4:0,cloud:.6,ocean:1,lock:1,rot:146.4,g:.93,R:.91,Tstar:2600,Porb:146.4});
 return [
  [T('태양의 지금 밝기','Sun’s luminosity today'),fx(H.starAt(sun,4.567).L,2)+' L☉','1.00 L☉',2],
  [T('태양이 태어났을 때 밝기','Sun’s luminosity at birth'),fx(H.starAt(sun,0.05).L,2)+' L☉',T('0.70~0.75 L☉ (항성 모형)','0.70–0.75 L☉ (solar models)'),2],
  [T('태양의 주계열 수명','Sun’s main-sequence life'),(EN?fx(sun.tau,1)+' Gyr':Math.round(sun.tau*10)+'억 년'),T('약 100억~110억 년','about 10–11 Gyr'),2],
  [T('트라피스트-1의 밝기','TRAPPIST-1 luminosity'),H.starAt(tr,7.6).L.toFixed(5)+' L☉','0.00055 L☉',1],
  [T('지구 평균 기온 (산업화 전)','Earth’s mean temperature (pre-industrial)'),C(e.Ts),T('약 14°C','about 14°C'),1],
  [T('지구 반사율','Earth’s albedo'),fx(e.A,2),'0.29',1],
  [T('지구 적도 / 북극 기온','Earth’s equator / Arctic'),C(e.T[16])+' / '+C(e.T[0]),T('약 27°C / −15°C','about 27°C / −15°C'),1],
  [T('남극점 기온 (얼음 고원 위)','South Pole temperature (on the ice plateau)'),C(e.T[31]-H.iceSheet(1300,1,1,90)),T('약 −50°C','about −50°C'),1],
  [T('CO₂가 2배일 때 온난화','Warming for doubled CO₂'),'+'+fx(d.Ts-e.Ts,1)+'°C',T('+2.6~3.9°C (Sherwood 외 2020)','+2.6–3.9°C (Sherwood et al. 2020)'),1],
  [T('눈덩이 지구가 되는 문턱','Snowball Earth threshold'),T('햇빛 −','light −')+lo+'%',T('−6~9% (3차원 기후 모형)','−6–9% (3-D climate models)'),1],
  [T('폭주 온실이 되는 문턱','Runaway greenhouse threshold'),T('햇빛 +','light +')+hi+'%',T('약 +10% (3차원 기후 모형)','about +10% (3-D climate models)'),1],
  [T('화성 평균 기온','Mars mean temperature'),C(mars.Ts),T('약 −63°C','about −63°C'),0],
  [T('금성 표면 기온','Venus surface temperature'),C(ven.Ts),'464°C',1],
  [T('트라피스트-1e 바다 행성 (낮 중심 / 밤 중심)','TRAPPIST-1e ocean world (substellar / antistellar)'),C(tl.T[0])+' / '+C(tl.T[31]),T('약 19°C / −78°C (3차원 모형 4개 평균)','about 19°C / −78°C (mean of four 3-D models)'),1]];}
function openCheck(){
 const hist={n:12,rows:[
  [T('대산화 사건 (산소가 대기에 쌓임)','Great Oxidation (oxygen builds up in the air)'),T('11억~22억 년 뒤 (12번 중 12번, 가운데 값 17억 년)','1.1–2.2 Gyr in (12 of 12, median 1.7)'),T('약 16억~18억 년 뒤 (24억~22억 년 전)','about 1.6–1.8 Gyr in (2.4–2.2 Gyr ago)')],
  [T('진핵세포','Eukaryotes'),T('13억~32억 년 뒤 (12번 중 11번, 가운데 값 20억 년)','1.3–3.2 Gyr in (11 of 12, median 2.0)'),T('늦어도 약 24억 년 뒤 (화석 기준)','by about 2.4 Gyr in (fossils)')],
  [T('다세포 생물','Multicellular life'),T('24억~42억 년 뒤 (12번 중 10번, 가운데 값 29억 년)','2.4–4.2 Gyr in (10 of 12, median 2.9)'),T('약 24억~29억 년 뒤 (조류), 34억 년 뒤 (동물)','about 2.4–2.9 Gyr in (algae), 3.4 Gyr in (animals)')],
  [T('지능','Intelligence'),T('36억~46억 년 뒤 (12번 중 6번, 가운데 값 42억 년)','3.6–4.6 Gyr in (6 of 12, median 4.2)'),T('약 40억 년 뒤 (지금)','about 4.0 Gyr in (now)')],
  [T('산소의 두 번째 도약 (0.1 bar를 넘음)','Second rise of oxygen (above 0.1 bar)'),T('18억~37억 년 뒤 (12번 중 12번, 가운데 값 26억 년)','1.8–3.7 Gyr in (12 of 12, median 2.6)'),T('약 32억~36억 년 뒤','about 3.2–3.6 Gyr in')],
  [T('40억 년 뒤 평균 기온','Mean temperature 4.0 Gyr in'),T('13~20°C (가운데 값 16°C)','13–20°C (median 16°C)'),T('약 14°C','about 14°C')],
  [T('40억 년 뒤 CO₂','CO₂ 4.0 Gyr in'),T('208~457 ppm (가운데 값 374)','208–457 ppm (median 374)'),'280 ppm'],
  [T('40억 년 뒤 산소','Oxygen 4.0 Gyr in'),T('0.04~0.29 bar (가운데 값 0.20)','0.04–0.29 bar (median 0.20)'),'0.21 bar'],
  [T('산소를 잃거나 생명이 끝나는 때','Oxygen lost, or life ends'),T('45억 년 뒤 ~ 51억 년 넘게 (가운데 값 48억 년)','from 4.5 to beyond 5.1 Gyr in (median 4.8)'),T('약 51억 년 뒤로 예측 (Ozaki·Reinhard 2021)','predicted about 5.1 Gyr in (Ozaki & Reinhard 2021)')]]};
 const tb=(h,rows)=>`<div class="lI_w"><table class="lI_t lI_chk"><thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><th>${esc(r[0])}</th>${r.slice(1).map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 let rows=[];try{rows=checkRows().map(r=>[r[0],r[1],r[2],[T('예측','predicted'),T('맞춤','fitted'),T('논문 식','published formula')][r[3]]]);}catch(e){}
 U.openSheet(`<div class="dectag">${T('정확도','Accuracy')}</div><h2 class="np">${T('실제 관측과 비교','Compared with reality')}</h2><div class="lI">
 <p>${T('이 시뮬레이션의 물리 식에 실제 천체를 넣고 지금 막 계산한 값입니다. ‘맞춤’은 그 관측값에 맞춰 계수를 정한 항목이고, ‘예측’은 맞추지 않았는데 나온 값, ‘논문 식’은 발표된 항성 모형 공식을 그대로 쓴 값입니다.','These values were computed just now by feeding real worlds into this simulation’s physics. “Fitted” rows were used to set coefficients; “predicted” rows came out without being tuned; “published formula” rows use a published stellar-model formula as is.')}</p>
 ${tb([T('항목','Item'),T('이 시뮬','This sim'),T('실제 값','Reality'),T('구분','Type')],rows)}
 <h4>${T('지구의 역사와 비교','Compared with Earth’s history')}</h4>
 <p>${T(`‘태양형 별 + 원시 지구형 행성’을 시드만 바꿔 ${hist.n}번, 51억 년까지 돌려 본 결과입니다. 시간은 생명이 시작된 뒤(약 40억 년 전 기준)입니다. 매번 다르게 흘러가므로 범위로 적었습니다. 계수를 맞출 때 쓰지 않은 시드이고, 초반 2억 년 안에 전멸한 판은 뺐습니다. 오늘의 산소는 크기를 맞춘 값입니다.`,`Results of ${hist.n} runs of “Sun-like star + early Earth” to 5.1 Gyr, changing only the seed. Times count from the start of life (about 4 billion years ago on Earth). Every run differs, so ranges are shown. These seeds were not used for tuning; runs that died out within the first 0.2 Gyr are left out. The size of today’s oxygen is fitted.`)}</p>
 ${tb([T('사건','Event'),T('이 시뮬','This sim'),T('실제 지구','Real Earth')],hist.rows)}
 <h4>${T('아직 단순한 부분','What is still simplified')}</h4>
 <p>${T('점 하나는 생물 하나가 아니라 개체군이고, 유전자는 44개 형질로 줄였습니다. 대륙은 지도 위에서 움직이지 않고, 판의 순환이 풍화에 주는 영향만 계산합니다. 바람과 해류는 위도별 열 흐름으로만 다루며 구름양은 직접 정합니다. 산소와 탄소의 흐름은 지금 지구의 실측 유량을 기준으로 했지만, 옛 지구의 값은 과학자들 사이에서도 불확실합니다.','Each dot is a population, not one organism, and genomes are reduced to 44 traits. Continents do not move on the map; only the effect of plate cycles on weathering is computed. Winds and currents are treated only as heat flow between latitudes, and cloud cover is set by you. Oxygen and carbon fluxes are anchored to measured modern values, but their ancient values are uncertain even among scientists.')}</p>
 <h4>${T('관련 논문','Related papers')}</h4>${paperHTML(['hur00','hex22','she20','thai','cok22','kt18','alc19','len16','hol06','lyo14'])}</div>`);
}
function scanCheck(){for(const [id,cls] of [['climNote',''],['radN','']]){const p=document.getElementById(id);if(!p||(p.nextElementSibling&&p.nextElementSibling.classList.contains('lChk')))continue;
 const b=document.createElement('button');b.type='button';b.className='btn lChk';b.textContent=T('실제 관측과 비교 보기','Compare with reality');b.onclick=openCheck;p.after(b);}}

/* ---------- i 버튼 붙이기 ---------- */
function keyOfRow(row){const id=row.id||'';let m;
 if((m=id.match(/^p_(star|planet|sim)_(\w+)$/)))return m[1]+'.'+m[2];
 if((m=id.match(/^g_(\w+)$/)))return 'g.'+m[1];return null;}
function scan(){scanQ=0;scanCheck();const C=document.getElementById('ctrls');if(!C)return;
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
.lChk{margin:8px 0;font-size:13px}.lI_chk td{white-space:normal;min-width:88px}.lI_chk tbody th{white-space:normal;min-width:104px}
.lI_p{margin:0;padding-left:20px;font-size:12.5px;line-height:1.55;color:#aab7c2}.lI_p li{margin:0 0 6px}.lI_p a{color:#9fd8f7}
`;document.head.appendChild(st);
window.EVO_INFO={D,P,openInfo};
})();
