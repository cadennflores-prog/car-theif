// The city: an 8 x 8 grid of blocks. Roads run along multiples of 64 m.
const N=8,Q=64,RW=8,SIZE=N*Q;
const World={boxes:Array.from({length:N*N},()=>[]),props:[],garages:[],stores:[],npcs:[],moored:[],zone:null,heist:null,slots:[],lots:[]};
const blockAt=(x,z)=>{const i=floor(x/Q),j=floor(z/Q);return i<0||j<0||i>=N||j>=N?-1:j*N+i};
function solid(x,z,sx,sz,h,y0=0){const b={y0,x0:x-sx/2,x1:x+sx/2,z0:z-sz/2,z1:z+sz/2,h},k=blockAt(x,z);if(k>=0)World.boxes[k].push(b);return b}
const prop=(t,x,z,h=0,s=1)=>World.props.push({t,x,z,y:.15,h,s,p:0,hit:['tree','pine','palm','cactus'].includes(t)?0:t==='bench'?.7:t==='planter'?.5:.35});

// chunky letters made of blocks
const GLYPH={T:'111010010010010',O:'111101101101111',L:'100100100100111',S:'111100111001111',C:'111100100100111',H:'101101111101101',P:'111101111100100'};
function letters(m,t,x,y,z,px,hex){m.set(hex);const w=t.length*4-1;[...t].forEach((c,i)=>[...(GLYPH[c]||'')].forEach((b,k)=>{if(b==='1')m.box(x+(i*4+k%3-w/2+.5)*px,y+(4-floor(k/3))*px,z,px,px,.3)}))}
function buildCity(R){
  _seed=CITIES[CITY.id].seed;const cold=isSnow();const hot=isHot(),pick=a=>a[srand()*a.length|0],rr=(a,b)=>a+srand()*(b-a);
  const WALLS=hot?ADOBE:[0xd8a24a,0xb8573a,0xe6d3a8,0x6f9a94,0xc97f5b,0xd9c7b0,0x8a4b3c,0xa9b89a,0xe0b7a0];
  let m=new Mesh();
  // ground, sea and distant islands
  m.set(0,MAT.ROAD).quad([-RW,0,-RW],[SIZE+RW,0,-RW],[SIZE+RW,0,SIZE+RW],[-RW,0,SIZE+RW],[0,-9,0]);R.addStatic(m,SIZE/2,SIZE/2,SIZE);Object.assign(R.statics.at(-1),{flat:1,always:1});
  m=new Mesh().set(0,MAT.WATER).quad([-1500,-2.2,-1500],[2000,-2.2,-1500],[2000,-2.2,2000],[-1500,-2.2,2000],[0,-9,0]);R.addStatic(m,SIZE/2,SIZE/2,3000);Object.assign(R.statics.at(-1),{flat:1,always:1});
  // sea wall and promenade
  m=new Mesh();const e0=-RW-5,L=SIZE+2*RW+10;
  for(const[x,z,sx,sz]of[[SIZE/2,e0+2.5,L,5],[SIZE/2,SIZE+RW+2.5,L,5],[e0+2.5,SIZE/2,5,L-10],[SIZE+RW+2.5,SIZE/2,5,L-10]]){m.set(0xb9ad94,MAT.PAVE).box(x,-3,z,sx,3.15,sz);
    const h=sx>sz,s=h?Math.sign(z-SIZE/2):Math.sign(x-SIZE/2);m.set(0xefe9da).box(x+(h?0:s*2.2),.95,z+(h?s*2.2:0),h?sx:.1,.1,h?.1:sz);for(let k=-L/2+2;k<L/2;k+=4)m.box(h?x+k:x+s*2.2,.1,h?z+s*2.2:z+k,.12,.9,.12)}
  R.addStatic(m,SIZE/2,SIZE/2,SIZE);R.statics.at(-1).always=1;
  // a pier with a harbour crane
  if(!cold&&!hot){  m=new Mesh().set(0x8b7a62).box(-46,-2.5,220,76,2.5,14).set(0xd9402b);for(const a of[-1,1])for(const b of[-1,1])m.box(-50+a*6,0,220+b*5,1,26,1);m.box(-50,26,220,16,2,13).box(-62,28,220,64,2,3).box(-50,28,220,2,16,2,.3,.3).set(0xefe9da).box(-44,28,220,6,5,6).set(0x22262a).box(-84,10,220,.15,18,.15).set(0x1d6f73).box(-84,7,220,3,3,8);R.addStatic(m,-46,220,60);R.statics.at(-1).always=1;}

  // D holds small trim that is only drawn nearby, G holds see-through glass
  let D=new Mesh(),G=new Mesh(),shopN=0;
  const dim=(c,k)=>rgb(c).map(v=>v*k);
  // work on one wall: u runs left to right as you face it, y is height, o is distance out from it
  const wall=(fx,fz,nx,nz)=>{const tx=nz,tz=-nx,at=(u,y,o)=>[fx+tx*u+nx*o,y,fz+tz*u+nz*o],o0=y=>[fx-nx*9,y,fz-nz*9];return{at,nx,nz,
    box(M,u,y,o,su,sy,so){const p=at(u,0,o);M.box(p[0],y,p[2],abs(tx)*su+abs(nx)*so,sy,abs(tz)*su+abs(nz)*so);return this},
    pane(M,u0,u1,y0,y1,o){M.quad(at(u0,y0,o),at(u1,y0,o),at(u1,y1,o),at(u0,y1,o),o0(y0));return this},
    sign(M,n,u0,u1,y0,y1,o){M.decal(at(u0,y0,o),at(u1,y0,o),at(u1,y1,o),at(u0,y1,o),SIGN[n],o0(y0));return this},
    // three-sided strip: cheap ledge
    ledge(M,u,y,su,sy,so){const a=u-su/2,b=u+su/2;M.quad(at(a,y+sy,0),at(b,y+sy,0),at(b,y+sy,so),at(a,y+sy,so),[0,-99,0].map((v,i)=>i===1?v:at(u,0,0)[i]));M.quad(at(a,y,so),at(b,y,so),at(b,y+sy,so),at(a,y+sy,so),o0(y));M.quad(at(a,y,0),at(b,y,0),at(b,y,so),at(a,y,so),[at(u,0,0)[0],99,at(u,0,0)[2]]);return this}}};
  const roofBits=(x,y,z,w,d)=>{const X=k=>x+w*k,Z=k=>z+d*k;
    // stair hut, vents, air units, ducts
    m.set(0x8d8474).box(X(-.22),y,Z(.18),2.6,2.3,3).set(0x4a4f50).box(X(-.22),y+2.3,Z(.18),3,.16,3.4);D.set(0x7a3a2a).box(X(-.22)+1.32,y,Z(.18),.06,1.95,.95);
    for(let i=0;i<2;i++){const a=X(.12+i*.17),b=Z(-.2+rr(-.05,.05));m.set(0xa8aea8).box(a,y+.2,b,1.7,1.05,1.5);D.set(0x22262a).cyl(a,y+1.25,b,.52,.52,.05,14).set(0x6a7274);for(let q=0;q<5;q++)D.box(a,y+.36+q*.16,b+.76,1.5,.05,.03);for(const s of[-1,1])D.box(a+s*.6,y,b,.12,.2,1.4)}
    for(let i=0;i<4;i++){const a=X(rr(-.38,.38)),b=Z(rr(.28,.4)*(i%2?1:-1));D.set(0x9aa19c).cyl(a,y,b,.13,.13,.7,8).cyl(a,y+.7,b,.24,.05,.18,8)}
    D.set(0xb4b8b0).box(X(.1),y+.35,Z(.05),w*.5,.4,.45).box(X(.34),y,Z(.05),.45,.75,.45);
    if(srand()<.4){const a=X(.24),b=Z(.26);m.set(0x7a5236).cyl(a,y+2,b,1.35,1.3,2.5,16).set(0x4a3426).cyl(a,y+4.5,b,1.55,.05,1,16);D.set(0x2a2320);for(const q of[2.35,3.2,4.1])D.cyl(a,y+q,b,1.37,1.37,.06,16);for(const s of[-1,1])for(const t of[-1,1])D.box(a+s*.85,y,b+t*.85,.13,2,.13);D.box(a,y+1.9,b,2.2,.12,2.2)}
    else if(srand()<.5){D.set(0x1c2f4a);for(let i=0;i<3;i++){const a=X(-.05+i*.13),b=Z(.3);D.quad([a-.8,y+.25,b+.9],[a+.8,y+.25,b+.9],[a+.8,y+1.1,b-.6],[a-.8,y+1.1,b-.6],[a,-99,b])}}
    if(srand()<.5){const a=X(-.36),b=Z(-.34);D.set(0x3a4448).cyl(a,y,b,.04,.03,4.2,6);for(let i=0;i<4;i++)D.box(a,y+2.6+i*.4,b,1.5-i*.28,.03,.03)}};
  // shop at street level: rooms behind glass, door, lit sign, awning, lamps and things outside
  const storefront=(W,L,c)=>{const id=shopN++%SHOPS.length,[,kind,bg]=SHOPS[id],T=new Mesh().set(+('0x'+bg.slice(1))).c,frame=srand()<.5?dim(c,.45):[.05,.07,.07],door=(srand()<.5?-1:1)*(L*.5-2.1);
    m.set(frame);W.box(m,0,.15,.06,L-.5,3.5,.2);m.set(T,MAT.SHOP);const runs=[[-L/2+.55,door-.78],[door+.78,L/2-.55]].filter(([a,b])=>b-a>.9);
    for(const[a,b]of runs){m.set(T,MAT.SHOP);W.pane(m,a,b,.68,3.02,.175);D.set(frame);const n=max(1,Math.round((b-a)/1.9));for(let i=0;i<=n;i++)W.box(D,lerp(a,b,i/n),.62,.2,.075,2.44,.08);W.box(D,(a+b)/2,2.5,.2,b-a,.06,.07);D.set(T.map(v=>v*.7+.03));W.box(D,(a+b)/2,.15,.2,b-a+.1,.5,.12);D.set(0xd8cdb4);W.box(D,(a+b)/2,.63,.24,b-a+.15,.07,.2)}
    // door
    m.set(T,MAT.SHOP);W.pane(m,door-.5,door+.5,.42,2.42,.178);D.set(T.map(v=>v*.8+.02));for(const s of[-1,1])W.box(D,door+s*.58,.15,.2,.16,2.5,.1);W.box(D,door,2.42,.2,1.3,.2,.1).box(D,door,.15,.2,1.1,.28,.09);D.set(0xd0a040);W.box(D,door+.38,1.05,.29,.04,.42,.05);W.sign(D,'open',door-.3,door+.3,1.62,1.89,.2);D.set(0xb4a98e);W.box(D,door,.15,.62,1.7,.07,.8);
    // sign board, trim and spot lamps
    m.set(frame);W.box(m,0,3.06,.18,L-.3,.86,.24);W.sign(m,'s'+id,-min(L/2-.4,2.9),min(L/2-.4,2.9),3.1,3.1+min(L/2-.4,2.9)*2*112/512*.72,.31);D.set(0xd8cdb4);W.ledge(D,0,3.92,L-.1,.14,.42);
    for(const u of[-L*.28,L*.28]){D.set(0x1a2224);W.box(D,u,4.12,.42,.04,.04,.66);const p=W.at(u,4.02,.74);D.cyl(p[0],3.98,p[2],.13,.04,.16,8);D.set(0xffe2a0,MAT.GLOW).cyl(p[0],3.965,p[2],.1,.1,.02,8)}
    // awning with a scalloped edge
    if(srand()<.62&&runs[0]){const[a,b]=runs.reduce((p,q)=>q[1]-q[0]>p[1]-p[0]?q:p),n=Math.round((b-a)/.55),o9=W.at(0,-99,0);for(let i=0;i<n;i++){const p=lerp(a,b,i/n),q=lerp(a,b,(i+1)/n);D.set(i%2?rgb(0xf2ead8):T.map(v=>v*.9+.04));D.quad(W.at(p,3.05,.3),W.at(q,3.05,.3),W.at(q,2.55,1.45),W.at(p,2.55,1.45),o9);const mi=(p+q)/2,ob=W.at(0,2.4,0);D.quad(W.at(p,2.55,1.45),W.at(q,2.55,1.45),W.at(q-.08,2.32,1.46),W.at(p+.08,2.32,1.46),ob)}D.set(0x2a3a3c);for(const u of[a+.05,b-.05]){W.box(D,u,2.53,.85,.03,.03,1.2)}}
    // round hanging sign
    {const u=-door*.0+(door>0?-1:1)*(L/2-.35);D.set(0x1a2224);W.box(D,u,4.55,.6,.05,.05,1.2);const a=W.at(u,3.62,.35),b=W.at(u,3.62,1.15),h=q=>[q[0],4.42,q[2]],e=.02,off=(q,s)=>[q[0]+W.nz*s*e,q[1],q[2]-W.nx*s*e];for(const s of[-1,1]){const[A,B]=s*(W.nz-W.nx)>0?[b,a]:[a,b];D.decal(...[A,B,h(B),h(A)].map(q=>off(q,s)),SIGN['b'+id],off(a,-s*40))}}
    // goods on the pavement
    const out=(t,u,o,h=0)=>{const p=W.at(u,0,o);prop(t,p[0],p[2],Math.atan2(W.nx,W.nz)+h)};
    if(kind==='cafe'||kind==='noodles'||kind==='deli')for(const u of[-door*.1-1.6*Math.sign(door),-door*.75])out('table',u,1.5,PI/2);else if(kind==='florist'||kind==='hotel')for(const s of[-1,1])out('planter',door+s*1.35,.8);else if(srand()<.55)out('board',door-Math.sign(door)*1.5,1.5);
    if(kind==='grocer'||kind==='florist'||kind==='books'){const u0=-door*.45;for(let i=0;i<4;i++){const u=u0-1.4+i*.95;D.set(0x9b6a3e);W.box(D,u,.15,.7,.85,.55,.6);D.set([0xd9402b,0xe8b21c,0x6d9a3e,0xe07a1f][i]);for(let q=0;q<9;q++){const p=W.at(u-.28+(q%3)*.28,0,.52+floor(q/3)*.19);kind==='books'?D.box(p[0],.7,p[2],.17,.12+.05*(q%2),.12):D.ball(p[0],.74,p[2],.09,.08,.09,7,5)}}}};
  const building=(x,z,w,d,h,c,shop=true,faces=null)=>{const y=.15;solid(x,z,w,d,h);m.set(c,MAT.WALL).box(x,y,z,w,h,d);const t=dim(c,.72),lt=[.60,.53,.42],style=srand()*3|0,trim=style===1?lt:t;
    // roof edge: parapet, coping and brackets
    for(const[a,b,sx,sz]of[[0,-d/2,w+.3,.35],[0,d/2,w+.3,.35],[-w/2,0,.35,d],[w/2,0,.35,d]]){m.set(c).box(x+a,y+h,z+b,sx,.85,sz);m.set(trim).box(x+a,y+h+.85,z+b,sx+.18,.13,sz+.18).box(x+a,y+h-.35,z+b,sx+.42,.3,sz+.42)}
    m.set(0x57584f).box(x,y+h,z,w-.5,.1,d-.5);
    const sides=[[0,1,w,d],[0,-1,w,d],[1,0,d,w],[-1,0,d,w]];
    for(const[nx,nz,L,dp]of sides){const W=wall(x+nx*dp/2,z+nz*dp/2,nx,nz),street=shop&&(!faces||faces.some(f=>f[0]===nx&&f[1]===nz)),fl=floor((h-.3)/3.3),n=floor(L/3+.01);
      D.set(trim);for(let u=-L/2+.4;u<L/2;u+=1.15)W.box(D,u,y+h-.72,.14,.2,.38,.28);
      if(cold&&street){D.set([.72,.84,.93],MAT.SHINE);for(let u=-L/2+.3;u<L/2;u+=.55+srand()*.7){const p=W.at(u,0,.28),q=.25+srand()*.6;D.cyl(p[0],y+h-.42-q,p[2],0,.055,q,4);if(srand()<.5)D.cyl(p[0],y+3.72-q*.5,p[2]+0,0,.045,q*.5,4)}}
      // sills and lintels line up with the painted windows
      if(shop)for(let f=1;f<fl;f++)for(let i=0;i<n;i++){const u=-L/2+(i+.5)*3,yy=y+f*3.3;if(u>L/2-1)continue;D.set(lt);W.ledge(D,u,yy+.55,2.05,.12,.2);if(style!==2)W.ledge(D,u,yy+2.86,2.0,.2,.1);const q=srand();if(q<.07){D.set(0xb8bdb6);W.box(D,u,yy+.72,.22,.8,.5,.45);D.set(0x5a6264);W.box(D,u,yy+.78,.455,.68,.36,.02)}else if(q<.17&&street){D.set(0x6b4a33);W.box(D,u,yy+.67,.17,1.6,.2,.26);for(let k=0;k<5;k++){const p=W.at(u-.6+k*.3,0,.2);D.set(k%2?0xd9402b:0x4f7a3c,k%2?0:MAT.LEAF).ball(p[0],yy+.95,p[2],.14,.12,.12,6,4)}}}
      // drainpipe, and a band above the ground floor
      D.set(dim(c,.4));{const p=W.at(L/2-.22,0,.1);D.cyl(p[0],y+3.9,p[2],.06,.06,h-4.4,6)}if(shop){m.set(trim);W.box(m,0,y+3.82,.08,L+.16,.3,.2)}
      if(style===2&&shop)for(let i=0;i<=n;i++){m.set(t);W.box(m,clamp(-L/2+i*3,-L/2+.2,L/2-.2),y+4.1,.09,.34,h-4.4,.2)}
      if(street){storefront(W,L,c);
        if(style===0&&fl>3&&L>12){// fire escape
          const u=L*.17;for(let f=2;f<fl;f++){const yy=y+f*3.3+.2;D.set(0x2a2320);W.box(D,u,yy,.62,3.4,.06,1.05);for(const s of[-1,1])W.box(D,u+s*1.7,yy,.62,.05,1,.05);W.box(D,u,yy+.95,1.12,3.4,.05,.05).box(D,u,yy+.5,1.12,3.4,.04,.04);for(let k=-4;k<5;k++)W.box(D,u+k*.4,yy,1.12,.03,.95,.03);if(f<fl-1)for(const o of[.45,.8])D.quad(W.at(u-1.3,yy,o),W.at(u-1.05,yy,o),W.at(u+1.2,yy+3.3,o),W.at(u+.95,yy+3.3,o),W.at(u,yy,-9));if(f<fl-1)for(let k=0;k<9;k++)W.box(D,u-1.15+k*.255,yy+.15+k*.36,.62,.24,.03,.4)}}
        if(style===1&&fl>2)for(let f=2;f<fl;f++)for(const i of[1,n-2]){if(i<0||i>=n)continue;const u=-L/2+(i+.5)*3,yy=y+f*3.3+.35;D.set(lt);W.box(D,u,yy,.6,2.5,.16,1.15);D.set(0x1a2224);W.box(D,u,yy+1.0,1.13,2.5,.05,.05);for(const s of[-1,1])W.box(D,u+s*1.23,yy+1.0,.6,.05,.05,1.1);for(let k=0;k<11;k++)W.box(D,u-1.2+k*.24,yy+.16,1.13,.03,.85,.03)}}
      else if(shop){// back wall: service door, pipes, posters or a mural
        D.set(0x3a4a4c);W.box(D,-L*.2,y,.06,1.1,2.2,.12);D.set(0x9aa19c);W.box(D,L*.25,y+.5,.2,.9,1.2,.4);m.set(c);W.box(m,0,y,.03,L-.6,3.4,.1);if(L>9)for(let k=0;k<3;k++)W.sign(D,'p'+((k+shopN)%6),-L*.05+k*1.1,-L*.05+k*1.1+.9,1.0,2.31,.1)}}
    if(shop&&h>13&&srand()<.35){const s=faces&&faces.some(f=>f[0]===1)?-1:1,W=wall(x+s*w/2,z,s,0),k=min(d*.42,h*.4);m.set(c);W.box(m,0,y+4.4,.24,k*2+.2,k*2+.2,.5);W.sign(m,'m'+(srand()*3|0),-k,k,y+4.5,y+4.5+k*2,.5)}
    roofBits(x,y+h+.1,z,w-1,d-1)};
  const tree=(x,z,t='tree')=>{if(hot)t=t==='pine'||srand()<.3?'cactus':'palm';prop(t,x,z,srand()*6,rr(.8,1.25));solid(x,z,.6,.6,3)};

  const z0=z=>z-1;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const cx=(i+.5)*Q,cz=(j+.5)*Q,k=MAP[j][i];m=new Mesh();D=new Mesh();G=new Mesh();
    m.set(0xc2b597,MAT.PAVE).box(cx,-.1,cz,48,.25,48).set(0x8f8672).box(cx,-.1,cz,48.4,.22,48.4);
    const g=(c,y=.16)=>m.set(hot?0xc9955c:c,MAT.GRASS).box(cx,.05,cz,40,y-.05+.02,40);
    if(k==='T'){const c=pick([0x3e8f92,0xb98f4a,0x5f7f9a,0xa86a4c]),h=rr(42,88),w=rr(20,26);building(cx,cz,38,38,10.2,pick(WALLS));solid(cx,cz,w,w,h);
      m.set(c,MAT.CURTAIN).box(cx,9,cz,w,h*.62,w).box(cx,9+h*.62,cz,w*.8,h*.28,w*.8).box(cx,9+h*.9,cz,w*.55,h*.1,w*.55);m.set(0xefe9da).box(cx,9+h*.62,cz,w+.6,.6,w+.6).box(cx,9+h*.9,cz,w*.8+.6,.6,w*.8+.6);
      if(srand()<.6)m.set(0xd9402b).cyl(cx,9+h,cz,.35,.06,rr(9,18),6)}
    if(k==='M')for(const a of[-1,1])for(const b of[-1,1])building(cx+a*10.4,cz+b*10.4,18.6,18.6,3.3*(rr(3.5,8)|0)+.4,pick(WALLS),true,[[a,0],[0,b]]);
    if(k==='S'){for(const b of[-1,1])for(let q=-1;q<2;q++)building(cx+q*13.35,cz+b*13,13,14,3.3*(rr(2.2,5)|0)+.4,pick(WALLS),true,q?[[q,0],[0,b]]:[[0,b]]);
      m.set(0x4a4f50).box(cx,.05,cz,48,.12,11);for(let q=0;q<5;q++)prop('bin',cx+rr(-18,18),cz+pick([-4.9,4.9]))}
    if(k==='P'){g(0x6d8f45);m.set(0xd8c08c).box(cx,.08,cz,40,.13,4).box(cx,.085,cz,4,.13,40).cyl(cx,.08,cz,9,9,.14,20).set(0,MAT.WATER).cyl(cx,.1,cz,5,5,.16,20).set(0xefe9da).cyl(cx,.1,cz,.8,.5,2.2,10).cyl(cx,2.2,cz,1.6,1.8,.25,12);solid(cx,cz,3.2,3.2,2.4);
      for(let q=0;q<22;q++){const x=rr(-18,18),z=rr(-18,18);if(abs(x)>4&&abs(z)>4&&hypot(x,z)>11)tree(cx+x,cz+z,srand()<.3?'pine':'tree')}for(const s of[-1,1]){prop('bench',cx+s*7.5,cz+3.2,PI);prop('bench',cx+s*3.2,cz-8,s*PI/2)}}
    if(k==='H')for(const a of[-1,1])for(const b of[-1,1]){if(a<0&&b<0)g(0x7d9a4e);const x=cx+a*10.5,z=cz+b*10,w=rr(9,11),d=rr(8,10),h=pick([3.4,6.7]),c=pick(WALLS);solid(x,z,w,d,h+3);m.set(c,MAT.WALL).box(x,.15,z,w,h,d);
      const Y=.15+h,X=w/2+.5,Z=d/2+.5,o=[x,0,z];m.set(pick([0xa8432e,0x5a4a48,0x2f5557])).quad([x-X,Y,z-Z],[x+X,Y,z-Z],[x+X,Y+2.9,z],[x-X,Y+2.9,z],o).quad([x-X,Y,z+Z],[x+X,Y,z+Z],[x+X,Y+2.9,z],[x-X,Y+2.9,z],o).set(c);for(const s of[-1,1])m.quad([x+s*w/2,Y,z-Z+.4],[x+s*w/2,Y,z+Z-.4],[x+s*w/2,Y+2.7,z],[x+s*w/2,Y+2.7,z],o);
      m.set(0x8a4b3c).box(x+w*.25,Y+.6,z+1,.9,3.2,.9).set(0xefe9da).box(x,.15,z+b*(d/2+.9),2.6,.3,1.6).set(0xd9402b).box(x,.2,z+b*d/2,1.1,2.2,.16);{const W=wall(x,z+b*d/2,0,b),dr=0,o9=[x,-99,z];D.set(0xf2ead8);W.box(D,0,.15,.06,1.5,2.45,.1);m.set(0xd8cdb4);W.box(m,0,2.95,.95,3.6,.16,1.9);D.set(0xf2ead8);for(const s of[-1.65,1.65])W.box(D,s,.15,1.75,.14,2.85,.14).box(D,s*.98,.95,1.0,.06,.06,1.5);for(const s of[-1,1])for(let q=0;q<6;q++)W.box(D,s*1.62,.45,.4+q*.24,.04,.55,.04);D.set(0xb9ad94);W.box(D,0,.15,1.0,3.6,.18,1.9).box(D,0,.15,2.15,2,.1,.5);D.set(0xb5a688);W.box(D,0,.13,3.6,1.3,.06,3.2);D.set(0xffe2a0,MAT.GLOW);W.box(D,.95,2.2,.12,.12,.2,.12);D.set(0xd0a040);W.box(D,.4,1.2,.12,.06,.06,.06);
      for(const[nx,nz,L,o]of[[0,1,w,d/2],[0,-1,w,d/2],[1,0,d,w/2],[-1,0,d,w/2]]){const V=wall(x+nx*o,z+nz*o,nx,nz);for(let f=0;f<(h>5?2:1);f++)for(let q=0;q<floor(L/3);q++){const u=-L/2+(q+.5)*3,y=.15+f*3.3;if(nz===b&&!f&&abs(u)<1.6)continue;D.set(0xf2ead8);V.ledge(D,u,y+.55,2.1,.1,.18);V.ledge(D,u,y+2.84,2.1,.12,.08);D.set(dim(c,.42));for(const s of[-1,1])V.box(D,u+s*1.2,y+.66,.03,.42,2.16,.05)}D.set(0xe8e0cc);V.box(D,0,.15+h-.16,.42,L+1,.12,.12)}
      // picket fence, letter box, chimney pot, roof ridge
      D.set(0xf2ead8);for(let q=0;q<22;q++){const u=-5.4+q*.5;if(abs(u)<.8)continue;W.box(D,u,.15,5.4,.09,.85,.04)}for(const s of[-1,1])for(const y of[.35,.72])W.box(D,s*3.1,y,5.37,4.6,.07,.03);D.set(0x2f5fa0);W.box(D,1.2,.15,5.6,.06,.95,.06).box(D,1.2,1.05,5.6,.22,.2,.36);D.set(0xa8573a).cyl(x+w*.25,Y+3.8,z+1,.2,.16,.45,10);D.set(0x4a3a36).box(x,Y+2.82,z,w+1.1,.14,.3);for(let q=1;q<6;q++)for(const s of[-1,1])D.box(x,Y+2.9*q/6-.02,z+s*(d/2+.5)*(1-q/6),w+1.02,.05,.07);
      for(let q=0;q<5;q++){const p=W.at(-w/2+1+q*(w-2)/4,0,.5);if(abs(p[0]-x)<2)continue;D.set(q%2?0x4f7a3c:0x5f8b45,MAT.LEAF).ball(p[0],.5,p[2],.5,.5,.42,8,6,.12);D.set([0xd9402b,0xf2ead8,0xe07ab0][q%3]);for(let e=0;e<4;e++)D.ball(p[0]-.3+e*.2,.85+.06*(e%2),p[2]+b*.22,.06,.05,.06,6,4)}}
      tree(cx+a*18.4,cz+b*3,srand()<.4?'pine':'tree');m.set(0x3f6b3a,MAT.LEAF).box(cx+a*18.9,.15,z+b*2,.9,1.1,9)}
    if(k==='I'){for(const b of[-1,1]){const h=rr(7,11),c=pick([0x8fa39c,0xb8573a,0xc9a24a,0x5f7f82]);solid(cx-6,cz+b*11,26,16,h);m.set(c).box(cx-6,.15,cz+b*11,26,h,16);m.set(rgb(c).map(v=>v*.8));for(let q=-12;q<13;q+=1.5)for(const s of[-1,1])m.box(cx-6+q,.15,cz+b*11+s*8,.3,h,.12);
        for(let q=0;q<4;q++){const x=cx-19+q*6.5;m.set(0xb9b5aa).quad([x,h+.15,cz+b*11-8],[x,h+.15,cz+b*11+8],[x+6.5,h+2.6,cz+b*11+8],[x+6.5,h+2.6,cz+b*11-8],[x+3,-9,cz]).set(0,MAT.GLASS).quad([x+6.5,h+.15,cz+b*11-8],[x+6.5,h+.15,cz+b*11+8],[x+6.5,h+2.6,cz+b*11+8],[x+6.5,h+2.6,cz+b*11-8],[x,h,cz])}
        m.set(0x22262a).box(cx-6,.15,cz+b*2.96,5,4.4,.1);
        for(const nz of[-1,1]){const W=wall(cx-6,cz+b*11+nz*8.16,0,nz),yard=nz===-b;D.set(0x6a7274);if(yard){for(let q=0;q<9;q++)W.box(D,0,.4+q*.46,-.02,4.9,.06,.1);D.set(0xe8b21c);for(const s of[-1,1])W.box(D,s*2.65,.15,.1,.22,4.5,.3)}else for(const s of[-8,0,8]){D.set(0x7a8486);W.box(D,s,.15,.02,3.4,3.6,.1);D.set(0x59656a);for(let q=0;q<8;q++)W.box(D,s,.35+q*.42,.09,3.2,.05,.05);D.set(0xb9ad94);W.box(D,s,3.8,.55,4,.14,1.1)}
          m.set([.35,.42,.44],MAT.SHOP);W.pane(m,-12,-3.4,4.6,5.9,.1).pane(m,3.4,12,4.6,5.9,.1);D.set(0x2a3a3c);for(let q=0;q<14;q++){const u=(q<7?-12:3.4)+(q%7)*1.433;W.box(D,u,4.55,.12,.09,1.4,.08)}W.sign(D,'p'+((i+j+nz+7)%6),-2.6,-1.7,1.2,2.5,.14);D.set(0x9aa19c);const p=W.at(12.6,0,.25);D.cyl(p[0],.15,p[2],.11,.11,h,8)}
        for(let q=0;q<4;q++){const x=cx-15+q*6;D.set(0x9aa19c).cyl(x,h+1.6,cz+b*8,.45,.45,1.4,10).cyl(x,h+3.0,cz+b*8,.7,.12,.35,10)}for(let q=0;q<5;q++){const x=cx-17+rr(0,3)+q*.2,z=cz+b*rr(.4,2);D.set(0xb98a55);for(let e=0;e<3;e++)D.box(x,.15+e*.14,z,1.1,.05,1.1).box(x,.2+e*.14,z,.12,.09,1.1)}}
      for(let q=0;q<3;q++){const z=cz-14+q*13,n=srand()*3|0;solid(cx+15,z,2.6,6.4,2.8*(n+1));for(let y=0;y<=n;y++){m.set(pick([0xd9402b,0x1d6f73,0xe8b21c,0x3f5f8f,0xefe9da])).box(cx+15,.15+y*2.7,z,2.5,2.6,6.2);m.set(0x22262a).box(cx+15,.4+y*2.7,z,2.56,.1,6.26)}}}
    if(k==='L'){m.set(0x4a4f50).box(cx,.05,cz,40,.12,40);m.set(0xefe9da);for(const b of[-1,1])for(let q=-5;q<=5;q++){m.box(cx+q*3.4,.08,cz+b*15,.12,.11,5.5);if(q<5)World.slots.push({x:cx+q*3.4+1.7,z:cz+b*15,h:b>0?PI:0,k})}
      m.set(0xe8b21c).box(cx,.15,cz,3,3,3).set(0,MAT.GLASS).box(cx,1.3,cz,3.1,1,3.1).set(0xd9402b).box(cx,3.15,cz,3.8,.3,3.8);solid(cx,cz,3,3,3);for(let q=0;q<4;q++)prop('cone',cx+rr(-6,6),cz+rr(3,6))}
    if(k==='G'){// chop shop: open yard facing +z, big padlock on the roof
      m.set(0x4a4f50).box(cx,.05,cz+4,48,.12,40);const zf=cz-3,zb=cz-20,zm=(zf+zb)/2;
      for(const s of[-1,1]){building(cx+s*14.5,zm,9,17,7,0x1d6f73,false);m.set(0x22262a).box(cx+s*14.5,.15,zf+.02,6.4,4.2,.2).set(0xe8b21c).box(cx+s*14.5,4.35,zf+.05,7,.35,.35);
        m.set(0xc9bd9f).box(cx+s*9.9,.15,zm,.2,5.5,16.6).set(0x1d6f73).box(cx+s*9.85,.15,zm,.25,1.3,16.6).box(cx+s*7.4,.15,zf-.25,5.2,6.9,.5);solid(cx+s*7.4,zf-.25,5.2,.5,7)}
      // the hall you drive into
      m.set(0x1d6f73).box(cx,4.95,zf-.25,9.7,2.1,.5).box(cx,.15,zb+.25,20,6.9,.5);solid(cx,zb+.25,20,.5,7);solid(cx,zf-.25,9.7,.5,7,4.9);solid(cx,zm,20,17,8,5.65);
      m.set(0xc9bd9f).box(cx,.15,zb+.55,19.6,5.5,.12).set(0x5a4f42).box(cx,5.65,zm-.1,20,.2,16.7).set(0x3a4a4c).box(cx,7,zm,20.4,.6,17.2);
      m.set(0x6d7472).box(cx,.06,zm-.1,20,.13,16.7).set(0xe8b21c);for(const s of[-1,1])m.box(cx+s*2.1,.09,zm-1,.14,.12,8).box(cx,.09,zm-1+s*4,4.3,.12,.14);
      for(const s of[-1,1])for(const z of[zm-4,zm+4]){m.set(0x22262a).box(cx+s*4.5,5.45,z,.4,.2,3.4).set(0xfff0c0,MAT.GLOW).box(cx+s*4.5,5.4,z,.28,.06,3.2)}
      // tools and spares along the walls
      m.set(0xd9402b).box(cx-8.9,.15,zm-3,1.1,1.5,2.4).set(0x22262a);for(let q=0;q<4;q++)m.box(cx-8.33,.4+q*.33,zm-3,.03,.03,2.1);
      m.set(0x9b6a3e).box(cx+8.8,1.0,zm-2,1.4,.12,5).set(0x22262a);for(const q of[-2.3,2.3])m.box(cx+8.8,.15,zm-2+q,1.2,.86,.12);m.set(0x9aa19c).box(cx+8.7,1.12,zm-3,.5,.35,.4).set(0xe8b21c).cyl(cx+8.8,1.12,zm-1,.16,.16,.4,10);
      m.set(0x14181b);for(let c=0;c<3;c++)for(let q=0;q<4-c;q++)m.cyl(cx-8.7+c*1.15,.15+q*.28,zb+1.6,.52,.52,.26,14);
      m.set(0x3f5f8f).cyl(cx+7,.15,zb+1.5,.42,.42,1.2,14).set(0xd9402b).cyl(cx+8,.15,zb+1.4,.42,.42,1.2,14).set(0xb98a55).box(cx-8.6,.15,zm+3.5,1.5,1.2,1.5).box(cx-8.5,1.35,zm+3.4,1,.8,1);
      solid(cx-8.9,zm-1,1.2,7,2);solid(cx+8.8,zm-2,1.4,5.2,2);solid(cx-7.5,zb+1.6,4,1.2,2);solid(cx+7.5,zb+1.5,2,1.1,2);
      const F=wall(cx,zf,0,1),B=wall(cx,zb+.62,0,1);F.box(m,0,5.15,.1,9.3,1.85,.2);F.sign(m,'chop',-4.5,4.5,5.2,6.96,.22);for(const u of[-3,0,3]){D.set(0x1a2224);F.box(D,u,7.2,.55,.05,.05,1.1);const p=F.at(u,0,1.05);D.cyl(p[0],7.0,p[2],.17,.05,.22,10);D.set(0xffe2a0,MAT.GLOW).cyl(p[0],6.98,p[2],.13,.13,.02,10)}
      for(const s of[-1,1]){const W=wall(cx+s*14.5,zf,0,1);D.set(0x3a4448);for(let q=0;q<10;q++)W.box(D,0,.35+q*.4,.14,6.3,.05,.05);D.set(0xe8b21c);for(let q=0;q<7;q++)D.quad(W.at(-3.1+q*.95,.2,.16),W.at(-2.65+q*.95,.2,.16),W.at(-2.35+q*.95,.6,.16),W.at(-2.8+q*.95,.6,.16),W.at(0,0,-9));W.sign(D,s>0?'p1':'p5',3.45,4.3,1.0,2.24,.06)}
      // two-post lift with a stripped car on it, wheels off
      {const X=cx+6.1,Z=zb+4.3;for(const s of[-1,1]){m.set(0x2f5fa0).box(X+s*1.55,.15,Z,.32,3.5,.42);D.set(0x1a2224).box(X+s*1.38,.3,Z,.05,3.2,.2).box(X+s*.95,1.72,Z-.6,.9,.1,.13).box(X+s*.95,1.72,Z+.6,.9,.1,.13)}D.set(0x2f5fa0).box(X,3.62,Z,3.4,.16,.3);DET=.6;D.add(carMesh(CARS[2],2),X,1.52,Z,0,rgb(0x7fa6a0));DET=1;for(let q=0;q<4;q++)D.set(0x15181a).cyl(X-1.0+q*.12,.15+q*.24,Z+3.4,.33,.33,.22,16).set(0xb9b5aa).cyl(X-1.0+q*.12,.37+q*.24,Z+3.4,.17,.17,.02,12);solid(X,Z,3.6,4.8,3)}
      // peg wall, lockers, engine on a hoist, posters, strip of neon
      D.set(0x6b4a33);B.box(D,-5.5,1.1,.05,5.2,2.2,.08);for(let q=0;q<14;q++){D.set([0xd9402b,0xb9b5aa,0xe8b21c,0x22262a][q%4]);const u=-7.8+(q%7)*.76,y=q<7?1.35:2.35;if(q%3===0){B.box(D,u,y,.13,.07,.62,.05).box(D,u,y+.56,.13,.24,.13,.07)}else if(q%3===1){B.box(D,u,y,.13,.08,.6,.03).box(D,u,y+.55,.13,.19,.12,.03).box(D,u,y-.07,.13,.17,.1,.03)}else{B.box(D,u,y,.13,.05,.36,.05);D.set(0xc8c4b8);B.box(D,u,y+.36,.13,.022,.34,.022)}}
      B.sign(D,'p2',-1.9,-.9,1.7,3.15,.05).sign(D,'p0',-.7,.3,1.7,3.15,.05);D.set(0x4fe0cc,MAT.GLOW);B.box(D,0,5.15,.06,19,.05,.05);D.set(0xd9402b);{const X=cx-5.2,Z=zb+4.6;D.box(X,.15,Z-.7,.16,2.5,.16).box(X,2.5,Z,.16,.16,1.7).box(X-.5,.15,Z,.1,.12,1.7).box(X+.5,.15,Z,.1,.12,1.7);D.set(0x9aa19c).cyl(X,1.7,Z+.6,.02,.02,.85,6);D.set(0x6a7274).box(X,1.05,Z+.6,.62,.5,.75,.85,.95).set(0x9aa19c).box(X,1.5,Z+.6,.5,.22,.7).set(0x22262a);for(let q=0;q<4;q++)for(const s of[-1,1])D.cyl(X+s*.33,1.4,Z+.36+q*.16,.05,.04,.18,8);D.cyl(X,1.2,Z+1.0,.16,.16,.06,14,'z')}
      for(let q=0;q<4;q++){D.set(q%2?0x3f6b72:0x37606a).box(cx-9.35,.15,zm+4.2+q*.62,.7,1.95,.58);D.set(0x1a2224).box(cx-8.99,1.75,zm+4.2+q*.62,.02,.04,.34).box(cx-8.99,1.1,zm+4.05+q*.62,.03,.12,.04)}
      D.set(0x2c3638);for(const[a,b,w]of[[2.6,2.2,1.5],[-3.4,-1.2,1.1],[1.2,-4.4,.9]])D.cyl(cx+a,.19,zm+b,w*.5,w*.44,.006,16);
      World.npcs.push({x:cx+7.55,z:zm-2.4,h:PI/2,k:11,shirt:0x9a5a3a,pant:0x2f4f74,skin:.3,reach:.55},{x:cx-6.6,z:zb+5.4,h:1.9,k:2,shirt:0x6d9a3e,pant:0x2b3138,skin:.7,reach:.4});const y=8;m.set(0xe8b21c).box(cx,y,cz-11,8,7,2.4,.96,1).set(0x14181b).cyl(cx,y+3.8,cz-9.8,1,1,.1,14,'z').box(cx,y+1.6,cz-9.75,.8,2.2,.1).set(0xefe9da);for(let q=0;q<10;q++){const a=q/9*PI;m.box(cx+cos(a)*2.7,y+7+sin(a)*3-.4,cz-11,1.1,1.3,1.1)}for(const s of[-1,1])m.box(cx+s*2.7,y+6.4,cz-11,1.1,1.6,1.1);
      for(const s of[-1,1]){m.set(0x9aa19c).box(cx+s*19.5,.15,cz+3,.3,2.2,15);solid(cx+s*19.5,cz+3,.4,15,2.2);m.set(0x14181b);for(let q=0;q<3;q++)m.cyl(cx+s*17.5,.15+q*.3,cz+1+s,.55,.55,.28,12)}
      m.set(0x39434a).box(cx,.05,zf-.02,9.7,.17,.46);CITY.indoor.push([cx-10,cz-20.2,cx+10,cz-2.75]);World.garages.push({x:cx,z:cz+5,pad:{x:cx,z:cz-12},zf:cz-3,zb:cz-20,open:0,door:solid(cx,cz-3.25,9.6,.4,5)})}
    if(k==='X'){// tool store: walk in at the front (+z) and up to the counter
      const w=26,zf=cz+7,zb=cz-13,zm=(zf+zb)/2,d=20,H=4.6,C=0xa8492f,F=wall(cx,zf,0,1),B=wall(cx,zb+.5,0,1),cream=0xe6d3a8;
      m.set(0xb5a688,MAT.PAVE).box(cx,.05,cz+13.5,40,.13,13);m.set(0x7d5a3a).box(cx,.05,zm,w,.14,d);D.set(0x6b4a2f);for(let q=-12;q<13;q+=.8)D.box(cx+q,.185,zm,.025,.008,d-.8);
      for(const s of[-1,1]){m.set(C,MAT.WALL);const W=wall(cx+s*w/2,zm,s,0);m.set(C).box(cx+s*(w/2-.2),.15,zm,.4,H,d);solid(cx+s*(w/2-.2),zm,.4,d,H);const ww=w/2-1.6,u=s*(1.6+ww/2);
        // front wall with a real opening for the window
        m.set(C);F.box(m,u,.15,-.2,ww,.75,.4).box(m,u,3.2,-.2,ww,H-3.05,.4).box(m,s*(w/2-.4),.9,-.2,.8,2.3,.4).box(m,s*1.95,.9,-.2,.7,2.3,.4);solid(cx+u,zf-.2,ww,.4,H);
        G.set(0,MAT.CLEAR);F.pane(G,min(s*2.3,s*(w/2-.8)),max(s*2.3,s*(w/2-.8)),.9,3.2,-.1);m.set(0x1d4a4c);F.box(m,u,.82,-.05,ww-1.3,.14,.5).box(m,u,3.12,-.1,ww-1.3,.14,.3);D.set(0x1d4a4c);for(let q=0;q<4;q++)F.box(D,s*lerp(2.3,w/2-.8,q/3),.9,-.1,.09,2.25,.12);F.box(D,u,2.55,-.1,ww-1.4,.07,.08);
        m.set(0x1d6f73);F.box(m,s*1.52,.15,-.15,.24,3.2,.5);
        // window display: stepped plinth with toolboxes, padlocks and drills
        m.set(0xd8c49a);F.box(m,u,.15,-.95,ww-1.6,.7,1.0);for(let q=0;q<6;q++){const v=s*(2.9+q*1.45),p=F.at(v,0,-.95);if(q%3===0){D.set(0xd9402b).box(p[0],.85,p[2],.72,.36,.36).set(0xa82c1c).box(p[0],1.21,p[2],.72,.1,.36,.9,.6).set(0x22262a).box(p[0],1.31,p[2],.3,.05,.05)}else if(q%3===1){D.set(0xffc93c).pad(p[0],1.14,p[2],.21,.24,.09,.4,14,8).set(0xc8c4b8).surf((a,b)=>{const t=a*PI,r=b*2*PI;return[p[0]+cos(t)*(.14+cos(r)*.03),1.36+sin(t)*(.18+cos(r)*.03),p[2]+sin(r)*.03]},12,6,q=>[p[0],1.3,p[2]]).set(0x22262a).cyl(p[0],1.13,p[2]+.085,.04,.04,.012,10,'z').box(p[0],1.02,p[2]+.09,.025,.1,.01)}else{D.set(0x1d6f73).pad(p[0],1.32,p[2],.24,.09,.075,.5,12,8).box(p[0]-.1,.93,p[2],.1,.36,.1).set(0x22262a).box(p[0]-.1,.85,p[2],.2,.12,.16).set(0xb9b5aa).cyl(p[0]+.22,1.32,p[2],.035,.012,.24,8,'x')}}}
      m.set(C);F.box(m,0,3.3,-.2,3.3,H-3.15,.4);m.box(cx,.15,zb+.2,w,H,.4);solid(cx,zb+.2,w,.4,H);solid(cx,zf-.2,3.2,.4,H,3.2);solid(cx,zm,w,d,H+1,H);
      // brick skin outside, plaster and panelling inside
      for(const[nx,nz,L,o]of[[1,0,d,w/2],[-1,0,d,w/2]]){const W=wall(cx+nx*o,zm,nx,nz);D.set(0xc9b48a);W.box(D,0,.15,.04,L,.5,.08);for(let q=0;q<3;q++)W.sign(D,'p'+(q+(nx>0?0:3)),-5+q*4.2,-3.9+q*4.2,1.2,2.8,.04)}
      m.set(cream).box(cx,H-.02,zm,w-.6,.12,d-.6);m.set(0x4a3f3a).box(cx,H+.15,zm,w+.6,.5,d+.6).set(0x5a4c44).box(cx,H+.65,zm,w-.4,.08,d-.4);m.set(cream).box(cx,.29,zb+.45,w-.8,H-.5,.1);for(const s of[-1,1])m.box(cx+s*(w/2-.45),.29,zm,.1,H-.5,d-.8).set(0x1d6f73).box(cx+s*(w/2-.52),.19,zm,.06,1.15,d-.9).set(cream);
      D.set(0x3a2a1c);for(let q=-8;q<9;q+=4)D.box(cx,H-.3,zm+q,w-.8,.3,.24);
      // awning, sign, giant key
      for(let q=0;q<26;q++){const a=-w/2+q+.5,o9=[cx,-99,zf];D.set(q%2?0xf2ead8:0x1d6f73).quad(F.at(a-.5,3.7,.05),F.at(a+.5,3.7,.05),F.at(a+.5,3.05,1.6),F.at(a-.5,3.05,1.6),o9).quad(F.at(a-.5,3.05,1.6),F.at(a+.5,3.05,1.6),F.at(a+.34,2.78,1.62),F.at(a-.34,2.78,1.62),[cx,2.9,zf])}
      m.set(0x14262a);F.box(m,0,H+.72,-.55,13.2,2.7,.3);F.sign(m,'tools',-6.4,6.4,H+.84,H+3.3,-.38);D.set(0xffc93c,MAT.GLOW);for(let q=0;q<30;q++){const u=-6.5+q*13/29;for(const y of[H+.74,H+3.36]){const p=F.at(u,0,-.36);D.ball(p[0],y,p[2],.055,.055,.04,6,4)}}
      m.set(0xffc93c).surf((u,v)=>{const a=u*2*PI,b=v*2*PI;return[cx-4+cos(a)*(1.5+cos(b)*.36),H+5.3+sin(a)*(1.5+cos(b)*.36),zf-5+sin(b)*.36]},28,10,p=>{const l=hypot(p[0]-cx+4,p[1]-H-5.3)||1;return[cx-4+(p[0]-cx+4)/l*1.5,H+5.3+(p[1]-H-5.3)/l*1.5,zf-5]}).cyl(cx-2.3,H+5.3,zf-5,.34,.34,6.8,16,'x').pad(cx+3.7,H+4.5,zf-5,.36,.75,.24,.3,10,8).pad(cx+2.6,H+4.65,zf-5,.3,.6,.24,.3,10,8);m.set(0x3a302c);for(const s of[-3.4,3.4])m.box(cx+s,H+.7,zf-5,.22,3.2,.22);
      // counter: panelled front, glass case of locks, till, key machine
      const zc=zb+4.4,K=wall(cx,zc+.5,0,1);m.set(0x5a3a26).box(cx,.19,zc,9,1.0,.95).set(0xb98a55).box(cx,1.19,zc,9.4,.07,1.2);D.set(0x7a5236);for(let q=0;q<6;q++)K.box(D,-3.75+q*1.5,.34,.0,1.2,.68,.05);D.set(0xc8a060);K.box(D,0,.22,.08,9,.06,.06);solid(cx,zc,9.3,1.1,1.3);
      D.set(0x3a2a20).box(cx-2.6,1.26,zc,2.4,.05,.8).box(cx-2.6,1.62,zc,2.4,.03,.8);G.set(0,MAT.CLEAR).box(cx-2.6,1.31,zc,2.36,.31,.76);for(let q=0;q<9;q++)D.set([0xffc93c,0xc8c4b8,0xb87333][q%3]).pad(cx-3.6+q*.25,1.4,zc+.1*(q%2),.06,.065,.03,.4,8,6);
      D.set(0x22262a).box(cx+2.4,1.26,zc,.62,.2,.55).box(cx+2.4,1.46,zc-.14,.55,.34,.1).set(0x4fe0cc,MAT.GLOW).box(cx+2.4,1.52,zc-.08,.44,.2,.02);D.set(0xc8c4b8);for(let q=0;q<12;q++)D.box(cx+2.24+(q%4)*.1,1.46,zc+.05+floor(q/4)*.08,.06,.03,.05);
      D.set(0x1d6f73).pad(cx+3.7,1.42,zc,.32,.17,.22,.35,12,8).set(0xc8c4b8).cyl(cx+3.6,1.46,zc+.2,.13,.13,.05,16,'z').set(0xffc93c).box(cx+3.95,1.55,zc+.12,.05,.05,.3);
      // back wall: board of real tools, rows of keys, clock and posters
      m.set(0x8a5e38).box(cx,.95,zb+.75,16.6,3.05,.12);D.set(0x5a3a26);for(const y of[.9,3.95])B.box(D,0,y,.36,16.9,.12,.1);
      const T={hammer(u,y){D.set(0xb07a45);B.box(D,u,y,.38,.055,.6,.05);D.set(0x5a6264);B.box(D,u,y+.55,.38,.26,.11,.09).box(D,u+.15,y+.58,.38,.12,.05,.06)},wrench(u,y){D.set(0xc8c4b8);B.box(D,u,y+.08,.36,.075,.5,.03);for(const o of[0,.58])for(const s of[-1,1])B.box(D,u+s*.06,y+o,.36,.055,.15,.035)},driver(u,y,c){D.set(c);const p=B.at(u,0,.38);D.cyl(p[0],y+.36,p[2],.045,.035,.24,10);D.set(0xc8c4b8).cyl(p[0],y,p[2],.012,.014,.36,6)},saw(u,y){D.set(0xc8c4b8);D.quad(B.at(u-.36,y+.12,.37),B.at(u+.3,y+.2,.37),B.at(u+.3,y+.42,.37),B.at(u-.36,y+.24,.37),B.at(u,y,-9));D.set(0xb07a45);B.box(D,u+.42,y+.14,.37,.24,.34,.05)},pliers(u,y,c){for(const s of[-1,1]){D.set(c);B.box(D,u+s*.055,y,.37,.04,.34,.04);D.set(0x5a6264);B.box(D,u+s*.03,y+.34,.37,.05,.2,.035)}},spanners(u,y){for(let q=0;q<4;q++){D.set(0xc8c4b8);const h=.28+q*.08;B.box(D,u-.2+q*.13,y,.36,.035,h,.02).box(D,u-.2+q*.13,y+h,.36,.085,.07,.025)}}},names=Object.keys(T);
      for(let q=0;q<26;q++){const u=-7.7+(q%13)*1.28,y=q<13?1.25:2.35;T[names[(q*5+floor(q/13))%6]](u,y,[0xd9402b,0xe8b21c,0x2f5fa0][q%3])}
      D.set(0xffc93c);for(let q=0;q<44;q++)B.box(D,-7.9+q*.367,3.5+.1*(q%2),.33,.05,.17,.02).box(D,-7.9+q*.367,3.66+.1*(q%2),.33,.11,.1,.02);{const p=B.at(-10.6,0,-.02);D.set(0x22262a).cyl(p[0],3.3,p[2],.42,.42,.06,20,'z').set(0xf6efdc).cyl(p[0],3.3,p[2]+.05,.37,.37,.02,20,'z').set(0x22262a).box(p[0],3.3,p[2]+.08,.03,.26,.01).box(p[0]+.09,3.29,p[2]+.08,.2,.03,.01)}B.sign(D,'p4',9.3,10.5,1.2,2.94,.05).sign(D,'p0',10.8,12.0,1.2,2.94,.05).sign(D,'p3',-12.2,-11.1,1.2,2.8,.05);
      // shelving with stock, a barrel of handles, ladder, rug
      for(const s of[-1,1])for(const z of[zm-1,zm+4]){const x=cx+s*7.4;solid(x,z,6,1,2);m.set(0x3f5256);for(const y of[.19,.8,1.4,2.0])m.box(x,y,z,6,.05,1);D.set(0x2a3a3c);for(const q of[-2.97,0,2.97])for(const t of[-.47,.47])D.box(x+q,.19,z+t,.06,1.95,.06);
        for(const f of[-1,1])for(let r=0;r<3;r++)for(let q=0;q<9;q++){const X=x-2.62+q*.655,Y=.24+r*.6,Z=z+f*.25,t=(q+r*2+(f>0?1:4))%6,cc=[0xd9402b,0x1d6f73,0xe8b21c,0x2f5fa0,0xefe9da,0xb98a55][(q*7+r*3+f+1)%6];if(t===0)D.set(cc).cyl(X,Y,Z,.15,.15,.32,12).set(0xc8c4b8).cyl(X,Y+.32,Z,.155,.155,.02,12);else if(t===1)D.set(cc).box(X,Y,Z,.4,.3,.34).set(0xf6efdc).box(X,Y+.08,Z+f*.172,.26,.13,.005);else if(t===2){D.set(cc);for(let e=0;e<3;e++)D.box(X-.14+e*.14,Y,Z,.11,.24+.05*(e%2),.12)}else if(t===3)D.set(cc).pad(X,Y+.15,Z,.2,.15,.14,.4,10,6).set(0x22262a).box(X,Y+.3,Z,.16,.05,.04);else if(t===4)D.set(cc).box(X,Y,Z,.44,.1,.3).box(X,Y+.1,Z,.4,.1,.28).box(X+.02,Y+.2,Z,.42,.1,.3);else D.set(cc).cyl(X-.1,Y,Z,.075,.06,.26,8).cyl(X+.1,Y,Z,.075,.06,.3,8)}}
      D.set(0x7a5236).cyl(cx+3.2,.19,zf-2,.34,.3,.75,14);for(let q=0;q<7;q++)D.set(0xc9a06a).box(cx+3.05+(q%3)*.13,.6,zf-2.12+floor(q/3)*.13,.04,1.0+.1*(q%3),.04);D.set(0xb07a45);for(const s of[-1,1])D.box(cx-11.9,.19,zm-5+s*.24,.07,3,.07);for(let q=0;q<8;q++)D.box(cx-11.9,.5+q*.34,zm-5,.05,.05,.46);
      m.set(0x7a2a20).box(cx,.18,zf-3,2.6,.025,3.6);D.set(0xe0b060);for(const s of[-1,1])D.box(cx+s*1.18,.19,zf-3,.06,.02,3.4).box(cx,.19,zf-3+s*1.65,2.4,.02,.06);
      for(const s of[-7,0,7])for(const z of[zm-5,zm+2]){D.set(0x1a2224).cyl(cx+s,H-1.0,z,.015,.015,1,5).cyl(cx+s,H-1.25,z,.36,.08,.28,16);D.set(0xffe9b8,MAT.GLOW).ball(cx+s,H-1.24,z,.16,.1,.16,10,6)}
      F.sign(D,'open',1.75,2.2,1.7,1.9,.02);for(const s of[-1,1]){prop('planter',cx+s*2.6,zf+1.1);prop('bench',cx+s*7.5,zf+2.4,PI)}prop('board',cx+4.6,zf+2.6);
      for(const s of[-1,1])tree(cx+s*16.5,cz+16,'tree');CITY.indoor.push([cx-12.8,cz-13,cx+12.8,cz+6.7]);World.stores.push({x:cx,z:zc+1.5,kz:zc-1.2,front:{x:cx,z:zf+2.5}})}
    // kerb edge stones
    m.set(0xa79b80);for(const s of[-1,1]){m.box(cx,-.05,cz+s*24.05,48.4,.215,.3).box(cx+s*24.05,-.05,cz,.3,.215,47.8)}
    if(k==='A')winterMarket(cx,cz,m,D,tree);if(k==='B')buildBank(R,cx,cz,m,D);if(k==='F')buildFeg(R,cx,cz,m,D);if(k==='Y')buildTower(R,cx,cz,m,D,building);if(k==='O')buildHideout(R,cx,cz,m,D,building,tree);if(cold)snowTrim(cx,cz,D,k==='G'||k==='X');
    R.addStatic(m,cx,cz,46);R.addStatic(D,cx,cz,46,{det:1});R.addStatic(G,cx,cz,46,{blend:1,det:1});
    // street furniture and kerbside parking
    for(const s of[-1,1])for(const t of[-13,13]){prop('lamp',cx+t,cz+s*23.2,s>0?0:PI);if(k!=='G'||s<0)prop('lamp',cx+s*23.2,cz+t,s>0?PI/2:-PI/2)}
    for(const s of[-1,1]){if(k!=='G'&&srand()<.8)for(const t of[-6,6])tree(cx+t+rr(-1,1),cz+s*21.8);prop(pick(['bin','hydrant','mail']),cx+s*22,cz+rr(-19,-14));if(srand()<.5)prop('bench',cx+s*21.5,cz+rr(-3,3)+(k==='S'?8:0),s*PI/2);if(srand()<.6)prop('hydrant',cx+rr(14,18),cz+s*22.6);if(k==='M'||k==='S'||k==='T')for(const t of[-16,-9.5,9.5,16])if(srand()<.6)prop('meter',cx+t,cz+s*23.5,s>0?PI:0);if(k!=='I'&&k!=='G')for(const t of[-1,1])if(srand()<.45)prop('planter',cx+t*17.5,cz+s*22.3)}
    // traffic lights: one for each way into the junction, on the near right corner
    for(const[ax,az]of[[1,1],[-1,1],[-1,-1],[1,-1]]){const d=ax===az?[0,az]:[ax,0];prop('signal',cx+ax*22.7,cz+az*22.7,Math.atan2(-d[0],-d[1]));Object.assign(World.props.at(-1),{node:Math.round((cx+ax*32)/Q)+Math.round((cz+az*32)/Q)*(N+1),axis:d[0]?1:0})}
    for(const s of[-1,1])for(const t of[-13,-6,6,13]){if(k!=='G'||s<0)World.slots.push({x:cx+t,z:cz+s*25.4,h:s>0?PI/2:-PI/2,k});if(!(k==='G'||k==='S')||abs(t)>9||(k==='G'&&t===-6))World.slots.push({x:cx+s*25.4,z:cz+t,h:s>0?PI:0,k})}
  }
  cold?buildSnowOutside(R):hot?buildHeatOutside(R):buildOutside(R);busStop(R);
  World.grid=new Map();for(const p of World.props){const b=blockAt(p.x,p.z);if(!World.grid.has(b))World.grid.set(b,[]);World.grid.get(b).push(p)}
}
// push a circle out of anything solid; cb gets the contact normal
function collide(o,r,cb){
  const zn=World.zone;if(zn){o.x=clamp(o.x,zn.x0,zn.x1);o.z=clamp(o.z,zn.z0,zn.z1);push(zn.boxes,o,r,cb);return}
  const B=2.4;if(o.x<-RW-3){o.x=-RW-3;cb&&cb(1,0)}if(o.x>SIZE+RW+3){o.x=SIZE+RW+3;cb&&cb(-1,0)}if(o.z<-RW-3){o.z=-RW-3;cb&&cb(0,1)}if(o.z>SIZE+RW+3){o.z=SIZE+RW+3;cb&&cb(0,-1)}
  const k=blockAt(o.x,o.z);if(k>=0)push(World.boxes[k],o,r,cb)}
