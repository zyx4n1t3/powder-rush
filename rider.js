/* The suit is one surface with shared vertices at the shoulders, elbows, hips and knees.
   Equipment uses rigid geometry attached to the same skeleton. */
let riderSuit, riderWeave, riderTopsheet, riderLens, riderBadge;

function fabricWeave() {
  if(riderWeave)return riderWeave;
  const size=64, texels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    const warp=(1+Math.cos(x*Math.PI/4))*.5;
    const weft=(1+Math.cos(y*Math.PI/4))*.5;
    const grain=(Math.sin(x*17.14+y*23.62)+1)*5;
    const height=105+((Math.floor((x+4)/8)+Math.floor((y+4)/8))%2?warp*.74+weft*.26:weft*.74+warp*.26)*79+grain;
    texels.set([height,height,height,255],(y*size+x)*4);
  }
  riderWeave=new THREE.DataTexture(texels,size,size,THREE.RGBAFormat);
  riderWeave.wrapS=riderWeave.wrapT=THREE.RepeatWrapping;
  riderWeave.magFilter=THREE.LinearFilter;
  riderWeave.minFilter=THREE.LinearMipmapLinearFilter;
  riderWeave.generateMipmaps=true;
  riderWeave.needsUpdate=true;
  return riderWeave;
}

function skiTopsheet() {
  if(riderTopsheet)return riderTopsheet;
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f5eee2';
  ctx.fillRect(0,0,128,1024);
  ctx.fillStyle='#46484a';
  ctx.fillRect(0,0,7,1024);
  ctx.fillRect(121,0,7,1024);
  for(const [y,sign] of [[205,1],[780,-1]]) {
    for(let stripe=0;stripe<3;stripe++) {
      ctx.fillStyle=['#33373b','#7b7d7d','#aaa9a6'][stripe];
      ctx.beginPath();
      ctx.moveTo(7,y+stripe*34);
      ctx.lineTo(121,y+sign*47+stripe*34);
      ctx.lineTo(121,y+sign*47+stripe*34+17);
      ctx.lineTo(7,y+stripe*34+17);
      ctx.fill();
    }
  }
  ctx.save();
  ctx.translate(66,308);
  ctx.rotate(Math.PI/2);
  ctx.fillStyle='#36393b';
  ctx.font='bold 33px system-ui';
  ctx.fillText('POWDER',0,0);
  ctx.font='15px system-ui';
  ctx.fillText('ALL MOUNTAIN',0,21);
  ctx.restore();
  ctx.strokeStyle='#757879';
  ctx.lineWidth=2;
  for(let y=465;y<=555;y+=18) {
    ctx.beginPath();ctx.moveTo(49,y);ctx.lineTo(79,y);ctx.stroke();
  }
  riderTopsheet=new THREE.CanvasTexture(canvas);
  riderTopsheet.anisotropy=4;
  return riderTopsheet;
}

function lensReflection() {
  if(riderLens)return riderLens;
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d'), sky=ctx.createLinearGradient(0,0,0,128);
  sky.addColorStop(0,'#668cad');
  sky.addColorStop(.48,'#f1e5c7');
  sky.addColorStop(.56,'#dfc7a1');
  sky.addColorStop(1,'#65788c');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,256,128);
  ctx.fillStyle='#8d9daa';
  ctx.beginPath();
  ctx.moveTo(0,82);ctx.lineTo(40,65);ctx.lineTo(70,79);ctx.lineTo(111,57);
  ctx.lineTo(172,75);ctx.lineTo(205,63);ctx.lineTo(256,78);ctx.lineTo(256,128);
  ctx.lineTo(0,128);ctx.fill();
  ctx.fillStyle='#f4e9d8';
  ctx.beginPath();
  ctx.moveTo(90,68);ctx.lineTo(111,57);ctx.lineTo(137,66);ctx.lineTo(119,66);
  ctx.lineTo(111,62);ctx.lineTo(103,69);ctx.fill();
  riderLens=new THREE.CanvasTexture(canvas);
  riderLens.encoding=THREE.sRGBEncoding;
  return riderLens;
}

function equipmentBadge() {
  if(riderBadge)return riderBadge;
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#101b27';ctx.fillRect(0,0,128,64);
  ctx.lineWidth=3;ctx.strokeStyle='#adb6bd';ctx.strokeRect(4,4,120,56);
  ctx.beginPath();ctx.moveTo(14,38);ctx.lineTo(29,18);ctx.lineTo(45,38);
  ctx.moveTo(35,38);ctx.lineTo(48,24);ctx.lineTo(60,38);
  ctx.strokeStyle='#e2a057';ctx.stroke();
  ctx.fillStyle='#eef2f3';ctx.font='bold 17px system-ui';ctx.fillText('PR',70,29);
  ctx.font='11px system-ui';ctx.fillText('ALPINE',68,44);
  riderBadge=new THREE.CanvasTexture(canvas);
  riderBadge.encoding=THREE.sRGBEncoding;
  return riderBadge;
}

