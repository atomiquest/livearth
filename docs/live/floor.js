import * as T from 'three';
import {STAGE,ZONES} from './stage-spec.js';

// Black festival deck in world centimetres: worn matte panels, spike tape,
// cable runs and scraps of paper, in open shade under hazy daylight. Contact
// shadows are baked from the real geometry of every prop that stands on it.
const X0=STAGE.centreX-STAGE.halfWidth,X1=STAGE.centreX+STAGE.halfWidth,Z0=STAGE.backZ,Z1=STAGE.frontZ;
// The middle of the deck keeps small marks under the low camera. It is
// aligned with the outer grid so every point has a single surface.
const NEAR={x0:-290,x1:350,z0:-320,z1:320};
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

// Top-down occupancy of everything within 45 cm of the deck. Lower parts
// weigh more, so feet and castors read darker than overhanging cabinets.
function footprints(props,y,region,W,H){
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d'),sx=W/(region.x1-region.x0),sz=H/(region.z1-region.z0);
  const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),P=[a,b,d];
  for(const prop of props){
    prop.updateWorldMatrix(true,true);
    prop.traverse(o=>{
      if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||!o.geometry?.attributes.position||o.visible===false)return;
      const pos=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:pos.count,m=o.matrixWorld;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      const box=o.geometry.boundingBox.clone().applyMatrix4(m);
      if(box.min.y>y+45||box.max.y<y+2||box.max.x<region.x0||box.min.x>region.x1||box.max.z<region.z0||box.min.z>region.z1)return;
      for(let i=0;i<n;i+=3){
        let low=1e9,high=-1e9;
        for(let k=0;k<3;k++){
          P[k].fromBufferAttribute(pos,ix?ix.getX(i+k):i+k).applyMatrix4(m);
          low=Math.min(low,P[k].y);high=Math.max(high,P[k].y);
        }
        // Skip what is flat on the boards, far above them, or a floor of its own.
        if(low>y+45||high<y+2)continue;
        const area=Math.abs((b.x-a.x)*(d.z-a.z)-(b.z-a.z)*(d.x-a.x))/2;
        if(area>60000||area<.02)continue;
        g.fillStyle='rgba(0,0,0,'+(.95-.6*Math.max(0,low-y)/45).toFixed(3)+')';
        g.beginPath();
        g.moveTo((a.x-region.x0)*sx,(a.z-region.z0)*sz);
        g.lineTo((b.x-region.x0)*sx,(b.z-region.z0)*sz);
        g.lineTo((d.x-region.x0)*sx,(d.z-region.z0)*sz);
        g.fill();
      }
    });
  }
  return c;
}
// Portable blur: reduce, then let bilinear filtering spread the result.
function soften(src,factor){
  let w=src.width,h=src.height,cur=src;
  for(let f=factor;f>1;f/=2){
    w=Math.max(2,Math.round(w/2));h=Math.max(2,Math.round(h/2));
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(cur,0,0,w,h);cur=c;
  }
  return cur;
}

