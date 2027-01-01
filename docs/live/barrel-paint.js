// Painted maps for the barrel wall: one atlas of drum paint (bases with the
// lamp glow and bung holes, inside walls, outside shells with their hoops,
// rims) and one strip of blurred video picture. Only 2D canvas calls, so it
// runs in the browser and in Node. All values are display (sRGB) values.
const {sin,cos,PI,min,max,exp,abs,floor,round}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const bell=x=>exp(-x*x);
const mix=(a,b,t)=>a+(b-a)*t;
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function hash(i,j,s){
  let h=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(s,1274126177);
  h=Math.imul(h^h>>>13,1274126177);
  return ((h^h>>>16)>>>0)/4294967296;
}
// Value noise, optionally periodic along x so strips close round the drum.
function noise(x,y,s,period=0){
  const xi=floor(x),yi=floor(y),fx=x-xi,fy=y-yi;
  let x0=xi,x1=xi+1;
  if(period){x0=((x0%period)+period)%period;x1=((x1%period)+period)%period;}
  const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  const a=hash(x0,yi,s),b=hash(x1,yi,s),c=hash(x0,yi+1,s),d=hash(x1,yi+1,s);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
// Noise is worked out on a coarse lattice per tile and read back bilinearly,
// which keeps the whole atlas to a fraction of a second.
function lattice(nx,ny,fn){
  const a=new Float32Array((nx+1)*(ny+1));
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)a[j*(nx+1)+i]=fn(i/nx,j/ny);
  return {a,nx,ny};
}
function tap(L,u,v){
  const x=(u<0?0:u>1?1:u)*L.nx,y=(v<0?0:v>1?1:v)*L.ny;
  let i=x|0,j=y|0;if(i>=L.nx)i=L.nx-1;if(j>=L.ny)j=L.ny-1;
  const fx=x-i,fy=y-j,w=L.nx+1,k=j*w+i,a=L.a;
  return (a[k]*(1-fx)+a[k+1]*fx)*(1-fy)+(a[k+w]*(1-fx)+a[k+w+1]*fx)*fy;
}
const fbm=(x,y,s,p=0)=>.5*noise(x,y,s,p)+.3*noise(2*x,2*y,s+7,2*p)+.2*noise(4*x,4*y,s+13,4*p);

// Atlas layout in 2048 units. Every tile has a 16 unit gutter that repeats
// its edge, so mip levels and bilinear taps never reach a neighbour.
const GUT=16;
const cell=(i,j,y,cw,ch)=>({x:GUT+cw*i,y:y+GUT+ch*j,w:cw-2*GUT,h:ch-2*GUT});
const four=fn=>[0,1,2,3].map(fn);
const shellCell=i=>cell(i,0,1376,512,176),rimCell=i=>cell(i,0,1552,512,64);
// Four paint variants of each colour: clean, two scuffed, one dull.
export const TILES={
  white:{
    base:four(i=>cell(i,0,0,512,512)),
    wall:four(i=>cell(i,0,1024,512,176)),
    shell:[0,1,1,2].map(shellCell),
    rim:[0,0,0,1].map(rimCell),
  },
  red:{
    base:four(i=>cell(i,1,0,512,512)),
    wall:four(i=>cell(i,1,1024,512,176)),
    shell:[3,3,3,3].map(shellCell),
    rim:[2,2,3,3].map(rimCell),
  },
  hot:{x:GUT,y:1616+GUT,w:64,h:64},   // plain white, for the lamp cores
};
// Paint kinds. alb: paint colour; wear: what shows where it is scuffed.
const WHITE=[
  {alb:[.94,.93,.915],wear:[.76,.74,.72],scuff:0,seed:11},
  {alb:[.95,.94,.925],wear:[.80,.785,.77],scuff:.4,seed:23,scratches:7},
  {alb:[.945,.93,.905],wear:[.86,.75,.63],scuff:.32,seed:37,scratches:4,drip:1},
  {alb:[.82,.825,.835],wear:[.69,.69,.71],scuff:.45,seed:41,scratches:9},
];
const RED=[
  {red:1,alb:[.87,.125,.095],wear:[.80,.30,.27],scuff:0,seed:53},
  {red:1,alb:[.91,.19,.105],wear:[.82,.32,.27],scuff:.15,seed:59},
  {red:1,alb:[.85,.12,.095],wear:[.84,.33,.29],scuff:.5,seed:67,scratches:8,chips:1},
  {red:1,alb:[.75,.10,.09],wear:[.52,.09,.08],scuff:.5,seed:71,scratches:5},
];
const SHELL_W=[{alb:[.80,.80,.795],wear:[.60,.59,.58],scuff:.3,seed:83},{alb:[.79,.785,.775],wear:[.58,.55,.52],scuff:.7,seed:89},
  {alb:[.67,.68,.70],wear:[.50,.50,.52],scuff:.6,seed:97}];