function createRider(jacketColor) {
  const T = THREE;
  const material = (color, roughness, metalness = 0) =>
    new T.MeshStandardMaterial({color, roughness, metalness});
  const jacket = material(jacketColor, .76), pants = material(0x1d2b44, .88);
  const helm = material(0xf2f5fa, .38);
  const gog = new T.MeshPhysicalMaterial({color:0xff9f1c,roughness:.23,metalness:.12,
    clearcoat:1,clearcoatRoughness:.13,map:lensReflection(),emissive:0x100b05});
  const skiM = material(0xffd23f, .42), rubber = material(0x171f28, .79);
  const steel = material(0x9aaab3, .44, .62), pack = material(0x293a45, .89);
  const bootShell = material(0x39434b, .46), webbing = material(0x202933, .98);
  const zipper = material(0x97aab5, .50, .36), releaseLever = material(0xca492d, .55);
  const strapFabric=webbing.clone();
  strapFabric.side=T.DoubleSide;
  const gloveLeather=material(0x35434f,.57);
  const fleece=material(0x313d49,.98), lensFrame=material(0x313b47,.43);
  const fastener=material(0xd0d8da,.44,.46), hiVis=material(0xe99541,.63);
  const badgeMaterial=new T.MeshStandardMaterial({color:0xf1ebdf,map:equipmentBadge(),roughness:.86});
  const ripstop=material(0x405363,.86), ripstopTrim=material(0x71828c,.88);
  const face=material(0xb68a74,.78), stormMask=material(0x152c3c,.91);
  const bootCuff=material(0x253747,.54);
  gloveLeather.morphTargets=true;
  gloveLeather.morphNormals=true;
  skiM.vertexColors = true;
  skiM.map=skiTopsheet();
  jacket.vertexColors = pants.vertexColors = true;
  jacket.skinning = pants.skinning = true;
  jacket.bumpMap=pants.bumpMap=fabricWeave();
  jacket.bumpScale=.0018;
  pants.bumpScale=.0022;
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
    const detail=mesh(parent, new T.TubeGeometry(curve, Math.max(12,points.length*2), radius, 6, false), mat);
    if(radius<.006)detail.castShadow=false;
    return detail;
  }
  function webStrap(parent, points, width) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    const vertices = [], faces = [];
    for (let i = 0; i <= 16; i++) {
      const p = path.getPoint(i/16);
      vertices.push(p.x-width/2,p.y,p.z,p.x+width/2,p.y,p.z);
      if (i) faces.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    mesh(parent, geo, strapFabric);
  }
  function patch(parent, width, height, x, y, z, facing=0) {
    const badge=mesh(parent,new T.PlaneGeometry(width,height),badgeMaterial,x,y,z);
    badge.rotation.y=facing;
    badge.castShadow=false;
    return badge;
  }
  function zipPull(parent, x,y,z,angle=0) {
    const pull=mesh(parent,new T.TorusGeometry(.009,.0025,7,14),zipper,x,y,z);
    pull.scale.set(.73,1.31,1);
    pull.rotation.z=angle;
    return pull;
  }
  const low = joint(g, 0, .97, 0);
  const up = joint(low, 0, 0, 0);
  const head = joint(up, 0, .705, .025);
  ellipsoid(head, fleece, 0, -.034, .015, .112, .123, .112);
  ellipsoid(head, face, 0,-.024,.087,.097,.037,.036);
  ellipsoid(head, stormMask, 0,-.071,.080,.100,.057,.049);
  ellipsoid(up, fleece, 0,.610,.003,.104,.071,.098);
  const hood=mesh(up,equipmentLoft([
    [-.136,.061,.582,.016],[-.112,.116,.580,.044],[-.064,.119,.594,.043],
    [-.023,.102,.607,.034],[.023,.095,.605,.026],[.066,.073,.597,.020],[.086,.016,.579,.012]
  ]),fleece);
  hood.castShadow=false;
  cord(up,webbing,[[-.095,.595,.061],[-.116,.610,.002],[-.111,.621,-.066],[0,.642,-.127],
    [.111,.621,-.066],[.116,.610,.002],[.095,.595,.061]],.0043);
  ellipsoid(head, helm, 0, .047, -.027, .130, .109, .145);
  ellipsoid(head, rubber, 0, .018, -.042, .131, .019, .13);
  mesh(head, visorShape(.133,.054,.002), lensFrame, 0,.021,.015);
  gog.vertexColors = true;
  mesh(head, visorShape(.122,.044,.009,true), gog, 0,.023,.016);
  cord(head,fleece,[[-.083,-.047,.109],[-.052,-.056,.122],[0,-.057,.130],[.052,-.056,.122],[.083,-.047,.109]],.0029);
  for(let stitch=0;stitch<5;stitch++) {
    const x=(stitch-2)*.014;
    cord(head,lensFrame,[[x,-.073,.129],[x,-.087,.125],[x,-.097,.122]],.0017);
  }
  for (const side of [-1,1]) {
    ellipsoid(head, rubber, side*.126,-.035,-.022,.021,.051,.052);
    ellipsoid(head, fleece, side*.139,-.039,-.022,.010,.035,.039);
    cord(head, webbing, [[side*.117,.031,.080],[side*.131,.027,.011],[side*.115,.025,-.087],[side*.075,.027,-.144]], .011);
    ellipsoid(head, lensFrame, side*.130,.027,.024,.014,.021,.015);
    ellipsoid(head, fastener, side*.143,.026,.024,.004,.006,.006);
    cord(head, ripstop, [[side*.126,.052,-.064],[side*.117,.083,-.078],[side*.091,.115,-.103]],.006);
    cord(head, lensFrame, [[side*.135,-.024,.001],[side*.115,-.088,.017],[side*.064,-.121,.037],[0,-.130,.040]],.0045);
    for (let n=0;n<3;n++) {
      const x=side*(.048+n*.023), y=.145-n*.010;
      cord(head, pack, [[x,y,-.102],[x,y+.009,-.076],[x,y+.012,-.057]], .0048);
    }
    cord(head, lensFrame, [[side*.098,.112,-.109],[side*.107,.091,-.120],[side*.102,.066,-.135]],.0033);
  }
  const backpack = new T.Group();
  backpack.position.set(0,.349,-.165);
  up.add(backpack);
  mesh(backpack,equipmentLoft([
    [-.213,.061,.018,.049],[-.194,.101,.030,.076],[-.142,.132,.037,.093],
    [-.048,.149,.043,.083],[.048,.145,.040,.083],[.117,.124,.034,.074],
    [.171,.097,.026,.059],[.195,.061,.023,.042],[.201,.021,.017,.022]
  ]).rotateX(-Math.PI/2),pack);
  ellipsoid(backpack, ripstop, 0,-.071,-.103,.117,.115,.032);
  ellipsoid(backpack, webbing, 0,-.165,-.078,.109,.040,.026);
  patch(backpack,.075,.038,0,-.095,-.137,Math.PI);
  for(const side of [-1,1]) {
    cord(backpack,ripstopTrim,[[side*.092,.076,-.107],[side*.114,.038,-.110],
      [side*.116,-.063,-.110],[side*.097,-.134,-.118]],.0025);
    cord(backpack,webbing,[[side*.07,-.151,-.114],[side*.078,-.171,-.126],[side*.09,-.181,-.101]],.005);
  }
  cord(backpack, webbing, [[-.121,.132,-.073],[-.144,.011,-.081],[-.120,-.117,-.092],[-.081,-.178,-.084],
    [0,-.194,-.072],[.081,-.178,-.084],[.120,-.117,-.092],[.144,.011,-.081],[.121,.132,-.073]],.0036);
  cord(backpack, zipper, [[-.106,.096,-.104],[-.064,.147,-.115],[0,.161,-.117],[.066,.145,-.115],[.109,.092,-.104]], .0037);
  ellipsoid(backpack, zipper, .088,.125,-.121,.012,.019,.006);
  zipPull(backpack,.093,.114,-.122,-.38);
  cord(backpack, webbing, [[-.056,.179,-.018],[-.041,.224,-.036],[.044,.225,-.033],[.06,.176,-.020]], .008);
  for (const side of [-1,1]) {
    webStrap(up, [[side*.111,.519,-.123],[side*.121,.576,-.026],[side*.122,.557,.065],
      [side*.125,.452,.145],[side*.128,.299,.139],[side*.151,.198,.106],[side*.139,.186,-.146]],.030);
    ellipsoid(backpack, webbing, side*.136,-.074,-.031,.027,.095,.056);
    cord(backpack, zipper, [[side*.136,-.117,-.076],[side*.132,-.101,-.098],[side*.105,-.093,-.112]], .0032);
    cord(backpack, rubber, [[side*.116,.082,-.108],[-side*.006,.011,-.128],[-side*.109,-.062,-.121]],.0052);
    ellipsoid(backpack, hiVis, side*.09,-.142,-.119,.016,.011,.005);
  }
  cord(up, webbing, [[-.133,.389,.146],[0,.389,.153],[.134,.391,.146]],.008);
  ellipsoid(up, zipper, .036,.39,.157,.021,.013,.008);
  ellipsoid(up, rubber, .036,.39,.163,.012,.008,.005);
  ellipsoid(up, hiVis, -.019,.492,.145,.009,.021,.007);
  patch(up,.055,.029,.059,.457,.132);
  zipPull(up,.003,.521,.131,-.13);
  for (const side of [-1,1]) {
    cord(up,lensFrame,[[side*.065,.357,.14],[side*.095,.332,.136],[side*.114,.305,.124]],.0030);
    cord(up,zipper,[[side*.065,.356,.143],[side*.094,.331,.139],[side*.113,.305,.127]],.0016);
    zipPull(up,side*.076,.348,.145,-side*.55);
    cord(up,hiVis,[[side*.068,.320,.137],[side*.067,.306,.137],[side*.065,.298,.135]],.0018);
  }
  cord(up, webbing, [[-.019,.498,.148],[-.019,.482,.154],[-.020,.464,.141]],.003);

  const skis = new T.Group(), arms = [], legs = [];
  g.add(skis);
  for (const side of [-1, 1]) {
    const hip = joint(low, side*.109, 0, 0);
    const knee = joint(hip, 0, -.43, 0);
    const boot = joint(knee, 0, -.43, 0);
    const ski = new T.Group();
    skis.add(ski);
    ski.position.set(side*.14, 0, 0);
    const board = equipmentLoft(RIDER_SKI_SECTIONS);
    const boardColors = [], boardUV=[];
    const coords = board.attributes.position;
    for (let n=0;n<coords.count;n++) {
      const z=coords.getZ(n), x=coords.getX(n);
      const angle=n%16;
      const top=angle<=8;
      const section=RIDER_SKI_SECTIONS[Math.floor(n/16)];
      boardUV.push(.5+.5*x/section[1],.5+z/1.94);
      boardColors.push(top?1:.24,top?1:.25,top?1:.28);
    }
    board.setAttribute('color',new T.Float32BufferAttribute(boardColors,3));
    board.setAttribute('uv',new T.Float32BufferAttribute(boardUV,2));
    mesh(ski, board, skiM);
    for (const edge of [-1,1]) {
      const edgePoints=RIDER_SKI_SECTIONS.filter((_,i)=>i%4===0).map(([z,width,y])=>[edge*width,y-.005,z]);
      cord(ski, steel, edgePoints,.0025);
    }
    ellipsoid(ski, rubber, 0,.032,.002,.044,.013,.183);
    ellipsoid(ski, steel, 0,.052,.172,.044,.031,.039);
    ellipsoid(ski, rubber, 0,.059,-.145,.047,.038,.064);
    ellipsoid(ski, releaseLever, 0,.081,-.182,.032,.019,.042);
    for (const side of [-1,1]) {
      cord(ski, steel, [[side*.041,.048,-.134],[side*.071,.044,-.135],[side*.065,.023,-.165]], .006);
      ellipsoid(ski, lensFrame, side*.042,.041,.151,.015,.021,.039);
      ellipsoid(ski, fastener, side*.028,.053,.204,.006,.004,.008);
    }
    mesh(boot, equipmentLoft([
      [-.128,.002,-.038,.011],[-.115,.074,-.024,.068],[-.06,.079,-.012,.099],
      [.022,.074,-.01,.094],[.086,.071,-.043,.061],[.161,.061,-.053,.047],
      [.184,.042,-.057,.035],[.194,.002,-.057,.008]
    ]), bootShell);
    mesh(boot, equipmentLoft([
      [-.129,.002,-.090,.005],[-.11,.074,-.097,.013],[-.064,.08,-.103,.014],
      [.095,.072,-.105,.015],[.159,.063,-.102,.014],[.188,.035,-.089,.012],[.196,.002,-.086,.004]
    ]), rubber);
    for(const z of [-.105,-.073,.118,.147,.169]) {
      const profile=z>.13?.060:.070;
      cord(boot,lensFrame,[[-profile,-.103,z],[-profile*.68,-.110,z],[profile*.68,-.110,z],[profile,-.103,z]],.0058);
    }
    ellipsoid(boot, bootCuff, 0,.041,-.040,.075,.074,.063);
    ellipsoid(boot, rubber, 0,.081,-.036,.070,.024,.055);
    cord(boot, hiVis, [[-.060,.081,-.039],[-.050,.094,-.010],[0,.096,.009],[.050,.094,-.010],[.06,.081,-.039]],.007);
    for (const [z,y] of [[-.055,.073],[.028,.064],[.107,.007]]) {
      cord(boot, rubber, [[-.066,y-.054,z],[-.040,y,z],[.043,y,z],[.067,y-.051,z]], .009);
      cord(boot, steel, [[side*.042,y,z],[side*.053,y-.012,z-.007],[side*.070,y-.028,z+.008]], .006);
      ellipsoid(boot, releaseLever, side*.065,y-.031,z+.007,.011,.017,.013);
      ellipsoid(boot, fastener, -side*.058,y-.039,z,.010,.011,.013);
    }
    const bootLabel=patch(boot,.054,.023,side*.076,-.021,-.025,side*Math.PI/2);
    bootLabel.rotation.z=side*.17;
    cord(boot, hiVis, [[side*.070,-.050,-.089],[side*.077,-.056,-.046],
      [side*.069,-.057,.003],[side*.067,-.061,.030]],.0031);
    const upper = joint(up, side*.189, .476, 0);
    upper.rotation.z = side*.30;
    const elbow = joint(upper, 0, -.305, 0);
    const hand = joint(elbow, 0, -.278, 0);
    if(side===-1){
      const pass=patch(elbow,.038,.018,side*.022,-.138,.060);
      pass.rotation.z=.18;
      cord(elbow,ripstop,[[side*.041,-.193,.050],[side*.048,-.160,.053],[side*.048,-.126,.056]],.0026);
    }
    ellipsoid(hand, webbing, 0,.003,0,.040,.026,.029);
    ellipsoid(hand, gloveLeather, 0,-.035,-.012,.036,.042,.018);
    ellipsoid(hand, rubber, 0,-.043,.004,.033,.031,.013);
    ellipsoid(hand, lensFrame, 0,-.032,-.026,.029,.029,.008);
    cord(hand, hiVis, [[-.029,.013,-.020],[0,.015,-.029],[.029,.013,-.020]],.0035);
    const fingers = createGloveFingers(hand, side, gloveLeather);
    const pole = new T.Group();
    hand.add(pole);
    mesh(pole, new T.CylinderGeometry(.008, .005, .98, 9), steel, 0, -.475, 0);
    ellipsoid(pole, rubber, 0, 0, 0, .019, .067, .019);
    ellipsoid(pole, hiVis, 0,-.076,0,.009,.024,.009);
    const basket=mesh(pole,new T.TorusGeometry(.036,.005,6,16),rubber,0,-.878,0);
    basket.rotation.x=Math.PI/2;
    for (let spoke=0;spoke<3;spoke++) {
      const a=spoke*Math.PI*2/3;
      cord(pole,rubber,[[0,-.878,0],[.020*Math.cos(a),-.883,.020*Math.sin(a)],
        [.034*Math.cos(a),-.878,.034*Math.sin(a)]],.004);
    }
    arms.push({upper, elbow, hand, pole, fingers});
    legs.push({hip, knee, boot, ski});
  }
  const flash = new T.Group();
  head.add(flash);
  flash.position.set(.102,.117,.050);
  mesh(flash, new T.CylinderGeometry(.031, .029, .15, 14).rotateX(Math.PI/2), rubber);
  mesh(flash, new T.CircleGeometry(.029, 16), new T.MeshBasicMaterial({color:0xfff4ce}), 0, 0, .077);
  flash.visible = false;

  // Keep rigid details on their own joints while batching pieces that share a material.
  g.traverse(node=>{if(!node.isMesh)batchRiderGear(node)});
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

