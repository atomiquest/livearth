// Road case under the guitar, at ZONES.guitarCase. Centimetres, Y up. The flat
// padded lid coincides with the guitar's contact plane (body back, Y = -4.4).
// All metalwork sits below the padding. Lit once for hazy daylight: a high
// soft sun from audience-left and a bright sky over the open front of the stage.
import * as T from 'three';
import {STAGE,ZONES} from './stage-spec.js';
const CASE=ZONES.guitarCase,[CX,CZ]=CASE.c,[CW,CD]=CASE.size,TOP=CASE.height;
// Plan outlines of an electric guitar in world x,z, for the shadows on the pad.
const body=[[-4.8,-15.6],[-2.6,-15.6],[.8,-15],[3.5,-14.1],[9.1,-11.7],[10.8,-11.2],[12.3,-11],[14.2,-11.1],[15.7,-11.4],[20.9,-13.1],[24.2,-13.8],[27.5,-13.7],[29,-13.3],[30.3,-12.6],[31.2,-11.6],[31.4,-10.9],[31.3,-10.3],[30.8,-9.7],[30,-9.4],[28.3,-9.4],[26.6,-9],[25.7,-8.5],[24.4,-7.1],[23.8,-5.5],[23.8,-4.3],[24.2,-3.5],[25.2,-2.3],[25.2,-1.2],[24.3,.2],[23.6,.9],[20.7,2.7],[20,3.4],[19.5,4.7],[19.5,6.2],[20.1,7.8],[20.8,8.6],[21.7,9.2],[24.4,9.8],[25,10.1],[25.5,10.8],[25.5,11.5],[25.1,12.2],[24.3,12.9],[23,13.4],[20.5,13.6],[18.3,13.2],[13.4,11.4],[10.9,11.2],[8.8,11.8],[2.8,14.6],[-.6,15.6],[-2.5,15.9],[-5.4,15.9],[-7.4,15.5],[-9.4,14.6],[-10.7,13.6],[-11.5,12.7],[-12.6,10.8],[-13.5,7.5],[-13.8,3.4],[-13.8,-1.3],[-13.4,-5.6],[-12.3,-9.4],[-11.4,-11.2],[-9.9,-13.2],[-8.9,-14.1],[-7.6,-14.9],[-6.1,-15.4]];
const neck=[[16.6,-2.86],[65.4,-2.1],[66,-2.2],[67.1,-3.6],[80.5,.3],[82.2,.4],[83.1,.8],[84,1.6],[84.2,2],[84.2,3.7],[84,4.1],[83.1,4.9],[82.2,5.2],[81.3,5.2],[80.7,4.9],[79.1,3.4],[75.6,3.7],[69.8,4.6],[69.5,4.5],[68.8,3.4],[67.8,2.5],[66.8,2.1],[65.4,2.1],[16.6,2.86]];
// Six tuner housings and buttons hang below the bass edge of the peghead.
const tuners=[68.85,71.18,73.52,75.86,78.19,80.54].map((x,i)=>[x,-4.2+.69*i]);
// The suede cradle carries the neck between the third and fourth frets.
const CRADLE_X=53;

