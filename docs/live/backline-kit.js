// Shared builder for the festival backline. Every prop is modelled in
// centimetres above the stage deck (Y = 0 is the deck), lit once with the
// same daylight-plus-overhead-wash model and merged into a few meshes with
// baked vertex colours. Nothing here depends on the scene lights.
import * as T from 'three';
const {sin,cos,max,min,exp,pow,abs,PI,round}=Math;
export const TAU=2*PI;
export const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
export const clamp=x=>max(0,min(1,x));
export const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
// Display bytes (0 to 255, with a soft shoulder above 198 for bright metal)
// to the linear values three.js expects in a colour attribute.
const lut=Float32Array.from({length:512},(_,i)=>{
  const v=(i<198?i:198+57*(1-exp((198-i)/57)))/255;
  return v<=.04045?v/12.92:pow((v+.055)/1.055,2.4);
});
export const lin=v=>lut[min(511,max(0,round(v)))];
// Open-air stage in daylight: a broad soft key from the front of the roof,
// sky fill from the audience side and a little bounce from the wings.
// n is the world normal, h the height above whatever the prop stands on and
// reach the height over which the contact shadow fades out.
// metal > 0 adds fixed glints, metal < 0 leaves the colour unlit.
export function shade(nx,ny,nz,h,c,metal=0,out=[0,0,0],reach=24){
  if(metal<0){out[0]=c[0];out[1]=c[1];out[2]=c[2];return out;}
  const sun=max(0,-.22*nx+.80*ny+.56*nz),sky=.5+.5*ny,front=max(0,nz);
  const wing=max(0,.78*nx+.2*ny-.3*nz)+.5*max(0,-.8*nx-.2*nz);
  const ground=.58+.42*smooth(-1,reach,h);
  let k=.15+.25*sky+.47*sun+.15*front+.08*wing,glint=0;
  if(metal>0){
    glint=metal*(64*pow(sky,4)+150*pow(max(0,.45*ny+.89*nz),10)+48*pow(cos(14*nx-4*ny+9*nz),8));
    k*=1-.3*metal;
  }
  out[0]=(c[0]*(k+.035*sun)+glint)*ground;
  out[1]=(c[1]*(k+.012*sun)+glint)*ground;
  out[2]=(c[2]*(k+.05*sky*(1-sun))+glint*1.06)*ground;
  return out;
}
// Open daylight for gear standing in the wings, outside the shade of the
// roof: soft direct sun from high over audience-left (the SUN of stage.js)
// and a bright overcast sky. Same arguments as shade().
export function daylight(nx,ny,nz,h,c,metal=0,out=[0,0,0],reach=24){
  if(metal<0){out[0]=c[0];out[1]=c[1];out[2]=c[2];return out;}
  const sun=max(0,-.461*nx+.816*ny+.348*nz),sky=.5+.5*ny;
  const ground=.6+.4*smooth(-1,reach,h);
  let k=.27+.50*sun+.22*sky+.06*max(0,nz),glint=0;
  if(metal>0){
    glint=metal*(70*pow(sky,4)+120*pow(sun,6)+44*pow(cos(14*nx-4*ny+9*nz),8));
    k*=1-.25*metal;
  }
  out[0]=(c[0]*(k+.03*sun)+glint)*ground;
  out[1]=(c[1]*(k+.012*sun)+glint)*ground;
  out[2]=(c[2]*(k+.04*sky*(1-sun))+glint*1.05)*ground;
  return out;
}
// Collects shaded geometry and turns it into one mesh. With a map the
// baked colour multiplies the texture.
export function createBatch(){
  const xyz=[],rgb=[],uv=[],idx=[];
  const p=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3(),I=new T.Matrix4(),out=[0,0,0];
  // c is [r,g,b] in display bytes or a function of the local position.
  // opt.ground: height of the supporting surface, opt.reach: height of the
  // contact shadow (small props use a few centimetres). opt.ao(x,y,z): local
  // occlusion factor. opt.lit(n,p,c,out): replaces the standard shading.
  // opt.model: a light model with the arguments of shade() (see daylight).
  function add(geo,matrix,c,metal=0,opt={}){
    const A=geo.attributes,base=xyz.length/3,m=matrix||I,ground=opt.ground??0;
    if(!A.normal)geo.computeVertexNormals();
    nm.getNormalMatrix(m);
    const paint=typeof c==='function';
    for(let i=0;i<A.position.count;i++){
      p.fromBufferAttribute(A.position,i);
      const col=paint?c(p.x,p.y,p.z,i):c,local=opt.ao?opt.ao(p.x,p.y,p.z,i):1;
      n.fromBufferAttribute(A.normal,i).applyMatrix3(nm).normalize();
      p.applyMatrix4(m);
      xyz.push(p.x,p.y,p.z);
      if(opt.lit)opt.lit(n,p,col,out,i);else (opt.model||shade)(n.x,n.y,n.z,p.y-ground,col,metal,out,opt.reach);
      rgb.push(lin(out[0]*local),lin(out[1]*local),lin(out[2]*local));
      if(A.uv)uv.push(A.uv.getX(i),A.uv.getY(i));else uv.push(0,0);
    }
    if(geo.index)for(let i=0;i<geo.index.count;i++)idx.push(base+geo.index.getX(i));
    else for(let i=0;i<A.position.count;i++)idx.push(base+i);
    geo.dispose();
  }
  function mesh(name,map=null){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    if(map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);
    const material=new T.MeshBasicMaterial({name:name+' (baked)',vertexColors:true,map,side:T.DoubleSide,toneMapped:false,fog:false});
    const o=new T.Mesh(g,material);o.name=name;
    xyz.length=rgb.length=uv.length=idx.length=0;
    return o;
  }
  return {add,mesh,get triangles(){return idx.length/3}};
}
// A placed prop: local coordinates with the origin at its footprint on the
// supporting surface, yaw about Y. Helpers add primitives to the batch.
export function frame(batch,x=0,y=0,z=0,yaw=0){
  return place(batch,new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z),y,yaw,24);
}
function place(batch,M,ground,yaw,reach,model){
  const opt={ground,reach,model},up=new T.Vector3(0,1,0);
  const at=(px,py,pz)=>new T.Matrix4().makeTranslation(px,py,pz).premultiply(M);
  const f={
    M,x:M.elements[12],y:M.elements[13],z:M.elements[14],yaw,batch,
    geo:(g,px,py,pz,c,metal=0,extra)=>batch.add(g,at(px,py,pz),c,metal,extra?{...opt,...extra}:opt),
    box:(px,py,pz,w,h,d,c,metal=0)=>f.geo(new T.BoxGeometry(w,h,d),px,py,pz,c,metal),
    cyl:(px,py,pz,r,h,c,metal=0,N=10,r2=r,open=false)=>f.geo(new T.CylinderGeometry(r,r2,h,N,1,open),px,py,pz,c,metal),
    // Disc or drum lying along local Z (a knob, a jack, a lens).
    dial:(px,py,pz,r,h,c,metal=0,N=12,r2=r)=>f.geo(new T.CylinderGeometry(r,r2,h,N).rotateX(PI/2),px,py,pz,c,metal),
    ball:(px,py,pz,r,c,metal=0,N=8)=>f.geo(new T.SphereGeometry(r,N,max(4,N>>1)),px,py,pz,c,metal),
    bar(a,b,r,c,metal=.6,N=6,r2=r){
      const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);
      const g=new T.CylinderGeometry(r2,r,d.length(),N,1,true);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()));
      f.geo(g,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,c,metal);
    },
    // Rubber cable through local points. Kept just above the surface.
    tube(points,r,c,metal=.05,sides=5,steps=points.length*4){
      const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
      const g=new T.TubeGeometry(curve,steps,r,sides),q=g.attributes.position;
      for(let i=0;i<q.count;i++)q.setY(i,max(.05,q.getY(i)));
      g.computeVertexNormals();
      f.geo(g,0,0,0,c,metal);
    },
    lathe(px,py,pz,profile,N,c,metal=0,extra){
      f.geo(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),N),px,py,pz,c,metal,extra);
    },
    world:(px,py,pz)=>new T.Vector3(px,py,pz).applyMatrix4(M),
    // A frame nested in this one, turned by `a` about its own Y. It keeps
    // the parent's ground level unless it sits on something (stand=true).
    child:(px,py,pz,a=0,stand=true)=>{
      const m=at(px,py,pz).multiply(new T.Matrix4().makeRotationY(a));
      return place(batch,m,stand?m.elements[13]:ground,yaw+a,reach,model);
    },
    // The same frame leaning back: +Z rises by `angle`.
    tilt:angle=>place(batch,M.clone().multiply(new T.Matrix4().makeRotationX(-angle)),ground,yaw,reach,model),
    // The same frame for small things: the contact shadow is only r high.
    small:(r=4)=>place(batch,M,ground,yaw,r,model),
    // The same frame in open daylight (see daylight) instead of roof shade.
    sun:()=>place(batch,M,ground,yaw,reach,daylight),
  };
  return f;
}
// 2D canvas texture drawn in centimetres with the origin at the centre and
// Y up. scale is pixels per centimetre.
export function surface(w,h,scale,paint,seed=1762){
  const c=document.createElement('canvas');
  c.width=round(w*scale);c.height=round(h*scale);
  const g=c.getContext('2d');
  g.scale(c.width/w,c.height/h);g.translate(w/2,h/2);g.scale(1,-1);
  const fill=(col,x,y,W,H)=>{g.fillStyle=col;g.fillRect(x,y,W,H)};
  paint(g,fill,rng(seed));
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}
// Flatten a hierarchy of ordinary meshes (the drum kit, the vocal stand)
// into a batch. Material colour, metalness and roughness drive the bake,
// an optional `shade` attribute carries occlusion painted by the builder.
// skip(mesh) leaves textured pieces for the caller.
export function bakeObject(batch,src,{ground=0,skip=null}={}){
  src.updateMatrixWorld(true);
  const key=new T.Vector3(-.22,.80,.56).normalize(),fill=new T.Vector3(.75,.3,-.4).normalize();
  const hv=new T.Vector3(-.2,.62,.76).normalize(),hr=new T.Vector3(.62,.35,.7).normalize();
  src.traverse(o=>{
    if(!o.isMesh||(skip&&skip(o)))return;
    const m=o.material,name=m.name||'',A=o.geometry.attributes;
    const c=m.color.clone().convertLinearToSRGB(),col=[c.r*255,c.g*255,c.b*255];
    const met=m.metalness??0,rough=m.roughness??1;
    const chrome=/chrome|steel/.test(name),bronze=/brass/.test(name),clear=/acrylic/.test(name);
    const lit=(n,p,_,out,i)=>{
      const K=max(0,n.dot(key)),F=max(0,n.dot(fill)),up=.5+.5*n.y;
      let base=.17+.50*K+.27*up+.13*max(0,n.z)+.10*F;
      const spec=(.16+.84*met)*(1-.68*rough)*(pow(max(0,n.dot(hv)),16+35*met)+.55*pow(max(0,n.dot(hr)),12));
      let shine=spec*235+met*(.12+.5*F)*(.32+.68*abs(n.y))*90,glow=0;
      if(chrome){
        // Banded reflection of the bright sky and the dark roof.
        const band=exp(-pow((n.x+.38)/.17,2))+.7*exp(-pow((n.x-.78)/.12,2));
        base*=.5+.42*up+.14*n.z;
        shine+=118*band*(.66+.34*n.z)+40*pow(up,3);
      }
      if(bronze){
        const x=A.position.getX(i),z=A.position.getZ(i);
        const sweep=cos(2*Math.atan2(x,z)+1.2+p.y*.047);
        base=.50+.17*sweep+.30*pow(abs(sweep),12);
        shine=8+86*pow(abs(sweep),18)+10*sin(42*Math.hypot(x,z));
      }
      if(clear){
        // Light passes through the shell: the far wall glows, the edges
        // pick up a long window highlight.
        const g=pow(abs(n.dot(key)),1.3);
        base=.60+.40*g+.10*up;
        shine=84*pow(max(0,n.dot(hr)),22)+64*pow(max(0,n.dot(hv)),30)+22*pow(abs(sin(3.1*Math.atan2(n.x,n.z)+.6)),14);
        glow=g*g;
      }
      const h=p.y-ground;
      const ao=(A.shade?A.shade.getX(i):1)*(.6+.4*smooth(-1,30,h));
      out[0]=ao*(col[0]*(base+.03*K)+shine+18*glow);
      out[1]=ao*(col[1]*base+shine*(clear?.82:.94)+44*glow);
      out[2]=ao*(col[2]*(base+.04*up*(1-K))+shine*(clear?.6:.92));
    };
    batch.add(o.geometry.clone(),o.matrixWorld,col,0,{lit});
  });
}
