// Props of the festival backline that are built straight into a batch:
// bass cabinets and head, floor wedges, stands, pedal boards, bottles and
// the other small stage dressing. Centimetres. Every builder takes a frame
// (see backline-kit.js) whose origin is the prop's footprint.
import * as T from 'three';
import {TAU,surface,smooth} from './backline-kit.js';
const {sin,cos,PI,max,min,hypot,atan2}=Math;
// Display-byte colours shared by the props.
export const C={
  black:[40,40,44],coal:[30,30,34],soot:[17,17,20],rubber:[24,23,25],
  steel:[78,82,90],nickel:[150,155,165],chrome:[196,200,208],alu:[168,172,178],
  white:[292,290,280],paper:[300,298,288],tape:[262,260,246],
};

// Convex profile [z,y] extruded across X. cols[i] colours the side that
// runs from point i to point i+1, cap colours both ends.
export function prism(f,profile,w,cols,cap,metal=0,px=0,py=0,pz=0){
  const pos=[],colour=[],idx=[],n=profile.length;
  let cz=0,cy=0;for(const [z,y] of profile){cz+=z/n;cy+=y/n;}
  const quad=(a,b,c,d,col)=>{
    const base=pos.length/3;pos.push(...a,...b,...c,...d);
    for(let k=0;k<4;k++)colour.push(col);
    // Keep the winding outward so the baked light falls on the right side.
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];
    const out=nx*(a[0]+c[0])/2+ny*((a[1]+c[1])/2-cy)+nz*((a[2]+c[2])/2-cz);
    if(out>=0)idx.push(base,base+1,base+2,base,base+2,base+3);
    else idx.push(base,base+2,base+1,base,base+3,base+2);
  };
  for(let i=0;i<n;i++){
    const [z0,y0]=profile[i],[z1,y1]=profile[(i+1)%n];
    quad([-w/2,y0,z0],[w/2,y0,z0],[w/2,y1,z1],[-w/2,y1,z1],cols[i]);
  }
  for(const s of [-1,1]){
    const base=pos.length/3;
    for(const [z,y] of profile){pos.push(s*w/2,y,z);colour.push(cap);}
    for(let i=1;i<n-1;i++){
      const [z0,y0]=profile[0],[z1,y1]=profile[i],[z2,y2]=profile[i+1];
      const nx=(y1-y0)*(z2-z0)-(z1-z0)*(y2-y0);
      if(nx*s>0)idx.push(base,base+i,base+i+1);else idx.push(base,base+i+1,base+i);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(idx);g.computeVertexNormals();
  f.geo(g,px,py,pz,(x,y,z,i)=>colour[i],metal);
}

// Perforated steel grille of a bass cabinet with four cones behind it.
export function grilleMap(software){
  const W=76,H=56;
  return surface(W,H,software?6:12,(g,fill,dice)=>{
    fill('#383b41',-W/2,-H/2,W,H);
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const x=sx*18.6,y=sy*13.7,cone=g.createRadialGradient(x+1,y+1,.5,x,y,13.2);
      for(const [a,c] of [[0,'#3f4248'],[.26,'#3c3f45'],[.3,'#26282c'],[.8,'#2b2d31'],[.86,'#3e4147'],[.93,'#33363b'],[1,'#383b41']])cone.addColorStop(a,c);
      g.fillStyle=cone;g.beginPath();g.arc(x,y,13.2,0,TAU);g.fill();
    }
    // A fast renderer without mip filtering gets scattered specks, not a
    // regular hole pattern that would shimmer.
    if(software){
      for(let i=0;i<9000;i++)fill(i%3?'#08090b3c':'#c9ccd41a',W*dice()-W/2,H*dice()-H/2,.3,.3);
      fill('#0a0b0d40',-W/2,-H/2,W,H);
    }else{
      g.fillStyle='#090a0cd0';
      const pitch=.92,row=pitch*.866;
      for(let j=0;j*row<H;j++)for(let i=0;i*pitch<W+pitch;i++){
        g.beginPath();g.arc(i*pitch-W/2+(j%2?pitch/2:0),j*row-H/2+.3,.29,0,TAU);g.fill();
      }
    }
    const sheen=g.createLinearGradient(-W/2,H/2,W/2,-H/2);
    sheen.addColorStop(0,'#ffffff30');sheen.addColorStop(.4,'#ffffff0a');sheen.addColorStop(1,'#00000038');
    fill(sheen,-W/2,-H/2,W,H);
    const band=g.createLinearGradient(0,H/2,0,-H/2);
    for(const [a,c] of [[0,'#000000a8'],[.05,'#00000000'],[.93,'#00000000'],[1,'#00000090']])band.addColorStop(a,c);
    fill(band,-W/2,-H/2,W,H);
    g.strokeStyle='#6e727a';g.lineWidth=.8;g.strokeRect(-W/2+.4,-H/2+.4,W-.8,H-.8);
    g.strokeStyle='#0c0d0f';g.lineWidth=.35;g.strokeRect(-W/2+1,-H/2+1,W-2,H-2);
    // Plain maker's bar, no lettering.
    fill('#9da1a8',-5,-H/2+2.2,10,1.5);fill('#d7d9dd',-5,-H/2+3.2,10,.35);
  },5521);
}

