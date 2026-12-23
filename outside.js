// Everything beyond the sea wall: islands, mountains, a bridge, boats, gulls, and the garage across the water.
const HEAD={x:-390,z:250};// the headland where the heist garage stands
const n2=(x,z)=>{const h=(a,b)=>{const s=sin(a*127.1+b*311.7)*43758.5453;return s-floor(s)},i=floor(x),j=floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v)};
const fbm=(x,z)=>n2(x,z)*.55+n2(x*2.1+7,z*2.1)*.28+n2(x*4.3,z*4.3+3)*.17;
// land: smooth hills with beaches, woods, bare rock and, on the tall ones, snow. Returns its height function
function land(m,T,cx,cz,rad,H,seed,o={}){
  const ht=(x,z)=>{const dx=x-cx,dz=z-cz,r=hypot(dx,dz),a=Math.atan2(dz,dx),co=rad*(.72+.42*fbm(cos(a)*1.7+seed,sin(a)*1.7+seed*3)),t=r/co,q=1-t;let h=q>0?H*q**1.15*(.35+1.15*fbm(x/rad*2.6+seed,z/rad*2.6))+min(3.2,q*26):q*60;
    if(o.flat){const k=clamp((max(abs(dx)/o.flat[0],abs(dz)/o.flat[1])-1)/.45,0,1),s=k*k*(3-2*k);h=lerp(0,h,s)}if(o.open){const z=dz-o.open[1],w=clamp(1.35-abs(dx)/o.open[0],0,1)*clamp((z)/22,0,1),s=w*w*(3-2*w);h=lerp(h,min(h,1.5-z*.05),s)}return max(-9,h)};
  const na=o.na||56,nr=o.nr||20,P=[];for(let i=0;i<=nr;i++){P.push([]);for(let j=0;j<na;j++){const r=rad*1.2*(i/nr)**.85,a=j/na*2*PI,x=cx+cos(a)*r,z=cz+sin(a)*r,h=ht(x,z),e=rad/50,nx=ht(x-e,z)-ht(x+e,z),nz=ht(x,z-e)-ht(x,z+e),l=hypot(nx,2*e,nz);P[i].push([x,h,z,nx/l,2*e/l,nz/l])}}
  for(let i=0;i<nr;i++)for(let j=0;j<na;j++){const q=[P[i][j],P[i+1][j],P[i+1][(j+1)%na],P[i][(j+1)%na]],h=(q[0][1]+q[1][1]+q[2][1]+q[3][1])/4,up=(q[0][4]+q[2][4])/2,v=n2(q[0][0]*.05+seed,q[0][2]*.05);if(q.every(p=>p[1]<-7))continue;
    m.set([o.snow?o.snow/300:0,o.flat&&max(abs((q[0][0]+q[2][0])/2-cx)/o.flat[0],abs((q[0][2]+q[2][2])/2-cz)/o.flat[1])<1.5?1:0,0],MAT.LAND);for(const k of[0,1,2,0,2,3])m.v.push(...q[k],...m.c,m.m,0,0)}
  // trees and cottages
  for(let i=0;i<(o.trees??70);i++){const a=srand()*2*PI,r=sqrt(srand())*rad*.95,x=cx+cos(a)*r,z=cz+sin(a)*r,h=min(ht(x,z),ht(x+1.6,z),ht(x-1.6,z),ht(x,z+1.6),ht(x,z-1.6));if(h<3||h>(o.snow||999)*.75||max(abs(ht(x+3,z)-h),abs(ht(x,z+3)-h),abs(ht(x-3,z)-h),abs(ht(x,z-3)-h))>2.3||n2(x*.03+seed,z*.03)<.34||o.flat&&abs(x-cx)<o.flat[0]*1.12&&abs(z-cz)<o.flat[1]*1.12)continue;const s=(o.big||1)*(.8+srand()*.8);
    if(srand()<.6||isSnow()){T.set(srand()<.5?0x2f5c40:0x274f3a,MAT.LEAF);const c=T.c;if(o.fine){T.set(0x5a4030).cyl(x,h-.6,z,.3*s,.2*s,2.4*s,7).set(c,MAT.LEAF);for(let q=0;q<4;q++){const y=h+(1.0+q*1.75)*s,r=(2.25-q*.46)*s;T.surf((u,v)=>{const a=u*2*PI,w=r*(1-v)*(1+.14*sin(a*7+q*2+i)*(1-v));return[x+cos(a)*w,y+v*2.7*s-(1-v)**2*.22*s*(1+sin(a*7+q*2+i)),z+sin(a)*w]},14,3,p=>[x,p[1]-.5*s,z])}}else{T.set(0x5a4030).cyl(x,h-.8,z,.34*s,.3*s,2.2*s,5).set(c,MAT.LEAF);T.cyl(x,h+.9*s,z,2.1*s,.5*s,3.4*s,7).cyl(x,h+3.4*s,z,1.55*s,0,4.6*s,7)}}else T.set(srand()<.5?0x55803c:0x466f36,MAT.LEAF).ball(x,h+3.3*s,z,2.1*s,2.0*s,2.1*s,o.fine?11:7,o.fine?7:5,.1);if(o.fine)T.ball(x+1.1*s,h+2.7*s,z+.6*s,1.35*s,1.2*s,1.35*s,9,6,.1);T.set(0x6b4a33).cyl(x,h-.8,z,.26*s,.17*s,3*s,6)}
  for(let i=0;i<(o.homes||0);i++){const a=(o.face??0)+(i/(o.homes)-.5)*1.5,x0=cx,z0=cz;for(let r=rad*1.1;r>rad*.2;r-=2){const x=x0+cos(a)*r,z=z0+sin(a)*r,h=ht(x,z);if(h>3.6){const w=6+srand()*3,H1=4+srand()*3,c=[0xf2ead8,0xe0b7a0,0xd8a24a,0x9fc0bc,0xc97f5b][i%5];T.set(c).box(x,h-2,z,w,H1+2,w*.8);T.set([0xa8432e,0x5a4a48][i%2]).box(x,h+H1,z,w+1,2.6,w*.9,1,.04);T.set(0x22363c).box(x-1.4,h+1.2,z,1.1,1.4,w*.82).box(x+1.4,h+1.2,z,1.1,1.4,w*.82).box(x,h+1.2,z,w+.04,1.4,1.1);break}}}
  return ht}
