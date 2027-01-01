// The festival audience: low-poly people facing the stage (toward -Z),
// merged into a few static batches with per-figure colours baked into the
// vertices. Near the barrier they have rounder heads and raised arms; further
// back they are heads and shoulders only. Heads stay below deck level.
import * as T from 'three';
import {createBatch,rng,smooth} from './rig-batch.js';
const {sin,cos,PI,min,max,floor,hypot}=Math;
const SHIRTS=[[226,222,212,3],[172,174,178,2],[40,40,44,3],[50,60,90,2],[92,114,150,2],[166,56,50,1.3],[64,94,72,1],
  [152,140,106,1],[150,178,204,1],[204,178,88,.5],[198,134,152,.5],[106,80,64,1],[120,128,136,1.5],[84,72,104,.6]];
const SKIN=[[226,182,152],[208,162,130],[238,200,172],[214,170,140],[162,114,86],[112,78,60]];
const HAIR=[[42,32,26],[72,50,34],[24,22,22],[52,40,30],[152,118,72],[198,172,112],[124,120,116],[124,58,32]];
const CAPS=[[232,230,224],[178,44,40],[44,54,84],[30,30,34],[158,146,112],[226,198,84]];
const TROUSERS=[[52,62,88],[38,38,42],[86,98,122],[92,84,70],[60,58,56]];
const SHIRT_TOTAL=SHIRTS.reduce((s,c)=>s+c[3],0);
// Arm shapes: elbow and hand offsets from the shoulder as [out, up, forward].
const ARMS={
  up:[[5,25,5],[3,51,9]],
  vee:[[13,23,3],[25,46,5]],
  clap:[[9,25,8],[-15,47,13]],
  reach:[[4,13,21],[1,31,43]],
  fist:[[9,22,-2],[6,47,2]],
  wave:[[15,19,4],[31,37,6]],
};
const POSES=[[],[],[],[],['up','up'],['vee','vee'],['clap','clap'],['reach','reach'],[null,'fist'],['up',null],
  [null,'reach'],['wave',null],[null,'wave'],['fist','up'],['reach','up']];
