// Distant backdrop: the bowl of a stadium around the stage, its roof ring and
// a pale, bright overcast sky, with the covered pitch between. A soft
// suggestion only: no lettering, no boards with words. World centimetres.
import * as T from 'three';
import {STAGE} from './stage-spec.js';
const {sin,cos,PI,sqrt,max,min,exp,hypot}=Math,TAU=2*PI;
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
export const GROUND=STAGE.floorY-STAGE.deckHeight;
// Plan of the bowl: a rounded rectangle (superellipse of power 4) whose near
// end lies behind the drum wall. It encloses the rig's whole audience field.
export const BOWL={x:STAGE.centreX,z:2500,ax:3350,az:4200,power:4};
const N=120;
// Parameter angles of N+1 points equally spaced along the pitch edge, and
// the direction of each from centre stage as a fraction of a turn.
const RIM=(()=>{
  const fine=2400,e=2/BOWL.power,at=a=>[BOWL.ax*Math.sign(sin(a))*Math.abs(sin(a))**e,BOWL.az*Math.sign(cos(a))*Math.abs(cos(a))**e];
  const len=[0];
  for(let i=1;i<=fine;i++){const p=at((i-1)/fine*TAU),q=at(i/fine*TAU);len.push(len[i-1]+hypot(q[0]-p[0],q[1]-p[1]));}
  const out=[];
  for(let i=0,k=0;i<=N;i++){
    const want=len[fine]*i/N;while(k<fine-1&&len[k+1]<want)k++;
    const a=(k+(want-len[k])/(len[k+1]-len[k]||1))/fine*TAU;
    out.push({s:Math.sign(sin(a))*Math.abs(sin(a))**e,c:Math.sign(cos(a))*Math.abs(cos(a))**e});
  }
  return out;
})();
// Texture u of the point of the bowl seen from centre stage in direction x,z.
function bearing(dx,dz){
  let best=0,score=-2;
  RIM.forEach((r,i)=>{const x=BOWL.x+BOWL.ax*r.s,z=BOWL.z+BOWL.az*r.c,l=hypot(x,z),d=(x*dx+z*dz)/(l*hypot(dx,dz));if(d>score){score=d;best=i;}});
  return best/N;
}
// Section through the stands from the pitch wall to the zenith:
// [offset outward from the pitch edge, height above the ground, texture v].
const SECTION=[
  [0,0,0],[0,95,.02],          // pitch wall
  [1250,760,.26],              // lower tier
  [1262,1010,.30],             // concourse and boxes
  [2450,1900,.54],             // upper tier
  [2450,2150,.56],             // back wall under the roof
  [1500,2330,.65],[350,2500,.74], // underside of the roof, cantilevered inward
  [330,2590,.76],              // white fascia at the roof's inner edge
];
const SKY_STEPS=7,SKY_RISE=3300;

