// Guitar cable. A quarter-inch plug sits in the recessed jack on the front of
// the body, the lead crosses the padded lid, drops over the front edge of the
// road case and runs across the deck to the guitar amplifier. Distances in cm.
import * as T from 'three';
import {ZONES} from './stage-spec.js';
// The two screws of the guitar's jack plate, world x,z: the cable starts between them.
const JACK_SCREWS=[[-3.54,6.84],[-7.9,12.48]];
// The socket sits on the steep wall of the recessed jack plate, 0.66 cm from
// the middle of the plate toward the controls and half a centimetre below the
// top of the body, and points 37 degrees up the ramp toward the rim.
const [[jx1,jz1],[jx2,jz2]]=JACK_SCREWS,jl=Math.hypot(jx2-jx1,jz2-jz1),ux=(jx2-jx1)/jl,uz=(jz2-jz1)/jl;
const axis=new T.Vector3(ux*.796,.605,uz*.796).normalize();
const tip=new T.Vector3((jx1+jx2)/2-.66*ux,-.5,(jz1+jz2)/2-.66*uz).addScaledVector(axis,-.05);
const boot=5.5,radius=.343;
const point=(p,d,t)=>p.clone().addScaledVector(d,t);
// Hazy daylight: high soft sun from audience-left, sky over the open front.
const sun=new T.Vector3(-.461,.816,.348);

// Both connectors share a machined nickel housing, insulating band, crimp,
// and flexible strain relief. The pin extends inside the actual input.
function plugs(ends,software){
  const steel=0xc4bdb4,nickel=0xe6ded0,ridge=0x938981,black=0x19171a,rubber=0x342e2e,red=0xb7b2aa;
  const profile=[
    [-.37,.3175,steel],[.05,.3175,steel],[.05,.50,nickel],[.12,.555,nickel],
    [.24,.555,steel],[.28,.527,ridge],[.30,.60,steel],[.39,.637,nickel],
    [.55,.637,steel],[.57,.62,black],[.64,.62,black],[.67,.637,nickel],
    [1.01,.637,steel],[1.05,.628,ridge],[1.13,.636,steel],[2.43,.636,steel],
    [2.50,.65,nickel],[2.67,.65,steel],[2.74,.612,ridge],[2.75,.615,black],
    [2.86,.612,black],[2.88,.62,red],[3.17,.62,red],[3.2,.615,black],
    [3.39,.61,rubber],[3.54,.56,rubber]
  ];
  for(let i=0;i<5;i++){
    const t=3.55+i*.32,r=.56-i*.031;
    profile.push([t,r,black],[t+.09,r-.058,black],[t+.12,r,rubber],[t+.27,r,rubber]);
  }
  profile.push([5.18,.41,black],[5.41,.4,rubber],[boot,.36,black],[boot,.31,black]);
  const vertices=[],colors=[],index=[],n=software?12:20;
  const brass=profile.findIndex(x=>x[0]===2.75);
  for(const [p,d] of ends){
    const u=new T.Vector3().crossVectors(d,new T.Vector3(0,1,0)).normalize();
    const v=new T.Vector3().crossVectors(d,u);
    profile.forEach(([at,r,c],j)=>{
      for(let i=0;i<n;i++){
        const angle=i*2*Math.PI/n;
        const normal=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
        const xyz=point(p,d,at).addScaledVector(normal,r);
        const rgb=new T.Color(c);
        // Turned metal under an overcast sky: a broad band of sky, a narrow sun.
        const up=.5+.5*normal.y,key=Math.max(0,normal.dot(sun));
        const l=j<brass ? .3+.5*up+.22*key+.5*Math.max(0,Math.cos(angle*3+.4))**12 : .42+.42*up+.3*key;
        rgb.multiplyScalar(l);
        const k=vertices.length/3,m=i===n-1?k-i:k+1;
        vertices.push(...xyz.toArray());colors.push(...rgb.toArray());
        if(j)index.push(k-n,m-n,k,m-n,m,k);
      }
    });
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(index);
  // Both ends share one mesh, lit once like the rest of the set.
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({name:'Nickel instrument plugs',vertexColors:true,toneMapped:false,fog:false}));
  mesh.name='Nickel instrument plugs';return mesh;
}

