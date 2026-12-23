// Snow City: the second city. It runs on the same rules as Tumbler Bay with its own map, weather and surroundings.
const CITY={id:'bay',indoor:[]};try{const s=JSON.parse(localStorage.getItem('tumbler-bay-1'));if(s&&s.city==='snow'&&s.snow)CITY.id='snow';if(s&&s.heat){CITY.heat=true;if(s.city==='heat')CITY.id='heat'}}catch{}
const CITIES={
  bay:{name:'Tumbler Bay',seed:20,map:["IIMSTTMH","ILMTTSMH","GXMTPTSH","MMSTTMLH","MPSMMXGH","SLMSTMPH","IXSMSLMS","IGIISSHH"]},
  snow:{name:'Snow City',seed:4242,map:["HHMSIIGL","HXMTYSIM","PMSTAMSH","HGMSMTXH","LMTPFSMH","IISMSBPH","IXMSTLGH","IIHHMSHH"]},
  heat:{name:'Heat City',seed:9077,map:["HSMMHIIL","GMTTSMMH","MPTMMSXH","SMMLMPMH","HMSMOMGI","MMTSMTML","LPMMSMMI","HHXHMGSH"]}};
const isSnow=()=>CITY.id==='snow';let MAP=CITIES[CITY.id].map;
// swap the whole world: free the old city, build the new one
function loadCity(id){
  if(CITY.id===id&&World.garages.length)return;CITY.id=id;MAP=CITIES[id].map;CITY.indoor.length=0;CITY.bank=null;CITY.feg=null;CITY.sew=null;LAND.length=0;
  for(const g of R.statics){R.gl.deleteBuffer(g.b);R.gl.deleteBuffer(g.ib);R.gl.deleteVertexArray(g.vao)}R.statics=[];for(const m of R.maps)m.at=null;
  Object.assign(World,{boxes:Array.from({length:N*N},()=>[]),props:[],garages:[],stores:[],npcs:[],moored:[],slots:[],zone:null,heist:null,inside:null,woods:null,skaters:[],bus:null,bank:null,feg:null,sky:null,pines:null,den:null,sewer:null,fegRoof:null});
  cars=[];peds=[];parts=[];skids=[];paint();buildCity(R);drawMapBase()}
function travelTo(id,text){S.city=id;if(id==='snow')S.snow=true;if(id==='heat')S.heat=CITY.heat=true;save();sfx('door',.6);Heist.fade(CITIES[id].name,text,()=>{loadCity(id);place()},()=>toast(id==='heat'?'Heat City. Cars sell for double here. Drink some water.':id==='snow'?'Welcome to Snow City. Cars sell for 2.5 times more here, but the roads are icy.':'Back in Tumbler Bay.','good'),900)}
const nearBus=()=>World.bus&&!World.zone&&!P.car&&(S.snow||S.josh===3||S.heat)&&hypot(P.x-World.bus.x,P.z-World.bus.z)<2.6;

// a bus shelter beside the chop shop in each city
function busStop(R){const g=World.garages[2],x=g.x-9.5,z=g.z+17.2,m=new Mesh(),G=new Mesh(),box=(a,y,b,...r)=>m.box(x+a,y,z+b,...r);
  m.set(0x2a3a3c);for(const a of[-2,2])for(const b of[-.7,.7])box(a,.15,b,.1,2.5,.1);m.set(0x3a6f8f);box(0,2.65,0,4.5,.16,1.9);m.set(0x9b6a3e);box(0,.58,.35,3,.07,.45);m.set(0x2a3a3c);for(const a of[-1.2,1.2])box(a,.15,.35,.08,.44,.4);
  G.set(0,MAT.CLEAR).box(x,.35,z+.7,3.9,2.2,.04).box(x-2,.35,z,.04,2.2,1.3);m.set(0x2a3a3c);box(3,.15,-.4,.1,3,.1);m.set(0x3a6f8f);box(3,2.5,-.4,.9,.75,.09);const to={bay:'toBay',snow:'toSnow',heat:'toHeat'}[busTo()];
  m.decal([x+1.9,2.67,z-.97],[x-1.9,2.67,z-.97],[x-1.9,3.15,z-.97],[x+1.9,3.15,z-.97],SIGN[to],[x,2.9,z+9]);m.set(0x14262a);box(0,2.62,-.93,3.96,.58,.06);
  for(const s of[-1,1]){const a=s>0?x+2.58:x+3.42,b=s>0?x+3.42:x+2.58;m.decal([a,2.54,z-.4+s*.06],[b,2.54,z-.4+s*.06],[b,3.2,z-.4+s*.06],[a,3.2,z-.4+s*.06],SIGN.bus,[x+3,2.8,z-.4-s*9])}
  R.addStatic(m,x,z,8);R.addStatic(G,x,z,8,{blend:1});solid(x,z+.8,4.2,.3,2.6);World.bus={x,z:z-1.1}}

