// Stage right. Two 4x12 cabinets and a valve head. Units are centimetres,
// the bottom of the feet is at Y=0, and the inputs face local +Z.
// makeStack(software,finish,{daylight}) : daylight bakes the neutral open-air
// light of the festival stage instead of the warm night wash.
import * as T from 'three';
export const socket=[29,148,11.8];
const knobs=[-16,-10.25,-4.5,1.25,7,12.75,18.5];
const angles=[.74,-.47,.05,.97,-1.02,.58,-.4];

// Where the plate sits on a cabinet grille, from the grille centre.
const PLATE=[-22.5,25.2];
function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
// The maker's plate is a plain raised bar with rounded ends: no lettering.
function insignia(){
  const pos=[0,0,.06],tri=[],w=5.2,r=.72,N=7;
  for(const side of [1,-1])for(let i=0;i<=N;i++){
    const a=Math.PI*(i/N-.5);
    pos.push(side*(w+r*Math.cos(a)),side*r*Math.sin(a),.06);
  }
  const count=2*(N+1);
  for(let i=0;i<count;i++)tri.push(0,1+i,1+(i+1)%count);
  const badge=new T.BufferGeometry();
  badge.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  badge.setIndex(tri);badge.computeVertexNormals();return badge;
}

// Each grain is a small lozenge with a warm top edge and a shadow trough.
// The seamless tile follows the actual sides and top of each cabinet.
function vinyl(){
  const N=256,grain=new Float32Array(N*N),tex=new Uint8Array(N*N*4),dice=seeded(245);
  for(let i=0;i<8900;i++){
    const x=dice()*N,y=dice()*N,r=1.3+2.6*dice(),z=.4+.6*dice();
    for(let b=Math.floor(y-r);b<y+r;b++)for(let a=Math.floor(x-1.6*r);a<x+1.6*r;a++){
      const k=(b&255)*N+(a&255),d=((a-x)*.67)**2+(b-y+(a-x)*.17)**2;
      grain[k]=Math.max(grain[k],z*(1-d/(r*r)));
    }
  }
  for(let i=0;i<N*N;i++){
    const h=grain[i],light=grain[(i+N)&65535]-h+.32*(grain[(i+1)&65535]-h);
    const v=Math.max(40,Math.min(255,131+light*155+h*60+38*dice()));
    tex.set([v,v,v,255],i*4);
  }
  const map=new T.DataTexture(tex,N,N);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;
  map.generateMipmaps=true;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  return map;
}

