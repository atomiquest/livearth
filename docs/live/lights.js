import * as T from 'three';

// Hazy daylight on the open-air stage, for what you put on it.
// The set itself is lit once when its meshes are made (see stage.js), so
// these lights only shape the things you add, which need a lit material.
//   sun    high and soft over audience-left: the key, and the only shadow
//   sky    bright overcast above, the black deck and felt below
//   front  the open sky over the crowd, from the audience side
//   wall   red-white glow off the lamps of the drum wall, from upstage
//   rig    warm floods of the overhead truss
// const light=lights(scene,renderer,{subject,ground,size}); then light({pos},seconds) in every frame.
//   subject   an Object3D that casts and receives shadows
//   ground    Object3Ds that only receive them
//   size      half the width, in cm, of the square around pos in which shadows are drawn
// pos is a Vector3: the middle of the subject.
export const SUN=new T.Vector3(-5.3,9.38,4);

export function lights(scene,renderer,{subject=null,ground=[],size:half=4.8}={}){
  // Reflection picture for the chrome and lacquer: a milky sky that is
  // brightest toward the sun, the white and red wall upstage with the dark
  // roof and its floods above it, the stands and crowd on the audience side
  // and the black deck below. Longitude 0 is -x, a quarter turn is -z.
  const sky=document.createElement('canvas');
  sky.width=512;sky.height=256;
  const c=sky.getContext('2d'),wash=c.createLinearGradient(0,0,0,256);
  for(const [y,col] of [[0,'#c9d6e6'],[.3,'#e6edf3'],[.47,'#f3f3ee'],[.5,'#8f9499'],[.56,'#3a3c42'],[.8,'#2b2d33'],[1,'#202227']])wash.addColorStop(y,col);
  c.fillStyle=wash;c.fillRect(0,0,512,256);
  // Upstage: roof, flood row, upper drums, video strip, lower drums.
  c.fillStyle='#16171b';c.fillRect(40,0,176,132);
  c.fillStyle='#fff3d6';for(let x=52;x<208;x+=13)c.fillRect(x,50,6,5);
  for(let j=0;j<7;j++)for(let i=0;i<20;i++){
    const red=(i*7+j*13)%11<3||(i>7&&i<12&&j>1&&j<5);
    c.fillStyle=red?'#d8372c':'#eeebe6';
    c.beginPath();c.arc(48+i*8.4,66+j*8.4+(j>3?12:0),3.4,0,6.3);c.fill();
  }
  c.fillStyle='#d9743f';c.fillRect(42,98,172,10);
  // Audience side: pale stands under the roof ring, the crowd in front.
  c.fillStyle='#b7bcc3';c.fillRect(300,104,170,18);
  c.fillStyle='#7c7f86';c.fillRect(300,112,170,3);
  c.fillStyle='#6d6660';c.fillRect(290,123,190,10);
  // The sun as a broad soft patch behind thin cloud.
  const sunX=512*(.5+Math.atan2(SUN.z,SUN.x)/(2*Math.PI)),sunY=256*(.5-Math.asin(SUN.y/SUN.length())/Math.PI);
  for(const dx of [-512,0,512]){
    const glow=c.createRadialGradient(sunX+dx,sunY,2,sunX+dx,sunY,64);
    glow.addColorStop(0,'#ffffff');glow.addColorStop(.3,'#fffbeecc');glow.addColorStop(1,'#fff6e000');
    c.fillStyle=glow;c.fillRect(sunX+dx-64,sunY-64,128,128);
  }
  const env=new T.CanvasTexture(sky);
  env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping;
  scene.environment=env;scene.environmentIntensity=.5;
  const sun=new T.DirectionalLight(0xfff1dd,2.2);
  const front=new T.DirectionalLight(0xe4ecf8,.85);
  const wall=new T.DirectionalLight(0xffb8a4,.8);
  const rig=new T.DirectionalLight(0xffd6a0,.55);
  const fill=new T.HemisphereLight(0xe3ebf6,0x4b4d55,1.05);
  front.position.set(.6,2.2,6);
  wall.position.set(.5,1.6,-6);
  rig.position.set(1.5,7,-2.5);
  scene.add(sun,sun.target,front,wall,rig,fill);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  sun.castShadow=true;
  const size=renderer.domElement.height>=1600?2048:1024;
  sun.shadow.mapSize.set(size,size);
  // The sun stands K times further away when the lit square is larger than the original 9.6 cm.
  const K=half/4.8;
  Object.assign(sun.shadow.camera,{left:-half,right:half,bottom:-half,top:half,near:.1*K,far:28*K});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.006*K;sun.shadow.bias=-.00025;
  // Thin cloud softens the edge of every shadow.
  sun.shadow.radius=3.2;
  subject?.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  for(const model of ground)model.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
  const offset=new T.Vector3(),clear=new T.Color(0xfff1dd),veiled=new T.Color(0xf1f3f6);
  return (state,t=0)=>{
    // Cloud drifting across the sun, and the slow breathing of the wall's lamps.
    // Absolute time only, so seeking and both exporters agree.
    const cloud=.5+.5*Math.sin(.23*t+.6)*Math.cos(.071*t);
    const lamps=.5+.5*Math.sin(.9*t+1.1);
    const pull=state.pull||0;
    sun.position.copy(state.pos).add(offset.set(SUN.x+.5*Math.sin(.71*t),SUN.y,SUN.z+1.1*Math.cos(.62*t)).multiplyScalar(K));
    sun.target.position.copy(state.pos);
    sun.color.copy(clear).lerp(veiled,.55*cloud);
    sun.intensity=2.35-.5*cloud+.15*pull;
    fill.intensity=.98+.2*cloud;
    front.intensity=.8+.16*cloud;
    wall.intensity=.68+.26*lamps+.3*pull;
    rig.intensity=.5+.12*Math.cos(.64*t);
  };
}
