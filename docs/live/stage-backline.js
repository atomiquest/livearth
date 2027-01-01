// Band equipment on the festival stage: drum riser and orange kit, two full
// guitar stacks, the wall of bass cabinets, floor wedges, stands and pedal
// boards. Centimetres, world coordinates (see stage-spec.js): upstage is -Z,
// the audience is at +Z, audience-right is +X. All light is baked.
//   makeStageBackline({software}) -> {group, amp, footprints, views}
// group      THREE.Group already placed in the world (deck at STAGE.floorY)
// amp        {x,y,z} world point at the input jack of the nearest amp head
// footprints [{x,z,a,w,d,h}] for contact shadows on the deck: centre, yaw in
//            radians, HALF width and HALF depth (as the old mark() used them)
//            and height. Entries with w <= 14 are small round feet.
// views      suggested inspection cameras {pos,target,fov}
import * as T from 'three';
import {STAGE,ZONES} from './stage-spec.js';
import {makeDrums} from './drums.js';
import {makeStack,socket} from './combo.js';
import {makeMic} from './backline.js';
import {createBatch,frame,bakeObject,rng,TAU} from './backline-kit.js';
import {C,grilleMap,bassCabinet,bassHead,rackCase,wedge,micStand,bottle,towel,pedalBoard,coil,roadCase,guitarStand,standGuitar,flats,ampCloth,workBox,cableTrunk} from './backline-props.js';
const {sin,PI,atan2,round}=Math,rad=PI/180;
// Where the kit, the players and their floor gear are.
const KIT=[30,-285];                                  // centre of the kit on the riser
const SPOT={bass:[-230,120],vocal:[30,168],guitar:[290,120]};
const STACK_YAW=-3*rad,BASS_YAW=4*rad;

