/* 소리: Web Audio로 실시간 합성 (외부 파일 없음) — 배경 음악은 행성의 상태(시대)에 따라 바뀌고, 사건마다 효과음이 난다 */
window.SND=(()=>{
  let pref={on:true,music:0.5,sfx:0.7};
  try{const j=JSON.parse(localStorage.getItem('evoSnd')||'null');if(j)pref=Object.assign(pref,j);}catch(e){}
  const save=()=>{try{localStorage.setItem('evoSnd',JSON.stringify(pref));}catch(e){}};
  let ac=null,master,musicBus,sfxBus,verbIn,noiseBuf,started=false,mood='home',nextChord=0,chordIdx=0,voices=[],twT=0,lastSfx={},sfxCount=0,sfxWin=0,sea=null,duck=1;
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
    // 잔향: 지수 감쇠 노이즈 임펄스 (물속 같은 긴 꼬리)
    const verb=ac.createConvolver(),len=ac.sampleRate*4,ib=ac.createBuffer(2,len,ac.sampleRate);
    for(let c=0;c<2;c++){const d=ib.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);}
    verb.buffer=ib;verbIn=ac.createGain();verbIn.gain.value=0.85;verbIn.connect(verb);verb.connect(master);
    noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const nd=noiseBuf.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    return true;
  }
  function unlock(){if(!init())return;if(ac.state==='suspended')ac.resume();if(!started){started=true;startSea();nextChord=ac.currentTime+0.2;}}
  // 바다 물결: 저역 통과 노이즈의 음량이 천천히 밀려왔다 빠진다
  function startSea(){const n=ac.createBufferSource();n.buffer=noiseBuf;n.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=500;f.Q.value=0.5;
    const g=ac.createGain();g.gain.value=0.02;const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=0.09;lg.gain.value=0.012;lfo.connect(lg);lg.connect(g.gain);
    n.connect(f);f.connect(g);g.connect(musicBus);g.connect(verbIn);n.start();lfo.start();sea={f,g,lg};}
  // 상태별 화성(MIDI 음) · 지속 시간 · 반짝이는 음 · 물결(차단 주파수, 음량) · 밝기 · 반짝임 음색
  const MOODS={
    home:{ch:[[38,45,52,57,64],[34,41,50,53,62],[36,43,52,55,60],[33,40,48,55,62]],dur:9,tw:[69,72,74,76,79,81],sea:[420,0.022],bright:1300,tt:'bub'},
    primordial:{ch:[[36,43,48,55],[34,41,46,53],[31,38,43,50],[33,40,45,52]],dur:11,tw:[60,63,65,67,70],sea:[320,0.03],bright:700,tt:'bub'},
    oxygen:{ch:[[38,45,50,57,62],[36,43,48,55,62],[41,48,53,57,64],[43,50,55,59,62]],dur:9,tw:[74,76,78,81,83,86],sea:[600,0.022],bright:1500,tt:'bub'},
    complex:{ch:[[36,43,52,55,59],[33,40,48,52,55],[41,48,52,57,60],[43,50,55,59,62],[40,47,52,55,59]],dur:8,tw:[72,74,76,79,81,84],sea:[700,0.02],bright:1700,tt:'bell'},
    land:{ch:[[41,48,57,60,64],[38,45,53,57,62],[43,50,59,62,67],[36,43,52,55,60]],dur:8,tw:[72,76,79,81,84,88],sea:[900,0.012],bright:2000,tt:'bell'},
    smart:{ch:[[40,47,52,56,59,64],[37,44,49,52,56,61],[45,52,57,61,64],[42,49,54,57,61,66]],dur:8,tw:[76,78,80,83,85,88],sea:[700,0.012],bright:2100,tt:'bell'},
    civ:{ch:[[43,50,55,59,62,67],[40,47,52,55,59,64],[36,43,48,52,55,60],[38,45,50,54,57,62]],dur:7,tw:[74,79,81,83,86,91],sea:[800,0.008],bright:2400,tt:'bell'},
    ice:{ch:[[45,52,59,64,71],[43,50,57,62,69],[41,48,57,64,69]],dur:12,tw:[81,83,86,88,91,93],sea:[2500,0.012],bright:3200,tt:'ice'},
    hot:{ch:[[33,40,45,46],[31,38,43,44],[29,36,41,42]],dur:12,tw:[58,61,64],sea:[180,0.035],bright:500,tt:'bub'},
    crisis:{ch:[[33,40,45,48],[32,39,44,47],[29,36,41,44],[31,38,43,46]],dur:9,tw:[64,65,68,71],sea:[220,0.03],bright:650,tt:'bub'},
    void:{ch:[[24,31,36],[26,33,36]],dur:16,tw:[60,63],sea:[120,0.035],bright:380,tt:'bub'}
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
  // 반짝임: 물방울(음이 위로 휘는 짧은 사인) · 종 · 얼음(높은 FM 종)
  function twinkle(m,t0){const n=m.tw[(Math.random()*m.tw.length)|0],f=mtof(n);
    if(m.tt==='bub'){const o=ac.createOscillator();o.type='sine';o.frequency.setValueAtTime(f*0.7,t0);o.frequency.exponentialRampToValueAtTime(f,t0+0.09);
      const g=ac.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(0.028,t0+0.01);g.gain.exponentialRampToValueAtTime(0.0005,t0+0.5);
      o.connect(g);g.connect(musicBus);g.connect(verbIn);o.start(t0);o.stop(t0+0.55);return;}
    const c=ac.createOscillator(),md=ac.createOscillator(),mg=ac.createGain(),g=ac.createGain(),d=m.tt==='ice'?3:2.4;c.frequency.value=f;md.frequency.value=f*(m.tt==='ice'?4.2:2);
    mg.gain.setValueAtTime(f*(m.tt==='ice'?1.5:0.8),t0);mg.gain.exponentialRampToValueAtTime(1,t0+d);md.connect(mg);mg.connect(c.frequency);
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(0.022,t0+0.01);g.gain.exponentialRampToValueAtTime(0.0004,t0+d);
    c.connect(g);g.connect(musicBus);g.connect(verbIn);c.start(t0);md.start(t0);c.stop(t0+d+0.1);md.stop(t0+d+0.1);}
  function tick(){ // 매 프레임 호출
    if(!ac||!started||!pref.on||ac.state!=='running')return;
    const m=MOODS[mood]||MOODS.home,t=ac.currentTime;
    if(t>=nextChord-0.05){playChord(m,Math.max(t,nextChord));nextChord=Math.max(t,nextChord)+m.dur*0.62;}
    if(t>twT){if(Math.random()<0.7)twinkle(m,t+0.05);twT=t+1.2+Math.random()*2.6;}
    if(sea){sea.f.frequency.setTargetAtTime(m.sea[0],t,2);sea.g.gain.setTargetAtTime(m.sea[1],t,2);sea.lg.gain.setTargetAtTime(m.sea[1]*0.6,t,2);}
  }
  function setMood(k){if(k===mood||!MOODS[k])return;mood=k;if(ac&&started)nextChord=ac.currentTime+0.3;}
  // ---- 효과음 ----
  function env(g,t,a,peak,d){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);}
  function noise(t,dur,type,f0,f1,q,peak,a,wet){const n=ac.createBufferSource();n.buffer=noiseBuf;const f=ac.createBiquadFilter();f.type=type;f.Q.value=q;
    f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+a+dur);const g=ac.createGain();env(g,t,a,peak,dur);
    n.connect(f);f.connect(g);g.connect(sfxBus);if(wet)g.connect(verbIn);n.loop=true;n.start(t,Math.random());n.stop(t+a+dur+0.1);}
  function tone(t,type,f0,f1,dur,peak,a,wet){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+a+dur);
    const g=ac.createGain();env(g,t,a,peak,dur);o.connect(g);g.connect(sfxBus);if(wet)g.connect(verbIn);o.start(t);o.stop(t+a+dur+0.1);}
  function bell(t,f,peak,dur){const c=ac.createOscillator(),m=ac.createOscillator(),mg=ac.createGain(),g=ac.createGain();c.frequency.value=f;m.frequency.value=f*3.5;mg.gain.setValueAtTime(f*2.2,t);mg.gain.exponentialRampToValueAtTime(1,t+dur);
    m.connect(mg);mg.connect(c.frequency);c.connect(g);env(g,t,0.005,peak,dur);g.connect(sfxBus);g.connect(verbIn);c.start(t);m.start(t);c.stop(t+dur+0.1);m.stop(t+dur+0.1);}
  function bubbles(t,n,lo,hi,peak,spread){for(let i=0;i<n;i++){const tt=t+Math.random()*spread,f=lo+Math.random()*(hi-lo);tone(tt,'sine',f*0.6,f,0.12+Math.random()*0.1,peak,0.004,true);}}
  const FX={
    click:()=>{const t=ac.currentTime;tone(t,'sine',1700,1150,0.04,0.03,0.001,false);},
    // 생명 탄생: 물속에서 피어오르는 화음 + 거품
    life:()=>{const t=ac.currentTime;[48,55,60,64,67,72].forEach((n,i)=>tone(t+i*0.09,i<2?'sine':'triangle',mtof(n),mtof(n),3.6,0.05,1.2,true));bubbles(t+0.4,10,500,1400,0.035,2.2);},
    spec:()=>{const t=ac.currentTime,ns=[79,81,84,86,88,91];const f=mtof(ns[(Math.random()*ns.length)|0]);tone(t,'sine',f*0.75,f,0.18,0.03,0.005,true);},
    ext:()=>{const t=ac.currentTime;tone(t,'triangle',mtof(55+((Math.random()*5)|0)),mtof(43),0.9,0.035,0.01,true);},
    era:()=>{const t=ac.currentTime;[60,67,72,76,79].forEach((n,i)=>bell(t+i*0.11,mtof(n),0.05,2.6));},
    era2:()=>{const t=ac.currentTime;[67,72,76].forEach((n,i)=>bell(t+i*0.09,mtof(n),0.03,1.6));},
    impact:()=>{const t=ac.currentTime;noise(t,3.5,'lowpass',9000,70,0.5,0.5,0.008,true);tone(t,'sine',75,20,3,0.7,0.008,false);tone(t+0.04,'sawtooth',50,28,1.6,0.07,0.01,true);},
    rumble:()=>{const t=ac.currentTime;noise(t,4.5,'lowpass',260,60,0.7,0.32,1.2,true);tone(t,'sine',38,30,5,0.35,1.4,false);for(let i=0;i<6;i++)noise(t+0.6+Math.random()*3,0.25,'bandpass',300+Math.random()*500,120,2,0.12,0.01,true);},
    methane:()=>{const t=ac.currentTime;bubbles(t,26,180,700,0.06,2.4);noise(t,2.6,'bandpass',200,1200,1.4,0.12,0.8,true);},
    zap:()=>{const t=ac.currentTime;noise(t,2.2,'highpass',6000,900,0.8,0.22,0.003,true);tone(t,'sawtooth',1600,90,1.6,0.07,0.003,true);tone(t,'sine',2400,300,1.2,0.05,0.003,true);},
    warble:()=>{const t=ac.currentTime;const o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain();o.frequency.value=220;l.frequency.value=6;lg.gain.value=40;l.connect(lg);lg.connect(o.frequency);o.frequency.exponentialRampToValueAtTime(110,t+2.2);env(g,t,0.3,0.1,2.2);o.connect(g);g.connect(sfxBus);g.connect(verbIn);o.start(t);l.start(t);o.stop(t+2.7);l.stop(t+2.7);},
    freeze:()=>{const t=ac.currentTime;[96,91,88,84,79,76].forEach((n,i)=>bell(t+i*0.1,mtof(n),0.045,2.2));noise(t,1.8,'highpass',9000,3000,1,0.05,0.4,true);},
    dark:()=>{const t=ac.currentTime;tone(t,'sine',mtof(33),mtof(31),4,0.3,1,true);tone(t,'triangle',mtof(44),mtof(43),3.5,0.05,1,true);},
    sick:()=>{const t=ac.currentTime;[[57,58],[52,53]].forEach(([a,b],i)=>{tone(t+i*0.5,'triangle',mtof(a),mtof(a-2),1.4,0.05,0.05,true);tone(t+i*0.5,'triangle',mtof(b),mtof(b-2),1.4,0.04,0.05,true);});},
    good:()=>{const t=ac.currentTime;[72,76,79,84].forEach((n,i)=>bell(t+i*0.1,mtof(n),0.06,2));},
    grow:()=>{const t=ac.currentTime;[60,64,67,71,74,79].forEach((n,i)=>tone(t+i*0.07,'triangle',mtof(n),mtof(n),1.6,0.04,0.02,true));bubbles(t,6,700,1600,0.025,1);},
    tip:()=>{const t=ac.currentTime;bell(t,mtof(36),0.18,5);tone(t,'sine',mtof(24),mtof(24),5,0.25,0.01,true);tone(t+0.02,'sine',mtof(31),mtof(30.5),4,0.06,0.3,true);},
    mass:()=>{const t=ac.currentTime;tone(t,'sine',110,30,3.5,0.5,0.01,true);noise(t,3,'lowpass',2000,90,0.6,0.25,0.01,true);[57,53,50,45].forEach((n,i)=>tone(t+0.3+i*0.35,'triangle',mtof(n),mtof(n-1),1.6,0.05,0.05,true));},
    fade:()=>{const t=ac.currentTime;tone(t,'sine',mtof(36),mtof(24),7,0.3,1,true);tone(t,'triangle',mtof(43),mtof(31),6,0.05,1,true);},
    star:()=>{const t=ac.currentTime;[36,43,48,55,60,64,67].forEach((n,i)=>tone(t,i<2?'sine':'triangle',mtof(n),mtof(n),4.5,0.045,2.2,true));},
    ach:()=>{const t=ac.currentTime;[72,76,79,84,88].forEach((n,i)=>bell(t+i*0.075,mtof(n),0.07,1.8));},
    decide:()=>{const t=ac.currentTime;bell(t,mtof(69),0.09,1.8);bell(t+0.22,mtof(76),0.08,2);},
    civ:()=>{const t=ac.currentTime;bell(t,mtof(79),0.11,2.4);bell(t+0.18,mtof(86),0.08,2.2);},
    civbig:()=>{const t=ac.currentTime;[48,55,60,64,67,72,76,79].forEach((n,i)=>tone(t+i*0.05,i<2?'sine':'triangle',mtof(n),mtof(n),4,0.05,1.5,true));[84,88,91].forEach((n,i)=>bell(t+1.2+i*0.12,mtof(n),0.06,2.5));},
    collapse:()=>{const t=ac.currentTime;tone(t,'sine',120,45,0.5,0.45,0.003,true);noise(t,0.5,'lowpass',2500,200,0.8,0.22,0.003,true);tone(t+0.35,'triangle',mtof(52),mtof(40),2,0.06,0.02,true);},
    gene:()=>{const t=ac.currentTime;[84,88,91,96].forEach((n,i)=>tone(t+i*0.05,'sine',mtof(n),mtof(n),0.3,0.035,0.005,true));},
    fail:()=>{const t=ac.currentTime;tone(t,'square',220,110,0.25,0.04,0.005,false);}
  };
  function sfx(k,force){
    if(!ac||!pref.on||ac.state!=='running'||!FX[k])return;
    const now=performance.now();if(now-sfxWin>1000){sfxWin=now;sfxCount=0;}
    if(!force){const gap={spec:260,ext:320,click:30}[k]||400;if(now-(lastSfx[k]||0)<gap||sfxCount>=6)return;}
    lastSfx[k]=now;sfxCount++;try{FX[k]();}catch(e){}
  }
  // 엔진 사건 → 효과음
  const EVK={impact:'impact',basalt:'rumble',volcano:'rumble',methane:'methane',grb:'zap',supernova:'zap',flare:'zap',reversal:'warble',iceage:'freeze',cool:'freeze',anoxia:'dark',plague:'sick',
    bloom:'grow',boom:'grow',vent:'grow',comet:'good',mild:'good',ozone:'good',cambrian:'grow',oxygen:'good'};
  function ev(e){
    if(!e||e.key==='damgod')return; // 숲의 신은 전용 연출음(dam)이 따로 납니다
    if(e.ev&&EVK[e.ev])return sfx(EVK[e.ev],true);
    switch(e.kind){
      case 'tip':return sfx('tip',true);
      case 'good':return sfx('good');
      case 'ach':return sfx('ach');
      case 'star':return sfx('star');
      case 'birth':return sfx('life',true);
      case 'big':return sfx('civbig',true);
      case 'civ':return sfx('civ');
      case 'bad':return e.key==='mass'?sfx('mass',true):(e.civ?sfx('collapse'):null);
      case 'event':return /^\[/.test(e.text||'')?sfx('gene'):null;
    }
  }
  // 숲속의 담 이스터에그(5.5초): 라단조 오르골 아르페지오 + 패드 + 천천히 내려가는 선율의 짧은 창작 곡(애잔하게), 기억이 스치는 효과음. 원작 BGM은 쓰지 않습니다
  function dam(lines){
    if(!init())return;if(ac.state==='suspended')ac.resume();if(!pref.on)return;
    const t0=ac.currentTime+0.05,T=5.5;
    // 원래 배경 음악은 잠시 줄였다가 되돌립니다
    musicBus.gain.cancelScheduledValues(t0);musicBus.gain.setTargetAtTime(pref.music*0.5*0.08,t0,0.15);musicBus.gain.setTargetAtTime(pref.music*0.5,t0+T,0.6);
    const bus=ac.createGain();bus.gain.value=0.0001;bus.gain.exponentialRampToValueAtTime(Math.max(0.0002,pref.music*0.9),t0+0.4);bus.gain.setValueAtTime(Math.max(0.0002,pref.music*0.9),t0+T-0.6);bus.gain.exponentialRampToValueAtTime(0.0001,t0+T+0.9);bus.connect(master);
    const wet=ac.createGain();wet.gain.value=0.6;bus.connect(wet);wet.connect(verbIn);
    const box=(t,m,pk)=>{for(const [mul,typ,v,d] of [[1,'sine',1,1.6],[2,'triangle',0.18,0.7],[4.01,'sine',0.06,0.35]]){const o=ac.createOscillator(),g=ac.createGain();o.type=typ;o.frequency.value=mtof(m)*mul;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(pk*v,t+0.006);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+0.05);}};
    const pad=(t,ms,dur,pk)=>{for(const m of ms)for(const det of [-4,4]){const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.value=mtof(m);o.detune.value=det;f.type='lowpass';f.frequency.value=700;f.Q.value=0.3;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(pk,t+0.6);g.gain.setValueAtTime(pk,t+dur-0.3);g.gain.exponentialRampToValueAtTime(0.0001,t+dur+0.5);o.connect(f);f.connect(g);g.connect(bus);o.start(t);o.stop(t+dur+0.6);}};
    // 화성: Dm(add9) → B♭△7 → Gm6 → A7 → Dm(add9). 위에서 F5부터 한 음씩 내려와 F4에 닿는 탄식 같은 선율을 얹습니다
    const CH=[[0,1.4,[50,57,62,65],[62,65,69,64,65]],[1.4,1.4,[46,53,58,62],[58,62,65,69,65]],[2.8,0.9,[43,50,55,58],[55,58,64]],[3.7,0.6,[45,52,57,61],[61,64]],[4.3,1.2,[38,50,57,62,64],[69,65,62]]];
    for(const [st,du,pd,ar] of CH){pad(t0+st,pd,du,0.007);const step=st>=4.3?0.36:0.28;ar.forEach((m,i)=>{if(i*step<du+0.01)box(t0+st+i*step,m,0.032);});box(t0+st,pd[0]+12,0.026);}
    const mel=(t,m,d,pk)=>{for(const [mul,v] of [[1,1],[2,0.12]]){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=mtof(m)*mul;const vb=ac.createOscillator(),vg=ac.createGain();vb.frequency.value=5;vg.gain.value=mtof(m)*mul*0.004;vb.connect(vg);vg.connect(o.frequency);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(pk*v,t+0.12);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(bus);o.start(t);vb.start(t);o.stop(t+d+0.05);vb.stop(t+d+0.05);}};
    [[0.05,77,1.0],[0.75,76,0.9],[1.4,74,1.0],[2.1,72,0.9],[2.8,70,0.8],[3.35,69,0.6],[3.7,67,0.8],[4.3,65,1.9]].forEach(([at,m,d])=>mel(t0+at,m,d,0.05));
    // 효과음: 처음에 기억이 밀려드는 숨결(필터가 열리는 바람) + 낮은 심장 박동
    noise(t0,0.9,'bandpass',300,3200,1.2,0.05,0.25,true);
    tone(t0+0.05,'sine',70,48,0.25,0.22,0.004,false);tone(t0+0.38,'sine',66,46,0.3,0.16,0.004,false);
    // 대사가 떠오를 때마다 아주 작은 반짝임(펜타토닉 높은 음)
    const pent=[81,84,86,89,91,93]; // 라단조 5음음계(A C D F G)for(let i=0;i<(lines||0);i++){const at=0.15+i*(3.75/Math.max(1,lines-1));bell(t0+at,mtof(pent[(i*7)%pent.length]),0.012,1.6);}
    // 제목이 떠오를 때: 천천히 내려오는 단조 종소리 + 부드러운 부풀음
    [86,81,77,74].forEach((m,i)=>bell(t0+3.7+i*0.16,mtof(m),0.026,2.6));
    noise(t0+3.5,1.2,'lowpass',400,2400,0.4,0.03,0.8,true);
    // 끝: 바람이 잦아드는 소리
    noise(t0+4.9,1.0,'lowpass',2000,300,0.4,0.03,0.1,true);
  }
  function apply(){if(!ac)return;const t=ac.currentTime;master.gain.setTargetAtTime(pref.on?1:0,t,0.08);musicBus.gain.setTargetAtTime(pref.music*0.5,t,0.1);sfxBus.gain.setTargetAtTime(pref.sfx*0.6,t,0.1);}
  return{unlock,tick,sfx,ev,setMood,dam,_fx:FX,get ctx(){return ac;},get pref(){return pref;},get mood(){return mood;},set(k,v){pref[k]=v;save();apply();if(k==='on'&&v)unlock();}};
})();
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>SND.unlock(),{capture:true,passive:true}));