function lighthouse(m,x,y,z,s=1){for(let i=0;i<5;i++)m.set(i%2?0xd9402b:0xf6f0e2).cyl(x,y+i*4*s,z,(2.7-i*.24)*s,(2.46-i*.24)*s,4*s,18);m.set(0x1f3d3f).cyl(x,y+20*s,z,2.3*s,2.3*s,.4*s,18);m.set(0xffe9b0,MAT.GLOW).cyl(x,y+20.4*s,z,1.05*s,1.05*s,2.2*s,14);m.set(0x1f3d3f);for(let i=0;i<8;i++){const a=i/8*2*PI;m.box(x+cos(a)*1.3*s,y+20.4*s,z+sin(a)*1.3*s,.1*s,2.2*s,.1*s).box(x+cos(a)*2.15*s,y+20.4*s,z+sin(a)*2.15*s,.08*s,.9*s,.08*s)}m.set(0xd9402b).cyl(x,y+22.6*s,z,1.6*s,.1,1.5*s,16);m.set(0xf6f0e2).box(x+4*s,y-1,z,5*s,4.4*s,4.4*s).set(0xa8432e).box(x+4*s,y+3.4*s,z,5.6*s,1.6*s,5*s,1,.05)}

function buildOutside(R){
  const m=new Mesh(),T=new Mesh(),C=SIZE/2,far=(mesh)=>{R.addStatic(mesh,C,C,2000);Object.assign(R.statics.at(-1),{flat:1,always:1})};
  // near islands, then a mainland with mountains behind it
  const I=[[C+430,C-330,120,46,2],[C+520,C+300,135,52,5],[C+120,C+520,95,34,8],[C-420,C-360,120,55,14],[C+60,C-500,100,30,17],[C+330,C+590,60,20,21],[C-90,C-610,46,16,23],[C+620,C+10,52,18,26]];
  I.forEach(([x,z,r,h,s],i)=>LAND.push({x,z,r,ht:land(m,T,x,z,r,h,s,{trees:95,homes:i%2?0:5,face:Math.atan2(C-z,C-x),big:1.05})}));
  const far1=[[C+820,C-560,270,150],[C+930,C-60,250,120],[C+800,C+640,280,170],[C+180,C+960,300,140],[C-520,C+900,290,185],[C-960,C+420,260,130],[C-900,C-420,300,175],[C-280,C-930,310,160],[C+330,C-900,280,190]];
  far1.forEach(([x,z,r,h],i)=>LAND.push({x,z,r,ht:land(m,T,x,z,r,h,31+i*3,{trees:60,snow:h>145?92:0,big:2,na:46,nr:14})}));
  {const ht=land(m,T,C-170,C-470,58,16,40,{trees:30});lighthouse(T,C-150,ht(C-150,C-455)-.6,C-455,1.25)}
  // suspension bridge between the two eastern islands
  {const X=C+455,z0=C-250,z1=C+215,t=[z0+105,z1-105],Y=17,cab=z=>{const[a,b]=t;return z<a?lerp(Y+1,64,((z-z0)/(a-z0))**1.6):z>b?lerp(Y+1,64,((z1-z)/(z1-b))**1.6):Y+3+(((z-(a+b)/2)/((b-a)/2))**2)*(61-Y)};
    T.set(0x9aa39c).box(X,Y-1.2,(z0+z1)/2,11,1.2,z1-z0).set(0x3a4448).box(X,Y,(z0+z1)/2,9.6,.12,z1-z0);T.set(0xf0e6cf);for(const z of t){for(const s of[-1,1])T.box(X+s*6.2,-8,z,2.2,74,3.4,.75,.75);for(const y of[Y-4,34,48,61])T.box(X,y,z,12.6,2.2,2.2);T.set(0xb9ad94).box(X,-8,z,20,10,12).set(0xf0e6cf)}
    T.set(0x2a7f83);for(const s of[-1,1]){for(let i=0;i<72;i++){const a=lerp(z0,z1,i/72),b=lerp(z0,z1,(i+1)/72),x=X+s*6.2,p=cab(a),q=cab(b);T.quad([x-.3,p,a],[x-.3,q,b],[x-.3,q+.7,b],[x-.3,p+.7,a],[x+9,p,a]).quad([x+.3,p,a],[x+.3,q,b],[x+.3,q+.7,b],[x+.3,p+.7,a],[x-9,p,a]).quad([x-.3,p+.7,a],[x+.3,p+.7,a],[x+.3,q+.7,b],[x-.3,q+.7,b],[x,-99,a]);T.box(x,Y,a,.14,max(.2,p-Y),.14)}T.box(X+s*5.2,Y+.9,(z0+z1)/2,.16,.16,z1-z0)}
    T.set(0xb9ad94);for(const z of[z0+15,z0+50,z1-15,z1-50])T.box(X,-8,z,7,Y+7,3)}
  // boulders along the foot of the sea wall
  m.m=0;for(let i=0;i<230;i++){const e=-RW-6.5-srand()*4,L=SIZE+2*RW+14,t=srand()*L-RW-7,k=i%4,x=k===0?t:k===1?t:k===2?e:SIZE-e,z=k===0?e:k===1?SIZE-e:t;if(k===2&&abs(z-220)<11)continue;m.set([0x857b6a,0x746c5e,0x968b77][i%3]).ball(x,-2.3,z,1.1+srand()*1.3,.8+srand()*.9,1.1+srand()*1.2,6,4,.12)}
  far(m);far(T);
  // promenade furniture, a marina on the north shore, a small beach hut row on the south
  const D=new Mesh();for(let i=0;i<16;i++)for(const s of[-1,1]){const u=16+i*32,e=s<0?-RW-3.2:SIZE+RW+3.2;D.set(0x1f3d3f).cyl(u,.15,e+s*1.1,.09,.06,4.2,8);D.set(0xffe9b0,MAT.GLOW).ball(u,4.5,e+s*1.1,.24,.24,.24,10,7);D.set(0x1f3d3f).cyl(e+s*1.1,.15,u,.09,.06,4.2,8);D.set(0xffe9b0,MAT.GLOW).ball(e+s*1.1,4.5,u,.24,.24,.24,10,7);
    if(i%3===0){D.set(0x1d6f73).cyl(u+8,.15,e+s*.9,.06,.05,1.15,8).pad(u+8,1.45,e+s*.9,.13,.13,.24,.5,12,8).set(0x101416).ball(u+8,1.45,e+s*1.15,.09,.09,.03,10,5)}if(i%3===1){D.set(0xefe9da).box(u+8,.15,e+s*1.5,.08,1.5,.08);D.set(0xd9402b).surf((a,b)=>{const p=a*2*PI,q=b*2*PI;return[u+8+cos(p)*(.33+cos(q)*.075),1.3+sin(p)*(.33+cos(q)*.075),e+s*1.38+sin(q)*.07]},18,6,p=>{const l=hypot(p[0]-u-8,p[1]-1.3)||1;return[u+8+(p[0]-u-8)/l*.33,1.3+(p[1]-1.3)/l*.33,e+s*1.38]})}}
  R.addStatic(D,C,C,SIZE,{});
  const J=new Mesh();for(let k=0;k<3;k++){const x=110+k*58;J.set(0x9b7a52).box(x,-1.7,-46,3.2,.3,66);for(let i=0;i<8;i++)for(const s of[-1,1])J.set(0x6b4a33).cyl(x+s*1.7,-6,-18-i*8.5,.2,.2,5.6,7);for(let i=0;i<5;i++)for(const s of[-1,1]){J.set(0x9b7a52).box(x+s*5,-1.7,-26-i*11,7,.22,1.1);World.moored.push({x:x+s*6.4,z:-31-i*11,h:s*PI/2,k:(i+k)%3?'sail':'motor',c:(i*3+k+(s>0?1:0))%PAINTS.length})}J.set(0x8d8474).box(x,-1.5,-14.6,4,1.9,3.4)}R.addStatic(J,168,-46,90);
  buildHeistSite(R);buildHeistMore(R)}

