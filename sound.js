// Every sound effect is built from oscillators and noise while you play. Nothing here is a recording.
let ac,out,fx,world,wet,eng,mus={n:0,t:0};
const ENGINE={// cylinders, idle and redline rpm, how rough, how bright, loudness
  pebble:[3,950,6400,.35,1.1,.8],breadbox:[4,700,4300,.75,.55,1.05],marlow:[4,820,6200,.3,.9,.85],dray:[8,650,5200,.7,.65,1.1],bulwark:[8,620,5000,.65,.6,1.15],fennec:[6,900,7200,.3,1.15,1],vesper:[8,760,7000,.45,1,1.1],aurelio:[12,950,8600,.2,1.45,1.1]};
const HORN={pebble:[523,659],breadbox:[311,392],marlow:[415,523],dray:[277,349],bulwark:[262,330],fennec:[440,554],vesper:[392,494],aurelio:[466,587]};
const GEARS=[0,.17,.34,.53,.76,1.3];
const gain=(v,to)=>{const g=ac.createGain();g.gain.value=v;if(to)g.connect(to);return g};
const filt=(ty,f,q,to)=>{const b=ac.createBiquadFilter();b.type=ty;b.frequency.value=f;b.Q.value=q;if(to)b.connect(to);return b};
const osc=(ty,f,to)=>{const o=ac.createOscillator();o.type=ty;o.frequency.value=f;o.connect(to);o.start();return o};
const loopNoise=(to,rate=1)=>{const s=ac.createBufferSource();s.buffer=ac.nb;s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(0,random());return s};
const to=(p,v,k=.06)=>p.setTargetAtTime(v,ac.currentTime,k);

function audio(ctx){
  if(ac&&!ctx)return ac.resume?.();try{ac=ctx||new(window.AudioContext||webkitAudioContext)()}catch{return}
  out=gain(S.vol);const cp=ac.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=5;out.connect(cp).connect(ac.destination);
  fx=gain(S.fx,out);world=filt('lowpass',18000,.3,fx); // the world gets muffled when you sit in a closed car
  const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1;ac.nb=n;
  // street echo, made from fading noise
  const ir=ac.createBuffer(2,ac.sampleRate*1.3|0,ac.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);let l=0;for(let i=0;i<q.length;i++){const t=i/q.length;l+=((random()*2-1)-l)*(.55-.4*t);q[i]=l*(1-t)**3.2}}
  const cv2=ac.createConvolver();cv2.buffer=ir;wet=gain(1,cv2);const wg=gain(.5,world);cv2.connect(wg);

  // your engine: uneven firing pulses, an exhaust drive stage and intake noise
  const E=eng={g:gain(0,fx),rpm:900,gear:0,cut:0,id:''};E.lp=filt('lowpass',900,.8,E.g);const ws=ac.createWaveShaper(),cu=new Float32Array(512);for(let i=0;i<512;i++){const x=i/256-1;cu[i]=Math.tanh(x*2.6)}ws.curve=cu;ws.connect(E.lp);E.body=filt('peaking',130,1.1,ws);E.body.gain.value=7;E.pre=gain(.5,E.body);E.o=osc('sawtooth',30,E.pre);E.sub=gain(.25,E.g);E.so=osc('sine',45,E.sub);
  E.ng=gain(0,E.g);E.nf=filt('bandpass',420,1.2,E.ng);loopNoise(E.nf,.7);E.whine=gain(0,E.g);E.wo=osc('triangle',400,E.whine);
  // tyres, wind and road
  E.sk=gain(0,fx);const s1=filt('bandpass',1150,7,E.sk),s2=filt('bandpass',1720,9,E.sk);E.s1=s1;E.s2=s2;loopNoise(s1);loopNoise(s2,.8);E.wind=gain(0,fx);loopNoise(filt('bandpass',620,.6,E.wind),.6);E.road=gain(0,fx);loopNoise(filt('lowpass',170,.8,E.road),.5);
  E.horn=gain(0,fx);const hl=filt('lowpass',2600,1,E.horn);E.h1=osc('sawtooth',400,hl);E.h2=osc('sawtooth',500,hl);
  // surroundings
  E.city=gain(0,world);loopNoise(filt('lowpass',210,.4,E.city),.35);E.sea=gain(0,world);E.sf=filt('lowpass',700,.3,E.sea);loopNoise(E.sf,.55);E.water=gain(0,world);loopNoise(filt('highpass',2200,.4,E.water));
  const voice=()=>{const p=ac.createStereoPanner(),g=gain(0,p);p.connect(world);g.connect(gain(.35,wet));return{p,g}};
  E.cops=[0,1,2].map(i=>{const v=voice(),l=filt('bandpass',1050,.7,v.g);v.o=osc('sawtooth',700,l);v.o2=osc('square',702,gain(.4,l));v.ph=i*1.7;return v});
  E.cars=[0,1,2].map(()=>{const v=voice(),l=v.l=filt('lowpass',420,.8,v.g);v.o=osc('sawtooth',60,l);loopNoise(gain(.9,l),.6);return v});
  E.alarm=voice();E.alarm.o=osc('square',900,filt('lowpass',2600,1,E.alarm.g));
  // helicopter blades, the Petrel's lift rings, and fire
  E.hel=gain(0,fx);const hc=gain(.5,E.hel);E.hm=gain(.5,hc.gain);E.hl=osc('sawtooth',11.5,E.hm);loopNoise(filt('lowpass',420,1,hc),.6);osc('sine',52,gain(.6,hc));E.hov=gain(0,fx);const hf=filt('lowpass',1300,1,E.hov);E.v1=osc('triangle',110,hf);E.v2=osc('sawtooth',221,gain(.16,hf));E.v3=osc('sine',660,gain(.1,hf));loopNoise(filt('bandpass',900,.7,gain(.25,hf)),.8);E.burn=gain(0,fx);loopNoise(filt('lowpass',620,.6,E.burn),.5);
  Radio.init(ac,out);MyMusic.attach()}

