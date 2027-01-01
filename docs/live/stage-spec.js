// Shared layout of the open-air festival stage. Centimetres, same world as
// the guitar: X runs along the guitar from the saddles (0) to the nut (64.77),
// Y is up with the body front at 0, Z is across the strings. The guitar lies
// on a road case at centre stage with its neck running across the stage.
// UPSTAGE (the barrel wall) is NEGATIVE Z. The audience is at POSITIVE Z and
// looks toward -Z, so audience-right is +X (guitar stacks) and audience-left
// is -X (bass cabinets). Everything is at real scale next to a real guitar.
export const STAGE={
  floorY:-80.54,            // top of the black stage deck (same level as the old stage code's FL)
  centreX:30,               // stage centre line, through the middle of the guitar
  frontZ:420,               // downstage edge of the deck
  backZ:-640,               // upstage edge, just behind the barrel wall
  halfWidth:1250,           // deck half width
  deckHeight:180,           // deck above the ground where the crowd stands
};
// The wall of oil drums behind the band. Drums are 58 cm across and 88 cm
// long, open end toward the audience, on a 66 cm grid hung in truss frames.
export const WALL={
  z:-560,                   // plane of the open drum mouths
  pitch:66, drum:{diameter:58,length:88},
  columns:26,               // across the main wall, centred on STAGE.centreX
  lowerRows:7,              // rows from the deck up to the screen
  screenRows:2,             // height of the wide video strip, in grid rows
  upperRows:9,              // rows above the screen
  // Two wing towers, angled toward the audience, outside the main wall.
  wing:{columns:3,rows:16,offsetX:980,z:-430,yaw:28},
};
// Backline zones on the deck: centre [x,z], size [width across X, depth along Z].
export const ZONES={
  drumRiser:{c:[30,-330],size:[260,240],height:38},
  guitarStacks:{c:[300,-360],size:[170,80]},      // two full stacks, audience-right of the drums
  bassRig:{c:[-290,-350],size:[330,90]},          // wall of bass cabinets, audience-left
  wedges:{z:250},                                 // line of floor monitors along the front
  guitarCase:{c:[31,0],size:[120,54],height:76.14},// the case the guitar lies on (padded top at Y=-4.4)
};
