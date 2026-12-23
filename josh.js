// Josh: once every tool is maxed out he phones, offers a job, and brings you to the garage across the water.
const Josh={ring:0,wait:7,line:0,lines:[],shown:0,done:null,typing:0,
  maxed:()=>['wrench','chip','plate','jam'].every(k=>S.up[k]>=3),
  tick(dt){// called every step while you are playing
    if(World.zone||Bob.stage||isSnow()||isHot()||S.josh>=2||!this.maxed())return;const ok=!P.car&&heat===0&&!sell;
    if(!this.ring){if(ok&&(this.wait-=dt)<=0){this.ring=16;this.beep=0;$('ring').hidden=false}return}
    this.ring-=dt;this.beep-=dt;if(this.beep<=0){this.beep=2.4;sfx('phone',.6)}if(this.ring<=0||!ok){this.stop();this.wait=ok?45:12}},
  stop(){this.ring=0;$('ring').hidden=true},
  answer(){if(!this.ring)return;this.stop();sfx('click',.6);const n=S.stolen,cars=n===1?'one car':n+' cars',again=S.josh===1;
    this.talk(again?['Josh again. Still watching. Still impressed.','The garage is still there. So is the car inside it.']:
      ["Don't hang up. You don't know me. My name's Josh.",`I know you, though. ${cars[0].toUpperCase()+cars.slice(1)} so far. I've been following you, and I saw you take every single one.`,'I have a notebook. Times, streets, how long each lock took you. You hold your breath on the last pin. Every time.',"Relax. If I wanted you caught, you'd be caught. I'm not the police. I'm a fan with a plan.","And now you own every tool Latch & Lever sells. That's what I was waiting for.","There's a private garage across the water. The Halloway Collection. The best car in the bay is locked inside it."],
      'So. Do you want to do a car heist with me?',[["Yes, I'm in",()=>this.accept()],['No thanks',()=>this.refuse()]])},
  talk(lines,ask,opts,who='Josh'){mode='call';unlock();const L=[...lines,ask].map(s=>s.includes('|')?s.split('|'):[who,s]);this.lines=L.map(l=>l[1]);this.whos=L.map(l=>l[0]);this.line=-1;this.opts=opts;$('call').hidden=false;this.next()},
  next(){if(mode!=='call')return;const s=this.lines[this.line];if(s&&this.shown<s.length){this.shown=s.length;this.paint();return}if(this.line>=this.lines.length-1)return;this.line++;this.shown=0;this.paint()},
  paint(){const who=this.whos?.[max(0,this.line)]||'Josh';if($('cl-name').textContent!==who||!this.faced){this.faced=1;$('cl-name').textContent=who;$('cl-face').toggleAttribute('hidden',who!=='Josh');$('cl-bob').toggleAttribute('hidden',who!=='Bob');$('cl-buyer').toggleAttribute('hidden',who!=='The buyer')}const s=this.lines[this.line]||'',last=this.line===this.lines.length-1,full=this.shown>=s.length;$('cl-text').textContent=s.slice(0,floor(this.shown));$('cl-next').hidden=last&&full;const o=$('cl-opts');o.hidden=!(last&&full);if(!o.hidden&&o.dataset.k!==s){o.dataset.k=s;o.textContent='';this.opts.forEach(([t,f],i)=>{const b=document.createElement('button');b.id='cl-o'+i;b.textContent=t;b.className=i?'':'go';b.onclick=()=>this.choose(i);o.append(b)})}},
  choose(i){const s=this.lines[this.line]||'';if(mode!=='call'||this.line<this.lines.length-1||this.shown<s.length||!this.opts[i])return;$('cl-opts').dataset.k='';this.opts[i][1]()},
  type(dt){if(mode!=='call')return;const s=this.lines[this.line];if(!s||this.shown>=s.length)return;const a=floor(this.shown);this.shown=min(s.length,this.shown+dt*46);if(floor(this.shown/3)!==floor(a/3)&&/\w/.test(s[a]||''))sfx('mumble',.35);this.paint()},
  close(){$('call').hidden=true;mode='play';lock()},
  refuse(){S.josh=1;save();this.wait=240;this.talk([],"Fair enough. I'll keep watching. Call me from the pause menu if you change your mind.",[['Hang up',()=>this.close()]])},
  accept(){S.josh=2;save();this.talk([],'I knew it. Look behind you. The green van, that\'s me. Get in.',[['Get in the van',()=>this.travel(true)]])},
  // fade, move, fade back
  travel(out){$('call').hidden=true;mode='load';const f=$('fade');$('fd-title').textContent=out?'The Halloway garage':'Back to Tumbler Bay';$('fd-text').textContent=out?'Josh drives. He does not stop talking.':'Josh drops you at the chop shop.';f.hidden=false;requestAnimationFrame(()=>f.classList.add('on'));sfx('door',.7);setTimeout(()=>sfx('start',.6),350);
    setTimeout(()=>{if(out)this.arrive();else{place()}setTimeout(()=>{f.classList.remove('on');mode='play';lock();sfx('door',.6);if(out)toast('This is the place. Talk to Josh when you are ready.','good');setTimeout(()=>f.hidden=true,700)},1300)},900)},
  arrive(){calm();if(P.car){drop(P.car);P.car=null}cars=[];peds=[];parts=[];skids=[];sell=null;near=null;atShop=null;const h=World.heist;World.zone=h;Heist.arrive();P.x=h.spawn.x;P.z=h.spawn.z;P.h=PI;P.sp=0;camYaw=PI-.12;camPitch=S.fp?0:.1;lookT=0},
  near:()=>Heist.stage==='outside'&&ndist(Heist.josh(),P)<2.8,
  chat(){this.talk(["There it is. Two guards, two cameras, and inside, a car that does not need roads.","The side door has an old lock. You pick it, I follow. If they see you, we start again."],'Ready to go in?',[["Let's go",()=>{this.close();Heist.begin()}],['Drive me back',()=>this.travel(false)]])},
  callBack(){// from the pause menu
    if(S.josh===3){this.travel(true);return}
    if(S.josh===2)this.talk([],'Ready to look at the garage again?',[['Pick me up',()=>this.travel(true)],['Not now',()=>this.close()]]);else{this.ring=1;this.answer()}}};