const SHELL_R={red:1,alb:[.78,.115,.095],wear:[.55,.10,.09],scuff:.45,seed:101};
function scratches(kind){
  const roll=rng(kind.seed*977+5),list=[];
  for(let i=0;i<(kind.scratches||0);i++){
    const a=2*PI*roll(),r=.15+.75*roll(),x=r*cos(a),y=r*sin(a),d=2*PI*roll(),l=.08+.3*roll();
    list.push([x,y,x+l*cos(d),y+l*sin(d),.003+.004*roll(),.10+.2*roll()]);
  }
  return list;
}
// Base of a drum seen through the mouth. u,v across the tile; the disc
// fills it. Radially symmetric light, so the tile can be turned per drum.
const H1=[.70*cos(-2.25),.70*sin(-2.25),.088],H2=[.69*cos(.9),.69*sin(.9),.036];
const WARM=[.50,.34,.28];
function basePaint(kind){
  const N=lattice(56,56,(u,v)=>fbm(2.6*(2*u-1)+9,2.6*(2*v-1)+9,kind.seed));
  const F=lattice(208,208,(u,v)=>fbm(9*(2*u-1)+40,9*(2*v-1)+40,kind.seed+3));
  const alb=kind.alb,wear=kind.wear,red=!!kind.red;
  // Everything that depends only on the radius, tabulated once.
  const M=512,SHADE=new Float32Array(M),HALO=new Float32Array(M),CORE=new Float32Array(M),FIT=new Float32Array(M),HEAT=new Float32Array(M);
  for(let i=0;i<M;i++){
    const r=i/(M-1);
    SHADE[i]=(.90+.10*(1-r*r))*(1-.17*smooth(.84,1,r));
    HALO[i]=1/(1+(r/.19)**2);CORE[i]=exp(-((r/.075)**2));
    FIT[i]=1-.30*exp(-(((r-.105)/.022)**2));HEAT[i]=max(0,1/(1+(r/.12)**2)-.12);
  }
  // Outside the disc only the gutter colour matters.
  const rim=[0,1,2].map(i=>{const c=alb[i]*SHADE[M-1];return (red?c*(1+.10*HALO[M-1]):c+(1-c)*.62*HALO[M-1])*FIT[M-1];});
  return (u,v,o)=>{
    let x=2*u-1,y=2*v-1,r=Math.sqrt(x*x+y*y);
    if(r>1.06){o[0]=rim[0];o[1]=rim[1];o[2]=rim[2];return;}
    if(r>1){x/=r;y/=r;r=1;}
    const n=tap(N,.5+.5*x,.5+.5*y),f=tap(F,.5+.5*x,.5+.5*y),q=r*(M-1)+.5|0;
    let w=kind.scuff?kind.scuff*smooth(.46,.72,n)*smooth(.2,.62,f):0;
    if(kind.drip)w=max(w,.75*smooth(.30,.0,abs(x-H1[0]-.04*sin(9*y)))*smooth(H1[1]-.02,H1[1]+.5,y)*smooth(1,.5,y)*(.5+.5*f));
    let shade=SHADE[q]*(.965+.07*(n-.5));
    if(kind.chips&&f>.71&&n>.5)shade*=.62;
    const halo=HALO[q],core=CORE[q],fit=FIT[q],warm=HEAT[q];
    for(let i=0;i<3;i++){
      let c=(alb[i]+(wear[i]-alb[i])*w)*shade;
      if(red){c*=1+.10*halo;c+=WARM[i]*warm;c+=(1-c)*.95*core;}
      else{c+=(1-c)*.62*halo;c+=(1-c)*core;}
      o[i]=c*fit;
    }
    // Bung holes: a 2 inch and a 3/4 inch, each in a pressed flange.
    for(let h=0;h<2;h++){
      const H=h?H2:H1,rad=H[2],hx=x-H[0],hy=y-H[1],lim=rad+.07;
      if(hx<lim&&hx>-lim&&hy<lim&&hy>-lim){
        const d=Math.sqrt(hx*hx+hy*hy);
        const hole=smooth(rad+.006,rad-.006,d),flange=exp(-(((d-rad-.02)/.014)**2)),ao=smooth(rad+.07,rad+.02,d);
        for(let i=0;i<3;i++)o[i]=mix(o[i]*(1-.10*ao+.16*flange),.035,hole);
      }
    }
  };
}
// Inside wall. u round the drum, v from the mouth (0) to the base (1).
function wallPaint(kind){
  const N=lattice(96,12,(u,v)=>fbm(8*u,1.1*v+3,kind.seed+19,8));
  const F=lattice(400,40,(u,v)=>fbm(40*u,4*v,kind.seed+29,40));
  const GLOW=[.10,.035,.025];
  return (u,v,o)=>{
    u=clamp(u);v=clamp(v);
    const n=tap(N,u,v),f=tap(F,u,v);
    const w=clamp(kind.scuff*smooth(.48,.74,n)*smooth(.2,.6,f)+(kind.scuff?.3*smooth(.72,.8,f):0));
    let shade=(.66+.34*exp(-2.4*v))*(.95+.10*(n-.5));
    shade*=1-.30*exp(-(1-v)*13);                                  // corner at the base
    shade*=1-.09*bell((u-.5)/.004);                               // weld seam
    shade*=1+.10*smooth(.06,0,v);                                 // bright lip
    const glow=exp(-(1-v)*3.2);
    for(let i=0;i<3;i++){
      let c=mix(kind.alb[i],kind.wear[i],w)*shade;
      if(kind.red)c=c*(1+.34*glow)+GLOW[i]*glow;
      else c+=(1-c)*.34*glow;
      o[i]=c;
    }
  };
}
// Outside shell. u round the drum, v from the front chime (0) to the back.
function shellPaint(kind){
  const N=lattice(72,20,(u,v)=>fbm(6*u,1.8*v+5,kind.seed,6));
  const F=lattice(432,28,(u,v)=>fbm(48*u,3*v,kind.seed+9,48));
  return (u,v,o)=>{
    u=clamp(u);v=clamp(v);
    const n=tap(N,u,v),f=tap(F,u,v);
    const w=clamp(kind.scuff*(smooth(.45,.75,n)*.8+.5*smooth(.62,.8,f)));
    let shade=.93+.14*(n-.5);
    for(let k=0;k<2;k++){const h=k?.665:.335;shade*=1+.30*bell((v-h)/.013)-.32*bell((v-h-.03)/.015)-.16*bell((v-h+.028)/.012);}
    shade*=1+.18*smooth(.035,0,v)-.2*bell((v-.05)/.012)+.12*smooth(.97,1,v);
    for(let i=0;i<3;i++)o[i]=mix(kind.alb[i],kind.wear[i],w)*shade;
  };
}
// Rolled rim. u round the drum, v across the roll from outside to the crest.
function rimPaint(kind,chipped){
  const N=lattice(84,1,(u,v)=>fbm(7*u,1,kind.seed+57,7));
  const F=lattice(480,6,(u,v)=>fbm(60*u,1.5*v,kind.seed+51,60));
  const steel=[.46,.44,.43];
  return (u,v,o)=>{
    u=clamp(u);v=clamp(v);
    const f=tap(F,u,v),n=tap(N,u,v);
    const bare=chipped?smooth(.60,.68,f)*smooth(.35,.6,n):.5*smooth(.74,.8,f);
    const shade=(.84+.26*bell((v-.62)/.42))*(.96+.08*(n-.5));
    for(let i=0;i<3;i++)o[i]=mix(kind.alb[i],steel[i],bare)*shade;
  };
}
// size: 2048, or 1024 for the software renderer.
export function paintAtlas(size=2048){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const g=canvas.getContext('2d'),k=size/2048,o=[0,0,0];
  g.fillStyle='#181818';g.fillRect(0,0,size,size);
  // Each tile is painted with its gutter into its own block of pixels.
  function fill(t,fn){
    const X0=max(0,round((t.x-GUT)*k)),X1=min(size,round((t.x+t.w+GUT)*k));
    const Y0=max(0,round((t.y-GUT)*k)),Y1=min(size,round((t.y+t.h+GUT)*k));
    const w=X1-X0,image=g.createImageData(w,Y1-Y0),d=image.data;
    for(let py=Y0,i=0;py<Y1;py++)for(let px=X0;px<X1;px++,i+=4){
      fn(((px+.5)/k-t.x)/t.w,((py+.5)/k-t.y)/t.h,o);
      const r=o[0],gr=o[1],b=o[2];
      d[i]=r>=1?255:r>0?255*r+.5|0:0;d[i+1]=gr>=1?255:gr>0?255*gr+.5|0:0;d[i+2]=b>=1?255:b>0?255*b+.5|0:0;d[i+3]=255;
    }
    g.putImageData(image,X0,Y0);
  }
  for(let i=0;i<4;i++){
    fill(TILES.white.base[i],basePaint(WHITE[i]));
    fill(TILES.red.base[i],basePaint(RED[i]));
    fill(TILES.white.wall[i],wallPaint(WHITE[i]));
    fill(TILES.red.wall[i],wallPaint(RED[i]));
  }
  [0,1,3].forEach((t,i)=>fill(TILES.white.shell[t],shellPaint(SHELL_W[i])));
  fill(TILES.red.shell[0],shellPaint(SHELL_R));
  fill(TILES.white.rim[0],rimPaint(WHITE[0],false));
  fill(TILES.white.rim[3],rimPaint(WHITE[3],true));
  fill(TILES.red.rim[0],rimPaint(RED[0],false));
  fill(TILES.red.rim[2],rimPaint(RED[2],true));
  fill(TILES.hot,(u,v,c)=>{c[0]=c[1]=c[2]=1;});
  // Scratches through the paint, stroked over the scuffed bases.
  const mark=(tile,kind)=>{
    if(!kind.scratches)return;
    const cx=(tile.x+tile.w/2)*k,cy=(tile.y+tile.h/2)*k,rad=tile.w/2*k,c=kind.wear;
    g.save();g.beginPath();g.arc(cx,cy,rad,0,2*PI);g.clip();g.lineCap='round';
    for(const m of scratches(kind)){
      g.strokeStyle='rgba('+round(255*c[0]*.9)+','+round(255*c[1]*.9)+','+round(255*c[2]*.9)+','+(.35+m[5]).toFixed(3)+')';
      g.lineWidth=max(1,2*m[4]*rad);
      g.beginPath();g.moveTo(cx+m[0]*rad,cy+m[1]*rad);g.lineTo(cx+m[2]*rad,cy+m[3]*rad);g.stroke();
    }
    g.restore();
  };
  for(let i=0;i<4;i++){mark(TILES.white.base[i],WHITE[i]);mark(TILES.red.base[i],RED[i]);}
  return canvas;
}

