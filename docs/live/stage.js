// Open-air festival stage in world centimetres, sharing the guitar's camera.
// Layout numbers live in stage-spec.js: upstage (the wall of oil drums) is -z,
// the audience is at +z, audience-right is +x. The guitar lies on a road case
// at centre stage. Every surface is lit once, when its mesh is made, for
// hazy daylight; nothing here needs a light in the scene.
import * as T from 'three';
import {STAGE,ZONES} from './stage-spec.js';
import {makePodium} from './podium.js';
import {makeFloor} from './floor.js';
import {makeStadium} from './stadium.js';
import {plugIn} from './lead.js';
// ── Parts built in their own modules ──────────────────────────────────────
// Each exports make…({software}) and returns {group, update?(t), haze?} with
// its meshes already in world coordinates.
import {makeBarrelWall} from './barrel-wall.js';       // drum wall, video strip, wing towers
import {makeStageBackline} from './stage-backline.js'; // riser, kit, stacks, bass rig, wedges; also returns amp
import {makeStageRig} from './stage-rig.js';           // roof, trusses, PA, fascia, barrier, crowd

// Overcast sky, also the clear colour behind anything past the far plane.
export const SKY=0xdfe6ee;
// Direction to the soft sun (unit vector): high, over audience-left.
export const SUN=[-.461,.816,.348];
// Input jack to aim the cable at if the backline is missing.
const [sx,sz]=ZONES.guitarStacks.c,[sw,sd]=ZONES.guitarStacks.size;
const SPARE_AMP={x:sx-sw/4-22,y:STAGE.floorY+163,z:sz+sd/2+1};

// One call per part. A part that throws is reported and left out, so the
// rest of the stage still appears.
function part(name,make,software){
  if(typeof make!=='function')return null;
  try{
    const made=make({software});
    if(made?.group){if(!made.group.name)made.group.name=name;return made;}
    console.error('Stage part returned no group: '+name);
  }catch(error){console.error('Stage part skipped: '+name,error);}
  return null;
}

// guitar: true when a guitar lies on the road case at centre stage. Then its shadow is on the pad and a cable runs from its
// jack to the amplifier. false leaves the case empty and the cable away.
export function createStage({scene,software=false,guitar=true}){
  const root=new T.Group();root.name='Festival stage';
  scene.background=new T.Color(SKY);
  const wall=part('Barrel wall',makeBarrelWall,software);
  const backline=part('Backline',makeStageBackline,software);
  const rig=part('Lighting rig, PA and crowd',makeStageRig,software);
  const parts=[wall,backline,rig].filter(Boolean);
  // All measurements are cm. The 25.5-inch scale and the tiny performer
  // are the original ones; the set around them is at real scale.
  const stadium=makeStadium(software);
  const stand=makePodium(software,guitar);
  const amp=backline?.amp&&Number.isFinite(backline.amp.x+backline.amp.y+backline.amp.z)?backline.amp:SPARE_AMP;
  const cable=guitar?plugIn(root,amp,STAGE.floorY,software):null;
  const own=[stadium.group,stand,...root.children];
  root.add(stadium.group,stand);
  for(const p of parts)root.add(p.group);
  root.updateMatrixWorld(true);
  // The deck comes last: its contact shadows are baked from what stands on it.
  const floor=makeFloor(STAGE.floorY,[stand,...parts.map(p=>p.group)],cable,software);
  root.add(floor);own.push(floor);
  scene.add(root);
  root.updateMatrixWorld(true);
  // Nothing of ours moves. The other parts keep control of their own matrices.
  root.matrixAutoUpdate=false;
  for(const o of own)o.traverse(child=>{child.matrixAutoUpdate=false;});
  function update(t,camera){
    for(const p of parts)p.update?.(t,camera);
  }
  // Additive glows drawn over the software picture. A part may supply its own.
  function haze(ctx,camera,width,height){
    for(const p of parts)p.haze?.(ctx,camera,width,height);
  }
  update(0);
  return {group:root,update,haze,amp,parts:{wall:!!wall,backline:!!backline,rig:!!rig}};
}