function batchRiderGear(parent) {
  const groups=new Map();
  for(const part of parent.children) {
    if(!part.isMesh||part.material.vertexColors||part.material.map||part.morphTargetInfluences)continue;
    if(!groups.has(part.material))groups.set(part.material,[]);
    groups.get(part.material).push(part);
  }
  for(const [material,parts] of groups) {
    if(parts.length<2)continue;
    const positions=[], normals=[], indices=[];
    let offset=0;
    for(const part of parts) {
      part.updateMatrix();
      const source=part.geometry.attributes;
      const normalMatrix=new THREE.Matrix3().getNormalMatrix(part.matrix);
      const vector=new THREE.Vector3();
      for(let i=0;i<source.position.count;i++) {
        vector.fromBufferAttribute(source.position,i).applyMatrix4(part.matrix);
        positions.push(vector.x,vector.y,vector.z);
        vector.fromBufferAttribute(source.normal,i).applyMatrix3(normalMatrix).normalize();
        normals.push(vector.x,vector.y,vector.z);
      }
      const index=part.geometry.index;
      if(index)for(const i of index.array)indices.push(i+offset);
      else for(let i=0;i<source.position.count;i++)indices.push(i+offset);
      offset+=source.position.count;
      parent.remove(part);
      part.geometry.dispose();
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    geometry.setIndex(indices);
    const merged=new THREE.Mesh(geometry,material);
    merged.castShadow=parts.some(part=>part.castShadow);
    parent.add(merged);
  }
}

function visorShape(width,height,offset,tint=false) {
  const outline=48, rings=7, vertices=[], colors=[], uv=[], faces=[];
  for(let ring=0;ring<=rings;ring++) {
    for(let i=0;i<outline;i++) {
      const a=i*Math.PI*2/outline, c=Math.cos(a), s=Math.sin(a);
      const x=Math.sign(c)*Math.abs(c)**.64*ring/rings;
      const y=Math.sign(s)*Math.abs(s)**.76*ring/rings;
      const bridge=y<0?.014*Math.exp(-x*x*20)*(-y):0;
      vertices.push(x*width,y*height+bridge,.129-.058*x*x-.010*y*y+offset);
      uv.push(.5+.5*x,.5+.5*y);
      const highlight=Math.exp(-(((y-.29-x*.34)*6)**2))*.22;
      colors.push(.53+.30*(y*.5+.5)+highlight,.54+.20*(y*.5+.5)+highlight,.67+.27*(y*.5+.5));
    }
  }
  for(let ring=0;ring<rings;ring++) for(let i=0;i<outline;i++) {
    const a=ring*outline+i, b=ring*outline+(i+1)%outline;
    faces.push(a,a+outline,b+outline,a,b+outline,b);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  if(tint)geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

const RIDER_SKI_SECTIONS = Array.from({length:49},(_,i)=>{
  const z=(i/48-.5)*1.94, t=Math.abs(z)/.97;
  const curl=Math.max(0,(t-.72)/.28);
  return [z,(.049+.023*t*t)*Math.sqrt(Math.max(.0001,1-curl**5)),.015+.112*curl**2,.014];
});

function skiSectionAt(z) {
  const u = Math.max(0,Math.min(47.999,(z/1.94+.5)*48));
  const index=Math.floor(u), t=u-index;
  return [1,2,3].map(k=>RIDER_SKI_SECTIONS[index][k]*(1-t)+RIDER_SKI_SECTIONS[index+1][k]*t);
}

function skiGripOffset(z, edge) {
  const [width, y] = skiSectionAt(z);
  return new THREE.Vector3(edge*(width+.076),y+.027,z);
}

function skiGripFrame(ski, z, edge, torso) {
  const position=torso.worldToLocal(ski.localToWorld(skiGripOffset(z,edge)));
  const axes=new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0,0,-edge),new THREE.Vector3(edge,0,0),new THREE.Vector3(0,-1,0)
  );
  const rotation=torso.getWorldQuaternion(new THREE.Quaternion()).invert()
    .multiply(ski.getWorldQuaternion(new THREE.Quaternion()))
    .multiply(new THREE.Quaternion().setFromRotationMatrix(axes));
  return {position,rotation};
}

function createGloveFingers(parent,side,material) {
  const fingers = [];
  for (let i=0;i<5;i++) {
    const thumb=i===4, x=thumb?-.033*side:(i-1.5)*.016;
    const length=thumb?.75:1-Math.abs(i-1)*.072;
    const closed=thumb ?
      [[x,-.022,.001],[x-side*.009,-.045,.014],[x-side*.010,-.066,.015],[x-side*.008,-.081,.018]] :
      [[x,-.058,-.005],[x,-.078,-.001],[x,-.091,.020],[x,-.085,.041],[x,-.065,.044]];
    const relaxed=thumb ?
      [[x,-.022,.001],[x-side*.009,-.035,.015],[x-side*.006,-.048,.028],[x,-.054,.031]] :
      [[x,-.058,-.005],[x,-.071,-.002],[x,-.080,.009],[x,-.077,.024],[x,-.067,.029]];
    // Interpolate complete curved finger meshes, so the fabric never breaks at the knuckles.
    const tube=points=>{
      const vectors=points.map(([x,y,z])=>new THREE.Vector3(x,-.04+(y+.04)*length,z));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vectors),10,thumb?.010:.0083,7,false);
    };
    const shape=tube(relaxed), grip=tube(closed);
    shape.morphAttributes.position=[grip.attributes.position];
    shape.morphAttributes.normal=[grip.attributes.normal];
    const finger=new THREE.Mesh(shape,material);
    finger.castShadow=true;
    parent.add(finger);
    fingers.push(finger);
  }
  return fingers;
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
  Mute: {feet:[[-.15,.39,.17],[.15,.47,.25]], hold:[[1,.23,-1],null], turn:.26, lean:.38},
  Tail: {feet:[[-.17,.28,-.10],[.24,.44,.02]], hold:[null,[1,-.47,1]], turn:.30, lean:-.24, pitch:.66},
  Japan: {feet:[[-.10,.38,-.14],[.13,.50,-.04]], hold:[[1,-.29,-1],null], turn:.54, lean:-.25, pitch:.51},
  Safety: {feet:[[-.21,.41,.13],[.21,.41,.17]], hold:[[0,.075,-1],[1,.075,1]], turn:0, lean:.41},
  'Truck Driver': {feet:[[-.19,.47,.10],[.19,.47,.10]], hold:[[0,.33,-1],[1,.33,1]], turn:0, lean:.64},
  Octograb: {feet:[[-.19,.46,.16],[.17,.52,-.07]], hold:[[1,.28,-1],[0,.24,1]], turn:.20, lean:.51},
  'Rocket Air': {feet:[[-.13,.50,.18],[.13,.50,.18]], hold:[[0,.44,-1],[1,.44,1]], turn:0, lean:.88, pitch:-.36},
  Superman: {feet:[[-.19,.25,-.40],[.19,.40,-.25]], hold:[null,[1,.27,1]], turn:-.17, lean:.78, pitch:-.25, flying:true},
  'Stalefish Tweak': {feet:[[-.22,.35,-.08],[.17,.56,-.06]], hold:[[1,-.33,-1],null], turn:.46, lean:-.21, pitch:.26},
  Seatbelt: {feet:[[-.17,.40,.13],[.18,.52,.07]], hold:[[1,-.098,-1],null], turn:.39, lean:.30},
  'Iron Cross': {feet:[[-.19,.40,.09],[.19,.41,-.04]], hold:[[0,.21,-1],null], turn:.16, lean:.36, cross:true}
};