function cloth(software,head,badge,finish,day){
  const c=document.createElement('canvas'),s=head?(software?13:24):(software?7:16),h=head?22:64;
  c.width=72*s;c.height=h*s;
  const g=c.getContext('2d'),dice=seeded(head?379:811);
  g.scale(s,s);g.translate(36,h);g.scale(1,-1);
  function rect(color,x,y,w,height){g.fillStyle=color;g.fillRect(x,y,w,height)}
  function gradient(y,H,stops){
    const fill=g.createLinearGradient(0,y,0,y+H);
    stops.forEach(([a,col])=>fill.addColorStop(a,col));return fill;
  }
  rect('#110f12',-36,0,72,h);
  if(!head){
    // Cone shadows under the dark basket weave.
    for(const x of [-16,16])for(const y of [16,48]){
      const cone=g.createRadialGradient(x,y,.46,x,y,15.8);
      for(const [a,col] of [[0,'#18131a'],[.22,'#100f11'],[.30,'#060508'],[.35,'#0e0b0c'],[.73,'#070608'],[.8,'#130f11'],[.87,'#070607'],[.93,'#1b1716'],[1,'#110f12']])cone.addColorStop(a,col);
      rect(cone,x-16,y-16,32,32);
    }
    // The fallback samples a single mip. Use random fibres there to
    // avoid a moving interference pattern on the distant grilles.
    const step=.235;
    if(software){
      rect('#af978511',-36,0,72,h);
      for(let i=0;i<18000;i++)rect('#ead6ac0d',dice()*72-36,dice()*h,.19,.32);
    }else{
      for(let i=0;i<72/step;i++){
        rect(i%4?'#68575038':'#94847432',i*step-36,0,.076,h);
        rect('#08060970',i*step-35.906,0,.057,h);
      }
      for(let i=0;i<h/step;i++){
        const y=i*step;
        rect(i%3?'#92897b20':'#61514f4e',-36,y,72,.074);
        for(let j=i%2;j<72/step;j+=2)rect(dice()<.18?'#f1e4ce40':'#b0a69925',j*step-36,y-.036,.088,.153);
      }
    }
    // Slack threads and worn nap. Bias them towards the outer edges.
    for(let i=0;i<75;i++){
      const x=(dice()<.5?-1:1)*(11+24*Math.sqrt(dice())),y=dice()*h;
      for(let k=0;k<8;k++)rect(dice()<.26?'#e7d0ac3b':'#0000004b',x+.6*dice(),y+.8*dice(),.035+dice()*.12,.04+dice()*.19);
    }
    rect('#ad915c',26.55,2,7.3,1.96);
    rect('#181112',26.82,2.25,6.76,1.46);
    rect('#d9bf8c',28.1,2.8,4.2,.36);
  }else{
    rect(gradient(0,h,[[0,'#060507'],[.50,'#161318'],[.93,'#211d1e'],[1,'#070608']]),-36,0,72,h);
    for(let i=0;i<35000;i++)rect(dice()<.5?'#e2b59b20':'#00000076',dice()*72-36,7+dice()*15,.04+dice()*.15,.06);
    rect(gradient(0,7,[[0,'#82501d'],[.08,'#d7a254'],[.34,'#c8994c'],[.68,'#f1d592'],[.88,'#d19d54'],[.97,'#8e5f31'],[1,'#4c2912']]),-36,0,72,7);
    const flash=g.createLinearGradient(-34,4,36,0);
    for(const [a,c] of [[0,'#8a360557'],[.19,'#fff7c861'],[.28,'#ffdea12b'],[.72,'#67220f4a'],[.92,'#ffead360'],[1,'#290f0144']])flash.addColorStop(a,c);
    rect(flash,-36,0,72,7);
    for(let i=0;i<2300;i++)rect(dice()<.4?'#fff5b930':'#3219081b',dice()*72-36,dice()*7,.1+6*dice(),.012+dice()*.026);
    for(let i=0;i<135;i++)rect(dice()<.5?'#fff0aac4':'#57320a81',dice()*72-36,dice()*7,.035+dice()*.14,.06);
    const ink='#40230f';
    function label(x,y,text,scale=.02){
      g.save();g.translate(x,y);g.scale(scale,-scale);g.fillStyle=ink;
      g.font='bold 34px sans-serif';g.textAlign='center';g.fillText(text,0,0);g.restore();
    }
    knobs.forEach((x,i)=>{
      g.save();g.translate(x,3.55);
      const shade=g.createRadialGradient(.21,-.61,1.06,.21,-.61,2.44);
      shade.addColorStop(0,'#29170cce');shade.addColorStop(1,'#35211200');rect(shade,-2.5,-3.3,5.4,6);
      for(let k=-5;k<=5;k++){
        const a=k*.452;
        g.save();g.rotate(a);rect(ink,-.046,1.76,.092,.29);g.restore();
        label(-2.39*Math.sin(a),2.39*Math.cos(a)-.17,5-k,.014);
      }
      g.restore();
      label(x,.74,['PRESENCE','BASS','MIDDLE','TREBLE','VOLUME I','VOLUME II','MASTER'][i]);
    });
    label(26.65,.74,'INPUTS');label(24.4,5.36,'II');label(29,5.36,'I');label(-31,.74,'POWER');label(-26.5,.74,'STANDBY');
    const lamp=g.createRadialGradient(-21.75,3.5,.3,-21.75,3.5,3);
    lamp.addColorStop(0,'#ff4400cc');lamp.addColorStop(1,'#ff330000');
    rect(lamp,-25,0,6,7);
  }
  if(head&&finish==='silver'){
    rect(gradient(0,7,[[0,'#1b243548'],[.47,'#e5e9f1be'],[.84,'#bdc5cc9b'],[1,'#848a9c5e']]),-36,0,72,7);
    rect('#e4e6ed',-36,6.74,72,.25);
  }
  rect(gradient(0,h,[[0,'#0009'],[.032,'#0000'],[.91,'#0000'],[1,'#000d']]),-36,0,72,h);
  const sideShade=g.createLinearGradient(-36,0,36,0);
  for(const [p,c] of [[0,'#000b'],[.035,'#0000'],[.95,'#0000'],[1,'#000c']])sideShade.addColorStop(p,c);
  rect(sideShade,-36,0,72,h);
  // Daylight lifts the cloth and the fascia out of the night-stage black.
  if(day)rect(head?'#b9bcc41c':'#a9acb424',-36,0,72,h);
  // Contact shadow of the raised plate. Its silhouette follows the mesh.
  const p=badge.attributes.position,offset=h*.5+(head?3.36:PLATE[1]);
  g.beginPath();
  for(let j=0;j<badge.index.count;j+=3){
    for(let i=0;i<3;i++){
      const k=badge.index.getX(j+i),x=(head?0:PLATE[0])+p.getX(k)+.19,y=offset+p.getY(k)-.46;
      if(i)g.lineTo(x,y);else g.moveTo(x,y);
    }
    g.closePath();
  }
  g.fillStyle='#070206cc';g.shadowBlur=.19*s;g.shadowColor='#030102';g.fill();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return new T.MeshBasicMaterial({name:head?'Amp head fascia':'Amp grille cloth',map,toneMapped:false,fog:false});
}

