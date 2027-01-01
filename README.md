# livearth

An open-air festival stage in 3D, built in code: a wall of 512 white and red oil drums with a video strip through it, two wing towers, an orange drum kit on a riser, amp stacks, a bass rig, wedges, roof, trusses and floods, PA, side screens, a barrier, a crowd and the stadium around it.

![The stage from over the crowd](docs/stage.jpg)
![From the drummer's seat, and the drum kit](docs/more.jpg)

It was made for the film *Can't Stop* (a tiny guitarist who plays a real-size guitar by walking on its strings) and now stands on its own here.

## See it

There is nothing to build or install. Serve `docs` and open it:

```
python3 -m http.server 8000 --directory docs
```

Then go to http://localhost:8000. Drag to look around, pinch or scroll to come closer, two fingers or shift-drag to move sideways. The buttons are nine places to stand; `?view=drummer` opens one directly (the names are in `docs/viewer.js`), `?ui=0` hides the buttons.

## Use it in a scene

```js
import * as T from 'three';
import {createStage} from './live/stage.js';
import {lights} from './live/lights.js';

const stage=createStage({scene,guitar:false});     // adds itself to the scene and sets the sky
const light=lights(scene,renderer,{subject:thing,ground:[table],size:40});
// every frame, t in seconds:
stage.update(t,camera);
light({pos:thing.position},t);
```

- Units are centimetres at real scale. X runs across the stage, Y is up, the audience is at +Z. The deck is at Y = -80.54 and the middle of the stage at X = 30.
- The stage is lit once, while it is built. It needs no lights of its own, so it is cheap to draw. `lights.js` is the matching daylight for what you put on it.
- `guitar:true` (the default) is for a guitar that lies on the road case, strings up: saddles at X = 0, nut at X = 64.77, back of the body at Y = -4.4. Its shadow is then on the pad and a cable runs from its jack to the amplifier.
- `software:true` builds lighter meshes and textures for a CPU renderer.

## Where things are

| File in `docs/live` | What it makes |
| --- | --- |
| `stage.js` | puts the parts together |
| `stage-spec.js` | the layout: sizes, grid of the wall, where each thing stands |
| `barrel-wall.js`, `barrel-paint.js` | the oil drums, their frames, the video strip, the wing towers |
| `stage-backline.js`, `drums.js`, `combo.js`, `backline*.js` | drum kit, riser, amps, bass rig, wedges, microphones, cases, spare guitars |
| `stage-rig.js`, `rig-batch.js`, `rig-crowd.js` | roof, trusses, floods and beams, PA, screens, barrier, crowd |
| `stadium.js`, `floor.js`, `podium.js`, `lead.js` | stands and sky, the deck, the road case, the guitar cable |
| `lights.js` | daylight for what stands on the stage |

[three.js](https://threejs.org) r188 is in `docs/lib` (MIT, see `LICENSE-three.txt`); the fonts Bebas Neue and Space Grotesk are in `docs/fonts` with their licences.
