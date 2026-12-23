// Car radio. Every station is composed live from seeded patterns: no recordings, all original.
const STATIONS=[
 {name:'Radio off',kind:'Just the engine',col:'#6a7a7c'},
 {name:'Dockside 88',vol:0.62,kind:'Hip hop',bpm:88,sw:.16,n:16,col:'#e8b21c'},
 {name:'Neon Tide',vol:1.35,kind:'Synthwave',bpm:106,sw:0,n:16,col:'#ff6fae'},
 {name:'Rust Belt Radio',vol:1.0,kind:'Rock',bpm:138,sw:0,n:16,col:'#ff5a40'},
 {name:'Blue Key Lounge',vol:1.35,kind:'Jazz',bpm:126,sw:0,n:12,col:'#6fa8ff'},
 {name:'Pulse 99',vol:1.25,kind:'House',bpm:124,sw:.04,n:16,col:'#4fe0cc'},
 {name:'Salt and Sun',vol:0.52,kind:'Reggae',bpm:78,sw:.1,n:16,col:'#8fd05a'},
 {name:'Quiet Harbour',vol:1.7,kind:'Piano',bpm:84,sw:0,n:12,col:'#efe0b8'},
 {name:'My music',kind:'Your own songs',col:'#ff9a4a'}];
const Radio={bus:null,step:0,t:0,on:0,
  init(ctx,dest){this.ctx=ctx;this.score=ctx.createGain();this.score.connect(dest);const b=this.bus=ctx.createGain();b.gain.value=0;const lo=ctx.createBiquadFilter();lo.type='highpass';lo.frequency.value=38;b.connect(lo).connect(dest);
    // short room echo
    const d=this.echo=ctx.createGain(),dl=ctx.createDelay(1),fb=ctx.createGain(),lp=ctx.createBiquadFilter();dl.delayTime.value=.31;fb.gain.value=.36;lp.type='lowpass';lp.frequency.value=2400;d.connect(dl).connect(lp).connect(fb).connect(dl);lp.connect(b);
    // guitar amp
    const g=this.amp=ctx.createGain(),ws=ctx.createWaveShaper(),cab=ctx.createBiquadFilter(),o=ctx.createGain(),c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;c[i]=Math.tanh(x*7)}ws.curve=c;cab.type='lowpass';cab.frequency.value=3000;o.gain.value=.17;g.connect(ws).connect(cab).connect(o).connect(b);
    const n=this.nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),q=n.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1},
  hz:m=>440*2**((m-69)/12),
  rnd(...a){let h=2166136261;for(const x of a)h=Math.imul(h^(x+77),16777619);h^=h>>>13;h=Math.imul(h,1274126177);return((h^h>>>16)>>>0)/4294967296},
  // one note: ty wave, m midi, l length, g level; fc/fe filter start/end, a attack, dt detune spread
  note(ty,m,t,l,g,o={}){const x=this.ctx,e=x.createGain(),a=o.a??.005,f=this.hz(m);e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(g,t+a);if(o.hold){e.gain.setValueAtTime(g,t+max(a,l*.75));e.gain.linearRampToValueAtTime(.0001,t+l)}else e.gain.exponentialRampToValueAtTime(.0006,t+max(l,a+.02));
    let head=e;if(o.fc){const q=x.createBiquadFilter();q.type='lowpass';q.Q.value=o.q??1;q.frequency.setValueAtTime(o.fc,t);if(o.fe)q.frequency.exponentialRampToValueAtTime(o.fe,t+l*.8);q.connect(e);head=q}
    for(const c of o.dt?[-o.dt,o.dt]:[0]){const w=x.createOscillator();w.type=ty;w.frequency.setValueAtTime(o.from?this.hz(o.from):f,t);if(o.from)w.frequency.exponentialRampToValueAtTime(f,t+.05);w.detune.value=c;if(o.vib){const v=x.createOscillator(),vg=x.createGain();v.frequency.value=5.4;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(o.vib,t+min(.3,l));v.connect(vg).connect(w.detune);v.start(t);v.stop(t+l+.05)}w.connect(head);w.start(t);w.stop(t+l+.05)}
    e.connect(o.to||this.bus);if(o.echo){const s=x.createGain();s.gain.value=o.echo;e.connect(s).connect(this.echo)}},
  hit(t,l,g,f,ty='highpass',q=.8){const x=this.ctx,s=x.createBufferSource(),k=x.createBiquadFilter(),e=x.createGain();s.buffer=this.nb;k.type=ty;k.frequency.value=f;k.Q.value=q;e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.0006,t+l);s.connect(k).connect(e).connect(this.bus);s.start(t,Math.random()*.7);s.stop(t+l+.02)},
  kick(t,g=.8,f=46,l=.28){const x=this.ctx,w=x.createOscillator(),e=x.createGain();w.frequency.setValueAtTime(150,t);w.frequency.exponentialRampToValueAtTime(f,t+.07);e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.0006,t+l);w.connect(e).connect(this.bus);w.start(t);w.stop(t+l+.02);this.hit(t,.012,g*.3,2500)},
  snare(t,g=.4,l=.17){this.hit(t,l,g,1500,'highpass');this.hit(t,l*.7,g*.6,900,'bandpass');this.note('triangle',54,t,.09,g*.6)},
  clap(t,g=.35){for(const d of[0,.012,.024])this.hit(t+d,.03,g*.7,1300,'bandpass',1.2);this.hit(t+.034,.16,g,1300,'bandpass',1.1)},
  hat(t,g=.12,l=.04){this.hit(t,l,g,7800)},
  keys(ms,t,l,g,echo=0){for(const m of ms){this.note('sine',m,t,l,g,{a:.004,echo});this.note('sine',m+12,t,l*.45,g*.28);this.note('triangle',m,t,l*.7,g*.25,{fc:1600})}},
  piano(m,t,l,g,echo=.2){this.note('triangle',m,t,l,g,{a:.003,fc:3200,fe:500,echo});this.note('sine',m,t,l*1.1,g*.7,{a:.003});this.note('sine',m+12,t,l*.5,g*.22);this.hit(t,.012,g*.1,2600,'bandpass')},
  // repeatable melody: the tune follows an A A B A shape and changes every 16 bars. Returns a scale step or null
  tune(id,bar,s,dens,range){const form=[0,0,1,0][(bar>>1)%4]+3*(bar>>4),k=(bar%2)*32+s,strong=s%4===0?.22:s%2===0?.05:-.12;if(this.rnd(id,form,k)>dens+strong)return null;let p=range*.5;for(let i=0;i<=k;i+=4)p+=(this.rnd(id,form,i,9)-.5)*range*.55;return floor(clamp(abs(p+(this.rnd(id,form,k,5)-.5)*3),0,range))},
  deg:(sc,root,i)=>root+sc[(i%sc.length+sc.length)%sc.length]+12*floor(i/sc.length),
  play(id,n,t){const S=STATIONS[id],N=S.n,s=n%N,bar=floor(n/N),beat=60/S.bpm,u=N===16?beat/4:beat/3,R=(...a)=>this.rnd(id,...a),part=(bar>>3)%4;if(s%2)t+=u*S.sw;this['s'+id](bar,s,t,u,part,R)},
  // 1 hip hop: dusty drums, electric piano, sub bass
  s1(b,s,t,u,p,R){const ch=[[57,60,64,67],[53,57,60,64],[50,57,60,65],[52,56,62,65]][b%4],rt=[33,29,38,28][b%4],brk=b%8===7&&s>11;if([0,7,10].includes(s)&&!brk||s===3&&b%2)this.kick(t,.85);if(s===4||s===12)this.snare(t,.36);if(s===15&&R(b)<.4)this.snare(t,.12,.08);if(s%2===0)this.hat(t,s%4===2?.12:.075);if(s===14&&b%2)this.hat(t,.1,.18);
    if([0,7,10].includes(s))this.note('sine',rt+(s===10&&b%2?12:0),t,u*(s===0?5:2.6),.42,{a:.01,hold:1});if(s===0||s===6&&p%2)this.keys(ch,t,u*(s?5:7),.055,.25);if(p>0){const m=this.tune(1,b,s,.26,7);if(m!=null)this.note('triangle',this.deg([0,3,5,7,10],69,m),t,u*2.2,.085,{fc:1900,echo:.5})}if(n8(b)&&s===0)this.note('sine',81,t,u*6,.04,{from:93,echo:.6})},
  // 2 synthwave: gated snare, pulsing bass, arpeggio and a wide lead
  s2(b,s,t,u,p,R){const q=(b>>1)%4,rt=[45,41,48,43][q],ch=[[57,60,64],[57,60,65],[55,60,64],[55,59,62]][q];if(s%4===0)this.kick(t,.75,48);if(s%8===4){this.snare(t,.4,.24);this.hit(t,.2,.14,700,'bandpass')}if(s%2===0)this.hat(t,s%4===2?.1:.05);
    if(s%2===0||s===15)this.note('sawtooth',rt-12+(s%8===6?12:0),t,u*1.7,.2,{fc:900,fe:170,q:5});if(s===0&&b%2===0)for(const m of ch)this.note('sawtooth',m,t,u*31,.032,{a:.35,hold:1,dt:9,fc:900+p*300});
    if(p!==0){const a=[0,1,2,1][s%4],m=ch[a]+12+(s%8>3?12:0);this.note('square',m,t,u*.9,.032,{fc:2400,echo:.4})}if(p>1){const m=this.tune(2,b,s,.16,8);if(m!=null)this.note('sawtooth',this.deg([0,2,3,5,7,8,10],69,m),t,u*3.6,.06,{a:.02,dt:7,fc:2600,vib:14,echo:.5})}},
  // 3 rock: live-feel kit, crunchy power chords, lead breaks
  s3(b,s,t,u,p,R){const rf=[[40,40,43,45],[40,40,38,43],[45,45,43,40],[36,36,38,38]][p],rt=rf[b%4],fill=b%8===7&&s>=8;if(b%8===0&&s===0)this.hit(t,1.3,.22,4200);if(fill){if(s%2===0)this.note('sine',57-(s-8),t,.2,.5,{from:69-(s-8)});this.snare(t,.18,.1)}else{if([0,6,8,11].includes(s))this.kick(t,.8,50,.2);if(s===4||s===12)this.snare(t,.5,.2);if(s%2===0)this.hat(t,s%4?.1:.15,p===2?.13:.05)}
    const hits=p===2?[0,8]:[0,3,6,8,10,14],i=hits.indexOf(s);if(i>=0){const l=u*((hits[i+1]??16)-s)*(p===2?1:.8);for(const k of[0,7,12])this.note('sawtooth',rt+k,t,l,.22,{hold:1,to:this.amp,dt:6})}if(s%2===0)this.note('sawtooth',rt-12,t,u*1.8,.2,{fc:620,fe:260});
    if(p===3||p===1&&b%8>3){const m=this.tune(3,b,s,.36,9);if(m!=null)this.note('sawtooth',this.deg([0,3,5,6,7,10],64,m),t,u*2.6,.075,{fc:3000,vib:22,dt:5,from:this.deg([0,3,5,6,7,10],64,m)-1,echo:.35})}},
  // 4 jazz trio plus horn, in swung triplets
  s4(b,s,t,u,p,R){const c=[[50,[53,57,60,64]],[43,[53,57,59,64]],[48,[52,55,59,62]],[45,[52,55,61,64]],[50,[53,57,60,64]],[43,[53,57,59,63]],[48,[52,55,59,62]],[48,[52,57,59,62]]][b%8],nx=[50,43,48,45,50,43,48,48][(b+1)%8];
    if([0,3,5,6,9,11].includes(s))this.hit(t,.28,s%6===3?.075:.05,6200,'highpass');if(s===3||s===9)this.hat(t,.08,.03);if(s===0&&b%2===0)this.kick(t,.25,55,.16);if(R(b,s)<.07)this.hit(t,.07,.12,1900,'bandpass');
    if(s%3===0){const k=s/3,w=k===0?c[0]:k===3?nx+(R(b,3)<.5?1:-1):c[0]+[3,4,7,10][floor(R(b,k)*4)];this.note('triangle',w-12,t,u*2.8,.36,{fc:700,a:.008});this.note('sine',w-12,t,u*2.6,.22)}
    if((s===0&&R(b,50)<.5)||(s===5&&R(b,51)<.6)||(s===9&&R(b,52)<.3))for(const m of c[1])this.piano(m,t,u*2.5,.06,.12);
    const m=this.tune(4,b,s,p===1?.3:.42,9);if(m!=null&&b%4!==3){const k=this.deg([0,2,4,5,7,9,11],p===1?60:67,m);if(p===1)this.piano(k+12,t,u*3,.13,.2);else this.note('sawtooth',k,t,u*2.7,.085,{a:.025,fc:1500,fe:900,vib:16,from:k-1,echo:.25})}},
  // 5 house: four on the floor, stabs, build every eight bars
  s5(b,s,t,u,p,R){const ch=[[57,60,64,69],[57,60,64,69],[53,57,60,67],[55,59,62,67]][b%4],rt=[33,33,29,31][b%4],drop=p===3&&b%8>5;if(s%4===0&&!drop)this.kick(t,.95,45,.24);if(s%8===4)this.clap(t,.3);if(s%4===2)this.hat(t,.16,.11);if(s%2)this.hat(t,.045);if(drop&&(b%8===7||s%2===0))this.snare(t,.06+.012*s,.07);
    if(s%4===2||s===15||s===7)this.note('sawtooth',rt+(s===7?12:0),t,u*1.5,.27,{fc:700,fe:180,q:6});const f=500+1900*abs(sin((b%16+s/16)/16*PI));if([0,3,6,10,13].includes(s)&&p!==0)for(const m of ch)this.note('sawtooth',m,t,u*1.3,.042,{dt:8,fc:f,echo:.35});
    if(p>1){const m=this.tune(5,b,s,.24,6);if(m!=null)this.note('square',this.deg([0,3,5,7,10],69,m),t,u*1.6,.045,{fc:2300,echo:.5})}},
  // 6 reggae: one drop, offbeat organ and guitar, singing bass
  s6(b,s,t,u,p,R){const q=(b>>1)%4,rt=[45,50,43,48][q],ch=[[57,61,64],[57,62,66],[59,62,67],[55,60,64]][q];if(s===8){this.kick(t,.85,50);this.hit(t,.07,.3,2400,'bandpass',2)}if(s===0&&b%8===0)this.hit(t,.9,.1,5000);if(s%2===0)this.hat(t,s%4===2?.11:.05);if(s===14&&R(b)<.4)this.hit(t,.05,.2,2400,'bandpass',3);
    if(s%4===2)for(const m of ch){this.note('square',m,t,u*.75,.045,{fc:1700});this.note('triangle',m+12,t,u*.6,.06,{echo:p%2?.6:.15})}if(s%4===3&&p)for(const m of ch)this.note('sine',m,t,u*.7,.05);
    const bl=[[0,0],[3,4],[6,7],[8,12],[11,7],[14,4]].find(x=>x[0]===s);if(bl&&(R(q,s)<.85))this.note('sine',rt-12+bl[1],t,u*2.6,.5,{a:.012,hold:1});if(p>0){const m=this.tune(6,b,s,.2,6);if(m!=null)this.note('sawtooth',this.deg([0,2,4,7,9],69,m),t,u*2.8,.06,{a:.03,fc:1500,vib:12,echo:.6})}},
  // 7 solo piano in three-four
  s7(b,s,t,u,p,R){const c=[[45,52,60,64],[41,53,57,60],[48,55,64,67],[43,55,59,62],[50,57,62,65],[45,52,60,64],[40,52,56,62],[45,57,60,64]][b%8],soft=.8+.2*sin(b*.7);t+=(R(b,s)-.5)*.018;const a=[0,1,2,3,2,1,3,2,1,2,3,1][s];if(p!==2||s%3===0)this.piano(c[a],t,u*(s===0?9:4),(s===0?.17:.075)*soft,.3);const m=s%2?null:this.tune(7,b,s,.3,9);if(m!=null)this.piano(this.deg([0,2,3,5,7,8,10],69,m),t,u*5,.17*soft,.4);if(s===0&&p>1)this.piano(c[0]-12,t,u*11,.16,.1)},
  tick(id,want,vol){const now=this.ctx.currentTime;this.bus.gain.setTargetAtTime(want&&id?vol*STATIONS[id].vol:0,now,.12);if(!want||!id)return;const S=STATIONS[id];if(this.on!==id){this.on=id;this.step=S.n*floor(Math.random()*48);this.t=now+.06}if(this.t<now-.4)this.t=now+.05;while(this.t<now+.16){this.play(id,this.step++,this.t);this.t+=60/S.bpm/(S.n===16?4:3)}}
};
const n8=b=>b%8===0;