function paintBowl(software){
  const c=document.createElement('canvas'),W=software?1024:2048,H=software?384:768;
  c.width=W;c.height=H;
  const g=c.getContext('2d',{alpha:false});
  g.scale(W/2048,H/768);
  const Y=v=>768*(1-v),dice=rng(7711),span=(a,b)=>a+(b-a)*dice();
  // u runs along the pitch edge: 0 at the far end of the pitch, .5 behind the stage.
  const sunU=bearing(-.461,.348),litU=bearing(.461,-.348);
  // Sky: milky and bright, whitest near the roof line and toward the sun.
  const sky=g.createLinearGradient(0,0,0,Y(.76));
  sky.addColorStop(0,'#cfdbe8');sky.addColorStop(.45,'#dde5ee');sky.addColorStop(1,'#f1f2f0');
  g.fillStyle=sky;g.fillRect(0,0,2048,Y(.76));
  for(let i=0;i<70;i++){
    const x=span(0,2048),y=span(0,Y(.78)),rx=span(60,260),ry=span(8,30);
    for(const dx of [-2048,0,2048]){
      const cl=g.createRadialGradient(x+dx,y,0,x+dx,y,rx);
      const tone=dice()<.6?'255,255,255':'186,198,212';
      cl.addColorStop(0,'rgba('+tone+',.2)');cl.addColorStop(1,'rgba('+tone+',0)');
      g.save();g.translate(0,y);g.scale(1,ry/rx);g.translate(0,-y);g.fillStyle=cl;g.fillRect(x+dx-rx,y-rx,2*rx,2*rx);g.restore();
    }
  }
  for(const dx of [-2048,0,2048]){
    const x=sunU*2048+dx,glow=g.createRadialGradient(x,Y(.9),0,x,Y(.9),520);
    glow.addColorStop(0,'#fffdf4cc');glow.addColorStop(.25,'#fffaea66');glow.addColorStop(1,'#fff8e600');
    g.fillStyle=glow;g.fillRect(x-520,0,1040,Y(.76));
  }
  // Roof underside: pale panels over dark trusses, darker toward the back wall.
  const roof=g.createLinearGradient(0,Y(.74),0,Y(.56));
  roof.addColorStop(0,'#d3d8dc');roof.addColorStop(.3,'#aeb5bc');roof.addColorStop(1,'#666d77');
  g.fillStyle=roof;g.fillRect(0,Y(.74),2048,Y(.56)-Y(.74));
  for(let i=0;i<120;i++){
    const x=(i+.5)*2048/120;
    g.fillStyle=i%4?'#3d444d55':'#30363faa';g.fillRect(x-(i%4?.8:1.6),Y(.74),i%4?1.6:3.2,Y(.56)-Y(.74));
  }
  for(const v of [.61,.66,.705]){g.fillStyle='#39404966';g.fillRect(0,Y(v),2048,1.6);}
  g.fillStyle='#f3f4f3';g.fillRect(0,Y(.762),2048,Y(.738)-Y(.762));
  g.fillStyle='#8e959d';g.fillRect(0,Y(.741),2048,2);
  g.fillStyle='#3f454e';g.fillRect(0,Y(.56),2048,Y(.54)-Y(.56));
  // Two tiers of seats. Tiny flecks stand in for a full house.
  function tier(v0,v1,shade){
    const y0=Y(v1),h=Y(v0)-Y(v1);
    const tone=g.createLinearGradient(0,y0,0,y0+h);
    tone.addColorStop(0,shade?'#4d525c':'#6e737c');tone.addColorStop(1,shade?'#737984':'#989da5');
    g.fillStyle=tone;g.fillRect(0,y0,2048,h);
    const crowd=['#e9e7e2','#e9e7e2','#c8cad0','#b9463f','#d9d3c2','#3c5f9a','#e2c453','#2c2d33','#2c2d33','#c89f86','#7d8a96'];
    for(let i=0;i<30000;i++){
      const x=span(0,2048),y=y0+span(0,h),k=(y-y0)/h;
      g.globalAlpha=(shade?.3:.42)+.4*k;
      g.fillStyle=crowd[Math.floor(span(0,crowd.length))];
      g.fillRect(x,y,span(.9,2.2),span(.8,1.7));
    }
    g.globalAlpha=1;
    for(let y=y0+3;y<y0+h;y+=5.5){g.fillStyle='#22262d30';g.fillRect(0,y,2048,1);}
    for(let i=0;i<60;i++){
      const x=(i+.5)*2048/60;
      g.fillStyle='#c9cdd255';g.fillRect(x-1,y0,2,h);
      g.fillStyle='#1c1f25cc';g.fillRect(x-6,y0+h*.52,12,h*.09);
    }
    const veil=g.createLinearGradient(0,y0,0,y0+h);
    veil.addColorStop(0,'#1d232dac');veil.addColorStop(.6,'#1d232d38');veil.addColorStop(1,'#1d232d00');
    g.fillStyle=veil;g.fillRect(0,y0,2048,h);
  }
  tier(.30,.54,true);tier(.02,.26,false);
  // Between the tiers: a dark band of glass with pale parapets.
  g.fillStyle='#2b3038';g.fillRect(0,Y(.30),2048,Y(.26)-Y(.30));
  g.fillStyle='#cfd3d6';g.fillRect(0,Y(.30),2048,2.2);g.fillRect(0,Y(.262),2048,2.2);
  for(let i=0;i<220;i++){g.fillStyle=dice()<.5?'#ffe9c05a':'#b9cbe04a';g.fillRect(span(0,2048),Y(.292)+span(2,18),span(3,9),2);}
  // Pitch wall: plain panels in muted colours.
  g.fillStyle='#5a606a';g.fillRect(0,Y(.02),2048,Y(0)-Y(.02));
  for(let x=0;x<2048;x+=32){
    const k=dice();
    g.fillStyle=k<.12?'#7d4a48':k<.5?'#c9cbcc':k<.62?'#44536b':'#565b64';g.fillRect(x+1,Y(.02)+2,30,Y(0)-Y(.02)-3);
  }
  // Hazy sun on the stands that face it (audience-right and behind the stage),
  // and a little atmosphere over everything far away.
  for(const dx of [-2048,0,2048]){
    const x=litU*2048+dx,warm=g.createRadialGradient(x,Y(.1),0,x,Y(.1),560);
    warm.addColorStop(0,'#fff0d04a');warm.addColorStop(1,'#fff0d000');
    g.save();g.translate(0,Y(.1));g.scale(1,.42);g.translate(0,-Y(.1));g.fillStyle=warm;g.fillRect(x-560,Y(.1)-560,1120,1120);g.restore();
  }
  g.fillStyle='#dfe6ee30';g.fillRect(0,Y(.56),2048,Y(0)-Y(.56));
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;map.anisotropy=4;
  return map;
}