export function makeStack(software=false,finish='black',{daylight=false}={}){
  const group=new T.Group();group.name='Full stack · valve head and two 4×12 cabinets';
  const xyz=[],rgb=[],idx=[],dice=seeded(254);
  // All metal and leather pieces are lit in the same local space and merged.
  function put(g,tint,x,y,z,chrome=false){
    const p=g.attributes.position,n=g.attributes.normal,base=xyz.length/3,c=new T.Color(tint);
    for(let i=0;i<p.count;i++){
      const a=n.getX(i),b=n.getY(i),d=n.getZ(i);
      xyz.push(x+p.getX(i),y+p.getY(i),z+p.getZ(i));
      if(daylight){
        // Soft key from the front of the roof, sky fill from the audience.
        const key=Math.max(0,-.22*a+.8*b+.56*d),sky=.5+.5*b,wing=Math.max(0,.78*a+.2*b-.3*d);
        const power=chrome ? .2+.5*key+.2*sky+1.5*Math.pow(Math.max(0,b*.45+d*.89),10)+.3*Math.sin(13*b+4*a+2*d)**2:.42+.95*key+.3*sky+.25*Math.max(0,d);
        const k=power+.2*wing;
        rgb.push(c.r*k,c.g*k,c.b*(k+.03*sky));
        continue;
      }
      const key=Math.max(0,-.52*a+.82*b+.24*d);
      const rim=Math.max(0,.71*a+.45*b-.52*d);
      const power=chrome ? .17+.52*key+1.6*Math.pow(Math.max(0,b*.66+d*.75),10)+.42*Math.sin(13*b+4*a+2*d)**2:.54+1.2*key+.85*Math.max(0,-a*d);
      rgb.push(c.r*(power+.79*rim),c.g*(power+.24*rim),c.b*(power+.19*rim));
    }
    for(const j of g.index.array)idx.push(base+j);
  }
  const box=(x,y,z,w,h,d,c,metal=false)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,metal);
  const silver=0xd4c9b9,black=0x100d0f,gold=0xd8a255,cream=daylight?0xece8dc:0xd4c597;
  const disc=(x,y,z,r,depth,color,metal=false,N=12)=>{
    put(new T.CylinderGeometry(r,r,depth,N).rotateX(Math.PI/2),color,x,y,z,metal);
  };
  function screw(x,y,z,side=0,r=.22){
    const yaw=side*Math.PI/2;
    put(new T.CylinderGeometry(r*.78,r,.124,8).rotateX(Math.PI/2).rotateY(yaw),0xc7ab83,x,y,z,true);
    put(new T.BoxGeometry(r*1.25,r*.29,.029).rotateZ(dice()*Math.PI).rotateY(yaw),black,
      x+side*.071,y,z+(side===0 ? .071 : 0));
  }
  const leather={xyz:[],rgb:[],idx:[],uv:[]};
  // Project a sparse cube onto a rounded box. Only the front half of
  // the upper baffle tips back, starting between the two speaker rows.
  function casing(cy,head,tilt){
    const ext=head?[37.6,13.25,13.45]:[38,34.4,17.42],radius=1.44;
    const g=new T.BoxGeometry(2,2,2,7,8,7),p=g.attributes.position,n=g.attributes.normal;
    const q=new T.Vector3(),v=new T.Vector3(),guard=[],pins=[],gn=[],gi=[];
    const base=leather.xyz.length/3,depth=head?-2.45:-.45;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);
      const face=Math.abs(n.getX(i))?0:Math.abs(n.getY(i))?1:2;
      for(let j=0;j<3;j++){
        const a=v.getComponent(j),k=Math.round((1-Math.abs(a))*(j===1?4:3.5));
        v.setComponent(j,Math.sign(a)*(ext[j]-[0,.43,1.51,4.55,ext[j]][k]));
      }
      q.set(...ext).addScalar(-radius);
      const foot=v.clone().clamp(q.clone().negate(),q);
      v.sub(foot).normalize();n.setXYZ(i,v.x,v.y,v.z);
      const a=v.x,b=v.y,d=v.z;
      v.multiplyScalar(radius).add(foot);
      const corner=Math.abs(v.x)>ext[0]-4.6&&Math.abs(v.y)>ext[1]-4.6&&Math.abs(v.z)>ext[2]-4.6;
      pins.push(corner);
      guard.push(v.x+a*.128,v.y+b*.128,v.z+d*.128-(v.z>0?tilt*Math.max(0,v.y):0));
      gn.push(a,b,d);
      // Recess the baffle so even a long lens with a near clip at the
      // strings keeps depth precision between the wood and grille cloth.
      if(v.z>ext[2]-.01)v.z-=1.5;
      if(v.z>0)v.z-=tilt*Math.max(0,v.y);
      leather.xyz.push(v.x,cy+v.y,v.z+depth);
      leather.uv.push((face===0?v.z:v.x)/18,(face===1?v.z:cy+v.y)/18);
      const top=Math.max(0,b),key=Math.max(0,-a*.7+b*.86+d*.32);
      const hot=Math.pow(Math.max(0,-a*.71+b*.53+d*.44),5);
      const rim=Math.max(0,a*.6-d*.8),wear=(.65+.35*dice())*(.73+.27*(v.y/ext[1]));
      const shade=.011+.018*key+.018*top+.055*hot*wear;
      if(daylight){
        const sun=Math.max(0,-.22*a+.8*b+.56*d);
        const lift=(head&&finish==='silver'?5:1)*(.022+.034*sun+.03*top+.012*Math.max(0,d)+.05*hot*wear+.012*rim);
        leather.rgb.push(lift,lift*.97,lift*1.02);
      }else if(head&&finish==='silver'){
        const v=.145+.24*key+.14*rim+.31*hot*wear;
        leather.rgb.push(v,v*.986,v*.97);
      }else leather.rgb.push(shade+.018*rim,shade*.81+.008*rim,shade*.86+.013*rim);
    }
    for(let i=0;i<g.index.count;i+=3){
      const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2);
      leather.idx.push(a+base,b+base,c+base);
      if(pins[a]&&pins[b]&&pins[c]&&Math.sign(p.getX(a))===Math.sign(p.getX(b))&&
        Math.sign(p.getX(a))===Math.sign(p.getX(c))&&Math.sign(p.getZ(a))===Math.sign(p.getZ(b))&&
        Math.sign(p.getZ(a))===Math.sign(p.getZ(c)))gi.push(a,b,c);
    }
    // Thin cast corner shells follow the same slant as the upper cabinet.
    const caps=new T.BufferGeometry();
    caps.setAttribute('position',new T.Float32BufferAttribute(guard,3));
    caps.setAttribute('normal',new T.Float32BufferAttribute(gn,3));caps.setIndex(gi);
    put(caps,0x514943,0,cy,depth,true);
    for(const side of [-1,1])for(const end of [-1,1]){
      const y=cy+end*(ext[1]-3.2),z=depth+ext[2]-tilt*Math.max(0,y-cy);
      screw(side*(ext[0]-1.01),y,z+.09,0,.285);
      screw(side*(ext[0]-3.37),cy+end*(ext[1]-1.0),z+.087-(end>0?tilt*2.2:0),0,.285);
      screw(side*(ext[0]+.16),y,z-3.13,side,.28);
      screw(side*(ext[0]+.16),y,depth-ext[2]+3.15,side);
      // Short clusters of chips along the contact edges of the guards.
      for(let j=0;j<7;j++){
        const x=side*(ext[0]-1.65-dice()*2.5),dy=end*(ext[1]-.89-.6*dice());
        const worn=dice()<.6?0xb99974:0x301f18;
        const a=Math.sin(j*1.52)*.64;
        put(new T.PlaneGeometry(.09+dice()*.53,.055+dice()*.064).rotateZ(a),
          worn,x,cy+dy,depth+ext[2]+.16-tilt*Math.max(0,dy));
      }
      // Scuffed leading edges by the carry grips. The scratches follow
      // the cabinet side and stay fixed when the viewer walks around it.
      for(let j=0;j<12;j++){
        const yLocal=end*(2.5+dice()*(ext[1]-3.4));
        const zLocal=depth+ext[2]-1.58-dice()**3*3.1-tilt*Math.max(0,yLocal);
        const a=side*(1.3+.3*dice());
        put(new T.PlaneGeometry(.24+dice()*1.25,.04+dice()*.088).rotateZ(a).rotateY(side*Math.PI/2),
          dice()<.67?0x816952:0x42343a,side*(ext[0]+.052),cy+yLocal,zLocal);
      }
    }
  }
  const badge=insignia();
  const headBadge=finish==='major'?badge.clone().scale(.63,.63,1):badge;
  const grill=cloth(software,false,badge,finish,daylight),headPanel=cloth(software,true,headBadge,finish,daylight);
  function face(cy,z,head,tilt){
    const h=head?22:64,W=head?71:71.4;
    const g=new T.PlaneGeometry(W,h,1,2),p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,-tilt*Math.max(0,p.getY(i)));
    const panel=new T.Mesh(g,head?headPanel:grill);
    panel.position.set(0,cy,z);panel.name=head?'Brushed gold fascia':'Basket weave';group.add(panel);
    for(const side of [-1,1]){
      const dy=side*h/2;
      box(0,cy+dy,z+.17-tilt*Math.max(0,dy),W+.66,.58,.5,cream,true);
      for(const sign of [-1,1]){
        const a=sign>0?tilt:0;
        put(new T.BoxGeometry(.58,h/2*Math.hypot(1,a),.5).rotateX(-Math.atan(a)),
          cream,side*W/2,cy+sign*h/4,z+.17-a*h/4,true);
      }
    }
    const letters=(head?headBadge:badge).clone(),v=letters.attributes.position;
    for(let i=0;i<v.count;i++)v.setZ(i,v.getZ(i)-tilt*(head?Math.max(0,v.getY(i)):v.getY(i)));
    const lift=cy+(head?3.36:PLATE[1]),px=head?0:PLATE[0];
    const back=tilt*Math.max(0,head?0:PLATE[1]);
    put(letters.clone(),0x825c40,px+.032,lift-.11,z+.19-back);
    put(letters,0xf6f1e6,px,lift,z+.34-back);
  }
  for(const [cy,tilt] of [[35.9,0],[106.2,.173]]){
    casing(cy,false,tilt);face(cy,17.13,false,tilt);
    for(const side of [-1,1]){
      for(const z of [-13,12]){
        box(side*31.4,cy-35.15,z,5.6,1.5,5.6,black);
      }
      box(side*38,cy+1,-2,.42,14.4,16,0x43383b,true);
      box(side*38.21,cy+1,-2,.13,13.3,14.9,0x191315);
      box(side*38.31,cy+1,-2,.14,10.8,12.5,0x050407);
      put(new T.CylinderGeometry(1.05,1.05,13.7,10).rotateX(Math.PI/2),0x433e3b,side*38.26,cy+1,-2,true);
      for(const s of [-1,1])for(const k of [-1,1])screw(side*38.32,cy+1+5.9*s,-2+k*6.62,side,.29);
    }
    for(const x of [26.93,32.96])screw(x,cy-29,17.19,0,.12);
  }
  casing(155.25,true,0);face(155.45,11.33,true,0);
  const skin=new T.BufferGeometry();
  for(const [name,data,size] of [['position',leather.xyz,3],['color',leather.rgb,3],['uv',leather.uv,2]]){
    skin.setAttribute(name,new T.Float32BufferAttribute(data,size));
  }
  skin.setIndex(leather.idx);
  const cover=new T.Mesh(skin,new T.MeshBasicMaterial({name:'Amp black vinyl',map:vinyl(),vertexColors:true,toneMapped:false,fog:false}));
  cover.name='Black pebbled vinyl';group.add(cover);
  for(const side of [-1,1]){
    box(side*30,141.3,-2.4,5.8,1.4,20,black);
    box(side*12.3,168.8,-2.5,4.2,.65,3.9,silver,true);
    put(new T.CylinderGeometry(.4,.4,.22,8),black,side*13.4,169.14,-2.5);
  }
  const knots=[[-11,168.98],[-9,169.27],[-7.4,171.1],[-5.7,171.48],[5.7,171.48],[7.4,171.1],[9,169.27],[11,168.98]];
  for(let i=1;i<knots.length;i++){
    const [x,y]=knots[i-1],[u,v]=knots[i];
    put(new T.BoxGeometry(Math.hypot(u-x,v-y)+.26,1,3.5).rotateZ(Math.atan2(v-y,u-x)),0x221d21,(x+u)/2,(y+v)/2,-2.5);
  }
  for(let i=0;i<4;i++)box(0,155+i*2,-16,48,.85,.39,0x09090d);
  box(0,151.53,11.57,71,.34,.41,gold,true);
  knobs.forEach((x,i)=>{
    const a=angles[i];
    disc(x,148,11.64,1.63,.57,black,false,16);
    const barrel=new T.CylinderGeometry(1.43,1.53,1.38,software?24:48,1,true).rotateX(Math.PI/2);
    const p=barrel.attributes.position;
    for(let j=0;j<p.count;j++)if(j%2)p.setXYZ(j,.92*p.getX(j),.92*p.getY(j),p.getZ(j));
    barrel.computeVertexNormals();
    put(barrel,0x312c29,x,148,12.59,true);
    disc(x,148,13.36,1.29,.21,finish==='silver'?0xe3e0d9:0xffda8b,true,20);
    // Radial brushed finish on the turned metal cap.
    const base=xyz.length/3;
    xyz.push(x,148,13.54);rgb.push(.64,.36,.13);
    for(let j=0;j<28;j++){
      const angle=Math.PI*j/14,shine=.36+.83*Math.cos(angle-.45+.13*i)**6+.12*dice();
      xyz.push(x+1.145*Math.cos(angle),148+1.145*Math.sin(angle),13.53);
      rgb.push(shine,shine*(finish==='silver'?.96:.57),shine*(finish==='silver'?.91:.195));
      idx.push(base,base+j+1,base+1+(j+1)%28);
    }
    put(new T.BoxGeometry(.16,.88,.085).rotateZ(-a),black,x+.77*Math.sin(a),148+.77*Math.cos(a),13.58);
  });
  for(const x of [-34.02,33.96])screw(x,148,11.41,0,.37);
  const [x,y,z]=socket;
  for(const X of [x-4.6,x]){
    disc(X,y,z-.32,.91,.2,black);
    disc(X,y,z-.18,.795,.25,silver,true,6);
    disc(X,y,z-.065,.57,.13,0xd9d3ca,true,16);
    disc(X,y,z-.002,.345,.015,0x0a0808,false,16);
  }
  for(const x of [-31,-26.5]){
    box(x,148,11.78,2.85,3.92,.86,black);
    const red=x===-31;
    put(new T.BoxGeometry(1.95,3,.69).rotateX(.24),red?0xe0230a:0x3c2e28,x,148,12.27);
    box(x,149.22,12.94,1.78,.094,.1,red?0xffba70:0x957e68);
    for(let i=0;i<3;i++)box(x,147.2+i*.32,12.45+i*.08,1.68,.092,.08,red?0xff531e:0x574b47);
  }
  disc(-21.75,148,11.58,1.06,.53,black);
  disc(-21.75,148,11.96,.89,.26,silver,true);
  put(new T.SphereGeometry(.73,16,6).scale(1,1,.62),0xff390c,-21.75,148,12.05);
  disc(-21.81,148.095,12.48,.42,.09,0xffbc41,false,14);
  disc(-21.99,148.24,12.54,.21,.08,0xfff0a3,false,10);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);
  const hardware=new T.Mesh(g,new T.MeshBasicMaterial({name:'Amp hardware',vertexColors:true,toneMapped:false,fog:false}));
  hardware.name='Black vinyl, leather strap, recessed grips and gold controls';
  group.add(hardware);
  return group;
}