// `amp` is the world position {x,y,z} of the input jack on the guitar head,
// whose panel faces the audience (+z). Returns evenly spaced points along
// the lead for the contact shadow on the deck.
export function plugIn(root,amp,floor,software){
  const input=new T.Vector3(amp.x,amp.y,amp.z),outward=new T.Vector3(0,0,1);
  const A=point(tip,axis,boot),B=point(input,outward,boot),low=floor+radius;
  const pad=-4.4+radius,[cx,cz]=ZONES.guitarCase.c,[,cd]=ZONES.guitarCase.size,lip=cz+cd/2;
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const atFloor=(x,z,h=0)=>v(x,low+h,z);
  // The hanging section in front of the stack, as fractions of the drop.
  const drop=input.y-low;
  const hang=(left,down,forward)=>v(input.x-left,input.y-down*drop,input.z+forward);
  // Where the run across the deck turns toward the amplifier.
  const run=k=>{
    const x=140+(input.x-10-140)*k,z=22+(input.z+70-22)*k;
    return atFloor(x+34*Math.sin(Math.PI*k)*(1-k),z+22*Math.sin(Math.PI*k));
  };
  const path=[
    // Clear of the body's rim, then down onto the felt.
    point(A,axis,-.14),point(A,axis,.9),v(-10.1,3.5,15.5),v(-11.9,2.05,17.9),
    v(-13.25,-1.1,19.75),v(-14.3,-3.45,21.5),v(-15.3,pad,23.4),v(-16.2,pad,25.4),
    // Over the rolled edge of the lid and past the lid seam.
    v(-16.8,pad-.22,lip+.15),v(-17.25,-6.3,lip+1.35),v(-17.9,-11.5,lip+2.1),
    v(-19.0,-32,lip+3.2),v(-20.6,-62,lip+4.2),
    atFloor(-22.3,lip+5.3,8.6),atFloor(-24.2,lip+6.8,3.1),atFloor(-27.6,lip+8.6,.7),atFloor(-32.4,lip+9.6),
    // A loose coil at the bridge end of the case, clear of its castors.
    atFloor(-44,lip+7.6),atFloor(-60,lip-.5),atFloor(-70.5,lip-14),atFloor(-72.5,lip-30),
    atFloor(-66,lip-42.5),atFloor(-53.5,lip-45.5),atFloor(-43.5,lip-39),atFloor(-41.5,lip-27.5),
    atFloor(-46.5,lip-16.5),atFloor(-57.5,lip-10.5),atFloor(-66.5,lip-11.3,.3),atFloor(-70.5,lip-14,.76),
    atFloor(-74,lip-17,.3),atFloor(-79.5,lip-13.5),
    // Slack along the front of the case, then away upstage to the stacks.
    atFloor(-76,lip+6),atFloor(-52,lip+22),atFloor(-12,lip+28),atFloor(36,lip+23),
    atFloor(84,lip+27),atFloor(118,lip+16),run(0),run(.25),run(.5),run(.75),run(1),
    // Ease off the boards and into the nearly vertical gravity drop.
    hang(9.4,1,30.5),hang(8.7,.989,26.8),hang(8.1,.965,23.9),
    hang(7.5,.917,21.5),hang(6.6,.783,18.8),hang(4.5,.498,16.9),
    hang(1.7,.204,15.6),hang(.68,.079,15.1),hang(.25,.039,14.3),
    hang(.08,.016,12.6),hang(0,.004,10.1),point(B,outward,1.76),
    point(B,outward,.54),point(B,outward,-.14)
  ];
  const curve=new T.CatmullRomCurve3(path,false,'centripetal');
  const raw=curve.getPoint.bind(curve);
  curve.getPoint=(t,out)=>{const p=raw(t,out);p.y=Math.max(low,p.y);return p};
  curve.arcLengthDivisions=1728;
  const tubing=new T.TubeGeometry(curve,software?560:760,radius,software?6:8,false);
  // Matte black rubber: a soft line of sky along the top, darker underneath.
  const {position,normal}=tubing.attributes;
  const colors=new Float32Array(position.count*3);
  const dark=new T.Color(0x0d0e10),lit=new T.Color(0x5d6168),col=new T.Color();
  for(let i=0;i<position.count;i++){
    const up=.5+.5*normal.getY(i);
    const key=Math.max(0,normal.getX(i)*sun.x+normal.getY(i)*sun.y+normal.getZ(i)*sun.z);
    col.copy(dark).lerp(lit,.16*up+.5*up*up*up+.3*key**4).toArray(colors,i*3);
  }
  tubing.setAttribute('color',new T.BufferAttribute(colors,3));
  const wire=new T.Mesh(tubing,new T.MeshBasicMaterial({name:'Instrument cable',vertexColors:true,toneMapped:false,fog:false}));
  wire.name='Instrument cable';root.add(wire,plugs([[tip,axis],[input,outward]],software));
  return curve.getSpacedPoints(760);
}
