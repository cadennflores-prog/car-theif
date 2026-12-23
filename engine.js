// Small WebGL2 renderer: mesh builder, instancing, one shadow map, sky, fog.
const {sin,cos,abs,min,max,PI,hypot,sqrt,floor,random}=Math;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const angDiff=(a,b)=>{let d=(a-b)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return d};
let _seed=7;const srand=()=>{_seed=(_seed*16807)%2147483647;return _seed/2147483647};
const rgb=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255].map(c=>c**2.2);
// material ids, read by the fragment shader
const MAT={PLAIN:0,PAINT:1,WALL:2,GLASS:3,GLOW:4,ROAD:5,WATER:6,LEAF:7,RED:8,BLUE:9,TAIL:10,PAVE:11,CURTAIN:12,GRASS:13,BEAM:14,SKID:15,SKIN:16,CLOTH:17,CLEAR:18,BLOB:19,SHOP:20,TGLOW:21,SIGN:22,FAB:23,FANM:24,SHINE:25,LAND:26};

let DET=1; // below 1 builds a lighter copy for things far away
class Mesh{
  constructor(){this.v=[];this.c=[1,1,1];this.m=0}
  set(hex,mat=0){this.c=typeof hex==='number'?rgb(hex):hex;this.m=mat;return this}
  quad(a,b,c,d,o){
    const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],e3=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],l=hypot(...n);
    if(l<1e-7){n=[e2[1]*e3[2]-e2[2]*e3[1],e2[2]*e3[0]-e2[0]*e3[2],e2[0]*e3[1]-e2[1]*e3[0]];l=hypot(...n)||1}
    n=n.map(x=>x/l);
    if(o){const mx=(a[0]+b[0]+c[0]+d[0])/4-o[0],my=(a[1]+b[1]+c[1]+d[1])/4-o[1],mz=(a[2]+b[2]+c[2]+d[2])/4-o[2];
      if(n[0]*mx+n[1]*my+n[2]*mz<0)n=n.map(x=>-x)}
    const U=hypot(...e1),V=hypot(...e3),P=(p,u,v)=>this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],this.c[0],this.c[1],this.c[2],this.m,u,v);
    P(a,0,0);P(b,U,0);P(c,U,V);P(a,0,0);P(c,U,V);P(d,0,V);return this}
  // picture from the sign sheet; a is bottom left, b bottom right as you look at it
  decal(a,b,c,d,r,o){const m=this.m,n0=this.v.length;this.m=MAT.SIGN;this.quad(a,b,c,d,o);this.m=m;const U=[[r[0],r[3]],[r[2],r[3]],[r[2],r[1]],[r[0],r[3]],[r[2],r[1]],[r[0],r[1]]];for(let i=0;i<6;i++){this.v[n0+i*12+10]=U[i][0];this.v[n0+i*12+11]=U[i][1]}return this}
  // copy another mesh in, moved, turned and tinted
  add(o,x,y,z,h=0,t=null){const C=cos(h),S=sin(h),q=o.v;for(let i=0;i<q.length;i+=12){const k=q[i+9]===1&&t;this.v.push(x+q[i]*C+q[i+2]*S,y+q[i+1],z-q[i]*S+q[i+2]*C,q[i+3]*C+q[i+5]*S,q[i+4],-q[i+3]*S+q[i+5]*C,k?t[0]:q[i+6],k?t[1]:q[i+7],k?t[2]:q[i+8],q[i+9],q[i+10],q[i+11])}return this}
  // box from its base centre; tx/tz shrink the top
  box(x,y,z,sx,sy,sz,tx=1,tz=1,rot=0){
    const X=sx/2,Z=sz/2,C=cos(rot),S=sin(rot),p=(a,b,c)=>[x+a*C+c*S,y+b,z-a*S+c*C];
    const A=p(-X,0,-Z),B=p(X,0,-Z),D=p(X,0,Z),F=p(-X,0,Z),a=p(-X*tx,sy,-Z*tz),b=p(X*tx,sy,-Z*tz),d=p(X*tx,sy,Z*tz),f=p(-X*tx,sy,Z*tz),o=[x,y+sy/2,z];
    this.quad(A,B,b,a,o).quad(B,D,d,b,o).quad(D,F,f,d,o).quad(F,A,a,f,o);
    const m=this.m;if(m===MAT.WALL||m===MAT.CURTAIN)this.m=0;
    this.quad(a,b,d,f,o).quad(A,B,D,F,o);this.m=m;return this}
  cyl(x,y,z,r0,r1,h,n=10,ax='y'){
    const p=(r,t,k)=>{const a=cos(t)*r,b=sin(t)*r;return ax==='y'?[x+a,y+k,z+b]:ax==='x'?[x+k,y+a,z+b]:[x+a,y+b,z+k]};
    const o=ax==='y'?[x,y+h/2,z]:ax==='x'?[x+h/2,y,z]:[x,y,z+h/2],c0=p(0,0,0),c1=p(0,0,h);
    for(let i=0;i<n;i++){const t=i/n*2*PI,u=(i+1)/n*2*PI;
      this.quad(p(r0,t,0),p(r0,u,0),p(r1,u,h),p(r1,t,h),o);
      if(r1>0)this.quad(c1,p(r1,t,h),p(r1,u,h),c1,o);if(r0>0)this.quad(c0,p(r0,t,0),p(r0,u,0),c0,o)}
    return this}
  // smooth-shaded surface; f(u,v) gives a point, ax(p) the inside point normals face away from
  surf(f,nu,nv,ax){if(DET<1){nu=max(min(nu,4),Math.ceil(nu*DET));nv=max(min(nv,2),Math.ceil(nv*DET))}const g=[],e=.004;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,p=f(u,v),a=f(u-e,v),b=f(u+e,v),c=f(u,max(0,v-e)),d=f(u,min(1,v+e)),o=ax(p);
      const s=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],t=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];let n=[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]],l=hypot(...n);const r=[p[0]-o[0],p[1]-o[1],p[2]-o[2]];
      if(l<1e-8){n=r;l=hypot(...r)||1}if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0)l=-l;g.push([...p,n[0]/l,n[1]/l,n[2]/l,...this.c,this.m,u,v])}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const k=i*(nv+1)+j,q=k+nv+1;for(const w of[k,q,q+1,k,q+1,k+1])this.v.push(...g[w])}return this}
  ball(x,y,z,rx,ry=rx,rz=rx,n=10,k=7,lump=0){return this.surf((u,v)=>{const a=u*2*PI,b=v*PI,l=lump?1+lump*sin(a*3+x*5)*sin(b*4+z*3)+lump*.6*sin(a*5+y)*sin(b*3):1;return[x+cos(a)*sin(b)*rx*l,y+cos(b)*ry*l,z+sin(a)*sin(b)*rz*l]},n,k,()=>[x,y,z])}
  // smooth body of revolution through rings [y, rx, rz, offsetX, offsetZ]; sq < 1 makes it squarer
  tube(r,n=12,sq=1){const N=r.length-1,at=v=>{const t=clamp(v,0,1)*N,i=min(N-1,floor(t)),f=t-i,A=r[max(0,i-1)],B=r[i],C=r[i+1],D=r[min(N,i+2)],h=k=>{const a=A[k]||0,b=B[k]||0,c=C[k]||0,d=D[k]||0,m=(c-a)/2,q=(d-b)/2,w=f*f,z=w*f;return(2*z-3*w+1)*b+(z-2*w+f)*m+(3*w-2*z)*c+(z-w)*q};return[lerp(B[0],C[0],f),max(0,h(1)),max(0,h(2)),h(3),h(4)]},pw=x=>Math.sign(x)*abs(x)**sq;
    this.surf((u,v)=>{const q=at(v),a=u*2*PI;return[q[3]+pw(cos(a))*q[1],q[0],q[4]+pw(sin(a))*q[2]]},n,N*2,p=>{const q=at(clamp((p[1]-r[0][0])/(r[N][0]-r[0][0]),0,1));return[q[3],p[1],q[4]]});
    for(const[q,o]of[[r[0],1],[r[N],-1]])for(let i=0;i<n;i+=1){const P=j=>[(q[3]||0)+pw(cos(j/n*2*PI))*q[1],q[0],(q[4]||0)+pw(sin(j/n*2*PI))*q[2]],c=[q[3]||0,q[0],q[4]||0];if(q[1]>.01)this.quad(P(i),P(i+1),c,c,[c[0],c[1]+o,c[2]])}return this}
  // thin line that hugs the last lofted body, from (u,z) to (u,z); u runs around the body, .5 is the top centre
  seam(u0,za,u1,zb,w=.006,lift=.004){if(DET<1||!this.skin)return this;const f=this.skin,n=max(2,Math.ceil(abs(zb-za)/.12+abs(u1-u0)*30)),pt=t=>{const u=lerp(u0,u1,t),z=lerp(za,zb,t),p=f(u,z),a=f(u-.02,z),b=f(u+.02,z),c=f(u,z-.03),e=f(u,z+.03),s=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[e[0]-c[0],e[1]-c[1],e[2]-c[2]];let N=[s[1]*q[2]-s[2]*q[1],s[2]*q[0]-s[0]*q[2],s[0]*q[1]-s[1]*q[0]],l=hypot(...N)||1;if(N[0]*p[0]+N[1]*(p[1]-.45)<0)l=-l;return{p,n:N.map(x=>x/l)}};
    for(let i=0;i<n;i++){const A=pt(i/n),B=pt((i+1)/n),d=[0,1,2].map(k=>B.p[k]-A.p[k]),r=q=>{const c=[q.n[1]*d[2]-q.n[2]*d[1],q.n[2]*d[0]-q.n[0]*d[2],q.n[0]*d[1]-q.n[1]*d[0]],l=hypot(...c)||1;return s=>q.p.map((x,k)=>x+c[k]/l*w*s+q.n[k]*lift)},a=r(A),b=r(B);this.quad(a(-1),a(1),b(1),b(-1),A.p.map((x,k)=>x-A.n[k]))}return this}
  // rounded box: k near 0 is boxy, 1 is an ellipsoid
  pad(x,y,z,rx,ry,rz,k=.35,n=16,q=10,tilt=0){const e=v=>Math.sign(v)*abs(v)**k,C=cos(tilt),S=sin(tilt);return this.surf((u,v)=>{const a=u*2*PI,b=v*PI,Y=e(cos(b))*ry,Z=e(sin(a))*e(sin(b))*rz;return[x+e(cos(a))*e(sin(b))*rx,y+Y*C-Z*S,z+Y*S+Z*C]},n,q,()=>[x,y,z])}
  // lathe around the x axis, profile [x, r]
  lathe(p,n=20){for(let i=0;i<p.length-1;i++){const[a,b]=[p[i],p[i+1]],mr=(a[1]+b[1])/2,mx=(p[0][0]+p[p.length-1][0])/2,rr=p.reduce((s,q)=>min(s,q[1]),9);this.surf((u,v)=>{const x=lerp(a[0],b[0],v),r=lerp(a[1],b[1],v),t=u*2*PI;return[x,cos(t)*r,sin(t)*r]},n,1,q=>{const l=hypot(q[1],q[2])||1;return[mx,q[1]/l*rr*.9,q[2]/l*rr*.9]})}return this}
  // skin through stations [z, halfWidth, yBottom, yTop]
  loft(st,sh=.88,hole=null){
    const n=st.length,sl=st.slice(1).map((q,i)=>q.map((v,k)=>(v-st[i][k])/(q[0]-st[i][0]))),tan=(i,k)=>i===0?sl[0][k]:i===n-1?sl[n-2][k]:sl[i-1][k]*sl[i][k]<=0?0:2*sl[i-1][k]*sl[i][k]/(sl[i-1][k]+sl[i][k]);
    const z0=st[0][0],z1=st[n-1][0],at=z=>{let i=0;while(i<n-2&&z>st[i+1][0])i++;const A=st[i],B=st[i+1],h=B[0]-A[0],f=(z-A[0])/h,w=f*f,c=w*f;return[1,2,3].map(k=>(2*c-3*w+1)*A[k]+(c-2*w+f)*h*tan(i,k)+(3*w-2*c)*B[k]+(c-w)*h*tan(i+1,k))};
    const s=sh/.88,H=[[-.9,0],[-.97,.05],[-1,.2],[-1.012,.45],[-1,.66],[-.975*lerp(1,s,.3),.8],[-.93*lerp(1,s,.7),.91],[-.84*s,.975],[-.6*s,1.005],[-.3*s,1.022],[0,1.028]],R=[...H,...H.slice(0,-1).reverse().map(([a,b])=>[-a,b])],K=R.length-1;
    const P=(u,v)=>{const z=lerp(z0,z1,clamp(v,0,1)),[w,a,b]=at(z),t=clamp(u,0,1)*K,i=min(K-1,floor(t)),f=t-i;return[lerp(R[i][0],R[i+1][0],f)*w,a+(b-a)*lerp(R[i][1],R[i+1][1],f),z]};
    // normals sampled over a wider step so the panels read as curved metal
    const Z=max(6,Math.ceil((z1-z0)/.2*DET)),G=[],C=DET<1?10:K;for(let i=0;i<=C;i++)for(let j=0;j<=Z;j++){const u=i/C,v=j/Z,p=P(u,v),d=.5/K,a=P(u-d,v),b=P(u+d,v),c=P(u,v-.012),e=P(u,v+.012),x=b[0]-a[0],y=b[1]-a[1],X=e[0]-c[0],Y=e[1]-c[1],Q=e[2]-c[2];let N=[y*Q,-x*Q,x*Y-y*X],l=hypot(...N)||1;const m=at(p[2]);if(N[0]*p[0]+N[1]*(p[1]-(m[1]+m[2])/2)<0)l=-l;G.push([...p,N[0]/l,N[1]/l,N[2]/l,...this.c,this.m,u,v])}
    for(let i=0;i<C;i++)for(let j=0;j<Z;j++){const k=i*(Z+1)+j,q=k+Z+1;if(hole&&i/C>=.349&&(i+1)/C<=.651&&lerp(z0,z1,j/Z)>=hole[0]&&lerp(z0,z1,(j+1)/Z)<=hole[1])continue;for(const w of[k,q,q+1,k,q+1,k+1])this.v.push(...G[w])}
    this.skin=(u,z)=>P(u,(z-z0)/(z1-z0));this.zr=[z0,z1];
    for(const[v,o]of[[0,1],[1,-1]])for(let i=0;i<K/2;i++){const a=P(i/K,v),b=P((i+1)/K,v),c=P(1-(i+1)/K,v),d=P(1-i/K,v);this.quad(a,b,c,d,[0,a[1],a[2]+o])}
    const A=at(z0),B=at(z1);const yb=min(...st.map(q=>q[2]));return this.quad([-A[0]*.9,yb,z0],[A[0]*.9,yb,z0],[B[0]*.9,yb,z1],[-B[0]*.9,yb,z1],[0,9,0])}
}

