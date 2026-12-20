/* All forces below are resolved in the local snow plane. Heading is the direction
   the skis point along the snow; velocity retains the skier's actual momentum. */
function createSkiContact() {
  return {edge:0, slip:0, turnLoad:0, turnSide:1, compression:0, compressionRate:0};
}

function stepSkiContact(state, velocity, heading, normal, options, dt) {
  const {gravity, steer, tuck, brake, surface, edgeGear, skiGear, sensitivity, speedLimit} = options;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const follow=(rate)=>1-Math.exp(-rate*dt);
  const previousCompression=state.compression;
  const rebound=state.compressionRate+14*state.compression;
  const decay=Math.exp(-14*dt);
  state.compression=(state.compression+rebound*dt)*decay;
  state.compressionRate=(state.compressionRate-14*rebound*dt)*decay;

  velocity.y-=gravity*dt;
  velocity.addScaledVector(normal,-velocity.dot(normal));
  let speed=velocity.length();
  const tangentHeading=heading.addScaledVector(normal,-heading.dot(normal)).normalize();
  if(tangentHeading.lengthSq()<.1) tangentHeading.set(0,0,1).addScaledVector(normal,-normal.z).normalize();
  const travel=speed>.12?velocity.clone().divideScalar(speed):tangentHeading.clone();
  if(Math.abs(steer)>.12)state.turnSide=Math.sign(steer);
  const edgeTarget=clamp(Math.atan(Math.abs(steer)*sensitivity*1.45)*Math.sign(steer),-.98,.98);
  state.edge+=(edgeTarget-state.edge)*follow(brake?10:8.6);
  const edge=Math.abs(state.edge);
  // A sidecut tightens as the ski is tilted. On ice or under load the edge can
  // saturate, leaving the skier travelling across the direction of the skis.
  const radius=(15-skiGear*.55)*Math.cos(edge)/(1+edge*.62);
  const surfaceGrip=surface==='ice'?.56:surface==='powder'?.79:1;
  const recovery=clamp(state.compression,0,1);
  const effectiveGrip=surfaceGrip*(1+.085*edgeGear)*(1-.48*recovery);
  const requestedTurn=speed*speed/radius*edge;
  const gripLimit=gravity*Math.max(.37,normal.y)*(1.24+.46*edge)*effectiveGrip;
  const saturation=clamp((requestedTurn-gripLimit)/(gripLimit+1),0,1);
  const pivotBias=.062+.115*Math.min(speed/15,1)+.23*saturation;
  const guideYaw=brake
    ? -state.turnSide*(.085+.91*clamp((speed-2)/9,0,1))
    : -state.edge*pivotBias;
  const desiredHeading=travel.clone().applyAxisAngle(normal,guideYaw);
  tangentHeading.lerp(desiredHeading,follow(brake?9:8.5)).normalize();
  const slip=Math.atan2(normal.dot(travel.clone().cross(tangentHeading)),travel.dot(tangentHeading));
  state.slip=slip;

  if(tuck) {
    const push=(speed<7?2.35:1.78)*(1+.10*skiGear)*(1-clamp(speed/speedLimit,0,1))*(1-recovery*.64);
    velocity.addScaledVector(tangentHeading,push*dt);
    speed=velocity.length();
  }

  const lowSpeedSteer=Math.max(0,1-speed/7)*steer*1.65*sensitivity;
  const sidecutTurn=speed>1?Math.min(requestedTurn,gripLimit)/speed:0;
  const availableYaw=brake?gripLimit*(.23+.36*Math.abs(steer))/Math.max(speed,2):sidecutTurn+Math.abs(lowSpeedSteer);
  const turn=clamp(slip*12,-availableYaw,availableYaw);
  // Rotate only through the available lateral force. The rotation by itself does
  // no work; speed changes through drag and the energy lost by a sliding edge.
  if(speed>.12) velocity.applyAxisAngle(normal,turn*dt);
  const load=-turn*speed;
  state.turnLoad=Math.atan2(load,gravity*Math.max(normal.y,.40));

  const edgeShear=Math.sin(slip)**2;
  const snowDrag=surface==='powder'?.57:surface==='ice'?.09:.16;
  const aerodynamic=(tuck?.0014:.0033)*speed*speed;
  const skidDrag=effectiveGrip*edgeShear*(1.7+speed*.25);
  const brakeDrag=brake?(speed<4?3.3:2.3)+surfaceGrip*edgeShear*(6+speed*.34):0;
  const compressionDrag=Math.max(0,state.compression-previousCompression)*.06;
  const nextSpeed=Math.min(speedLimit,Math.max(0,speed-(snowDrag+aerodynamic+skidDrag+brakeDrag)*dt-speed*compressionDrag));
  if(speed>1e-5)velocity.multiplyScalar(nextSpeed/speed);
  if(nextSpeed<.45&&Math.abs(steer)>.08&&!brake)
    tangentHeading.applyAxisAngle(normal,-lowSpeedSteer*dt);
}

function absorbSkiLanding(state, normalSpeed, upAlignment, travelAlignment, boots) {
  const impact=Math.max(0,-normalSpeed);
  const alignment=Math.max(0,Math.min(1,Math.abs(travelAlignment)));
  const tilted=Math.max(0,1-upAlignment);
  const suspension=1+boots*.12;
  const strength=Math.min(1,impact*(1+tilted*.95)/(14*suspension));
  state.compression=0;
  state.compressionRate=strength*34;
  state.edge=0;
  state.slip=0;
  state.turnLoad=0;
  const energyLoss=Math.min(.54,.20*strength*strength+(1-alignment)*.47+tilted*.27);
  return {strength, momentum:Math.sqrt(1-energyLoss), bottomedOut:impact>21*suspension/(1+tilted*.55)};
}
