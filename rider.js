/* The suit is one surface with shared vertices at the shoulders, elbows, hips and knees.
   Equipment uses rigid geometry attached to the same skeleton. */
let riderSuit;

function createRider(jacketColor) {
  const T = THREE;
  const material = (color, roughness, metalness = 0) =>
    new T.MeshStandardMaterial({color, roughness, metalness});
  const jacket = material(jacketColor, .76), pants = material(0x1d2b44, .88);
  const helm = material(0xf2f5fa, .38), gog = material(0xff9f1c, .2, .34);
  const skiM = material(0xffd23f, .42), rubber = material(0x171f28, .79);
  const steel = material(0x9aaab3, .44, .62), pack = material(0x293a45, .89);
  const bootShell = material(0x39434b, .56);
  skiM.vertexColors = true;
  jacket.vertexColors = pants.vertexColors = true;
  jacket.skinning = pants.skinning = true;
  const g = new T.Group();
  const bones = [];
  function joint(parent, x, y, z) {
    const bone = new T.Bone();
    bone.position.set(x, y, z);
    parent.add(bone);
    bones.push(bone);
    return bone;
  }
  function mesh(parent, geometry, mat, x = 0, y = 0, z = 0) {
    const part = new T.Mesh(geometry, mat);
    part.position.set(x, y, z);
    part.castShadow = true;
    parent.add(part);
    return part;
  }
  function ellipsoid(parent, mat, x, y, z, width, height, depth) {
    const part = mesh(parent, new T.SphereGeometry(1, 24, 16), mat, x, y, z);
    part.scale.set(width, height, depth);
    return part;
  }
  function cord(parent, mat, points, radius) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    return mesh(parent, new T.TubeGeometry(curve, 12, radius, 6, false), mat);
  }
  const low = joint(g, 0, .97, 0);
  const up = joint(low, 0, 0, 0);
  const head = joint(up, 0, .705, .025);
  ellipsoid(head, rubber, 0, -.034, .015, .115, .127, .112);
  ellipsoid(head, helm, 0, .047, -.027, .130, .109, .145);
  ellipsoid(head, rubber, 0, .018, -.042, .131, .019, .13);
  ellipsoid(head, rubber, 0, .025, .076, .128, .054, .069);
  ellipsoid(head, gog, 0, .028, .107, .114, .043, .043);
  for (const x of [-.069,.069]) {
    cord(head, pack, [[x,.134,-.083],[x,.143,-.058],[x,.146,-.031]], .007);
  }
  ellipsoid(up, pack, 0, .363, -.154, .141, .213, .109);
  cord(up, rubber, [[-.106,.469,-.213],[-.065,.495,-.245],[0,.499,-.255],[.064,.495,-.245],[.107,.469,-.213]], .006);

  const skis = new T.Group(), arms = [], legs = [];
  g.add(skis);
  for (const side of [-1, 1]) {
    const hip = joint(low, side*.109, 0, 0);
    const knee = joint(hip, 0, -.43, 0);
    const boot = joint(knee, 0, -.43, 0);
    const ski = new T.Group();
    skis.add(ski);
    ski.position.set(side*.14, 0, 0);
    const skiShape = [];
    for (let i = 0; i <= 38; i++) {
      const z = (i / 38 - .5) * 1.94;
      const t = Math.abs(z) / .97;
      const tip = Math.max(0, (t-.72)/.28);
      const width = (.049+.023*t*t) * Math.sqrt(Math.max(.0001, 1-tip**5));
      skiShape.push([z, width, .015+.112*tip**2, .014]);
    }
    const board = equipmentLoft(skiShape);
    const boardColors = [];
    const coords = board.attributes.position;
    for (let n=0;n<coords.count;n++) {
      const z=coords.getZ(n), x=coords.getX(n);
      const stripe=z+x*1.6;
      const paint=Math.abs(x)>.052 || (stripe>.48&&stripe<.57) || (stripe<-.51&&stripe>-.73);
      const v=paint?.25:1;
      boardColors.push(v,v,v);
    }
    board.setAttribute('color',new T.Float32BufferAttribute(boardColors,3));
    mesh(ski, board, skiM);
    ellipsoid(ski, rubber, 0, .032, -.104, .054, .027, .054);
    ellipsoid(ski, steel, 0, .037, .119, .047, .028, .042);
    mesh(boot, equipmentLoft([
      [-.128,.002,-.038,.011],[-.115,.074,-.024,.068],[-.06,.079,-.012,.099],
      [.022,.074,-.01,.094],[.086,.071,-.043,.061],[.161,.061,-.053,.047],
      [.184,.042,-.057,.035],[.194,.002,-.057,.008]
    ]), bootShell);
    for (const z of [.022,.111]) {
      cord(boot, steel, [[-.056,-.013,z],[-.035,.049-(z*.3),z],[.033,.049-(z*.3),z],[.056,-.013,z]], .007);
    }
    const upper = joint(up, side*.189, .476, 0);
    upper.rotation.z = side*.30;
    const elbow = joint(upper, 0, -.305, 0);
    const hand = joint(elbow, 0, -.278, 0);
    ellipsoid(hand, rubber, 0, -.02, .004, .045, .064, .043);
    ellipsoid(hand, rubber, -side*.03, -.025, .023, .019, .032, .02);
    const pole = new T.Group();
    hand.add(pole);
    mesh(pole, new T.CylinderGeometry(.008, .005, .98, 9), steel, 0, -.475, 0);
    ellipsoid(pole, rubber, 0, 0, 0, .019, .067, .019);
    ellipsoid(pole, rubber, 0, -.88, 0, .045, .007, .045);
    arms.push({upper, elbow, hand, pole});
    legs.push({hip, knee, boot, ski});
  }
  const flash = new T.Group();
  arms[1].hand.add(flash);
  flash.position.set(0, -.04, .078);
  mesh(flash, new T.CylinderGeometry(.031, .029, .15, 14).rotateX(Math.PI/2), rubber);
  mesh(flash, new T.CircleGeometry(.029, 16), new T.MeshBasicMaterial({color:0xfff4ce}), 0, 0, .077);
  flash.visible = false;

  g.updateMatrixWorld(true);
  if (!riderSuit) riderSuit = buildRiderSuit({low, up, legs, arms}, bones);
  const suit = new T.SkinnedMesh(riderSuit, [jacket, pants]);
  g.add(suit);
  suit.castShadow = true;
  suit.frustumCulled = false;
  suit.bind(new T.Skeleton(bones));
  const rider = {g, low, up, head, legs, arms, flash, jacket, pants, helm, gog, skiM, motion: {}};
  poseRider(rider, {speed:0, steer:0, grounded:true, time:0}, 0);
  return rider;
}