// one-shot building blocks; q = {g, pan, wet}
function ping(ty,f,t,l,v,q,f2){const o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.setValueAtTime(max(20,f),t);if(f2)o.frequency.exponentialRampToValueAtTime(max(20,f2),t+l);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0005,t+l);o.connect(g).connect(q);o.start(t);o.stop(t+l+.02)}
function puffN(t,l,v,f,ty,q,Q=.8,f2){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=ac.nb;b.type=ty;b.Q.value=Q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+l);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+l);s.connect(b).connect(g).connect(q);s.start(t,random()*1.4);s.stop(t+l+.02)}
// struck metal: a handful of clashing partials
const clang=(t,f,l,v,q)=>[1,1.47,2.09,2.56,3.39,4.6].forEach((k,i)=>ping(i%2?'triangle':'sine',f*k*(1+random()*.03),t,l*(1-i*.12),v/(1+i*.7),q));
const hear=(x,z,ref=14)=>{const dx=x-eye[0],dz=z-eye[2],d=hypot(dx,dz)||.01;return{d,g:1/(1+(d/ref)**2),pan:clamp((-dx*cos(camYaw)+dz*sin(camYaw))/max(d,3),-1,1)*.85}};
function sfx(k,v=.5,pos){if(!ac)return;const t=ac.currentTime+.005,f=SFX[k];if(!f)return;let q=fx,amt=.12;
  if(pos){const p=hear(pos.x,pos.z,18);if(p.g<.015)return;const pn=ac.createStereoPanner();pn.pan.value=p.pan;pn.connect(world);q=pn;v*=p.g;amt=.3}
  const m=gain(LOUD[k]||2,q);if(['crash','clank','shutter','horn','glass','gull'].includes(k))m.connect(gain(amt,wet));f(t,v,m)}