function paint(region,W,H,props,lead,level,fine){
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d',{alpha:false});
  const w=region.x1-region.x0,d=region.z1-region.z0,unit=W/w;
  g.scale(unit,H/d);g.translate(-region.x0,-region.z0);
  // Every mark below is in world x,z with a fixed seed, so the two texel
  // densities agree where they meet.
  const dice=rng(5187);
  const span=(a,b)=>a+(b-a)*dice();
  // Open shade: brightest at the downstage lip under the sky, darker upstage.
  const base=g.createLinearGradient(0,Z0,0,Z1);
  base.addColorStop(0,'#2a2c31');base.addColorStop(.45,'#383b41');base.addColorStop(.86,'#484b52');base.addColorStop(1,'#54575e');
  g.fillStyle=base;g.fillRect(X0,Z0,X1-X0,Z1-Z0);
  // 122 x 244 cm sheets, each a slightly different black, with fine seams.
  for(let z=Z0,row=0;z<Z1;z+=122,row++){
    for(let x=X0-(row%2)*122;x<X1;x+=244){
      const v=dice();
      g.fillStyle=v<.5?'rgba(8,9,12,'+(.16*v).toFixed(3)+')':'rgba(214,219,230,'+(.05*(v-.5)).toFixed(3)+')';
      g.fillRect(x,z,244,122);
      g.fillStyle='#0c0d1066';g.fillRect(x,z,244,.5);g.fillRect(x,z,.5,122);
      g.fillStyle='#aab0bd17';g.fillRect(x,z+.5,244,.35);g.fillRect(x+.5,z,.35,122);
    }
  }
  // Glow off the lamps of the drum wall, low on the upstage boards.
  const wall=g.createLinearGradient(0,Z0,0,Z0+330);
  wall.addColorStop(0,'#ff8f7030');wall.addColorStop(.3,'#ffb8a01c');wall.addColorStop(1,'#ffb8a000');
  g.fillStyle=wall;g.fillRect(X0,Z0,X1-X0,330);
  // Dull, dusty patches where people and cases have crossed the deck.
  for(let i=0;i<150;i++){
    const centre=dice()<.6,x=centre?span(-420,480):span(X0,X1),z=centre?span(-260,400):span(Z0,Z1);
    const rx=span(25,120),rz=span(12,60),a=span(0,3.14),pale=dice()<.62;
    const smudge=g.createRadialGradient(0,0,0,0,0,1);
    smudge.addColorStop(0,pale?'rgba(190,196,208,'+span(.02,.065).toFixed(3)+')':'rgba(6,7,10,'+span(.05,.15).toFixed(3)+')');
    smudge.addColorStop(1,pale?'rgba(190,196,208,0)':'rgba(6,7,10,0)');
    g.save();g.translate(x,z);g.rotate(a);g.scale(rx,rz);g.fillStyle=smudge;g.fillRect(-1,-1,2,2);g.restore();
  }
  // Short scratches and dusty heel marks. Only the near texture can show them.
  const marks=fine?1500:420;
  for(let i=0;i<marks;i++){
    const x=fine?span(region.x0,region.x1):span(X0,X1),z=fine?span(region.z0,region.z1):span(Z0,Z1),a=span(0,3.14),l=span(2,fine?16:30);
    g.beginPath();g.moveTo(x,z);g.lineTo(x+l*Math.cos(a),z+l*Math.sin(a));
    g.lineWidth=fine?span(.12,.45):span(.6,1.1);g.strokeStyle=dice()<.66?'rgba(206,210,220,'+span(.03,.1).toFixed(3)+')':'rgba(5,6,9,'+span(.08,.22).toFixed(3)+')';g.stroke();
  }
  const marker=rng(911);
  const rnd=(a,b)=>a+(b-a)*marker();
  // Safety lines along the downstage lip and the wings.
  g.fillStyle='#d8d9d6c8';g.fillRect(X0+40,Z1-16,X1-X0-80,4.5);
  g.fillStyle='#d8d9d688';g.fillRect(X0+40,Z1-30,X1-X0-80,2.5);
  for(const x of [X0+22,X1-26])g.fillRect(x,Z0+60,4,Z1-Z0-90);
  // Painted cable runs for the distant views: mic and monitor lines to the
  // wings, a loom along the front of the risers, two long arcs across the deck.
  function run(points,width,dark='#08090bd8'){
    g.lineCap='round';g.lineJoin='round';
    for(const [col,wd,off] of [['#00000050',width*2.6,.5],[dark,width,0],['#8e939c40',width*.3,-.22*width]]){
      g.beginPath();
      points.forEach(([x,z],i)=>{
        if(!i)g.moveTo(x+off,z+off);
        else{const [px,pz]=points[i-1];g.quadraticCurveTo(px+off,pz+off,(px+x)/2+off,(pz+z)/2+off);}
      });
      const [lx,lz]=points.at(-1);g.lineTo(lx+off,lz+off);
      g.lineWidth=Math.max(wd,1.1/unit);g.strokeStyle=col;g.stroke();
    }
  }
  const cable=fine?1.1:2.2,WZ=ZONES.wedges.z;
  run([[X0+80,WZ+62],[-700,WZ+58],[-380,WZ+66],[-120,WZ+52],[160,WZ+60],[470,WZ+50],[820,WZ+64],[X1-80,WZ+56]],cable*1.5);
  run([[-560,WZ-10],[-470,150],[-300,40],[-110,-60],[-60,-190],[-140,-330]],cable);
  run([[640,WZ+20],[560,120],[470,-40],[430,-200],[400,-330]],cable);
  run([[-860,-250],[-600,-190],[-330,-205],[-120,-190],[160,-196],[330,-250],[620,-230],[900,-280]],cable*1.3);
  run([[-1000,60],[-700,-30],[-420,-70],[-200,-40]],cable);
  run([[990,-120],[760,90],[520,210],[300,WZ+34]],cable);
  // Black gaffer tape holding the looms down: slightly glossier than the deck.
  for(let i=0;i<22;i++){
    const x=rnd(-900,960),z=rnd(-260,WZ+70),a=rnd(-.5,.5)+(marker()<.5?0:1.57);
    g.save();g.translate(x,z);g.rotate(a);
    g.fillStyle='#0a0b0dcc';g.fillRect(-rnd(10,26),-2.5,rnd(24,52),5);
    g.fillStyle='#b5bac42a';g.fillRect(-14,-2.5,30,1.1);g.restore();
  }
  // Spike marks: crosses, corners and tees of coloured tape at every position.
  const tapes=['#dddbd3','#dddbd3','#dddbd3','#dddbd3','#e6ca35','#e6ca35','#e6ca35','#e07a30','#8fce48','#e2638c'];
  function spike(x,z,kind,col,a,size=11){
    g.save();g.translate(x,z);g.rotate(a);g.fillStyle=col;
    g.fillRect(-size/2,-1.2,size,2.4);
    if(kind===0)g.fillRect(-1.2,-size/2,2.4,size);
    else if(kind===1)g.fillRect(-size/2,-1.2,2.4,size*.8);
    else if(kind===2)g.fillRect(-1.2,-1.2,2.4,size*.7);
    g.fillStyle='#0000002e';g.fillRect(-size/2,.7,size,.5);
    g.restore();
  }
  for(let i=0;i<52;i++){
    const centre=marker()<.55;
    spike(centre?rnd(-520,600):rnd(X0+60,X1-60),centre?rnd(-200,WZ+40):rnd(Z0+90,Z1-40),Math.floor(rnd(0,4)),tapes[Math.floor(rnd(0,tapes.length))],rnd(-.3,.3)+(marker()<.3?.78:0),rnd(7,12));
  }
  // Corner marks for the road case and the risers.
  const [cx,cz]=ZONES.guitarCase.c,[cw,cd]=ZONES.guitarCase.size;
  for(const s of [-1,1])for(const t of [-1,1])spike(cx+s*(cw/2+3),cz+t*(cd/2+3),1,'#f0d231',s>0?(t>0?3.14:1.57):(t>0?-1.57:0),9);
  const [rx,rz]=ZONES.drumRiser.c,[rw,rd]=ZONES.drumRiser.size;
  for(const s of [-1,1])spike(rx+s*(rw/2+5),rz+rd/2+5,1,'#e9e7df',s>0?3.14:-1.57,14);
  // Scraps of paper and torn tape. Thickest downstage, as in the photographs.
  const litter=rng(3391),lit=(a,b)=>a+(b-a)*litter();
  for(let i=0;i<300;i++){
    const u=litter(),x=lit(-1,1)*(u<.7?560:1150)+30,z=u<.7?lit(-120,Z1-34):lit(Z0+120,Z1-30),s=lit(1.4,5),a=lit(0,6.28),tone=litter();
    g.save();g.translate(x,z);g.rotate(a);
    g.fillStyle=tone<.8?'#dcdbd4':tone<.9?'#dcc83c':'#b9b7b0';
    g.globalAlpha=lit(.5,.9);
    g.beginPath();g.moveTo(-s*.5,-s*.3);g.lineTo(s*.45,-s*lit(.2,.4));g.lineTo(s*lit(.3,.55),s*.3);g.lineTo(-s*lit(.3,.5),s*lit(.2,.35));g.closePath();g.fill();
    g.restore();
  }
  // Set lists and cue sheets by the monitors. Ruled lines only, no writing.
  for(const [x,z,a] of [[-250,WZ-58,.2],[38,WZ-64,-.12],[210,WZ-52,.4],[262,-268,-.3],[-205,-262,.1],[128,66,-.7]]){
    g.save();g.translate(x,z);g.rotate(a);
    g.fillStyle='#00000040';g.fillRect(-10,-14.2,21.6,30);
    g.fillStyle='#ecebe5';g.fillRect(-10.5,-14.85,21,29.7);
    g.fillStyle='#55575c';for(let i=0;i<11;i++)g.fillRect(-8,-11.5+2.3*i,7+9*((i*7919)%13)/13,.55);
    g.restore();
  }
  // Contact shadows. A tight one under each foot and a broad, faint one that
  // slips away from the high sun (toward +x and upstage).
  if(props.length){
    const mask=footprints(props,level,region,Math.round(W/2),Math.round(H/2));
    const cm=mask.width/w;
    g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    const tight=soften(mask,Math.max(1,2**Math.round(Math.log2(5*cm)))),broad=soften(mask,Math.max(2,2**Math.round(Math.log2(34*cm))));
    g.globalAlpha=.5;g.drawImage(broad,9*unit,-7*unit,W,H);
    g.globalAlpha=.42;g.drawImage(broad,0,0,W,H);
    g.globalAlpha=.8;g.drawImage(tight,0,0,W,H);
    g.restore();
  }
  // Only the length of guitar cable that rests on the deck casts a contact line.
  function shadow(blur,offsetX,offsetZ,alpha,draw){
    g.save();g.translate(-4000,0);
    g.shadowColor='rgba(4,5,8,'+alpha+')';g.shadowBlur=blur*unit;
    g.shadowOffsetX=unit*(4000+offsetX);g.shadowOffsetY=unit*offsetZ;
    g.fillStyle=g.strokeStyle='#000';draw();g.restore();
  }
  if(lead?.length){
    const trace=(start,end,wd)=>{
      g.lineWidth=wd;g.lineCap='round';g.lineJoin='round';g.beginPath();
      for(let i=start;i<=end;i++){const p=lead[i];if(i===start)g.moveTo(p.x,p.z);else g.lineTo(p.x,p.z);}
      g.stroke();
    };
    const first=lead.findIndex(p=>p.y<level+.65),last=lead.findLastIndex(p=>p.y<level+.65);
    if(first>=0){
      shadow(1.5,.6,-.45,.55,()=>trace(first,last,1.3));
      shadow(.3,.14,-.1,.7,()=>trace(first,last,.84));
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// `props` are the groups whose geometry stands on the deck, `lead` the points
// of the guitar cable. The skirt below the lip belongs to the rig.
export function makeFloor(y,props=[],lead=null,software=false){
  const floor=new T.Group();floor.name='Stage deck';
  const xs=[],zs=[];
  const cut=(list,a,b,n)=>{for(let i=0;i<n;i++)list.push(a+(b-a)*i/n)};
  cut(xs,X0,NEAR.x0,15);cut(xs,NEAR.x0,NEAR.x1,10);cut(xs,NEAR.x1,X1,15);xs.push(X1);
  cut(zs,Z0,NEAR.z0,5);cut(zs,NEAR.z0,NEAR.z1,10);cut(zs,NEAR.z1,Z1,2);zs.push(Z1);
  function sheet(name,region,inner,W,H,fine){
    const pos=[],uv=[],ix=[],id=new Map();
    const vert=(i,j)=>{
      const k=i+j*xs.length;
      if(!id.has(k)){
        id.set(k,pos.length/3);pos.push(xs[i],y,zs[j]);
        uv.push((xs[i]-region.x0)/(region.x1-region.x0),1-(zs[j]-region.z0)/(region.z1-region.z0));
      }
      return id.get(k);
    };
    for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
      const mx=(xs[i]+xs[i+1])/2,mz=(zs[j]+zs[j+1])/2;
      const near=mx>NEAR.x0&&mx<NEAR.x1&&mz>NEAR.z0&&mz<NEAR.z1;
      if(near!==inner)continue;
      const a=vert(i,j),b=vert(i+1,j),c=vert(i+1,j+1),d=vert(i,j+1);
      ix.push(a,d,c,a,c,b);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
    const mat=new T.MeshBasicMaterial({name,map:paint(region,W,H,props,lead,y,fine),toneMapped:false,fog:false});
    const mesh=new T.Mesh(geo,mat);mesh.name=name;floor.add(mesh);
  }
  const q=software?1:2;
  sheet('Black stage deck',{x0:X0,x1:X1,z0:Z0,z1:Z1},false,1024*q,Math.round(1024*q*(Z1-Z0)/(X1-X0)/2)*2,false);
  sheet('Black stage deck, centre',NEAR,true,1024*q,1024*q,true);
  return floor;
}
