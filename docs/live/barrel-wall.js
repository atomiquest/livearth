// The back wall of the festival stage: a grid of steel oil drums lying on
// their sides with the open end toward the audience, a lamp in the base of
// each, hung in aluminium ladder truss before a black void, with a wide
// video strip across the middle and two angled wing towers.
// Stage centimetres (see stage-spec.js). Everything is baked: one paint
// atlas tinted by vertex colours, so both renderers draw the same picture.
import * as T from 'three';
import {STAGE,WALL} from './stage-spec.js';
import {paintAtlas,paintVideo,TILES} from './barrel-paint.js';
const {sin,cos,PI,hypot,min,max,exp,abs,floor,round,pow}=Math;
const TAU=2*PI;
const bell=x=>exp(-x*x);
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
// Colours are worked out as display values and stored linear, which is what
// three.js expects in a colour attribute and what raster.js converts back.
const lin=v=>v<=.04045?v/12.92:pow((v+.055)/1.055,2.4);

// Red drums, top row first, drawn from the reference photos (three red
// masses in the upper block; a flag-shaped double column, a small block right
// of centre and a block at audience-right in the lower block).
const UPPER=[
  '..........................',
  '......RR....R.............',
  '...RRRRRR..RRRRRRR.RRR....',
  '.RRRRRRRR.R...RRRRRRRRR...',
  '...RRRRRR...RRRRRRRRRR....',
  '...RRRRR..RRRRRRRRRRRRR...',
  '...RRRRR...RRR..RRRRRRR...',
  '....RRR...RRRRRR..RRRR....',
  '.....RR...RRRRRR...RRR....'];
const LOWER=[
  '........RRRR.RRR.....RRRR.',
  '........RRR..RR......RRRR.',
  '........RR...RR........RR.',
  '........RR................',
  '........RR................',
  '........R.................',
  '..........................'];
// The wings carry horizontal bands of red, as in the photos.
const WING_UPPER=['RRR','...','...','RRR','..R','...','RRR','...','RR.'];
const WING_LOWER=['RRR','...','RRR','...','.RR','...','...'];
// Nearest sample of a pattern, so other grid sizes keep the same picture.
const sample=(rows,u,v)=>{
  const line=rows[min(rows.length-1,floor(v*rows.length))];
  return line[min(line.length-1,floor(u*line.length))]==='R';
};
// Column boundaries (of 26) that carry a vertical ladder in front of the drums.
const TOWERS=[1,6,8,9,17,18,25];

