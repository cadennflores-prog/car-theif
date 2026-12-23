// Tumbler Bay: game rules, driving, police, lock picking, HUD.
const $=i=>document.getElementById(i),cv=$('view');
let R,M;const paint=()=>R.setSigns(paintSigns());document.fonts?.load&&Promise.all(['40px "Bowlby One"','600 40px "Barlow Condensed"','800 40px "Barlow Condensed"'].map(f=>document.fonts.load(f))).then(()=>R&&paint()).catch(()=>{});try{R=new Renderer(cv);R.far=900;paint();M=buildModels(R);buildCity(R)}catch(e){$('menu').innerHTML='<h1>Tumbler Bay</h1><p>This browser could not start 3D graphics (WebGL 2). Try a recent Chrome, Edge, Firefox or Safari with hardware acceleration on.</p>';throw e}

// ---------- save ----------
const KEY='tumbler-bay-1',fresh=()=>({cash:150,picks:6,got:{},stolen:0,best:0,up:{wrench:0,chip:0,plate:0,jam:0,tyres:0,nitro:0,repair:0,scan:0,gloves:0,shoes:0,deal:0},josh:0,bob:0,heat:false,city:'bay',snow:false,order:'pebble',vol:.6,sens:1,gfx:1,fp:false,radio:1,rvol:.8,fx:1});
let S=fresh();try{const s=JSON.parse(localStorage.getItem(KEY));if(s)S={...S,...s,up:{...S.up,...s.up}}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
window.claude?.hot?.snapshot(()=>S);
const UP={wrench:['Tension wrench','Wider safe zone on every pin',[400,1200,3000,14000]],chip:['Engine chip','More speed in every stolen car',[600,1800,4000,18000]],plate:['Door plates','Cars take more damage',[500,1500,3500,15000]],jam:['Radio jammer','Police heat builds slower',[700,2000,4500,16000]],tyres:['Grip tyres','Less sliding and shorter stops, best on ice',[500,1500,3600,14000]],nitro:['Nitro','Hold Shift while driving for a burst of speed',[900,2600,6000,20000]],repair:['Repair kit','Your car fixes itself while nobody sees you',[800,2400,5500,17000]],scan:['Police scanner','Lose the police sooner once you are hidden',[600,1900,4200,15000]],gloves:['Quiet gloves','Car alarms build up slower',[350,1000,2600,9000]],shoes:['Running shoes','You walk and run faster',[300,900,2200,8000]],deal:['Better deal','Chop shops pay 10% more per level',[1500,4500,12000,30000]]};
const maxLv=()=>isSnow()||isHot()?4:3,carValue=d=>Math.round(d.value*(isSnow()?2.5:isHot()?2:1)/50)*50;
const money=n=>'$'+Math.round(n).toLocaleString('en-US'),carById=i=>CARS.find(c=>c.id===i);

// ---------- state ----------
let mode='menu',time=0,cars=[],peds=[],parts=[],skids=[],heat=0,heatT=0,lost=0,quiet=0,bust=0,pick=null,camYaw=0,camPitch=.22,lookT=9,shake=0,copT=0,near=null,eye=[0,5,0],tgt=[0,0,0],spawnT=0,seen=false,flash=0,spot={x:0,z:0},sell=null,atShop=null,offH=0;
const P={x:0,z:0,h:0,sp:0,car:null,walk:0};
const keys={},touch={x:0,y:0,on:false,act:false,run:false};
// a random passer-by: outfit, legs, build and colours that go together
const makeLook=()=>{const k=isSnow()?[3,7,8,3,7,8,5,10,7,8,3,9,8,7][random()*14|0]:[0,1,2,3,5,6,7,8,9,10,0,1,3,5][random()*14|0],bright=()=>rgb(PAINTS[random()*PAINTS.length|0]),muted=()=>rgb([0x3a4550,0x6b4a33,0x7a6a55,0x2f4a4c,0x5a3a48,0x8a7a5a][random()*6|0]),jeans=rgb([0x2f4468,0x3f5a80,0x26303c,0x5a5348,0x6b5a48][random()*5|0]);
  return{k,skin:random()**1.2,shirt:[3,5,8,10].includes(k)?muted():k===6?bright():bright(),pant:k===6?[1,1,1]:k===5?rgb(0x23282e):k===9?rgb(0x33424e):jeans,leg:k===6?2:[5,8,9].includes(k)?1:random()<.8?0:1,bare:[1,2,6].includes(k)||k===0&&random()<.4?1:0,wide:[1,3,6,8,10].includes(k)?.93+random()*.12:.98+random()*.16,phone:random()<.13?1:0,rest:0}};
const zoneY=()=>World.zone?.y||0,groundY=(x,z)=>World.zone?.y&&x>World.zone.x0-1&&x<World.zone.x1+1&&z>World.zone.z0-1&&z<World.zone.z1+1?World.zone.y:blockAt(x,z)>=0&&abs((x%Q+Q)%Q-Q/2)<24&&abs((z%Q+Q)%Q-Q/2)<24?.16:0;let radioOpen=false;
const ndist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const down=(...k)=>k.some(c=>keys[c]);

function newCar(d,x,z,h,kind){const c={d,x,z,h,vx:0,vz:0,kind,y:groundY(x,z),hp:d.hp,max:d.hp,steer:0,spin:0,col:d.police?[1,1,1]:rgb(PAINTS[random()*PAINTS.length|0]),pitch:0,roll:0,node:null,from:null,stuck:0,rev:0,brake:0,lane:3,id:random()};cars.push(c);return c}
const drop=c=>{const i=cars.indexOf(c);if(i>=0)cars.splice(i,1)};
const weighted=k=>{const w=CARS.map(c=>c.rare*(k==='T'&&c.value>2500?2.6:k==='I'&&c.van?3:k==='H'&&c.value<2000?1.6:1));let r=random()*w.reduce((a,b)=>a+b);return CARS.find((c,i)=>(r-=w[i])<=0)||CARS[0]};
const free=(s,r=5)=>!cars.some(c=>hypot(c.x-s.x,c.z-s.z)<r);
function fillParking(first){
  const parked=cars.filter(c=>c.kind==='parked');
  for(const c of parked)if(ndist(c,P)>210&&!c.order&&!c.d.legend)drop(c);
  let n=30-parked.length;const near=World.slots.filter(s=>{const d=ndist(s,P);return d<190&&(first?d>7:d>85)});
  for(let t=0;t<60&&n>0&&near.length;t++){const s=near[random()*near.length|0];if(free(s)){newCar(weighted(s.k),s.x,s.z,s.h,'parked');n--}}
  if(!cars.some(c=>c.order&&c.d.id===S.order)&&!(P.car&&P.car.d.id===S.order)){const far=World.slots.filter(s=>{const d=ndist(s,P);return d>70&&d<260&&free(s)});const s=far[random()*far.length|0];if(s)newCar(carById(S.order),s.x,s.z,s.h,'parked').order=true}
}
const nodePos=n=>({x:n%(N+1)*Q,z:floor(n/(N+1))*Q}),nodeAt=(x,z)=>clamp(Math.round(x/Q),0,N)+clamp(Math.round(z/Q),0,N)*(N+1);
const nexts=n=>{const i=n%(N+1),j=floor(n/(N+1)),o=[];if(i>0)o.push(n-1);if(i<N)o.push(n+1);if(j>0)o.push(n-N-1);if(j<N)o.push(n+N+1);return o};
function spawnTraffic(first){
  for(const c of cars.filter(c=>c.kind==='traffic'))if(ndist(c,P)>230||c.dead>4)drop(c);
  if(cars.filter(c=>c.kind==='traffic').length>=12)return;
  for(let t=0;t<20;t++){const a=random()*(N+1)**2|0,b=nexts(a),n=b[random()*b.length|0],A=nodePos(a),B=nodePos(n),f=.3+random()*.4,h=Math.atan2(B.x-A.x,B.z-A.z),x=lerp(A.x,B.x,f)-cos(h)*3,z=lerp(A.z,B.z,f)+sin(h)*3,d=hypot(x-P.x,z-P.z);
    if(d<(first?25:95)||d>210||!free({x,z},9))continue;const c=newCar(weighted('M'),x,z,h,'traffic');c.from=a;c.node=n;c.vx=sin(h)*9;c.vz=cos(h)*9;return}}
function spawnCop(ahead){
  const o=[];for(let n=0;n<(N+1)**2;n++){const p=nodePos(n),d=ndist(p,P);if(d<75||d>170||!free(p,10))continue;const c=P.car,f=c?((p.x-P.x)*sin(c.h)+(p.z-P.z)*cos(c.h))/d:0;o.push([ahead?-f:abs(d-95)/90+random()*.4,n,p])}
  if(!o.length)return;o.sort((a,b)=>a[0]-b[0]);const[,n,p]=o[0],h=Math.round(Math.atan2(P.x-p.x,P.z-p.z)/(PI/2))*PI/2,c=newCar(POLICE,p.x,p.z,h,'cop');c.node=n;c.vx=sin(h)*12;c.vz=cos(h)*12;c.see=0}

// ---------- driving ----------
function drive(c,thr,st,hb,dt){
  c.thr=thr;c.y=(c.y||0)+(groundY(c.x,c.z)-(c.y||0))*min(1,dt*12);const d=c.d,chip=c===P.car?1+S.up.chip*.09:1,grip=c===P.car?S.up.tyres:0,top=d.top*chip*(c.boost||1)*(c.hp<c.max*.25?.75:1);
  let fx=sin(c.h),fz=cos(c.h),vf=c.vx*fx+c.vz*fz;
  c.steer+=(st-c.steer)*min(1,dt*8);
  c.h-=c.steer*clamp(vf/7,-1,1)*d.turn/(1+abs(vf)/d.top*1.1)*(hb?1.35:1)*dt;
  fx=sin(c.h);fz=cos(c.h);vf=c.vx*fx+c.vz*fz;let vr=-c.vx*fz+c.vz*fx;const vf0=vf;
  if(thr>0)vf+=(vf<-.5?26:d.acc*chip*1.15*(c.nos?2.1:1)*max(0,1-(vf/top)**2))*thr*dt;else if(thr<0)vf+=(vf>.5?(isSnow()?-17:-27)*(1+grip*.13):vf>-10?-9:0)*-thr*dt;else vf-=vf*.45*dt;
  if(hb)vf-=Math.sign(vf)*min(abs(vf),13*dt);
  const slip=abs(vr);const ice=(isSnow()?min(1.1,.5+grip*.14):1)*(1+grip*.05);vr*=Math.exp(-(hb?1.7*ice:(6.5+20/(1+abs(vf)))*ice)*dt);
  if((slip>4.5||(hb&&abs(vf)>8))&&ndist(c,P)<90){const b=d.ax;for(const s of[-1,1]){const w=d.W*.85*s;if(skids.length>=480)skids.shift();skids.push({x:c.x-fx*b-fz*w,z:c.z-fz*b+fx*w,h:c.h+Math.atan2(slip,abs(vf)+.1)*0,t:14,l:max(.4,hypot(c.vx,c.vz)*dt*1.4)})}if(random()<.35)puff(c.x-fx*b,.3,c.z-fz*b,.8,.8,.78,.55)}
  c.slip=slip;c.vx=fx*vf-fz*vr;c.vz=fz*vf+fx*vr;c.brake=thr<0&&vf0>.5||hb;c.x+=c.vx*dt;c.z+=c.vz*dt;c.spin+=vf/d.R*dt;c.vf=vf;
  c.pitch+=(clamp(-(vf-vf0)/max(dt,.001)*.0022,-.05,.05)-c.pitch)*min(1,dt*7);c.roll+=(clamp(c.steer*vf*.0028,-.09,.09)-c.roll)*min(1,dt*7);
  const rad=d.W+.08;for(const s of[-1,1]){const k=d.L/2-d.W*.95,o={x:c.x+fx*k*s,z:c.z+fz*k*s},ox=o.x,oz=o.z;
    collide(o,rad,(nx,nz)=>{const vn=c.vx*nx+c.vz*nz;if(vn<0){c.vx-=nx*vn*1.25;c.vz-=nz*vn*1.25;c.h+=(nx*fz-nz*fx)*s*clamp(-vn*.012,0,.12);hit(c,-vn,o.x-nx*rad,o.z-nz*rad)}});c.x+=o.x-ox;c.z+=o.z-oz;
    const g=World.grid.get(blockAt(o.x,o.z));if(g&&c.kind!=='traffic')for(const p of g)if(p.hit&&!p.fly&&hypot(p.x-o.x,p.z-o.z)<rad+p.hit){const v=hypot(c.vx,c.vz);if(v>4){p.fly={vx:c.vx*.75+random()*2-1,vz:c.vz*.75+random()*2-1,vy:2+v*.13,w:v*.22,a:Math.atan2(c.vx,c.vz)};c.vx*=.94;c.vz*=.94;if(c===P.car){sfx('clank',.5);shake=max(shake,.15)}if(p.t==='hydrant')p.jet=9}}}
}
function hit(c,v,x,z){if(v<3.5)return;const dmg=(v-3.5)*(c===P.car?.52/(1+S.up.plate*.28):c.kind==='cop'?2.6:1.2);c.hp-=dmg;for(let i=0;i<min(8,v);i++)puff(x,.6+random()*.5,z,1,.72,.25,.12,4);if(ndist(c,P)<70)sfx('crash',clamp(v/20,.14,1),c===P.car?null:c);if(c===P.car){shake=max(shake,min(.7,v*.03));if(v>9)flash=.25}}
function carHits(){
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j],dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz>36||abs((a.y||0)-(b.y||0))>1.7||(a.kind==='parked'&&b.kind==='parked'))continue;
    let best=null;for(const s of[-1,0,1])for(const t of[-1,0,1]){const ka=(a.d.L/2-a.d.W)*s,kb=(b.d.L/2-b.d.W)*t,ex=b.x+sin(b.h)*kb-a.x-sin(a.h)*ka,ez=b.z+cos(b.h)*kb-a.z-cos(a.h)*ka,l=hypot(ex,ez)||.01,o=a.d.W+b.d.W-l;if(o>0&&(!best||o>best.o))best={o,nx:ex/l,nz:ez/l,s,t}}
    if(!best)continue;const{o,nx,nz,s,t}=best;a.x-=nx*o/2;a.z-=nz*o/2;b.x+=nx*o/2;b.z+=nz*o/2;const v=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(v<=0)continue;
    const J=v*.62;a.vx-=nx*J;a.vz-=nz*J;b.vx+=nx*J;b.vz+=nz*J;a.h+=(nx*cos(a.h)-nz*sin(a.h))*-s*J*.012;b.h+=(nx*cos(b.h)-nz*sin(b.h))*t*J*.012;
    const x=a.x+nx*a.d.W,z=a.z+nz*a.d.W;const soft=k=>k===P.car&&(a.kind==='cop'||b.kind==='cop')?.34:.75;hit(a,v*soft(a),x,z);hit(b,v*soft(b),x,z);for(const c of[a,b])if(c.kind==='traffic')c.stun=1.6;
    if((a===P.car&&b.kind==='cop')||(b===P.car&&a.kind==='cop')){if(v>7)heatT+=1.5}}}
