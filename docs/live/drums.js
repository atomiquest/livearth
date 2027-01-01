// Fixed backline. One unit is 8 cm (the stage places the kit at scale 8).
// The riser's centre at floor level is the origin, and the perforated
// resonant head faces the front of the stage (+Z).
// opts.style 'acrylic' builds the festival kit: translucent orange shells,
// a second floor tom, a ride and a china. opts.bare leaves out the small
// riser (the origin is then the top of the caller's riser) and opts.carpet
// {w,d,x,z} sizes the shaded carpet that becomes the riser top. opts.lean
// keeps the hardware at the lighter level of detail on a fast renderer.
export function makeDrums(T,software=false,opts={}) {
  const TAU=2*Math.PI, {sin,cos}=Math, V=T.Vector3;
  const acrylic=opts.style==='acrylic',lite=software||!!opts.lean,bare=!!opts.bare;
  const rug={w:27,d:15,x:0,z:0,...opts.carpet},top=bare?0:3.2;
  const metal=(name,color,roughness,metalness=0)=>{
    const m=new T.MeshStandardMaterial({color,roughness,metalness});
    m.name='Kit '+name;
    return m;
  };
  const black=metal('skirt',0x100f16,.93), deck=metal('deck',acrylic?0x3b3b40:0x25212b,.79);
  const rubber=metal('rubber',0x161318,.69), ebony=metal('ebony',0x100b10,.38);
  const lacquer=acrylic?metal('orange acrylic',0xf47a14,.1,.05):metal('pearl lacquer',0x8c89d6,.17,.28);
  const hoop=acrylic?metal('orange hoops',0xd0600c,.24,.1):metal('black hoops',0x282031,.22,.21);
  const tint=acrylic?metal('clear head',0xe9a35c,.3,.1):metal('tinted head',0xe09953,.33,.2);
  const silver=metal('chrome',0xe8e5e2,.17,.89), dark=metal('steel',0x696369,.25,.83);
  const brass=metal('brass',0xeaaa51,.22,.71), edge=metal('polished brass',0xffdf8d,.18,.76);
  const flakes=[0xefe9ff,0x68d5ff,0xef928f,0x414ba5].map(c=>metal('flakes',c,.24,.45));
  const skin=acrylic?metal('clear batter head',0xe6d2b4,.42):metal('coated head',0xded2c0,.56);
  const felt=metal('felt',0x2e2429,.96),leather=metal('leather',0x211c23,.48);
  const wood=metal('hickory',0xe8b87f,.49);
  const root=new T.Group();
  root.name=acrylic?'Orange acrylic drum kit':'Slane • violet pearl drum kit';
  function at(p,o,x,y,z){o.position.set(x,y,z);p.add(o);return o;}
  const group=(p,x,y,z,label)=>{const a=at(p,new T.Group(),x,y,z);a.name=label;return a;};
  const mesh=(p,g,m,x=0,y=0,z=0)=>at(p,new T.Mesh(g,m),x,y,z);
  const cube=new T.BoxGeometry();
  function box(p,m,x,y,z,w,h,d){
    const o=mesh(p,cube,m,x,y,z);o.scale.set(w,h,d);return o;
  }
  const barrels=new Map();
  function barrel(p,m,x,y,z,r,h,n=6,open=false){
    const k=open?-n:n;
    if(!barrels.has(k))barrels.set(k,new T.CylinderGeometry(1,1,1,n,1,open));
    const o=mesh(p,barrels.get(k),m,x,y,z);
    o.scale.set(r,h,r);return o;
  }
  const up=new V(0,1,0);
  function strut(p,m,a,b,r){
    const d=new V().fromArray(b).sub(new V().fromArray(a));
    const o=barrel(p,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,d.length(),5,true);
    o.quaternion.setFromUnitVectors(up,d.normalize());
    return o;
  }
  const ellipse=new T.SphereGeometry(1,6,4);
  function joint(p,m,x,y,z,r){
    const o=mesh(p,ellipse,m,x,y,z);o.scale.setScalar(r);return o;
  }
  function turned(p,m,x,y,z,profile,steps){
    return mesh(p,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),steps),m,x,y,z);
  }
  function ring(p,m,x,y,z,r,thick,n=36){
    const o=mesh(p,new T.TorusGeometry(r,thick,4,n),m,x,y,z);
    o.rotation.x=Math.PI/2;return o;
  }
  if(!bare){
    box(root,black,0,1.56,0,26.98,3.12,14.98);
    box(root,deck,0,3.155,0,27,.07,15);
  }
  // Fixed occlusion is baked into the stage mesh once. Values are local
  // brightness factors on each surface, independent of the current view.
  function shade(g,fn){
    const v=g.attributes.position,l=new Float32Array(v.count);
    for(let i=0;i<v.count;i++)l[i]=fn(v.getX(i),v.getY(i),v.getZ(i),i);
    g.setAttribute('shade',new T.BufferAttribute(l,1));return g;
  }
  const gaussian=(x,y)=>Math.exp(-x*x-y*y);
  const feet=[];
  const cells=rug.cells??(software?1:2.8);
  const carpet=new T.PlaneGeometry(rug.w,rug.d,Math.round(rug.w*cells),Math.round(rug.d*cells)).rotateX(-Math.PI/2).translate(rug.x,0,rug.z);
  mesh(root,carpet,deck,0,top,0).name='Riser carpet';
  if(!bare)box(root,ebony,0,.085,0,27,.17,15);
  const kit=group(root,0,top,0,'Hardware');
  // Soft shadows that the drums drop on the carpet: [x,z,rx,rz,depth].
  const blobs=[];
  // Tiny flakes are fixed to the painted shells, even in a reverse seek.
  function glitter(p,r,h,n,material,phase){
    const positions=[];
    let seed=1337+Math.round(phase*1619);
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<n;i++){
      const a=rand()*TAU,y=(rand()-.5)*(h-.55);
      const size=.009+.037*rand(),R=r+.009;
      for(const [da,dy] of [[-1,-1],[1,-.5],[0,1.5]]){
        const t=a+size*da/r;
        positions.push(R*sin(t),y+size*dy*1.65,R*cos(t));
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.computeVertexNormals();mesh(p,g,material);
  }
  function shell(p,r,h,n,isKick=false,finish=lacquer){
    const steps=software?(isKick?48:32):lite?(isKick?56:40):64;
    const cylinder=new T.CylinderGeometry(r,r,h,steps,software?8:lite?6:20,true);
    mesh(p,shade(cylinder,(x,y,z)=>{
      const v=y/h*2, lip=1-.39*v**6;
      // One high tom casts a soft shadow on the top of the kick.
      const shade=isKick ? .57*gaussian(x*.37,(y+1.79)*.56)*Math.max(0,-z/r):0;
      // Clear acrylic shows the lugs on the far wall as soft darker bars.
      const pearl=acrylic?1-.15*Math.max(0,cos(n*Math.atan2(x,z)+Math.PI))**6
        :1+.13*sin(7*x+1.1*sin(6*y+z))+.09*sin(28*z+6*y)+.13*cos(13*x-6*y+8*z);
      return lip*(1-shade)*pearl;
    }),finish);
    if(finish===lacquer&&!acrylic){
      flakes.forEach((m,i)=>glitter(p,r,h,software?76:208,m,i*.672));
      // Brass maker's cartouche between the two front lugs.
      if(!isKick){
        box(p,edge,0,.03,r+.012,.51,.245,.052);
        box(p,ebony,0,.03,r+.048,.39,.148,.025);
        box(p,silver,0,.03,r+.073,.25,.034,.022);
      }
    }
    for(const side of [-1,1]){
      const y=side*h/2;
      if(side<0)barrel(p,tint,0,y,0,r-.02,.055,steps);
      else if(!isKick){
        // Worn coating, radial depression beneath the rim, and shadows of
        // the hickory sticks resting on the snare.
        const head=new T.RingGeometry(0,r-.01,steps,software?3:lite?4:9).rotateX(-Math.PI/2);
        mesh(p,shade(head,(x,y,z)=>{
          const u=Math.hypot(x,z)/r;
          const marks=.115*gaussian((x-.27)*1.85,(z+.17)*1.9);
          const sticks=p.name==='Snare' ? .41*gaussian((x*.887-z*.462-.051)*3.81,0):0;
          return .96-.416*u**14-marks-sticks+.025*sin(x*23+z*13);
        }),skin,0,y+.024,0);
      }
      barrel(p,isKick?hoop:dark,0,y-side*.04,0,r+.04,.22,steps,true);
      if(lite)ring(p,isKick?dark:silver,0,y+side*.065,0,r,.097,steps);
      else{
        // Pressed steel flange, rolled edge and a narrow polished shoulder.
        const rim=[[r-.055,-.16],[r+.04,-.16],[r+.08,-.12],[r+.092,-.008],
          [r+.134,.006],[r+.136,.051],[r+.045,.082],[r+.043,.113],[r-.018,.127],[r-.068,.084]];
        turned(p,silver,0,y,0,side===1?rim:rim.map(([a,b])=>[a,-b]).reverse(),steps);
        barrel(p,hoop,0,y-side*.192,0,r+.008,.08,steps,true);
      }
      for(let j=0;j<n;j++){
        const a=TAU*(j+.5)/n,x=(r+.128)*sin(a),z=(r+.128)*cos(a);
        const lug=group(p,x,y,z,'Claw and tension rod');lug.rotation.y=a;
        const span=Math.min(.91,h*.345);
        box(lug,dark,0,-side*span,-.057,.196,.37,.172);
        box(lug,silver,0,-side*span,.021,.163,.325,.125);
        barrel(lug,silver,0,-side*span*.45,.042,.044,span*.92,lite?4:6,true);
        barrel(lug,silver,0,side*.098,.029,.081,.132,lite?4:6);
        if(isKick||!lite){
          barrel(lug,dark,0,side*.027,.029,.105,.068,8,true);
          barrel(lug,silver,0,-side*(span-.155),.04,.081,.20,6,true);
          box(lug,isKick?dark:silver,0,side*.036,-.049,.216,.074,.265);
          if(isKick)box(lug,silver,0,side*.103,-.113,.186,.095,.159);
        }
      }
    }
  }
  const kick=group(kit,-.35,3.99,1.54,'Bass drum');
  kick.rotation.x=Math.PI/2;
  shell(kick,3.78,5.7,10,true);
  // A plain printed head: no emblem and no lettering, only a soft wash, a
  // thin ring and the shadow under the hoop. Keep this texture on the
  // membrane mesh itself so the print cannot z-fight.
  function drumhead(){
    const c=document.createElement('canvas');
    c.width=c.height=software?512:1024;
    const g=c.getContext('2d',{alpha:false});
    g.scale(c.width/512,c.height/512);
    g.translate(256,256);
    const wash=g.createLinearGradient(-230,114,208,-95);
    const tones=acrylic?[[0,'#dc7216'],[.3,'#f0851c'],[.62,'#ff9a2c'],[1,'#f28a22']]
      :[[0,'#b6b6cf'],[.32,'#d3d3de'],[.66,'#f5f0e9'],[1,'#e1dae1']];
    for(const [f,v] of tones)wash.addColorStop(f,v);
    g.fillStyle=wash;g.fillRect(-256,-256,512,512);
    if(acrylic){
      // The shell and the batter head show faintly through the film.
      const depth=g.createRadialGradient(-20,30,30,0,0,236);
      depth.addColorStop(0,'#7a2f0638');depth.addColorStop(.7,'#ffb85a22');depth.addColorStop(1,'#ffd08a30');
      g.fillStyle=depth;g.fillRect(-256,-256,512,512);
    }
    const ring=(r,w,col)=>{g.beginPath();g.arc(0,0,r,0,TAU);g.lineWidth=w;g.strokeStyle=col;g.stroke();};
    ring(168,acrylic?15:13,acrylic?'#2b2523':'#181531');
    ring(151,3,acrylic?'#fff2d6':'#181531');
    if(acrylic)ring(118,2.2,'#5a2a1066');
    const shadow=g.createRadialGradient(0,0,180,0,0,256);
    shadow.addColorStop(0,'#18172e00');shadow.addColorStop(.82,acrylic?'#3a150618':'#15132618');shadow.addColorStop(1,acrylic?'#2a0e04b0':'#080612ac');
    g.fillStyle=shadow;g.fillRect(-256,-256,512,512);
    const sheen=g.createLinearGradient(-200,-220,120,160);
    sheen.addColorStop(0,'#ffffff3a');sheen.addColorStop(.35,'#ffffff08');sheen.addColorStop(1,'#00000022');
    g.fillStyle=sheen;g.fillRect(-256,-256,512,512);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    return new T.MeshBasicMaterial({name:'Kick drum front head',map,side:T.DoubleSide,toneMapped:false});
  }
  const resonant=new T.Shape(),port=new T.Path(),px=1.89,py=.65,pr=.56;
  resonant.absarc(0,0,3.78,0,TAU,false);
  port.absarc(px,-py,pr,0,TAU,true);
  resonant.holes.push(port);
  const front=mesh(kick,new T.ShapeGeometry(resonant,32),drumhead(),0,2.9,0);
  front.rotation.x=-Math.PI/2;
  front.name='Resonant head';
  const {position,uv}=front.geometry.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/7.56,.5+position.getY(i)/7.56);
  ring(kick,silver,px,2.925,py,pr,.057,32);
  barrel(kick,black,px,2.66,py,pr,.48,32);
  // A pair of spurs support the bass drum at its front hoop.
  for(const s of [-1,1]){
    const x=-.35+4.47*s;
    const anchor=group(kit,-.35+3.54*s,2.72,3.24,'Spur bracket');
    anchor.rotation.z=s*1.221;
    barrel(anchor,dark,0,0,0,.307,.248,8);
    barrel(anchor,silver,0,-.128,0,.241,.15,8);
    barrel(anchor,dark,0,-.218,0,.119,.101,6);
    strut(kit,silver,[-.35+3.38*s,2.64,3.24],[x,.14,4.07],.082);
    barrel(kit,rubber,x,.12,4.07,.15,.24);
    feet.push([x,4.07]);
  }
  // Shared pedal mechanism. The chain runs from the raised toe to the cam.
  function pedal(x,z,yaw,hat){
    const p=group(kit,x,0,z,hat?'Hi-hat foot controller':'Bass pedal');
    p.rotation.y=yaw;
    box(p,rubber,0,.049,-1.02,.91,.095,2.52);
    box(p,dark,0,.124,-2.085,.84,.14,.42);
    const board=group(p,0,.335,-1.036,'Pedal board');
    board.rotation.x=-.19;
    box(board,silver,0,0,0,.663,.102,1.93);
    if(!lite){
      box(board,ebony,0,.064,0,.457,.035,1.61);
      for(let i=0;i<8;i++)box(board,dark,0,.094,-.623+i*.179,.369,.047,.058);
    }
    for(const s of [-1,1]){
      box(p,dark,s*.39,.82,0,.132,1.49,.32);
      box(p,silver,s*.39,.67,-.168,.064,1.1,.053);
    }
    barrel(p,silver,0,1.52,0,.116,1.11,8).rotation.z=Math.PI/2;
    barrel(p,ebony,0,1.52,0,.236,.245,10).rotation.z=Math.PI/2;
    box(p,dark,0,1.03,-.21,.124,1.01,.07);
    if(!lite)for(let i=0;i<9;i++){
      barrel(p,silver,0,.644+i*.102,-.21,.025,.173,5,true).rotation.z=Math.PI/2;
    }
    if(!hat){
      strut(p,silver,[0,1.52,0],[0,3.8,.18],.057);
      barrel(p,skin,0,3.8,.22,.265,.334,12).rotation.x=Math.PI/2;
      barrel(p,ebony,0,3.8,.038,.193,.083,10).rotation.x=Math.PI/2;
    }
  }
  pedal(-.35,-1.75,0,false);

  function tripod(x,z,height,length,phase){
    const foot=group(kit,x,0,z,'Tripod');
    const knee=length*1.04;
    barrel(foot,dark,0,knee*.62,0,.103,knee*.91);
    barrel(foot,silver,0,(height+1.3)*.5,0,.079,height-1.3);
    for(const y of [knee,1,height*.61,height-.14]){
      barrel(foot,dark,0,y,0,.162,.2);
      box(foot,silver,.16,y,0,.25,.075,.09);
      if(!lite){
        barrel(foot,silver,0,y-.103,0,.153,.045,10,true);
        box(foot,silver,.297,y,0,.08,.105,.298);
      }
    }
    for(let j=0;j<3;j++){
      const a=phase+TAU*j/3,X=length*sin(a),Z=length*cos(a);
      strut(foot,silver,[0,knee,0],[X,.12,Z],.078);
      strut(foot,dark,[0,1,0],[X*.64,knee*.36+.078,Z*.64],.058);
      barrel(foot,rubber,X,.12,Z,.137,.24);
      feet.push([x+X,z+Z]);
      if(!lite){
        strut(foot,dark,[X*.94,.12+knee*.06,Z*.94],[X,.12,Z],.112);
        barrel(foot,dark,X*.64,knee*.36+.078,Z*.64,.112,.185);
      }
    }
    return foot;
  }
  // Adjustable throne facing the kick, with a folded seam around the seat.
  const throne=tripod(-.12,-5.29,5.64,1.84,.142);
  throne.name='Drum throne';
  barrel(throne,dark,0,5.63,0,1.47,.159,software?14:lite?20:32);
  barrel(throne,silver,0,5.285,0,.233,.53,10);
  turned(throne,leather,0,5.67,0,[[0,0],[1.68,0],[1.89,.081],[1.97,.242],[1.95,.743],[1.82,.886],[1.63,.93],[0,.933]],software?14:lite?22:36);
  if(!lite)ring(throne,ebony,0,6.35,0,1.955,.031);
  // Floor toms stand on three bent legs. r is the shell radius.
  function standingTom(x,z,r,phase,label){
    const tom=group(kit,x,5.14,z,label);
    shell(tom,r,4.20,8);
    for(let i=0;i<3;i++){
      const a=TAU*i/3+phase,dx=sin(a),dz=cos(a),R=r+.12,F=r+.37;
      strut(tom,silver,[dx*R,-.77,dz*R],[dx*R,-4.14,dz*R],.07);
      strut(tom,silver,[dx*R,-4.14,dz*R],[dx*F,-5.05,dz*F],.082);
      barrel(tom,rubber,dx*F,-5.02,dz*F,.125,.24);
      feet.push([x+dx*F,z+dz*F]);
      joint(tom,dark,dx*(r+.08),-1.47,dz*(r+.08),.18);
    }
    blobs.push([x,z,r*1.24,r*1.2,.51]);
    return tom;
  }
  const floorTom=acrylic?standingTom(-6.5,-2.2,2.3,.51,'Floor tom'):standingTom(-6.95,.36,2.49,.51,'Floor tom');
  const floorTom2=acrylic?standingTom(-8.5,-6.95,2.55,1.3,'Second floor tom'):null;
  // One deep, angled rack tom just right of the kick centre line. Support
  // it from the side to leave the amber underside visible from the crowd.
  const rack=group(kit,.42,10.30,.80,'Rack tom');
  rack.rotation.set(-.39,-.08,-.105);
  shell(rack,acrylic?2.0:2.13,3.12,8);
  const post=tripod(4.09,1.52,10.68,1.96,.14);
  post.name='Tom holder';
  strut(kit,silver,[4.09,10.44,1.52],[2.43,10.04,.80],.116);
  joint(kit,dark,4.09,10.44,1.52,.23);
  joint(kit,silver,2.64,10.09,.86,.216);
  // Rim-mounted microphones with compact black grilles and a short flex.
  function mic(tom,x,h,z,side){
    const mount=group(tom,x,h,z,'Tom mic');
    mount.rotation.y=side;
    box(mount,rubber,0,0,0,.24,.25,.27);
    strut(mount,ebony,[0,.09,0],[0,.88,-.25],.069);
    strut(mount,dark,[0,.88,-.25],[0,.91,.05],.068);
    strut(mount,ebony,[0,.91,.02],[0,.66,.68],.164);
    strut(mount,rubber,[0,.66,.67],[0,.54,.91],.175);
    joint(mount,rubber,0,.54,.91,.174);
  }
  mic(rack,acrylic?1.83:1.94,1.57,-1.05,-1.07);
  if(acrylic){
    mic(floorTom,-2.03,2.02,-1.19,1.04);
    mic(floorTom2,-2.25,2.02,-1.32,1.04);
  }else mic(floorTom,-2.20,2.02,-1.29,1.04);
  const snare=group(kit,4.24,6.12,-3.62,'Snare');
  snare.rotation.z=.049;
  shell(snare,2.08,1.35,8,false,dark);
  tripod(4.24,-3.62,4.79,1.87,.39);
  for(const s of [-1,1]){
    const stick=group(snare,s*.139,.921,0,'Hickory stick');stick.rotation.y=.48;
    barrel(stick,wood,0,0,-.074,.095,4.38,7).rotation.x=Math.PI/2;
    strut(stick,wood,[0,0,2.082],[0,0,2.53],.057);
    joint(stick,wood,0,0,2.555,.091);
  }
  for(let i=0;i<3;i++){
    const a=TAU*i/3;
    strut(snare,dark,[0,-1.41,0],[2.12*sin(a),-.64,2.12*cos(a)],.117);
  }
  // Hi-hat and crashes have a thin turned lip and a raised central bell.
  function cymbal(x,y,z,r,tilt,roll,boom,hat=false){
    const height=y-.52-Math.abs(boom)*.89;
    const sx=x-boom,sz=hat?z:z-.25;
    tripod(sx,sz,height,hat?1.92:2.33,hat ? .62:.87);
    if(hat)pedal(x,z,.92,true);
    const a=[sx,height-.075,sz],b=[x,y-.35,z];
    strut(kit,silver,a,b,.085);
    joint(kit,dark,sx,height-.1,sz,.189);
    if(!lite){
      if(Math.abs(boom)>.5){
        const tail=a.map((v,i)=>v+.317*(v-b[i]));
        strut(kit,dark,a,tail,.094);
        strut(kit,rubber,tail,tail.map((v,i)=>v+.108*(a[i]-b[i])),.148);
      }
      barrel(kit,silver,sx,height-.1,sz,.143,.53,10).rotation.z=Math.PI/2;
      box(kit,dark,sx+.294,height-.1,sz,.079,.13,.482);
    }
    const head=group(kit,x,y,z,hat?'Hi-hat':'Crash');
    head.rotation.set(tilt,0,roll);
    const steps=software?32:lite?40:52;
    // Thin hammered bronze dish with a raised bell. The radial subdivisions
    // catch alternating highlights from the stage's fixed brass lighting.
    const profile=[[.021,.096],[.117,.089],[.227,.047],[.54,.02],[.991,-.008],[1,.001]];
    const count=software?3:lite?5:14;
    for(let i=0;i<=count;i++){
      const u=i/count;
      profile.push([.983-.736*u,.003+.032*u+.039*u*u+(!lite&&i%2 ? .0014:0)]);
    }
    profile.push([.178,.113],[.114,.134],[.02,.141]);
    const metalwork=turned(head,brass,0,0,0,profile.map(([a,b])=>[r*a,r*b]),steps);
    shade(metalwork.geometry,(x,y,z,i)=>{
      const R=Math.hypot(x,z)/r;
      const grooves=i%profile.length;
      const brushing=.024*sin(x*121+z*67);
      return (R<.13 ? .72:.972)+brushing+(!lite&&grooves>=6&&grooves<6+count?(grooves%2 ? .062:-.066):0);
    });
    if(!lite){
      ring(head,edge,0,0,0,r,.019,steps);
      ring(head,edge,0,r*.073,0,r*.249,.013,steps);
    }
    if(hat){
      mesh(head,metalwork.geometry,brass,0,-.173,0).rotation.x=Math.PI;
      barrel(head,dark,0,-.394,0,.16,.187,8);
      barrel(head,silver,0,.856,0,.052,1.35,8);
    }
    barrel(head,rubber,0,-.348,0,.221,.21,8);
    barrel(head,dark,0,.08,0,.063,r*.315+.88);
    barrel(head,felt,0,r*.145,0,.168,.188,8);
    barrel(head,silver,0,r*.145+.119,0,.188,.064,8);
    for(const s of [-1,1])box(head,dark,s*.107,r*.145+.218,0,.24,.094,.093).rotation.z=.61*s;
  }
  if(acrylic){
    // Two crashes over the kick, a ride over the floor toms, a china
    // behind the hi-hat. [x,y,z] is the bell, then radius, tilts and boom.
    cymbal(-6.3,12.5,1.5,3.0,-.10,-.12,2.7);
    cymbal(5.9,12.35,1.35,2.8,-.06,.10,-1.5);
    cymbal(-10.4,9.9,-2.4,3.2,-.16,-.13,1.6);
    cymbal(10.2,12.9,-6.2,2.7,.2,.16,-1.3);
    cymbal(8.13,10.48,-2.93,2.2,-.062,.026,0,true);
  }else{
    cymbal(-7.3,12.03,.66,3.03,-.09,-.117,2.89);
    cymbal(-5.82,8.95,4.02,3.30,-.045,-.049,2.26);
    cymbal(6.43,12.24,.71,2.75,.023,.089,-.50);
    cymbal(8.13,10.48,-2.93,2.01,-.062,.026,0,true);
  }
  shade(carpet,(x,y,z)=>{
    const kick=gaussian((x+.35)/2.77,Math.max(0,Math.abs(z-1.54)-2.15)/1.46);
    const snare=gaussian((x-4.24)/2.85,(z+3.62)/2.7);
    const seat=gaussian((x+.12)/2.5,(z+5.29)/2.52);
    let foot=0,toms=1;
    for(const [u,v] of feet){
      const a=x-u,b=z-v;
      if(a*a+b*b<2)foot=Math.max(foot,gaussian(a*2.8,b*2.7));
    }
    for(const [u,v,rx,rz,depth] of blobs)toms*=1-depth*gaussian((x-u)/rx,(z-v)/rz);
    // In daylight the whole deck is evenly lit. At night two pools fall on it.
    const light=acrylic?1.08-.1*gaussian(x/14,(z+16)/7):1+.39*gaussian((x-12)*.18,z*.095)+.24*gaussian((x+10)/5,(z-7)/3);
    const velvet=.018*sin(x*9.5+z*5.2);
    return (light+velvet)*(1-.84*kick)*toms*(1-.49*snare)*(1-.48*seat)*(1-.61*foot);
  });
  return root;
}