function finish(software,pad,guitar=false){
  const canvas=document.createElement('canvas'),s=software?8:16;
  const w=pad?CW:120,h=pad?CD:60;
  canvas.width=s*w;canvas.height=s*h;
  const g=canvas.getContext('2d',{alpha:false});
  g.scale(s,s);
  const base=g.createLinearGradient(0,0,0,h);
  // Graphite felt on the lid, scuffed black laminate on the panels.
  const colors=pad?['#2b2e35','#30333b','#353841','#3a3d46']:['#1d1e21','#17181b','#151619','#1b1c1f'];
  colors.forEach((v,i)=>base.addColorStop(i/3,v));
  g.fillStyle=base;g.fillRect(0,0,w,h);
  let seed=441;
  const roll=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  // Fixed fibre and dust variation. Short strokes follow the nap of the felt.
  for(let i=0;i<(pad?26000:15000);i++){
    g.fillStyle=i%2?'#06070c2b':pad?'#dfe6f216':'#e8e4dc10';
    g.fillRect(w*roll(),h*roll(),.08+roll()*.3,.08+roll()*.12);
  }
  if(pad){
    // Daylight falls in from the open front of the stage (larger z).
    const glow=g.createRadialGradient(34,44,4,34,44,70);
    glow.addColorStop(0,'#eef3ff1c');glow.addColorStop(1,'#eef3ff00');
    g.fillStyle=glow;g.fillRect(0,0,w,h);
    for(let i=0;i<60;i++){
      const x=roll()*w,y=roll()*h,l=2+7*roll();
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.5,y+roll()-.5,x+l,y+1.4*roll()-.7);
      g.lineWidth=.25+.5*roll();g.strokeStyle=i%3?'#f2f4fa0b':'#0507100f';g.stroke();
    }
    g.strokeStyle='#aab0bd55';g.lineWidth=.07;
    g.setLineDash([.33,.16]);g.strokeRect(1.56,1.56,w-3.12,h-3.12);
    g.setLineDash([]);
    // World x,z from here on. Shadows are independent of the lens.
    g.translate(w/2-CX,h/2-CZ);
    // Two flat picks and a strip of white tape near the peghead corner.
    for(const [x,z,a,col] of [[97.5,19.2,.5,'#e7922c'],[101.6,15.4,-1.1,'#e9e3d2']]){
      g.save();g.translate(x,z);g.rotate(a);
      g.shadowColor='rgba(5,6,10,.6)';g.shadowBlur=s*.25;g.shadowOffsetX=s*.07;g.shadowOffsetY=-s*.06;
      g.beginPath();g.moveTo(0,-1.5);g.bezierCurveTo(1.5,-1.5,1.6,-.3,.55,1.35);
      g.quadraticCurveTo(0,1.9,-.55,1.35);g.bezierCurveTo(-1.6,-.3,-1.5,-1.5,0,-1.5);
      g.fillStyle=col;g.fill();g.restore();
    }
    g.save();g.translate(-17.5,-21.6);g.rotate(-.03);
    g.fillStyle='#d9d8d2';g.fillRect(0,0,9.5,2.4);
    g.strokeStyle='#22232acc';g.lineWidth=.16;g.lineCap='round';g.beginPath();
    for(let i=0;i<7;i++){const x=.9+1.1*i;g.moveTo(x,.6+.5*roll());g.lineTo(x+.5*roll(),1.1+.3*roll());g.lineTo(x+.6,1.7+.2*roll());}
    g.stroke();g.restore();
    function shadow(shape,blur,x,z,alpha){
      g.save();g.translate(-400,0);
      g.shadowColor='rgba(6,7,12,'+alpha+')';g.shadowBlur=s*blur;
      g.shadowOffsetX=s*(400+x);g.shadowOffsetY=s*z;
      g.fillStyle='#000';g.beginPath();g.moveTo(...shape[0]);
      for(const p of shape.slice(1))g.lineTo(...p);
      g.closePath();g.fill();g.restore();
    }
    const disc=([x,z],r)=>Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),z+.8*r*Math.sin(i*Math.PI/6)]);
    // The sun is high over audience-left: shadows slip toward +x and upstage.
    if(guitar){                                  // the shadows of a guitar that lies on the case
      shadow(neck,3.2,2.6,-1.9,.42);
      shadow(neck,2.0,1.3,-.9,.36);
      for(const t of tuners)shadow(disc(t,1.25),1.1,1.2,-.9,.4);
    }
    shadow([[CRADLE_X-3.2,-4.1],[CRADLE_X+3.2,-4.1],[CRADLE_X+3.2,4.1],[CRADLE_X-3.2,4.1]],1.1,.3,-.25,.55);
    if(guitar){
      shadow(body,2.6,2.1,-1.6,.5);
      shadow(body,1.2,.5,-.4,.66);
      shadow(body,.34,0,0,.72);
    }
  }else{
    for(let i=0;i<70;i++){
      const x=roll()*120,y=roll()*60;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+roll()*4,y+1.6*roll()-.8);
      g.lineWidth=.04+.05*roll();g.strokeStyle='#d9d6cf2c';g.stroke();
    }
    for(let i=0;i<9;i++){
      const x=roll()*120,y=roll()*60;
      g.fillStyle='#c9c7c212';g.beginPath();g.ellipse(x,y,3+7*roll(),.5+1.2*roll(),.6*roll()-.3,0,6.3);g.fill();
    }
  }
  // Return the context to device pixels for any later pass over the canvas.
  g.resetTransform();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;return map;
}

// Sparse bevels on metal guards, denser grid on the padded lid.
function rounded(w,h,d,r,pad=false){
  const segments=pad?[w>30?48:10,5,d>30?22:8]:[3,3,3];
  const g=new T.BoxGeometry(2,2,2,...segments);
  const {position:p,normal:n,uv}=g.attributes;
  const max=new T.Vector3(w/2-r,h/2-r,d/2-r),min=max.clone().negate();
  const v=new T.Vector3(),q=new T.Vector3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    for(let j=0;j<3;j++){
      const a=v.getComponent(j),k=max.getComponent(j);
      const edge=1-2/segments[j];
      v.setComponent(j,Math.abs(a)>.99999?Math.sign(a)*(k+r):a*k/edge);
    }
    q.copy(v).clamp(min,max);
    v.sub(q).normalize();
    n.setXYZ(i,v.x,v.y,v.z);
    v.multiplyScalar(r).add(q);
    p.setXYZ(i,v.x,v.y,v.z);
    // Sample inward across the rolled edge to keep the weave continuous.
    if(pad){
      const fall=(h/2-v.y)*.45;
      uv.setXY(i,.5+(v.x-n.getX(i)*fall)/w,.5-(v.z-n.getZ(i)*fall)/d);
    }
  }
  return g;
}