// One large bass cabinet, 82 wide, 62 tall, 44 deep, grille toward +Z.
// faces is the textured batch frame for the grille.
export function bassCabinet(f,faces,x,y,handles=0){
  const w=81.2,h=61.2,d=44;
  // The baffle is recessed so the grille never fights it for depth.
  const g=new T.BoxGeometry(w,h,d,3,3,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),ix=Math.abs(X)<w*.4,iy=Math.abs(Y)<h*.4;
    p.setXYZ(i,ix?Math.sign(X)*(w/2-2.6):X,iy?Math.sign(Y)*(h/2-2.6):Y,ix&&iy&&Z>0?Z-3:Z);
  }
  g.computeVertexNormals();
  f.geo(g,x,y+h/2+.4,0,C.black);
  faces.geo(new T.PlaneGeometry(w-5.2,h-5.2),x,y+h/2+.4,d/2-1.6,[330,330,336]);
  for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){
    f.box(x+sx*(w/2-2.3),y+h/2+.4+sy*(h/2-2.3),sz*(d/2-2.3),5.2,5.2,5.2,C.coal,.12);
  }
  for(const s of [-1,1])if(handles===s||handles===2){
    f.box(x+s*(w/2+.1),y+h*.62,0,.5,13,24,C.soot);
    f.box(x+s*(w/2+.5),y+h*.62,0,.6,2.2,19,C.steel,.4);
  }
}
// Bass head: black sleeve, dark brushed panel, a row of knobs and a lamp.
export function bassHead(f,x,y,dice){
  const w=62,h=19,d=34;
  f.box(x,y+h/2+1,0,w,h,d,C.black);
  for(const s of [-1,1]){
    f.box(x+s*(w/2-4),y+.5,0,5,1,d-6,C.rubber);
    for(const t of [-1,1])f.box(x+s*(w/2-1.4),y+1+h/2+t*(h/2-1.4),d/2-1.3,3.4,3.4,3.4,C.steel,.5);
  }
  f.box(x,y+h/2+1,d/2+.2,w-7,h-7,.8,[62,66,74],.35);
  f.box(x,y+h/2+1+(h-7)/2-.5,d/2+.9,w-7,.5,.9,C.nickel,.6);
  for(let i=0;i<7;i++){
    const kx=x-w/2+12+i*5.6;
    f.dial(kx,y+h/2+.6,d/2+1.4,1.75,1.8,C.soot,.1,10);
    f.dial(kx,y+h/2+.6,d/2+2.4,1.3,.3,C.nickel,.6,10);
    const a=(dice()-.5)*4;
    f.geo(new T.BoxGeometry(.3,1.2,.2).rotateZ(-a),kx+.7*sin(a),y+h/2+.6+.7*cos(a),d/2+2.6,C.white);
  }
  f.dial(x-w/2+6.5,y+h/2+.6,d/2+1,1.1,1,C.nickel,.6,8);
  f.dial(x-w/2+6.5,y+h/2+.6,d/2+1.6,.6,.4,C.soot);
  f.box(x+w/2-6.5,y+h/2+.6,d/2+1,2.6,4,1,C.soot);
  f.box(x+w/2-6.5,y+h/2+1.2,d/2+1.6,1.8,1.6,.5,[210,40,20]);
  // Lit pilot jewel.
  f.dial(x+w/2-11.5,y+h/2+.6,d/2+1,1.3,.8,C.nickel,.6,10);
  f.ball(x+w/2-11.5,y+h/2+.6,d/2+1.4,.95,[70,170,255],-1,8);
  f.ball(x+w/2-11.7,y+h/2+.8,d/2+1.95,.4,[215,240,255],-1,6);
  // Strap handle on top.
  f.box(x,y+h+1.5,0,22,1,3.2,C.soot);
  for(const s of [-1,1])f.box(x+s*11.5,y+h+1.3,0,2.4,.9,4,C.nickel,.5);
}
// Rack case with its front lid off: dark panels and a few lit dots.
export function rackCase(f,x,y,dice,w=54,h=30,d=46){
  f.box(x,y+h/2+1,-1,w,h,d-2,C.black);
  for(const s of [-1,1]){
    f.box(x+s*(w/2-5),y+.5,0,6,1,d-8,C.rubber);
    f.box(x+s*(w/2-.7),y+1+h/2,d/2-1,1.4,h,2.2,C.alu,.5);
    f.box(x,y+1+h/2+s*(h/2-.7),d/2-1,w,1.4,2.2,C.alu,.5);
    f.box(x+s*(w/2+.2),y+1+h*.55,0,.6,9,16,C.steel,.4);
  }
  const rows=4,u=(h-3.4)/rows;
  for(let i=0;i<rows;i++){
    const cy=y+2.7+u*(i+.5);
    f.box(x,cy,d/2-1.5,w-3.2,u-.5,1,i%2?[66,69,76]:[42,43,48],.2);
    for(let k=0;k<5;k++)f.box(x-w/2+8+k*3.2,cy,d/2-.8,.9,.9,.6,dice()<.5?[70,255,110]:[255,150,40],-1);
    f.dial(x+w/2-8,cy,d/2-.6,1.3,1.2,C.soot,.1,8);
  }
}