export function makeStageBackline({software=false}={}){
  const group=new T.Group();group.name='Festival backline';
  group.position.y=STAGE.floorY;
  const footprints=[],mark=(x,z,a,w,d,h)=>footprints.push({x:round(x*10)/10,z:round(z*10)/10,a,w,d,h});
  const dice=rng(9071);
  const add=(batch,name,map)=>{const m=batch.mesh(name,map);group.add(m);return m;};

  // ---- Drum riser, kit and the things standing on the riser -------------
  const [rx,rz]=ZONES.drumRiser.c,[rw,rd]=ZONES.drumRiser.size,rh=ZONES.drumRiser.height;
  {
    const b=createBatch(),f=frame(b,rx,0,rz,0);
    // Pleated black skirt on all four sides, hung just inside the deck edge.
    const pitch=software?5:3.5,drop=rh-3.4;
    const side=(len,px,pz,yaw)=>{
      const g=new T.PlaneGeometry(len,drop,round(len/pitch),2),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=p.getY(i)/drop+.5;
        const fold=sin(u*TAU/(4.2*pitch)+1.4*sin(u*.07))+.35*sin(u*TAU/(9*pitch)+2);
        p.setZ(i,1.1*fold*(1-.4*v));
      }
      g.computeVertexNormals();g.rotateY(yaw);
      f.geo(g,px,drop/2,pz,[37,36,41]);
    };
    side(rw,0,rd/2-1.4,0);side(rw,0,-rd/2+1.4,PI);side(rd,rw/2-1.4,0,PI/2);side(rd,-rw/2+1.4,0,-PI/2);
    // Deck edge. The carpet of the kit module is the top surface.
    for(const s of [-1,1]){
      f.box(0,rh-2.3,s*(rd/2+.9),rw+3.4,3.4,1.6,[46,46,50],.08);
      f.box(s*(rw/2+.9),rh-2.3,0,1.6,3.4,rd+3.4,[46,46,50],.08);
      f.box(0,rh-.35,s*(rd/2+.9),rw+3.4,.5,1.6,C.alu,.3);
      f.box(s*(rw/2+.9),rh-.35,0,1.6,.5,rd+3.4,C.alu,.3);
    }
    add(b,'Drum riser skirt and edge');
    mark(rx,rz,0,rw/2+1.7,rd/2+1.7,rh);
  }
  {
    const b=createBatch(),holder=new T.Group();
    const kit=makeDrums(T,software,{style:'acrylic',bare:true,lean:true,
      carpet:{w:rw/8,d:rd/8,x:(rx-KIT[0])/8,z:(rz-KIT[1])/8,cells:software?.75:1.2}});
    holder.add(kit);holder.position.set(KIT[0],rh,KIT[1]);holder.scale.setScalar(8);
    const head=kit.getObjectByName('Resonant head');
    bakeObject(b,holder,{ground:rh,skip:o=>o===head});
    add(b,'Orange acrylic drum kit, hardware and riser carpet');
    // The printed front head keeps its own small texture.
    const face=new T.Mesh(head.geometry.clone().applyMatrix4(head.matrixWorld),head.material);
    face.material.fog=false;face.name='Kick drum front head';group.add(face);
  }
  {
    // Mics on stands, the drum fill, water and towels. Kit coordinates.
    const b=createBatch(),f=frame(b,KIT[0],rh,KIT[1],0);
    micStand(f.child(31,0,61),{h:21,legs:15,phase:.5,reach:[-18,6,-17],kind:'kick',aim:[0,-.05,-1]});
    micStand(f.child(-108,0,-78),{h:172,legs:20,phase:0,reach:[52,30,52],kind:'pencil',aim:[.15,-1,.1]});
    micStand(f.child(108,0,-92),{h:172,legs:20,phase:PI,reach:[-50,30,60],kind:'pencil',aim:[-.15,-1,.1]});
    micStand(f.child(104,0,-12),{h:70,legs:18,phase:.9,reach:[-27,21,-9],kind:'pencil',aim:[-.6,-.75,-.1]});
    // Drum fill: a black two-way box behind the drummer's right shoulder.
    const m=f.child(-85,0,-125,40*rad);
    m.box(0,30,0,52,58,42,C.black);
    m.box(0,30,21.3,46,52,.8,[56,59,66],.2);
    m.dial(0,22,22.2,17,1.2,[38,40,45],.15,software?14:20);
    m.dial(0,22,22.9,6,1,[50,52,58],.2,10);
    m.box(0,47,22.2,30,9,1.2,[36,38,43],.15);
    for(const s of [-1,1]){m.box(s*26.2,36,0,.6,12,20,C.soot);m.box(s*22,.6,0,6,1.2,34,C.rubber);}
    // Bottles along the front edge and beside the throne.
    for(const [x,z,s,full,blue] of [[86,66,1,1,1],[95,68,.96,0,1],[104,65,1,1,0],[114,67,.94,1,1],[-106,64,1,1,1],[-97,67,.95,0,1],[-88,64,1,1,0],[26,-70,.95,0,1],[35,-73,1,1,1]]){
      bottle(f,x,0,z,s,!!full,!!blue);
    }
    towel(f,-52,0,60,34,22,.2);
    // A second towel hangs over the front edge.
    const hang=f.child(72,0,66,.04).small(1);
    hang.box(0,.9,0,27,1.6,19,[292,290,280]);
    hang.box(0,-9.5,11.6,27,22,1.4,[286,284,274]);
    hang.box(0,-2.6,12.2,27,1.2,1.8,[120,150,190]);
    hang.box(0,-17,12.2,27,.9,1.8,[120,150,190]);
    add(b,'Drum mics, drum fill, water and towels');
  }

  // ---- Guitar rig: two full stacks side by side -------------------------
  const [sx,sz]=ZONES.guitarStacks.c,pivot=frame(null,sx,0,sz,STACK_YAW);
  const stack=makeStack(software,'black',{daylight:true});
  // Salt-and-pepper cloth instead of the near-black weave, so the stacks
  // read as lit cabinets when they are out of focus behind the guitarist.
  // The new map takes the place (and the size) of the one it replaces.
  stack.traverse(o=>{
    if(!o.isMesh||o.name!=='Basket weave')return;
    o.material.map=ampCloth(software);o.material.name='Amp grille cloth, salt and pepper';
  });
  let amp=null;
  for(const [i,lx] of [-39.5,39.5].entries()){
    const o=i?stack.clone():stack,p=pivot.world(lx,0,0);
    o.position.copy(p);o.rotation.y=STACK_YAW;
    o.name=i?'Guitar stack, audience right':'Guitar stack with the guitar input';
    group.add(o);mark(p.x,p.z,STACK_YAW,38.5,18.5,170);
    if(!i){
      const j=pivot.world(lx+socket[0],socket[1],socket[2]);
      amp={x:j.x,y:j.y+STAGE.floorY,z:j.z};
    }
  }
  {
    // Bright trim on the stacks: chrome corner caps, a larger lit jewel and
    // a small status lamp on each head, and pale things left on top.
    const b=createBatch();
    for(const [i,lx] of [-39.5,39.5].entries()){
      const p=pivot.world(lx,0,0),f=frame(b,p.x,0,p.z,STACK_YAW);
      // [centre height, half height, front z at the bottom, lean of the top half]
      for(const [cy,hh,z,lean] of [[35.9,34.4,17.2,0],[106.2,34.4,17.2,.173],[155.25,13.25,11.2,0]]){
        for(const sx of [-1,1])for(const sy of [-1,1]){
          const back=sy>0?lean*hh:0;
          f.box(sx*(cy>150?36.4:36.8),cy+sy*(hh-1.6),z-back-1.2,3.6,3.6,3.4,C.chrome,.8);
        }
      }
      f.dial(-21.75,148,12.3,1.75,.5,C.chrome,.8,12);
      f.ball(-21.75,148,12.6,1.3,[255,58,26],-1,10);
      f.ball(-21.95,148.25,13.5,.5,[255,214,170],-1,6);
      f.dial(21.4,148,11.9,.75,.5,[90,255,120],-1,8);
      const top=f.child(0,168.6,-2.5,0);
      if(!i){
        towel(top,-23,0,1,24,17,.08);
        bottle(top,24,0,2,1,true,true);bottle(top,32,0,-3,.95,false,true);
      }else{
        // Small pale flight case and a coil of orange cable.
        top.box(-17,10,0,36,18,25,[250,252,255],.05);
        for(const s of [-1,1]){
          top.box(-17+s*18,10,12.5,1.4,18.4,1.4,C.alu,.5);top.box(-17,10+s*9,12.5,36.4,1.4,1.4,C.alu,.5);
          top.box(-17+s*18,19,0,1.4,1.4,25.4,C.alu,.5);
        }
        top.box(-17,13,12.9,7,5,.8,C.steel,.4);
        top.geo(new T.TorusGeometry(8.5,1.7,5,software?10:14).rotateX(PI/2),22,1.8,1,[236,120,30],.05);
        bottle(top,-17,19,0,.95,true,false);
      }
    }
    add(b,'Amp stack trim, pilot lights and things on top');
  }

  // ---- Bass rig: eight cabinets two high, head and rack on top ----------
  const [bx,bz]=ZONES.bassRig.c;
  {
    const b=createBatch(),gb=createBatch(),f=frame(b,bx,0,bz,BASS_YAW),faces=frame(gb,bx,0,bz,BASS_YAW);
    for(let col=0;col<4;col++)for(let row=0;row<2;row++){
      const x=(col-1.5)*82;
      bassCabinet(f,faces,x,2+row*62,col===0?-1:col===3?1:0);
      if(!row)for(const s of [-1,1])for(const t of [-1,1])f.box(x+s*30,1,t*15,7,2,7,C.rubber);
    }
    bassHead(f.child(22,126,-2),0,0,dice);
    rackCase(f.child(98,126,-1),0,0,dice);
    bottle(f,-118,126,6,1,true,true);bottle(f,-108,126,9,.95,false,true);
    towel(f,-70,126,2,30,20,-.15,[196,60,50]);
    // Speaker leads drop behind the wall.
    f.tube([[22,136,-19],[20,134,-25],[10,100,-27],[4,40,-26],[0,2,-30]],.7,C.rubber,.05,4,10);
    add(b,'Bass cabinets, head and rack');
    add(gb,'Bass cabinet grilles',grilleMap(software));
    const w=frame(null,bx,0,bz,BASS_YAW).world(0,0,0);
    mark(w.x,w.z,BASS_YAW,165,22.5,126);
  }

  // ---- Downstage: wedges, stands, pedal boards, cables and paper --------
  {
    const b=createBatch(),f=frame(b,0,0,0,0),wz=ZONES.wedges.z;
    // Each wedge is turned a little toward its player.
    const aim=(x,z,[px,pz])=>atan2(px-x,pz-250-z);
    const line=[[-266,wz-6,SPOT.bass],[-196,wz,SPOT.bass],[-76,wz+6,SPOT.vocal],[-6,wz+10,SPOT.vocal],
      [66,wz+10,SPOT.vocal],[136,wz+6,SPOT.vocal],[256,wz,SPOT.guitar],[326,wz-6,SPOT.guitar]];
    for(const [x,z,spot] of line){
      const yaw=aim(x,z,spot);
      wedge(frame(b,x,0,z,yaw));mark(x,z,yaw,31,24.5,37);
    }
    // Wedge leads: a link between each pair and a run off to the wings.
    const lead=(pts,r=.62,c=[26,26,30])=>f.tube(pts,r,c,.06,software?4:5,pts.length*(software?3:5));
    lead([[-266,6,wz+20],[-262,.6,wz+34],[-230,.6,wz+42],[-200,.6,wz+38],[-196,6,wz+26]]);
    lead([[-270,6,wz+20],[-290,.6,wz+40],[-380,.6,wz+52],[-520,.6,wz+30],[-640,.6,wz-40]]);
    lead([[-72,6,wz+31],[-60,.6,wz+46],[-20,.6,wz+50],[-8,6,wz+35]]);
    lead([[68,6,wz+35],[80,.6,wz+50],[122,.6,wz+47],[134,6,wz+31]]);
    lead([[-2,6,wz+35],[10,.6,wz+52],[52,.6,wz+54],[64,6,wz+35]]);
    lead([[138,6,wz+31],[160,.6,wz+52],[214,.6,wz+50],[250,.6,wz+38],[256,6,wz+25]]);
    lead([[258,6,wz+25],[270,.6,wz+40],[310,.6,wz+38],[324,6,wz+20]]);
    lead([[330,6,wz+19],[352,.6,wz+40],[450,.6,wz+50],[590,.6,wz+20],[700,.6,wz-60]]);

    // Lead vocal: straight stand with a round base at centre front. The
    // older stand module is turned so the mic faces upstage.
    const holder=new T.Group(),mic=makeMic(T);
    holder.add(mic);holder.position.set(SPOT.vocal[0],0,SPOT.vocal[1]+38);
    holder.rotation.y=120.3*rad;holder.scale.setScalar(10.4);
    bakeObject(b,holder,{ground:0});
    mark(SPOT.vocal[0],SPOT.vocal[1]+38,0,12,12,3);
    // Boom stands for the two backing vocals.
    for(const [x,z,reach,phase] of [[SPOT.bass[0]+26,SPOT.bass[1]+54,[-12,34,-26],.4],[SPOT.guitar[0]-28,SPOT.guitar[1]+54,[12,34,-26],1.1]]){
      micStand(frame(b,x,0,z,0),{h:124,legs:30,phase,reach,kind:'vocal',aim:[0,.12,-1]});
      mark(x,z,0,14,14,4);
      lead([[x+2,10,z+2],[x+5,.6,z+9],[x+2,.6,z+40],[x+(x<0?-30:30),.6,z+64],[x+(x<0?-150:150),.6,z+72],[x+(x<0?-330:330),.6,z+20]],.5);
    }

    // Pedal boards in front of the guitarist and the bassist.
    const orange=[232,120,30],yellow=[235,200,40],green=[60,160,80],blue=[50,110,200],red=[200,44,40],purple=[124,74,172],
      silver=[172,174,180],white=[226,226,220],sky=[120,190,230],pink=[230,120,160],cream=[228,214,170],forest=[30,92,62];
    const gp=[SPOT.guitar[0]+46,SPOT.guitar[1]+24],gy=-.06;
    pedalBoard(frame(b,gp[0],0,gp[1],gy),100,38,[
      [-42,-8,9.5,24,5,C.soot,'rocker'],[-30,-9,7,11.5,5,orange],[-20.5,-9,7,11.5,5,yellow],[-11,-9,7,11.5,5,green],
      [-1.5,-9,7,11.5,5,sky],[8,-9,7,11.5,5,red],[17.5,-9,7,11.5,5,purple],[27.5,-9,8.5,11.5,5,silver],[40,-8.5,11.5,12.5,5.5,white],
      [-38,10,15,8,4,[44,44,48],'brick'],[-22,9.5,9,11.5,5,blue],[-11,9.5,7,11.5,5,pink],[-1.5,9.5,7,11.5,5,cream],
      [8,9.5,7,11.5,5,forest],[17.5,9.5,7,11.5,5,orange],[28,9.5,9,11.5,5,[40,40,44]],[41,8,9.5,24,5,C.soot,'rocker'],
    ],dice,software);
    mark(gp[0],gp[1],gy,51,20,8);
    const bp=[SPOT.bass[0]-34,SPOT.bass[1]+26],by=.08;
    pedalBoard(frame(b,bp[0],0,bp[1],by),58,34,[
      [-21,-7.5,7,11.5,5,red],[-11.5,-7.5,7,11.5,5,silver],[-2,-7.5,7,11.5,5,yellow],[9,-7.5,10,12.5,5.5,green],[21.5,-7,9.5,24,5,C.soot,'rocker'],
      [-19,8.5,15,8,4,[44,44,48],'brick'],[-4,8.5,7,11.5,5,orange],[6,8.5,7,11.5,5,blue],
    ],dice,software);
    mark(bp[0],bp[1],by,30,18,8);
    // Leads from the boards to the rigs, and a spare coil by each board.
    lead([[gp[0]+49,2.5,gp[1]+14],[gp[0]+62,.7,gp[1]+12],[440,.7,60],[452,.7,-120],[428,.7,-270],[388,.7,-322],[350,.7,-338],[339,8,-342]],.6);
    lead([[bp[0]-28,2.5,bp[1]+12],[bp[0]-42,.7,bp[1]+8],[-372,.7,40],[-390,.7,-140],[-360,.7,-280],[-318,.7,-318],[-300,6,-325]],.6);
    coil(f,gp[0]+72,gp[1]-22,12,3,[30,30,34],dice,software);mark(gp[0]+72,gp[1]-22,0,13,13,2);
    coil(f,bp[0]-52,bp[1]-18,11,3,[30,30,34],dice,software);mark(bp[0]-52,bp[1]-18,0,12,12,2);
    // Set lists (blank ruled sheets) and tape marks.
    const sheet=(x,z,yaw)=>{
      flats(f,[[x,z,yaw,21,29.7,C.paper]]);
      const q=f.child(x,.2,z,yaw);
      for(let i=0;i<9;i++)q.geo(new T.PlaneGeometry(9+7*dice(),.9).rotateX(-PI/2),-4+3*dice(),1.2,-11+i*2.7,[70,70,78],-1);
    };
    sheet(SPOT.bass[0]+38,SPOT.bass[1]+72,.2);sheet(SPOT.vocal[0]+44,SPOT.vocal[1]+62,-.12);
    sheet(SPOT.guitar[0]-36,SPOT.guitar[1]+82,.1);sheet(-118,-150,.3);
    flats(f,[[SPOT.bass[0],SPOT.bass[1],.1,22,4.8,C.tape],[SPOT.bass[0],SPOT.bass[1],PI/2+.1,22,4.8,C.tape],
      [SPOT.guitar[0],SPOT.guitar[1],-.08,22,4.8,C.tape],[SPOT.guitar[0],SPOT.guitar[1],PI/2-.08,22,4.8,C.tape],
      [SPOT.vocal[0],SPOT.vocal[1],0,30,4.8,C.tape]]);
    add(b,'Wedges, stands, pedal boards, leads and set lists');
  }

  // ---- Side dressing: guitar tech's case, a spare guitar, a bucket -------
  {
    const b=createBatch();
    const cx=sx+158,cz=sz-8,cy=-8*rad,rc=frame(b,cx,0,cz,cy);
    // A pale laminate case: it sits beside the stacks behind the guitarist.
    roadCase(rc.sun(),112,62,56,[250,252,255]);mark(cx,cz,cy,56,28,72);
    towel(rc,-30,71,2,30,20,.1);
    bottle(rc,10,71,-8,1,true,true);bottle(rc,22,71,6,.95,true,false);
    rc.box(38,74,0,26,6,34,[38,60,48],.1);                       // closed pedal case
    const gx=sx+112,gz=sz+52,gyaw=-24*rad,gs=frame(b,gx,0,gz,gyaw);
    guitarStand(gs);standGuitar(gs,software);mark(gx,gz,gyaw,21,17,6);
    // The deck bakes contact shadows from geometry between 2 and 45 cm
    // above it. The stacks only have feet there, so each gets a plate
    // hidden inside its lower cabinet.
    for(const lx of [-39.5,39.5]){const p=pivot.world(lx,0,0);frame(b,p.x,0,p.z,STACK_YAW).box(0,3.2,-.5,73,.8,33,C.soot);}
    // White bucket at the corner of the riser.
    const k=frame(b,rx-rw/2-18,0,rz+rd/2+14,0);
    k.lathe(0,0,0,[[0,.6],[10.4,.6],[10.6,0],[11,0],[13.6,27],[14.2,27],[14.2,28.2],[13,28.2],[10.4,1.6],[0,1.6]],software?12:18,[290,290,284],.12);
    mark(k.x,k.z,0,12,12,28);
    add(b,'Road case, spare guitar and bucket');
  }

  // ---- Guitar world in the audience-right wing ---------------------------
  // Pale cases, a work box, spare guitars and a cable trunk in open daylight,
  // each turned toward centre stage. From the guitar they stand where the
  // camera looks when it swings to audience-right, in front of the black
  // side masking, 6 m and more from the road case at centre.
  {
    const b=createBatch(),[gcx,gcz]=ZONES.guitarCase.c;
    const put=(x,z,turn=0)=>{const yaw=atan2(gcx-x,gcz-z)+turn;return {f:frame(b,x,0,z,yaw).sun(),yaw};};
    // Three spare guitars on stands, nearest the audience.
    const finishes=[{top:[262,258,240],side:[236,232,214],guard:[70,44,34]},{top:[150,206,226],side:[120,176,198],guard:[250,250,244]},null];
    for(const [i,[x,z]] of [[640,-28],[652,-70],[640,-112]].entries()){
      const {f,yaw}=put(x,z,(i-1)*.12);
      guitarStand(f);standGuitar(f,software,finishes[i]);mark(x,z,yaw,21,17,6);
    }
    // Tall work box, open toward the stage.
    {
      const {f,yaw}=put(668,-176);
      workBox(f);mark(668,-176,yaw,38,29,178);
      towel(f,-14,178,-4,26,18,.1);bottle(f,18,178,-2,1,true,true);
    }
    // Two pale flight cases, one on the other, with a towel and water on top.
    {
      const {f,yaw}=put(664,-272);
      roadCase(f,118,58,56,[250,252,255]);mark(664,-272,yaw,59,28,67);
      const up=f.child(-12,67,-2,.14);
      roadCase(up,84,40,48,[232,236,242],false);
      towel(up,-16,41,0,28,20,-.1);bottle(up,20,41,4,1,true,true);bottle(up,29,41,-5,.95,true,false);
      f.geo(new T.TorusGeometry(9.5,1.9,5,software?10:14).rotateX(PI/2),44,69,2,[236,120,30],.05);
    }
    // Cable trunk with its lid open.
    {
      const {f,yaw}=put(640,-372);
      cableTrunk(f,software);mark(640,-372,yaw,52,27,55);
    }
    add(b,'Guitar world: cases, work box, spare guitars and cable trunk');
  }

  const views={
    drums:{pos:[-190,60,-90],target:[20,0,-295],fov:36},
    drumsRight:{pos:[215,45,-60],target:[25,5,-290],fov:36},
    drumsFront:{pos:[45,20,-30],target:[28,0,-290],fov:36},
    stacks:{pos:[215,15,-125],target:[300,5,-360],fov:44},
    ampHead:{pos:[amp.x-20,amp.y+12,amp.z+85],target:[amp.x-22,amp.y+2,amp.z],fov:34},
    bass:{pos:[-215,10,-60],target:[-290,-15,-350],fov:44},
    guitarWorld:{pos:[400,30,-80],target:[655,-20,-200],fov:50},
  };
  return {group,amp,footprints,views};
}
