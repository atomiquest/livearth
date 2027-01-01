// Everything that frames the open-air festival stage: the roof and its
// lighting trusses, the flood row, hanging lanterns, PA towers with line
// arrays and lamp strings, side screens, the deck fascia, thrust, crowd
// barrier and the audience. World centimetres, already in place (see
// stage-spec.js): upstage is -Z, the audience is at +Z, audience-right is +X.
// All of it is static merged geometry with daylight baked into vertex
// colours, so it looks the same in WebGL and in the CPU renderer.
import * as T from 'three';
import {STAGE,WALL} from './stage-spec.js';
import {createBatch,rng,smooth,clamp} from './rig-batch.js';
import {makeCrowd,crowdCarpet} from './rig-crowd.js';
const {sin,cos,PI,min,max,hypot,round,abs,exp,floor}=Math;
const norm=v=>{const l=hypot(...v)||1;return v.map(q=>q/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];

// Heights above the deck (cm) of the main levels of the rig.
export const RIG={
  opening:1300,          // underside of the front truss: top of the stage opening
  floods:1470,           // centre line of the flood row
  roof:1560,             // black underside of the canopy
  canopyTop:1770,        // highest point of the pale canopy
  roofHalf:1345,         // half width of the roof
  barrierZ:STAGE.frontZ+300,   // crowd barrier line
  barrierHeight:122,
  crowdEndZ:STAGE.frontZ+2800, // last row of modelled people
  crowdHalf:2400,        // half width of the audience field
};

// Soft sprites for lamp halation: white, warm and a downward beam, one atlas.
function glowAtlas(){
  const N=128,c=document.createElement('canvas');c.width=3*N;c.height=N;
  const g=c.getContext('2d'),img=g.createImageData(3*N,N);
  const tint=[[255,250,240],[255,214,128],[226,236,255]];
  for(let k=0;k<3;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const x=2*(i+.5)/N-1,y=2*(j+.5)/N-1,r=hypot(x,y),u=(y+1)/2;
    let a;
    if(k<2)a=(.62*exp(-6.25*r*r)+.7*exp(-64*r*r)+.1*exp(-2.56*x*x-900*y*y))*(1-smooth(.7,1,r));
    else{const d=x/(.1+.8*u);a=smooth(0,.04,u)*(exp(-d*d)+.5*exp(-9*d*d))*.55*(1-u)**1.25;}
    const o=4*(j*3*N+k*N+i);
    img.data[o]=tint[k][0];img.data[o+1]=tint[k][1];img.data[o+2]=tint[k][2];img.data[o+3]=round(255*clamp(a));
  }
  g.putImageData(img,0,0);
  return c;
}
// Soft abstract colour for the side screens: no picture, no lettering.
function screenMap(){
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const g=c.getContext('2d');
  g.fillStyle='#3a1640';g.fillRect(0,0,512,256);
  const blobs=[[90,70,210,'226,52,160'],[250,190,190,'244,200,58'],[400,60,200,'48,160,222'],[470,220,170,'236,112,44'],
    [170,230,150,'150,60,200'],[320,110,120,'250,238,214'],[30,210,140,'40,120,200'],[520,120,130,'230,60,120']];
  for(const [x,y,r,col] of blobs){
    const grad=g.createRadialGradient(x,y,r*.08,x,y,r);
    grad.addColorStop(0,'rgba('+col+',.92)');grad.addColorStop(.55,'rgba('+col+',.5)');grad.addColorStop(1,'rgba('+col+',0)');
    g.fillStyle=grad;g.fillRect(0,0,512,256);
  }
  // Faint cabinet seams of an LED wall.
  g.fillStyle='rgba(10,8,20,.16)';
  for(let x=64;x<512;x+=64)g.fillRect(x-.6,0,1.2,256);
  for(let y=64;y<256;y+=64)g.fillRect(0,y-.6,512,1.2);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return map;
}

// software: true for the CPU renderer (no blended sprites; use haze() instead).
// crowd, distant (the far field sheet), ground, sideMasking, rearMasking: set
// false to leave those parts out.
export function makeStageRig({software=false,crowd=true,distant=true,ground=true,sideMasking=true,rearMasking=true}={}){
  const group=new T.Group();group.name='Festival stage rig';
  const FL=STAGE.floorY,CX=STAGE.centreX,FZ=STAGE.frontZ,BZ=STAGE.backZ,HW=STAGE.halfWidth,G=FL-STAGE.deckHeight;
  const Y=h=>FL+h,rnd=rng(2607);
  const lamps=[],glows=[];
  const b=createBatch();
  const put=name=>{const m=b.finish(name);if(m)group.add(m);return m;};
  // A lamp the lighting can reuse, with an optional halo sprite.
  function lamp(kind,at,dir,color,size,power,type='white'){
    lamps.push({kind,at:at.slice(),dir:dir?dir.slice():null,color:color.slice()});
    if(size)glows.push({at,dir,size,power,type});
  }

  // ---- Roof: black underside, black header for the floods, pale canopy ----
  const RH=RIG.roofHalf,roofBack=BZ-60,roofFront=FZ+80,headZ=FZ+70;
  b.patch(10,6,(u,v)=>{
    const k=1+.25*sin(9*u+4*v)+.2*smooth(.55,1,v);
    return [CX-RH+2*RH*u,Y(RIG.roof),roofBack+(roofFront-roofBack)*v,11*k,11*k,13*k];
  });
  b.box(CX,Y(1472),headZ-14,2*RH,176,28,[25,25,28],{gain:.8,skip:'y'});
  {
    // Canopy: sloped fascia over the header, long top falling to the rear.
    const pale=[212,214,216],x0=CX-RH-30,x1=CX+RH+30;
    const f0=[Y(RIG.roof),headZ+2],f1=[Y(RIG.canopyTop),headZ+62],r1=[Y(RIG.canopyTop-120),roofBack-30],r0=[Y(RIG.roof),roofBack-10];
    const kf=b.shade(0,.3,.95),kt=b.shade(0,1,.1),kr=b.shade(0,.2,-1),ks=b.shade(1,.2,0);
    b.patch(12,1,(u,v)=>{const k=kf*(.86+.14*v)*(1-.04*sin(40*u));return [x0+(x1-x0)*u,f0[0]+(f1[0]-f0[0])*v,f0[1]+(f1[1]-f0[1])*v,pale[0]*k,pale[1]*k,pale[2]*k];});
    b.patch(12,6,(u,v)=>{const k=kt*(.94+.06*sin(31*u+7*v));return [x0+(x1-x0)*u,f1[0]+(r1[0]-f1[0])*v,f1[1]+(r1[1]-f1[1])*v,pale[0]*k,pale[1]*k,pale[2]*k];});
    b.rect([x1,r0[0],r0[1]],[x0,r0[0],r0[1]],[x0,r1[0],r1[1]],[x1,r1[0],r1[1]],pale,pale,pale,pale,kr*.7);
    for(const x of [x0,x1]){
      const k=ks*.82;
      b.rect([x,f0[0],f0[1]],[x,f1[0],f1[1]],[x,r1[0],r1[1]],[x,r0[0],r0[1]],pale,pale,pale,pale,k);
    }
  }
  put('Rig roof canopy and header');

  // ---- Box trusses ----
  // Four chords with zigzag bracing on every face and a frame every third bay.
  function truss(a,c,size,col,gain,bay=size*1.2){
    const d=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],len=hypot(...d),dir=d.map(q=>q/len);
    const u=abs(dir[1])>.9?[1,0,0]:[0,1,0],w=norm(cross(dir,u)),h=size/2;
    const corner=(i,t)=>[0,1,2].map(k=>a[k]+dir[k]*t+u[k]*(i&1?h:-h)+w[k]*(i&2?h:-h));
    for(let i=0;i<4;i++)b.tube(corner(i,0),corner(i,len),2.7,4,col,gain);
    const n=max(1,round(len/bay)),faces=[[0,1],[1,3],[3,2],[2,0]];
    for(let j=0;j<n;j++){
      const t0=j*len/n,t1=(j+1)*len/n;
      faces.forEach(([p,q],f)=>{
        if((j+f)%2)b.tube(corner(p,t0),corner(q,t1),1.6,3,col,gain*.94);
        else b.tube(corner(q,t0),corner(p,t1),1.6,3,col,gain*.94);
      });
    }
    for(let j=0;j<=n;j+=3){
      const t=j*len/n;
      for(const [p,q] of faces)b.tube(corner(p,t),corner(q,t),1.9,3,col,gain);
    }
    if(n%3){for(const [p,q] of faces)b.tube(corner(p,len),corner(q,len),1.9,3,col,gain);}
  }
  const alu=[150,152,157];
  const T1={z:FZ+20,h:RIG.opening+40,half:1290,size:80};          // front truss
  const UP=[{z:FZ-280,h:1352,half:1180,size:70},{z:FZ-590,h:1362,half:1180,size:70},{z:WALL.z+90,h:1352,half:1180,size:70}];
  truss([CX-T1.half,Y(T1.h),T1.z],[CX+T1.half,Y(T1.h),T1.z],T1.size,alu,.92);
  for(const t of UP)truss([CX-t.half,Y(t.h),t.z],[CX+t.half,Y(t.h),t.z],t.size,alu,.5);
  const crossH=1462;
  for(const x of [-1180,-420,420,1180]){
    truss([CX+x,Y(crossH),BZ+20],[CX+x,Y(crossH),FZ+50],70,alu,.42,96);
    // Drop bars from the roof.
    for(const z of [BZ+120,-250,60,FZ-40])b.tube([CX+x,Y(crossH+35),z],[CX+x,Y(RIG.roof),z],2,3,[40,40,44],.6);
  }
  // Lamp-string towers on the inner edge of each PA wing.
  const stringX=1150,stringZ=FZ-28;
  for(const s of [-1,1])truss([CX+s*stringX,Y(0),stringZ],[CX+s*stringX,Y(RIG.opening),stringZ],44,alu,.62,60);
  put('Rig lighting trusses');

  // ---- Lamps ----
  const can=[20,20,23];
  // A small can lamp: black body, bright lens that faces dir.
  function par(at,dir,r,len,core,rim,sides=6){
    const d=norm(dir);
    b.tube(at,add(at,d,-len),r,sides,can,.85,can,r*.66,true);
    b.disc(add(at,d,.8),d,r*.88,sides,core,rim);
  }
  // Flood row on the header: about twenty big square panels, blown out white.
  const FLOODS=22,pitch=114,fs=76;
  for(let i=0;i<FLOODS;i++){
    const x=CX+(i-(FLOODS-1)/2)*pitch,y=Y(RIG.floods),z=headZ+14;
    b.box(x,y,z,fs+8,fs+8,26,[14,14,16],{gain:.9,skip:'z'});
    b.box(x,y+fs/2+14,z-4,10,22,10,[30,30,33],{skip:'yz'});
    const q=fs/2,zf=z+13.4,m=b.vert(x,y,zf,[420,420,410]);
    const k=[[-q,-q],[q,-q],[q,q],[-q,q]].map(([dx,dy])=>b.vert(x+dx,y+dy,zf,[250,250,246]));
    for(let j=0;j<4;j++)b.tri(m,k[j],k[(j+1)%4]);
    lamp('flood',[x,y,zf+2],[0,-.12,.99],[255,250,240],230,.55);
  }
  // Rows of small lamps under the trusses.
  function row(t,count,half,aim,size,power){
    for(let i=0;i<count;i++){
      const x=CX+(i-(count-1)/2)*(2*half/count)+6*(rnd()-.5);
      const at=[x,Y(t.h-t.size/2-17),t.z+t.size/2-4];
      const warm=rnd()<.16,core=warm?[330,262,170]:[360,356,340],rim=warm?[255,196,96]:[244,244,236];
      const dir=norm([.12*(rnd()-.5),aim[0],aim[1]]);
      b.tube([x,Y(t.h-t.size/2),at[2]],[x,at[1]+6,at[2]],1.6,3,can,.9);
      par(at,dir,10.5,24,core,rim);
      lamp('par',add(at,dir,1.5),dir,warm?[255,214,150]:[255,250,238],size,power,warm?'warm':'white');
    }
  }
  row(T1,40,1250,[-.42,.9],84,.46);
  row(UP[0],26,1130,[-.5,.86],76,.42);
  row(UP[1],26,1130,[-.55,.83],76,.4);
  row(UP[2],18,1100,[-.8,.6],64,.34);
  // Moving heads on the two middle trusses, each aimed its own way.
  const beams=[];
  UP.slice(0,2).forEach((t,ti)=>{
    for(let i=0;i<6;i++){
      const x=CX+(i-2.5)*368+(ti?70:-70),top=Y(t.h-t.size/2),z=t.z-6;
      b.box(x,top-8,z,38,16,30,[26,26,29]);
      for(const sx of [-1,1])b.box(x+21*sx,top-34,z,5,38,12,[24,24,27]);
      const pan=(ti?-1:1)*(.9*sin(i*2.1+ti)+.25*(i-2.5)),dir=norm([sin(pan)*.55,-.62,.5+.3*cos(i*1.7)]);
      const o=[x,top-40,z],front=add(o,dir,22),back=add(o,dir,-20);
      b.tube(front,back,16.5,8,[28,28,31],.9,[24,24,27],13,true);
      b.disc(add(front,dir,.8),dir,14,8,[380,390,420],[214,232,255]);
      lamp('moving head',add(front,dir,2),dir,[226,236,255],190,.62);
      beams.push({at:add(front,dir,4),dir,length:620+90*sin(i*3.3+ti),width:230});
    }
  });
  // Vertical strings of small lamps down the inner edge of each PA wing.
  for(const s of [-1,1])for(let j=0;j<23;j++)for(const c of [-1,1]){
    const at=[CX+s*stringX+c*11.5,Y(150+j*49),stringZ+28],r=rnd();
    const tint=r<.7?[[350,350,340],[240,242,236],[255,250,240]]:r<.82?[[330,250,130],[250,170,60],[255,196,110]]:
      r<.92?[[330,120,100],[236,52,44],[255,96,80]]:[[250,330,250],[150,226,160],[190,255,200]];
    par(at,[0,-.06,1],7.4,11,tint[0],tint[1],5);
    lamp('string',add(at,[0,0,1.5]),[0,0,1],tint[2],r<.7?54:44,.38,r<.82&&r>=.7?'warm':'white');
  }
  put('Rig floods, lamps and moving heads');

  // ---- Hanging lanterns in front of the top rows of the wall ----
  const lanternZ=UP[2].z;
  const LANTERNS=[[-620,lanternZ,1],[-276,lanternZ,1],[240,lanternZ,1],[630,lanternZ,1],[-1040,WALL.wing.z+110,0],[1040,WALL.wing.z+110,0]];
  LANTERNS.forEach(([lx,z,onTruss],li)=>{
    const x=CX+lx,y0=Y(1034),y1=Y(1176),R=27,SIDES=12,ROWS=9,ids=[];
    for(let j=0;j<=ROWS;j++)for(let i=0;i<SIDES;i++){
      const a=i*2*PI/SIDES,h=((i*7+j*13+li*5)*2654435761>>>0)%100/100;
      const c=h<.34?[330,290,170]:h<.7?[244,190,66]:[132,92,26];
      ids.push(b.vert(x+R*cos(a),y0+(y1-y0)*j/ROWS,z+R*sin(a),c,.86+.14*sin(a)));
    }
    for(let j=0;j<ROWS;j++)for(let i=0;i<SIDES;i++){
      const n=(i+1)%SIDES;b.quad(ids[j*SIDES+i],ids[j*SIDES+n],ids[(j+1)*SIDES+n],ids[(j+1)*SIDES+i]);
    }
    b.tube([x,y0-5,z],[x,y0+3,z],R+2,SIDES,[26,24,22],1,[26,24,22],R+2,false);
    b.disc([x,y0-5,z],[0,-1,0],R+2,SIDES,[70,52,20],[24,22,20]);
    b.tube([x,y1-2,z],[x,y1+5,z],R+2,SIDES,[26,24,22]);
    b.tube([x,y1+5,z],[x,y1+38,z],13,8,[150,150,152],.9);
    b.tube([x,y1+36,z],[x,y1+82,z],30,SIDES,[226,34,30],1,[206,28,26],28.5,true);
    b.tube([x,y1+82,z],[x,onTruss?Y(UP[2].h-UP[2].size/2):Y(RIG.roof),z],1.3,3,[36,36,40],.8);
    lamp('lantern',[x,(y0+y1)/2,z],null,[255,208,110],250,.42,'warm');
  });
  put('Rig hanging lanterns');

  // ---- PA wings: scrim towers, line arrays, side fills, subs ----
  const paX=1258,paW=156;
  for(const s of [-1,1]){
    const x=CX+s*paX;
    b.box(x,(G+Y(RIG.roof))/2,FZ-20,paW,Y(RIG.roof)-G,150,[20,20,23],{foot:.7});
    // Line array: sixteen cabinets in a J curve in front of the scrim.
    let p=[x,Y(1505),FZ+92];
    b.box(x,p[1]+7,p[2],132,10,70,[44,44,48]);
    for(const dx of [-48,48])b.tube([x+dx,p[1]+12,p[2]],[x+dx,Y(RIG.roof),p[2]-20],1.6,3,[46,46,50]);
    for(let i=0;i<16;i++){
      const a=.6*(i/15)**1.7,down=[0,-cos(a),-sin(a)],c=add(p,down,20.5);
      const m=new T.Matrix4().makeRotationX(a).setPosition(c[0],c[1],c[2]);
      b.at(m,()=>{
        b.box(0,0,0,126,38.6,62,i%2?[35,35,39]:[39,39,43],{skip:'Z'});
        // Grille: lighter band across the middle of the front.
        for(const [y0,y1,col] of [[-19.3,-8,[38,38,42]],[-8,8,[56,57,62]],[8,19.3,[38,38,42]]])
          b.rect([-63,y0,31],[63,y0,31],[63,y1,31],[-63,y1,31],col,col,col,col,b.shade(0,0,1));
      });
      p=add(p,down,41);
    }
    // Side fill: four cabinets hung beside the wing tower, turned in.
    let q=[CX+s*1112,Y(662),WALL.wing.z+140];
    for(let i=0;i<4;i++){
      const a=.2+.12*i,m=new T.Matrix4().makeRotationY(-s*.42).multiply(new T.Matrix4().makeRotationX(a));
      const down=new T.Vector3(0,-1,0).applyMatrix4(m).toArray(),c=add(q,down,16.5);
      m.setPosition(c[0],c[1],c[2]);
      b.at(m,()=>b.box(0,0,0,96,31,52,i%2?[33,33,37]:[38,38,42]));
      q=add(q,down,33);
    }
    b.tube([CX+s*1112,Y(662),WALL.wing.z+140],[CX+s*1112,Y(crossH-35),WALL.wing.z+140],1.5,3,[40,40,44]);
    // Sub-bass cabinets on the ground against the fascia.
    for(let i=0;i<5;i++)b.box(CX+s*(560+138*i),G+52,FZ+48,132,104,86,i%2?[31,31,35]:[36,36,40],{skip:'yz'});
  }
  put('Rig PA towers and loudspeakers');

  // ---- Side screens: blank banners around a screen of soft colour ----
  const scrIn=paX+paW/2+6,scrW=1100,scrZ=FZ+50,scrLo=520,scrHi=1050,scrTop=1610;
  const screens=new T.BufferGeometry(),sp=[],su=[],si=[];
  for(const s of [-1,1]){
    const x0=CX+s*scrIn,x1=CX+s*(scrIn+scrW),xm=(x0+x1)/2;
    b.box(xm,(G+Y(scrTop))/2,scrZ-36,scrW,Y(scrTop)-G,70,[18,18,21],{skip:'Z'});
    b.rect([x0,G,scrZ-1],[x1,G,scrZ-1],[x1,Y(scrTop),scrZ-1],[x0,Y(scrTop),scrZ-1],[15,15,18]);
    // Banners: pale cloth with a little fall-off and lacing seams, no print.
    for(const [h0,h1] of [[scrHi+34,scrTop-26],[-176,scrLo-64]]){
      b.patch(8,3,(u,v)=>{
        const k=.9+.07*v+.03*sin(5*u+2*v)-(u%.25===0&&u>0&&u<1?.06:0);
        return [x0+(x1-x0)*(.02+.96*u),Y(h0+(h1-h0)*v),scrZ+.5,214*k,216*k,214*k];
      });
    }
    const a=sp.length/3,m=24;
    sp.push(x0+s*m,Y(scrLo),scrZ+1,x1-s*m,Y(scrLo),scrZ+1,x1-s*m,Y(scrHi),scrZ+1,x0+s*m,Y(scrHi),scrZ+1);
    su.push(0,0,1,0,1,1,0,1);si.push(a,a+1,a+2,a,a+2,a+3);
  }
  put('Rig side screen frames and blank banners');
  screens.setAttribute('position',new T.Float32BufferAttribute(sp,3));
  screens.setAttribute('uv',new T.Float32BufferAttribute(su,2));screens.setIndex(si);
  const screenMesh=new T.Mesh(screens,new T.MeshBasicMaterial({name:'rig side screen colour wash',map:screenMap(),toneMapped:false,fog:false,side:T.DoubleSide}));
  screenMesh.name='Rig side screens';group.add(screenMesh);
  screenMesh.material.userData.optix={glow:1};                                          // Cycles kit (film/optix): the screens light themselves

  // ---- Black masking down both sides of the stage ----
  if(sideMasking){
    for(const s of [-1,1]){
      const x=CX+s*(HW+3);
      b.patch(26,3,(u,v)=>{
        const z=roofBack+(FZ-95-roofBack)*u,fold=sin(u*150)+.5*sin(u*61+2*v);
        const k=1+.16*fold+.3*smooth(.5,1,u)*(1-v);
        return [x+1.5*fold,Y(RIG.roof*v),z,34*k,35*k,41*k];
      });
    }
    put('Rig side masking');
  }
  // ---- Black masking behind the barrel wall, closing the back of the roof ----
  if(rearMasking){
    b.patch(30,3,(u,v)=>{
      const fold=sin(u*170)+.5*sin(u*73+2*v),k=1+.16*fold;
      return [CX-RH+8+(2*RH-16)*u,Y(RIG.roof*v),roofBack+2+1.5*fold,12*k,12*k,15*k];
    });
    put('Rig rear masking');
  }

  // ---- Front: fascia, thrust, barrier, ground lights, cameras ----
  const barZ=RIG.barrierZ,barH=RIG.barrierHeight;
  // Pleated black skirt from the deck edge to the ground, and down both sides.
  b.patch(120,2,(u,v)=>{
    const fold=sin(u*380)+.4*sin(u*147),k=(.62+.38*v)*(1+.12*fold);
    return [CX-HW-1+(2*HW+2)*u,G+(FL-7-G)*v,FZ+1+.8*fold,21*k,21*k,24*k];
  });
  b.box(CX,FL-3.6,FZ+2.2,2*HW+4,7,3,[128,130,134],{skip:'z'});
  for(const s of [-1,1])b.patch(40,1,(u,v)=>{
    const k=(.55+.35*v)*(1+.1*sin(u*240));
    return [CX+s*(HW+1),G+(FL-G)*v,BZ+(FZ+1-BZ)*u,19*k,19*k,22*k];
  });
  {
    // Thrust: a level tongue, then a ramp down toward the barrier.
    const w=130,z1=FZ+120,z2=barZ-22,h2=-118,top=[112,114,119],side=[24,24,27];
    const kt=b.shade(0,1,0),kr=b.shade(0,.8,.6);
    b.rect([CX-w,FL,FZ],[CX+w,FL,FZ],[CX+w,FL,z1],[CX-w,FL,z1],top,top,top,top,kt*.8);
    b.rect([CX-w,FL,z1],[CX+w,FL,z1],[CX+w,Y(h2),z2],[CX-w,Y(h2),z2],top,top,top,top,kr*.86);
    for(const stripe of [-w+7,w-7])b.rect([CX+stripe-3,FL+.3,FZ+2],[CX+stripe+3,FL+.3,FZ+2],[CX+stripe+3,FL+.3,z1],[CX+stripe-3,FL+.3,z1],[236,236,230]);
    for(const s of [-1,1]){
      const x=CX+s*w,k=b.shade(s,0,0)*.9;
      b.rect([x,G,FZ],[x,G,z1],[x,FL,z1],[x,FL,FZ],side,side,side,side,k);
      b.rect([x,G,z1],[x,G,z2],[x,Y(h2),z2],[x,FL,z1],side,side,side,side,k);
    }
    b.rect([CX-w,G,z2],[CX+w,G,z2],[CX+w,Y(h2),z2],[CX-w,Y(h2),z2],side,side,side,side,b.shade(0,0,1));
  }
  // Crowd barrier: aluminium panels with a brace on the stage side, and the
  // pale strip of ground lights along its top rail, open at the thrust.
  const barHalf=RIG.crowdHalf+60,panel=112,panels=round(2*barHalf/panel);
  for(let i=0;i<panels;i++){
    const x0=CX-barHalf+i*panel,x1=x0+panel-2,k=.9+.2*rnd(),steel=[122,126,132];
    b.rect([x0,G,barZ],[x1,G,barZ],[x1,G+barH,barZ],[x0,G+barH,barZ],steel,steel,steel,steel,k*b.shade(0,0,1)*.8);
    b.rect([x1,G,barZ-4],[x0,G,barZ-4],[x0,G+barH,barZ-4],[x1,G+barH,barZ-4],steel,steel,steel,steel,k*.62);
    b.tube([(x0+x1)/2,G+barH-8,barZ-4],[(x0+x1)/2,G,barZ-88],2.6,3,steel,.7);
    if(abs((x0+x1)/2-CX)>150+panel/2){
      const glow=i%2?[262,268,236]:[236,244,208];
      b.box((x0+x1)/2,G+barH+3,barZ-2,panel-10,6,9,glow,{flat:true,skip:'y'});
      if(i%3===0)lamp('ground light',[(x0+x1)/2,G+barH+6,barZ-2],null,[244,250,222],64,.2);
    }else b.box((x0+x1)/2,G+barH+1.5,barZ-2,panel-2,3,7,[150,154,160],{skip:'y'});
  }
  // Two broadcast cameras on tripods in the pit.
  for(const [dx,z] of [[-470,FZ+175],[540,FZ+196]]){
    const x=CX+dx,head=[x,G+168,z],aim=norm([CX-x,FL+170-head[1],-z]);
    for(let i=0;i<3;i++){const a=i*2*PI/3+.5;b.tube([x,G+150,z],[x+52*cos(a),G,z+52*sin(a)],2.2,3,[34,34,38]);}
    const yaw=Math.atan2(aim[0],aim[2]),m=new T.Matrix4().makeRotationY(yaw).setPosition(...head);
    b.at(m,()=>{
      b.box(0,0,-6,22,26,52,[52,54,60]);
      b.box(0,17,-22,16,8,22,[30,30,34]);
      b.tube([0,-2,20],[0,-2,58],8,6,[26,26,30],1,[22,22,26],10,false);
      b.disc([0,-2,58.5],[0,0,1],9,6,[60,70,96],[16,18,26]);
    });
  }
  put('Rig fascia, thrust, barrier and cameras');

  // ---- Ground and audience ----
  const z1=RIG.crowdEndZ,carpet=(ground||crowd)?crowdCarpet():null;
  // Flat textured sheet: tile is 12 m of heads seen from above.
  function sheet(name,x0,x1,za,ya,zb,yb,cols,rows,color){
    const p=[],uv=[],ix=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const x=x0+(x1-x0)*i/cols,z=za+(zb-za)*j/rows;
      p.push(x,ya+(yb-ya)*j/rows,z);uv.push(x/1200,z/1200);
      const k=j*(cols+1)+i;
      if(i&&j)ix.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
    const m=new T.Mesh(g,new T.MeshBasicMaterial({name:'rig '+name.toLowerCase(),map:carpet,color,toneMapped:false,fog:false,side:T.DoubleSide}));
    m.name='Rig '+name;group.add(m);
  }
  if(ground){
    const gx=RIG.crowdHalf+260;
    b.patch(14,2,(u,v)=>{
      const k=.82+.18*sin(13*u+3*v)**2;
      return [CX-gx+2*gx*u,G,FZ-12+(barZ-FZ+12)*v,46*k,47*k,50*k];
    });
    put('Rig pit ground');
    sheet('field under the crowd',CX-gx,CX+gx,barZ,G,z1+20,G,12,8,new T.Color(.2,.2,.2));
  }
  if(crowd){
    const people=makeCrowd({ground:G,centre:CX,z0:barZ+36,z1,half:RIG.crowdHalf,nearZ:barZ+640,
      pit:[[CX-690,FZ+200,.3],[CX-600,FZ+150,-.2],[CX-250,FZ+215,.1],[CX+235,FZ+190,-.3],[CX+300,FZ+230,.2],
        [CX+760,FZ+170,0],[CX+830,FZ+215,-.4],[CX-1000,FZ+190,.5],[CX+1090,FZ+160,-.5],[CX-430,FZ+140,.6],[CX+575,FZ+150,-.2]]});
    group.add(people);
  }
  if(crowd&&distant){
    // Beyond the modelled rows the field carries on as a sheet at head height.
    sheet('distant audience',CX-RIG.crowdHalf-500,CX+RIG.crowdHalf+500,z1-20,G+160,z1+2300,G+330,10,6,new T.Color(1,1,1));
    sheet('distant audience, front edge',CX-RIG.crowdHalf-500,CX+RIG.crowdHalf+500,z1-20,G,z1-20,G+160,10,1,new T.Color(.3,.3,.3));
  }

  // ---- Halation and light shafts ----
  // WebGL: one additive mesh. CPU renderer: nothing in the scene; the same
  // sprites are painted over the finished frame by haze().
  const atlas=glowAtlas();
  let level=1,glowMaterial=null;
  if(!software){
    const p=[],uv=[],col=[],ix=[];
    const card=(o,ax,ay,cell,power)=>{
      const a=p.length/3,u0=cell/3,u1=(cell+1)/3;
      for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]])p.push(o[0]+ax[0]*sx+ay[0]*sy,o[1]+ax[1]*sx+ay[1]*sy,o[2]+ax[2]*sx+ay[2]*sy);
      uv.push(u0,0,u1,0,u1,1,u0,1);
      for(let i=0;i<4;i++)col.push(power,power,power);
      ix.push(a,a+1,a+2,a,a+2,a+3);
    };
    for(const s of glows){
      const d=s.dir?norm(s.dir):[0,0,1],ax=norm(cross([0,1,0],d)),ay=cross(d,ax),h=s.size/2,cell=s.type==='warm'?1:0;
      card(add(s.at,d,3),ax.map(q=>q*h),ay.map(q=>q*h),cell,s.power);
      if(!s.dir)card(add(s.at,d,-3),ax.map(q=>-q*h),ay.map(q=>q*h),cell,s.power);
    }
    for(const s of beams){
      // Upright card through the beam axis, turned to face the audience.
      const ax=norm(cross(s.dir,[0,0,1])),mid=add(s.at,s.dir,s.length/2),ay=s.dir.map(q=>-q*s.length/2);
      card(mid,ax.map(q=>q*s.width/2),ay,2,.5);
      card(mid,ax.map(q=>-q*s.width/2),ay,2,.5);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);
    const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;
    glowMaterial=new T.MeshBasicMaterial({name:'rig lamp halation',map,vertexColors:true,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,toneMapped:false,fog:false,side:T.FrontSide});
    const m=new T.Mesh(g,glowMaterial);m.name='Rig lamp halation and shafts';m.renderOrder=5;group.add(m);
  }
  // A slow breathing of the halation; everything else is static.
  function update(t=0){
    level=.9+.07*sin(.83*t)+.03*sin(2.1*t+1);
    if(glowMaterial)glowMaterial.opacity=level;
  }
  // Paint the lamp halos and shafts over a CPU-rendered frame (2D context).
  // depth is optional: the renderer's view-depth buffer (width x height) for
  // the same camera, so that lamps hidden behind something get no halo.
  const q=new T.Vector3(),e=new T.Vector3();
  function haze(ctx,camera,width,height,depth=null,gain=1){
    const pr=camera.projectionMatrix.elements,fx=pr[0]*width/2,fy=pr[5]*height/2;
    const cx=width*.5*(1-pr[8]),cy=height*.5*(1+pr[9]),inv=camera.matrixWorldInverse,cam=camera.position;
    const hidden=(x,y,dist)=>depth&&x>=0&&y>=0&&x<width&&y<height&&depth[(y|0)*width+(x|0)]<dist-30;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(const s of glows){
      let facing=1;
      if(s.dir){
        const dx=cam.x-s.at[0],dy=cam.y-s.at[1],dz=cam.z-s.at[2],l=hypot(dx,dy,dz)||1;
        facing=smooth(.05,.6,(dx*s.dir[0]+dy*s.dir[1]+dz*s.dir[2])/l);
        if(!facing)continue;
      }
      q.set(s.at[0],s.at[1],s.at[2]).applyMatrix4(inv);
      const dist=-q.z;if(dist<40)continue;
      const r=.5*s.size*fy/dist,x=cx+fx*q.x/dist,y=cy-fy*q.y/dist;
      if(r<.6||x<-r||x>width+r||y<-r||y>height+r||hidden(x,y,dist))continue;
      ctx.globalAlpha=clamp(gain*level*s.power*facing*smooth(40,160,dist));
      ctx.drawImage(atlas,s.type==='warm'?128:0,0,128,128,x-r,y-r,2*r,2*r);
    }
    for(const s of beams){
      q.set(s.at[0],s.at[1],s.at[2]).applyMatrix4(inv);
      e.set(s.at[0]+s.dir[0]*s.length,s.at[1]+s.dir[1]*s.length,s.at[2]+s.dir[2]*s.length).applyMatrix4(inv);
      if(q.z>-60||e.z>-60)continue;
      const ax=cx+fx*q.x/-q.z,ay=cy-fy*q.y/-q.z,bx=cx+fx*e.x/-e.z,by=cy-fy*e.y/-e.z;
      const len=hypot(bx-ax,by-ay);if(len<2||hidden(ax,ay,-q.z))continue;
      if(max(ax,bx)<-len||min(ax,bx)>width+len||max(ay,by)<-len||min(ay,by)>height+len)continue;
      const hw=.5*s.width*fy/(-.5*(q.z+e.z)),nx=-(by-ay)/len,ny=(bx-ax)/len;
      ctx.globalAlpha=clamp(gain*level*.5);
      ctx.setTransform(nx*2*hw/128,ny*2*hw/128,(bx-ax)/128,(by-ay)/128,ax-nx*hw,ay-ny*hw);
      ctx.drawImage(atlas,256,0,128,128,0,0,128,128);
    }
    ctx.restore();
  }
  let triangles=0;
  group.traverse(o=>{if(o.isMesh)triangles+=o.geometry.index.count/3;});
  group.userData={triangles,lamps:lamps.length};
  update(0);
  group.updateMatrixWorld(true);
  return {group,update,haze,lamps,beams};
}