// the private garage on the headland
function buildHeistSite(R){
  const{x:X,z:Z}=HEAD,m=new Mesh(),T=new Mesh(),D=new Mesh(),box=(x,z,sx,sz,h,y0=0)=>B.push({x0:X+x-sx/2,x1:X+x+sx/2,z0:Z+z-sz/2,z1:Z+z+sz/2,h,y0}),B=[];
  const ht=land(m,T,X,Z,118,48,52,{flat:[41,37],trees:210,na:96,nr:40,fine:1,open:[52,27]});LAND.push({x:X,z:Z,r:118,ht});lighthouse(T,X-62,max(1,ht(X-62,Z-48))-.8,Z-48,1.1);R.addStatic(m,X,Z,140);R.addStatic(T,X,Z,140);
  const y=.02,W=(M,x,yy,z,a,b,c,...r)=>M.box(X+x,yy,Z+z,a,b,c,...r),g=new Mesh();
  g.set(0x50565a);W(g,0,-.6,0,74,.62,66);g.set(0xe8b21c);for(const s of[-1,1])W(g,s*5.2,.02,3,.16,.012,18);for(let i=0;i<9;i++)W(g,-4.4+i*1.1,.02,-5.2,.5,.012,1.5);
  // building: concrete slabs, a dark glass band, three shutters
  const c1=0xaaa79c,c2=0x8f8d84,F=-8;g.set(c1);W(g,0,y,-27.75,46,10,.5);for(const s of[-1,1]){W(g,s*22.75,y,-18,.5,10,20);W(g,s*13.7,y,-8.25,18.6,10,.5)}W(g,0,5.42,-8.25,8.9,4.6,.5);box(0,-18,46,20,10);g.set(c2);W(g,0,10,-18,47.2,.9,21.2);for(const s of[-1,1]){W(g,s*13.7,y,-7.95,18.7,.9,.3);W(g,s*23.05,y,-18,.3,.9,20.4)}g.set([.10,.16,.18],MAT.CURTAIN);W(g,0,7.4,-7.95,43,1.9,.3);W(g,-23,7.4,-18,.3,1.9,18);W(g,23,7.4,-18,.3,1.9,18);
  D.set(0x7d7b73);for(let i=-3;i<4;i++)if(i%2||!i&&0)W(D,i*6.4,y,F+.12,.9,7.2,.5);for(const s of[-22.4,22.4])W(D,s,y,F+.12,1,10,.5);for(let i=0;i<8;i++)W(D,-20+i*5.7,9.3,F+.18,.06,1.3,.05);
  const shutter=(x,w,h,col)=>{if(x)for(let i=0;i<h/.32;i++){D.set(i%2?col:dimHex(col,.86));W(D,x,y+i*.32,F+.14,w,.32,i%2?.26:.32)}D.set(0x22282a);W(D,x,h,F+.3,w+.9,.55,.7);for(const s of[-1,1])W(D,x+s*(w/2+.28),y,F+.28,.4,h+.1,.5);D.set(0xe8b21c);if(x)for(let i=0;i<floor(w/.8);i++)D.quad([X+x-w/2+i*.8,.06,Z+F+.32],[X+x-w/2+i*.8+.4,.06,Z+F+.32],[X+x-w/2+i*.8+.7,.42,Z+F+.32],[X+x-w/2+i*.8+.3,.42,Z+F+.32],[X+x,0,Z-99]);if(x){D.set(0xfff0c0,MAT.GLOW);W(D,x,h+1.0,F+.45,w*.5,.12,.2)}};
  shutter(0,8.4,5.4,0x39464a);shutter(-13,6.6,4.5,0x566064);shutter(13,6.6,4.5,0x566064);
  D.decal([X-7.2,5.95,Z+F+.4],[X+7.2,5.95,Z+F+.4],[X+7.2,7.35,Z+F+.4],[X-7.2,7.35,Z+F+.4],SIGN.hall,[X,6,Z-99]);
  // keypad, side door, cameras, alarm box
  D.set(0x1a2224);W(D,5.6,1.15,F+.45,.3,.46,.12);D.set(0x4fe0cc,MAT.GLOW);W(D,5.6,1.46,F+.52,.2,.08,.02);D.set(0xc8c4b8);for(let i=0;i<9;i++)W(D,5.52+(i%3)*.08,1.2+floor(i/3)*.075,F+.52,.05,.045,.02);D.set(0x2f3a3e);W(D,7.9,y,F+.1,1.1,2.3,.2);D.set(0xc8a060);W(D,8.25,1.1,F+.24,.06,.2,.08);D.set(0xd9402b);W(D,-6.3,4.4,F+.35,.7,.8,.24);D.set(0xffd0a0,MAT.GLOW);W(D,-6.3,4.7,F+.5,.3,.12,.03);
  for(const s of[-17.5,-4.9,4.9,17.5]){D.set(0xe8e4d8).pad(X+s,6.3,Z+F+.75,.14,.13,.3,.4,10,8).set(0x101416).ball(X+s,6.3,Z+F+1.06,.08,.08,.03,10,5).set(0x2a3336);W(D,s,6.42,F+.35,.08,.08,.5);D.set(0xff3a20,MAT.GLOW).ball(X+s+.08,6.37,Z+F+1.04,.025,.025,.02,6,4)}
  // roof plant
  for(let i=0;i<4;i++){D.set(0x9aa19c);W(D,-15+i*8,10.9,-20,3,1.6,2.6);D.set(0x22262a).cyl(X-15+i*8,12.5,Z-20,.95,.95,.08,16)}D.set(0x3a4448).cyl(X+19,10.9,Z-22,.08,.04,7,8);
  // perimeter fence, gate, guard hut and flood lights
  const post=(x,z)=>{D.set(0x4a5558);W(D,x,y,z,.12,3,.12);W(D,x,3,z,.05,.45,.05)};for(let i=0;i<=18;i++)for(const s of[-1,1])post(s*35,-28+i*3.3);for(let i=0;i<=21;i++){const x=-35+i*3.33;if(abs(x)>6)post(x,31.5)}D.set(0x6a767a);for(const s of[-1,1])for(const h of[.25,1.1,1.95,2.9])W(D,s*35,h,1.7,.04,.05,59.4);for(const s of[-1,1])for(const h of[.25,1.1,1.95,2.9])W(D,s*20.6,h,31.5,28.8,.05,.04);
  for(const s of[-1,1])for(let i=0;i<48;i++)W(D,s*35,.25,-27.7+i*1.24,.018,2.65,.018);for(let i=0;i<48;i++){const x=-34.7+i*1.476;if(abs(x)>6.2)W(D,x,.25,31.5,.018,2.65,.018)}
  box(-35,1.7,.6,60,3);box(35,1.7,.6,60,3);box(0,31.5,70,.6,3);
  g.set(0x2f3a3e);for(const s of[-1,1])W(g,s*6.3,y,31.5,.7,3.5,.7);D.set(0x2f3a3e);for(let i=0;i<24;i++)W(D,-5.75+i*.5,.3,31.5,.07,2.6,.07);for(const h of[.3,1.5,2.85])W(D,0,h,31.5,12,.1,.1);
  g.set(0xd8d2c2);W(g,11,y,25,3.4,2.9,3);g.set(0x2f3a3e);W(g,11,2.92,25,4.2,.25,3.8);g.set(0,MAT.GLASS);W(g,11,1.2,25,3.46,1.1,2.4);W(g,11,1.2,25,2.8,1.1,3.06);box(11,25,3.6,3.2,3);
  for(const[x,z]of[[-33,29],[33,29],[-33,-5],[33,-5]]){D.set(0x4a5558).cyl(X+x,0,Z+z,.16,.1,9,8);W(D,x,9,z,1.5,.14,.14);for(const s of[-.5,.5]){D.set(0x2f3a3e);W(D,x+s,8.85,z,.6,.45,.3);D.set(0xfff2cc,MAT.GLOW);W(D,x+s,8.9,z+(z>0?-.17:.17),.5,.34,.03)}box(x,z,.4,.4,9)}
  // a covered car, crates, cones, oil drums and Josh's van
  {D.set(0x8a9aa0).surf((u,v)=>{const a=u*PI,b=v*2-1,h=1.18*(1-abs(b)**3.2*.42)*(1+.02*sin(u*40)*(1-sin(a)));return[X-24+cos(a)*(1.08+.05*sin(b*14)),max(.03,sin(a)**.62*h),Z-1+b*2.4]},26,16,()=>[X-24,0,Z-1]);box(-24,-1,2.2,4.8,1.2)}
  for(let i=0;i<5;i++){D.set(0xa87a48);W(D,25+(i%3)*1.35,y+(i>2?1.2:0),-4.6+(i>2?.2:0),1.2,1.18,1.2);D.set(0x7a5530);for(const h of[.05,1.05])W(D,25+(i%3)*1.35,y+(i>2?1.2:0)+h,-4.6+(i>2?.2:0),1.24,.1,1.24)}box(26.4,-4.6,4,1.4,2.4);for(let i=0;i<3;i++)D.set([0x2f5fa0,0xd9402b,0x2f5fa0][i]).cyl(X-19+i*.95,0,Z-6.7,.4,.4,1.15,16).set(0x1a2224).cyl(X-19+i*.95,1.15,Z-6.7,.36,.36,.03,14);box(-18,-6.7,3,1,1.2);
  D.add(carMesh(CARS[1],2),X-11,0,Z+17,2.5,rgb(0x4f6b4a));const wm=new Mesh().set(0x15181a).cyl(-.12,0,0,.36,.36,.24,18,'x').set(0xb9b5aa).cyl(-.13,0,0,.22,.22,.26,14,'x');for(const s of[-1,1])for(const t of[-1.6,1.6]){const S=sin(2.5),C=cos(2.5),px=s*.94,pz=t;D.add(wm,X-11+px*C+pz*S,.36,Z+17-px*S+pz*C,2.5)}box(-11,17,3.9,4.6,2.4);
  const q=(x,z)=>{D.decal([X+x-.6,1.1,Z+31.3],[X+x+.6,1.1,Z+31.3],[X+x+.6,1.9,Z+31.3],[X+x-.6,1.9,Z+31.3],SIGN.keep,[X+x,1,Z+99])};D.decal([X-18.6,2.2,Z+F+.12],[X-17.2,2.2,Z+F+.12],[X-17.2,3.15,Z+F+.12],[X-18.6,3.15,Z+F+.12],SIGN.keep,[X-18,2,Z-99]);
  R.addStatic(g,X,Z,60);R.addStatic(D,X,Z,60);
  World.heist={x:X,z:Z,boxes:B,x0:X-34,x1:X+34,z0:Z-7.4,z1:Z+30.6,spawn:{x:X+1.5,z:Z+15},josh:{x:X-2.6,z:Z+9.5}};
  World.npcs.push({x:X-2.6,z:Z+9.5,h:.45,k:12,shirt:0x5f7048,pant:0x3a4048,skin:.12,reach:.12,josh:1})}