function push(list,o,r,cb){
  for(const b of list){if(b.off||b.top||b.y0>2)continue;const px=clamp(o.x,b.x0,b.x1),pz=clamp(o.z,b.z0,b.z1);let dx=o.x-px,dz=o.z-pz,d=hypot(dx,dz);if(d>=r)continue;
    if(d<1e-5){const s=[o.x-b.x0,b.x1-o.x,o.z-b.z0,b.z1-o.z],i=s.indexOf(min(...s));dx=i===0?-1:i===1?1:0;dz=i===2?-1:i===3?1:0;d=-s[i]}else{dx/=d;dz/=d}
    o.x+=dx*(r-d);o.z+=dz*(r-d);cb&&cb(dx,dz)}}
// 0..1 along the segment where it first meets a building, 1 if clear
function ray(x0,y0,z0,x1,y1,z1,pad=0,minH=0){
  let best=1;const i0=clamp(floor(min(x0,x1)/Q),0,N-1),i1=clamp(floor(max(x0,x1)/Q),0,N-1),j0=clamp(floor(min(z0,z1)/Q),0,N-1),j1=clamp(floor(max(z0,z1)/Q),0,N-1),dx=x1-x0||1e-9,dy=y1-y0||1e-9,dz=z1-z0||1e-9;
  const sets=[];if(World.zone)sets.push(World.zone.boxes);else for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)sets.push(World.boxes[j*N+i]);
  for(const l of sets)for(const b of l){if(b.off||b.h<minH&&b.h>0||(b.x1-b.x0<1&&b.z1-b.z0<1))continue;
    const a=(b.x0-pad-x0)/dx,c=(b.x1+pad-x0)/dx,d=(b.z0-pad-z0)/dz,e=(b.z1+pad-z0)/dz,f=(b.y0-y0)/dy,g=(b.h+pad-y0)/dy,t0=max(min(a,c),min(d,e),min(f,g)),t1=min(max(a,c),max(d,e),max(f,g));if(t1>=max(t0,0)&&t0<best)best=max(t0,0)}
  return best}
const sees=(a,b)=>ray(a.x,1.4,a.z,b.x,1.4,b.z)>=1;
