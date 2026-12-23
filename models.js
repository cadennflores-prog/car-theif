// The cars you can steal, plus people and street props. All shapes are built from code.
const CARS=[
 {id:'pebble',name:'Pebble',kind:'City runabout',L:3.5,W:.82,B:.82,T:1.5,cab:[-1.6,-1.25,.35,1.0],R:.29,ax:1.12,value:400,pins:3,rise:.75,tol:.105,top:30,acc:11,turn:2.7,hp:80,rare:10},
 {id:'breadbox',name:'Breadbox',kind:'Delivery van',L:5.1,W:1.0,B:1.0,T:2.35,van:1,cab:[0,0,1.35,2.1],R:.36,ax:1.6,value:700,pins:3,rise:.85,tol:.095,top:29,acc:9,turn:2.05,hp:150,rare:7},
 {id:'marlow',name:'Marlow',kind:'Family saloon',L:4.6,W:.92,B:.86,T:1.46,cab:[-1.65,-1.05,.35,1.05],R:.33,ax:1.42,value:950,pins:4,rise:.9,tol:.09,top:36,acc:13,turn:2.4,hp:100,rare:9},
 {id:'dray',name:'Dray',kind:'Pickup truck',L:5.3,W:1.02,B:1.06,T:1.88,bed:1,cab:[-.6,-.45,.7,1.2],R:.42,ax:1.65,value:1300,pins:4,rise:1,tol:.085,top:35,acc:14,turn:2.15,hp:160,rare:6},
 {id:'bulwark',name:'Bulwark',kind:'Big off-roader',L:4.9,W:1.06,B:1.14,T:1.98,cab:[-2.2,-2.05,.4,.95],R:.44,ax:1.55,value:1900,pins:5,rise:1.05,tol:.08,top:37,acc:14,turn:2.15,hp:180,rare:5},
 {id:'fennec',name:'Fennec',kind:'Sports coupe',L:4.4,W:.94,B:.80,T:1.32,cab:[-1.7,-.75,.1,.95],R:.34,ax:1.36,value:2800,pins:5,rise:1.15,tol:.074,top:43,acc:18,turn:2.6,hp:100,rare:4},
 {id:'vesper',name:'Vesper',kind:'Grand tourer',L:4.8,W:.98,B:.80,T:1.28,cab:[-1.95,-1.15,-.25,.6],R:.36,ax:1.5,value:4600,pins:6,rise:1.25,tol:.068,top:48,acc:21,turn:2.55,hp:110,rare:2.4},
 {id:'aurelio',name:'Aurelio',kind:'Mid-engine exotic',L:4.5,W:1.03,B:.80,T:1.17,wing:1,cab:[-1.0,-.5,.25,1.3],R:.36,ax:1.38,value:8500,pins:7,rise:1.4,tol:.06,top:54,acc:26,turn:2.7,hp:90,rare:1.2}];
const POLICE={id:'police',name:'Patrol car',L:4.7,W:.95,B:.88,T:1.48,cab:[-1.65,-1.05,.35,1.05],R:.35,ax:1.45,top:38,acc:14,turn:2.5,hp:100,police:1};
const PAINTS=[0xd9402b,0xe8b21c,0x1d6f73,0xefe9da,0x2b3138,0x7fa6a0,0x9a3f5a,0x3f5f8f,0xc9764a,0x5d7a3a];