const dimHex=(c,k)=>rgb(c).map(v=>v*k);

function boatModels(R,M){
  const hull=(m,L,W,H,col,deck)=>{m.set(col).surf((u,v)=>{const t=v*2-1,w=W*(t>0?Math.sqrt(max(0,1-t**2.4)):1-.18*t*t),a=u*PI;return[cos(a)*w,H*.75-sin(a)**.7*H*1.15,t*L]},14,18,p=>[0,H*.5,p[2]*.96]);m.set(deck).surf((u,v)=>{const t=v*2-1,w=W*.95*(t>0?Math.sqrt(max(0,1-t**2.4)):1-.18*t*t);return[(u*2-1)*w,H*.68,t*L*.98]},2,18,()=>[0,-9,0]);m.set(col).box(0,-.2,-L+.05,W*1.6,H*.95,.12)};
  let m=new Mesh();hull(m,4.4,1.35,1.3,0xf4efe2,0xb98a55);m.set(0xf4efe2).pad(0,1.05,.4,.75,.4,1.4,.4,14,8).set(0x1a2a30).pad(0,1.12,.5,.77,.16,1.1,.4,14,6).set(0xc8c4b8).cyl(0,.9,.7,.07,.045,10,8).cyl(0,1.9,-3.3,.05,.05,4,6,'z');m.set([1,1,1],MAT.CLOTH);
  for(const[a,b,c,k]of[[[0,2.1,.55],[0,2.1,-3.1],[0,10.5,.6],.55],[[0,1.3,4.1],[0,1.9,1.0],[0,9,.85],.4]])m.surf((u,v)=>{const p=[0,1,2].map(i=>lerp(lerp(a[i],b[i],u),c[i],v));p[0]+=sin(u*PI)*sin(min(1,v*1.2)*PI)*k+k*.25*sin(u*PI)*(1-v);return p},7,9,()=>[-9,4,0]);M.sail=R.upload(m,34);
  m=new Mesh();hull(m,4,1.5,1.5,0x1d4a5a,0xe8dcc0);m.set(0xf4efe2).pad(0,1.35,.3,1.0,.55,1.5,.35,14,8).set(0x101c22).pad(0,1.55,.55,1.02,.2,1.35,.35,14,6).set(0xf4efe2).box(0,2.1,-.1,1.7,.12,1.9);M.motor=R.upload(m,20);
  // cargo ship
  m=new Mesh();hull(m,46,8,9,0x8a2f24,0x6a6f68);m.set(0x1a2a30).box(0,5.9,0,15,.8,70);m.set(0xf2ead8).box(0,6,-36,13,13,8).box(0,19,-36,16,3,6).set(0x101c22).box(0,19.8,-33.2,14.6,1.3,.8).set(0xe8b21c).cyl(0,20,-41,2,1.8,7,12).set(0x1a2224).cyl(0,26,-41,1.85,1.8,1,12);for(let i=0;i<8;i++)for(let k=0;k<5;k++)for(let h=0;h<2+((i*3+k)%3);h++)m.set([0xd9402b,0x1d6f73,0xe8b21c,0x3f5f8f,0xefe9da,0xc9764a][(i*5+k*3+h*7)%6]).box(-5.4+k*2.7,6.3+h*2.6,-26+i*6.6,2.55,2.5,6.2);M.ship=R.upload(m,3);
  // ferry
  m=new Mesh();hull(m,20,5.4,5,0xf4efe2,0x5a6a6c);m.set(0x1d6f73).box(0,2.0,0,10.4,.5,30);m.set(0xf4efe2).box(0,3.4,-2,9.4,3,27).box(0,6.4,-1,8,2.7,18).box(0,9.1,4,6,2.4,5);m.set(0x14262a).box(0,4.3,-2,9.5,1.1,25).box(0,7.2,-1,8.1,1,16.4).box(0,9.9,4.3,6.1,1,4.7);m.set(0xd9402b).cyl(0,9.1,-6,1.2,1.1,4,14);M.ferry=R.upload(m,3);
  m=new Mesh().set(0xd9402b).tube([[-1,.4,.4],[-.3,1,1],[.4,.95,.95],[.6,.4,.4],[2.4,.16,.16]],12).set(0xffd98a,MAT.GLOW).ball(0,2.6,0,.22,.24,.22,8,6);M.buoy=R.upload(m,20);
  m=new Mesh().set(0xf6f4ee).ball(0,0,0,.1,.1,.32,8,6).ball(0,.05,.3,.075,.075,.1,8,6).set(0xe8a030).cyl(0,.03,.38,.025,0,.12,5,'z').set(0x8d9496).box(0,-.01,-.38,.14,.02,.2);M.gull=R.upload(m,24);
  M.wing=R.upload(new Mesh().set(0xf2f0ea).quad([0,0,.15],[.55,.05,.12],[.55,.05,-.12],[0,0,-.16],[0,-9,0]).set(0x9aa2a4).quad([.55,.05,.12],[1.1,0,-.08],[1.1,0,-.2],[.55,.05,-.12],[.5,-9,0]),48)}