// guitar: whether one lies on it (X 0 at its saddles, 64.77 at its nut, the back of the body at Y = -4.4).
export function makePodium(software=false,guitar=true){
  const root=new T.Group();
  root.name='Touring road case';root.position.set(CX,STAGE.floorY,CZ);
  const steel=0xb1b2b0,edge=0xd9d8d3,oxide=0x7c7d81,black=0x141518,shadow=0x0b0c0e;
  // The original trunk was 72 cm to the pad. Everything above the handles
  // moves up with the lid; the handles sit at mid height.
  const LIFT=TOP-72,Y=y=>y>50?y+LIFT:y>20?y+LIFT/2:y;
  const W=CW-2.2,D=CD-2.2,hw=W/2,hd=D/2;
  let points=[],colors=[],index=[],uv=[];
  let angle=0;
  // Collect the hardware of each face into one statically lit mesh.
  function add(g,x,y,z,tint,metal=false){
    const {position:p,normal:n,uv:st}=g.attributes;
    const c=new T.Color(tint),base=points.length/3,cos=Math.cos(angle),sin=Math.sin(angle);
    for(let j=0;j<p.count;j++){
      const X=x+p.getX(j),Y=y+p.getY(j),Z=z+p.getZ(j);
      // Normal in world axes: a across the stage, b up, d toward the audience.
      const a=cos*n.getX(j)+sin*n.getZ(j),b=n.getY(j),d=cos*n.getZ(j)-sin*n.getX(j);
      const key=Math.max(0,-.461*a+.816*b+.348*d);
      const sky=.5+.5*b,front=Math.max(0,.92*d+.38*b);
      const hot=metal?Math.max(0,-.25*a+.62*b+.74*d)**14:0;
      const low=.72+.28*Math.min(1,Y/26);
      const light=metal ? (.2+.46*key+.3*sky+.26*front+.5*hot+.1*Math.sin(a*7+b*14+d*3+.07*X)**2)*low
        : (.5+.3*key+.16*sky+.24*front)*low;
      points.push(X*cos+Z*sin,Y,Z*cos-X*sin);
      colors.push(c.r*light,c.g*(light+.006*sky),c.b*(light+.03*sky+.02*front));
      uv.push(st.getX(j),st.getY(j));
    }
    for(const i of g.index.array)index.push(base+i);
  }
  function batch(name,map=null){
    const g=new T.BufferGeometry();
    g.setIndex(index);
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if(map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const o=new T.Mesh(g,new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false,fog:false}));
    o.material.name=name;o.name=name;root.add(o);
    points=[];colors=[];index=[];uv=[];
  }
  const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d,Math.ceil(w/12),Math.ceil(h/12),Math.ceil(d/12)),x,y,z,c,c!==shadow&&c!==black);
  const disc=(x,y,z,r,d,c,N=8)=>add(new T.CylinderGeometry(r,r,d,N).rotateX(Math.PI/2),x,y,z,c,c!==black);
  add(rounded(CW,2,CD,.82,true),0,TOP-1,0,0xffffff);
  batch('Padded instrument deck',finish(software,true,guitar));
  // The pad forms the lid. No hidden top panel under it: a giant, nearly
  // edge-on triangle here used to bleed through the felt during the dolly.
  const tall=TOP-2-8.4;
  const shell=new T.BoxGeometry(W,tall,D,12,6,6);
  const lid=shell.groups[2],indices=Array.from(shell.index.array);
  indices.splice(lid.start,lid.count);shell.setIndex(indices);
  add(shell,0,8.4+tall/2,0,0xffffff);
  batch('Black phenolic panels',finish(software,false));

  // Short locking casters. Tyres rest at the bottom of the case's bounds.
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=(hw-7.9)*s,z=(hd-6.2)*t;
    box(x,8.15,z,9.3,.52,8.6,oxide);
    add(new T.CylinderGeometry(3.55,3.55,.65,12),x,7.56,z,steel,true);
    disc(x+s,3.25,z,3.25,3.44,black,16);
    for(const k of [-1,1]){
      disc(x+s,3.25,z+k*1.74,2.06,.17,oxide,12);
      add(new T.BoxGeometry(3.3,4.52,.49).rotateZ(.23*s),x+.57*s,5.08,z+k*2.08,steel,true);
      disc(x+s,3.25,z+k*2.44,.75,.41,edge,6);
    }
    for(const y of [10.98,Y(67.43)]){
      add(rounded(5.6,4.76,5.6,1.21),(hw-1.7)*s,y,(hd-1.7)*t,steel,true);
      disc((hw-2.4)*s,y,(hd+.96)*t,.33,.28,oxide);
    }
  }

  const mid=(9.55+Y(68.9))/2,run=Y(68.9)-9.55-1.9;
  for(let side=0;side<4;side++){
    angle=side*Math.PI/2;
    const end=side%2!==0,w=end?D:W,z=end?hw:hd;
    const plate=(x,y,d,W,H,D,c)=>box(x,y,z+d,W,H,D,c);
    const pin=(x,y)=>disc(x,y,z+.59,.28,.22,edge);
    // Grooved extrusions around the lid seam, base and vertical edges.
    for(const [y,h,c] of [[9.55,2.26,oxide],[Y(56.82),1.82,steel],[Y(58.05),.64,black],[Y(59.29),1.84,steel],[Y(68.9),2.11,oxide]]){
      plate(0,y,.13,w+.56,h,.51,c);
      if(c!==black)plate(0,y+h/2-.24,.42,w+.78,.17,.08,edge);
    }
    for(const s of [-1,1]){
      plate(s*(w/2-.76),mid,.18,2.27,run,.47,oxide);
      plate(s*(w/2-1.63),mid,.47,.22,run-.4,.15,steel);
      for(const h of [15,Y(34),Y(53),Y(64)])pin(s*(w/2-.82),h);
      if(!end)for(const x of [10,23,44])for(const h of [9.5,Y(59.15),Y(68.8)])pin(x*s,h);
    }
    // Recessed plates with folding steel bail and black-grip handles.
    plate(0,Y(36),.12,18.5,12,.46,oxide);
    plate(0,Y(36),.4,16.9,10.43,.17,shadow);
    for(const s of [-1,1]){
      plate(6.6*s,Y(38.66),.58,2.5,2.84,.41,steel);
      plate(6.24*s,Y(36.57),.69,.79,4.92,.38,edge);
      plate(5.64*s,Y(34.2),.69,1.89,.8,.42,steel);
      disc(6.24*s,Y(39.16),z+.83,.44,.32,edge);
      for(const h of [30.74,41.27])pin(8.49*s,Y(h));
    }
    add(new T.CylinderGeometry(.56,.56,10.64,8).rotateZ(Math.PI/2),0,Y(34.18),z+.5,0x26272b,true);
    if(end)continue;
    // Butterfly catches across the lid seam on the audience side, hinges upstage.
    for(const x of [-38,38]){
      plate(x,Y(58),.38,9,10.9,.26,steel);
      plate(x,Y(58),.56,7.6,9.49,.18,shadow);
      if(side===0){
        plate(x,Y(60.87),.71,4.42,2.74,.19,oxide);
        plate(x,Y(58.74),.83,2.68,3.81,.26,steel);
        disc(x,Y(56.04),z+.78,1.66,.31,oxide,12);
        plate(x,Y(61.83),.88,4.14,.36,.19,edge);
        plate(x,Y(58.44),.98,2.71,.42,.09,oxide);
        for(const s of [-1,1]){
          add(new T.BoxGeometry(2.42,1.31,.27).rotateZ(-s*.36),x+1.04*s,Y(56.09),z+.95,edge,true);
          pin(x+3.89*s,Y(53.35));pin(x+3.89*s,Y(62.65));
        }
      }else{
        plate(x,Y(58),.66,6.52,8.38,.22,oxide);
        add(new T.CylinderGeometry(.5,.5,6.69,8).rotateZ(Math.PI/2),x,Y(58),z+.58,steel,true);
      }
    }
  }
  // Aluminium rails along the long sides of the lid, just under the padding.
  angle=0;
  for(const s of [-1,1]){
    box(0,TOP-3.5,s*(hd+.5),W-2,.43,.72,oxide);
    for(let x=-52;x<=52;x+=13)add(new T.CylinderGeometry(.21,.21,.17,8),x,TOP-3.24,s*(hd+.5),edge,true);
  }
  batch('Aluminium trim, ball corners, handles, catches and wheels');
  // Removable suede neck cradle. Its saddle is hollowed to the rounded back of
  // the neck (about Y = -1.24 here) and stops a millimetre short of it.
  const saddle=TOP+(-1.36+4.4),x=CRADLE_X-CX;
  const block=rounded(5,saddle-TOP+.4,6.6,.55,true),bp=block.attributes.position;
  for(let i=0;i<bp.count;i++){
    const up=bp.getY(i)/(saddle-TOP+.4)+.5;
    if(up>.5)bp.setY(i,bp.getY(i)+(2*up-1)*.095*Math.min(bp.getZ(i)**2,8.4));
  }
  block.computeVertexNormals();
  add(block,x,(TOP-.4+saddle)/2,0,0x23252b);
  batch('Neck cradle');
  return root;
}