// winter market: a lit tree, an ice rink, stalls and snow figures, filling one block
function winterMarket(cx,cz,m,D,tree){
  m.set(0xd8dee6,MAT.PAVE).box(cx,.05,cz,40,.13,40);
  // the great tree
  m.set(0x5a4030).cyl(cx-8,.15,cz-8,.8,.6,3,12);for(let i=0;i<7;i++){const y=2.2+i*2.05,r=5.4-i*.72;m.set(i%2?0x2f5f4a:0x27523f,MAT.LEAF).surf((u,v)=>{const a=u*2*PI,q=r*(1-v)*(1+.12*sin(a*9+i)*(1-v));return[cx-8+cos(a)*q,y+v*3.2-(1-v)**2*.3*sin(a*9+i),cz-8+sin(a)*q]},30,4,p=>[cx-8,p[1]-.6,cz-8]);
    for(let k=0;k<22-i*2;k++){const a=k/(22-i*2)*2*PI+i*.4,q=r*.93;D.set([0xffc93c,0xff5a40,0x59f0e0,0xfff2d4][(k+i)%4],MAT.GLOW).ball(cx-8+cos(a)*q,y+.16+.1*sin(a*9+i),cz-8+sin(a)*q,.13,.13,.13,6,4)}}
  D.set(0xffd34d,MAT.GLOW);for(let i=0;i<8;i++){const a=i/8*2*PI;D.quad([cx-8,17.9,cz-8.12],[cx-8+cos(a-.2)*.4,17.9+sin(a-.2)*.4,cz-8],[cx-8+cos(a)*1.25,17.9+sin(a)*1.25,cz-8],[cx-8+cos(a+.2)*.4,17.9+sin(a+.2)*.4,cz-8],[cx-8,17.9,cz])}solid(cx-8,cz-8,3,3,10);
  // rink
  const X=cx+6,Z=cz+7;m.set([.62,.80,.90],MAT.SHINE).cyl(X,.1,Z,11,11,.11,44);D.set(0xf4f6f8);for(let i=0;i<44;i++){const a=i/44*2*PI;if(abs(angDiff(a,-PI/2))<.16)continue;D.box(X+cos(a)*11,.15,Z+sin(a)*11,.12,.95,.12).box(X+cos(a)*11,1.02,Z+sin(a)*11,1.62,.1,.14,1,1,-a+PI/2)}D.set(0xd9402b);for(let i=0;i<44;i++){const a=i/44*2*PI;if(abs(angDiff(a,-PI/2))<.16)continue;D.box(X+cos(a)*11,.4,Z+sin(a)*11,1.62,.36,.06,1,1,-a+PI/2)}
  World.skaters=[...Array(7)].map((_,i)=>({x:X,z:Z,r:2.6+i*1.15,a:i*2.1,v:(.32+.05*(i%3))*(i===4?-1:1),k:[3,7,8,7,3,8,7][i]}));
  // stalls with striped roofs, each selling something
  [[-15,8,0],[-15,14,1],[8,-15,2],[14,-15,3],[2,-15,4],[-15,2,5]].forEach(([a,b,k])=>{const x=cx+a,z=cz+b,f=a===-15,w=(M,u,y,o,su,sy,so)=>f?M.box(x+o,y,z+u,so,sy,su):M.box(x+u,y,z+o,su,sy,so);solid(x,z,f?2.6:4,f?4:2.6,3);m.set(0x7a5236);w(m,0,.15,0,4,.95,2.4);m.set(0xc9a878);w(m,0,1.1,.1,4.2,.08,2.7);for(const s of[-1.9,1.9])for(const t of[-1.1,1.1]){m.set(0x5a3a26);w(m,s,1.1,t,.12,1.7,.12)}w(m,0,1.1,-1.15,4,1.7,.08);
    for(let i=0;i<8;i++){const u=-2.1+i*.6;m.set(i%2?0xf2ead8:[0xd9402b,0x1d6f73,0xe8b21c,0x3f5f8f,0x9a3f5a,0x4f7a3c][k]);const q=(u,y,o)=>f?[x+o,y,z+u]:[x+u,y,z+o];m.quad(q(u,2.75,1.7),q(u+.6,2.75,1.7),q(u+.6,3.5,0),q(u,3.5,0),[x,-9,z]).quad(q(u,2.75,-1.5),q(u+.6,2.75,-1.5),q(u+.6,3.5,0),q(u,3.5,0),[x,-9,z])}
    for(let i=0;i<9;i++){D.set(0xffdf9a,MAT.GLOW);const u=-2+i*.5;D.ball(f?x+1.72:x+u,2.62-.09*(i%2),f?z+u:z+1.72,.07,.09,.07,6,4);D.set([0xd9402b,0xb98a55,0xf2ead8,0xe8b21c,0x59a0a8][(i+k)%5]);const p=f?[x+.3+.35*(i%2),z+u*.85]:[x+u*.85,z+.3+.35*(i%2)];k%3===0?D.cyl(p[0],1.18,p[1],.11,.09,.24,10):k%3===1?D.ball(p[0],1.3,p[1],.15,.13,.15,8,6):D.box(p[0],1.18,p[1],.28,.22,.24)}});
  // strings of bulbs, snow people, an ice fox on a plinth
  for(const[a,b,c,d]of[[-15,-15,15,-15],[15,-15,18,18],[-15,18,18,18]])for(let i=0;i<=22;i++){const t=i/22;D.set([0xffc93c,0xffeccb,0xff7a50][i%3],MAT.GLOW).ball(cx+lerp(a,c,t),4.6-sin(t*PI)*.9,cz+lerp(b,d,t),.06,.08,.06,8,6)}D.set(0x2a3a3c);for(const[a,b]of[[-15,-15],[15,-15],[18,18],[-15,18]])D.cyl(cx+a,.15,cz+b,.08,.06,4.6,8);
  for(const[a,b,s]of[[-2,-3,1],[-13.5,-2.5,.8],[17,-6,1.1]]){const x=cx+a,z=cz+b;m.set(0xf6f8fb).ball(x,.15+.5*s,z,.62*s,.56*s,.62*s,16,10,.03).ball(x,.15+1.24*s,z,.44*s,.42*s,.44*s,16,10,.03).ball(x,.15+1.82*s,z,.31*s,.3*s,.31*s,16,10,.02);D.set(0x14181a);for(const e of[-1,1])D.ball(x+e*.1*s,.15+1.9*s,z+.28*s,.035*s,.035*s,.03*s,6,4);for(let i=0;i<3;i++)D.ball(x,.15+(1.05+i*.17)*s,z+.42*s,.035*s,.035*s,.03*s,6,4);D.set(0xe07a1f).cyl(x,.15+1.82*s,z+.29*s,.05*s,0,.34*s,8,'z');D.set(0x3f5f8f).surf((u,v)=>{const p=u*2*PI,q=v*2*PI;return[x+cos(p)*(.27+cos(q)*.08)*s,.15+(1.56+sin(q)*.07)*s,z+sin(p)*(.27+cos(q)*.08)*s]},16,6,p=>{const l=hypot(p[0]-x,p[2]-z)||1;return[x+(p[0]-x)/l*.27*s,.15+1.56*s,z+(p[2]-z)/l*.27*s]});D.set(0x5a4030);for(const e of[-1,1])D.surf((u,v)=>{const p=u*2*PI;return[x+e*(.38+v*.6)*s,.15+(1.3+v*.35+cos(p)*.025)*s,z+sin(p)*.025*s]},5,2,p=>[p[0],.15+(1.3+((p[0]-x)*e/s-.38)/.6*.35)*s,z])}
  {const x=cx+17,z=cz-14,I=[.60,.82,.93];m.set(0x8d99a4).box(x,.15,z,2,1,2);m.set(I,MAT.SHINE).pad(x,1.75,z,.34,.42,.72,.8,16,10).pad(x,2.35,z+.62,.26,.27,.3,.9,14,10).cyl(x,2.27,z+.86,.13,.03,.32,10,'z').pad(x,1.75,z-.95,.18,.2,.55,.9,12,8,-.5);for(const e of[-1,1])m.cyl(x+e*.15,2.52,z+.6,.09,0,.34,6).pad(x+e*.16,1.35,z+.5,.08,.26,.09,.7,8,6);solid(x,z,2,2,2)}
  for(const[a,b]of[[17,-10],[-17.5,-17],[-3,17.5],[-17.5,-11],[18,1]])tree(cx+a,cz+b,'pine')}