// where the driver's eyes are, in car space (left seat)
const driverEye=d=>[d.W*.42,min(lerp(d.B,d.T,.68),d.B+.36),min(d.cab[2]-.32,d.cab[3]-1.0)];
// open: 0 = simple far copy with dark glass, 1 = the one you sit in, 2 = close-up with clear windows and a cabin
function carMesh(d,open=0){
  const m=new Mesh(),h=d.L/2,W=d.W,y0=.26+(d.R-.3)*.6,B=d.B,P=d.police,[z0,z1,z2,z3]=d.cab,white=[1,1,1],dark=0x14181b,low=d.id==='fennec'||d.id==='vesper'||d.wing;
  const paint=()=>m.set(P?0xf3efe4:white,P?0:MAT.PAINT),hood=B-(d.van?0:low?.035:.06),hole=open?[(d.van?.6:z0)+.02,z3-.03]:null,tail=B-(d.wing?-.04:.02);
  const seams=()=>{const cut=()=>m.set(0x101416),fr=z3+.02,H1=h-.3;for(const f of[u=>u,u=>1-u]){cut();
      for(const z of[lerp(z2,z3,.8),d.van||low||d.bed?null:lerp(z0,z3,.52),d.bed||d.van?null:max(z0+.42,-d.ax+d.R*1.2+.02)])if(z!=null)m.seam(f(.11),z,f(.33),z);
      if(!d.van&&!d.bed)m.seam(f(.112),max(z0+.42,-d.ax+d.R*1.2+.02),f(.112),lerp(z2,z3,.8));
      m.seam(f(.39),fr,f(.37),H1);if(!d.van&&!d.bed)m.seam(f(.38),z0-.04,f(.37),-h+.22);
      // chrome strip, side marker and shoulder crease
      m.set(0xd6d2c6).seam(f(.205),-d.ax+d.R*1.35>m.zr[0]?-d.ax+d.R*1.35:m.zr[0]+.05,f(.205),d.ax-d.R*1.35,.009,.007);m.set(0xe8a030,MAT.GLOW).seam(f(.24),d.ax+d.R*1.28,f(.24),d.ax+d.R*1.28+.09,.014,.007)}
    cut().seam(.37,H1,.63,H1);if(!d.van&&!d.bed){cut().seam(.37,-h+.22,.63,-h+.22);cut().seam(.21,-d.ax+.02,.21,-d.ax+.02);m.seam(.275,-h+.42,.275,-h+.54,.05,.003);paint();m.seam(.275,-h+.425,.275,-h+.535,.044,.005)}};
  m.set(white,MAT.PAINT);
  if(d.bed){
    m.loft([[-.76,W*.99,y0,B],[0,W,y0,B],[1.2,W,y0,B],[h-.4,W*.97,y0,B-.05],[h-.12,W*.93,y0+.02,B-.12],[h,W*.84,y0+.1,B-.26]],.9,hole);
    seams();m.set(white,MAT.PAINT).box(0,y0,-(h+.72)/2,W*1.96,.34,h-.72);for(const s of[-1,1])m.box(s*(W-.07),y0+.3,-(h+.72)/2,.14,B-y0-.3,h-.72);m.box(0,y0+.3,-h+.07,W*1.9,B-y0-.32,.12);
    m.set(0x22262a).box(0,y0+.34,-(h+.72)/2,W*1.72,.03,h-.9);for(const s of[-1,1])m.box(s*(W-.07),B,-(h+.72)/2,.17,.04,h-.74);
    m.set(0xb98a55).box(-.35,y0+.36,-1.9,.7,.5,.7).set(0x6b4a33).box(-.35,y0+.5,-1.9,.73,.06,.73).set(dark).lathe([[.2,.2],[.2,.34],[.42,.34],[.42,.2]],16)
  }else m.loft([[-h,W*.8,y0+.14,tail-.24],[-h+.1,W*.91,y0+.05,tail-.08],[-h+.35,W*.98,y0,tail],[-d.ax,W*1.01,y0,tail+.02],[-.2,W*(low?.95:.975),y0,B-.01],[z3,W*.98,y0,B],[d.ax,W*1.01,y0,hood+.03],[h-.4,W*.96,y0,hood-.07],[h-.12,W*.89,y0+.04,hood-.17],[h,W*.76,y0+.13,hood-.3]],low?.84:.9,hole);seams();
  // cabin: a curved shell with inset glass
  const wb=W*.86,wt=W*(d.van||d.id==='bulwark'?.8:.68),T=d.T,yb=B-.04,cr=d.van?.02:.05;
  const shell=(a,b,c,e)=>{
    // edges bow outward a little, so the pillars and roof are not dead straight
    const S=(t,v)=>{const x=lerp(wb,wt,v)+sin(v*PI)*.035,za=lerp(a,b,v)-sin(v*PI)*.03,zb=lerp(e,c,v)+sin(v*PI)*.05;return[x,yb+(T-yb)*v,lerp(za,zb,t)]},F=(u,v,k)=>{const p=S(k,v);return[p[0]*(u*2-1),p[1],p[2]+(k?1:-1)*(1-(u*2-1)**2)*.07]},ax=p=>[0,yb+.1,clamp(p[2],b+.1,c-.1)];
    if(open){
      const inside=open===1,strip=(f,u0,u1,v0,v1)=>m.surf((u,v)=>f(lerp(u0,u1,u),lerp(v0,v1,clamp(v,0,1))),5,6,ax),frame=()=>inside?m.set(0x3a3f40):paint(),side=s=>(u,v)=>{const p=S(u,v);return[s*p[0],p[1],p[2]]};
      const[ex,ey,ez]=driverEye(d),iw=W*.87,fl=y0+.03,za=max(a,ez-1.5),TAN=d.wing||d.id==='vesper'?0x8c3b2a:d.van||d.bed?0x5f6463:0xa58a68,DK=0x454b4c,MID=0x5c6362;
      frame();for(const s of[-1,1])for(const[u0,u1,v0,v1]of[[.945,1,0,1],[.0,.06,0,1],[low?.36:.47,low?.4:.51,0,1],[0,1,.92,1],[0,1,0,.12]])strip(side(s),u0,u1,v0,v1);
      for(const[u0,u1,v0,v1]of[[0,.045,0,1],[.955,1,0,1],[0,1,.94,1],[0,1,0,.08]])strip((u,v)=>F(u,v,1),u0,u1,v0,v1);if(!d.van)for(const[u0,u1,v0,v1]of[[0,.07,0,1],[.93,1,0,1],[0,1,.92,1],[0,1,0,.12]])strip((u,v)=>F(u,v,0),u0,u1,v0,v1);
      const roof=(y,o)=>m.surf((u,v)=>{const x=u*2-1,z=v*2-1;return[x*wt,T-y+cr*(1-x**4)*(1-z**4),lerp(b,c,v)+z*(1-x*x)*.07]},8,6,()=>[0,yb+o,0]);
      if(!inside){paint();roof(0,-3);m.set(0x0c0f11);for(const s of[-1,1])m.box(s*(wt-.01),T-.012,(b+c)/2,.035,.03,c-b);m.box(W*-.35,yb+.055,e+.05,.5,.015,.025).box(W*.25,yb+.055,e+.05,.5,.015,.025);
        m.set(0,MAT.CLEAR);const out=(f,x,z)=>(u,v)=>{const p=f(u,v);return[p[0]+x,p[1]+.004,p[2]+z]};strip(out((u,v)=>F(u,v,1),0,.014),.035,.965,.07,.95);if(!d.van)strip(out((u,v)=>F(u,v,0),0,-.014),.055,.945,.11,.94);for(const s of[-1,1])strip(out(side(s),s*.014,0),.05,.955,.11,.93)}
      m.set(0xb5ab98);roof(.025,9);
      // tub: floor, bulkheads, door cards
      m.set(0x1f2325).box(0,fl-.03,(za+e)/2,iw*2,.03,e-za).set(DK).box(0,fl,e-.1,iw*2,B-fl-.05,.05).box(0,fl,za+.02,iw*2,B-fl+.03,.06);
      for(const s of[-1,1]){m.set(MID).box(s*iw,fl,(za+e)/2,.05,B-fl+.02,e-za).set(DK).pad(s*(iw-.06),B+.0,(za+e)/2-.05,.05,.03,(e-za)/2-.08,.4,12,6);
        m.set(TAN).pad(s*(iw-.035),B-.17,ez+.1,.022,.075,.42,.3,14,8);m.set(DK).pad(s*(iw-.07),B-.24,ez+.02,.055,.022,.3,.4,12,6);m.set(0xc8c4b8).pad(s*(iw-.06),B-.09,ez+.28,.012,.012,.055,.6,8,6);m.set(0x15191b).cyl(s>0?iw-.05:-iw+.03,B-.36,ez+.4,.075,.075,.02,14,'x')}
      // seats
      const cy=max(fl+.1,ey-.8),seat=(x,z)=>{m.set(DK).pad(x,cy,z+.12,.235,.075,.25,.42);m.set(TAN).pad(x,cy+.03,z+.13,.15,.06,.225,.5);m.set(DK).pad(x,cy+.36,z-.17,.225,.31,.07,.42,16,10,-.14);m.set(TAN).pad(x,cy+.35,z-.145,.145,.27,.065,.5,14,10,-.14);
          for(const s of[-1,1])m.set(DK).pad(x+s*.19,cy+.34,z-.12,.045,.24,.06,.6,10,8,-.14);m.set(DK).pad(x,min(T-.12,cy+.77),z-.235,.115,.075,.04,.5,14,8).set(0xc8c4b8);for(const s of[-1,1])m.cyl(x+s*.05,cy+.6,z-.23,.008,.008,.14,6)};
      seat(ex,ez-.05);seat(-ex,ez-.05);if(!low&&!d.van&&!d.bed&&ez-1.0>a-.25){m.set(DK).pad(0,cy+.02,ez-.82,iw*.86,.09,.2,.35).pad(0,cy+.36,ez-1.05,iw*.86,.3,.07,.35,16,10,-.15);m.set(TAN);for(const s of[-1,1])m.pad(s*iw*.42,cy+.36,ez-1.02,iw*.33,.25,.065,.45,14,8,-.15)}
      // tunnel, gear lever, handbrake
      const dz=e-.27;m.set(MID).pad(0,fl+.1,(ez+dz)/2-.05,.105,.17,(dz-ez)/2+.3,.3,14,8);m.set(DK).box(0,fl+.26,ez+.42,.15,.02,.26).set(0xc8c4b8).cyl(0,fl+.27,ez+.42,.011,.009,.15,8).set(0x101416).ball(0,fl+.44,ez+.42,.026,.03,.026,10,8).set(DK).pad(-.05,fl+.31,ez+.05,.018,.018,.13,.5,8,6,0);
      m.set(0x101416);for(const z of[.17,.27])m.cyl(.035,fl+.265,ez+z,.037,.037,.012,14);
      // dashboard: soft top, trim band, lower panel, vents
      m.set(DK).pad(0,B-.02,dz,iw*.985,.085,.235,.45,22,12);m.set(TAN).pad(0,B-.155,dz+.02,iw*.97,.1,.2,.35,20,10);m.set(d.van||d.bed?0x9aa19c:0x6b4a33).pad(0,B-.065,dz-.012,iw*.96,.014,.215,.3,20,8);
      m.set(0x15191b);for(const x of[iw*.86,.17,-.17,-iw*.86]){m.pad(x,B-.03,dz-.215,.062,.03,.022,.35,12,6);if(inside){m.set(0x6a7071);for(let i=-1;i<2;i++)m.box(x,B-.035+i*.017,dz-.24,.1,.004,.006);m.set(0x15191b)}}
      m.set(0x101416).pad(-ex-.02,B-.16,dz-.178,.19,.055,.008,.2,12,6);m.set(0xc8c4b8).box(-ex-.02,B-.125,dz-.19,.05,.01,.012);
      // instrument hood
      const gz=dz-.25;m.set(DK).surf((u,v)=>{const t=lerp(-.06,1.06,u)*PI;return[ex+cos(t)*.18,B+.035+sin(t)*.105,gz-.07+v*.2]},14,3,p=>[ex,B+.02,p[2]]).surf((u,v)=>{const t=lerp(-.06,1.06,u)*PI,b=v*PI;return[ex+cos(t)*(.18-cos(b)*.008),B+.035+sin(t)*(.105-cos(b)*.008),gz-.07-sin(b)*.012]},14,4,p=>[p[0],p[1],gz]);
      if(inside){const face=(x,y,r,z)=>{for(let i=0;i<24;i++){const p=i/24*2*PI,q=(i+1)/24*2*PI;m.quad([x,y,z],[x+cos(p)*r,y+sin(p)*r,z],[x+cos(q)*r,y+sin(q)*r,z],[x,y,z],[x,y,z+1])}};
        m.set(0x0b0e10).box(ex,B-.02,gz+.01,.33,.15,.01);for(const s of[-1,1]){const x=ex+s*.078,y=B+.066;m.set(0xb9b5aa);face(x,y,.061,gz-.002);m.set(0x0b0e10);face(x,y,.057,gz-.004);for(let i=0;i<13;i++){const t=lerp(-2.2,2.2,i/12),b=i%3===0;m.set(i>10?0xff4a35:0xffd98a,MAT.GLOW).box(x-sin(t)*.047,y-(b?.005:.003)+cos(t)*.047,gz-.006,b?.007:.004,b?.01:.006,.002)}m.set(0x22282a).cyl(x,y,gz-.018,.011,.011,.012,10,'z')}
        m.set(0x6fe08a,MAT.GLOW).box(ex,B+.05,gz-.004,.008,.012,.002).set(0xffb347,MAT.GLOW).box(ex,B+.02,gz-.004,.012,.008,.002);
        // centre screen with a little map, knobs and buttons
        const sz=dz-.2;m.set(0x101416).pad(0,B+.065,sz,.125,.075,.014,.2,14,8).set(0x0f3a3f,MAT.GLOW).box(0,B+.008,sz-.017,.215,.115,.003);m.set(0x3f8f8a,MAT.GLOW);for(const x of[-.075,-.02,.05])m.box(x,B+.01,sz-.0195,.005,.111,.002);for(const y of[.035,.075,.105])m.box(0,B+y,sz-.0195,.21,.004,.002);m.set(0xffc93c,MAT.GLOW).box(-.02,B+.01,sz-.021,.008,.067,.002).box(.015,B+.0745,sz-.021,.07,.007,.002).set(0xff5a40,MAT.GLOW).cyl(.05,B+.078,sz-.024,.009,.009,.003,10,'z');
        m.set(0xc8c4b8);for(const x of[-.07,0,.07])m.cyl(x,B-.125,dz-.205,.02,.018,.022,14,'z');m.set(0x101416);for(let i=0;i<5;i++)m.box(-.08+i*.04,B-.185,dz-.19,.03,.02,.014);
        // mirror, sun visors, stalks
        m.set(0x15191b).pad(0,T-.095,c+.05,.125,.035,.018,.4,14,8).box(0,T-.06,c+.06,.018,.06,.018).set(0,MAT.GLASS).box(0,T-.119,c+.03,.225,.048,.004);m.set(0xa39a88);for(const s of[-1,1])m.pad(s*wt*.5,T-.035,c-.03,wt*.36,.012,.075,.3,12,6);
        m.set(0x101416);for(const s of[-1,1])m.pad(ex+s*.12,(ey-.31)+.02,e-.57,.07,.008,.009,.6,8,6)}
      else m.set(0x101416).surf((u,v)=>{const t=u*2*PI,q=v*2*PI,r=.165+cos(q)*.014;return[ex+cos(t)*r,(ey-.31)+sin(t)*r,e-.66+sin(q)*.014+sin(t)*.05]},18,5,p=>[ex+(p[0]-ex)*.9,p[1],e-.66]);
      return}
    paint();for(const s of[-1,1])m.surf((u,v)=>{const p=S(u,clamp(v,0,1));return[p[0]*s,p[1],p[2]]},5,6,ax);for(const k of[0,1])m.surf((u,v)=>F(u,v,k),8,6,ax);
    m.surf((u,v)=>{const x=u*2-1,z=v*2-1,zz=lerp(b,c,v)+z*(1-x*x)*.07;return[x*wt,T+cr*(1-x**4)*(1-z**4),zz]},8,6,()=>[0,yb-3,0]);
    m.set(0x0c0f11);for(const s of[-1,1]){m.box(s*(wt-.01),T-.012,(b+c)/2,.035,.03,c-b)}
    m.set(0,MAT.GLASS);const pan=(f,u0,u1,v0,v1)=>m.surf((u,v)=>f(lerp(u0,u1,u),lerp(v0,v1,clamp(v,0,1))),6,5,ax);
    pan((u,v)=>{const p=F(u,v,1);return[p[0],p[1]+.008,p[2]+.016]},.05,.95,.1,.93);if(!d.van)pan((u,v)=>{const p=F(u,v,0);return[p[0],p[1]+.008,p[2]-.016]},.08,.92,.14,.92);
    for(const s of[-1,1]){const g=(u,v)=>{const p=S(u,v);return[s*(p[0]+.012),p[1],p[2]]};if(d.van)pan(g,.12,.92,.14,.9);else{pan(g,.07,low?.36:.47,.14,.9);pan(g,low?.4:.51,.94,.14,.9)}}
    m.set(dark);for(const s of[-.35,.25])m.box(W*s,yb+.055,e+.05,.5,.015,.025)};
  if(d.van){paint();m.loft([[-h+.02,W*.95,B-.3,T-.05],[-h+.12,W*.98,B-.3,T],[.2,W*.98,B-.3,T],[.62,W*.96,B-.3,T-.03]],.93);shell(.3,.5,z2,z3);
    m.set(0xe8b21c).box(0,B+.5,-1,W*2.0,.2,2.9);m.set(0x20262a).box(0,B-.3,-h,.025,1.4,.05);for(const s of[-1,1])m.box(s*.14,B+.1,-h-.01,.04,.26,.05).box(s*W*.7,B+.15,-h-.0,.03,.9,.05)}
  else shell(z0,z1,z2,z3);
  if(d.id==='bulwark'){m.set(0x20262a);for(const s of[-1,1]){m.box(s*W*.6,T+.07,-.8,.05,.05,2.1);for(const z of[-1.7,-.8,.1])m.box(s*W*.6,T,z,.05,.1,.07)}for(const z of[-1.4,-.2])m.box(0,T+.1,z,W*1.4,.04,.07);
    m.surf((u,v)=>{const a=u*2*PI,b=v*2*PI,r=.3+.11*cos(b);return[cos(a)*r,B-.02+sin(a)*r,-h-.1+sin(b)*.1]},18,8,p=>{const l=hypot(p[0],p[1]-B+.02)||1;return[p[0]/l*.3,B-.02+(p[1]-B+.02)/l*.3,-h-.1]}).set(0xb9b5aa).cyl(0,B-.02,-h-.17,.2,.2,.1,14,'z')}
  // wheel wells, fenders that blend into the body, and a slim lip around each opening
  const flare=d.id==='bulwark'||d.id==='dray';
  for(const s of[-1,1])for(const z of[-d.ax,d.ax]){const r=d.R*1.12+.012,deck=d.bed&&z<0?B:z>0?hood:tail,a0=Math.asin(clamp((y0+.02-d.R)/r,-.9,.9));m.set(0x0a0c0e).cyl(s>0?W*.9:-W*1.024,d.R,z,r,r,W*.124,24,'x');
    m.set(white,MAT.PAINT);if(!(d.bed&&z<0)&&d.R+r+.03>deck-.09)m.surf((u,v)=>{const q=u*2-1,k=v*v*(3-2*v),wide=min(r*1.75,h-.34-d.ax),top=d.R+r+.028,c1=(cos(q*PI)+1)/2,hump=lerp(deck-.24,top,c1);return[s*lerp(W*1.012,W*.52,v),lerp(hump-.012*(1-v),deck-lerp(.24,.05,c1),k),z+q*wide]},18,9,()=>[0,-2,z]);
    if(flare)m.set(0x20262a);const w=flare?.045:.022;m.surf((u,v)=>{const a=lerp(a0,PI-a0,u),b=v*PI,q=r+w-cos(b)*w;return[s*(W*1.0+sin(b)*(flare?.05:.026)),d.R+sin(a)*q,z+cos(a)*q]},22,5,p=>{const y=p[1]-d.R,q=p[2]-z,l=hypot(y,q)||1;return[s*W*.95,d.R+y/l*(r+w),z+q/l*(r+w)]})}
  // lamps, bumpers and trim
  const hy=hood-(low?.33:.36),fz=h-.13;for(const s of[-1,1]){
    m.set(dark).pad(s*W*.63,hy+.03,fz-.03,W*.225,.088,.13,.65,14,8);m.set(0xc8c4b8).ball(s*W*.54,hy+.03,fz-.005,W*.115,.078,.13,12,8).ball(s*W*.73,hy+.035,fz-.055,W*.095,.068,.13,12,8);m.set(0xfff0c0,MAT.GLOW).ball(s*W*.62,y0+.11,h+.035,.05,.03,.04,8,6);m.set(0xfff0c0,MAT.GLOW).ball(s*W*.56,hy+.03,fz+.045,W*.1,.07,.13,8,5).ball(s*W*.73,hy+.035,fz-.01,W*.085,.06,.13,8,5);
    m.set(0xe8a030,MAT.GLOW).ball(s*W*.84,hy+.02,fz-.12,.05,.045,.1,6,4);
    m.set(dark).pad(s*W*.58,tail-.29,-h+.1,W*.3,.095,.13,.5,14,8).set(0xffffff,MAT.TAIL).ball(s*W*.7,tail-.27,-h+.075,W*.12,.06,.14,12,8).ball(s*W*.5,tail-.27,-h+.055,W*.085,.05,.14,12,8).set(0xe8a030,MAT.GLOW).pad(s*W*.6,tail-.35,-h+.06,W*.2,.014,.13,.5,10,6).set(0xefe9da).ball(s*W*.3,tail-.3,-h+.07,W*.07,.04,.1,6,4);
    paint();m.ball(s*(W+.1),B+.06,z3-.24,.115,.075,.075).set(dark).box(s*(W+.0),B-.02,z3-.24,.16,.04,.06).set(0,MAT.GLASS).ball(s*(W+.1),B+.06,z3-.265,.1,.06,.065,8,5);
    m.set(dark).box(s*W*.985,y0+.0,0,.07,.1,d.ax*1.35);
    const sx=W*(low?.972:.99);m.set(0x1b2023);
    m.set(0xd6d2c6);for(const z of d.van||low?[z0*.3]:[lerp(z0,z3,.55),lerp(z0,z3,.12)])m.ball(s*(sx+.012),B-.17,z,.022,.02,.1,6,4);
    m.set(0x9aa19c).cyl(s*W*.55,y0+.03,-h-.03,.045,.045,.16,10,'z').set(0x050607).cyl(s*W*.55,y0+.03,-h-.035,.034,.034,.02,8,'z')}
  m.set(dark);const bump=(z,k)=>m.surf((u,v)=>{const x=u*2-1,a=v*PI;return[x*W*.9,y0+.07-cos(a)*.1,z+k*(sin(a)*.1-x**4*.13)]},12,5,p=>[p[0]*.98,y0+.07,z-k*.3]);bump(h-.02,1);bump(-h+.02,-1);
  m.box(0,hy-.07,h-.055,W*.72,.15,.08).set(0x9aa19c);for(let i=0;i<3;i++)m.box(0,hy-.045+i*.045,h-.05,W*.7,.012,.09);m.ball(0,hy+.1,h-.01,.045,.045,.03,8,5);
  m.set(0xefe9da).box(0,y0+.2,-h-.035,.46,.12,.04).box(0,y0+.02,h+.05,.42,.11,.03).set(0x1b2023).box(0,y0+.235,-h-.04,.34,.05,.04);
  if(d.wing){m.set(dark);for(const s of[-1,1])m.box(s*.6,tail-.02,-h+.35,.05,.28,.2).box(s*W*.97,tail+.14,-h+.32,.03,.2,.42).box(s*W*1.0,y0+.3,-.65,.05,.24,.55);m.surf((u,v)=>{const a=v*2*PI;return[(u*2-1)*W*.96,tail+.28+sin(a)*.025,-h+.32+cos(a)*.19]},2,10,p=>[p[0],tail+.28,-h+.32]);for(let i=0;i<4;i++)m.box(0,B+.06-i*.012,-1.05-i*.2,W*1.0,.04,.11)}
  if(d.id==='fennec'){m.set(dark);for(const s of[-1,1])m.box(s*.24,hood+.02,1.35,.2,.03,.8);m.box(0,tail+.05,-h+.18,W*1.7,.05,.16)}
  if(d.id==='marlow'||P)m.set(dark).cyl(-W*.4,T-.02,z1+.1,.012,.006,.5,5);
  if(P){m.set(0xe8641c);for(const s of[-1,1])m.box(s*W*.995,y0+.3,0,.05,.14,2.2);
    m.set(dark).box(0,T+.02,-.35,1.2,.07,.34);m.set(0xffffff,MAT.RED).ball(-.34,T+.13,-.35,.27,.09,.14);m.set(0xffffff,MAT.BLUE).ball(.34,T+.13,-.35,.27,.09,.14);m.set(dark);for(const s of[-1,1])m.box(s*.35,y0+.02,h+.1,.07,.42,.07);m.box(0,y0+.2,h+.12,.95,.06,.06).box(0,y0+.38,h+.12,.95,.05,.06)}
  return m}

