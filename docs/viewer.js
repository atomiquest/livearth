// The stage on a page: a few places to stand, and a camera to walk about with.
//   ?view=<place>   open at that place (the names in PLACES)      ?ui=0   without the buttons
import * as T from 'three';
import {createStage} from './live/stage.js';
import {STAGE} from './live/stage-spec.js';

// Centimetres. Upstage, where the wall of drums is, is -Z; the crowd is at +Z; +X is the right hand side seen from the crowd.
// pos, tg: from where, at what. aspect: width / height of what has to stay in the window around tg; on a narrower one the
// camera backs away, or, where there is something behind it (stay), takes a wider lens. tall: another place for an upright window.
const PLACES={
  stage:{label:'The stage',pos:[30,-20,3000],tg:[30,520,-100],fov:46,aspect:1.3,tall:{pos:[30,210,2350],tg:[30,500,-250],fov:56,aspect:.56}},
  front:{label:'Front row',stay:true,pos:[-330,-20,640],tg:[40,130,-420],fov:58,aspect:1.1,tall:{pos:[-330,-20,640],tg:[40,210,-420],fov:58,aspect:.62}},
  centre:{label:'Centre stage',stay:true,pos:[104,78,215],tg:[14,20,-330],fov:56,aspect:1.05},
  wall:{label:'Oil drums',stay:true,pos:[-70,40,40],tg:[60,190,-560],fov:50,aspect:.9},
  kit:{label:'Drum kit',pos:[-190,60,-90],tg:[20,0,-295],fov:38,aspect:1.05},
  stacks:{label:'Amp stacks',pos:[215,15,-125],tg:[300,5,-360],fov:44,aspect:.8},
  bass:{label:'Bass rig',pos:[-150,20,-60],tg:[-290,0,-350],fov:46,aspect:.95},
  drummer:{label:'Drummer’s seat',stay:true,pos:[30,86,-430],tg:[30,-10,900],fov:62,aspect:1.2,tall:{pos:[30,92,-430],tg:[30,-60,900],fov:62,aspect:.72}},
  crowd:{label:'Over the crowd',pos:[-620,330,2050],tg:[30,210,-300],fov:42,aspect:1.3,tall:{pos:[-560,420,1950],tg:[30,260,-300],fov:52,aspect:.62}},
};
const REACH=14000,GROUND=STAGE.floorY-STAGE.deckHeight+14;
const $=id=>document.getElementById(id),{clamp,lerp,degToRad}=T.MathUtils,query=new URLSearchParams(location.search);
const canvas=$('view'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(query.get('ui')==='0')document.body.classList.add('bare');

function start(){
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}
  catch{$('wait').textContent='This browser cannot show 3D (WebGL 2 is missing).';document.documentElement.dataset.ready='error';return;}
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,4,REACH),stage=createStage({scene,guitar:false});

  // ---- the camera: a point it looks at, a direction and a distance
  const eye={tg:new T.Vector3(),a:0,e:0,d:1,fov:50};
  let place='stage',from=null,since=0,touched=false;
  const spot=name=>{
    const row=PLACES[name],r=innerHeight>innerWidth&&row.tall?{...row,...row.tall}:row,tg=new T.Vector3(...r.tg),v=new T.Vector3(...r.pos).sub(tg),d=v.length();
    const short=Math.max(1,(r.aspect||1)/(innerWidth/innerHeight)),wide=Math.min(92,2*Math.atan(Math.tan(degToRad(r.fov)/2)*short)*180/Math.PI);
    return {tg,a:Math.atan2(v.x,v.z),e:Math.asin(v.y/d),d:r.stay?d:d*short,fov:r.stay?wide:r.fov};
  };
  function go(name,at=performance.now()){
    place=name;touched=false;const to=spot(name);
    from=calm||at===0?null:{...eye,tg:eye.tg.clone()};since=at;
    if(from){while(to.a-from.a>Math.PI)from.a+=2*Math.PI;while(to.a-from.a<-Math.PI)from.a-=2*Math.PI;}
    goal=to;if(!from)Object.assign(eye,to,{tg:to.tg.clone()});
    for(const b of $('views').children){
      b.setAttribute('aria-pressed',String(b.dataset.view===name));
      if(b.dataset.view===name)b.scrollIntoView({inline:'center',block:'nearest',behavior:calm||at===0?'auto':'smooth'});
    }
  }
  let goal=spot('stage');
  for(const [name,{label}] of Object.entries(PLACES)){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.view=name;b.onclick=()=>go(name);$('views').append(b);
  }
  const mine=()=>{from=null;touched=true;for(const b of $('views').children)b.setAttribute('aria-pressed','false');};
  const turn=(dx,dy)=>{mine();eye.a-=dx;eye.e=clamp(eye.e+dy,-.5,1.5);};
  const zoom=k=>{mine();eye.d=clamp(eye.d*k,40,6000);};
  const slide=(dx,dy)=>{mine();const s=2*eye.d*Math.tan(degToRad(eye.fov)/2)/innerHeight;
    eye.tg.add(new T.Vector3(1,0,0).applyQuaternion(camera.quaternion).multiplyScalar(-dx*s)).add(new T.Vector3(0,1,0).applyQuaternion(camera.quaternion).multiplyScalar(dy*s));
    eye.tg.set(clamp(eye.tg.x,-2500,2500),clamp(eye.tg.y,GROUND,1600),clamp(eye.tg.z,-900,3500));};
  const held=new Map();
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);held.set(e.pointerId,[e.clientX,e.clientY]);});
  canvas.addEventListener('pointermove',e=>{
    const last=held.get(e.pointerId);if(!last)return;
    const now=[e.clientX,e.clientY],dx=now[0]-last[0],dy=now[1]-last[1];
    if(held.size===1){if(e.shiftKey||e.buttons===2)slide(dx,dy);else turn(dx*.0052,dy*.0042);}
    else{
      const other=[...held].find(([id])=>id!==e.pointerId)[1],gap=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);
      zoom(clamp(gap(last)/Math.max(1,gap(now)),.8,1.25));slide(dx/2,dy/2);
    }
    held.set(e.pointerId,now);
  });
  for(const kind of ['pointerup','pointercancel'])canvas.addEventListener(kind,e=>held.delete(e.pointerId));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-200,200)*.0014));},{passive:false});
  canvas.tabIndex=0;
  canvas.addEventListener('keydown',e=>{
    const k={ArrowLeft:[.06,0],ArrowRight:[-.06,0],ArrowUp:[0,.05],ArrowDown:[0,-.05]}[e.key];
    if(k)turn(...k);else if(e.key==='+'||e.key==='=')zoom(.9);else if(e.key==='-')zoom(1.1);else if(e.key==='0')go(place);else return;
    e.preventDefault();
  });
  addEventListener('resize',()=>{if(!touched){const to=spot(place);goal=to;if(!from)Object.assign(eye,to,{tg:to.tg.clone()});}});

  // ---- drawing
  let frames=0;
  function draw(now){
    requestAnimationFrame(draw);if(document.hidden)return;
    if(from){
      const u=clamp((now-since)/1400,0,1),k=u*u*u*(u*(6*u-15)+10);
      eye.tg.lerpVectors(from.tg,goal.tg,k);eye.a=lerp(from.a,goal.a,k);eye.e=lerp(from.e,goal.e,k);eye.fov=lerp(from.fov,goal.fov,k);eye.d=Math.exp(lerp(Math.log(from.d),Math.log(goal.d),k));
      if(u>=1)from=null;
    }
    // (left alone, the camera breathes a little, so that the depth of the set is felt)
    const sway=calm||touched||from||query.has('still')?0:.035*Math.sin((now-since-1400)*.00022),a=eye.a+sway;
    camera.position.set(Math.sin(a)*Math.cos(eye.e),Math.sin(eye.e),Math.cos(a)*Math.cos(eye.e)).multiplyScalar(eye.d).add(eye.tg);
    camera.position.y=Math.max(camera.position.y,GROUND);
    camera.lookAt(eye.tg);
    const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(3200000/(w*h)));
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    const size=renderer.getSize(new T.Vector2());if(size.x!==w||size.y!==h)renderer.setSize(w,h,false);
    camera.fov=eye.fov;camera.aspect=w/h;camera.updateProjectionMatrix();
    stage.update(query.has('still')?2:now*.001,camera);renderer.render(scene,camera);
    if(++frames===2){$('wait').hidden=true;document.documentElement.dataset.ready='3d';}
  }
  go(PLACES[query.get('view')]?query.get('view'):'stage',0);
  requestAnimationFrame(draw);
}
// (one frame for the message before the set is built: that takes a second or two)
requestAnimationFrame(()=>setTimeout(()=>{try{start();}catch(e){console.error(e);$('wait').textContent='The stage could not be built: '+e.message;document.documentElement.dataset.ready='error';}},30));