const RIDER_POLE_LENGTH=.965;

function resetRiderMotion(rider) {
  rider.motion={};
  rider.activeGrab=null;
  rider.plant=null;
  rider.plantDirection=0;
  rider.nextPlant=0;
  rider.landingMotion=null;
  rider.wasGrounded=true;
  rider.resetHeading=true;
}

function riderPlantPhase(rider,input,dt) {
  const {grounded,tuck,brake,switchStance,surface,speed,steer,time,impact}=input;
  if(!grounded||!surface||brake||switchStance||impact>.3) {
    rider.plant=null;
    rider.plantDirection=0;
    return null;
  }
  if(Math.abs(steer)<.14)rider.plantDirection=0;
  const direction=Math.sign(steer);
  const skating=tuck&&speed<8;
  const turning=!tuck&&speed>2.2&&Math.abs(steer)>.25&&direction!==rider.plantDirection;
  if(rider.plant&&rider.plant.age>=rider.plant.duration)rider.plant=null;
  if(!rider.plant&&time>=(rider.nextPlant||0)&&(turning||skating)) {
    rider.plantDirection=direction;
    rider.nextPlant=time+(skating?.62:.30);
    rider.plant={side:skating?0:direction>0?-1:1,age:0,cues:[null,null],
      touch:skating?.16:.115,hold:Math.min(.17,.83/Math.max(speed,3)),
      duration:skating?.46:.37};
  }
  if(rider.plant)rider.plant.age+=dt;
  return rider.plant;
}