// levels matched by measuring each effect
const LOUD={click:4.5,lift:7,set:4.5,miss:5,snap:3.2,shift:2.4,pop:3.4,crash:2.3,door:2.2,start:1.8,clank:2.1,step:3,grass:3,up:3.4,horn:2.6,cash:1.7,win:1.8,bust:1.5,gull:1.3,phone:2.4,boom:1.7,rocket:2,spotted:2,mumble:2.2};
const SFX={
  // lock picking
  click:(t,v,q)=>{puffN(t,.018,v,3800,'bandpass',q,2);ping('triangle',2100,t,.03,v*.25,q)},
  lift:(t,v,q)=>{puffN(t,.03,v*.5,5200,'bandpass',q,4)},
  set:(t,v,q)=>{puffN(t,.02,v*.9,4300,'bandpass',q,2);clang(t,1500+v*900,.16,v*.2,q);puffN(t+.035,.05,v*.3,700,'bandpass',q,2)},
  miss:(t,v,q)=>{puffN(t,.05,v*.7,900,'bandpass',q,2);ping('square',150,t,.09,v*.2,q,90);for(let i=0;i<3;i++)puffN(t+.03+i*.025,.015,v*.35,3000-i*500,'bandpass',q,3)},
  snap:(t,v,q)=>{puffN(t,.03,v,5200,'highpass',q);clang(t,2700,.32,v*.3,q);ping('triangle',2100,t+.02,.2,v*.25,q,500);clang(t+.24,3300,.1,v*.1,q)},
  // cars
  start:(t,v,q)=>{for(let i=0;i<7;i++){puffN(t+i*.085,.06,v*.5,340+i%2*90,'bandpass',q,1.6);ping('sawtooth',74+i%2*18,t+i*.085,.07,v*.22,q)}puffN(t+.62,.5,v*.7,500,'lowpass',q,1,160);ping('sawtooth',52,t+.62,.6,v*.4,q,105)},
  door:(t,v,q)=>{puffN(t,.02,v*.6,2600,'bandpass',q,2);puffN(t+.05,.16,v*1.2,260,'lowpass',q,1.5);ping('sine',95,t+.05,.16,v*.8,q,55);puffN(t+.06,.03,v*.5,1700,'bandpass',q,2)},
  shift:(t,v,q)=>{puffN(t,.03,v*.5,1500,'bandpass',q,2);puffN(t+.02,.11,v*.4,3200,'highpass',q)},
  pop:(t,v,q)=>{for(let i=0;i<2+random()*3;i++)puffN(t+i*.06+random()*.03,.05,v*(.5+random()*.5),420,'lowpass',q,2)},
  crash:(t,v,q)=>{ping('sine',110,t,.3,v*1.1,q,32);puffN(t,.09,v*1.1,1400,'lowpass',q);puffN(t,.5,v*.7,520,'bandpass',q,.7,180);clang(t+.01,240+random()*160,.55,v*.32,q);for(let i=0;i<4+v*7;i++)puffN(t+.03+random()*.28,.03+random()*.05,v*.35,1200+random()*3000,'bandpass',q,3);if(v>.42)SFX.glass(t+.04,v*.8,q)},
  glass:(t,v,q)=>{puffN(t,.12,v*.5,5200,'highpass',q);for(let i=0;i<16;i++)ping('sine',2600+random()*5200,t+random()**2*.6,.05+random()*.12,v*.1,q)},
  clank:(t,v,q)=>{clang(t,360+random()*140,.7,v*.42,q);puffN(t,.05,v*.7,1700,'bandpass',q);clang(t+.22+random()*.1,520,.3,v*.14,q)},
  shutter:(t,v,q)=>{for(let i=0;i<13;i++){puffN(t+i*.06,.05,v*(.45+random()*.3),650+random()*500,'bandpass',q,1.6);if(i%3===0)clang(t+i*.06,300+random()*80,.1,v*.08,q)}puffN(t+.8,.16,v,190,'lowpass',q,2);clang(t+.8,230,.35,v*.2,q)},
  horn:(t,v,q)=>{for(const f of[392,494])ping('sawtooth',f,t,.42,v*.22,q)},
  // people and street
  step:(t,v,q)=>{puffN(t,.035,v*.8,900+random()*500,'bandpass',q,1.1);ping('sine',120,t,.05,v*.5,q,60);puffN(t+.045,.03,v*.3,2400,'bandpass',q)},
  grass:(t,v,q)=>{puffN(t,.09,v*.6,2600+random()*800,'bandpass',q,.6);ping('sine',90,t,.05,v*.3,q,50)},
  gasp:(t,v,q)=>{const f=330+random()*260,o=ac.createOscillator(),g=ac.createGain(),a=filt('bandpass',900,3,g),b=filt('bandpass',1500+random()*600,4,g);o.type='sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*1.5,t+.07);o.frequency.linearRampToValueAtTime(f*.85,t+.36);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*.9,t+.04);g.gain.exponentialRampToValueAtTime(.0005,t+.4);o.connect(a);o.connect(b);g.connect(q);o.start(t);o.stop(t+.42)},
  boom:(t,v,q)=>{ping('sine',95,t,1.1,v*1.3,q,24);puffN(t,1.7,v*1.2,900,'lowpass',q,.7,70);puffN(t,.25,v,2600,'lowpass',q);for(let i=0;i<9;i++)puffN(t+.15+random()*.9,.12,v*.3,400+random()*1200,'bandpass',q,2)},
  rocket:(t,v,q)=>{puffN(t,1.5,v*.9,500,'bandpass',q,.9,2600);puffN(t,.12,v,1600,'lowpass',q);ping('sawtooth',140,t,1.3,v*.12,q,420)},
  spotted:(t,v,q)=>{for(let i=0;i<3;i++){ping('square',880,t+i*.16,.1,v*.18,q);ping('square',1108,t+i*.16+.05,.08,v*.14,q)}ping('sine',70,t,.6,v*.7,q,40)},
  phone:(t,v,q)=>{for(const o of[0,.42])for(let i=0;i<8;i++)ping('square',i%2?1180:940,t+o+i*.042,.05,v*.13,q);puffN(t,.8,v*.1,150,'lowpass',q,3)},
  mumble:(t,v,q)=>{const f=128+random()*46,g=filt('bandpass',[620,840,1050,480][random()*4|0],3.5,q);ping('sawtooth',f,t,.065,v*.8,g,f*.9)},
  gull:(t,v,q)=>{for(let i=0;i<3+random()*3;i++){const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.27+random()*.05,f=1150+random()*250;o.type='triangle';o.frequency.setValueAtTime(f,s);o.frequency.linearRampToValueAtTime(f*1.45,s+.05);o.frequency.exponentialRampToValueAtTime(f*.75,s+.21);g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(v*.3,s+.04);g.gain.exponentialRampToValueAtTime(.0005,s+.23);o.connect(g).connect(q);o.start(s);o.stop(s+.25)}},
  // rewards and warnings
  cash:(t,v,q)=>{puffN(t,.05,v*.7,1900,'bandpass',q,2);clang(t+.05,2093,.7,v*.26,q);clang(t+.15,2637,.9,v*.24,q);for(let i=0;i<9;i++)ping('triangle',3200+random()*2200,t+.25+i*.05+random()*.02,.09,v*.12,q);puffN(t+.7,.12,v*.6,300,'lowpass',q,2)},
  win:(t,v,q)=>[440,554,659,880].forEach((f,i)=>{ping('triangle',f,t+i*.085,.4,v*.3,q);ping('sine',f*2,t+i*.085,.25,v*.1,q)}),
  up:(t,v,q)=>{puffN(t,.07,v*.35,1900,'bandpass',q,1.2);[620,930].forEach((f,i)=>{ping('square',f,t+.08+i*.1,.09,v*.14,q)});puffN(t+.3,.06,v*.3,2100,'bandpass',q,1.2)},
  bust:(t,v,q)=>{SFX.set(t,v,q);SFX.set(t+.16,v,q);[196,185,147,98].forEach((f,i)=>{ping('sawtooth',f,t+.35+i*.2,.5,v*.2,q);ping('sine',f/2,t+.35+i*.2,.6,v*.35,q)})}};

let stepN=0,ambT=2,nearT=0;
function sound(){
  if(!ac)return;const t=ac.currentTime,E=eng,c=P.car,on=(mode==='play'||mode==='pick'||mode==='fly')&&!MyMusic.picking,cab=S.fp&&c;
  to(out.gain,S.vol,.05);to(fx.gain,S.fx,.05);to(world.frequency,cab?1500:18000,.1);
  {const h=Heist.heli,p=petrel,lv=mode==='cut'||mode==='fly'||mode==='play',up=lv&&p.on&&p.seats&&['launch','fly','attack'].includes(Heist.stage);to(E.hel.gain,Bob.helis.length&&mode!=='paused'&&mode!=='menu'?1.0/(1+(Bob.near2/24)**2):h&&mode==='cut'?1.5/(1+(hypot(h.x-eye[0],h.y-eye[1],h.z-eye[2])/22)**2):0,.12);to(E.hov.gain,lv&&c&&c.d.legend&&c.dep>.05?.12*c.dep:lv&&mode==='cut'&&(Bank.inside()||Bob.stage==='launch')&&Heist.hide?.1:up?(Heist.rocket===null&&Heist.stage==='attack'&&Heist.t>10.6?.05:.13):0,.2);const s=mode==='fly'?(p.v||30)/33+(p.vy||0)*.012:c?.fly?.85+abs(c.vf||0)/90+(c.vy||0)*.014:1;to(E.v1.frequency,104*s,.1);to(E.v2.frequency,209*s,.1);to(E.v3.frequency,620*s,.1);to(E.burn.gain,lv&&p.burn?.5/(1+(hypot(p.x-eye[0],p.z-eye[2])/9)**2):0,.2)}
  // engine: pick a gear from speed, cut the power for a moment on each change
  const v=c?abs(c.vf||0):0;if(c){const k=ENGINE[c.d.legend?"aurelio":c.d.id]||ENGINE.marlow;if(E.id!==c.d.id){E.id=c.d.id;E.gear=0;E.rpm=k[1];const re=new Float32Array(33),im=new Float32Array(33);for(let i=1;i<33;i++){const fire=i%(k[0]/2)===0;im[i]=(fire?1:k[3]*(i%2?.5:.75))/i**.72}E.o.setPeriodicWave(ac.createPeriodicWave(re,im));const h=HORN[c.d.id]||HORN.marlow;E.h1.frequency.value=h[0];E.h2.frequency.value=h[1]}
    const f=v/c.d.top,g=E.gear;if(f>GEARS[g+1]&&g<4){E.gear++;E.cut=.13;sfx('shift',.14);if(c.thr>0&&k[0]>5&&random()<.6)sfx('pop',.2)}else if(g&&f<GEARS[g]*.82){E.gear--;E.cut=.06}
    const lo=GEARS[E.gear],hi=GEARS[E.gear+1],load=c.hp>0?abs(c.thr||0):0,aim=E.gear===0?lerp(k[1],k[2]*.9,min(1,f/hi)):lerp(k[2]*.48,k[2]*.95,clamp((f-lo*.82)/(hi-lo*.82),0,1)),rpm=c.hp>0?max(aim,load&&v<4?k[1]+k[2]*.22*load:0):0;
    E.rpm+=(rpm-E.rpm)*(E.cut>0?.35:.16);E.cut-=1/60;const r=max(200,E.rpm*(1+sin(t*31)*.006)),x=r/k[2],on2=on&&c.hp>0?1:0,ld=E.cut>0?.15:load;
    to(E.o.frequency,r/120*(k[0]>8?1.35:1),.03);to(E.so.frequency,r/120*2,.03);to(E.lp.frequency,(240+x*1500+ld*1300*x+ld*250)*k[4]*(cab?.6:1),.05);to(E.pre.gain,.32+ld*.5,.05);to(E.g.gain,(c.fly?.3:1)*on2*(.085+.06*x+.055*ld)*k[5]*(cab?.8:1),.05);to(E.sub.gain,.5+.4*ld,.08);to(E.ng.gain,.12+ld*x*.75,.05);to(E.nf.frequency,300+x*1300,.05);to(E.wo.frequency,260+r*.21,.04);to(E.whine.gain,(c.vf<-1?.16:c.d.value>4000?.03*x:.008),.08);
    const sl=on&&c.slip>3.2&&v>3||on&&c.brake&&v>11&&(c.thr<0||down('Space'))?1:0,am=sl?clamp((c.slip-2)*.045,.09,.34):0;to(E.sk.gain,am*1.5,.04);to(E.s1.frequency,900+min(500,v*14)+sin(t*23)*60,.03);to(E.s2.frequency,1500+min(700,v*16)+sin(t*17)*90,.03);
    to(E.wind.gain,on?(v/50)**2*.22*(cab?.5:1):0,.1);to(E.road.gain,on&&!c.fly?min(.32,v*.009)*(groundY(c.x,c.z)?1.5:1):0,.1);to(E.horn.gain,on&&(down('KeyH')||touch.horn)?.12:0,.015)}
  else{E.id='';for(const g of[E.g,E.sk,E.wind,E.road,E.horn])to(g.gain,0,.06)}
  // up to three sirens, each moving around you
  const cops=on&&heat>0?cars.filter(k=>k.kind==='cop'&&k.hp>0).map(k=>[ndist(k,P),k]).sort((a,b)=>a[0]-b[0]):[];
  E.cops.forEach((q,i)=>{const k=cops[i];if(!k){to(q.g.gain,0,.2);return}const a=hear(k[1].x,k[1].z,30),yelp=k[0]<38,ph=t*(yelp?2.9:.42)+q.ph,w=yelp?abs((ph%1)*2-1):.5+.5*sin(ph*6.283),vr=((k[1].vx-(c?c.vx:0))*(eye[0]-k[1].x)+(k[1].vz-(c?c.vz:0))*(eye[2]-k[1].z))/max(4,k[0]),dop=clamp(1+vr/340,.88,1.14),f=(620+w*760)*dop;to(q.o.frequency,f,.025);to(q.o2.frequency,f*1.004,.025);to(q.g.gain,a.g*(i?.10:.15),.08);to(q.p.pan,a.pan,.08)});
  // passing traffic
  const near=on?cars.filter(k=>(k.kind==='traffic'||k.kind==='cop')&&k.hp>0).map(k=>[hypot(k.x-eye[0],k.z-eye[2]),k]).sort((a,b)=>a[0]-b[0]):[];
  E.cars.forEach((q,i)=>{const k=near[i];if(!k||k[0]>60){to(q.g.gain,0,.15);return}const a=hear(k[1].x,k[1].z,8),s=hypot(k[1].vx,k[1].vz);to(q.o.frequency,38+s*3.4+(k[1].id*17),.08);to(q.l.frequency,260+s*42,.1);to(q.g.gain,a.g*(.10+min(.16,s*.009)),.08);to(q.p.pan,a.pan,.08)});
  // a parked car's alarm keeps going until it stops flashing
  const al=on&&cars.find(k=>k.alarm>0&&k.kind!=='player');if(al){const a=hear(al.x,al.z,26);to(E.alarm.g.gain,(t*3.2%1<.62?1:0)*a.g*.12,.008);to(E.alarm.o.frequency,t*1.6%1<.5?1040:780,.008);to(E.alarm.p.pan,a.pan)}else to(E.alarm.g.gain,0,.02);
  // sea at the edges, city hum in the middle
  const edge=min(P.x,P.z,SIZE-P.x,SIZE-P.z),sea=clamp(1-(edge+8)/95,0,1),live=mode!=='paused'&&!MyMusic.picking?1:0;to(E.sea.gain,live*sea*(.10+.05*sin(t*.55)),.3);to(E.sf.frequency,560+260*sin(t*.55),.3);to(E.city.gain,live*(.30-.14*sea),.3);
  let jet=0;for(const p of World.props)if(p.jet>0)jet=max(jet,hear(p.ox||p.x,p.oz||p.z,12).g);to(E.water.gain,on?jet*.2:0,.1);
  if(on&&t>ambT){ambT=t+3+random()*6;const a=random()*6.3,p={x:P.x+sin(a)*24,z:P.z+cos(a)*24};if(sea>.35&&!isSnow())sfx('gull',.55,p);else if(random()<.3)sfx('horn',.35,p)}
  // footsteps follow the legs
  const s=floor(P.walk/PI);if(s!==stepN){stepN=s;if(on&&!c&&P.sp>1){const k=blockAt(P.x,P.z),park=k>=0&&'PH'.includes(MAP[floor(k/N)][k%N])&&groundY(P.x,P.z)&&hypot(...[P.x,P.z].map(q=>max(0,abs((q%Q+Q)%Q-Q/2)-19)))<.1;sfx(park||isSnow()&&!World.zone&&!CITY.indoor.some(r=>P.x>r[0]&&P.x<r[2]&&P.z>r[1]&&P.z<r[3])?'grass':'step',P.sp>6.5?.34:.2)}}
  // people cry out when a car comes at them
  if(on&&t>nearT){const p=peds.find(p=>p.fear>2.4&&cars.some(k=>hypot(k.vx,k.vz)>7&&ndist(k,p)<5.5));if(p){nearT=t+.45+random()*.5;sfx('gasp',.5,p)}}

  // radio, your own music, or the game's score
  const lvl=S.rvol*(heat>0?.62:.72),tuned=c&&S.radio>0&&on;Radio.tick(S.radio,!!tuned&&S.radio<8,lvl);MyMusic.run(!!tuned&&S.radio===8,lvl);if(tuned&&(S.radio<8||MyMusic.list.length)){mus.t=t+.1;return}
  if(mus.t<t-.5)mus.t=t+.05;while(mus.t<t+.15){const i=mus.n++%32,s=mus.t,b=[41.2,41.2,49,36.7][i>>3],hot=on&&heat>0||Heist.tense&&mode==='cut',q=Radio.score;if(mode!=='paused'&&!MyMusic.picking){
    if(hot){if(i%2===0||i%8===5)ping('sawtooth',b*(i%8===5?2:1),s,.13,.15,q);if(i%4===0)ping('sine',130,s,.14,.4,q,42);if(i%8===4)puffN(s,.12,.2,1700,'highpass',q);puffN(s,.03,i%2?.05:.09,7000,'highpass',q);if(heat>2&&i%4===2)ping('square',b*[8,9.5,12,9.5][i>>2&3],s,.12,.05,q)}
    else{if(i%8===0)ping('triangle',b*2,s,.8,.12,q);if(i%8===3)ping('triangle',b*[6,7.1,8,9][i>>3],s,.5,.035,q);if(i%4===2)puffN(s,.03,.03,6000,'highpass',q)}}mus.t+=hot?.105:.16}}

// ---------- your own songs ----------
// Files stay on this device: they are kept in this browser's storage and played from there.
const MyMusic={list:[],i:0,el:null,g:null,picking:false,url:null,cur:null,bad:0,
  db(){return this._db||(this._db=new Promise((y,n)=>{try{const r=indexedDB.open('tumbler-bay-music',1);r.onupgradeneeded=()=>r.result.createObjectStore('tracks',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)}catch(e){n(e)}}))},
  async req(m,f){const d=await this.db();return new Promise((y,n)=>{const tx=d.transaction('tracks',m),r=f(tx.objectStore('tracks'));tx.oncomplete=()=>y(r.result);tx.onerror=tx.onabort=()=>n(tx.error)})},
  async load(){try{const a=await this.req('readonly',s=>s.getAll());this.list=[...a,...this.list]}catch{}this.changed?.()},
  attach(){if(!this.el){const e=this.el=new Audio();e.preload='auto';e.onended=()=>this.next();e.onplaying=()=>this.bad=0;e.onerror=()=>{if(!this.cur)return;toast(`Could not play ${this.cur.name}. Try an MP3, WAV or OGG file.`,'bad');this.fail=true;if(++this.bad<this.list.length)this.next()}}
    if(ac.createMediaElementSource&&!this.g){this.g=gain(0,out);ac.createMediaElementSource(this.el).connect(this.g)}},
  async add(files){let n=0,kept=true;for(const f of files){if(!/^audio\//.test(f.type)&&!/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(f.name))continue;const t={name:f.name.replace(/\.[^.]+$/,'').slice(0,80),blob:f};try{t.id=await this.req('readwrite',s=>s.add({name:t.name,blob:f}))}catch{kept=false}this.list.push(t);n++}
    if(n){if(this.list.length===n)this.i=0;this.fail=false;S.radio=8;save();toast(n===1?`Added ${this.list.at(-1).name}`:`Added ${n} songs`,'good');if(!kept)toast('Added, but this browser would not store it. You will need to add it again next time.')}else if(files.length)toast('That is not a music file. Try an MP3.','bad');this.changed?.()},
  async remove(k){const t=this.list[k];this.list.splice(k,1);if(t===this.cur){this.el?.pause();this.cur=null}if(k<this.i)this.i--;this.i=this.list.length?this.i%this.list.length:0;this.changed?.();if(t?.id!=null)try{await this.req('readwrite',s=>s.delete(t.id))}catch{}},
  next(d=1){if(!this.list.length)return;this.i=(this.i+d+this.list.length)%this.list.length;this.fail=false;if(this.list.length===1&&this.el)this.el.currentTime=0;this.cur=this.list.length===1?this.cur:null;this.changed?.()},
  pick(i){this.i=i;this.cur=null;this.fail=false;this.changed?.()},
  run(want,vol){const e=this.el;if(!e||!this.g)return;to(this.g.gain,want?vol*.8:0,.1);const t=this.list[this.i];if(!want||!t){if(!e.paused)e.pause();return}
    if(this.cur!==t){this.cur=t;if(this.url)URL.revokeObjectURL(this.url);this.url=URL.createObjectURL(t.blob);e.src=this.url}if(e.paused&&!this.fail&&!this.busy){this.busy=true;e.play().catch(()=>{}).finally(()=>this.busy=false)}},
  get title(){return this.list[this.i]?.name||'No songs yet'}};