const mat4={
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  persp(f,as,n,r){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(r+n)/(n-r);o[11]=-1;o[14]=2*r*n/(n-r);return o},
  ortho(s,n,f){const o=new Float32Array(16);o[0]=1/s;o[5]=1/s;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);o[15]=1;return o},
  look(e,t){let f=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],l=hypot(...f);f=f.map(x=>x/l);
    let r=[-f[2],0,f[0]];l=hypot(...r)||1;r=r.map(x=>x/l);const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],d=(a)=>-(a[0]*e[0]+a[1]*e[1]+a[2]*e[2]);
    const m=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,d(r),d(u),-d(f),1]);m.r=r;m.u=u;m.f=f;return m},
  // yaw (0 = +z), then pitch about x, then roll about z
  trs(x,y,z,h=0,p=0,r=0,s=1,sy=s,sz=s){const C=cos(h),S=sin(h),c=cos(p),q=sin(p),a=cos(r),b=sin(r);
    return new Float32Array([(C*a+S*q*b)*s,c*b*s,(-S*a+C*q*b)*s,0,(-C*b+S*q*a)*sy,c*a*sy,(S*b+C*q*a)*sy,0,S*c*sz,-q*sz,C*c*sz,0,x,y,z,1])}
};

const SKY=`
uniform vec3 uSun;uniform float uCold,uHDR;
vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(.93,.80,.52),vec3(.42,.66,.64),smoothstep(0.,.28,h));c=mix(c,vec3(.10,.33,.42),smoothstep(.2,.9,h));if(uCold<-.5){c=mix(vec3(.96,.70,.44),vec3(.56,.64,.62),smoothstep(0.,.22,h));c=mix(c,vec3(.13,.36,.58),smoothstep(.14,.75,h));}if(uCold>.5){c=mix(vec3(.80,.60,.62),vec3(.40,.50,.70),smoothstep(0.,.24,h));c=mix(c,vec3(.10,.17,.36),smoothstep(.16,.8,h));}
 float s=max(dot(d,uSun),0.);return c+vec3(1.,.62,.25)*(pow(s,8.)*.28+pow(s,180.)*.9);}
vec3 tone(vec3 c){if(uHDR>.5)return clamp(c,0.,5.);c*=1.06;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0.,1.);return mix(mix(mix(h31(i),h31(i+o.yxx),f.x),mix(h31(i+o.xyx),h31(i+o.yyx),f.x),f.y),mix(mix(h31(i+o.xxy),h31(i+o.yxy),f.x),mix(h31(i+o.xyy),h31(i+1.),f.x),f.y),f.z);}
float crag(vec3 q,float lf){float a=abs(v3(q*.085)-.5),b=abs(v3(q*.27+5.)-.5);return a*4.4+b*1.7+(lf>.01?(v3(q*1.1)*.13+v3(q*3.1)*.05)*lf+.09*(1.-lf):.09);}
float lsn=-1.;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
`;
const VS=`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in vec2 aU;layout(location=4)in mat4 aM;layout(location=8)in vec4 aT;
uniform mat4 uVP,uSM,uSM2;out vec3 sp2;out vec3 wp,wn;flat out vec3 vc;out vec2 uv;flat out int mt;out vec4 tn;out vec3 sp;
void main(){vec4 w=aM*vec4(aP,1.);wp=w.xyz;wn=mat3(aM)*aN;vc=aC.rgb;mt=int(aC.a+.5);uv=aU;tn=aT;vec4 s=uSM*(w+vec4(normalize(wn)*.12,0.));sp=s.xyz*.5+.5;s=uSM2*(w+vec4(normalize(wn)*.035,0.));sp2=s.xyz*.5+.5;gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
in vec3 wp,wn;flat in vec3 vc;in vec2 uv;flat in int mt;in vec4 tn;in vec3 sp,sp2;out vec4 o;uniform sampler2DShadow uMap2;
uniform vec3 uCam;uniform float uT,uShadow;uniform sampler2DShadow uMap;uniform sampler2D uSign;uniform float uSnow;uniform vec4 uIn[6],uBk;uniform float uAl;
bool inBk(vec3 q){return uBk.z>uBk.x&&q.x>uBk.x&&q.z>uBk.y&&q.x<uBk.z&&q.z<uBk.w&&q.y<12.35;}
${SKY}
float box(vec2 p,vec2 a,vec2 b,vec2 w){vec2 s=smoothstep(a-w,a+w,p)*(1.-smoothstep(b-w,b+w,p));return s.x*s.y;}
float line(float x,float c,float w,float f){return 1.-smoothstep(w-f,w+f,abs(x-c));}
// soft lookup: a spiral of samples, turned per pixel so the edge reads as a smooth blur
float soft(sampler2DShadow m,vec3 p,float r,float bias){float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,s=0.;for(int i=0;i<14;i++){float q=sqrt((float(i)+.5)/14.)*r,t=a+float(i)*2.39996;s+=texture(m,vec3(p.xy+vec2(cos(t),sin(t))*q,p.z-bias));}return s/14.;}
// pretend rooms: follow the eye ray into a box behind the glass. p is metres from the room corner
vec3 room(vec3 p,vec3 rd,vec3 sz,float seed,float kind,vec3 th,out float dp){
 rd=vec3(abs(rd.x)<1e-3?(rd.x<0.?-1e-3:1e-3):rd.x,abs(rd.y)<1e-3?(rd.y<0.?-1e-3:1e-3):rd.y,max(rd.z,.03));vec3 t=max(vec3(((rd.x>0.?sz.x:0.)-p.x)/rd.x,((rd.y>0.?sz.y:0.)-p.y)/rd.y,sz.z/rd.z),vec3(0.));float k=min(min(t.x,t.y),t.z);vec3 q=p+rd*k,c;dp=clamp(q.z/sz.z,0.,1.);
 vec3 wall=kind>.5?mix(vec3(.62,.54,.42),th,.35):mix(vec3(.50,.44,.36),vec3(.28,.38,.40),h21(vec2(seed,3.)));
 if(k==t.z){c=wall;if(kind>.5){float r=q.y/.52,row=floor(r),fy=fract(r)*.52,id=floor(q.x/.19),h=.14+.26*h21(vec2(id,row+seed));if(row>.5&&row<4.5){c=wall*.5;if(fy<h&&fract(q.x/.19)<.84)c=mix(vec3(h21(vec2(id,row)),h21(vec2(id+7.,row)),h21(vec2(id,row+9.))),th,.35)*.8;if(fy<.03)c=vec3(.25,.15,.08);}}
  else{vec2 g=abs(q.xy-vec2(sz.x*(.3+.4*h21(vec2(seed,1.))),1.75));if(g.x<.34&&g.y<.27)c=g.x>.3||g.y>.23?vec3(.16,.09,.05):vec3(h21(vec2(seed,5.)),h21(vec2(seed,6.)),.35);if(q.y<.85&&abs(q.x-sz.x*.5)<sz.x*.32)c=vec3(.22,.13,.08);}}
 else if(k==t.y){c=rd.y>0.?wall*1.15:mix(vec3(.30,.19,.11),vec3(.45,.42,.38),kind*step(.5,fract((floor(q.x*2.)+floor(q.z*2.))*.5)));if(rd.y>0.&&abs(q.z-sz.z*.5)<.16&&abs(fract(q.x/1.4)-.5)<.36)c=vec3(3.,2.6,1.9);}
 else c=wall*.78;
 if(kind>.5){float z=1.1,tz=z/rd.z;if(tz<k){vec3 w=p+rd*tz;if(w.y<.95&&abs(w.x-sz.x*.5)<sz.x*.36){c=w.y>.89?vec3(.55,.40,.24):th*.45;dp=.3;k=tz;}}
  float t2=.32/rd.z;if(t2<k){vec3 w=p+rd*t2;float id=floor(w.x/.34),h=.12+.34*h21(vec2(id,seed+2.)),x=abs(fract(w.x/.34)-.5);if(w.y<h&&x<.36*(1.-.3*w.y/h)){c=vec3(h21(vec2(id,seed)),h21(vec2(id+3.,seed)),h21(vec2(id+5.,seed)))*.75+.08;dp=.08;}}}
 return clamp(c*(1.-.45*dp),0.,3.);}
void main(){
 vec2 ux=dFdx(uv),uy=dFdy(uv);vec3 px=dFdx(wp),py=dFdy(wp);
 vec3 n=normalize(wn),V=normalize(uCam-wp),a=vc;float dist=length(uCam-wp),gl=0.,refl=0.;vec3 em=vec3(0.);float al=1.;
 if(mt==14){float k=1.-clamp(uv.y/40.,0.,1.);o=vec4(tone(tn.rgb),(.035+.5*pow(k,45.))*tn.a);return;}
 if(mt==19){vec2 q=1.-abs(uv*2.-1.);float k=smoothstep(0.,.75,q.x)*smoothstep(0.,.5,q.y);float q2=k*tn.a;o=uHDR>.5?vec4(.001,.0015,.002,1.-pow(1.-q2,2.1)):vec4(.012,.022,.026,q2);return;}
 if(mt==24){o=vec4(tone(tn.rgb),tn.a*pow(max(1.-uv.x,0.),.65));return;}
 if(mt==15){o=uHDR>.5?vec4(.002,.002,.003,.78*tn.a):vec4(.02,.02,.025,.5*tn.a);return;}
 if(mt==1){a*=tn.rgb;gl=.7;refl=.075;}
 else if(mt==16){a=mix(vec3(.72,.41,.27),vec3(.13,.057,.032),tn.a)*vc;float s=pow(1.-max(dot(n,V),0.),3.);a+=vec3(.12,.04,.02)*s;gl=.09;}
 else if(mt==21){a=vec3(0.);em=tn.rgb*1.7;}
 else if(mt==22){vec4 t=textureGrad(uSign,uv,ux,uy);if(t.a<.5)discard;a=pow(t.rgb,vec3(2.2));em=a*.16;gl=.12;}
 else if(mt==17||mt==23){if(mt==17)a*=tn.rgb;a*=(.88+.14*vn(uv*vec2(70.,50.)));vec2 q=uv*vec2(9.,7.);float e=.35,b=vn(q);n=normalize(n+.32*normalize(px*1e3+1e-5)*(vn(q+vec2(e,0.))-b)+.32*vec3(0.,1.,0.)*(vn(q+vec2(0.,e))-b));}
 else if(mt==2||mt==20){
  float dt=ux.x*uy.y-uy.x*ux.y;vec3 T=normalize((px*uy.y-py*ux.y)*(dt<0.?-1.:1.)+1e-9),rd=vec3(dot(-V,T),-V.y,max(dot(V,n),.03));float dp;
  if(mt==20){float W=3.6,s=h21(vc.rg*77.+floor(uv.x/W));vec3 p=vec3(mod(uv.x,W),uv.y+.25,0.);a=vec3(0.);em=room(p,rd,vec3(W,2.9,3.),s*50.,1.,vc,dp)*.62;refl=.13;gl=.9;}
  else{vec2 c=vec2(3.,3.3),g=uv/c,id=floor(g),f=fract(g),w=fwidth(g)*.7+.004;float far=smoothstep(.25,.7,max(w.x,w.y));
   float fr=box(f,vec2(.19,.20),vec2(.81,.86),w),wi=box(f,vec2(.245,.255),vec2(.755,.82),w);float bars=max(line(f.x,.5,.014,w.x),line(f.y,.56,.012,w.y));
   float r=h21(id+floor(vc.rg*90.)),r2=h21(id.yx+floor(vc.gb*70.));vec3 gls=vec3(.14,.15,.13);
   if(wi>0.&&far<1.){vec3 rm=room(vec3(f*c-vec2(0.,.25),0.),rd,vec3(3.,2.9,3.2),r*40.,0.,vc,dp)*(r>.7?.62:.20);
    float cu=abs(f.x-.5)/.255;if(r2>.35&&cu>(r2>.8?.28:.62)+.05*sin(f.y*9.))rm=mix(vec3(.75,.68,.55),vec3(r,.45,r2),.4)*(.42+.16*sin(f.x*170.));else if(r2<.16&&f.y>.42)rm=vec3(.60,.56,.47)*(.35+.25*step(.35,fract(f.y*34.)));gls=mix(rm,gls,far);}
   // brick on the red walls, soft plaster on the rest
   if(vc.r>vc.g*1.9){vec2 b=uv/vec2(.46,.16);b.x+=.5*mod(floor(b.y),2.);vec2 bf=fract(b),bw=fwidth(uv/vec2(.46,.16));float mo=max(step(bf.x,.05),step(bf.y,.12)),fd=1.-smoothstep(.25,.8,max(bw.x,bw.y));a*=mix(1.,.80+.34*h21(floor(b)),fd);a=mix(a,vec3(.46,.40,.33),mo*fd*.7);}else a*=.88+.16*vn(uv*1.3)+.05*vn(uv*9.);
   a*=1.-.16*smoothstep(.5,1.,vn(uv*vec2(.8,.12)+3.));
   a=mix(a,mix(vec3(.72,.66,.54),vc*.5,step(.6,h21(vc.rb*31.))),fr);float sh2=smoothstep(.82,.70,f.y)*.7+.3;a=mix(a,gls*sh2*.5,mix(wi*(1.-bars),.24,far));em=gls*sh2*.5*wi*(1.-bars)*(1.-far);a*=1.-.18*line(f.y,.02,.03,w.y);gl=wi*.8;refl=wi*(1.-bars)*.2*(1.-far);}}
 else if(mt==12){vec2 g=uv/vec2(1.6,3.4),f=fract(g),w=fwidth(g)*.7+.004;float m=max(line(f.x,.0,.05,w.x)+line(f.x,1.,.05,w.x),line(f.y,.06,.09,w.y));m=mix(min(m,1.),.2,smoothstep(.25,.7,max(w.x,w.y)));
  float r=h21(floor(g));vec3 gls=vc*(.32+.2*r);a=mix(gls,vc*.95,m);refl=.5*(1.-m);gl=.8;}
 else if(mt==3){a=vec3(.025,.045,.05);refl=.35;gl=1.;}
 else if(mt==4){em=vc*1.5;}
 else if(mt==18){a=vec3(.02,.04,.045);refl=.30;gl=1.;al=.36+.5*pow(1.-max(dot(n,V),0.),3.);}
 else if(mt==5){vec2 p=wp.xz,m=mod(p+32.,64.)-32.,q=abs(m);float w=fwidth(p.x)+fwidth(p.y)+.01;w=min(w,.6);
  a=vec3(.060,.066,.070)*(.8+.4*vn(p*.6)+.16*vn(p*7.));
  bool inX=q.x<8.,inZ=q.y<8.;float k=0.;
  if(inX&&!inZ){float s=q.y;k=max(line(m.x,.0,.10,w)*step(17.,s)*step(.42,fract(p.y/6.)),line(q.x,5.5,.06,w)*step(19.,s)*.55);
   k=max(k,step(9.2,s)*step(s,12.4)*step(q.x,7.4)*smoothstep(.45-w*.5,.45+w*.5,abs(fract(m.x/1.5)-.5)*2.));k=max(k,line(s,14.4,.22,w)*step(q.x,7.4)*step(0.,-m.x*sign(m.y)*-1.));}
  if(inZ&&!inX){float s=q.x;k=max(line(m.y,.0,.10,w)*step(17.,s)*step(.42,fract(p.x/6.)),line(q.y,5.5,.06,w)*step(19.,s)*.55);
   k=max(k,step(9.2,s)*step(s,12.4)*step(q.y,7.4)*smoothstep(.45-w*.5,.45+w*.5,abs(fract(m.y/1.5)-.5)*2.));k=max(k,line(s,14.4,.22,w)*step(q.y,7.4)*step(0.,m.y*sign(m.x)*-1.));}
  a=mix(a,vec3(.72,.66,.50),k*.8*(.75+.25*vn(p*3.)));{vec2 mh=mod(p+vec2(29.8,11.),64.)-32.;float d=length(mh),e=fwidth(d)+.004;float in1=1.-smoothstep(.42-e,.42+e,d);a=mix(a,vec3(.085,.082,.078)*(.6+.8*step(.5,fract((mh.x+mh.y)*7.))),in1);a=mix(a,vec3(.02),(1.-smoothstep(.03,.03+e,abs(d-.45))));float cr=abs(vn(p*1.3+vn(p*3.)*.9)-.5);a*=1.-.26*(1.-smoothstep(.0,.008+w*.05,cr))*step(.55,vn(p*.13+9.))*(1.-smoothstep(.05,.3,w));float pt=step(.74,vn(floor(p/vec2(5.,3.))*1.7+5.));a*=1.-.2*pt;}
  float wet=smoothstep(.5,.95,vn(p*.09+3.)*.7+vn(p*.5)*.3);refl=wet*.13;a*=1.-.3*wet;gl=wet*.5;}
 else if(mt==6&&uCold<-.5){vec2 p=wp.xz;float e=1.5,h0=vn(p*.014)*9.+vn(p*.05)*2.2,hx=vn((p+vec2(e,0.))*.014)*9.+vn((p+vec2(e,0.))*.05)*2.2,hz=vn((p+vec2(0.,e))*.014)*9.+vn((p+vec2(0.,e))*.05)*2.2,rp=sin(p.x*1.6+vn(p*.22)*7.+p.y*.5)*(1.-smoothstep(20.,80.,dist));n=normalize(vec3((h0-hx)*1.6+rp*.10,1.6,(h0-hz)*1.6));a=mix(vec3(.50,.27,.12),vec3(.66,.41,.20),vn(p*.02)*.6+vn(p*.3)*.4)*(.94+.05*rp);} else if(mt==6){vec2 p=wp.xz;if(uCold>.5){float s=smoothstep(.40,.62,vn(p*.02)*.6+vn(p*.09)*.28+vn(p*.6)*.12),k=abs(vn(p*.055+vn(p*.2))-.5),k2=abs(vn(p*.13+9.)-.5);n=normalize(vec3((vn(p*.4)-.5)*.10,1.,(vn(p*.4+5.)-.5)*.10));a=mix(vec3(.17,.33,.44),vec3(.70,.77,.86),s);a=mix(a,vec3(.72,.84,.92),(1.-smoothstep(0.,.018,min(k,k2)))*(1.-s)*.7);refl=.26*(1.-s);gl=.6*(1.-s);}else{float t=uT,fd=1./(1.+dist*.006);vec2 e=vec2(.35,0.);
  #define WV(q) (vn((q)*.09+vec2(t*.16,t*.05))*1.1+vn((q)*.27-vec2(t*.22,-t*.12))*.42+vn((q)*.8+vec2(-t*.4,t*.5))*.13)
  float h=WV(p),hx=WV(p+e.xy)-h,hz=WV(p+e.yx)-h;n=normalize(vec3(-hx*2.6*fd,1.,-hz*2.6*fd));
  float d=max(abs(p.x-256.),abs(p.y-256.))-269.,sh=1.-smoothstep(0.,46.,d);vec2 q=p-vec2(-390.,250.);sh=max(sh,1.-smoothstep(86.,128.,length(q)));
  a=mix(vec3(.010,.085,.115),vec3(.045,.255,.245),sh*.75);a=mix(a,a*1.7+vec3(0.,.02,.02),smoothstep(.75,1.25,h)*.5);a*=.8+.35*vn(p*.012+t*.01);
  float fo=(1.-smoothstep(.0,3.6,d+2.2*sin(t*.7+vn(p*.12)*6.)*.5))*step(-1.,d)*smoothstep(.38,.62,vn(p*.9+t*.3));fo+=smoothstep(1.36,1.46,h)*smoothstep(.5,.75,vn(p*1.6-t*.5))*.8*fd;a=mix(a,vec3(.82,.88,.84),clamp(fo,0.,.9));
  float gli=pow(max(dot(reflect(-V,n),uSun),0.),220.)*step(.45,vn(p*2.3+t*1.7));em=vec3(1.,.86,.6)*gli*1.6;refl=.15;gl=.5;}}
 else if(mt==26){vec3 g3=n;float lf=1.-smoothstep(60.,260.,dist),b=v3(wp*.045)*.55+v3(wp*.17)*.3+v3(wp*.7)*.15,f=mix(.5,v3(wp*2.6)*.6+v3(wp*7.)*.4,lf),s=n.y+(b-.5)*.22,rk0=1.-smoothstep(.74,.90,s);
  if(rk0>.01){float e=.35+dist*.004,k=dist<500.?1.:.6;vec3 q=wp;float c0=crag(q,lf);vec3 g=vec3(crag(q+vec3(e,0.,0.),lf),crag(q+vec3(0.,e,0.),lf),crag(q+vec3(0.,0.,e),lf))-c0;g/=e;g-=n*dot(g,n);n=normalize(n-g*k*rk0*1.5);f=mix(f,c0/3.,.4*rk0);}
  else{float e=.4,h0=v3(wp*1.4);vec3 g=vec3(v3(wp*1.4+vec3(e,0.,0.)),0.,v3(wp*1.4+vec3(0.,0.,e)))-vec3(h0,0.,h0);n=normalize(n-g*.55/(1.+dist*.02));}
  s=mix(s,n.y+(b-.5)*.22,.55*rk0);vec3 gr=mix(vec3(.052,.125,.030),vec3(.155,.235,.055),smoothstep(.3,.72,b));gr=mix(gr,vec3(.21,.19,.085),smoothstep(.62,.85,v3(wp*.028+7.))*.55);gr*=.72+.55*f;
  float bd=v3(vec3(wp.x*.03,wp.y*.16+b*2.2,wp.z*.03));vec3 ro=mix(vec3(.15,.14,.135),vec3(.30,.275,.245),bd*.55+b*.45);if(uCold>.5)ro=mix(ro,vec3(.20,.225,.27),.6);ro*=.62+.75*f;a=mix(ro,gr,smoothstep(.70,.83,s));
  if(vc.g<.5){float sd=1.-smoothstep(1.3,2.9,wp.y+(b-.5)*2.2);a=mix(a,mix(vec3(.62,.51,.32),vec3(.36,.30,.19),1.-smoothstep(-1.9,-.6,wp.y))*(.88+.2*f),sd);}
  if(vc.r>.01){float sn=smoothstep(vc.r*300.*.82,vc.r*300.*1.05,wp.y+(b-.5)*46.)*smoothstep(.50,.68,s);a=mix(a,vec3(.80,.84,.90),sn);}
  if(uCold<-.5){vec3 rk=mix(vec3(.30,.105,.045),vec3(.56,.26,.12),v3(vec3(wp.x*.02,wp.y*.30+b*1.2,wp.z*.02)));rk*=.62+.75*f;a=mix(rk,vec3(.60,.36,.17)*(.85+.25*f),smoothstep(.74,.92,s));}
  lsn=smoothstep(.60,.72,mix(g3.y,n.y,.42)+.22*(b-.5)+.05*(f-.5));}
 else if(mt==7){a*=.75+.5*vn(wp.xz*2.+wp.y*2.);}
 else if(mt==13){a*=.7+.35*vn(wp.xz*.35)+.25*vn(wp.xz*4.);}
 else if(mt==11){vec2 f=fract(wp.xz/2.),w=fwidth(wp.xz/2.)+.003;float l=max(line(f.x,.0,.012,w.x),line(f.y,.0,.012,w.y));a*=(.9+.16*vn(wp.xz*1.3))*(1.-.25*l*(1.-smoothstep(.1,.4,max(w.x,w.y))));}
 else if(mt==8){float b=tn.a*step(.5,fract(uT*3.));a=vec3(.35,.02,.02);em=vec3(3.,.1,.06)*b;}
 else if(mt==9){float b=tn.a*step(fract(uT*3.),.5);a=vec3(.02,.05,.35);em=vec3(.1,.35,3.)*b;}
 else if(mt==10){a=vec3(.35,.01,.01);em=vec3(1.6,.04,.02)*max(tn.a,.12);}
 float sh=1.;if(uShadow>.5&&dot(n,uSun)>0.){vec2 f1=abs(sp.xy-.5)*2.,f2=abs(sp2.xy-.5)*2.;float e1=max(f1.x,f1.y),e2=max(f2.x,f2.y),k=1.-smoothstep(.82,.97,e2);
  float far=1.,near=1.;if(k<1.&&e1<1.&&sp.z<1.)far=mix(soft(uMap,sp,.00085,.0011),1.,smoothstep(.85,1.,e1));if(k>0.)near=soft(uMap2,sp2,.0021,.00035);sh=mix(far,near,k);}
 float nl=max(dot(n,uSun),0.)*sh;
 if(mt==25){refl=.28;gl=1.;}
 float sw=0.;vec3 n0=n;
 if(uCold<-.5&&mt==5){vec2 p=wp.xz,m=abs(mod(p+32.,64.)-32.);float r=min(m.x,m.y),cv=smoothstep(.56,.80,vn(p*.12)*.6+vn(p*.7)*.4)*.55;cv=max(cv,smoothstep(6.0,8.0,r+vn(p*.4)*1.2)*.85);if(max(m.x,m.y)<8.)cv*=.5;a=mix(a,vec3(.52,.32,.16)*(.9+.14*vn(p*3.)),cv);refl*=1.-cv*.9;gl*=1.-cv;} if(uCold>.5&&mt==5){vec2 p=wp.xz,m=abs(mod(p+32.,64.)-32.);float r=min(m.x,m.y),tr=min(abs(r-2.2),abs(r-3.9)),cv=smoothstep(.30,.66,vn(p*.22)*.55+vn(p*1.1)*.3+.24);cv*=mix(.16,1.,smoothstep(.28,.62,tr+.22*vn(p*.8)));cv=max(cv,smoothstep(6.4,7.7,r)*.9);if(max(m.x,m.y)<8.)cv*=.6;a=mix(a,vec3(.70,.76,.86)*(.9+.12*vn(p*3.)),cv*.92);refl*=1.-cv;gl*=1.-cv;sw=cv*.8;}
 if(uSnow>0.&&mt!=3&&mt!=4&&mt!=5&&mt!=6&&mt!=20&&mt!=22&&mt!=25&&mt!=18){float k=smoothstep(.42,.74,n.y+.12*(vn(wp.xz*1.7)-.5));if(wp.y<6.2)for(int i=0;i<6;i++)if(wp.x>uIn[i].x&&wp.z>uIn[i].y&&wp.x<uIn[i].z&&wp.z<uIn[i].w)k=0.;if(inBk(wp))k=0.;if(lsn>=0.)k=lsn;if(mt==11)k*=.55+.45*smoothstep(.35,.6,vn(wp.xz*.5)+.1*vn(wp.xz*4.));k*=uSnow;a=mix(a,vec3(.76,.81,.90)*(.93+.1*vn(wp.xz*2.5)),k);refl*=1.-k;gl*=1.-k;em*=1.-k;sw=k;}
 if(sw>.05&&n.y>.5&&dist<70.){vec2 p=wp.xz;float fd=1.-smoothstep(30.,70.,dist),b=vn(p*.9)+.35*vn(p*3.1);n=normalize(n-sw*fd*vec3(vn(p*.9+vec2(.3,0.))+.35*vn(p*3.1+vec2(.5,0.))-b,0.,vn(p*.9+vec2(0.,.3))+.35*vn(p*3.1+vec2(0.,.5))-b)*.55);nl=max(dot(n,uSun),0.)*sh;a*=.94+.12*vn(p*7.);if(dist<16.){float g=h21(floor(p*46.));em+=step(.9965,g)*sw*(.15+.6*sh)*(1.-dist/16.)*(.5+.5*sin(g*9e3+dot(V.xz,vec2(40.))));}}
 vec3 amb=mix(vec3(.24,.20,.15),vec3(.33,.47,.50),n.y*.5+.5)*(.72+.28*clamp(wp.y/5.,0.,1.));
 if(uCold>.5)amb=mix(vec3(.36,.37,.41),vec3(.40,.49,.60),n.y*.5+.5)*(.85+.15*clamp(wp.y/5.,0.,1.));
 vec3 lamp=vec3(0.);{vec3 q=wp+n0*.5;if(q.y<5.9)for(int i=0;i<6;i++)if(q.x>uIn[i].x&&q.z>uIn[i].y&&q.x<uIn[i].z&&q.z<uIn[i].w){vec2 h=abs((q.xz-uIn[i].xy)/(uIn[i].zw-uIn[i].xy)-.5)*2.;lamp=vec3(.66,.60,.50)*(.55+.45*max(n.y,0.)+.2*abs(n.z))*(1.-.35*h.x*h.x*h.y*h.y);}if(inBk(q)){lamp=vec3(.60,.53,.43)*(.6+.4*max(n.y,0.)+.18*abs(n.z)+.06*abs(n.x));amb*=.45;if(uShadow<.5)nl=0.;if(q.y<-5.){lamp*=vec3(.62,.66,.52);nl=0.;}lamp*=mix(vec3(1.),vec3(1.15,.32,.28),uAl);}}
 vec3 c=a*(lamp+(uCold>.5?amb+vec3(1.05,.82,.70)*nl:amb*1.3+vec3(1.68,1.29,.83)*nl));if(uCold>.5)em*=1.35;
 vec3 R=reflect(-V,n);float fres=pow(1.-max(dot(n,V),0.),4.);
 if(refl>0.)c=mix(c,sky(normalize(vec3(R.x,abs(R.y)+.03,R.z))),clamp(refl*(1.+1.8*fres),0.,.92));
 c+=vec3(1.,.75,.45)*pow(max(dot(R,uSun),0.),60.)*gl*sh*1.4+em;
 float f=1.-exp(-pow(dist*(uCold>.5?.0019:.00118),1.5));c=mix(c,sky(normalize(vec3(-V.x,max(-V.y,.0)*.4+.02,-V.z)))*.94,f);
 o=vec4(tone(c),al);}`;