// ground: Y of the field. z0..z1: depth of the crowd. half: half width.
// centre: X of the stage centre line. nearZ: where the simpler tier starts.
export function makeCrowd({ground,centre,z0,z1,half,nearZ,pit=[],seed=4107}){
  const group=new T.Group();group.name='Rig crowd';
  const rnd=rng(seed);
  const pick=list=>list[floor(rnd()*list.length)];
  function shirt(){
    let r=rnd()*SHIRT_TOTAL;
    for(const c of SHIRTS){r-=c[3];if(r<=0)return c;}
    return SHIRTS[0];
  }
  const mute=(c,k)=>{const g=.3*c[0]+.59*c[1]+.11*c[2];return [g+(c[0]-g)*k,g+(c[1]-g)*k,g+(c[2]-g)*k];};
  // Light falls off into the press of bodies below the shoulders.
  const well=y=>.34+.66*smooth(88,158,y);
  let people=0;
  function figure(b,x,z,H,yaw,near,legs,pose,lean,sides=near){
    people++;
    const co=cos(yaw),si=sin(yaw);
    const sh=mute(shirt(),.86),skin=pick(SKIN),hair=pick(HAIR),capped=rnd()<.11,cap=pick(CAPS);
    const crown=capped?cap:hair,tone=.86+.28*rnd();
    // Local to world: x right, y up from the ground, f forward (toward the stage).
    const W=(lx,ly,f,c,k)=>b.vert(x+lx*co+(f+lean*(ly-90)*.01)*si,ground+ly,z+lx*si-(f+lean*(ly-90)*.01)*co,c,k*tone);
    const S=H-23,hw=19+5*rnd(),hd=9.5+2*rnd(),B=H*.44;
    // Torso: shoulders down to the hips, darker toward the bottom.
    const t=[];
    for(const [sx,sz] of [[-1,1],[1,1],[1,-1],[-1,-1]])t.push(W(sx*hw,S,sz*hd,sh,sz>0?1.02:.9));
    const u=[];
    for(const [sx,sz] of [[-1,1],[1,1],[1,-1],[-1,-1]])u.push(W(sx*hw*.82,B,sz*hd*.95,sh,well(B)*.9));
    b.quad(t[0],t[1],t[2],t[3]);
    b.quad(u[0],u[1],t[1],t[0]);b.quad(u[2],u[3],t[3],t[2]);
    if(sides||legs){b.quad(u[1],u[2],t[2],t[1]);b.quad(u[3],u[0],t[0],t[3]);}
    if(legs){
      const tr=pick(TROUSERS),l=[];
      for(const [sx,sz] of [[-1,1],[1,1],[1,-1],[-1,-1]])l.push(W(sx*hw*.7,0,sz*hd*.8,tr,.36));
      const w=[];
      for(const [sx,sz] of [[-1,1],[1,1],[1,-1],[-1,-1]])w.push(W(sx*hw*.82,B,sz*hd*.95,tr,.62));
      for(let i=0;i<4;i++)b.quad(l[i],l[(i+1)%4],w[(i+1)%4],w[i]);
    }
    // Head: hair or a cap on top and behind, skin on the side facing the stage.
    const hx=1.5*(rnd()-.5),hf=2+2*rnd();
    if(near){
      // A crown point over two rings of five; the open neck sits on the shoulders.
      const top=W(hx,H,hf-.5,crown,1.14),r1=[],r2=[];
      for(let k=0;k<5;k++){
        const a=k*2*PI/5,lx=sin(a),f=cos(a),front=k===0,side=k===1||k===4;
        r1.push(W(hx+7.3*lx,H-5.5,hf+8.4*f,front&&!capped?skin:crown,front?1.04:1.07));
        r2.push(W(hx+6.5*lx,H-21.5,hf+1+7.6*f,front||side?skin:hair,front?.98:side?.9:.82));
      }
      for(let k=0;k<5;k++){
        const j=(k+1)%5;
        b.tri(top,r1[k],r1[j]);b.quad(r1[k],r2[k],r2[j],r1[j]);
      }
      if(capped){
        const a=W(hx-6,H-6,hf+7.6,cap,.95),c=W(hx+6,H-6,hf+7.6,cap,.95),d=W(hx+5,H-7.5,hf+17.5,cap,.82),e=W(hx-5,H-7.5,hf+17.5,cap,.82);
        b.quad(a,c,d,e);
      }
    }else{
      // The same in four sides: twelve triangles.
      const top=W(hx,H,hf,crown,1.14),r1=[],r2=[];
      for(let k=0;k<4;k++){
        const a=(k+.5)*PI/2,lx=sin(a),f=cos(a),front=k===0||k===3;
        r1.push(W(hx+9.4*lx,H-5.5,hf+10.6*f,crown,front?1.02:1.06));
        r2.push(W(hx+8.6*lx,H-21.5,hf+1+9.8*f,front?skin:hair,front?.96:.84));
      }
      for(let k=0;k<4;k++){
        const j=(k+1)%4;
        b.tri(top,r1[k],r1[j]);b.quad(r1[k],r2[k],r2[j],r1[j]);
      }
    }
    // Raised arms: three-sided, sleeve at the shoulder, bare from the elbow.
    for(let s=0;s<2;s++){
      const kind=pose[s];if(!kind)continue;
      const side=s?1:-1,[e,h]=ARMS[kind],j=()=>6*(rnd()-.5);
      const sleeve=rnd()<.3?sh:skin;
      const p0=[side*(hw-2),S-3,0],p1=[side*(hw-2+e[0]+j()),S-3+e[1]+j(),e[2]+j()],p2=[side*(hw-2+h[0]+j()),S-3+h[1]+j(),h[2]+j()];
      const rings=[];
      for(const [q,r,c,k] of [[p0,5,sh,1],[p1,3.9,sleeve,1.02],[p2,3.6,skin,1.08]]){
        const ring=[];
        for(let i=0;i<3;i++){
          const a=i*2*PI/3+.4;
          ring.push(W(q[0]+r*cos(a),q[1]+.35*r*sin(a)*side,q[2]+r*sin(a),c,k*(.9+.12*i)));
        }
        rings.push(ring);
      }
      for(let g=0;g<2;g++)for(let i=0;i<3;i++){const n=(i+1)%3;b.quad(rings[g][i],rings[g][n],rings[g+1][n],rings[g+1][i]);}
      b.tri(rings[2][0],rings[2][1],rings[2][2]);
    }
  }
  // Jittered rows, staggered, opening out with distance from the stage.
  // Batches are split across the width and by depth so the renderers can
  // cull the parts of the field that are out of view.
  const COLS=4,bands=[[z0,nearZ],[nearZ,(nearZ+z1)/2],[(nearZ+z1)/2,z1]];
  const batches=bands.map(()=>Array.from({length:COLS},()=>createBatch()));
  let row=0;
  for(let z=z0;z<z1;row++){
    const far=smooth(nearZ-100,z1,z),dx=65+46*far,dz=69+46*far;
    const near=z<nearZ,band=z<nearZ?0:z<(nearZ+z1)/2?1:2;
    const n=floor(2*half/dx);
    for(let i=0;i<=n;i++){
      const lx=-half+(i+(row%2?.5:0)+.56*(rnd()-.5))*dx;
      const edge=Math.abs(lx)/half;
      const r1=rnd(),r2=rnd(),r3=rnd(),r4=rnd(),r5=rnd();
      if(edge>1||r1<smooth(.9,1.02,edge)*.8)continue;
      const fz=z+.5*(r2-.5)*dz;
      const H=151+26*r3-(r4<.12?9:0);
      const live=near?.48:.26-.16*far;
      const pose=r5<live?POSES[4+floor(rnd()*(POSES.length-4))]:POSES[0];
      const b=batches[band][min(COLS-1,floor((lx+half)/(2*half)*COLS))];
      const rim=row<2||z+dz>=z1||edge>.93;
      figure(b,centre+lx,fz,H,.5*(rnd()-.5)+.12*lx/half,near,rim,pose,8*(rnd()-.3),band<2);
    }
    z+=dz;
  }
  let triangles=0;
  bands.forEach((_,j)=>batches[j].forEach((b,i)=>{
    triangles+=b.count();
    const m=b.finish('Rig crowd, '+['front','middle','back'][j]+' block '+(i+1));
    if(m)group.add(m);
  }));
  // A few people standing in the pit between the stage and the barrier.
  if(pit.length){
    const b=createBatch();
    for(const [px,pz,yaw] of pit)figure(b,px,pz,160+16*rnd(),yaw,true,true,POSES[0],0);
    triangles+=b.count();
    group.add(b.finish('Rig pit crew'));
  }
  group.userData={people,triangles};
  return group;
}
// A tile of heads seen from above for the ground between the figures and the
// distant field. Dark, low contrast, so it reads as more people in shadow.
export function crowdCarpet(size=512,seed=977){
  const c=document.createElement('canvas');c.width=c.height=size;
  const g=c.getContext('2d'),rnd=rng(seed);
  g.fillStyle='#4c4541';g.fillRect(0,0,size,size);
  const pick=list=>list[floor(rnd()*list.length)];
  // Pulled toward the ground tone so the tile does not sparkle when it is far away.
  const BASE=[76,69,65],hex=(c,k)=>'rgb('+c.slice(0,3).map((v,i)=>Math.round(min(255,.58*v*k+.42*BASE[i]))).join(',')+')';
  // 1 tile = 12 m, so a head is about 10 px across at 512.
  const s=size/512,n=900;
  for(let i=0;i<n;i++){
    const x=rnd()*size,y=rnd()*size,sh=pick(SHIRTS),k=.8+.3*rnd();
    const crown=rnd()<.12?pick(CAPS):pick(HAIR),skin=pick(SKIN);
    for(const ox of [-size,0,size])for(const oy of [-size,0,size]){
      g.fillStyle=hex(sh,k*.8);
      g.beginPath();g.ellipse(x+ox,y+oy,10.5*s,5.2*s,0,0,2*PI);g.fill();
      g.fillStyle=hex(crown,k+.1);
      g.beginPath();g.ellipse(x+ox,y+oy-1.5*s,4.4*s,4.9*s,0,0,2*PI);g.fill();
      g.fillStyle=hex(skin,k);
      g.beginPath();g.ellipse(x+ox,y+oy-5*s,3.1*s,1.7*s,0,0,2*PI);g.fill();
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}