// drifts along the pavements, and icicles under eaves
function snowTrim(cx,cz,D,open){D.set(0xf2f5fa);for(let i=0;i<34;i++){const s=i%2?1:-1,u=-22+srand()*44,o=s*(23.55+srand()*.25),w=.45+srand()*.8,h=.12+srand()*.2;if(i%4<2){if(!(open&&s>0))D.ball(cx+u,.13,cz+o,w,h,.32,8,4,.1)}else D.ball(cx+o,.13,cz+u,.32,h,w,8,4,.1)}}

// frozen lake and mountains in place of the sea
function buildSnowOutside(R){
  const m=new Mesh(),T=new Mesh(),C=SIZE/2,far=x=>{R.addStatic(x,C,C,2000);Object.assign(R.statics.at(-1),{flat:1,always:1})};
  const hill=(x,z,r,h,s,o)=>LAND.push({x,z,r,ht:land(m,T,x,z,r,h,s,o)});
  for(let i=0;i<13;i++){const a=i/13*2*PI+.2,r=230+srand()*110,h=170+srand()*130;let d=690+srand()*170;while(hypot(C+cos(a)*d*1.02-PINES.x,C+sin(a)*d*1.02-PINES.z)<r*1.05+125&&d<1500)d+=12;hill(C+cos(a)*d*1.02,C+sin(a)*d*1.02,r,h,70+i*3,{trees:95,na:46,nr:14,big:2})}
  for(const[a,d,r,h]of[[.6,430,70,26],[2.3,450,85,34],[3.7,440,60,20],[5.2,455,80,30]])hill(C+cos(a)*d,C+sin(a)*d,r,h,120+a*9,{trees:110,homes:5,face:a+PI,big:1.1});
  // snowy rocks at the wall
  for(let i=0;i<150;i++){const L=SIZE+30,t=srand()*L-15,k=i%4,e=-RW-7-srand()*4,x=k<2?t:k===2?e:SIZE-e,z=k===0?e:k===1?SIZE-e:t;m.set([0x7d8590,0x6a727c][i%2]).ball(x,-2.3,z,1+srand()*1.4,.7+srand()*.9,1+srand()*1.2,6,4,.12)}
  // fishing huts on the ice, each with a lit window
  for(let i=0;i<16;i++){const a=i/16*2*PI+.13,r=355+(i%3)*24,x=C+cos(a)*r,z=C+sin(a)*r;T.set([0xb8432e,0x3f6b72,0xd8a24a,0x5a6a7a][i%4]).box(x,-2.2,z,4,3.2,3.4).set(0x3a3a40).box(x,1,z,4.6,1.5,4,1,.05).set(0xffd98a,MAT.GLOW).box(x,-.9,z,4.05,.8,.9).box(x,-.9,z,.9,.8,3.45).set(0x2a3a3c).cyl(x+1.2,1,z,.16,.16,1.9,8)}
  // cable car line from the east shore up the mountain
  const A=[SIZE+24,9,150],B=[SIZE+470,175,20];World.cable={A,B};T.set(0x4a5560);for(let i=0;i<=6;i++){const t=i/6,x=lerp(A[0],B[0],t),y=lerp(A[1],B[1],t),z=lerp(A[2],B[2],t);T.box(x,-12,z,1.4,y+13.5,1.4,.55,.55).box(x,y+1,z,.7,.6,8)}for(const s of[-3.2,3.2])for(let i=0;i<48;i++){const p=t=>[lerp(A[0],B[0],t),lerp(A[1],B[1],t)+1.5-abs(sin(t*6*PI))*1.6,lerp(A[2],B[2],t)+s],a=p(i/48),b=p((i+1)/48);T.set(0x1a2226).quad([a[0],a[1]-.07,a[2]],[b[0],b[1]-.07,b[2]],[b[0],b[1]+.07,b[2]],[a[0],a[1]+.07,a[2]],[a[0],a[1],a[2]-9]).quad([a[0],a[1],a[2]-.07],[b[0],b[1],b[2]-.07],[b[0],b[1],b[2]+.07],[a[0],a[1],a[2]+.07],[a[0],-99,a[2]])}
  T.set(0xb8432e).box(A[0],-3,A[2],12,13,12).set(0x3a3a40).box(A[0],10,A[2],14,3,14,.2,.9).set(0xffd98a,MAT.GLOW).box(A[0]-.1,4,A[2],12.1,2,8);far(m);far(T);buildPines(R)}