const SVS=`#version 300 es
layout(location=0)in vec3 aP;layout(location=4)in mat4 aM;uniform mat4 uVP;void main(){gl_Position=uVP*aM*vec4(aP,1.);}`;
const SFS=`#version 300 es
precision mediump float;void main(){}`;
const KVS=`#version 300 es
out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,.99999,1.);}`;
const KFS=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform vec3 uR,uU,uF;uniform float uT;${SKY}
void main(){vec3 d=normalize(uF+uR*q.x+uU*q.y),c=sky(d);if(d.y>.015){vec2 p=d.xz/(d.y+.12)*1.5+uT*.006;float f=vn(p)*.55+vn(p*2.3+4.)*.28+vn(p*5.1)*.14;f=smoothstep(.48,.8,f)*smoothstep(.0,.16,d.y);c=mix(c,uCold>.5?vec3(.86,.68,.72):vec3(1.,.90,.70),f*(uCold>.5?.42:.6));if(uCold>.5){vec2 g=d.xz/(d.y+.25);float w=vn(g*1.1+uT*.03)*2.2,b=sin(g.x*2.4+w+uT*.05)*.5+.5;b=pow(b,5.)*smoothstep(.14,.4,d.y)*(1.-smoothstep(.65,.95,d.y));b*=.55+.45*vn(vec2(g.x*16.+w*3.,uT*.2));c+=mix(vec3(.06,.55,.36),vec3(.34,.20,.62),smoothstep(.3,.7,d.y))*b*.55;}}o=vec4(tone(c),1.);}`;

class Renderer{
  constructor(cv){
    this.cv=cv;const gl=this.gl=cv.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});if(!gl)throw Error('no webgl2');
    const pr=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
      gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
    this.main=pr(VS,FS);this.shad=pr(SVS,SFS);this.sky=pr(KVS,KFS);this.empty=gl.createVertexArray();
    const l=hypot(.62,.60,-.42);this.sun=[.62/l,.60/l,-.42/l];
    // two shadow maps: a sharp one around the player and a wide one for the streets beyond
    this.maps=[{S:115,tick:0},{S:24,tick:0}].map(m=>{m.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,m.tex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048);
      for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
      m.fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,m.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,m.tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);m.sm=new Float32Array(16);return m});gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    this.batches=[];this.statics=[];this.shadows=true;this.scale=1;this.fov=1.05;
    gl.enable(gl.DEPTH_TEST)}
  // cap = how many copies can be drawn in one frame
  upload(mesh,cap=1,opt={}){const gl=this.gl,vao=gl.createVertexArray(),b=gl.createBuffer(),ib=gl.createBuffer(),f=new Float32Array(mesh.v);
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);
    [[0,3,0],[1,3,12],[2,4,24],[3,2,40]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,48,o)});
    const data=new Float32Array(cap*20);gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    for(let i=0;i<5;i++){gl.enableVertexAttribArray(4+i);gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(4+i,1)}
    const g={b,vao,ib,data,cap,n:0,count:f.length/12,...opt};this.batches.push(g);return g}
  // paint sheet for signs and posters
  setSigns(c){const gl=this.gl;this.signs=this.signs||gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.signs);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,8);gl.activeTexture(gl.TEXTURE0)}
  addStatic(mesh,x,z,r,opt={}){if(!mesh.v.length)return;const g=this.upload(mesh,1);this.batches.pop();g.data.set([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,1,1,1,1]);const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,g.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,g.data);Object.assign(g,{x,z,r},opt);this.statics.push(g)}
  get cold(){return isSnow()?1:isHot()?-1:0}
  put(g,m,r=1,gg=1,b=1,a=0){if(g.n>=g.cap)return;const o=g.n++*20,d=g.data;d.set(m,o);d[o+16]=r;d[o+17]=gg;d[o+18]=b;d[o+19]=a}
  resize(){const w=max(1,this.cv.clientWidth*this.scale|0),h=max(1,this.cv.clientHeight*this.scale|0);if(this.cv.width!==w||this.cv.height!==h){this.cv.width=w;this.cv.height=h}}
  render(eye,tgt,focus,t){
    const gl=this.gl;this.resize();const as=this.cv.width/this.cv.height,V=mat4.look(eye,tgt),VP=mat4.mul(mat4.persp(this.fov,as,this.near||.25,1600),V);
    for(const g of this.batches)if(g.n){gl.bindBuffer(gl.ARRAY_BUFFER,g.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,g.data,0,g.n*20)}
    const s=this.sun,draw=(g,n)=>{gl.bindVertexArray(g.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,g.count,n)};this.frame=(this.frame||0)+1;
    if(this.shadows){gl.viewport(0,0,2048,2048);gl.useProgram(this.shad.p);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,2.5);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);
      this.maps.forEach((m,i)=>{const F=i?this.nearFocus||focus:focus,S=m.S;if(!i&&this.lazy&&m.at&&this.frame%2&&hypot(F[0]-m.at[0],F[2]-m.at[2])<12)return;m.at=F;
        const tx=S*2/2048,SV=mat4.look([s[0]*160,s[1]*160,s[2]*160],[0,0,0]),px=SV[0]*F[0]+SV[4]*F[1]+SV[8]*F[2],py=SV[1]*F[0]+SV[5]*F[1]+SV[9]*F[2],pz=SV[2]*F[0]+SV[6]*F[1]+SV[10]*F[2];SV[12]-=Math.round(px/tx)*tx;SV[13]-=Math.round(py/tx)*tx;SV[14]-=pz;m.sm=mat4.mul(mat4.ortho(S,1,360),SV);
        gl.bindFramebuffer(gl.FRAMEBUFFER,m.fbo);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(this.shad.u.uVP,false,m.sm);
        for(const g of this.statics)if(!g.only&&!g.flat&&!g.blend&&!(g.det&&(!i||hypot(g.x-F[0],g.z-F[2])>g.r+4))&&hypot(g.x-F[0],g.z-F[2])<S*1.42+90+(g.always?0:g.r))draw(g,1);
        for(const g of this.batches)if(g.n&&!g.blend&&!(i?g.away:g.close))draw(g,g.n)});
      gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
    this.post??=new Post(this);if(this.fancy&&this.post.ok)this.post.size(this.cv.width,this.cv.height);const hd=this.fancy&&this.post.ok;gl.bindFramebuffer(gl.FRAMEBUFFER,hd?this.post.ms:null);
    gl.viewport(0,0,this.cv.width,this.cv.height);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
    const u=this.main.u;gl.useProgram(this.main.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uSM,false,this.maps[0].sm);gl.uniformMatrix4fv(u.uSM2,false,this.maps[1].sm);gl.uniform3fv(u.uCam,eye);gl.uniform3fv(u.uSun,s);gl.uniform1f(u.uHDR,hd?1:0);gl.uniform1f(u.uCold,this.cold);const SN=x=>gl.uniform1f(u.uSnow,x*this.cold);SN(1);if(u['uIn[0]']){const q=new Float32Array(24);CITY.indoor.slice(0,6).forEach((r,i)=>q.set(r,i*4));gl.uniform4fv(u['uIn[0]'],q)}if(u.uBk)gl.uniform4fv(u.uBk,(World.zone?.sewer?CITY.sew:World.zone?.feg===2?CITY.feg:CITY.bank)||[0,0,0,0]);gl.uniform1f(u.uAl,Bob.alarm||0);gl.uniform1f(u.uT,t);gl.uniform1f(u.uShadow,this.shadows?1:0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.maps[1].tex);gl.uniform1i(u.uMap2,1);gl.uniform1i(u.uSign,2);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.signs);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.maps[0].tex);gl.uniform1i(u.uMap,0);
    const th=Math.tan(this.fov/2),hf=Math.atan(th*as),fl=hypot(V.f[0],V.f[2])||1,fx=V.f[0]/fl,fz=V.f[2]/fl;const late=[];
    for(const g of this.statics){if(g.only&&!g.only())continue;const dx=g.x-eye[0],dz=g.z-eye[2],d=hypot(dx,dz);if(d>g.r&&!g.always){const an=Math.acos(clamp((dx*fx+dz*fz)/d,-1,1))-Math.asin(min(1,g.r/d));if(an>hf*1.12+.05||d-g.r>(g.det?this.detail||110:this.far))continue}if(g.blend)late.push(g);else if(g.ns){SN(0);draw(g,1);SN(1)}else draw(g,1)}
    let sn=1;for(const g of this.batches)if(g.n&&!g.blend&&!g.so){const w=g.snow||0;if(w!==sn)SN(sn=w);draw(g,g.n)}SN(0);
    const k=this.sky.u;gl.useProgram(this.sky.p);gl.depthFunc(gl.LEQUAL);gl.uniform3fv(k.uR,V.r.map(x=>x*th*as));gl.uniform3fv(k.uU,V.u.map(x=>x*th));gl.uniform3fv(k.uF,V.f);gl.uniform3fv(k.uSun,s);gl.uniform1f(k.uT,t);gl.uniform1f(k.uCold,this.cold);gl.uniform1f(k.uHDR,hd?1:0);gl.bindVertexArray(this.empty);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.useProgram(this.main.p);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(const g of late)draw(g,1);for(const g of this.batches)if(g.n&&g.blend)draw(g,g.n);gl.depthMask(true);gl.disable(gl.BLEND);
    if(hd){const q=[s[0]*V.r[0]+s[1]*V.r[1]+s[2]*V.r[2],s[0]*V.u[0]+s[1]*V.u[1]+s[2]*V.u[2],s[0]*V.f[0]+s[1]*V.f[1]+s[2]*V.f[2]],a=q[2]>.05?[q[0]/q[2]/(th*as)*.5+.5,q[1]/q[2]/th*.5+.5]:[0,0],off=max(abs(a[0]-.5),abs(a[1]-.5));this.post.finish({near:this.near||.25,th,as,t,cold:max(0,this.cold),sun:[a[0],a[1],q[2]>.05?clamp(1.35-off,0,1)*clamp(q[2]*1.6,0,1):0]})}
    for(const g of this.batches)g.n=0}
}
