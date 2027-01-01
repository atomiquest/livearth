// Shared builder for the festival stage rig (stage-rig.js, rig-crowd.js).
// Everything is merged static geometry with its daylight shading baked into
// vertex colours, drawn unlit by both renderers. Colours are given as sRGB
// bytes (values above 255 are allowed and roll off softly to white).
import * as T from 'three';
const {sin,cos,PI,min,max,exp,round,hypot}=Math;
const SHOULDER=212;
const display=Float32Array.from({length:1024},(_,i)=>{
  const v=i<SHOULDER?i:SHOULDER+(255-SHOULDER)*(1-exp((SHOULDER-i)/(255-SHOULDER)));
  return new T.Color(v/255,0,0).convertSRGBToLinear().r;
});
export const clamp=x=>max(0,min(1,x));
export const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
export const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
// One unlit material for every baked batch of the rig.
export const paint=new T.MeshBasicMaterial({name:'rig baked paint',vertexColors:true,toneMapped:false,fog:false,side:T.DoubleSide});
// Open-air daylight: a bright overcast dome plus a soft sun from high
// behind the audience, so surfaces that face the crowd and the sky are lit.
const SUN=new T.Vector3(-.28,.74,.61).normalize();
export function daylight(nx,ny,nz){
  return .36+.30*(.5+.5*ny)+.40*max(0,nx*SUN.x+ny*SUN.y+nz*SUN.z);
}
export function createBatch(){
  let P=[],C=[],I=[],M=null,N=null;
  const p=new T.Vector3(),n=new T.Vector3();
  // A vertex in the current transform. Colour is sRGB bytes times k.
  function vert(x,y,z,c,k=1){
    if(M){p.set(x,y,z).applyMatrix4(M);P.push(p.x,p.y,p.z);}else P.push(x,y,z);
    C.push(c[0]*k,c[1]*k,c[2]*k);
    return P.length/3-1;
  }
  const tri=(a,b,c)=>{I.push(a,b,c)};
  const quad=(a,b,c,d)=>{I.push(a,b,c,a,c,d)};
  // Daylight on a local normal, turned by the current transform.
  function shade(nx,ny,nz){
    if(N){n.set(nx,ny,nz).applyMatrix3(N).normalize();return daylight(n.x,n.y,n.z);}
    return daylight(nx,ny,nz);
  }
  // Run fn with a placement matrix (rotation and translation only).
  function at(matrix,fn){
    const m0=M,n0=N;
    M=m0?m0.clone().multiply(matrix):matrix;N=new T.Matrix3().setFromMatrix4(M);
    fn();M=m0;N=n0;
  }
  // Flat quad from four corners with one colour each (or one for all).
  function rect(a,b,c,d,ca,cb=ca,cc=ca,cd=ca,k=1){
    quad(vert(...a,ca,k),vert(...b,cb,k),vert(...c,cc,k),vert(...d,cd,k));
  }
  // Axis-aligned box by centre and size, flat-shaded per face. gain scales
  // the whole box, foot darkens the bottom edge of the side faces, skip is a
  // string of faces to leave out: any of x X y Y z Z (lower case = negative side).
  const FACES=[['X',[1,0,0],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],['x',[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],
    ['Y',[0,1,0],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]],['y',[0,-1,0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],
    ['Z',[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],['z',[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]]];
  function box(x,y,z,w,h,d,c,{gain=1,foot=1,skip='',flat=false}={}){
    for(const [id,nm,corners] of FACES){
      if(skip.includes(id))continue;
      const k=gain*(flat?1:shade(...nm)),ids=[];
      for(const q of corners)ids.push(vert(x+q[0]*w/2,y+q[1]*h/2,z+q[2]*d/2,c,k*(q[1]<0&&nm[1]===0?foot:1)));
      quad(...ids);
    }
  }
  // Round or polygonal bar between two points, smooth-shaded around.
  // cb is an optional second colour for the far end.
  function tube(a,b,r,sides,c,gain=1,cb=c,rb=r,cap=false){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=hypot(dx,dy,dz)||1;
    const d=[dx/len,dy/len,dz/len];
    let u=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];
    // u = normalise(u - d(u.d)), v = d x u
    const ud=u[0]*d[0]+u[1]*d[1]+u[2]*d[2];
    u=[u[0]-d[0]*ud,u[1]-d[1]*ud,u[2]-d[2]*ud];
    const ul=hypot(...u);u=u.map(q=>q/ul);
    const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
    const base=P.length/3;
    for(let e=0;e<2;e++){
      const o=e?b:a,rr=e?rb:r,col=e?cb:c;
      for(let j=0;j<sides;j++){
        const ang=(j+.5)*2*PI/sides,co=cos(ang),si=sin(ang);
        const nx=u[0]*co+v[0]*si,ny=u[1]*co+v[1]*si,nz=u[2]*co+v[2]*si;
        vert(o[0]+rr*nx,o[1]+rr*ny,o[2]+rr*nz,col,gain*shade(nx,ny,nz));
      }
    }
    for(let j=0;j<sides;j++){const k=(j+1)%sides;quad(base+j,base+k,base+sides+k,base+sides+j);}
    if(cap){
      const m=vert(b[0],b[1],b[2],cb,gain*shade(...d));
      for(let j=0;j<sides;j++)tri(m,base+sides+j,base+sides+(j+1)%sides);
    }
    return {d,u,v};
  }
  // Flat disc (fan) facing nm, centre colour to edge colour, unshaded: lenses.
  function disc(o,nm,r,sides,cc,ce,k=1){
    const l=hypot(...nm),d=nm.map(q=>q/l);
    let u=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];
    const ud=u[0]*d[0]+u[1]*d[1]+u[2]*d[2];
    u=[u[0]-d[0]*ud,u[1]-d[1]*ud,u[2]-d[2]*ud];
    const ul=hypot(...u);u=u.map(q=>q/ul);
    const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
    const m=vert(o[0],o[1],o[2],cc,k),base=P.length/3;
    for(let j=0;j<sides;j++){
      const ang=(j+.5)*2*PI/sides,co=cos(ang)*r,si=sin(ang)*r;
      vert(o[0]+u[0]*co+v[0]*si,o[1]+u[1]*co+v[1]*si,o[2]+u[2]*co+v[2]*si,ce,k);
    }
    for(let j=0;j<sides;j++)tri(m,base+j,base+(j+1)%sides);
  }
  // Regular grid surface: point(u,v,i,j) returns [x,y,z,r,g,b].
  function patch(cols,rows,point){
    const base=P.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const q=point(i/cols,j/rows,i,j);
      vert(q[0],q[1],q[2],[q[3],q[4],q[5]]);
      const k=base+j*(cols+1)+i;
      if(i&&j)quad(k-cols-2,k-cols-1,k,k-1);
    }
  }
  const count=()=>I.length/3;
  // Close the batch into one mesh and start a new one.
  function finish(name,material=paint){
    if(!I.length)return null;
    const g=new T.BufferGeometry(),rgb=new Float32Array(C.length);
    for(let i=0;i<C.length;i++)rgb[i]=display[min(1023,max(0,round(C[i])))];
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    g.setIndex(P.length/3>65535?new T.BufferAttribute(new Uint32Array(I),1):new T.BufferAttribute(new Uint16Array(I),1));
    g.computeBoundingSphere();g.computeBoundingBox();
    const mesh=new T.Mesh(g,material);mesh.name=name;
    P=[];C=[];I=[];
    return mesh;
  }
  return {vert,tri,quad,rect,box,tube,disc,patch,at,shade,count,finish};
}