function follow(c,dt){// aim along the lane toward the next junction
  const B=nodePos(c.node),A=nodePos(c.from??c.node),h=Math.atan2(B.x-A.x,B.z-A.z),dx=sin(h),dz=cos(h),along=clamp((c.x-A.x)*dx+(c.z-A.z)*dz,0,Q),l=c.kind==='cop'?1.5:3,k=min(along+8+hypot(c.vx,c.vz)*.35,Q+2);
  return{x:A.x+dx*k-dz*l,z:A.z+dz*k+dx*l,left:Q-along}}
const steerTo=(c,t)=>clamp(-angDiff(Math.atan2(t.x-c.x,t.z-c.z),c.h)*2.4,-1,1);
function traffic(c,dt){
  if(c.hp<=0){c.dead=(c.dead||0)+dt;drive(c,0,0,true,dt);if(random()<.2)smoke(c);return}
  if(c.stun>0){c.stun-=dt;drive(c,0,0,true,dt);return}
  let f=follow(c);if(f.left<9){const o=nexts(c.node).filter(n=>n!==c.from),n=o[random()*o.length|0];c.from=c.node;c.node=n;f=follow(c)}
  const v=c.vf||0,fx=sin(c.h),fz=cos(c.h);let want=f.left<22?8:12.5;
  for(const o of[...cars,P.car?null:P]){if(!o||o===c||o.kind==='parked')continue;const ax=o.x-c.x,az=o.z-c.z,a=ax*fx+az*fz,s=abs(-ax*fz+az*fx);if(a>0&&a<6+v*.9&&s<2.2)want=min(want,max(0,(a-6.5)*1.2))}
  if(f.left>12&&f.left<34&&lightAt(c.node,abs(fx)>abs(fz)?1:0)>0){const r=max(0,(f.left-17.5)*1.1);if(f.left>15.5)want=min(want,r);if(r<1&&v<1)c.wait=0}
  if(want<1&&v<1){c.wait=(c.wait||0)+dt;if(c.wait>5&&c.wait<6.5)want=6;if(c.wait>6.5)c.wait=0}
  drive(c,clamp((want-v)*.5,-1,1),steerTo(c,f),false,dt)}
function cop(c,dt){
  if(c.hp<=0){c.dead=(c.dead||0)+dt;drive(c,0,0,true,dt);if(random()<.4)smoke(c);if(c.dead>9&&ndist(c,P)>35)drop(c);return}
  const d=ndist(c,P);c.look=(c.look||0)-dt;if(c.look<=0){c.look=.25;c.see=d<82&&!(P.car?.fly&&P.car.y>13)&&sees(c,P)}
  if(heat<=0){c.off=(c.off||0)+dt;if(d>90&&c.off>4)return drop(c)}else c.off=0;
  const v=c.vf||0,pv=P.car?hypot(P.car.vx,P.car.vz):P.sp;let t,want;
  if(heat>0&&c.see&&d<80){const k=clamp(d/34,0,1.1),s=(c.id-.5)*min(d*.35,7),px=P.car?P.car.vx:0,pz=P.car?P.car.vz:0,l=pv||1;t={x:P.x+px*k-pz/l*s,z:P.z+pz*k+px/l*s};want=d<9&&pv<3?0:d<14?max(pv+4,7):60;c.node=null}
  else{if(c.node==null){c.from=null;c.node=nodeAt(c.x,c.z)}
    let f=c.from==null?{...nodePos(c.node),left:hypot(nodePos(c.node).x-c.x,nodePos(c.node).z-c.z)}:follow(c);
    if(f.left<11){const g=heat>0?{x:spot.x+(c.id-.5)*lost*22,z:spot.z+((c.id*7%1)-.5)*lost*22}:{x:(c.id*977%1)*SIZE,z:(c.id*613%1)*SIZE},o=nexts(c.node).filter(n=>n!==c.from).map(n=>{const p=nodePos(n);return[abs(p.x-g.x)+abs(p.z-g.z)+random()*18,n]}).sort((a,b)=>a[0]-b[0]);c.from=c.node;c.node=o[0][1];f=follow(c)}
    t=f;want=heat>0?(f.left<26?15:31):12}
  const st=steerTo(c,t);if(abs(st)>.8&&v>17)want=min(want,14);
  c.boost=(heat>=4?1.12:1)*(d>45?1.12:1);
  if(c.rev>0){c.rev-=dt;drive(c,-1,-st,false,dt);return}
  if(want>4&&abs(v)<1.4){c.stuck+=dt;if(c.stuck>.9){c.stuck=0;c.rev=.9}}else c.stuck=0;
  drive(c,clamp((want-v)*.4,-1,1),st,abs(st)>.95&&v>16,dt)}
function police(dt){
  const chase=cars.filter(c=>c.kind==='cop');seen=heat>0&&chase.some(c=>c.see&&c.hp>0);if(seen||!chase.length||heat<=0)spot={x:P.x,z:P.z};
  if(P.car&&heat===0){quiet-=dt;if(quiet<=0){setHeat(1);toast('Plate spotted. Police are on you.','bad')}}
  if(heat>0){
    if(seen){lost=0;heatT+=dt/(1+S.up.jam*.35)*(P.car?1:.5);if(heatT>[0,34,42,50,60][heat]&&heat<5){setHeat(heat+1)}}
    else{const any=chase.some(c=>c.hp>0&&ndist(c,P)<45);lost+=dt*(any?.5:1);const need=(5+heat*1.2)/(1+S.up.scan*.3);if(lost>need){heat=0;heatT=0;lost=0;bust=0;quiet=26;toast(P.car?'You lost them. Get to a chop shop before the plate is spotted again.':'You lost them.','good');sfx('win',.4)}}
    const want=[0,2,3,4,5,7][heat],n=chase.filter(c=>c.hp>0).length;copT-=dt;if(n<want&&copT<=0&&(seen||!n)){spawnCop(heat>=3&&random()<.6);copT=n?3.2:.1}
    for(const c of chase)if(ndist(c,P)>215)drop(c);
    const v=P.car?hypot(P.car.vx,P.car.vz):P.sp,close=!P.car?.fly&&chase.some(c=>c.hp>0&&ndist(c,P)<(P.car?7.5:5)&&hypot(c.vx,c.vz)<13);
    if(close&&v<(P.car?3.2:9)&&mode==='play')bust+=dt/(P.car?3:2.2);else bust=max(0,bust-dt*.6);if(bust>=1)busted()}
  else bust=0}
function setHeat(n){if(P.car)P.car.hot=true;if(n>heat)sfx('up',.5);heat=n;heatT=0;lost=0}

// ---------- effects ----------
function puff(x,y,z,r,g,b,s=.4,v=1){if(parts.length<200)parts.push({x,y,z,vx:(random()-.5)*2*v,vy:random()*v+.4,vz:(random()-.5)*2*v,r,g,b,s,t:0,l:.5+random()*.5,g2:v>2?9:0})}
const smoke=c=>puff(c.x+sin(c.h)*c.d.L*.36,c.d.B+.1,c.z+cos(c.h)*c.d.L*.36,.09,.09,.1,.55,1.3);