// Floor monitor. The grille faces local +Z and up, toward the player.
export function wedge(f){
  const w=62,profile=[[24,0],[24,9],[5,36],[-7,36],[-24,15],[-24,0]];
  const body=C.black,grille=[84,88,97];
  prism(f,profile,w,[body,grille,body,body,body,C.soot],body,.06,0,.8,0);
  // Frame round the grille, raised just enough to shade it.
  const dz=5-24,dy=36-9,len=hypot(dz,dy),tilt=atan2(-dz,dy);
  const on=(u,v,lift,g,c,m=0)=>{
    // u across, v up the slope from the lip, lift off the grille plane.
    const nz=dy/len,ny=-dz/len;
    f.geo(g.rotateX(-tilt),u,.8+9+dy*v+ny*lift,24+dz*v+nz*lift,c,m);
  };
  for(const s of [-1,1])on(s*(w/2-1.4),.5,.5,new T.BoxGeometry(2.8,len,1.2),body);
  on(0,.035,.5,new T.BoxGeometry(w,2.4,1.2),body);
  on(0,.965,.5,new T.BoxGeometry(w,2.4,1.2),body);
  on(0,.5,.35,new T.BoxGeometry(1.2,len-4,.5),[52,54,60]);
  on(-w/2+9,.1,.9,new T.BoxGeometry(7,1.3,.4),C.nickel,.4);
  for(const s of [-1,1]){
    f.box(s*(w/2-6),.4,14,8,.8,6,C.rubber);f.box(s*(w/2-6),.4,-17,8,.8,6,C.rubber);
    f.box(s*(w/2+.15),17,-4,.5,5,15,C.soot);
    f.box(s*(w/2+.5),17,-4,.5,1.6,12,C.steel,.35);
  }
  // Connector plate on the audience side.
  f.geo(new T.BoxGeometry(14,7,.6).rotateX(-.2),0,8.5,-24.2,C.soot);
  for(const s of [-1,1])f.dial(s*3.4,8.5,-24.7,1.3,.6,C.nickel,.5,8);
}