function buildModels(R){
  const M={};
  for(const d of[...CARS,LEGEND,FLYABLE,POLICE]){const full=carMesh(d,2),solid=new Mesh(),clear=new Mesh();for(let i=0;i<full.v.length;i+=36){const t=full.v[i+9]===MAT.CLEAR?clear.v:solid.v;for(let k=0;k<36;k++)t.push(full.v[i+k])}M[d.id]=R.upload(solid,d.police?14:24);M[d.id+'_glass']=R.upload(clear,d.police?14:24,{blend:1});DET=.4;M[d.id+'_far']=R.upload(carMesh(d),d.police?14:24);DET=1}
  // wheel: rubber tyre, dished rim, five spokes; outer face is -x
  let m=new Mesh().set(0x15181a).lathe([[.1,.68],[.13,.9],[.09,.985],[0,1],[-.09,.985],[-.13,.9],[-.1,.68]],24).set(0xc9c5ba).lathe([[-.1,.7],[-.115,.66],[-.07,.6],[.06,.58]],24).set(0x33393c).cyl(-.03,0,0,.5,.5,.02,20,'x').set(0xd6d2c6);
  for(let i=0;i<5;i++){const a=i/5*2*PI,c=cos(a),s=sin(a),q=(r,t,x)=>[x,c*r-s*t,s*r+c*t];m.quad(q(.1,-.11,-.1),q(.1,.11,-.1),q(.64,.07,-.085),q(.64,-.07,-.085),[1,0,0]);for(const e of[-1,1])m.quad(q(.1,.11*e,-.1),q(.64,.07*e,-.085),q(.64,.07*e,-.04),q(.1,.11*e,-.04),q(.35,0,-.07))}
  m.ball(-.1,0,0,.035,.13,.13,10,6).set(0x4a5054);for(let i=0;i<5;i++){const a=(i+.5)/5*2*PI;m.cyl(-.128,cos(a)*.085,sin(a)*.085,.018,.018,.02,6,'x')}m.set(0xd9402b).cyl(-.142,0,0,.035,.035,.012,10,'x');M.wheel=R.upload(m,320);
  m=new Mesh().set(0x15181a).cyl(-.12,0,0,1,1,.24,12,'x').set(0xb9b5aa).cyl(-.13,0,0,.62,.62,.02,10,'x').set(0x33393c);for(let i=0;i<5;i++){const a=(i+.5)/5*2*PI;m.box(-.13,cos(a)*.4-.09,sin(a)*.4,.02,.18,.18)}M.wheel_far=R.upload(m,320);
  M.near=peopleParts(R,70);DET=.36;M.low=peopleParts(R,70);DET=1;Object.assign(M,{hood:M.near.hood,bodies:M.near.bodies,upper:M.near.upper,fore:M.near.fores});M.hoodShadow=R.upload(hoodMesh(),1,{so:1});
  // steering wheel with hands gripping it; the forearms are separate so they can follow
  m=new Mesh().set(0x191d1f).surf((u,v)=>{const a=u*2*PI,b=v*2*PI,g=abs(cos(a))>.86?.0025:0,r=.165+cos(b)*(.0145+g);return[cos(a)*r,sin(a)*r,sin(b)*(.0145+g)]},40,10,p=>{const l=hypot(p[0],p[1])||1;return[p[0]/l*.165,p[1]/l*.165,0]}).pad(0,-.008,.012,.055,.048,.022,.6,16,10);
  m.set(0x9aa19c);for(const s of[-1,1])m.pad(s*.102,-.004,.01,.055,.013,.005,.4,12,6);m.pad(0,-.1,.01,.013,.055,.005,.4,10,6).set(0xc8c4b8).cyl(0,-.004,-.014,.015,.015,.004,14,'z').set(0xd9402b).box(0,.158,-.0155,.012,.014,.004);
  for(const s of[-1,1]){m.set(0,MAT.SKIN).ball(s*.187,.012,-.008,.021,.043,.03,12,9).ball(s*.196,-.02,-.02,.02,.03,.026,10,7);for(let i=0;i<4;i++)m.ball(s*.176,-.021+i*.0205,.014,.024,.0105,.018,9,6).ball(s*.157,-.022+i*.0205,.02,.013,.0095,.012,8,6);
    m.surf((u,v)=>{const a=u*2*PI,b=v*PI,r=.0105*(1-.15*cos(b));return[s*(.18-v*.045)+cos(a)*sin(b)*r*.6,.03+v*.03+sin(a)*sin(b)*r,-.024+sin(v*PI)*-.004+cos(a)*sin(b)*r]},9,8,p=>{const v=clamp((s*.18-p[0])*s/.045,0,1);return[s*(.18-v*.045),.03+v*.03,-.026]})}
  M.sleeve=R.upload(new Mesh().set(0,MAT.SKIN).surf((u,v)=>{const a=u*2*PI,r=.023+v*.004;return[cos(a)*r,sin(a)*r*.85,v*.09]},12,3,p=>[0,0,p[2]]).set([.8,.8,.8],MAT.CLOTH).surf((u,v)=>{const a=u*2*PI,r=.033+sin(v*PI)*.004;return[cos(a)*r,sin(a)*r,.062+v*.035]},14,4,p=>[0,0,p[2]]).set(W1,MAT.CLOTH).surf((u,v)=>{const a=u*2*PI,r=.036+v*.03+sin(v*26)*.0016*(1-v);return[cos(a)*r,sin(a)*r,.09+v*.52]},16,14,p=>[0,0,p[2]]),2);
  M.steer=R.upload(m,1);M.needle=R.upload(new Mesh().set(0xff5a35,MAT.GLOW).box(0,-.008,0,.005,.05,.002),2);
  M.door=R.upload((()=>{const m=new Mesh();for(let i=0;i<16;i++)m.set(i%2?0x8a9496:0x9da7a8).box(0,i*.3,0,9.6,.3,i%2?.16:.2);m.set(0xe8b21c).box(0,0,0,9.6,.16,.26);return m})(),4);
  // props
  for(const far of[0,1]){DET=far?.45:1;
  m=new Mesh().set(0x6b4a33).tube([[0,.26,.26],[.25,.17,.17],[1.4,.14,.14,.04],[2.7,.1,.1,-.03,.05]],9);for(const[a,b]of[[.7,.3],[-.75,-.35],[.1,-.6]])m.surf((u,v)=>{const t=u*2*PI,r=.07*(1-v*.5);return[a*v+cos(t)*r,2+v*1.1,b*v+sin(t)*r]},6,2,p=>{const v=(p[1]-2)/1.1;return[a*v,p[1],b*v]});
  for(const[c,x,y,z,r]of[[0x47703a,0,3.5,0,1.45],[0x47703a,1,3.2,.5,1],[0x3f6634,-.95,3.3,-.55,1.1],[0x3f6634,.1,3.1,-1.05,.95],[0x557f3f,-.5,3.6,.95,.95],[0x6c9443,.35,4.5,.1,1.05],[0x628b40,-.5,4.3,-.3,.9]])m.set(c,MAT.LEAF).ball(x,y,z,r,r*.86,r,12,8,.1);M[far?'tree_far':'tree']=R.upload(m,420);
  m=new Mesh().set(0x7a5a3c).cyl(0,0,0,.18,.1,1.2,8);for(let i=0;i<5;i++){const y=.9+i*.92,r=1.55-i*.28;m.set(i%2?0x35694f:0x2c5a45,MAT.LEAF).surf((u,v)=>{const a=u*2*PI,q=r*(1-v)*(1+.13*sin(a*7+i)*(1-v));return[cos(a)*q,y+v*1.5-(1-v)**2*.12*sin(a*7+i),sin(a)*q]},21,3,p=>[0,p[1]-.4,0])}M[far?'pine_far':'pine']=R.upload(m,200);
  m=new Mesh().set(0x1f3d3f).tube([[0,.17,.17],[.12,.16,.16],[.2,.1,.1],[.55,.085,.085],[.62,.06,.06],[5.5,.045,.045]],10).surf((u,v)=>{const a=u*2*PI,t=v*PI/2;return[cos(a)*.04,5.5+sin(t)*.28+sin(a)*.04*cos(t),(1-cos(t))*1.3+sin(a)*.04*sin(t)]},7,6,p=>[0,5.5,p[2]]).ball(0,5.72,1.45,.15,.09,.36,10,6).set(0xffe9b0,MAT.GLOW).ball(0,5.68,1.45,.11,.07,.28,8,5);M[far?'lamp_far':'lamp']=R.upload(m,340)}DET=1;
  for(const far of['','_far']){DET=far?.34:1;
  m=new Mesh().set(0xd9402b).tube([[0,.2,.2],[.07,.2,.2],[.1,.14,.14],[.5,.135,.135],[.54,.18,.18],[.6,.17,.17],[.7,.1,.1],[.76,.03,.03]],14).cyl(-.24,.4,0,.075,.075,.48,10,'x').cyl(0,.38,.05,.085,.085,.17,10,'z').set(0xefe9da).cyl(-.26,.4,0,.05,.05,.52,8,'x').cyl(0,.38,.06,.055,.055,.18,8,'z').cyl(0,.74,0,.035,.03,.07,6);M['hydrant'+far]=R.upload(m,120);
  m=new Mesh().set(0x1d6f73).tube([[0,.25,.25],[.05,.27,.27],[.8,.31,.31],[.85,.33,.33]],14).set(0x2b8a8f);for(let i=0;i<12;i++){const a=i/12*2*PI;m.box(cos(a)*.3,.1,sin(a)*.3,.035,.68,.035)}m.set(0x14181b).tube([[.85,.34,.34],[.9,.34,.34],[1.0,.24,.24],[1.03,.08,.08]],14);M['bin'+far]=R.upload(m,200);
  m=new Mesh().set(0x9b6a3e);for(let i=0;i<4;i++)m.box(0,.43,-.19+i*.125,1.7,.045,.1);for(let i=0;i<3;i++)m.box(0,.57+i*.13,-.25-i*.03,1.7,.1,.04);m.set(0x22262a);for(const s of[-.7,.7])m.box(s,.38,0,.06,.05,.5).box(s,0,.2,.06,.4,.06).box(s,0,-.2,.06,.4,.06).box(s,.42,-.28,.06,.5,.05).box(s,.62,.0,.06,.045,.46).box(s,.42,.2,.05,.22,.05);M['bench'+far]=R.upload(m,120);
  m=new Mesh().set(0xe8641c).tube([[.04,.17,.17],[.3,.115,.115],[.62,.045,.045],[.66,.025,.025]],14).box(0,0,0,.42,.05,.42).set(0xefe9da).tube([[.25,.135,.135],[.38,.105,.105]],14).tube([[.46,.09,.09],[.54,.07,.07]],14);M['cone'+far]=R.upload(m,60);
  }DET=1;
  for(const far of['','_far']){DET=far?.34:1;
  // traffic light: the arm reaches left over the road, lamps face +z
  m=new Mesh().set(0x2a3a3c).tube([[0,.19,.19],[.18,.17,.17],[.26,.1,.1],[1.1,.085,.085],[5.7,.06,.06]],14).surf((u,v)=>{const a=v*2*PI;return[-3.5*u,5.55+sin(u*PI/2)*.25+cos(a)*.045,sin(a)*.045]},8,8,p=>[p[0],5.55+sin(-p[0]/3.5*PI/2)*.25,0]);for(const x of[-3.3,-.0]){const y=x?5.0:2.9,z=x?.0:.16;m.set(0x1a2224).pad(x,y,z,.17,.46,.13,.25,14,10).set(0xe8b21c).pad(x,y,z-.1,.23,.53,.012,.2,14,8).set(0x10181a);for(let i=0;i<3;i++)m.surf((u,v)=>{const a=lerp(-.12,1.12,u)*PI;return[x+cos(a)*.105,y+.28-i*.28+sin(a)*.105,z+.1+v*.15*(.35+.65*sin(clamp(a,0,PI)))]},12,2,p=>[x,y+.28-i*.28,p[2]]);m.set(0x1c1412);for(let i=0;i<3;i++)m.ball(x,y+.28-i*.28,z+.115,.09,.09,.03,12,6)}m.set(0xe8e2d0).pad(.0,1.25,.1,.07,.12,.05,.3,10,8).set(0xd9402b).ball(0,1.25,.15,.03,.03,.015,8,5);M['signal'+far]=R.upload(m,130);
  M.bulb=R.upload(new Mesh().set(0xffffff,MAT.TGLOW).ball(0,0,0,.092,.092,.035,12,6),260);
  m=new Mesh().set(0x2f5fa0);for(const s of[-1,1])for(const z of[-1,1])m.box(s*.2,0,z*.2,.06,.2,.06);m.box(0,.16,0,.56,.78,.54).surf((u,v)=>{const a=u*PI;return[lerp(-.28,.28,v),.94+sin(a)*.27,cos(a)*.27]},14,2,p=>[p[0],.94,0]);for(const s of[-1,1])m.surf((u,v)=>{const a=u*PI;return[s*.28,.94+sin(a)*.27*v,cos(a)*.27*v]},14,2,()=>[0,.9,0]);m.set(0x14262a).box(0,.98,.24,.4,.04,.1).set(0xefe9da).box(0,.55,.272,.34,.2,.01);M['mail'+far]=R.upload(m,70);
  m=new Mesh().set(0xa89c80).tube([[0,.42,.42],[.06,.44,.44],[.5,.52,.52],[.56,.56,.56],[.6,.55,.55]],20,.7).set(0x3a2a20).cyl(0,.52,0,.48,.48,.05,16);for(let i=0;i<9;i++){const a=i*2.4,r=.1+.3*sqrt(i/9);m.set([0x47703a,0x5f8b45,0x3f6634][i%3],MAT.LEAF).ball(cos(a)*r,.72+.1*(i%3),sin(a)*r,.19,.17,.19,8,6,.14)}for(let i=0;i<12;i++){const a=i*1.9,r=.14+.028*i;m.set([0xd9402b,0xffc93c,0xf2ead8,0xe07ab0][i%4]).ball(cos(a)*r,.88+.05*(i%3),sin(a)*r,.05,.04,.05,7,5)}M['planter'+far]=R.upload(m,130);
  m=new Mesh().set(0x3a4a4c).cyl(0,0,0,.035,.03,1.05,8).pad(0,1.2,0,.085,.16,.07,.45,12,8).set(0x0f2f3a).pad(0,1.25,.062,.055,.05,.012,.4,10,6).set(0xc8c4b8).box(0,1.1,.07,.05,.012,.01);M['meter'+far]=R.upload(m,240);
  m=new Mesh().set(0xe8e2d0).cyl(0,.72,0,.36,.36,.035,20).set(0x2a3a3c).cyl(0,0,0,.2,.03,.05,12).cyl(0,.03,0,.03,.03,.7,8).set(0xf2ead8).cyl(.1,.755,.05,.045,.05,.07,10).set(0xd9402b).cyl(-.12,.755,-.06,.03,.03,.14,8);for(const s of[-1,1]){m.set(0x1d6f73).pad(0,.44,s*.62,.19,.025,.19,.4,12,6).pad(0,.72,s*.8,.18,.15,.02,.4,12,8);m.set(0x2a3a3c);for(const x of[-.14,.14])for(const z of[-.14,.14])m.cyl(x,0,s*.62+z,.012,.012,.43,5)}M['table'+far]=R.upload(m,70);
  m=new Mesh();for(const s of[-1,1]){const A=[-.28,0,s*.24],B=[.28,0,s*.24],C=[.28,.92,s*.03],E=[-.28,.92,s*.03];m.set(0xa8784a).quad(A,B,C,E,[0,.4,-s]);const o=(p,k)=>[p[0]*.86,p[1]*k+.07,p[2]+s*.012];m.decal(...(s>0?[o(A,.86),o(B,.86),o(C,.86),o(E,.86)]:[o(B,.86),o(A,.86),o(E,.86),o(C,.86)]),SIGN.menu,[0,.4,-s])}M['board'+far]=R.upload(m,70);
  }DET=1;
  M.puff=R.upload(new Mesh().set(W1,MAT.CLOTH).ball(0,0,0,1,1,1,7,5),420);
  m=new Mesh().set(0xffffff,MAT.BEAM);for(let i=0;i<24;i++){const a=i/24*2*PI,b=(i+1)/24*2*PI;m.quad([cos(a),0,sin(a)],[cos(b),0,sin(b)],[cos(b),40,sin(b)],[cos(a),40,sin(a)])}M.beam=R.upload(m,12,{blend:1});
  M.blob=R.upload(new Mesh().set(0,MAT.BLOB).quad([-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]),420,{blend:1});
  m=new Mesh().set(0,MAT.SKID).quad([-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]);M.skid=R.upload(m,500,{blend:1});
  m=new Mesh().set(0xe8b21c,MAT.GLOW).cyl(0,0,0,0,.45,.7,4);M.arrow=R.upload(m,6);
  boatModels(R,M);heistModels(R,M);snowModels(R,M);bankModels(R,M);bobModels(R,M);heatModels(R,M);for(const k of['tree','pine','lamp','hydrant','bin','bench','mail','planter','table','board','signal','meter'])for(const f of['','_far'])if(M[k+f])M[k+f].snow=1;
  // shadow layers: 'away' models skip the sharp near layer, 'close' ones skip the wide far layer
  const flag=(o,k)=>{for(const v of Object.values(o))if(Array.isArray(v))flag(v,k);else if(v?.vao)v[k]=1};flag(M.low,'away');flag(M.near,'close');
  for(const k in M){if(k.endsWith('_far'))M[k].away=1;if(k+'_far'in M&&['hydrant','bin','bench','cone','mail','planter','meter','table','board','signal'].includes(k))M[k].close=1}for(const k of['wheel','steer','needle','sleeve','puff','bulb'])M[k].close=1;
  return M}