function equipmentLoft(profile) {
  const radial = 16, vertices = [], indices = [];
  for (const [z, width, y, height] of profile) {
    for (let i = 0; i < radial; i++) {
      const angle = i * 2 * Math.PI / radial;
      vertices.push(Math.cos(angle)*width, y+Math.sin(angle)*height, z);
    }
  }
  for (let row = 0; row < profile.length-1; row++) {
    for (let j = 0; j < radial; j++) {
      const a=row*radial+j, b=row*radial+(j+1)%radial;
      indices.push(a,b,a+radial,b,b+radial,a+radial);
    }
  }
  for (let j = 1; j < radial-1; j++) {
    const last = (profile.length-1)*radial;
    indices.push(0,j+1,j,last,last+j,last+j+1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const RIDER_GRABS = {
  Mute: {feet:[[-.15,.39,.17],[.15,.47,.25]], hold:[[1,.22],null], turn:.26, lean:.43},
  Tail: {feet:[[-.17,.28,-.14],[.20,.48,-.20]], hold:[null,[1,-.56]], turn:-.38, lean:.04, pitch:.31},
  Japan: {feet:[[-.10,.40,-.20],[.16,.54,-.20]], hold:[[1,-.28],null], turn:.44, lean:-.18, pitch:.34},
  Safety: {feet:[[-.25,.37,.13],[.24,.36,.17]], hold:[[0,.10],[1,.10]], turn:0, lean:.47},
  'Truck Driver': {feet:[[-.23,.43,.15],[.23,.43,.15]], hold:[[0,.34],[1,.34]], turn:0, lean:.56},
  Octograb: {feet:[[-.22,.46,.18],[.18,.54,-.10]], hold:[[1,.24],[0,.21]], turn:.23, lean:.55},
  'Rocket Air': {feet:[[-.13,.44,.22],[.13,.43,.22]], hold:[[0,.46],[1,.46]], turn:0, lean:.72, pitch:-.55},
  Superman: {feet:[[-.19,.13,-.49],[.19,.12,-.47]], hold:[], turn:0, lean:.96, pitch:.26, flying:true},
  'Stalefish Tweak': {feet:[[-.22,.35,-.12],[.19,.49,-.12]], hold:[[1,-.36],null], turn:.54, lean:-.16, pitch:.27},
  Seatbelt: {feet:[[-.17,.40,.13],[.19,.47,.03]], hold:[[1,-.11],null], turn:.49, lean:.31},
  'Iron Cross': {feet:[[-.19,.36,.06],[.19,.36,-.02]], hold:[], turn:0, lean:.33, cross:true}
};

function poseRider(rider, input, dt) {
  const T=THREE;
  const {
    speed=0, steer=0, grounded=false, air=false, grinding=false, crash=false, tuck=false,
    brake=false, charge=0, impact=0, time=0, airTime=0, pitchRate=0, yawRate=0,
    rollRate=0, landing=0, grab, lamp=false
  }=input;
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  // Damped position targets carry velocity through input changes and are stable at variable frame rates.
  function follow(key,target,frequency=15) {
    let track=rider.motion[key];
    if (!track) track=rider.motion[key]={value:target,velocity:0};
    const error=track.value-target, decay=Math.exp(-frequency*dt);
    const impulse=track.velocity+frequency*error;
    track.value=target+(error+impulse*dt)*decay;
    track.velocity=(track.velocity-frequency*impulse*dt)*decay;
    return track.value;
  }
  function solve(upper,lower,target,bend) {
    const direction=target.clone().sub(upper.position);
    const a=lower.position.length(), b=lower.children[0].position.length();
    const reach=clamp(direction.length(),.060,a+b-.0005);
    direction.normalize();
    const normal=bend.clone().addScaledVector(direction,-bend.dot(direction));
    if (normal.lengthSq()<1e-5) normal.set(1,0,0).addScaledVector(direction,-direction.x);
    normal.normalize();
    const along=(a*a-b*b+reach*reach)/(2*reach);
    const hinge=direction.clone().multiplyScalar(along).addScaledVector(normal,Math.sqrt(Math.max(0,a*a-along*along)));
    const rest=new T.Vector3(0,-1,0);
    upper.quaternion.setFromUnitVectors(rest,hinge.clone().normalize());
    lower.quaternion.setFromUnitVectors(rest,direction.multiplyScalar(reach).sub(hinge).normalize())
      .premultiply(upper.quaternion.clone().invert());
  }
  const requested=air?RIDER_GRABS[grab]:null;
  if (requested) rider.activeGrab=requested;
  const pose=rider.activeGrab;
  const amount=clamp(follow('grab',requested?1-landing:0,requested?19:22),0,1);
  const pop=air ? Math.sin(Math.PI*clamp(airTime/.25,0,1))*(1-landing) : 0;
  const spin=air ? clamp(Math.hypot(pitchRate*.85,yawRate,rollRate)/8,0,1) : 0;
  const carve=grounded?steer*Math.min(1,speed/12):0;
  const skating=grounded&&tuck&&speed<9;
  const stride=skating?Math.sin(time*5.8)*.5+.5:0;
  const crouched=grounded ? .04+.23*(tuck&&!skating)+.20*charge+.20*impact+.055*brake
    :grinding?.17:crash?.17:.075+spin*.11+amount*.18-pop*.055;
  rider.low.position.set(
    follow('hipX',-.069*carve,17),
    follow('hipY',.957-crouched,19),
    follow('hipZ',-.038-.13*charge-.065*impact+(tuck?.054:0)+.057*pop,18)
  );
  const skid=grounded&&brake&&speed>7 ? (steer<0?-1:1)*.57 : 0;
  rider.low.rotation.y=follow('hipsYaw',skid+carve*.10-amount*(pose?.turn||0)*.17,15);
  rider.up.rotation.set(
    follow('chestLean',mix(.15+.51*crouched+.18*stride+.16*impact+.08*pop,pose?.lean||0,amount),17),
    follow('chestYaw',mix(-skid*.83-carve*.21+clamp(-yawRate*.031,-.25,.25),pose?.turn||0,amount),16),
    follow('chestBank',-.23*carve+clamp(rollRate*.033,-.27,.27)+amount*(pose?.cross?.08:0),18)
  );
  rider.head.rotation.set(
    follow('chin',-rider.up.rotation.x*.57+.08*landing,17),
    follow('look',.31*carve-rider.up.rotation.y*.42,14),
    -.10*carve
  );
  rider.g.updateMatrixWorld(true);
  for (let i=0;i<2;i++) {
    const side=i===0?-1:1, {hip,knee,boot,ski}=rider.legs[i];
    const foot=pose?.feet[i]||[side*.15,0,0];
    const airLift=air?(.05+spin*.13)*(1-landing):0;
    const stumble=crash?.18*Math.sin(time*10+i*2):0;
    const spacing=.145+.035*Math.abs(carve)+.034*brake;
    const x=follow('footX'+i,mix(side*spacing,foot[0],amount),17);
    const y=follow('footY'+i,mix(airLift,foot[1],amount)+Math.abs(stumble),22);
    const z=follow('footZ'+i,mix(.09*side*carve+.04*skating*side+stumble,foot[2],amount),19);
    const yaw=follow('skiYaw'+i,skid+(brake&&speed<=7?-side*.22:0)-side*amount*(pose?.cross?.76:.08),19);
    const skiPitch=follow('skiPitch'+i,air ? -.18*pop+amount*(pose?.pitch||0) : 0,19);
    const bank=follow('skiBank'+i,carve*.14+amount*(pose?.cross?side*.22:0),17);
    ski.position.set(x,Math.max(0,y),z);
    ski.rotation.set(skiPitch,yaw,bank);
    const bindingOffset=new T.Vector3(0,.122,0).applyQuaternion(ski.quaternion);
    const ankle=bindingOffset.clone().add(ski.position);
    rider.low.worldToLocal(rider.g.localToWorld(ankle));
    if (air||crash) {
      // Move the ski and its binding together if the requested tuck exceeds a real knee bend.
      const leg=ankle.clone().sub(hip.position);
      if(leg.lengthSq()<.34**2||leg.lengthSq()>.856**2) {
        ankle.copy(hip.position).add(leg.setLength(clamp(leg.length(),.34,.856)));
        ski.position.copy(rider.g.worldToLocal(rider.low.localToWorld(ankle.clone()))).sub(bindingOffset);
      }
    }
    solve(hip,knee,ankle,new T.Vector3(side*.13,0,1));
    // Align the boot sole to its binding after aiming the hip and knee.
    boot.quaternion.copy(rider.low.quaternion).multiply(hip.quaternion).multiply(knee.quaternion).invert().multiply(ski.quaternion);
  }
  for (let i=0;i<2;i++) {
    const side=i===0?-1:1, {upper,elbow,hand,pole}=rider.arms[i];
    const width=.30+Math.abs(carve)*.09+spin*.19+(grinding?.22:0);
    const relaxed=new T.Vector3(side*width,.055+.14*pop+.16*spin+.14*grinding,.21+.17*pop-.41*charge);
    if (skating) relaxed.z-=.41*stride;
    if (tuck&&!skating) relaxed.set(side*.20,.10,.31);
    if (grounded) relaxed.z+=side*carve*.16+impact*.11;
    if (crash) relaxed.set(side*(.37+.16*Math.cos(time*11+i)),.3+.18*Math.sin(time*13+i),.12);
    if (lamp&&i===1) relaxed.set(.24,.35,.33);
    const hold=pose?.hold[i];
    if (hold&&amount>.004) {
      const ski=rider.legs[hold[0]].ski;
      const target=rider.up.worldToLocal(ski.localToWorld(new T.Vector3(side*.034,.061,hold[1])));
      relaxed.lerp(target,amount);
    } else if (pose?.flying) relaxed.lerp(new T.Vector3(side*.24,.79,.39),amount);
    else if (pose?.cross) relaxed.lerp(new T.Vector3(side*.65,.37,.17),amount);
    const target=new T.Vector3(
      follow('handX'+i,relaxed.x,hold?31:19),
      follow('handY'+i,relaxed.y,hold?31:19),
      follow('handZ'+i,relaxed.z,hold?31:19)
    );
    solve(upper,elbow,target,new T.Vector3(side*.80,-.20,-.61));
    const wrist=new T.Quaternion().setFromEuler(new T.Euler(-.32,.17*side,.19*side));
    hand.quaternion.copy(upper.quaternion).multiply(elbow.quaternion).invert().multiply(wrist);
    const shaft=new T.Vector3(
      side*follow('poleOut'+i,.12+.24*amount+.21*grinding,17),
      follow('poleDown'+i,-.85+.54*amount+.45*tuck,17),
      follow('poleBack'+i,-.51-.48*amount-.30*stride+.32*pop,17)
    ).normalize().applyQuaternion(wrist.invert());
    pole.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),shaft);
  }
}

function buildRiderSuit(rig, bones) {
  const T = THREE, shapes = [];
  const jointIndex = bone => bones.indexOf(bone);
  const center = bone => bone.getWorldPosition(new T.Vector3());
  function ellipsoid(x,y,z,rx,ry,rz,bone,other,start,end) {
    shapes.push({a:[x,y,z], rx,ry,rz, bone:jointIndex(bone),
      other:other ? jointIndex(other) : -1, start,end});
  }
  function limb(start,end,radiusA,radiusB,depth,bone,other,lo,hi) {
    const a=center(start), delta=center(end).sub(a);
    shapes.push({a:a.toArray(), dx:delta.x, dy:delta.y, length:delta.length(),
      radiusA,radiusB, depth,bone:jointIndex(bone),other:jointIndex(other),start:lo,end:hi});
  }
  const {low,up,legs,arms} = rig;
  // Pelvis, waist and chest overlap to form a single parka over the ski trousers.
  ellipsoid(0,1.009,-.018,.184,.176,.126,low,up,1.005,1.163);
  ellipsoid(0,1.222,-.014,.177,.272,.126,low,up,1.01,1.22);
  ellipsoid(0,1.386,-.011,.225,.223,.143,up);
  ellipsoid(0,1.549,.002,.080,.114,.081,up);
  ellipsoid(0,1.474,-.101,.126,.114,.082,up);
  for (const {hip,knee,boot} of legs) {
    limb(hip,knee,.107,.075,.90,hip,low,-.06,.24);
    limb(knee,boot,.075,.069,.92,knee,hip,.00,.21);
  }
  for (const {upper,elbow,hand} of arms) {
    limb(upper,elbow,.087,.060,.94,upper,up,-.08,.38);
    limb(elbow,hand,.060,.042,.92,elbow,upper,.00,.22);
  }
  function distance(shape,x,y,z) {
    const px=x-shape.a[0], py=y-shape.a[1], pz=z-shape.a[2];
    if (!shape.length) {
      return (Math.hypot(px/shape.rx,py/shape.ry,pz/shape.rz)-1)*Math.min(shape.rx,shape.ry,shape.rz);
    }
    const t = Math.max(0,Math.min(1,(px*shape.dx+py*shape.dy)/(shape.length**2)));
    const radius = shape.radiusA+(shape.radiusB-shape.radiusA)*t;
    return Math.hypot(px-t*shape.dx,py-t*shape.dy,pz/shape.depth)-radius;
  }
  function field(x,y,z) {
    let iso = .5;
    for (const shape of shapes) {
      const d = distance(shape,x,y,z);
      const blend = Math.max(.033-Math.abs(d-iso),0)/.033;
      iso = Math.min(d,iso)-blend*blend*.00825;
    }
    return iso + .0014*Math.sin(81*y+9*x)*Math.cos(13*x+15*z);
  }
  // Surface nets connect the garment over the underlying body volumes without internal seams.
  const h = .014, nx = 81, ny = 125, nz = 42, stride = nx*ny;
  const origin = [-.56,-.025,-.288];
  const size = stride*nz, samples = new Float32Array(size), cells = new Int32Array(size).fill(-1);
  const corners = [0,1,nx,nx+1,stride,stride+1,stride+nx,stride+nx+1];
  const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for (let z=0;z<nz;z++) for (let y=0;y<ny;y++) for (let x=0;x<nx;x++) {
    samples[x+y*nx+z*stride] = field(origin[0]+x*h,origin[1]+y*h,origin[2]+z*h);
  }
  const positions=[], colors=[], weights=[], indices=[], faces=[[],[]];
  const smoothstep = (lo,hi,value) => {
    const t=Math.max(0,Math.min(1,(value-lo)/(hi-lo)));
    return t*t*(3-2*t);
  };
  for (let z=0;z<nz-1;z++) for (let y=0;y<ny-1;y++) for (let x=0;x<nx-1;x++) {
    const i=x+y*nx+z*stride, sign=samples[i]<0;
    if (corners.every(c=>(samples[i+c]<0)===sign)) continue;
    let sx=0,sy=0,sz=0,n=0;
    for (const [a,b] of edges) {
      const va=samples[i+corners[a]], vb=samples[i+corners[b]];
      if ((va<0)===(vb<0)) continue;
      const t=va/(va-vb);
      sx+=(a&1)+((b&1)-(a&1))*t;
      sy+=((a>>1)&1)+(((b>>1)&1)-((a>>1)&1))*t;
      sz+=(a>>2)+((b>>2)-(a>>2))*t;
      n++;
    }
    const px=origin[0]+(x+sx/n)*h, py=origin[1]+(y+sy/n)*h, pz=origin[2]+(z+sz/n)*h;
    const boneWeights = new Float32Array(bones.length);
    const ds=shapes.map(shape=>distance(shape,px,py,pz));
    const nearest=Math.min(...ds);
    for (let j=0;j<shapes.length;j++) {
      const shape=shapes[j], influence=Math.exp(-Math.max(0,ds[j]-nearest)*92);
      let carried=0;
      if (shape.other>=0) {
        if (shape.length) {
          const t=((px-shape.a[0])*shape.dx+(py-shape.a[1])*shape.dy)/(shape.length**2);
          carried=(1-smoothstep(shape.start,shape.end,t))*.62;
        } else carried=smoothstep(shape.start,shape.end,py);
        boneWeights[shape.other]+=influence*carried;
      }
      boneWeights[shape.bone]+=influence*(1-carried);
    }
    const top=Array.from(boneWeights, (weight,index)=>({weight,index})).sort((a,b)=>b.weight-a.weight).slice(0,4);
    const total=top.reduce((sum,bone)=>sum+bone.weight,0);
    for (const {weight,index} of top) {indices.push(index);weights.push(weight/total)}
    cells[i]=positions.length/3;
    positions.push(px,py,pz);
    let fabric=.88+.035*Math.sin(58*py+6*px)*Math.cos(16*px+8*pz)+.035*Math.cos(182*py)*Math.sin(150*pz);
    const absX=Math.abs(px), absZ=Math.abs(pz);
    if (py>1.087&&py<1.548&&pz>.060&&absX<.035) fabric*=.35+.65*smoothstep(.006,.023,absX);
    if (py>1.16&&py<1.30&&pz>.062&&absX>.061&&absX<.152) {
      const line=Math.abs(absX-.112+(py-1.226)*.55);
      fabric*=.42+.58*smoothstep(.004,.017,line);
    }
    if (py>1.087&&py<1.50&&absZ<.059&&absX>.158) fabric*=.76;
    if (py<.95&&absX>.151&&absZ<.02) fabric*=.78;
    colors.push(fabric,fabric,fabric);
  }
  function quad(a,b,c,d,positive) {
    if (Math.min(a,b,c,d)<0) return;
    const y=(positions[3*a+1]+positions[3*b+1]+positions[3*c+1]+positions[3*d+1])*.25;
    const x=(Math.abs(positions[3*a])+Math.abs(positions[3*b])+Math.abs(positions[3*c])+Math.abs(positions[3*d]))*.25;
    // Low sleeves retain the parka color at either side of the hem.
    const mat=y<1.086 && (x<.243 || y<.88) ? 1 : 0;
    if (positive) faces[mat].push(a,b,c,a,c,d);
    else faces[mat].push(a,c,b,a,d,c);
  }
  for (let z=1;z<nz-1;z++) for (let y=1;y<ny-1;y++) for (let x=1;x<nx-1;x++) {
    const i=x+y*nx+z*stride, inside=samples[i]<0;
    if (inside!==(samples[i+1]<0)) quad(cells[i],cells[i-nx],cells[i-nx-stride],cells[i-stride],inside);
    if (inside!==(samples[i+nx]<0)) quad(cells[i],cells[i-stride],cells[i-stride-1],cells[i-1],inside);
    if (inside!==(samples[i+stride]<0)) quad(cells[i],cells[i-1],cells[i-1-nx],cells[i-nx],inside);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  geometry.setIndex(faces.flat());
  geometry.addGroup(0,faces[0].length,0);
  geometry.addGroup(faces[0].length,faces[1].length,1);
  geometry.computeVertexNormals();
  return geometry;
}