// Tripod stand with an optional boom. reach is the offset of the mic from
// the top of the upright. aim is the direction the mic points (it is the
// direction from the handle to the basket). kind: vocal, pencil, kick or none.
export function micStand(f,{h=105,reach=null,legs=30,phase=0,kind='vocal',aim=[0,-.2,-1],round=false}={}){
  const dark=[44,45,50],bright=C.nickel;
  if(round){
    f.cyl(0,.9,0,12.5,1.8,dark,.25,20,13.2);
    f.cyl(0,3,0,2.2,3,dark,.3,10,4.5);
  }else{
    for(let i=0;i<3;i++){
      const a=phase+TAU*i/3,X=legs*sin(a),Z=legs*cos(a);
      f.bar([0,min(15,h*.3),0],[X,1.4,Z],.95,dark,.45,5);
      f.cyl(X,.8,Z,1.5,1.6,C.rubber,0,6);
    }
    f.cyl(0,min(15,h*.3),0,2.1,5,dark,.3,8);
  }
  f.bar([0,3,0],[0,h*.62,0],1.15,dark,.5,6);
  f.bar([0,h*.6,0],[0,h,0],.8,bright,.8,6);
  f.cyl(0,h*.62,0,1.8,5.5,dark,.3,8);
  let tip=[0,h,0];
  if(reach){
    tip=[reach[0],h+reach[1],reach[2]];
    const tail=[-.28*reach[0],h-.28*reach[1],-.28*reach[2]];
    f.bar(tail,tip,.7,bright,.8,6);
    f.cyl(0,h,0,2.2,3.4,dark,.3,8);
    f.geo(new T.BoxGeometry(1.2,3,5),2.6,h,0,dark,.3);
    const k=1.22;
    f.bar(tail,[tail[0]*k,h+(tail[1]-h)*k,tail[2]*k],1.5,C.rubber,.1,6);
  }
  if(kind==='none')return tip;
  const n=hypot(...aim),d=aim.map(v=>v/n),along=t=>tip.map((v,i)=>v+d[i]*t);
  if(kind==='vocal'){
    f.bar(along(-9),along(-3),1.9,C.rubber,.1,6);                // clip
    f.bar(along(-11),along(4.5),1.25,[52,53,58],.35,8,1.75);
    f.bar(along(-13),along(-11),.9,C.soot,.1,6);
    f.geo(new T.SphereGeometry(2.7,10,6).scale(1,1,1),...along(6.2),[112,114,120],.45);
    f.bar(along(4.2),along(5),2.5,C.nickel,.7,10);
  }else if(kind==='pencil'){
    f.bar(along(-9),along(4),1.05,[60,62,68],.5,6);
    f.bar(along(4),along(6),1.15,C.nickel,.7,6);
    f.bar(along(-5),along(-2),1.7,C.rubber,.1,6);
  }else if(kind==='kick'){
    f.bar(along(-8),along(4),2.2,[38,39,44],.3,8,2.9);
    f.geo(new T.SphereGeometry(3,8,6),...along(5.2),[92,94,100],.4);
    f.bar(along(-11),along(-8),1.4,C.soot,.1,6);
  }
  return tip;
}

// Half-litre water bottle. full tints the water, cap picks the cap colour.
export function bottle(f,x,y,z,s=1,full=true,blue=true){
  f=f.child(0,y,0,0).small(3);y=0;
  const profile=[[0,0],[3,0],[3.25,.7],[3.25,5],[3.3,5.1],[3.3,10],[3.25,10.1],[3.25,12.6],[3.05,14],[1.45,17.6],[1.45,19],[1.7,19.05],[1.7,20.7],[0,20.7]];
  const water=full?[206,230,248]:[236,244,250],label=blue?[250,262,280]:[276,276,268],cap=blue?[64,128,214]:[270,272,276];
  f.lathe(x,y,z,profile.map(([r,h])=>[r*s,h*s]),8,(px,py)=>{
    const h=py/s;
    return h>18.9?cap:h>5.05&&h<10.05?label:h>12&&!full?[246,250,254]:water;
  },.22);
}
// Folded towel with a soft rumpled top.
export function towel(f,x,y,z,w=34,d=22,yaw=0,c=C.white){
  f=f.child(0,y,0,0).small(2);y=0;
  const g=new T.BoxGeometry(w,4.6,d,8,2,5),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);
    const edge=smooth(0,.25,1-max(Math.abs(X)/(w/2),Math.abs(Z)/(d/2)));
    if(Y>0)p.setY(i,Y*(.55+.45*edge)+.7*sin(X*.42+Z*.3)*edge+.4*sin(Z*.9));
    else if(Y===0)p.setXYZ(i,X*1.02,Y+.3*sin(X*1.3),Z*1.02);
  }
  g.rotateY(yaw);g.computeVertexNormals();
  f.geo(g,x,y+2.3,z,(X,Y)=>Y>.5?c:Y>-1?[c[0]-26,c[1]-26,c[2]-24]:c);
}