// The video picture: soft blocks of saturated colour, like a live camera
// feed far out of focus. Top half: the long panorama the strip slides
// across. Bottom half: a second band for the wing screens.
// width: 2048 or 1024. Height is an eighth of it.
export function paintVideo(width=2048){
  const height=width/8,band=height/2,q=4,w=width/q,h=band/q;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const g=canvas.getContext('2d');
  const PALETTE=[
    [.88,.09,.10],[.97,.27,.11],[.90,.14,.52],[.98,.52,.64],[.99,.56,.14],[1,.80,.36],
    [.16,.76,.90],[1,.93,.88],[.11,.06,.08],[.40,.06,.12],[.36,.11,.40],[.74,.06,.30]];
  const WEIGHT=[5,4,4,2,4,2,.7,1,5,4,2,3];
  function shapes(seed,length,count){
    const roll=rng(seed),total=WEIGHT.reduce((a,b)=>a+b,0),list=[];
    for(let i=0;i<count;i++){
      let p=roll()*total,c=0;while(p>WEIGHT[c]){p-=WEIGHT[c];c++;}
      const big=i<count*.35,slant=roll()<.3;
      const a=slant?(.35+.8*roll())*(roll()<.5?-1:1):.12*(roll()-.5);
      list.push({x:roll()*length,y:roll(),hx:big?1+2.6*roll():.25+.9*roll(),hy:big?.35+.6*roll():.12+.4*roll(),
        co:cos(a),si:sin(a),soft:.17+.33*roll(),c:PALETTE[c],k:.55+.45*roll()});
    }
    return list;
  }
  // Each band is painted small and enlarged with smoothing: the picture is
  // meant to be out of focus, and the two bands cannot bleed into each other.
  function paintBand(y0,seed,length,count,base){
    const list=shapes(seed,length,count);
    const small=document.createElement('canvas');small.width=w;small.height=h;
    const sg=small.getContext('2d'),image=sg.createImageData(w,h),d=image.data;
    for(let py=0;py<h;py++)for(let px=0;px<w;px++){
      const x=(px+.5)/w*length,y=(py+.5)/h;
      let r=base[0],gr=base[1],b=base[2];
      for(const s of list){
        const dx=x-s.x,dy=y-s.y;
        if(abs(dx)>s.hx+s.hy+1)continue;
        const lx=dx*s.co+dy*s.si,ly=-dx*s.si+dy*s.co;
        const e=max(abs(lx)-s.hx,abs(ly)-s.hy);
        if(e>s.soft)continue;
        const m=s.k*smooth(s.soft,-s.soft,e);
        r+=(s.c[0]-r)*m;gr+=(s.c[1]-gr)*m;b+=(s.c[2]-b)*m;
      }
      // Screens in daylight: lifted blacks, slight fall-off top and bottom.
      const lift=.035,edge=.92+.08*sin(PI*y),i=4*(py*w+px);
      d[i]=round(255*clamp((lift+r*(1-lift))*edge));d[i+1]=round(255*clamp((lift+gr*(1-lift))*edge));
      d[i+2]=round(255*clamp((lift+b*(1-lift))*edge));d[i+3]=255;
    }
    sg.putImageData(image,0,0);
    g.imageSmoothingEnabled=true;
    g.drawImage(small,0,0,w,h,0,y0,width,band);
  }
  paintBand(0,404,21,74,[.20,.05,.08]);
  paintBand(band,909,17,58,[.16,.05,.10]);
  return canvas;
}