// The covered pitch from above, with a standing crowd beyond the pit. The
// crowd is painted large and reduced, so that each texel is a blend of a few
// people and a grazing view reads as a soft sea of heads, not as noise.
function paintPitch(software,region){
  const W=software?512:1024,H=Math.round(W*(region.z1-region.z0)/(region.x1-region.x0));
  const big=document.createElement('canvas');big.width=2*W;big.height=2*H;
  const g=big.getContext('2d',{alpha:false});
  g.scale(2*W/(region.x1-region.x0),2*H/(region.z1-region.z0));g.translate(-region.x0,-region.z0);
  const dice=rng(2207),span=(a,b)=>a+(b-a)*dice();
  g.fillStyle='#878b90';g.fillRect(region.x0,region.z0,region.x1-region.x0,region.z1-region.z0);
  for(let z=region.z0;z<region.z1;z+=180)for(let x=region.x0;x<region.x1;x+=180){
    g.fillStyle='rgba(20,24,30,'+span(0,.1).toFixed(3)+')';g.fillRect(x,z,179,179);
  }
  // Heads and shoulders, densest toward the stage. The pit, the wings and the
  // ground behind the stage stay clear.
  const front=STAGE.frontZ+190,half=STAGE.halfWidth+180;
  g.fillStyle='#3d3936';g.fillRect(region.x0,front,region.x1-region.x0,region.z1-front);
  const coat=['#a3a09a','#a3a09a','#7f3833','#374a70','#9c8844','#27282c','#27282c','#646f79','#4a5f49','#b1aea8','#534d49'];
  const hair=['#30261f','#43342a','#6b5138','#a99262','#232326','#8a8a8c'];
  for(let i=0;i<(software?52000:90000);i++){
    const x=span(region.x0,region.x1),z=span(front,region.z1);
    const e=((x-BOWL.x)/(BOWL.ax-30))**BOWL.power+((z-BOWL.z)/(BOWL.az-30))**BOWL.power;
    if(e>1)continue;
    const thin=(z-front)/(region.z1-front);
    if(dice()<.25+thin*thin*.3)continue;
    g.fillStyle=coat[Math.floor(span(0,coat.length))];g.fillRect(x-14,z-9,28,19);
    g.fillStyle=hair[Math.floor(span(0,hair.length))];g.fillRect(x-7,z-7,14,13);
  }
  // Broad drifts of tone: flags of sunlight, denser and thinner patches.
  for(let i=0;i<90;i++){
    const x=span(region.x0,region.x1),z=span(front,region.z1),r=span(150,520),pale=dice()<.5;
    const drift=g.createRadialGradient(x,z,0,x,z,r);
    drift.addColorStop(0,pale?'rgba(226,220,208,.1)':'rgba(30,32,40,.16)');drift.addColorStop(1,pale?'rgba(236,232,222,0)':'rgba(30,32,40,0)');
    g.fillStyle=drift;g.fillRect(x-r,z-r,2*r,2*r);
  }
  const haze=g.createLinearGradient(0,front,0,region.z1);
  haze.addColorStop(0,'#dfe5ec00');haze.addColorStop(.5,'#dfe5ec08');haze.addColorStop(1,'#dfe5ec30');
  g.fillStyle=haze;g.fillRect(region.x0,front,region.x1-region.x0,region.z1-front);
  g.fillStyle='#2f3136';g.fillRect(-half,STAGE.backZ-260,2*half+60,front-190-STAGE.backZ+260);
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const small=c.getContext('2d',{alpha:false});
  small.imageSmoothingEnabled=true;small.imageSmoothingQuality='high';
  small.drawImage(big,0,0,W,H);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function makeStadium(software=false){
  const group=new T.Group();group.name='Stadium and sky';
  const rows=[];
  for(const [s,h,v] of SECTION)rows.push([BOWL.ax+s,BOWL.az+s,h,v]);
  const [edge,top]=[SECTION.at(-1)[0],SECTION.at(-1)[1]];
  for(let j=1;j<=SKY_STEPS;j++){
    const a=j/SKY_STEPS*PI/2,k=cos(a);
    rows.push([(BOWL.ax+edge)*k,(BOWL.az+edge)*k,top+SKY_RISE*sin(a),.76+.24*j/SKY_STEPS]);
  }
  const pos=[],uv=[],ix=[];
  rows.forEach(([rx,rz,h,v],j)=>{
    for(let i=0;i<=N;i++){
      pos.push(BOWL.x+rx*RIM[i].s,GROUND+h,BOWL.z+rz*RIM[i].c);uv.push(i/N,v);
      if(j&&i<N){const k=j*(N+1)+i;ix.push(k-N-1,k-N,k,k-N,k+1,k);}
    }
  });
  const shell=new T.BufferGeometry();
  shell.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2));shell.setIndex(ix);
  const bowl=new T.Mesh(shell,new T.MeshBasicMaterial({name:'Stadium stands, roof and sky',map:paintBowl(software),side:T.DoubleSide,toneMapped:false,fog:false}));
  bowl.name='Stadium stands, roof and sky';bowl.frustumCulled=false;group.add(bowl);
  // Ground under the crowd, a touch below any ground another part lays down.
  const region={x0:BOWL.x-BOWL.ax,x1:BOWL.x+BOWL.ax,z0:BOWL.z-BOWL.az,z1:BOWL.z+BOWL.az};
  const gp=[],gu=[],gi=[],rings=6;
  for(let j=0;j<=rings;j++)for(let i=0;i<=N;i++){
    const k=sqrt(j/rings)*1.004,x=BOWL.x+BOWL.ax*k*RIM[i].s,z=BOWL.z+BOWL.az*k*RIM[i].c;
    gp.push(x,GROUND-2,z);gu.push((x-region.x0)/(2*BOWL.ax),1-(z-region.z0)/(2*BOWL.az));
    if(j&&i<N){const q=j*(N+1)+i;gi.push(q-N-1,q,q-N,q-N,q,q+1);}
  }
  const flat=new T.BufferGeometry();
  flat.setAttribute('position',new T.Float32BufferAttribute(gp,3));
  flat.setAttribute('uv',new T.Float32BufferAttribute(gu,2));flat.setIndex(gi);
  const pitch=new T.Mesh(flat,new T.MeshBasicMaterial({name:'Covered pitch and far crowd',map:paintPitch(software,region),side:T.DoubleSide,toneMapped:false,fog:false}));
  pitch.name='Covered pitch and far crowd';group.add(pitch);
  return {group};
}