// Returns {group, update, lamps, info}. The group is already in world
// coordinates. update(t) takes film seconds and slides the video picture.
// lamps lists every lamp as {position:[x,y,z], red, on} for halation sprites.
// Options:
//   software  half-size maps and 20-sided drums for the CPU renderer.
//   recess    how far the lamp-lit base sits behind the mouth, in cm. The
//             photos show it about 22 cm in, so the mouths stay full discs
//             from any angle; 86 puts it at the far end of the drum.
//   truss     brightness of the aluminium (0 = black steel).
//   wing      the wing layout; `rows` counts rows of drums, and the screen
//             takes WALL.screenRows more at the height of the main strip.
export function makeBarrelWall({software=false,wing=WALL.wing,recess=22,truss=1}={}){
  const group=new T.Group();group.name='Barrel wall';
  const pitch=WALL.pitch,R=WALL.drum.diameter/2,LEN=WALL.drum.length,DEEP=min(LEN-1.5,recess);
  const N=software?20:24,NO=N/2,NL=software?8:10;
  const S=software?1024:2048;
  const atlas=new T.CanvasTexture(paintAtlas(S));atlas.colorSpace=T.SRGBColorSpace;
  atlas.name='Barrel wall drum paint atlas';
  const paint=new T.MeshBasicMaterial({name:'Barrel wall drum paint (baked)',map:atlas,vertexColors:true,toneMapped:false,fog:false});
  const steel=new T.MeshBasicMaterial({name:'Barrel wall truss, cabinets and black masking (baked)',vertexColors:true,toneMapped:false,fog:false});
  const lamps=[],meshes=[];
  let triangles=0;

  // A batch collects one mesh in panel coordinates: x across the panel from
  // its centre, y up from the deck, z out of the drum mouths.
  function makeBatch(panel,mapped){return {panel,mapped,p:[],c:[],uv:[],ix:[]};}
  function vert(B,x,y,z,r,g,b,u=0,v=0){
    B.p.push(x,y,z);B.c.push(lin(r),lin(g),lin(b));if(B.mapped)B.uv.push(u,v);
    return B.p.length/3-1;
  }
  // Triangles are wound to face the given direction.
  function tri(B,a,b,c,nx,ny,nz){
    const p=B.p,ax=p[3*a],ay=p[3*a+1],az=p[3*a+2];
    const ux=p[3*b]-ax,uy=p[3*b+1]-ay,uz=p[3*b+2]-az,vx=p[3*c]-ax,vy=p[3*c+1]-ay,vz=p[3*c+2]-az;
    const d=(uy*vz-uz*vy)*nx+(uz*vx-ux*vz)*ny+(ux*vy-uy*vx)*nz;
    if(d<0)B.ix.push(a,c,b);else B.ix.push(a,b,c);
  }
  function quad(B,a,b,c,d,nx,ny,nz){tri(B,a,b,c,nx,ny,nz);tri(B,a,c,d,nx,ny,nz);}
  function finish(name,B,material){
    if(!B.ix.length)return null;
    const {origin:[ox,oy,oz],yaw}=B.panel,co=cos(yaw),si=sin(yaw),p=new Float32Array(B.p.length);
    for(let i=0;i<p.length;i+=3){
      const x=B.p[i],z=B.p[i+2];
      p[i]=ox+x*co+z*si;p[i+1]=oy+B.p[i+1];p[i+2]=oz-x*si+z*co;
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(p,3));
    g.setAttribute('color',new T.BufferAttribute(new Float32Array(B.c),3));
    if(B.mapped)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(B.uv),2));
    g.setIndex(new T.BufferAttribute(p.length/3>65535?new Uint32Array(B.ix):new Uint16Array(B.ix),1));
    g.computeBoundingBox();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,material);mesh.name=name;
    triangles+=B.ix.length/3;meshes.push(mesh);group.add(mesh);
    return mesh;
  }
  const world=(panel,x,y,z)=>{
    const {origin:[ox,oy,oz],yaw}=panel,co=cos(yaw),si=sin(yaw);
    return [ox+x*co+z*si,oy+y,oz-x*si+z*co];
  };

  // Atlas rectangles (in 2048 units) to texture coordinates.
  const U=x=>x/2048,V=y=>1-y/2048;

  // One drum. cx,cy: centre of the mouth in the panel. d: per-drum choices.
  function drum(B,cx,cy,d){
    const {tint,base,wall,shell,rim,z0}=d;
    const ring=(n,r,z,dent)=>{
      const out=[];
      for(let k=0;k<=n;k++){
        const a=TAU*k/n;let rr=r,zz=z;
        if(dent&&d.dent){
          let da=a-d.dent.a;da-=TAU*round(da/TAU);
          const w=bell(da/d.dent.w);rr-=d.dent.depth*w;zz-=.55*d.dent.depth*w;
        }
        out.push([cx+rr*cos(a),cy+rr*sin(a),zz,a]);
      }
      return out;
    };
    const col=(m)=>[tint[0]*m,tint[1]*m,tint[2]*m];
    // Rolled rim: one bevelled band from the outer edge to the crest.
    const A=ring(N,R+.1,z0-1.6,true),C=ring(N,R-1.1,z0,true);
    const ra=[],rc=[];
    for(let k=0;k<=N;k++){
      const a=A[k][3],u=U(rim.x+rim.w*k/N),s=sin(a);
      ra.push(vert(B,A[k][0],A[k][1],A[k][2],...col(.80+.22*s),u,V(rim.y+1.5)));
      rc.push(vert(B,C[k][0],C[k][1],C[k][2],...col(.98+.10*s),u,V(rim.y+rim.h-1.5)));
      if(k)quad(B,ra[k-1],ra[k],rc[k],rc[k-1],0,0,1);
    }
    // Inside wall: lit from the mouth, the roof of the drum in its own shade,
    // the glow of the lamp gathering toward the base (painted in the strip).
    const E=ring(N,R-1.5,z0-DEEP,false);
    let wc=[],we=[];
    for(let k=0;k<=N;k++){
      const a=C[k][3],u=U(wall.x+wall.w*k/N),s=sin(a);
      wc.push(vert(B,C[k][0],C[k][1],C[k][2],...col(.80-.22*s),u,V(wall.y+1)));
      we.push(vert(B,E[k][0],E[k][1],E[k][2],...col(.90-.14*s),u,V(wall.y+wall.h-1)));
      if(k){
        const am=a-PI/N;
        quad(B,wc[k-1],wc[k],we[k],we[k-1],-cos(am),-sin(am),0);
      }
    }
    // Base: painted glow, bung holes and lamp fitting, turned per drum.
    const bu=base.x+base.w/2,bv=base.y+base.h/2,br=base.w/2*.985;
    const centre=vert(B,cx,cy,z0-DEEP,...col(1),U(bu),V(bv));
    const be=[];
    for(let k=0;k<N;k++){
      const a=E[k][3],t=a+d.turn;
      be.push(vert(B,E[k][0],E[k][1],E[k][2],...col(1-.07*sin(a)),U(bu+br*cos(t)),V(bv-br*sin(t))));
    }
    for(let k=0;k<N;k++)tri(B,centre,be[k],be[(k+1)%N],0,0,1);
    // The lamp itself: a small hot core standing proud of the base.
    const lz=z0-DEEP+2.4,lr=2.7,lu=TILES.hot,hot=d.lamp;
    const lc=vert(B,cx,cy,lz+1,hot,hot,hot,U(lu.x+lu.w/2),V(lu.y+lu.h/2));
    const le=[];
    for(let k=0;k<NL;k++){
      const a=TAU*(k+.5)/NL;
      le.push(vert(B,cx+lr*cos(a),cy+lr*sin(a),lz,hot,.96*hot,.90*hot,U(lu.x+lu.w/2),V(lu.y+lu.h/2)));
    }
    for(let k=0;k<NL;k++)tri(B,lc,le[k],le[(k+1)%NL],0,0,1);
    lamps.push({position:world(B.panel,cx,cy,lz+.5),red:d.red,on:hot>.9});
    // Outside shell with its two rolled hoops in the paint. Where a neighbour
    // stands against it the shell falls into shadow a little way back.
    let sa=[],sb=[];
    for(let k=0;k<=NO;k++){
      const a=TAU*k/NO,x=cos(a),y=sin(a),u=U(shell.x+shell.w*k/NO);
      const wr=max(0,x)**2,wl=max(0,-x)**2,wu=max(0,y)**2,wd=max(0,-y)**2;
      const e=wr*d.open[0]+wu*d.open[1]+wl*d.open[2]+wd*d.open[3];
      const day=.5+.5*(.5+.5*y);
      const j=min(N,2*k);
      sa.push(vert(B,A[j][0],A[j][1],A[j][2],...col((.24+.76*e)*day),u,V(shell.y+1)));
      sb.push(vert(B,cx+(R-.4)*x,cy+(R-.4)*y,z0-LEN,...col((.05+.72*e)*day*.9),u,V(shell.y+shell.h-1)));
      if(k){
        const am=a-PI/NO;
        quad(B,sa[k-1],sa[k],sb[k],sb[k-1],cos(am),sin(am),0);
      }
    }
  }
  // The clamp that hangs each drum from the rail above it.
  function clamp12(B,cx,cy,z0,gain){
    const x0=cx-2.3,x1=cx+2.3,y0=cy+R-3,y1=cy+pitch/2+.5,zf=z0+.9,zb=z0-7;
    const c=m=>[.60*m*gain,.61*m*gain,.63*m*gain];
    const f=[[x0,y0,zf],[x1,y0,zf],[x1,y1,zf],[x0,y1,zf]].map(p=>vert(B,...p,...c(p[1]>cy+R?.85:1.05)));
    quad(B,...f,0,0,1);
    for(const [x,n] of [[x0,-1],[x1,1]]){
      const s=[[x,y0,zf],[x,y1,zf],[x,y1,zb],[x,y0,zb]].map(p=>vert(B,...p,...c(.55)));
      quad(B,...s,n,0,0);
    }
    const u=[[x0,y0,zf],[x1,y0,zf],[x1,y0,zb],[x0,y0,zb]].map(p=>vert(B,...p,...c(.4)));
    quad(B,...u,0,-1,0);
  }

  // Square aluminium tube between two points, flat shaded per face.
  const ALU=[.50,.515,.54];
  function tube(B,a,b,h,gain,roll){
    let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const L=hypot(dx,dy,dz);dx/=L;dy/=L;dz/=L;
    let ux=dy,uy=-dx,uz=0;const ul=hypot(ux,uy);
    if(ul<1e-6){ux=1;uy=0;}else{ux/=ul;uy/=ul;}
    const vx=uy*dz-uz*dy,vy=uz*dx-ux*dz,vz=ux*dy-uy*dx;
    const axes=[[ux,uy,uz],[vx,vy,vz],[-ux,-uy,-uz],[-vx,-vy,-vz]];
    for(let f=0;f<4;f++){
      const n=axes[f],t=axes[(f+1)%4];
      const m=gain*(.40+.52*max(0,n[2])+.30*max(0,n[1])+.10*abs(n[0]))*(roll?.92+.16*roll():1);
      const ids=[];
      for(const [e,s] of [[a,-1],[a,1],[b,1],[b,-1]])
        ids.push(vert(B,e[0]+h*(n[0]+s*t[0]),e[1]+h*(n[1]+s*t[1]),e[2]+h*(n[2]+s*t[2]),ALU[0]*m,ALU[1]*m,ALU[2]*m));
      quad(B,...ids,...n);
    }
  }
  // Ladder truss lying in the plane of the wall: two chords and a zigzag.
  function ladder(B,a,b,gain,roll,z){
    const vertical=abs(b[1]-a[1])>abs(b[0]-a[0]),half=9,L=vertical?b[1]-a[1]:b[0]-a[0];
    const off=s=>vertical?[s*half,0]:[0,s*half];
    for(const s of [-1,1]){
      const o=off(s),parts=max(1,round(L/200));
      for(let i=0;i<parts;i++){
        const p=t=>[a[0]+o[0]+(b[0]-a[0])*t,a[1]+o[1]+(b[1]-a[1])*t,z];
        tube(B,p(i/parts),p((i+1)/parts),2.5,gain,roll);
      }
    }
    const bays=max(1,round(L/(pitch/2)));
    for(let i=0;i<bays;i++){
      const s=i%2?1:-1,o0=off(s),o1=off(-s),t0=i/bays,t1=(i+1)/bays;
      const inset=.78;
      tube(B,[a[0]+o0[0]*inset+(b[0]-a[0])*t0,a[1]+o0[1]*inset+(b[1]-a[1])*t0,z-.4],
        [a[0]+o1[0]*inset+(b[0]-a[0])*t1,a[1]+o1[1]*inset+(b[1]-a[1])*t1,z-.4],1.3,gain*.9,roll);
    }
  }
  // Black cabinet round a screen: face frame, top, underside and ends.
  function cabinet(B,x0,x1,y0,y1,zf,zb,border){
    const k=[.045,.045,.052];
    // Long faces are cut into short quads: the software renderer loses
    // precision on triangles that reach behind the camera.
    const face=(pts,n,m)=>{
      const parts=max(1,Math.ceil(abs(pts[1][0]-pts[0][0])/140));
      for(let i=0;i<parts;i++){
        const at=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
        const q=[at(pts[0],pts[1],i/parts),at(pts[0],pts[1],(i+1)/parts),at(pts[3],pts[2],(i+1)/parts),at(pts[3],pts[2],i/parts)];
        quad(B,...q.map(p=>vert(B,...p,k[0]*m,k[1]*m,k[2]*m)),...n);
      }
    };
    const ix0=x0+border[0],ix1=x1-border[0],iy0=y0+border[1],iy1=y1-border[2];
    face([[x0,y0,zf],[x1,y0,zf],[x1,iy0,zf],[x0,iy0,zf]],[0,0,1],1.3);
    face([[x0,iy1,zf],[x1,iy1,zf],[x1,y1,zf],[x0,y1,zf]],[0,0,1],1.5);
    face([[x0,iy0,zf],[ix0,iy0,zf],[ix0,iy1,zf],[x0,iy1,zf]],[0,0,1],1.4);
    face([[ix1,iy0,zf],[x1,iy0,zf],[x1,iy1,zf],[ix1,iy1,zf]],[0,0,1],1.4);
    face([[x0,y1,zf],[x1,y1,zf],[x1,y1,zb],[x0,y1,zb]],[0,1,0],2.4);
    face([[x0,y0,zf],[x1,y0,zf],[x1,y0,zb],[x0,y0,zb]],[0,-1,0],.5);
    face([[x0,y0,zf],[x0,y1,zf],[x0,y1,zb],[x0,y0,zb]],[-1,0,0],1);
    face([[x1,y0,zf],[x1,y1,zf],[x1,y1,zb],[x1,y0,zb]],[1,0,0],1);
    return [ix0,ix1,iy0,iy1];
  }

  // A panel of drums: `blocks` are stacked runs of rows with gaps for screens.
  function panel({name,origin,yaw,columns,blocks,shade,cool,seed,towers,wide}){
    const P={origin,yaw},roll=rng(seed),W=columns*pitch;
    const steelB=makeBatch(P,false);
    const cells=new Map(),key=(c,r)=>c+','+r;
    for(const b of blocks)for(let r=0;r<b.rows;r++)for(let c=0;c<columns;c++)
      cells.set(key(c,b.row0+r),{c,r:b.row0+r,red:sample(b.pattern,(c+.5)/columns,1-(r+.5)/b.rows)});
    const rowsTotal=max(...blocks.map(b=>b.row0+b.rows));
    const open=(c,r)=>{
      if(cells.has(key(c,r)))return 0;
      if(c<0||c>=columns)return 1;
      if(r<0)return .4;             // the deck
      if(r>=rowsTotal)return 1;     // open air above the top row
      return .45;                   // a screen cabinet
    };
    for(const b of blocks){
      const B=makeBatch(P,true);
      for(let r=0;r<b.rows;r++)for(let c=0;c<columns;c++){
        const cell=cells.get(key(c,b.row0+r)),red=cell.red,row=b.row0+r;
        const q=roll(),bright=(.96+.07*roll())*shade*(1-.05*row/rowsTotal);
        let variant,tint;
        if(red){
          variant=q<.5?0:q<.72?1:q<.92?2:3;
          tint=[bright,bright*(.96+.04*roll()),bright*(.96+.04*roll())];
        }else{
          variant=q<.56?0:q<.76?1:q<.90?2:3;
          const warm=roll();
          tint=[bright,bright*(.985+.012*warm),bright*(.965+.03*warm)];
        }
        if(cool){tint[0]*=.955;tint[2]*=1.03;}
        const t=red?TILES.red:TILES.white;
        const dented=roll()<.085;
        const d={
          red,tint,base:t.base[variant],wall:t.wall[variant],shell:t.shell[variant],rim:t.rim[variant],
          z0:-1.4*roll(),turn:TAU*floor(roll()*24)/24,
          lamp:roll()<.03?.42:1,
          dent:dented?{a:TAU*roll(),w:.28+.3*roll(),depth:1.4+2.4*roll()}:null,
          open:[open(c+1,row),open(c,row+1),open(c-1,row),open(c,row-1)],
        };
        const cx=(c+.5)*pitch-W/2+.9*(roll()-.5),cy=(row+.5)*pitch+.7*(roll()-.5);
        drum(B,cx,cy,d);
        clamp12(steelB,cx,cy,d.z0,shade*truss);
      }
      finish(name+' drums, '+b.name,B,paint);
      // Rails the drums hang from, and posts behind the gaps.
      const y0=b.row0*pitch,y1=y0+b.rows*pitch;
      for(let j=0;j<=b.rows;j++){
        const y=y0+j*pitch+(j===0?2.4:j===b.rows?-2.4:0),parts=max(1,round(W/330));
        for(let i=0;i<parts;i++)
          tube(steelB,[-W/2-3+(W+6)*i/parts,y,-7],[-W/2-3+(W+6)*(i+1)/parts,y,-7],1.9,.27*shade*truss,roll);
      }
      for(let i=0;i<=columns;i++){
        const x=i*pitch-W/2;
        const parts=max(1,round((y1-y0)/300));
        for(let j=0;j<parts;j++)tube(steelB,[x,y0+1+(y1-y0-2)*j/parts,-11],[x,y0+1+(y1-y0-2)*(j+1)/parts,-11],1.7,.17*shade*truss,roll);
      }
      // The frames that stand before the drums.
      const g=.86*shade*truss;
      for(const t of towers){
        const x=t*pitch-W/2;
        ladder(steelB,[x,y0+3,0],[x,y1-3,0],g,roll,5.2);
      }
      // One under the top row of each block and one over the bottom row of
      // the upper block. The foot of the wall is left clear behind the band.
      for(const j of b.row0?[1,b.rows-1]:[b.rows-1])
        ladder(steelB,[-W/2-9,y0+j*pitch,0],[W/2+9,y0+j*pitch,0],g,roll,3.4);
    }
    // Black behind everything: its own mesh, so the stage can hide it.
    const top=rowsTotal*pitch,k=[.02,.02,.027];
    const maskB=makeBatch(P,false),nx=Math.ceil(2*wide/210),ny=Math.ceil((top+35)/210),grid=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      grid.push(vert(maskB,-wide+2*wide*i/nx,-1+(top+35)*j/ny,-LEN-4,...k));
      if(i&&j){const q=grid.length-1;quad(maskB,grid[q-nx-2],grid[q-nx-1],grid[q],grid[q-1],0,0,1);}
    }
    finish(name+' black masking',maskB,steel);
    return {P,steelB,W,top};
  }

  // Main wall.
  const cx=STAGE.centreX,fy=STAGE.floorY,cols=WALL.columns;
  const lowerRows=WALL.lowerRows,screenRows=WALL.screenRows,upperRows=WALL.upperRows;
  const mainBlocks=[
    {name:'lower block',row0:0,rows:lowerRows,pattern:LOWER},
    {name:'upper block',row0:lowerRows+screenRows,rows:upperRows,pattern:UPPER}];
  const main=panel({name:'Barrel wall',origin:[cx,fy,WALL.z],yaw:0,columns:cols,blocks:mainBlocks,shade:1,cool:false,seed:20070707,
    towers:TOWERS.map(t=>round(t*cols/26)),wide:STAGE.halfWidth+50});
  // Video strip: a black cabinet the full width of the wall with the picture
  // set just behind its face.
  const sy0=lowerRows*pitch+3,sy1=(lowerRows+screenRows)*pitch-3;
  const stripBox=cabinet(main.steelB,-main.W/2-12,main.W/2+12,sy0,sy1,13,-34,[7,9,7]);
  finish('Barrel wall truss, rails, clamps and screen cabinet',main.steelB,steel);

  // Wing towers, turned toward the centre line.
  const wingBoxes=[];
  const wingRows=wing.rows+screenRows,wingLower=min(lowerRows,wingRows-screenRows-1);
  for(const s of [-1,1]){
    const mirror=rows=>s<0?rows:rows.map(r=>[...r].reverse().join(''));
    const blocks=[
      {name:'lower block',row0:0,rows:wingLower,pattern:mirror(WING_LOWER)},
      {name:'upper block',row0:wingLower+screenRows,rows:wingRows-wingLower-screenRows,pattern:mirror(WING_UPPER)}];
    const side=s<0?'Left':'Right';
    const w=panel({name:side+' wing',origin:[cx+s*wing.offsetX,fy,wing.z],yaw:-s*wing.yaw*PI/180,columns:wing.columns,blocks,
      shade:.84,cool:true,seed:s<0?1962:2004,towers:[0,wing.columns],wide:wing.columns*pitch/2+46});
    const y0=wingLower*pitch+2,y1=(wingLower+screenRows)*pitch-2;
    wingBoxes.push({panel:w.P,box:cabinet(w.steelB,-w.W/2-9,w.W/2+9,y0,y1,17,-30,[7,8,7])});
    finish(side+' wing truss, rails, clamps and screen cabinet',w.steelB,steel);
  }

  // The pictures. One texture holds a long blurred panorama for the strip
  // and a second band for the wings. The picture drifts: every step of the
  // drift is its own quad with shifted texture coordinates and update()
  // chooses which one is drawn, which costs nothing and needs no texture
  // matrix, so the software renderer shows the same motion.
  const video=new T.CanvasTexture(paintVideo(software?1024:2048));video.colorSpace=T.SRGBColorSpace;
  video.name='Barrel wall video panorama';
  const led=new T.MeshBasicMaterial({name:'Barrel wall video screens',map:video,toneMapped:false,fog:false});
  led.userData.optix={glow:1};                                                          // Cycles kit (film/optix): the screens light themselves
  const STEPS=software?240:360;
  const screens=makeBatch({origin:[0,0,0],yaw:0},true);
  let perStep=0;
  function picture(P,box,z,u0,u1,v0,v1){
    const x0=box[0]-2,x1=box[1]+2,y0=box[2]-2,y1=box[3]+2,parts=Math.ceil((x1-x0)/134);
    for(let i=0;i<parts;i++){
      const a=i/parts,b=(i+1)/parts;
      const ids=[[a,y0,v0],[b,y0,v0],[b,y1,v1],[a,y1,v1]].map(([t,y,v])=>vert(screens,...world(P,x0+(x1-x0)*t,y,z),1,1,1,u0+(u1-u0)*t,v));
      screens.ix.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]);
    }
  }
  for(let k=0;k<STEPS;k++){
    const f=k/(STEPS-1);
    picture(main.P,stripBox,10.6,.25*f,.25*f+.75,.51,.99);
    wingBoxes.forEach(({panel:P,box},i)=>{
      const u=(i?.56:.04)+.27*(i?1-f:f);
      picture(P,box,14.6,u,u+.105,.01,.49);
    });
    if(!k)perStep=screens.ix.length;
  }
  // Positions are already in world space here.
  const screenMesh=finish('Barrel wall video strip and wing screens',screens,led);
  triangles-=screens.ix.length/3-perStep/3;
  let shown=-1;
  // Film seconds. The picture slides one way and back once per film.
  function update(t=0){
    const phase=.5-.5*cos(TAU*t/51.6);
    const k=min(STEPS-1,max(0,round(phase*(STEPS-1))));
    if(k!==shown){shown=k;screenMesh.geometry.setDrawRange(k*perStep,perStep);}
  }
  update(0);

  group.updateMatrixWorld(true);
  const bounds=m=>{const b=new T.Box3();for(const o of m)b.union(o.geometry.boundingBox);return {min:b.min.toArray(),max:b.max.toArray()};};
  const named=re=>meshes.filter(m=>re.test(m.name));
  return {
    group,update,lamps,
    info:{
      triangles,drums:lamps.length,
      textures:[[atlas.image.width,atlas.image.height],[video.image.width,video.image.height]],
      wall:bounds(named(/^Barrel wall drums/)),
      leftWing:bounds(named(/^Left wing drums/)),rightWing:bounds(named(/^Right wing drums/)),
      all:bounds(meshes),
      strip:{x:[cx+stripBox[0],cx+stripBox[1]],y:[fy+stripBox[2],fy+stripBox[3]],z:WALL.z+10.6},
    },
  };
}