// ---------- stealing ----------
let pausedFrom='play';
function startPick(c){
  if(S.picks<=0)return toast('No picks left. Go to a tool store for more.','bad');
  pick={c,i:0,y:0,v:0,hold:false,wear:0,alarm:0,msg:'',msgT:0,pins:Array.from({length:c.d.pins},()=>({target:.42+random()*.38,set:false,y:0,shake:0})),tol:c.d.tol*(1+S.up.wrench*.28)};
  mode='pick';toastT=0;P.h=Math.atan2(c.x-P.x,c.z-P.z);$('pk-name').textContent=c.d.name;$('pick').hidden=false;$('prompt').hidden=true;sfx('click',.4)}
function endPick(){pick=null;if(mode==='pick')mode='play';$('pick').hidden=true}
function pickStep(dt){
  const k=pick,p=k.pins[k.i],d=k.c.d;if(ndist(k.c,P)>5.5){endPick();return toast('The car was knocked away.','bad')}
  k.msgT-=dt;k.alarm+=dt*.011/(1+S.up.gloves*.35);for(const q of k.pins)q.shake=max(0,q.shake-dt*4);
  if(k.hold){k.v+=d.rise*2.1*dt;k.y+=k.v*dt;if(k.y>=1.02){k.y=1.02;k.hold=false;miss('Pushed too far',2)}}
  else if(k.y>0){k.y=max(0,k.y-dt*3.2);k.v=0}
  if(pick&&k.alarm>=1&&!k.rang&&k.c.door){k.rang=true;k.c.alarmed?k.c.alarmed():Heist.caught();return}
  if(pick&&k.alarm>=1&&!k.rang){k.rang=true;setHeat(max(1,heat));toast('Car alarm! Police are coming.','bad');k.c.alarm=9}
  function miss(t,w){k.wear+=w;k.alarm+=.13*w/(1+S.up.gloves*.35);p.shake=1;k.msg=t;k.msgT=1.1;sfx('miss',.5);if(k.wear>=3){k.wear=0;S.picks--;k.msg='Pick snapped';k.msgT=1.4;sfx('snap',.7);save();if(S.picks<=0){endPick();toast('Your last pick snapped. Go to a tool store for more.','bad')}}}
  k.miss=miss}
function pickHold(on){const k=pick;if(!k)return;if(on){if(k.y<=.05&&!k.hold){k.hold=true;sfx('lift',.4);k.v=.12;k.y=.001}}
  else if(k.hold){k.hold=false;const p=k.pins[k.i],e=k.y-p.target;if(abs(e)<=k.tol){p.set=true;p.y=p.target;k.i++;k.y=0;k.v=0;k.msg=abs(e)<k.tol*.35?'Perfect':'Set';k.msgT=.7;sfx('set',.6+k.i*.05);if(k.i>=k.pins.length)steal(k.c)}
    else k.miss?.(e<0?'Too early':'Too late',1)}}
function steal(c){endPick();if(c.door)return c.open?c.open():Heist.inDoor();c.kind='player';c.order=c.order||c.d.id===S.order;P.car=c;c.alarm=0;P.sp=0;camYaw=c.h;lookT=9;sfx('door',.6);setTimeout(()=>sfx('start',.7),180);quiet=2.6;
  toast(`${c.d.name} is yours. Now lose the police.`,'good');fillParking()}
function leaveCar(){const c=P.car;if(!c)return;if(hypot(c.vx,c.vz)>6)return toast('Slow down first.');const o={x:c.x+cos(c.h)*(c.d.W+.8),z:c.z-sin(c.h)*(c.d.W+.8)};collide(o,.4);P.x=o.x;P.z=o.z;P.h=c.h;P.car=null;P.sp=0;c.kind=c.hp>0?'parked':'wreck';c.order=false;c.t0=time;sfx('door',.5)}
function busted(){mode='card';const fine=Math.round(min(S.cash*.25,2500)),n=P.car?.d.name;if(P.car){drop(P.car);P.car=null}S.cash-=fine;endPick();save();sfx('bust',.8);unlock();
  card('Busted',n?`The police took back the ${n}. Your fine is ${money(fine)}.`:`Your fine is ${money(fine)}.`,'Walk free',()=>{const g=nearest();P.x=g.x+8;P.z=g.z+21;P.h=0;camYaw=PI;calm();mode='play';fillParking();lock()})}
function calm(){heat=0;heatT=0;lost=0;bust=0;cars=cars.filter(c=>c.kind!=='cop')}
const nearest=()=>World.garages.reduce((a,b)=>ndist(a,P)<ndist(b,P)?a:b);
// the shutter opens for you when nobody is chasing, and shuts behind the car
const inHall=(g,x,z,m=0)=>abs(x-g.x)<9.8-m&&z>g.zb+.4+m&&z<g.zf-m;
function garages(dt){
  const c=P.car,hot=cars.some(k=>k.kind==='cop'&&k.hp>0&&heat>0&&ndist(k,P)<42);
  for(const g of World.garages){const d=ndist(g,P),inside=inHall(g,P.x,P.z),block=abs(P.x-g.x)<6&&abs(P.z-g.zf)<(c?4.5:1.2),want=!(sell&&sell.g===g)&&(inside||block||(d<27&&!hot&&!(c&&!c.hot)));
    const was=g.open;g.open=clamp(g.open+(want?dt/.8:-dt/.8),0,1);g.door.off=g.open>.75;if((was===0&&g.open>0)||(was===1&&g.open<1))sfx('shutter',.6,{x:g.x,z:g.zf});
    if(c&&!sell&&d<24&&!inside){if(!c.hot)quiet=0;else if(hot&&!P.warn){P.warn=true;toast('The shutter stays down while police are close. Shake them off first.','bad')}}
    if(c&&!sell&&c.hp>0&&!c.fly){const k=c.d.L/2,s=sin(c.h),q=cos(c.h);if(inHall(g,c.x+s*k,c.z+q*k)&&inHall(g,c.x-s*k,c.z-q*k,.35)&&hypot(c.vx,c.vz)<5){sell={g,t:0};toast('You are in. Closing the shutter.','good')}}}
  if(c&&!hot&&ndist(nearest(),P)>45)P.warn=false;
  if(sell){sell.t+=dt;if(!P.car)sell=null;else if(sell.t>1.35)deliver()}}
const nearStore=()=>World.stores.reduce((a,b)=>ndist(a,P)<ndist(b,P)?a:b);
function deliver(){const c=P.car,cond=clamp(c.hp/c.max,0,1),base=carValue(c.d),first=!S.got[c.d.id],ord=c.d.id===S.order;let pay=Math.round(base*(.45+.55*cond));const rows=[['Car value',money(base)],['Condition',Math.round(cond*100)+'%'],['Paid for the car',money(pay)]];if(isSnow()||isHot())rows[0][0]=CITIES[CITY.id].name+' value';if(S.up.deal){const x=Math.round(pay*S.up.deal*.1);rows.push(['Better deal','+'+money(x)]);pay+=x}
  if(ord){rows.push(['Order bonus','+'+money(base)]);pay+=base}if(first){rows.push(['First '+c.d.name,'+$250']);pay+=250}rows.push(['Total',money(pay)]);
  S.cash+=pay;S.stolen++;S.best=max(S.best,pay);S.got[c.d.id]=(S.got[c.d.id]||0)+1;drop(c);P.car=null;if(ord){const todo=CARS.filter(k=>!S.got[k.id]),o=(todo.length?todo:CARS).slice(0,todo.length?2:8);S.order=o[random()*o.length|0].id}
  for(const k of cars)k.order=false;const g=sell?sell.g:nearest();sell=null;P.x=g.x+3;P.z=g.pad.z+1;P.h=0;camYaw=0;camPitch=.1;calm();save();sfx('cash',.8);fillParking();
  const all=CARS.every(k=>S.got[k.id]);openShop(c.d.legend?'The Borealis. Nobody will believe you.':all&&first?'All eight models stolen. The bay is yours.':`${c.d.name} delivered`,rows)}

// ---------- shop and cards ----------
let lastRows=null,lastTitle='';
function openShop(title,rows){mode='shop';toastT=0;$('toast').hidden=true;$('sh-tools').hidden=!!rows;$('sh-grid').className=rows?'one':'';unlock();lastRows=rows;lastTitle=title;$('shop').hidden=false;drawShop()}
function drawShop(){
  $('sh-title').textContent=lastTitle;$('sh-rows').innerHTML=lastRows?[...lastRows,['Cash in hand',money(S.cash)]].map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join(''):'';$('sh-cash').textContent=money(S.cash);
  const it=[['picks','Five lock picks',`You have ${S.picks}`,S.picks<=0&&S.cash<120?0:120]];for(const k in UP){const[n,t,c]=UP[k],l=S.up[k];it.push([k,n,`${t}. Level ${l} of ${maxLv()}${l===3&&maxLv()===3?'. Level 4 is sold in Snow City':''}`,l<maxLv()?c[l]:undefined])}
  $('sh-items').innerHTML=it.map(([k,n,t,c])=>`<button id="buy-${k}" data-k="${k}" data-c="${c??''}" ${c==null||c>S.cash?'disabled':''}><b>${n}</b><span>${t}</span><i>${c==null?'Maxed':c===0?'Free':money(c)}</i></button>`).join('');requestAnimationFrame(()=>shMore());
  $('sh-list').innerHTML=CARS.map(c=>`<li class="${S.got[c.id]?'got':''}${c.id===S.order?' want':''}"><b>${c.name}</b><span>${c.id===S.order?'Ordered, pays double':S.got[c.id]?'Stolen '+S.got[c.id]:money(carValue(c))}</span></li>`).join('')+(S.snow?`<li class="${S.got.borealis?'got':''}"><b>${S.got.borealis?'Borealis':'???'}</b><span>${S.got.borealis?'Stolen '+S.got.borealis:isSnow()?'$80,000, ask at the bank':'Somewhere in Snow City'}</span></li>`:'')}
const shMore=()=>{const e=$('sh-items');$('sh-more').classList.toggle('end',e.scrollTop+e.clientHeight>e.scrollHeight-8)};$('sh-items').onscroll=shMore;addEventListener('resize',shMore);
$('sh-items').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const k=b.dataset.k,c=+b.dataset.c;S.cash-=c;if(k==='picks')S.picks+=5;else S.up[k]++;save();sfx('cash',.4);drawShop();$('buy-'+k)?.focus()};
$('sh-go').onclick=()=>{$('shop').hidden=true;mode='play';lock()};
let cardFn=null;function card(t,s,b,f){$('cd-title').textContent=t;$('cd-text').textContent=s;$('cd-go').textContent=b;cardFn=f;$('card').hidden=false}
$('cd-go').onclick=()=>{$('card').hidden=true;cardFn&&cardFn()};
let toastT=0;function toast(t,c=''){const e=$('toast');e.textContent=t;e.className=c;e.hidden=false;toastT=4}