// Effects pedal: painted box, knobs, footswitch and a lit dot.
export function pedal(f,x,y,z,w,d,h,c,dice,yaw=0){
  const q=f.child(x,y,z,yaw).small(2);
  q.geo(new T.BoxGeometry(w,h,d),0,h/2,0,c,.18);
  q.box(0,h+.2,-d*.02,w*.82,.6,d*.5,[c[0]*.55,c[1]*.55,c[2]*.55]);
  const n=w>9?3:2;
  for(let i=0;i<n;i++){
    const kx=(i-(n-1)/2)*w*.28;
    q.cyl(kx,h+.8,d*.3,.85,1.5,dice()<.3?C.white:C.soot,.15,8);
  }
  q.cyl(0,h+.6,-d*.3,1.05,1.2,C.chrome,.8,8);
  q.cyl(0,h+.2,-d*.3,1.6,.4,C.nickel,.6,8);
  q.box(0,h+.6,0,.9,.6,.9,dice()<.6?[255,60,40]:[70,255,120],-1);
  for(const s of [-1,1])q.geo(new T.CylinderGeometry(.75,.75,1.4,6).rotateZ(PI/2),s*(w/2+.6),h*.55,d*.22,C.nickel,.6);
}
// Wah or volume rocker: longer black body with a tilted treadle.
export function rocker(f,x,y,z,dice,yaw=0,c=C.soot){
  const q=f.child(x,y,z,yaw).small(2);
  q.box(0,2.2,0,9.5,4.4,24,c,.15);
  q.geo(new T.BoxGeometry(8.6,1.4,22).rotateX(-.16),0,5.6,-.5,[36,36,40],.25);
  q.geo(new T.BoxGeometry(7.4,.3,19).rotateX(-.16),0,6.45,-.6,C.rubber);
  q.box(0,1,12.3,9.9,2,.6,C.nickel,.5);
}
// Pedal board: a low raked tray carrying rows of pedals, patch leads and a
// power brick. picks is a list of [u,v,w,d,h,colour,kind]. u,v are tray
// coordinates in cm from the centre, v toward the audience (the high edge).
export function pedalBoard(f,w,d,picks,dice,software){
  f=f.small(6);
  const rise=7,low=2.2,tilt=atan2(rise-low,d),len=hypot(d,rise-low);
  // Tray and its side cheeks.
  prism(f,[[-d/2,0],[-d/2,low],[d/2,rise],[d/2,0]],w,[C.black,[52,53,58],C.black,C.soot],C.black,.08);
  f.geo(new T.BoxGeometry(w+1.6,.8,1.4).rotateX(-tilt),0,low+.35,-d/2-.2,C.alu,.5);
  f.geo(new T.BoxGeometry(w+1.6,.8,1.4).rotateX(-tilt),0,rise+.35,d/2+.2,C.alu,.5);
  for(const s of [-1,1])f.geo(new T.BoxGeometry(1,.8,len).rotateX(-tilt),s*(w/2+.3),(low+rise)/2+.35,0,C.alu,.5);
  // Everything on the tray is placed in a frame that follows its rake.
  const t=f.child(0,(low+rise)/2+.25,0,0).tilt(tilt).small(2);
  for(const [u,v,pw,pd,ph,c,kind] of picks){
    if(kind==='rocker')rocker(t,u,0,v,dice,(dice()-.5)*.08);
    else if(kind==='brick'){
      t.box(u,ph/2,v,pw,ph,pd,c,.15);
      for(let i=0;i<4;i++)t.box(u-pw/2+2+i*(pw-4)/3,ph+.3,v,.7,.6,.7,[80,255,120],-1);
    }else pedal(t,u,0,v,pw,pd,ph,c,dice,(dice()-.5)*.1);
  }
  // Patch leads hop between neighbours along the high edge.
  const row=picks.filter(p=>p[6]!=='brick').sort((a,b)=>a[0]-b[0]);
  for(let i=1;i<row.length;i++){
    const a=row[i-1],b=row[i];
    if(Math.abs(a[1]-b[1])>6)continue;
    const ax=a[0]+a[2]/2+.6,bx=b[0]-b[2]/2-.6,v=(a[1]+b[1])/2+a[3]*.22,y=2.2;
    if(bx-ax<1||bx-ax>14)continue;
    t.tube([[ax,y,v],[ax+.8,y+.4,v+2.5],[(ax+bx)/2,y+.2,v+4.2],[bx-.8,y+.4,v+2.5],[bx,y,v]],.42,i%2?[30,30,34]:[60,90,170],.1,software?4:5,8);
  }
}
// Loose coil of cable lying on the floor.
export function coil(f,x,z,r,turns,c,dice,software){
  const pts=[],n=turns*(software?9:12);
  for(let i=0;i<=n;i++){
    const a=TAU*i/(software?9:12),rr=r*(1+.06*sin(a*3.3+i*.4))-i*.02;
    pts.push([x+rr*cos(a)+(i/n)*2.5,.5+.9*(i/n)*turns*.5+.2*sin(i*1.7),z+rr*sin(a)]);
  }
  f.tube(pts,.5,c,.08,software?4:5,n);
}
// Flight case with aluminium edging and butterfly latches.
export function roadCase(f,w,h,d,c=[34,36,40],wheels=true){
  const y0=wheels?9:1,pale=c[0]>120;
  f.box(0,y0+h/2,0,w,h,d,c,.05);
  // A pale case shows its recessed dishes for latches and handle.
  if(pale)for(const s of [-1,1]){
    f.box(s*w*.3,y0+h*.72,d/2+.3,11,12,.6,[70,72,78],.1);
    f.box(0,y0+h*.4,s*(d/2+.3),20,11,.6,[70,72,78],.1);
  }
  for(const s of [-1,1])for(const t of [-1,1]){
    f.box(s*w/2,y0+h/2,t*d/2,1.8,h+.6,1.8,C.alu,.5);
    f.box(0,y0+h/2+s*h/2,t*d/2,w+.6,1.8,1.8,C.alu,.5);
    f.box(s*w/2,y0+h/2+t*h/2,0,1.8,1.8,d+.6,C.alu,.5);
    for(const u of [-1,1])f.ball(s*(w/2-.4),y0+h/2+u*(h/2-.4),t*(d/2-.4),3.2,C.nickel,.6,6);
    if(wheels){
      f.cyl(s*(w/2-9),5.5,t*(d/2-9),1.6,7,C.steel,.4,6);
      f.geo(new T.CylinderGeometry(4,4,3,10).rotateZ(PI/2),s*(w/2-9),4,t*(d/2-9)+1.5,C.rubber);
    }
  }
  // Lid seam, latches and a recessed handle on the long side.
  f.box(0,y0+h*.72,d/2+.2,w-2,.8,1,C.alu,.5);f.box(0,y0+h*.72,-d/2-.2,w-2,.8,1,C.alu,.5);
  for(const s of [-1,1]){
    f.box(s*w*.3,y0+h*.72,d/2+.7,7,9,1.2,C.steel,.4);
    f.box(s*w*.3,y0+h*.72,d/2+1.5,3.6,5,1,C.nickel,.7);
    f.box(s*(w/2+.2),y0+h*.42,0,.6,10,18,C.steel,.4);
    f.box(s*(w/2+.6),y0+h*.42,0,.5,2,13,C.soot);
  }
}
// Guitar stand: tubular A-frame with a neck yoke.
export function guitarStand(f){
  const t=[40,41,46];
  for(const s of [-1,1]){
    f.bar([0,34,-4],[s*20,1.2,10],1,t,.4,5);
    f.cyl(s*20,.7,10,1.5,1.4,C.rubber,0,6);
    f.bar([s*7,22,2],[s*7,20,12],1.1,C.rubber,.1,5);
    f.bar([s*4.5,98,-12.5],[s*4.5,98,-7],1,C.rubber,.1,5);
  }
  f.bar([0,34,-4],[0,1.2,-22],1,t,.4,5);
  f.cyl(0,.7,-22,1.5,1.4,C.rubber,0,6);
  f.bar([-7,22,2],[7,22,2],1,t,.4,5);
  f.bar([0,22,2],[0,34,-4],1,t,.4,5);
  f.bar([0,34,-4],[0,98,-12.5],1,t,.4,5);
  f.bar([-4.5,98,-12.5],[4.5,98,-12.5],1,t,.4,5);
}
// A plain solid-body guitar resting in the stand: flat silhouette pieces,
// sunburst body, pale guard, maple neck. No decal.
export function standGuitar(f,software,finish=null){
  const q=f.child(0,21.5,6.5,0,false).tilt(.22);    // top leans back against the yoke
  const body=[[0,0],[9,.6],[15.5,4],[17.4,10],[16,16.5],[12.6,22],[12.2,27],[14.4,31],[15,36],[13,40.5],[8.4,41.6],[6.2,37],[4,35.4],[-4,35.4],[-6.4,39],[-9.8,44.5],[-13.6,45.6],[-15.2,41],[-13.2,33],[-12.4,27],[-13.4,21],[-16.6,15],[-17.6,9],[-15,3.4],[-8.6,.5]];
  const shape=new T.Shape(body.map(([x,y])=>new T.Vector2(x,y)));
  const g=new T.ExtrudeGeometry(shape,{depth:4,bevelEnabled:true,bevelThickness:.7,bevelSize:.7,bevelSegments:1,curveSegments:1});
  q.geo(g,0,0,-2,(x,y,z)=>{
    const r=hypot(x/17,(y-20)/23),k=smooth(.55,1.02,r);
    if(finish)return z>3?finish.top:finish.side;
    return z>3?[214-170*k,120-96*k,34-18*k]:[40,24,16];
  },.3);
  const guard=new T.Shape([[-9,9],[9.5,7],[12.5,13],[10,22],[9.4,29],[11,33.5],[4,34.4],[-4,34.4],[-9.6,30],[-9.2,22],[-11.4,15]].map(([x,y])=>new T.Vector2(x,y)));
  q.geo(new T.ExtrudeGeometry(guard,{depth:.5,bevelEnabled:false,curveSegments:1}),0,0,2.9,finish?.guard||[214,222,205]);
  for(const y of [14.5,21.5,28.5])q.box(0,y,3.7,7.4,1.9,.7,[232,226,205]);
  q.box(0,9.6,3.8,7.6,3.4,1.1,C.nickel,.7);
  for(const [x,y] of [[8.2,10],[9.6,14],[8,17.6]])q.dial(x,y,4,1.1,1.2,[232,226,205],0,8);
  // Neck, fingerboard and peghead.
  q.box(0,35.4+23.5,1.4,5,47,2.2,[206,160,96],.2);
  q.box(0,35.4+23.5,2.9,5,47,.9,[58,36,26]);
  if(!software)for(let i=0;i<8;i++)q.box(0,38+i*5.4,3.4,5,.25,.5,C.nickel,.6);
  const head=new T.Shape([[-2.6,0],[2.6,0],[3.2,3],[2.8,14],[.8,17.6],[-2.4,17],[-4.4,13.4],[-3.4,3.5]].map(([x,y])=>new T.Vector2(x,y)));
  q.geo(new T.ExtrudeGeometry(head,{depth:1.4,bevelEnabled:false,curveSegments:1}),0,82.4,.4,[214,170,104],.2);
  for(let i=0;i<6;i++)q.dial(-2.2,85+i*2.2,2,.55,1,C.nickel,.7,6);
  // Strap button and strings as one pale band.
  q.box(0,47,4.5,3.4,70,.12,[176,178,182],.5);
}
// Sheets of paper and tape marks: [x,z,yaw,w,d,colour].
export function flats(f,items){
  for(const [x,z,yaw,w,d,c] of items){
    f.geo(new T.PlaneGeometry(w,d).rotateX(-PI/2).rotateY(yaw),x,.7,z,c,0,{lit:(n,p,col,out)=>{out[0]=col[0]*.78;out[1]=col[1]*.78;out[2]=col[2]*.8;}});
  }
}
// Salt-and-pepper grille cloth for a 4x12 guitar cabinet, 72 x 64 cm: a
// silver-grey basket weave with the four cones showing faintly through it.
// Drawn at the size of the cloth it replaces, so it fills the same slot.
export function ampCloth(software){
  const W=72,H=64;
  return surface(W,H,software?7:16,(g,fill,dice)=>{
    fill('#8b8982',-W/2,-H/2,W,H);
    for(const x of [-16,16])for(const y of [-16,16]){
      const cone=g.createRadialGradient(x,y,.5,x,y,15.8);
      for(const [a,c] of [[0,'#8f8d86'],[.22,'#807e78'],[.30,'#5d5c58'],[.36,'#6f6d68'],[.73,'#64625e'],[.8,'#7a7872'],[.87,'#63615d'],[.94,'#8a8881'],[1,'#8b8982']])cone.addColorStop(a,c);
      g.fillStyle=cone;g.beginPath();g.arc(x,y,15.8,0,TAU);g.fill();
    }
    if(software){
      // No mip filtering on the fast renderer: scattered threads, no grid.
      for(let i=0;i<64000;i++)fill(i%2?'#f1eee444':'#1716165c',W*dice()-W/2,H*dice()-H/2,.2,.15+.14*dice());
    }else{
      const step=.3,nx=Math.ceil(W/step),ny=Math.ceil(H/step);
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const pale=(i+j)%2===0,v=dice();
        g.fillStyle=pale?(v<.2?'#fffdf4b4':'#ece9de8c'):(v<.25?'#0b0b0cc0':'#1d1c1ca0');
        g.fillRect(i*step-W/2+(pale?.02:.05),j*step-H/2+(pale?.05:.02),pale?.26:.2,pale?.2:.26);
      }
      // Slack threads and a little wear toward the edges.
      for(let i=0;i<90;i++){
        const x=(dice()<.5?-1:1)*(10+25*Math.sqrt(dice())),y=H*dice()-H/2;
        for(let k=0;k<6;k++)fill(dice()<.5?'#ffffff40':'#00000038',x+.6*dice(),y+.8*dice(),.05+dice()*.14,.05+dice()*.2);
      }
    }
    // Daylight falls from above the front edge of the roof.
    const wash=g.createLinearGradient(0,H/2,0,-H/2);
    wash.addColorStop(0,'#ffffff24');wash.addColorStop(.45,'#ffffff08');wash.addColorStop(1,'#00000030');
    fill(wash,-W/2,-H/2,W,H);
    const band=g.createLinearGradient(0,H/2,0,-H/2);
    for(const [a,c] of [[0,'#000000a0'],[.035,'#00000000'],[.95,'#00000000'],[1,'#00000090']])band.addColorStop(a,c);
    fill(band,-W/2,-H/2,W,H);
    const side=g.createLinearGradient(-W/2,0,W/2,0);
    for(const [a,c] of [[0,'#00000090'],[.03,'#00000000'],[.97,'#00000000'],[1,'#00000090']])side.addColorStop(a,c);
    fill(side,-W/2,-H/2,W,H);
    // Contact shadow of the raised plain bar, and a small blank plate.
    g.fillStyle='#00000066';g.beginPath();g.roundRect(-22.5-5.9+.25,25.2-.72-.5,11.8,1.44,.72);g.fill();
    fill('#2a2927',26.4,-30.1,7.4,2.1);fill('#d8d5cb',26.7,-29.8,6.8,1.5);fill('#8f8d86',28,-29.25,4.2,.4);
  },811);
}
// Tall wardrobe-style work box standing open toward +Z: pale laminate,
// aluminium edging, a column of drawers and a lit shelf at the top.
export function workBox(f,w=76,h=168,d=58){
  const pale=[262,264,268],y0=10;
  f.box(0,y0+h/2,-2,w,h,d-4,pale,.05);
  for(const s of [-1,1]){
    f.box(s*w/2,y0+h/2,d/2-2,2,h+.6,2,C.alu,.5);
    f.box(0,y0+h/2+s*h/2,d/2-2,w+.6,2,2,C.alu,.5);
    f.box(s*w/2,y0+h/2,-d/2,2,h+.6,2,C.alu,.5);
    f.box(s*w/2,y0+h,-2,2,2,d-4,C.alu,.5);
    for(const t of [-1,1]){
      f.cyl(s*(w/2-9),6,t*(d/2-11),1.6,8,C.steel,.4,6);
      f.geo(new T.CylinderGeometry(4.6,4.6,3.4,10).rotateZ(PI/2),s*(w/2-9),4.6,t*(d/2-11)+1.5,C.rubber);
    }
    f.box(s*(w/2+.4),y0+h*.5,-2,.8,12,20,[70,72,78],.1);
  }
  // Drawers below, an open shelf with a lamp and odds and ends above.
  const rows=5,u=(h*.62-4)/rows;
  for(let i=0;i<rows;i++){
    const cy=y0+3+u*(i+.5);
    f.box(0,cy,d/2-3.4,w-5,u-1.2,1.2,i%2?[236,238,242]:[214,217,222],.08);
    f.box(0,cy+u*.18,d/2-2.6,22,1.6,1.4,C.alu,.5);
  }
  const sy=y0+h*.62+2,sh=h*.38-5;
  f.box(0,sy+sh/2,d/2-9,w-5,sh,1,[120,124,132],.05);              // shadowed back of the shelf
  f.box(0,sy+.6,d/2-4,w-5,1.2,9,[230,232,236],.08);
  f.box(0,sy+sh-2,d/2-4.4,w-9,2.2,3,[255,236,190],-1);            // strip lamp under the lid
  f.box(-18,sy+7,d/2-4,14,11,7,[214,96,40],.1);                    // orange parts box
  f.box(2,sy+5,d/2-4,12,7,7,[60,120,190],.1);
  f.box(20,sy+9,d/2-4,10,15,7,[236,214,90],.1);
}
// Open cable trunk: a low pale case with its lid leaning back and coils of
// coloured cable inside.
export function cableTrunk(f,software,w=104,h=46,d=54){
  const pale=[250,252,255],y0=9,n=software?10:14;
  roadCase(f,w,h,d,pale,true);
  f.box(0,y0+h+.4,0,w-6,.8,d-6,[40,41,46]);                          // the dark inside
  const lid=f.child(0,y0+h+1,-d/2-2,0,false).tilt(1.75);         // open, leaning back past upright
  lid.box(0,0,d/2,w,7,d,pale,.05);
  lid.box(0,3.8,d/2,w-8,.6,d-8,[60,62,68]);                         // foam lining
  for(const s of [-1,1])lid.box(s*w/2,0,d/2,1.8,7.6,d+.6,C.alu,.5);
  lid.box(0,0,d,w+.6,7.6,1.8,C.alu,.5);
  for(const [x,z,r,c] of [[-30,2,15,[236,120,30]],[2,-3,16,[60,110,200]],[32,3,14,[236,120,30]],[-12,6,11,[240,220,60]]]){
    f.geo(new T.TorusGeometry(r,3.2,5,n).rotateX(PI/2),x,y0+h+3,z,c,.05);
  }
}