function snowModels(R,M){
  M.flake=R.upload(new Mesh().set(0xffffff,MAT.TGLOW).ball(0,0,0,1,1,1,5,3),420);
  const m=new Mesh().set(0xd9402b).pad(0,-2.4,0,1.25,1.15,1.6,.4,16,10).set(0xf4efe2).pad(0,-1.2,0,1.2,.16,1.5,.4,14,6).set(0xffe2a0,MAT.GLOW).pad(0,-2.2,0,1.28,.45,1.35,.3,14,6).set(0x2a3236).box(0,-1.1,0,.14,1.3,.14).box(0,.1,0,.3,.24,1);M.gondola=R.upload(m,16)}
// weather and everything that moves around Snow City
function drawSnow(ex,ez){
  const t=time,A=World.cable?.A,B=World.cable?.B;if(A)for(let i=0;i<14;i++){const s=i%2?1:-1,u=((i/14+t*.006*s)%1+1)%1;R.put(M.gondola,mat4.trs(lerp(A[0],B[0],u),lerp(A[1],B[1],u)+1.3-abs(sin(u*6*PI))*1.6,lerp(A[2],B[2],u)+s*3.2,Math.atan2(B[0]-A[0],B[2]-A[2]),0,sin(t+i)*.04))}
  for(const s of World.skaters||[]){if(hypot(s.x-ex,s.z-ez)>85)break;const a=s.a+t*s.v,x=s.x+cos(a)*s.r,z=s.z+sin(a)*s.r,l=s.l||(s.l={...makeLook(),k:s.k,leg:1,bare:0});person(x,z,Math.atan2(-sin(a)*Math.sign(s.v),cos(a)*Math.sign(s.v)),t*2.4+s.r,.42,l.shirt,l.pant,1,l.k,.06,0,l.skin,0,l)}
  // snowfall is a box of flakes that wraps around the camera
  if(World.zone&&(World.zone.bank||World.zone.feg===2)||CITY.indoor.some(r=>ex>r[0]&&ex<r[2]&&ez>r[1]&&ez<r[3]&&eye[1]<6))return;const n=S.gfx?380:170,W=46,H=22,w=(v,s)=>((v%s)+s)%s;for(let i=0;i<n;i++){const a=(i*.6180339)%1,b=(i*.7548776)%1,c=(i*.5698402)%1,x=ex+w(a*W+t*(1.1+b)+sin(t*.8+i)*.5-ex,W)-W/2,z=ez+w(b*W+t*.5+cos(t*.7+i)*.5-ez,W)-W/2,y=eye[1]+w(c*H-t*(1.5+a*1.3)-eye[1],H)-H/2,d=hypot(x-ex,z-ez);if(d<1.4||y<.05)continue;const k=.017+.02*c;R.put(M.flake,mat4.trs(x,y,z,0,0,0,k),.62,.68,.78)}
  // warm light under the street lamps
  if(S.gfx)for(const p of World.props)if(p.t==='lamp'&&!p.fly&&(p.x-ex)**2+(p.z-ez)**2<3600)R.put(M.pool,mat4.trs(p.x+sin(p.h)*1.4,.2,p.z+cos(p.h)*1.4,0,0,0,4.6,1,4.6),1,.62,.24,.34)}