// ---------- input ----------
const coarse=matchMedia('(pointer:coarse)').matches;if(coarse)document.body.classList.add('touch');
const lock=()=>{if(!coarse)try{const p=cv.requestPointerLock?.();p?.catch?.(()=>{})}catch{}},unlock=()=>{try{document.exitPointerLock?.()}catch{}for(const k in keys)keys[k]=false};
let hadLock=false;document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===cv;if(hadLock&&!l&&!radioOpen&&(mode==='play'||mode==='pick'||mode==='fly'))pause();hadLock=l});
const look=(dx,dy)=>{camYaw-=dx*.0026*S.sens;camPitch=clamp(camPitch+dy*.002*S.sens,S.fp?-1.1:-.12,S.fp?1.2:.95);lookT=0};
let dragId=null,dx0=0,dy0=0;
cv.addEventListener('pointerdown',e=>{if(mode==='pick'){pickHold(true);return}if(mode!=='play')return;if(!coarse&&!hadLock)lock();dragId=e.pointerId;dx0=e.clientX;dy0=e.clientY});
addEventListener('pointermove',e=>{if(mode!=='play')return;if(hadLock)look(e.movementX,e.movementY);else if(e.pointerId===dragId){look((e.clientX-dx0)*(coarse?2:1.3),(e.clientY-dy0)*(coarse?2:1.3));dx0=e.clientX;dy0=e.clientY}});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===dragId)dragId=null;if(mode==='pick')pickHold(false)});
$('pick').addEventListener('pointerdown',e=>{if(e.target.id!=='pk-quit'){e.preventDefault();pickHold(true)}});$('pk-quit').onclick=endPick;
addEventListener('keydown',e=>{if(e.target.matches?.('input,select'))return;const c=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(c)&&(mode==='play'||mode==='pick'))e.preventDefault();if(mode==='fly'&&(c==='Space'||c.startsWith('Arrow')))e.preventDefault();if(e.repeat)return;keys[c]=true;if(mode==='cut'){if(c==='Enter')Heist.skip();return}
  if(c==='KeyR'&&mode==='play'){if(P.car)radio(!radioOpen);else toast('The radio is in the car. Steal one first.')}
  if(radioOpen){if(/^(Digit|Numpad)[0-8]$/.test(c))tune(+c.slice(-1));if(c==='Escape'){radio(false);return}}
  if(mode==='call'){if(c==='Space'||c==='Enter'){if(!e.target.closest?.('#cl-opts')){e.preventDefault();Josh.next()}}if(c==='KeyY'||c==='Digit1')Josh.choose(0);if(c==='KeyN'||c==='Digit2')Josh.choose(1);return}
  if(c==='KeyF'&&mode==='play'){if(Josh.ring)Josh.answer();else Bank.toggle()}
  if(mode==='pick'){if(c==='Space')pickHold(true);if(c==='KeyE'||c==='KeyQ')endPick();if(c==='Escape')endPick();return}
  if(c==='KeyE'&&mode==='play')action();if(c==='KeyM'){S.vol=S.vol>0?0:.6;$('vol').value=S.vol;save()}if(c==='KeyV'&&mode==='play')view();if(c==='KeyN'&&mode==='play'&&P.car&&S.radio===8)MyMusic.next();if(c==='KeyH'&&P.car)for(const p of peds)if(ndist(p,P)<13)p.fear=2.5;if(c==='KeyC'&&mode==='play'&&!S.fp)camPitch=camPitch>.45?.16:.62;
  if(c==='Escape'||c==='KeyP'){if(mode==='play')pause();else if(mode==='paused')resume()}});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Space'&&mode==='pick')pickHold(false)});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(mode==='play'&&!MyMusic.picking)pause()});