function poseRider(rider, input, dt) {
  const T=THREE;
  const {
    speed=0, steer=0, grounded=false, air=false, grinding=false, crash=false, tuck=false,
    brake=false, charge=0, impact=0, time=0, airTime=0, pitchRate=0, yawRate=0,
    rollRate=0, landing=0, grab, turnLoad, edgeAngle, compression, surface, switchStance=false
  }=input;
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ease=v=>{const t=clamp(v,0,1);return t*t*(3-2*t)};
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
  // Let go before switching ski edges when a player changes grab mid-air.
  if (requested && (!rider.activeGrab || (rider.motion.grab?.value??0)<.20)) rider.activeGrab=requested;
  const pose=rider.activeGrab;
  const holding=!!requested&&requested===pose;
  const amount=clamp(follow('grab',holding?1-landing:0,holding?19:25),0,1);
  const pop=air ? Math.sin(Math.PI*clamp(airTime/.25,0,1))*(1-landing) : 0;
  const spin=air ? clamp(Math.hypot(pitchRate*.85,yawRate,rollRate)/8,0,1) : 0;
  const rawLoad=turnLoad??steer*Math.min(1,speed/13)*.6;
  const carve=follow('carve',grounded?clamp(rawLoad/.70,-1,1)*(switchStance?-1:1):0,12);
  const skating=grounded&&tuck&&speed<9;
  const stride=skating?Math.sin(time*5.8)*.5+.5:0;
  if(grounded&&rider.wasGrounded===false&&impact>.08)rider.landingMotion={age:0,strength:impact};
  if(!grounded)rider.landingMotion=null;
  rider.wasGrounded=grounded;
  let absorption=0;
  if(rider.landingMotion) {
    const landingMotion=rider.landingMotion;
    landingMotion.age+=dt;
    const {age,strength}=landingMotion;
    const recovery=.28+strength*.23;
    absorption=(.10+.23*strength)*(age<.092?ease(age/.092):1-ease((age-.092)/recovery));
    if(age>.092+recovery)rider.landingMotion=null;
  }
  if(compression!==undefined)absorption=grounded?.36*Math.min(1,compression):0;
  const plant=riderPlantPhase(rider,input,dt);
  const crouched=grounded ? .063+.18*(tuck&&!skating)+.17*charge+absorption+.065*brake+.045*Math.abs(carve)
    :grinding?.17:crash?.17:.075+spin*.11+amount*.18-pop*.055+landing*.071;
  rider.low.position.set(
    follow('hipX',-.187*carve,15),
    follow('hipY',.957-crouched,absorption>0?31:20),
    follow('hipZ',-.045-.13*charge-.39*absorption+(tuck?.054:0)+.057*pop,20)
  );
  const skid=grounded&&brake&&speed>7 ? (steer<0?-1:1)*(edgeAngle===undefined?.57:.11) : 0;
  rider.low.rotation.y=follow('hipsYaw',skid+carve*.10-amount*(pose?.turn||0)*.17,15);
  rider.low.rotation.z=follow('pelvisBank',carve*.35,15);
  rider.up.rotation.set(
    follow('chestLean',mix(.17+.43*crouched+.13*stride+.62*absorption+.08*pop,pose?.lean||0,amount),20),
    follow('chestYaw',mix(-skid*.83-carve*.21+clamp(-yawRate*.031,-.25,.25),pose?.turn||0,amount),16),
    follow('chestBank',-.16*carve+(air?clamp(rollRate*.033,-.27,.27):0)+amount*(pose?.cross?.08:0),18)
  );
  rider.head.rotation.set(
    follow('chin',-rider.up.rotation.x*.57+.08*landing,17),
    follow('look',-.34*carve-rider.up.rotation.y*.42,14),
    -.10*carve
  );
  rider.g.updateMatrixWorld(true);
  for (let i=0;i<2;i++) {
    const side=i===0?-1:1, {hip,knee,boot,ski}=rider.legs[i];
    const foot=pose?.feet[i]||[side*.15,0,0];
    const airLift=air?(.05+spin*.13)*(1-landing):0;
    const stumble=crash?.18*Math.sin(time*10+i*2):0;
    const spacing=.143+.023*Math.abs(carve)+.034*brake;
    const x=follow('footX'+i,mix(side*spacing,foot[0],amount),17);
    const y=follow('footY'+i,mix(airLift,foot[1],amount)+Math.abs(stumble),22);
    const z=follow('footZ'+i,mix(-.078*side*carve+.04*skating*side+stumble,foot[2],amount),19);
    const yaw=follow('skiYaw'+i,skid+(brake&&speed<=7?-side*.22:0)-side*amount*(pose?.cross?.76:.08),19);
    const skiPitch=follow('skiPitch'+i,air ? -.18*pop+amount*(pose?.pitch||0) : 0,19);
    const cut=grounded&&edgeAngle!==undefined?edgeAngle*(switchStance?-1:1)*.78:carve*.54;
    const bank=follow('skiBank'+i,cut*(side*carve>0?1:.91)+amount*(pose?.cross?side*.22:0),17);
    ski.position.set(x,grounded?0:Math.max(0,y),z);
    ski.rotation.set(skiPitch,yaw,bank);
    if(grounded) {
      const snow=rider.g.localToWorld(ski.position.clone());
      const relief=surface?surface(snow.x,snow.z)-snow.y:0;
      const localUp=new T.Vector3(0,1,0).applyQuaternion(rider.g.quaternion).y;
      const edgeLift=Math.abs(Math.sin(bank))*.049+.013*(1-Math.cos(bank));
      ski.position.y+=clamp(relief/Math.max(.55,localUp),-.14,.14)+edgeLift;
    }
    const bindingOffset=new T.Vector3(0,.122,0).applyQuaternion(ski.quaternion);
    if (air||crash) {
      const hipCenter=rider.g.worldToLocal(rider.low.localToWorld(hip.position.clone()));
      const handIndex=pose?.hold.findIndex(hold=>hold?.[0]===i)??-1;
      if (air&&handIndex>=0&&amount>.02) {
        const [ ,zOnSki,edge]=pose.hold[handIndex];
        const {upper,elbow,hand}=rider.arms[handIndex];
        const shoulder=rider.g.worldToLocal(rider.up.localToWorld(upper.position.clone()));
        const gripOffset=skiGripOffset(zOnSki,edge).applyQuaternion(ski.quaternion);
        const maxReach=elbow.position.length()+hand.position.length()-.035;
        const adjustment=clamp((amount-.02)/.72,0,1);
        const adjusted=ski.position.clone();
        // Pull the ski toward the hand while keeping the boot within the knee's range.
        // Project onto both reach limits before handing the result to either limb solver.
        for(let pass=0;pass<12;pass++) {
          const reach=adjusted.clone().add(gripOffset).sub(shoulder);
          const d=reach.length();
          if(d>maxReach)adjusted.addScaledVector(reach,maxReach/d-1);
          const leg=adjusted.clone().add(bindingOffset).sub(hipCenter);
          const l=leg.length();
          const legalLength=clamp(l,.335,.856);
          if(Math.abs(l-legalLength)<.0001)break;
          if(l>1e-5)adjusted.addScaledVector(leg,legalLength/l-1);
        }
        ski.position.lerp(adjusted,adjustment**2*(3-2*adjustment));
      }
      // Keep the binding attached to the boot during loose airs, stretches and wipeouts.
      const leg=ski.position.clone().add(bindingOffset).sub(hipCenter);
      const l=leg.length();
      if(l>1e-5)ski.position.addScaledVector(leg,clamp(l,.335,.856)/l-1);
    }
    const ankle=bindingOffset.clone().add(ski.position);
    rider.low.worldToLocal(rider.g.localToWorld(ankle));
    solve(hip,knee,ankle,new T.Vector3(side*.13,0,1));
    // Align the boot sole to its binding after aiming the hip and knee.
    boot.quaternion.copy(rider.low.quaternion).multiply(hip.quaternion).multiply(knee.quaternion).invert().multiply(ski.quaternion);
    ski.updateMatrixWorld(true);
  }
  for (let i=0;i<2;i++) {
    const side=i===0?-1:1, {upper,elbow,hand,pole,fingers}=rider.arms[i];
    const width=.30+Math.abs(carve)*.09+spin*.19+(grinding?.22:0);
    const relaxed=new T.Vector3(side*width,.055+.14*pop+.16*spin+.14*grinding,.21+.17*pop-.41*charge);
    if (skating) relaxed.z-=.41*stride;
    if (tuck&&!skating) relaxed.set(side*.20,.10,.31);
    if (grounded) {
      relaxed.z+=side*carve*.14+absorption*.48;
      relaxed.x+=side*absorption*.34;
    }
    if (crash) relaxed.set(side*(.37+.16*Math.cos(time*11+i)),.3+.18*Math.sin(time*13+i),.12);
    const hold=pose?.hold[i];
    if (!hold&&pose?.flying) relaxed.lerp(new T.Vector3(side*.24,.79,.39),amount);
    else if (pose?.cross) relaxed.lerp(new T.Vector3(side*.65,.37,.17),amount);
    const target=new T.Vector3(
      follow('handX'+i,relaxed.x,19),
      follow('handY'+i,relaxed.y,19),
      follow('handZ'+i,relaxed.z,19)
    );
    const wrist=new T.Quaternion().setFromEuler(new T.Euler(-.32,.17*side,.19*side));
    const reachProgress=clamp((amount-.12)/.68,0,1);
    const contact=hold ? reachProgress**2*(3-2*reachProgress) : 0;
    let closure=0;
    if (hold&&contact>0) {
      const [skiIndex,z,edge]=hold;
      const frame=skiGripFrame(rider.legs[skiIndex].ski,z,edge,rider.up);
      // Follow the ski directly during contact so fast spins and crossed skis cannot outrun the hand.
      target.lerp(frame.position,contact);
      wrist.slerp(frame.rotation,contact);
      const reach=elbow.position.length()+hand.position.length();
      const miss=Math.max(0,target.distanceTo(upper.position)-reach);
      closure=clamp((contact-.62)/.38,0,1)*clamp(1-miss/.018,0,1);
    }
    const poleOffset=new T.Vector3(side*.022*contact,-.043+.025*contact,-.025*contact);
    const poleShaft=new T.Vector3(
      side*follow('poleOut'+i,.12+.24*amount+.21*grinding,17),
      follow('poleDown'+i,-.85+.54*amount+.45*tuck,17),
      follow('poleBack'+i,-.51-.48*amount-.30*stride+.32*pop,17)
    ).normalize();
    if(plant&&(plant.side===side||plant.side===0)) {
      const arrival=ease(plant.age/plant.touch);
      const departure=ease((plant.duration-plant.age)/(plant.duration-plant.touch-plant.hold));
      const reachBlend=arrival*departure;
      if(!plant.cues[i]) {
        const point=rider.g.localToWorld(new T.Vector3(side*.37,0,.35+Math.min(.28,speed*.016)));
        point.y=surface(point.x,point.z)+.006+(1-arrival)*.21;
        if(plant.age>=plant.touch)plant.cues[i]=point;
        aimPlant(point,reachBlend);
      } else aimPlant(plant.cues[i],reachBlend);
    }
    function aimPlant(worldPoint,blend) {
      const tip=rider.up.worldToLocal(worldPoint.clone());
      const handleOffset=poleOffset.clone().applyQuaternion(wrist);
      const shoulder=upper.position.clone().add(handleOffset);
      const towardShoulder=shoulder.sub(tip);
      const distance=towardShoulder.length();
      if(distance<.01)return;
      const reach=elbow.position.length()+hand.position.length()-.025;
      if(distance>RIDER_POLE_LENGTH+reach||distance<RIDER_POLE_LENGTH-reach)return;
      const preferred=target.clone().add(handleOffset).sub(tip).normalize();
      towardShoulder.divideScalar(distance);
      const limit=clamp((distance*distance+RIDER_POLE_LENGTH**2-reach*reach)/(2*distance*RIDER_POLE_LENGTH),-1,1);
      const along=preferred.dot(towardShoulder);
      if(along<limit) {
        preferred.addScaledVector(towardShoulder,-along).normalize()
          .multiplyScalar(Math.sqrt(Math.max(0,1-limit*limit))).addScaledVector(towardShoulder,limit);
      }
      target.lerp(tip.clone().addScaledVector(preferred,RIDER_POLE_LENGTH).sub(handleOffset),blend);
      const towardTip=tip.sub(target).sub(handleOffset).normalize();
      poleShaft.lerp(towardTip,blend).normalize();
    }
    solve(upper,elbow,target,new T.Vector3(side*.80,-.20,-.61));
    hand.quaternion.copy(upper.quaternion).multiply(elbow.quaternion).invert().multiply(wrist);
    for (const finger of fingers) finger.morphTargetInfluences[0]=closure;
    pole.position.copy(poleOffset);
    pole.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),poleShaft.applyQuaternion(wrist.invert()));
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
    const a=Math.abs(x);
    const front=Math.max(0,z)/.15;
    const sleeve=Math.exp(-(((a-.285)*15)**2+((y-1.185)*11)**2));
    const knee=Math.exp(-(((y-.525)*11)**2));
    const waist=Math.exp(-(((y-1.100)*18)**2));
    const cuff=Math.exp(-(((y-.205)*22)**2));
    const relaxedFold=.0036*Math.sin(y*52+a*38+z*21)*sleeve;
    const drape=relaxedFold+.0025*Math.sin(77*y+19*a)*sleeve
      +.0031*Math.sin(y*83+a*31)*knee*front
      +.003*Math.cos(y*55+a*19)*waist+.0028*Math.sin(y*117-z*23)*cuff;
    return iso+drape+.0008*Math.sin(81*y+9*x)*Math.cos(13*x+15*z);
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
  const positions=[], colors=[], clothUV=[], weights=[], indices=[], faces=[[],[]];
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
    clothUV.push(px*26+pz*15,py*26);
    let fabric=.90+.028*Math.sin(58*py+6*px)*Math.cos(16*px+8*pz)+.022*Math.cos(182*py)*Math.sin(150*pz);
    const absX=Math.abs(px), absZ=Math.abs(pz);
    if (py>1.087&&py<1.548&&pz>.060&&absX<.035) fabric*=.35+.65*smoothstep(.006,.023,absX);
    if (py>1.16&&py<1.30&&pz>.062&&absX>.061&&absX<.152) {
      const line=Math.abs(absX-.112+(py-1.226)*.55);
      fabric*=.42+.58*smoothstep(.004,.017,line);
    }
    if (py>1.087&&py<1.50&&absZ<.059&&absX>.158) fabric*=.76;
    if (py<.95&&absX>.151&&absZ<.02) fabric*=.78;
    if (py>1.29&&absX>.173) {
      const shoulder=1.415-(absX-.19)*.54;
      fabric*=.78+.22*smoothstep(.004,.025,Math.abs(py-shoulder));
      if(py>shoulder)fabric*=.78;
    }
    if(absX>.243&&py>1.052&&py<1.13&&pz>.040) {
      const cuffLine=Math.abs(py-1.091+.20*(absX-.29));
      fabric*=.54+.46*smoothstep(.006,.021,cuffLine);
    }
    if(py>.45&&py<.67&&pz>.028&&absX>.055&&absX<.18) {
      const panel=1-smoothstep(.046,.103,Math.abs(py-.55+(absX-.109)*.30));
      fabric*=1-.26*panel;
    }
    if(py<.28&&py>.14&&pz<.042)fabric*=.74;
    if(py>1.094&&py<1.131&&absX<.191)fabric*=.74;
    if(py>.171&&py<.224&&absZ>.025)fabric*=.74;
    if(py>1.34&&py<1.39&&absX>.225&&pz>.027)fabric*=.84;
    if(py>.65&&py<.80&&absX>.119&&pz>.030) {
      const cargoY=py+.16*(absX-.14);
      const cargoPanel=(1-smoothstep(.054,.073,Math.abs(cargoY-.728)))*smoothstep(.118,.14,absX);
      const opening=1-smoothstep(.004,.012,Math.abs(cargoY-.756));
      fabric*=1-cargoPanel*(.13+.33*opening);
    }
    const torso=(1-smoothstep(.197,.23,absX))*smoothstep(1.09,1.14,py);
    const seam=1-smoothstep(.006,.021,Math.abs(py-1.425+(absX-.10)*.31));
    const upperYoke=smoothstep(1.43,1.475,py+(absX-.09)*.39)*torso;
    const sidePanel=smoothstep(.146,.192,absX)*(1-smoothstep(.027,.065,absZ))*torso;
    const cuff=smoothstep(.247,.281,absX)*(1-smoothstep(1.041,1.129,py));
    const forearm=smoothstep(.267,.312,absX)*(1-smoothstep(1.16,1.27,py))*smoothstep(1.025,1.07,py);
    const hem=(1-smoothstep(1.089,1.141,py))*smoothstep(1.068,1.089,py)*(1-smoothstep(.180,.205,absX));
    const shoulderBlock=upperYoke*.74+sidePanel*.45;
    const shell=fabric*(1-.52*shoulderBlock-.12*seam*torso-.48*forearm-.30*cuff-.46*hem);
    const stitched=(1-smoothstep(.004,.013,Math.abs(py-1.42+(absX-.10)*.31)))*torso;
    colors.push(shell*(1-.11*forearm-.055*stitched),shell,shell*(1+.18*forearm+.10*stitched));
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
  geometry.setAttribute('uv',new T.Float32BufferAttribute(clothUV,2));
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  geometry.setIndex(faces.flat());
  geometry.addGroup(0,faces[0].length,0);
  geometry.addGroup(faces[0].length,faces[1].length,1);
  geometry.computeVertexNormals();
  return geometry;
}