// moving things on and over the water
const FLEET=[...Array(9)].map((_,i)=>({k:'sail',r:345+(i*53)%170,a:i*.7,v:(i%2?-1:1)*(.006+.002*(i%3)),c:i})).concat([{k:'ship',r:470,a:1.1,v:.0032},{k:'ship',r:560,a:4.1,v:-.0026},{k:'ferry',r:355,a:2.6,v:.009},{k:'ferry',r:420,a:5.4,v:-.008}]);
function drawOutside(ex,ez){
  const C=SIZE/2,t=time,sea=-2.2,nearHead=(x,z)=>hypot(x-HEAD.x,z-HEAD.z)<150;
  for(const b of FLEET){const a=b.a+t*b.v,x=C+cos(a)*b.r,z=C+sin(a)*b.r;if(nearHead(x,z)||hypot(x-ex,z-ez)>900)continue;const h=Math.atan2(-sin(a)*Math.sign(b.v),cos(a)*Math.sign(b.v)),w=b.k==='sail'?1:.25,c=b.k==='sail'?rgb([0xffffff,0xf6e7c0,0xf08a6a,0xbfe0dc][b.c%4]):[1,1,1];R.put(M[b.k],mat4.trs(x,sea+sin(t*1.3+b.a*9)*.18*w,z,h,sin(t*1.1+b.a*5)*.03*w,sin(t*.9+b.a*7)*.06*w+(b.k==='sail'?.1:0)),...c)}
  if(hypot(168-ex,-46-ez)<420)for(const b of World.moored)R.put(M[b.k],mat4.trs(b.x,sea+sin(t*1.4+b.x)*.1,b.z,b.h,sin(t+b.z)*.015,sin(t*1.2+b.x*2)*.04),...(b.k==='sail'?[1,.97,.9]:[1,1,1]));
  for(let i=0;i<14;i++){const a=i/14*2*PI,x=C+cos(a)*318,z=C+sin(a)*318;if(max(abs(x-C),abs(z-C))>280&&!nearHead(x,z))R.put(M.buoy,mat4.trs(x,sea+sin(t*1.6+i)*.25,z,0,sin(t+i)*.1,cos(t*1.1+i)*.1))}
  if(mode==='cut')return;const edge=min(ex,ez,SIZE-ex,SIZE-ez);if(edge<95||World.zone)for(let i=0;i<11;i++){const q=t*(.22+.03*(i%4))*(i%2?1:-1)+i*1.7,r=16+i*3.2,gx=clamp(ex,-40,SIZE+40)+(World.zone?ex-clamp(ex,-40,SIZE+40):0)+cos(q)*r+sin(i)*14,gz=ez+sin(q)*r+cos(i*2)*14,y=11+i%5*3+sin(t*.6+i)*2,h=Math.atan2(-sin(q)*(i%2?1:-1),cos(q)*(i%2?1:-1)),f=sin(t*7+i*2)*.5*(sin(t*.5+i)>-.2?1:.12)+.1,m=mat4.trs(gx,y,gz,h,0,(i%2?-1:1)*.3);R.put(M.gull,m);R.put(M.wing,mat4.mul(m,mat4.trs(.05,.04,0,0,0,f)));R.put(M.wing,mat4.mul(m,mat4.trs(-.05,.04,0,PI,0,-f)))}}