const stick=$('stick'),nub=$('nub');let sid=null;const mv=e=>{const r=stick.getBoundingClientRect(),h=r.width/2;let x=(e.clientX-r.left-h)/h,y=(e.clientY-r.top-h)/h,l=hypot(x,y);if(l>1){x/=l;y/=l}touch.x=x;touch.y=y;nub.style.transform=`translate(${x*h*.6}px,${y*h*.6}px)`};
stick.addEventListener('pointerdown',e=>{sid=e.pointerId;stick.setPointerCapture(sid);mv(e)});stick.addEventListener('pointermove',e=>e.pointerId===sid&&mv(e));for(const n of['pointerup','pointercancel'])stick.addEventListener(n,()=>{sid=null;touch.x=touch.y=0;nub.style.transform=''});
$('t-act').onpointerdown=e=>{e.preventDefault();if(mode==='play')action()};$('t-run').onpointerdown=e=>{e.preventDefault();touch.run=true};for(const n of['pointerup','pointercancel','pointerleave'])$('t-run').addEventListener(n,()=>touch.run=false);$('t-nos').onpointerdown=e=>{e.preventDefault();touch.nos=true};for(const n of['pointerup','pointercancel','pointerleave'])$('t-nos').addEventListener(n,()=>touch.nos=false);$('t-pause').onclick=()=>pause();$('t-fly').onpointerdown=e=>{e.preventDefault();Bank.toggle()};
function radio(on){if(on===radioOpen)return;radioOpen=on;$('radio').hidden=!on;if(on){drawRadio();if(hadLock)try{document.exitPointerLock()}catch{}}else if(mode==='play')lock()}
function drawRadio(){$('rd-list').innerHTML=STATIONS.map((s,i)=>`<button id="st-${i}" data-i="${i}" aria-pressed="${i===S.radio}" style="--c:${s.col}"><i>${i}</i><b>${s.name}</b><span>${s.kind}</span></button>`).join('');drawSongs()}
function drawSongs(){const u=$('rd-songs');u.textContent='';MyMusic.list.forEach((t,i)=>{const li=document.createElement('li'),b=document.createElement('button'),x=document.createElement('button');b.textContent=t.name;b.className='song';if(i===MyMusic.i&&S.radio===8)b.setAttribute('aria-current','true');b.onclick=()=>{MyMusic.pick(i);S.radio=8;save();drawRadio()};x.textContent='Remove';x.setAttribute('aria-label','Remove '+t.name);x.onclick=()=>MyMusic.remove(i);li.append(b,x);u.append(li)});$('rd-next').hidden=MyMusic.list.length<2;$('rd-note').textContent=MyMusic.list.length?'Press N while driving for the next song. Songs stay on this device.':'Pick MP3 files from your device. They stay in this browser and are not uploaded.'}
MyMusic.changed=()=>{if(radioOpen)drawRadio()};MyMusic.load();
const donePicking=()=>{MyMusic.picking=false};$('rd-add').onclick=()=>{audio();MyMusic.picking=true;$('rd-file').click()};$('rd-file').onchange=e=>{donePicking();const f=[...e.target.files];e.target.value='';MyMusic.add(f)};$('rd-file').addEventListener('cancel',donePicking);addEventListener('focus',()=>setTimeout(donePicking,600));$('rd-next').onclick=()=>MyMusic.next();
for(const n of['dragover','drop'])addEventListener(n,e=>{e.preventDefault();if(n==='drop'&&e.dataTransfer?.files.length){audio();MyMusic.add([...e.dataTransfer.files])}});
function tune(i){S.radio=i;save();sfx('click',.5);drawRadio();if(i!==8||MyMusic.list.length)setTimeout(()=>radio(false),220)}
$('rd-list').onclick=e=>{const b=e.target.closest('button');if(b)tune(+b.dataset.i)};$('radio').addEventListener('pointerdown',e=>{if(e.target.id==='radio')radio(false)});$('t-radio').onclick=()=>P.car&&radio(!radioOpen);
function view(){S.fp=!S.fp;camPitch=S.fp?.05:.2;if(P.car)camYaw=P.car.h;save();$('fp').checked=S.fp}
$('t-view').onclick=view;$('fp').checked=S.fp;$('fp').onchange=()=>{if($('fp').checked!==S.fp)view()};
function action(){if(sell)return;if(Bob.action())return;if(nearBus()){if(heat>0)toast('Not with police about. Lose them first.','bad');else travelTo(busTo(),{bay:isHot()?'The bus rolls toward the sea until the sand is gone.':'The bus rolls downhill until the snow is gone.',snow:'The bus climbs until the rain turns to snow.',heat:'The bus heads south until the snow turns to sand.'}[busTo()]);return}if(Heist.action()||Bank.action())return;if(Josh.near())return Josh.chat();if(P.car)leaveCar();else if(atShop){if(heat>0)toast('Not with police outside. Lose them first.','bad');else openShop('Tool store',null)}else if(near)near.d.legend?steal(near):startPick(near)}
$('bcall').onclick=()=>{if(P.car||heat>0){$('bcall').textContent=P.car?'Get out of the car first':'Lose the police first';return}$('pause').hidden=true;mode='play';Bob.go()};$('bars').onclick=()=>Heist.skip();$('ring').onclick=()=>Josh.answer();$('cl-next').onclick=()=>Josh.next();$('jcall').onclick=()=>{if(P.car||heat>0){$('jcall').textContent=P.car?'Get out of the car first':'Lose the police first';return}$('pause').hidden=true;mode='play';Josh.callBack()};
function pause(){$('bcall').hidden=(S.bob||0)<6||!!Bob.stage||!!World.zone;$('jcall').hidden=!S.josh||!!World.zone||isSnow()||isHot()||!!Bob.stage;$('jcall').textContent=S.josh===3?'Replay the heist':'Call Josh';radio(false);if(mode==='pick')endPick();if(mode!=='play'&&mode!=='fly')return;pausedFrom=mode;mode='paused';unlock();$('pause').hidden=false}
function resume(){$('pause').hidden=true;mode=pausedFrom;lock()}
$('resume').onclick=resume;$('quit').onclick=()=>{$('pause').hidden=true;calm();if(P.car){drop(P.car);P.car=null}toMenu()};
const gfx=()=>{const g=S.gfx;R.shadows=g>0;R.fancy=g>0;R.scale=min(devicePixelRatio||1,[.8,1.25,2][g])*[.8,1,1][g];R.far=[700,1000,1400][g];R.detail=[30,62,130][g];autoS=1};let autoS=1;
for(const[i,k]of[['vol','vol'],['rvol','rvol'],['fx','fx'],['sens','sens'],['gfx','gfx']]){$(i).value=S[k];$(i).oninput=()=>{S[k]=+$(i).value;if(k==='gfx')gfx();save()}}gfx();
// ---- save files: download one, bring one back. Volume, graphics and look speed stay as set on this device
const Saves={next:null,
  line:s=>`${s.stolen} stolen, ${money(s.cash)} in hand, ${Object.values(s.up).reduce((a,b)=>a+b,0)} upgrades`,
  // only known fields with sensible values get in, so a damaged or edited file cannot break the game
  read(text){let d;try{d=JSON.parse(text)}catch{return null}const s=d?.game==='tumbler-bay'?d.save:d;if(!s||typeof s!=='object'||!Number.isFinite(s.cash)||!s.up||typeof s.up!=='object')return null;
    const n=(v,a,b)=>Number.isFinite(v)?clamp(floor(v),a,b):a,o=fresh();o.cash=n(s.cash,0,1e9);o.picks=n(s.picks,0,9999);o.stolen=n(s.stolen,0,1e6);o.best=n(s.best,0,1e9);o.josh=n(s.josh,0,3);o.bob=n(s.bob,0,6);for(const k in o.up)o.up[k]=n(s.up[k],0,3);
    for(const c of[...CARS,LEGEND]){const v=n(s.got?.[c.id],0,1e6);if(v)o.got[c.id]=v}o.heat=s.heat===true;o.snow=s.snow===true||o.heat;o.city=s.city==='heat'&&o.heat?'heat':s.city==='snow'&&o.snow?'snow':'bay';if(CARS.some(c=>c.id===s.order))o.order=s.order;return o},
  pack:()=>JSON.stringify({game:'tumbler-bay',version:1,saved:new Date().toISOString(),save:S}),
  out(){save();const d=new Date(),p=v=>String(v).padStart(2,'0'),a=document.createElement('a'),name=`tumbler-bay-save-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.json`;a.href=URL.createObjectURL(new Blob([this.pack()],{type:'application/json'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);this.show('Your save file',`Look for ${name} in your downloads. If it is not there, press Copy save, then paste the text into Import save on your other site.`,null,'out')},
  show(t,x,next=null,kind=''){this.next=next;const b=$('sv-box');b.hidden=!kind;b.readOnly=kind==='out';b.value=kind==='out'?this.pack():'';b.placeholder=kind==='in'?'Paste copied save text here':'';$('sv-copy').hidden=kind!=='out';$('sv-copy').textContent='Copy save';$('sv-file-go').hidden=$('sv-paste').hidden=kind!=='in';$('sv-title').textContent=t;$('sv-text').textContent=x;$('sv-yes').hidden=!next;$('sv-no').textContent=next||kind==='in'?'Cancel':'OK';$('saves').hidden=false;$('sv-no').focus()},
  close(){this.next=null;$('saves').hidden=true},
  ask(){this.show('Import a save','Choose your save file, or paste the text from Copy save.',null,'in')},
  async copy(){const b=$('sv-box');b.focus();b.select();let ok=false;try{await navigator.clipboard.writeText(b.value);ok=true}catch{try{ok=document.execCommand('copy')}catch{}}$('sv-copy').textContent=ok?'Copied':'Now press Ctrl+C or Cmd+C'},
  async pick(f){if(f)this.check(f.size<1e6?await f.text().catch(()=>''):'')},
  check(text){const s=this.read(text.trim());if(!s)return this.show('That save did not work','It is not a full Tumbler Bay save. Try the file from Download save, or copy the text again. Your game has not changed.');this.show('Use this save?',`In the file: ${this.line(s)}. It replaces the game you have now: ${this.line(S)}.`,s)},
  use(){const s=this.next;if(!s)return;const{vol,rvol,radio,fx,sens,gfx,fp}=S;S={...s,vol,rvol,radio,fx,sens,gfx,fp};save();CITY.heat=S.heat;toMenu();loadCity(S.city);toMenu();this.show('Save loaded',`${this.line(S)}. Press ${$('play').textContent} to play.`)}};
for(const b of document.querySelectorAll('.sv-out'))b.onclick=()=>Saves.out();for(const b of document.querySelectorAll('.sv-in'))b.onclick=()=>Saves.ask();$('sv-file-go').onclick=()=>{$('sv-file').value='';$('sv-file').click()};$('sv-paste').onclick=()=>Saves.check($('sv-box').value);$('sv-copy').onclick=()=>Saves.copy();
$('sv-file').onchange=e=>Saves.pick(e.target.files[0]);$('sv-yes').onclick=()=>Saves.use();$('sv-no').onclick=()=>Saves.close();
addEventListener('keydown',e=>{if($('saves').hidden)return;if(e.code==='Escape'){Saves.close();e.preventDefault()}e.stopImmediatePropagation()},true);
let wipe=0;$('reset').onclick=()=>{if(!wipe){wipe=1;$('reset').textContent='Press again to erase';setTimeout(()=>{wipe=0;$('reset').textContent='Erase progress'},3000);return}const{vol,rvol,radio,fx,sens,gfx}=S;S={...fresh(),vol,rvol,radio,fx,sens,gfx};save();wipe=0;$('reset').textContent='Erase progress';CITY.heat=false;loadCity('bay');toMenu()};

function place(){World.zone=null;Heist.reset();Bank.reset();Bob.reset();const g=World.garages[2];P.x=g.x+3.5;P.z=g.z+22;P.h=2.4;camYaw=2.5;P.car=null;sell=null;cars=[];calm();{const c=newCar(S.stolen?weighted('T'):carById(S.order),g.x+8.5,g.z+15,-.95,'parked');c.order=c.d.id===S.order;c.col=rgb(0xd9402b)}peds=[];fillParking(true);for(let i=0;i<9;i++)spawnTraffic(true)}
function toMenu(){mode='menu';place();$('menu').hidden=false;$('pause').hidden=true;$('m-stats').textContent=S.stolen?`${S.stolen} stolen, ${money(S.cash)} in hand, ${CARS.filter(c=>S.got[c.id]).length} of 8 models${S.got.borealis?', and the Borealis':''}`:'Eight models to steal. Six lock picks in your pocket.';$('play').textContent=S.stolen?'Keep stealing':'Start stealing'}
$('play').onclick=()=>{audio();$('menu').hidden=true;mode='play';lock();toast(coarse?'Walk to a parked car and tap Steal.':'Walk to a parked car and press E to pick its lock.')};

// ---------- step ----------
function step(dt){
  time+=dt;Bank.step(dt);if(mode==='fly'||mode==='cut'){Heist.step(dt);return}if(mode==='paused'||mode==='shop'||mode==='card'||mode==='call'||mode==='load'||mode==='hack')return;
  const play=mode==='play',menu=mode==='menu';
  if(radioOpen&&!P.car)radio(false);if(P.car){const c=P.car;let thr=(down('KeyW','ArrowUp')?1:0)-(down('KeyS','ArrowDown')?1:0),st=(down('KeyD','ArrowRight')?1:0)-(down('KeyA','ArrowLeft')?1:0);if(touch.y||touch.x){thr=abs(touch.y)>.25?-Math.sign(touch.y):.0;st=clamp(touch.x*1.3,-1,1);if(!thr&&abs(touch.x)>.3)thr=.7}if(sell){thr=0;st=0}
    {const L=c.fly?0:S.up.nitro,on=L&&c.hp>0&&thr>0&&(down('ShiftLeft','ShiftRight')||touch.nos)&&(P.nos??1)>(c.nos?0:.12);c.nos=!!on;c.boost=on?1.3+L*.03:1;P.nos=clamp((P.nos??1)+(on?-dt/(1.3+L*.8):dt/9),0,1);if(on){for(const s of[-1,1])if(random()<.8)parts.length<380&&parts.push({x:c.x-sin(c.h)*c.d.L*.52+cos(c.h)*s*c.d.W*.5,y:(c.y||0)+.36,z:c.z-cos(c.h)*c.d.L*.52-sin(c.h)*s*c.d.W*.5,vx:c.vx*.55-sin(c.h)*4,vy:.3,vz:c.vz*.55-cos(c.h)*4,r:.12,g:.5,b:1,s:.24,t:0,l:.22,g2:0,f:1});shake=max(shake,.06);if(!(P.nosT>0)){P.nosT=.5;sfx('rocket',.16)}}P.nosT=(P.nosT||0)-dt;if(S.up.repair&&!seen&&c.hp>0)c.hp=min(c.max,c.hp+dt*(1.4+S.up.repair*1.7))}
    if(c.fly)Bank.fly(c,thr,st,dt);else drive(c,c.hp>0?thr:0,st,down('Space')||touch.run||!!sell,dt);P.x=c.x;P.z=c.z;P.h=c.h;if(c.hp<c.max*.35&&random()<.3)smoke(c);
    if(c.hp<=0){c.vx*=.6;c.vz*=.6;leaveCar();if(P.car){P.car=null}c.kind='wreck';toast(`The ${c.d.name} is wrecked. Run.`,'bad')}}
  else if(play){let f=(down('KeyW','ArrowUp')?1:0)-(down('KeyS','ArrowDown')?1:0)-touch.y,s=(down('KeyD','ArrowRight')?1:0)-(down('KeyA','ArrowLeft')?1:0)+touch.x;const l=hypot(f,s),run=down('ShiftLeft','ShiftRight')||touch.run;let v=0;
    if(l>.15){v=(run?8.6:4.8)*(1+S.up.shoes*.11);const dx=(sin(camYaw)*f-cos(camYaw)*s)/l,dz=(cos(camYaw)*f+sin(camYaw)*s)/l;P.h+=angDiff(Math.atan2(dx,dz),P.h)*min(1,dt*12);P.x+=dx*v*dt;P.z+=dz*v*dt}
    if(S.fp)P.h=camYaw;P.sp+=(v-P.sp)*min(1,dt*10);P.walk+=P.sp*dt*1.9;collide(P,.38);
    for(const c of cars){if(c.y>zoneY()+2.5)continue;const fx=sin(c.h),fz=cos(c.h),a=clamp((P.x-c.x)*fx+(P.z-c.z)*fz,-c.d.L/2+c.d.W*.8,c.d.L/2-c.d.W*.8),ex=P.x-c.x-fx*a,ez=P.z-c.z-fz*a,d=hypot(ex,ez)||.01,r=c.d.W+.4;if(d<r){P.x+=ex/d*(r-d);P.z+=ez/d*(r-d);const v=hypot(c.vx,c.vz);if(v>6&&!P.hurt){P.hurt=1;flash=.4;shake=.5;P.x+=ex/d*1.5;P.z+=ez/d*1.5;sfx('crash',.4)}}}P.hurt=max(0,(P.hurt||0)-dt)}
  if(mode==='pick')pickStep(dt);
  if(!World.zone)for(const c of cars.slice()){if(c.kind==='traffic')traffic(c,dt);else if(c.kind==='cop')cop(c,dt);else if(c.kind!=='player'){if(hypot(c.vx,c.vz)>.05)drive(c,0,0,true,dt);if(c.kind==='wreck'){if(random()<.25)smoke(c);if(ndist(c,P)>90)drop(c)}if(c.alarm>0)c.alarm-=dt}}
  if(!World.zone)carHits();if(!menu&&!Bob.stage){if(!sell)police(dt);garages(dt)}if(mode==='shop'||mode==='card')return;if(play)Josh.tick(dt);if(mode==='play'||mode==='pick'){Heist.tick(dt);Bank.tick(dt);if(mode!=='load')Bob.tick(dt)}if(mode==='load')return;
  spawnT-=dt;if(spawnT<=0&&!World.zone){spawnT=.6;fillParking();spawnTraffic()}
  // the closest car you can break into
  atShop=null;if(play&&!P.car){const s=nearStore();if(ndist(s,P)<2.6&&!World.zone&&!Bob.meet())atShop=s}
  near=null;if(play&&!P.car&&!atShop){let b=2.1;for(const c of cars)if(c.kind==='parked'){const fx=sin(c.h),fz=cos(c.h),a=clamp((P.x-c.x)*fx+(P.z-c.z)*fz,-c.d.L/2,c.d.L/2),d=hypot(P.x-c.x-fx*a,P.z-c.z-fz*a)-c.d.W;if(d<b){b=d;near=c}}}
  // people
  for(const p of peds)if(ndist(p,P)>120)p.gone=true;peds=peds.filter(p=>!p.gone);
  while(peds.length<22&&!World.zone){const a=random()*6.3,r=(menu||time<1?10:55)+random()*55,x=clamp(P.x+sin(a)*r,1,SIZE-1),z=clamp(P.z+cos(a)*r,1,SIZE-1);peds.push({b:blockAt(x,z),u:random()*184,dir:random()<.5?1:-1,x,z,h:0,walk:random()*9,v:1.2+random()*.7,dz:0,dx:0,sc:.94+random()*.11,...makeLook()})}
  for(const p of peds){const i=p.b%N,j=floor(p.b/N);p.rest=p.fear>0?0:p.rest>0?p.rest-dt:random()<dt*.025?2+random()*4:0;const go=p.rest>0?0:1;p.amp=(p.amp??1)+(go-(p.amp??1))*min(1,dt*6);p.u=(p.u+p.dir*p.v*go*dt*(p.fear>0?3:1)+184)%184;const e=floor(p.u/46),k=p.u%46-23,[lx,lz,h]=[[k,-23,PI/2],[23,k,0],[-k,23,-PI/2],[-23,-k,PI]][e];p.h+=angDiff(p.fear>0&&hypot(p.dx,p.dz)>.6?Math.atan2(p.dx,p.dz):h+(p.dir<0?PI:0),p.h)*min(1,dt*8);p.fear=max(0,(p.fear||0)-dt);
    p.x=(i+.5)*Q+lx+p.dx;p.z=(j+.5)*Q+lz+p.dz;p.walk+=p.v*go*dt*(p.fear>0?5:2);
    for(const c of cars){const s=hypot(c.vx,c.vz);if(s<5||c.y>3)continue;const ex=p.x-c.x,ez=p.z-c.z,d=hypot(ex,ez);if(d<7){p.fear=2.5;const q=(7-d)*4*dt+(d<2.6?.7:0);p.dx=clamp(p.dx+ex/d*q,-5,5);p.dz=clamp(p.dz+ez/d*q,-5,5)}}if(!(p.fear>0)){p.dx*=1-dt;p.dz*=1-dt}}
  for(const p of World.props){if(p.fly&&!p.done){const f=p.fly;f.vy-=14*dt;p.x+=f.vx*dt;p.z+=f.vz*dt;p.y+=f.vy*dt;p.p=min(PI/2,p.p+f.w*dt);p.h=f.a;if(p.y<.2){p.y=.2;f.vy*=-.3;f.vx*=.8;f.vz*=.8;if(p.p>=PI/2&&hypot(f.vx,f.vz)<.4)p.done=true}if(!p.ox){p.ox=p.x;p.oz=p.z}}if(p.jet>0){p.jet-=dt;for(let i=0;i<2;i++)parts.length<200&&parts.push({x:p.ox||p.x,y:.3,z:p.oz||p.z,vx:random()*2-1,vy:9+random()*2,vz:random()*2-1,r:.7,g:.85,b:.9,s:.2,t:0,l:1.3,g2:12})}}
  for(const q of parts){q.t+=dt;q.vy-=q.g2*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt}parts=parts.filter(q=>q.t<q.l&&q.y>-.1);for(const s of skids)s.t-=dt;skids=skids.filter(s=>s.t>0);
  shake=max(0,shake-dt*1.6);flash=max(0,flash-dt);lookT+=dt}

// ---------- camera and drawing ----------
function camera(dt){
  if(Heist.cam(dt))return;
  if(mode==='menu'){// a slow look along the street in front of the chop shop
    const a=PI*.86+sin(time*.12)*.22,g=World.garages[2];const n=innerWidth<760;eye=[g.x+3+sin(time*.12)*2.5,1.7,g.z+(n?27:24)];tgt=[g.x+(n?4:.6)+sin(time*.12),n?1.5:3.1,g.z+2];return}
  const c=P.car;R.near=S.fp?.07:.25;
  if(S.fp){let e,yaw=camYaw,pt=camPitch;
    if(c){camYaw+=angDiff(c.h,offH);offH=c.h;if(lookT>1.1){camYaw+=angDiff(c.h,camYaw)*min(1,dt*5);camPitch+=(.05-camPitch)*min(1,dt*3)}const o=clamp(angDiff(camYaw,c.h),-2.5,2.5);camYaw=c.h+o;yaw=camYaw+(down('KeyB')?PI:0);pt=camPitch;
      const m=mat4.trs(c.x,c.y,c.z,c.h,c.pitch,c.roll),q=driverEye(c.d);e=[0,1,2].map(i=>m[i]*q[0]+m[4+i]*q[1]+m[8+i]*q[2]+m[12+i]);pt+=c.pitch*.7}
    else{const f=.09,b=pick?-.36:sin(P.walk*2)*.022*min(1,P.sp/5);if(pick){yaw=P.h-.12;pt=.62}e=[P.x+sin(P.h)*f,1.74+b+zoneY(),P.z+cos(P.h)*f]}
    if(shake>0)for(let i=0;i<3;i++)e[i]+=(random()-.5)*shake*.12;
    eye=e;tgt=[e[0]+sin(yaw)*cos(pt),e[1]-sin(pt),e[2]+cos(yaw)*cos(pt)];P.wasPick=0;R.fov=c?1.2+min(.15,hypot(c.vx,c.vz)*.003):1.2;return}
  if(c)offH=c.h;if(c&&lookT>1.1){const v=c.vf||0;camYaw+=angDiff(v<-2?c.h:Math.atan2(sin(c.h)*8+c.vx*.35,cos(c.h)*8+c.vz*.35),camYaw)*min(1,dt*4.2);camPitch+=(.2-camPitch)*min(1,dt*1.5)}
  let d=c?6.6+c.d.L*.35+hypot(c.vx,c.vz)*.055:4.6,by=c?(c.fly||c.y>.5?c.y:0):zoneY(),hh=(c?1.7:1.75)+by,ty=hh,tx=P.x,tz=P.z,yaw=camYaw,pt=camPitch;
  if(pick){const k=pick.c;yaw=P.h+.75;d=3.1;pt=.18;tx=lerp(P.x,k.x,.4);tz=lerp(P.z,k.z,.4);ty=.45}else if(!c){tx-=cos(camYaw)*.5;tz+=sin(camYaw)*.5}
  const e=[tx-sin(yaw)*cos(pt)*d,ty+sin(pt)*d+(c?.7:.1),tz-cos(yaw)*cos(pt)*d],k=ray(tx,ty,tz,...e,.35);let kk=max(.18,k);if(!c&&!pick)for(let i=3;i<=12&&i/12<kk;i++){const q=i/12,x=lerp(tx,e[0],q),y=lerp(ty,e[1],q),z=lerp(tz,e[2],q);if(cars.some(o=>{const X=x-o.x,Z=z-o.z;if(X*X+Z*Z>12||y>o.d.T+.3)return 0;return abs(X*sin(o.h)+Z*cos(o.h))<o.d.L/2+.3&&abs(X*cos(o.h)-Z*sin(o.h))<o.d.W+.3})){kk=max(.2,(i-1)/12);break}}if(e[1]<.4+by*(c?0:1))e[1]=.4+by*(c?0:1);
  const w=[lerp(tx,e[0],kk),lerp(ty,e[1],kk)+(1-kk)*(c?3:.6),lerp(tz,e[2],kk)],s=pick?min(1,dt*7):P.wasPick>0?min(1,dt*7+(1-P.wasPick/.6)**2):1;eye=eye.map((v,i)=>lerp(v,w[i],s));tgt=tgt.map((v,i)=>lerp(v,[tx,ty,tz][i],s));if(pick)P.wasPick=.6;else if(P.wasPick>0)P.wasPick-=dt;else P.wasPick=0;
  if(shake>0)for(let i=0;i<3;i++)eye[i]+=(random()-.5)*shake*.5;
  R.fov=1.02+(c?min(.28,hypot(c.vx,c.vz)*.0055):0)}
// one lit lamp per light: 0 green, 1 amber, 2 red. axis 0 is north-south traffic
const lightAt=(node,axis)=>{const t=(time+node*5.3)%17;return axis===0?(t<6.5?0:t<8.2?1:2):(t>=8.5&&t<15?0:t>=15&&t<16.7?1:2)};
function person(x,z,h,walk,amp,shirt,pant,sc,mesh,crouch=0,reach=0,skin=.35,bare=0,o={}){
  const y=groundY(x,z),far=(x-eye[0])**2+(z-eye[2])**2>[160,900,2000][S.gfx],L=far?M.low:M.near,s=sin(walk)*amp,c=cos(walk)*amp,W=o.wide||1,
    b=mat4.trs(x,y+abs(cos(walk))*.032*amp-crouch*.4*sc+(o.fall||0)*.13,z,h+s*.05,(o.fall||0)*PI*.5,s*.018,sc*W,sc,sc*W),lean=.11*amp+crouch*.3,top=mat4.mul(b,mat4.trs(0,.92*(1-cos(lean)),-.92*sin(lean),-s*.16,lean)),br=amp<.1?sin(time*2+x)*.012:0;
  if(mesh!=null)R.put(mesh===-1?L.hood:L.bodies[mesh],top,...shirt,skin);R.put(L.hip,b,...pant,skin);R.put(M.blob,mat4.trs(x,y+.035,z,h,0,0,.85,1,.85+amp*.5),1,1,1,S.gfx?.26:.7);
  const limb=(q,A,B,lx,ly,len,p,r,k,ca,cb)=>{const u=mat4.mul(q,mat4.trs(lx,ly,0,0,p,r));R.put(A,u,...ca,skin);R.put(B,mat4.mul(u,mat4.trs(0,-len,0,0,k)),...cb,skin)},shin=L.shins[o.leg||0];
  limb(b,L.thigh,shin,.088,.9,.42,s*.62-crouch*2.1,0,.06+max(0,-c)*1.15+crouch*2.9,pant,pant);limb(b,L.thigh,shin,-.088,.9,.42,-s*.62-crouch*.5,0,.06+max(0,c)*1.15+crouch*2.2,pant,pant);
  const sh=STYLES[mesh]?.w?.168:.186,F=mesh===-1||o.glove?L.glove:L.fores[bare],ph=o.phone||0;if(o.wound){for(const e of[-1,1])R.put(M.wound,mat4.mul(top,mat4.trs(.035,1.2,e*.004,e>0?0:PI,0,0,o.wound,o.wound,1)));for(const e of[-1,1])R.put(M.hole,mat4.mul(top,mat4.trs(.035,1.2,e*.004,e>0?0:PI)))}
  if(o.aim!=null){const k=o.aim,p=-.35-k*1.12;for(const e of[1,-1])limb(top,L.upper,F,e*sh,1.392,.27,p,-e*.33*k,-.5+.4*k,shirt,shirt);R.put(M.gun,mat4.mul(top,mat4.trs(0,lerp(1.0,1.4,k),lerp(.4,.6,k),0,(1-k)*.9)));return}
  if(o.carry){const p=-s*.2,q=mat4.mul(top,mat4.trs(sh,1.392,0,0,p,.13));limb(top,L.upper,F,sh,1.392,.27,p,.13,-.06,shirt,shirt);R.put(M.case,mat4.mul(mat4.mul(q,mat4.trs(0,-.585,.03,PI/2)),mat4.mul(mat4.trs(0,0,0,0,-PI/2),mat4.trs(0,-.085,-.282))))}else limb(top,L.upper,F,sh,1.392,.27,-s*.65-reach*.95,.09+br,-.16-amp*.75-reach*.5,shirt,shirt);limb(top,L.upper,F,-sh,1.392,.27,ph?-.55:s*.65-reach*1.1,-.09-br,ph?-1.75:-.16-amp*.75-reach*.35,shirt,shirt)}
function draw(){const near2=[0,900,2500][S.gfx],farM=(k,x,z)=>(x-eye[0])**2+(z-eye[2])**2>near2&&M[k+'_far']||M[k];
  const lim=S.gfx?210:130,ex=eye[0],ez=eye[2];
  for(const c of cars){if(hypot(c.x-ex,c.z-ez)>330)continue;const d=c.d,b=mat4.trs(c.x,c.y,c.z,c.h,c.pitch,c.roll),t=c.dead||c.hp<=0?[.12,.12,.12]:c.col,a=d.police?(heat>0&&c.hp>0?1:0):c.brake?1:.15;const ins=S.fp&&c===P.car&&mode!=='menu';if(ins){const k=d.id+'_in';if(!M[k])M[k]=R.upload(carMesh(d,1),1);const[ex2,,]=driverEye(d),z3=d.cab[3],v=abs(c.vf||0);
      const[,ey]=driverEye(d),wy=ey-.31,wm=mat4.mul(b,mat4.trs(ex2,wy,z3-.66,0,.3,c.steer*.6)),gz=z3-.529,dial=(x,r)=>R.put(M.needle,mat4.mul(b,mat4.trs(ex2+x,d.B+.066,gz,0,0,r)));R.put(M.steer,wm,1,1,1,.35);
      for(const s of[-1,1]){const q=[0,1,2].map(i=>wm[i]*s*.197+wm[4+i]*-.028+wm[8+i]*-.024+wm[12+i]),t=[0,1,2].map(i=>b[i]*(ex2+s*.27)+b[4+i]*(ey-.62)+b[8+i]*(z3-1.13)+b[12+i]),dx=t[0]-q[0],dy=t[1]-q[1],dz=t[2]-q[2];R.put(M.sleeve,mat4.trs(q[0],q[1],q[2],Math.atan2(dx,dz),-Math.asin(dy/hypot(dx,dy,dz))),...rgb(0xd9402b),.35)}
      dial(.078,lerp(-2.2,2.2,min(1,v/(d.top*1.25))));dial(-.078,lerp(-2.2,1.9,v<1?.08:.25+(v%13)/17))}
    const body=ins?M[d.id+'_in']:farM(d.id,c.x,c.z);
    if(body===M[d.id]){R.put(M[d.id+'_glass'],b);if(c.hp>0&&(c.kind==='traffic'||c.kind==='cop'||c===P.car)){// someone at the wheel
      const q=driverEye(d),me=c===P.car,k=c.id*1e4|0,sh=me?rgb(0xd9402b):d.police?rgb(0x22364f):rgb(PAINTS[k%PAINTS.length]),sk=me?.35:(k%7)/7,o=mat4.mul(b,mat4.trs(q[0],q[1]-1.665,q[2]-.05));R.put(me?M.hood:M.bodies[d.police?0:[0,1,3,5,7,8][k%6]],o,...sh,sk);
      for(const s of[-1,1]){const u=mat4.mul(o,mat4.trs(s*.187,1.395,0,0,-.55,s*.1));R.put(M.upper,u,...sh,sk);R.put(M.fore[0],mat4.mul(u,mat4.trs(0,-.27,0,0,-.95,-s*.25)),...sh,sk)}}}
    R.put(body,b,...t,c.alarm>0?(sin(time*18)>0?1:0):a);
    const f=mat4.trs(c.x,c.y,c.z,c.h);if((c.x-ex)**2+(c.z-ez)**2<8000&&!c.fly)R.put(M.blob,mat4.trs(c.x,c.y+.03,c.z,c.h,0,0,d.W*2.75,1,d.L*1.12),1,1,1,S.gfx?.62:.8);for(const s of[-1,1])for(const z of[-1,1])R.put(body===M[d.id]||ins?M.wheel:M.wheel_far,mat4.mul(f,mat4.trs(s*(d.W-.06),d.R,z*d.ax,(s<0?0:PI)+(z>0?-c.steer*.45:0),(s<0?1:-1)*c.spin,0,1,1,1).map((v,i)=>i<12&&i%4<3?v*(i<4?1:d.R):v)))}
  if(!P.car&&mode!=='menu'&&!Heist.hide&&mode!=='fly')person(P.x,P.z,P.h,P.walk,clamp(P.sp/6,0,1),rgb(0xd9402b),rgb(0x22303a),1,S.fp&&mode!=='cut'?null:-1,pick&&!S.fp?.55:Heist.kneel,pick?1:Bob.hands*2.7,.35,0,{glove:1});if(!P.car&&S.fp&&mode!=='menu'&&mode!=='cut'&&mode!=='fly')R.put(M.hoodShadow,mat4.trs(P.x,.1+zoneY(),P.z,P.h));
  for(const s of World.stores)if(hypot(s.x-ex,s.z-ez)<90)person(s.x,s.kz,sin(time*.4)*.2,0,0,rgb(0xe9e2d2),rgb(0x2b3138),1.03,4,0,.45+.1*sin(time*.9),.55,0,{leg:1});
  for(const n of World.npcs)if(!n.hide&&hypot(n.x-ex,n.z-ez)<70)person(n.x,n.z,n.h,n.walk||0,n.amp||0,rgb(n.shirt),rgb(n.pant),1.02,n.k,0,n.reach+.12*sin(time*3+n.x),n.skin,1,{glove:1,leg:1});
  for(const g of World.garages){const k=max(.05,1-g.open);R.put(M.door,mat4.trs(g.x,4.95-4.8*k,g.zf-.25,0,0,0,1,k,1))}
  for(const p of peds)if(hypot(p.x-ex,p.z-ez)<120)person(p.x,p.z,p.h,p.walk,p.fear>0?1:.55*(p.amp??1),p.shirt,p.pant,p.sc,p.k,0,0,p.skin,p.bare,p);
  for(const p of World.props){if(abs(p.x-ex)>lim||abs(p.z-ez)>lim)continue;if((p.t==='tree'||p.t==='pine'||!S.gfx)&&!p.fly&&(p.x-ex)**2+(p.z-ez)**2<3600){const w=p.t==='tree'?2.6*p.s:p.t==='pine'?2.4*p.s:.9;R.put(M.blob,mat4.trs(p.x,p.y+.03,p.z,0,0,0,w,1,w),1,1,1,.42)}if(p.t==='signal'&&!p.fly&&(p.x-ex)**2+(p.z-ez)**2<16000){const l=lightAt(p.node,p.axis),q=mat4.trs(p.x,p.y,p.z,p.h),c=[[.1,1,.35],[1,.62,.08],[1,.1,.06]][l];for(const[x,y,z]of[[-3.3,5,.13],[0,2.9,.29]])R.put(M.bulb,mat4.mul(q,mat4.trs(x,y+(l-1)*.28,z)),...c)}
    R.put((p.x-ex)**2+(p.z-ez)**2>[0,480,1500][S.gfx]&&M[p.t+'_far']||M[p.t],mat4.trs(p.x,p.y,p.z,p.h,p.p,0,p.s))}
  for(const q of parts){const k=q.s*(.5+q.t/q.l)*(1-(q.t/q.l)**3);R.put(q.f?M.fire:M.puff,mat4.trs(q.x,q.y,q.z,0,0,0,k),q.r,q.g,q.b)}
  Heist.draw();Bank.draw();Bob.draw();
  for(const s of skids)R.put(M.skid,mat4.trs(s.x,.035,s.z,s.h,0,0,.2,1,s.l),1,1,1,min(1,s.t/4));
  if(mode!=='menu')for(const g of World.garages){if(ndist(g.pad,P)<17)continue;const r=2.6+sin(time*3)*.1;R.put(M.beam,mat4.trs(g.pad.x,.12,g.pad.z,0,0,0,r,1,r),.95,.62,.1,1)}
  if(mode!=='menu')for(const s of World.stores)if(ndist(s,P)>15)R.put(M.beam,mat4.trs(s.x,.12,s.z,0,0,0,.9,1,.9),.1,.7,.62,1);
  if(near)R.put(M.arrow,mat4.trs(near.x,near.d.T+.55+sin(time*4)*.12,near.z,time*2,0,0,.6));
  for(const c of cars)if(c.order&&c.kind==='parked'&&mode!=='menu')R.put(M.beam,mat4.trs(c.x,.1,c.z,0,0,0,1.2,1,1.2),.85,.15,.1,.9);
  isSnow()?drawSnow(ex,ez):isHot()?drawHeat(ex,ez):drawOutside(ex,ez);R.lazy=S.gfx<2;const nf=mode==='menu'?[tgt[0]+4,0,tgt[2]+4]:[P.x+sin(camYaw)*11,0,P.z+cos(camYaw)*11];if(mode==='fly'||mode==='cut'&&petrel.y>4)nf[0]=petrel.x,nf[1]=petrel.y,nf[2]=petrel.z;if(P.car?.fly)nf[1]=P.car.y;else if(World.zone?.y)nf[1]=World.zone.y;R.nearFocus=nf;R.render(eye,tgt,[P.x+sin(camYaw)*55,0,P.z+cos(camYaw)*55],time)}

// ---------- HUD ----------
const mm=$('map'),mc=mm.getContext('2d'),base=document.createElement('canvas');function drawMapBase(){const s=2;base.width=base.height=(SIZE+40)*s;const g=base.getContext('2d');g.scale(s,s);g.fillStyle=isHot()?'#c08a54':isSnow()?'#7fa3bb':'#17484c';g.fillRect(0,0,999,999);g.fillStyle='#0b1c1f';g.fillRect(7,7,SIZE+26,SIZE+26);const K=isHot()?{P:'#a8a05a',L:'#8a7a62',G:'#e8b21c',O:'#7a4fb0',T:'#5f8f96',I:'#a07a52',H:'#c79a64',X:'#2fb5a4',S:'#b9754a',M:'#a8623e'}:isSnow()?{B:'#d8c48a',F:'#4a6f94',Y:'#c9a04c',P:'#b9cbd2',L:'#7d8894',G:'#e8b21c',T:'#6f93b5',I:'#8f98a6',H:'#a9b8c4',X:'#2fb5a4',S:'#b39a8c',M:'#a58b86',A:'#d9604b'}:{P:'#6d8f45',L:'#6a6a5c',G:'#e8b21c',T:'#4f7f80',I:'#8a7a58',H:'#7d8a5a',X:'#2fb5a4',S:'#a08158',M:'#8f7356'};for(let j=0;j<N;j++)for(let i=0;i<N;i++){g.fillStyle=K[MAP[j][i]];g.fillRect(20+i*Q+8,20+j*Q+8,48,48);if(MAP[j][i]==='S'){g.fillStyle='#0b1c1f';g.fillRect(20+i*Q+8,20+j*Q+27,48,10)}}}drawMapBase();
function map(){const D=min(2,devicePixelRatio||1),w=mm.clientWidth*D|0;if(!w)return;if(mm.width!==w)mm.width=mm.height=w;const g=mc,z=w/190;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,w);g.save();g.beginPath();g.arc(w/2,w/2,w/2-1,0,7);g.clip();g.fillStyle=isHot()?'#c08a54':'#17484c';g.fillRect(0,0,w,w);g.translate(w/2,w*.6);
  g.rotate(camYaw-PI);g.scale(z,z);g.translate(-P.x,-P.z);g.drawImage(base,-20,-20,SIZE+40,SIZE+40);
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};for(const c of cars){if(c.kind==='parked'&&!c.order)dot(c.x,c.z,1.7,'#efe9da');if(c.kind==='cop'&&c.hp>0&&heat>0)dot(c.x,c.z,4.6,floor(time*5)%2?'#ff4a35':'#5b9bff')}
  const pin=(o,c,r)=>{let dx=o.x-P.x,dz=o.z-P.z,d=hypot(dx,dz),m=74;if(d>m){dx*=m/d;dz*=m/d}dot(P.x+dx,P.z+dz,r+1.6,'#0b1c1f');dot(P.x+dx,P.z+dz,r,c)};const o=cars.find(c=>c.order&&c.kind==='parked');if(o&&!P.car)pin(o,'#ff5a40',5);pin(nearest().pad,'#ffd04a',6);if(!P.car)pin(nearStore().front,'#4fe0cc',5);if(!P.car&&World.bus&&(S.snow||S.josh===3||S.heat))pin(World.bus,'#c9b6ff',5);if(Bob.stage==='hot'&&World.den)pin({x:World.den.apron[0],z:World.den.apron[1]},'#3dff8a',7);if(Bob.stage==='escape'){const w=Bob.way();pin(w,'#3dff8a',7);for(const h of Bob.helis)pin(h,floor(time*5)%2?'#ff4a35':'#ffd04a',4)}if(Bob.stage==='fly'){pin({x:World.pines.lz[0],z:World.pines.lz[1]},'#3dff8a',7);for(const h of Bob.helis)pin(h,floor(time*5)%2?'#ff4a35':'#ffd04a',4)}else if(!P.car&&!Bob.stage&&Bob.ready())pin(Bob.store(),'#ff9a3c',5.5);if(!P.car&&World.bank){const b=World.bank;pin(b,'#7fe39a',6.5);let dx=b.x-P.x,dz=b.z-P.z,d=hypot(dx,dz);if(d>74){dx*=74/d;dz*=74/d}g.save();g.translate(P.x+dx,P.z+dz);g.rotate(PI-camYaw);g.fillStyle='#0b1c1f';g.font='800 12px "Barlow Condensed",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('$',0,.5);g.restore()}g.restore();
  g.save();g.translate(w/2,w*.6);g.rotate(camYaw-P.h);g.fillStyle='#fff';g.beginPath();const k=w*.045;g.moveTo(0,-k*1.3);g.lineTo(k*.85,k);g.lineTo(0,k*.5);g.lineTo(-k*.85,k);g.fill();g.restore()}
let shown={};const put=(i,v)=>{if(shown[i]!==v){shown[i]=v;$(i).textContent=v}},vis=(i,v)=>{if(shown['h'+i]!==v){shown['h'+i]=v;$(i).hidden=!v}};
$('heat').innerHTML='<i></i>'.repeat(5);
function hud(dt){
  const on=mode==='play'||mode==='pick'||mode==='fly';vis('hud',on);Heist.hud();if(!on)return;put('cash',money(S.cash));put('picks',S.picks+(S.picks===1?' pick':' picks'));const c=P.car;vis('dash',!!c);vis('t-radio',!!c);
  vis('t-nos',!!c&&(S.up.nitro>0||!!c.fly));vis('t-fly',!!c&&!!c.d.legend&&!c.fly);put('t-nos',c?.fly?'Down':'Nitro');if(c){vis('nosb',S.up.nitro>0);$('nos').style.width=(P.nos??1)*100+'%';put('speed',String(Math.round(abs(c.vf||0)*2.6)));put('carname',c.fly?`${c.d.name}, ${Math.round(c.y)} m up`:c.d.name);put('station',S.radio===8?MyMusic.title:S.radio?STATIONS[S.radio].name:coarse?'Radio off':'R  Radio');$('hp').style.width=clamp(c.hp/c.max*100,0,100)+'%'}
  [...$('heat').children].forEach((e,i)=>e.className=i<heat?(seen?'on':'dim'):'');put('state',heat>0?(seen?'Police see you':'Hiding'):c?'Clear for now':'');$('evade').style.width=heat>0&&!seen?clamp(lost*(1+S.up.scan*.3)/(5+heat*1.2)*100,0,100)+'%':'0%';
  const o=carById(S.order),g=nearest();const dry=!c&&S.picks<=0,yard=c&&heat<=0&&ndist(g,P)<30;put('goal',c?(heat>0?'Lose the police':yard?'Drive all the way in':'Drive to the chop shop'):heat>0?'Get out of sight':dry?'Buy lock picks':`Steal a ${o.name}`);put('goal2',c?`${Math.round(ndist(g.pad,P))} m to the chop shop hall${c.d.id===S.order?'. This one pays double':''}`:heat>0?'Break their line of sight behind buildings':dry?`Tool store, ${Math.round(ndist(nearStore().front,P))} m, teal on the map`:`${o.kind}, pays double. Upgrades are at the teal tool stores`);
  if(c?.fly){put('goal',heat>0?'Lose the police':'Land by the chop shop');put('goal2',heat>0?'Climb. They cannot see you above the street lamps':`${Math.round(ndist(g.pad,P))} m away. Land, then drive inside`)}if(Bob.stage){const h=Bob.goal();put('goal',h[0]);put('goal2',h[1]);if(c)put('state',Bob.stage==='hot'?'':'Helicopters on you')}else if(World.zone){const h=Bank.inside()?Bank.goal():Heist.goal();put('goal',h[0]);put('goal2',h[1])}const jn=!Bob.stage&&Josh.near(),hp=mode==='play'&&(Bob.prompt()||Heist.prompt()||Bank.prompt()||nearBus()&&['Take the bus to '+CITIES[busTo()].name,'Bus']);vis('prompt',mode==='play'&&!!(near||atShop||jn||hp));if(hp)put('prompt',hp[0].startsWith('Press F')?(coarse?(c.fly?'Tap Land to come down':'Tap Fly to take off'):hp[0]):coarse?'Tap '+hp[1]+': '+hp[0].toLowerCase():'E  '+hp[0]);if(jn)put('prompt',coarse?'Tap Talk to speak to Josh':'E  Talk to Josh');if(!jn&&atShop)put('prompt',coarse?'Tap Shop to see the tools':'E  Shop for picks and upgrades');else if(near)put('prompt',near.d.legend?(coarse?'Tap Steal: ':'E  Get back in: ')+near.d.name:`${coarse?'Steal':'E  Pick the lock:'} ${near.d.name}, ${money(carValue(near.d))}`);put('t-act',c?(c.fly?'Land':'Get out'):atShop?'Shop':jn?'Talk':hp?hp[1]:'Steal');put('t-run',c?(c.fly?'Up':'Drift'):'Run');
  vis('busting',bust>.03);$('bust').style.width=bust*100+'%';toastT-=dt;if(toastT<=0)$('toast').hidden=true;$('flash').style.opacity=flash*1.4;vis('map',!World.zone);if(!World.zone)map();if(pick)drawLock()}

// ---------- lock drawing ----------
const lk=$('lock');
function drawLock(){
  const k=pick,D=min(2,devicePixelRatio||1),W=lk.clientWidth,H=lk.clientHeight,g=lk.getContext('2d');if(lk.width!==(W*D|0)){lk.width=W*D|0;lk.height=H*D|0}g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
  const n=k.pins.length,x0=W*.07,x1=W*.87,sw=(x1-x0)/n,shear=H*.47,trav=H*.30,bw=min(30,sw*.56);
  g.fillStyle='#8a9496';g.fillRect(x0-14,H*.03,x1-x0+28,shear-H*.03);g.fillStyle='#d3a13a';g.beginPath();g.roundRect(x0-14,shear,x1-x0+28,H*.47,[0,0,18,18]);g.fill();g.fillStyle='#b98528';g.fillRect(x0-14,shear,x1-x0+28,4);
  g.fillStyle='#2a1d0c';g.beginPath();g.roundRect(x0-14,H*.78,x1-x0+40,H*.115,4);g.fill();
  k.pins.forEach((p,i)=>{const cx=x0+sw*(i+.5)+(p.shake>0?sin(time*70)*4*p.shake:0),y=p.set?p.target:i===k.i?k.y:0,seam=shear+(p.target-y)*trav,bot=H*.80-y*trav,act=i===k.i;
    g.fillStyle=act?'#141c1e':'#2b3436';g.fillRect(cx-bw/2-3,H*.07,bw+6,shear-H*.07);g.fillStyle=act?'#3a2710':'#5a3f18';g.fillRect(cx-bw/2-3,shear,bw+6,H*.32);
    if(act){const t=k.tol*trav;g.fillStyle='rgba(120,255,170,.35)';g.fillRect(cx-bw/2-9,shear-t,bw+18,t*2)}
    const top=seam-H*.15;g.strokeStyle='#cfd6d6';g.lineWidth=2;g.beginPath();for(let q=0;q<=10;q++){const yy=lerp(H*.07,top,q/10);g[q?'lineTo':'moveTo'](cx+(q%2?bw*.32:-bw*.32),yy)}g.stroke();
    g.fillStyle='#e6ebea';g.beginPath();g.roundRect(cx-bw/2,top,bw,seam-top-1,3);g.fill();g.fillStyle=p.set?'#5fd08a':act?'#ff6a4d':'#c4543f';g.beginPath();g.roundRect(cx-bw/2,seam+1,bw,max(4,bot-seam),[2,2,bw/2,bw/2]);g.fill()});
  g.strokeStyle='#fff';g.setLineDash([5,5]);g.lineWidth=1.5;g.beginPath();g.moveTo(x0-14,shear);g.lineTo(x1+14,shear);g.stroke();g.setLineDash([]);
  const cx=x0+sw*(min(k.i,n-1)+.5),ty=H*.815-k.y*trav;g.strokeStyle=k.wear>1?'#ff8a70':'#f4f1e6';g.lineWidth=6;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(W+8,H*.87);g.lineTo(cx+bw*1.3,H*.865);g.lineTo(cx,ty+7);g.stroke();
  $('pk-alarm').style.width=min(1,k.alarm)*100+'%';$('pk-wear').style.width=(1-k.wear/3)*100+'%';put('pk-msg',k.msgT>0?k.msg:coarse?'Hold to lift, let go in the green':'Hold Space or click, let go in the green')}

// ---------- loop ----------
let last=0,acc=0,ft=16;
function tick(dt){Josh.type(dt);Bob.frame(dt);let n=Math.ceil(dt/.0175);for(let i=0;i<n;i++)step(dt/n);camera(dt);draw();hud(dt);sound()}
function loop(t){requestAnimationFrame(loop);const dt=min(.07,(t-last)/1000||.016);last=t;ft=lerp(ft,dt*1000,.03);acc+=dt;if(acc>2.5){acc=0;if(ft>26&&autoS>.55){autoS-=.12;R.scale*=.86}}if(!window.__hold)tick(MyMusic.picking?0:radioOpen?dt*.2:dt)}
toMenu();requestAnimationFrame(loop);
