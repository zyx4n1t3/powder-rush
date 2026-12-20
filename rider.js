/* Articulated rider details and ski-contact poses. Uses the game's existing Three.js rig. */
function dressRider(r) {
  const T=THREE, mat=(c,m=0)=>new T.MeshStandardMaterial({color:c,roughness:.48,metalness:m});
  const black=mat(0x111b29), silver=mat(0xc2d1da,.7), orange=mat(0xff6435), white=mat(0xe4eff6);
  function part(parent,geo,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;parent.add(o);return o}
  const box=(p,w,h,d,m,x,y,z)=>part(p,new T.BoxGeometry(w,h,d),m,x,y,z);
  const ell=(p,m,x,y,z,xs,ys,zs)=>part(p,new T.SphereGeometry(1,18,12),m,x,y,z,xs,ys,zs);
  // Sculpted shell, padded hood, panel seams and functional backcountry equipment.
  ell(r.up,r.jacket,0,.31,0,.225,.31,.16);
  ell(r.up,r.jacket,0,.60,-.065,.155,.12,.125);
  box(r.up,.012,.43,.016,black,0,.34,.163);
  for(const s of [-1,1]){
    const pocket=box(r.up,.10,.018,.02,black,s*.115,.30,.151);pocket.rotation.z=s*.3;
    box(r.up,.035,.43,.035,black,s*.14,.35,-.145);
    box(r.up,.038,.07,.025,silver,s*.14,.23,-.17);
    ell(r.up,r.jacket,s*.205,.53,0,.085,.12,.12);
  }
  box(r.up,.31,.055,.03,black,0,.14,.16);
  box(r.up,.045,.04,.037,silver,0,.14,.18);
  ell(r.up,black,0,.35,-.23,.17,.245,.10);
  box(r.up,.21,.12,.055,orange,0,.32,-.325);
  box(r.up,.018,.08,.01,white,0,.32,-.357);
  box(r.up,.07,.018,.01,white,0,.32,-.358);
  for(const s of [-1,1])box(r.up,.025,.34,.035,silver,s*.105,.38,-.31);
  // Face covering, ear protection, wraparound goggles, vents and helmet trim.
  ell(r.head,black,0,-.045,.04,.132,.087,.108);
  ell(r.head,r.gog,0,.025,.145,.145,.065,.045);
  for(const s of [-1,1]){
    ell(r.head,black,s*.139,-.018,0,.033,.072,.065);
    box(r.head,.035,.012,.075,black,s*.072,.157,.025);
    box(r.head,.026,.01,.065,black,s*.105,.139,-.043);
  }
  const rim=part(r.head,new T.TorusGeometry(.154,.012,8,32),black,0,.018,0);rim.rotation.x=Math.PI/2;
  box(r.head,.065,.009,.009,white,-.04,.049,.187);
  for(let i=0;i<2;i++){
    const l=r.legs[i],a=r.arms[i];
    ell(l.hip,r.pants,0,-.17,0,.098,.23,.09);
    ell(l.knee,black,0,-.025,.052,.073,.09,.042);
    ell(l.knee,r.pants,0,-.21,0,.077,.22,.07);
    box(l.boot,.163,.115,.23,r.helm,0,-.005,.025);
    box(l.boot,.17,.026,.34,black,0,-.147,.04);
    for(const y of [-.04,.015,.07])box(l.boot,.173,.018,.025,silver,0,y,.12);
    ell(a,r.jacket,0,-.12,0,.079,.17,.077);
    ell(a.el,r.jacket,0,-.11,0,.067,.15,.064);
    ell(a.hand,black,0,-.015,.018,.059,.068,.057);
    box(a.hand,.065,.035,.025,orange,0,.01,.065);
    const ski=r.ski[i];
    for(const child of [...ski.children])ski.remove(child);
    // Continuous twin-tip profile with a shaped sidecut and steel edges.
    const verts=[],ind=[];const N=28;
    for(let j=0;j<=N;j++){const t=j/N,z=(t-.5)*2.02,w=.052+.023*Math.pow(Math.abs(t-.5)*2,2);
      const y=.018+.16*Math.pow(Math.max(0,(Math.abs(z)-.70)/.31),2);
      for(const [x,dy] of [[-w,0],[w,0],[-w,-.026],[w,-.026]])verts.push(x,y+dy,z);
      if(j<N){const k=j*4;for(const [a,b,c,d] of [[0,4,1,5],[2,3,6,7],[0,2,4,6],[1,5,3,7]])ind.push(k+a,k+b,k+c,k+c,k+b,k+d)}}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(ind);geo.computeVertexNormals();
    part(ski,geo,r.skiM,0,0,0);
    box(ski,.10,.037,.22,black,0,.054,.12);box(ski,.11,.065,.10,silver,0,.075,-.14);
    for(const z of [-.65,.57]){const stripe=box(ski,.115,.008,.19,black,0,.027,z);stripe.rotation.y=.18}
  }
  r.blend=0;r.grabPose=null;
}

function poseRider(r,P,dt,air,ground,speed,steer) {
  const T=THREE, smooth=1-Math.exp(-12*dt),mix=(a,b)=>a+(b-a)*smooth;
  // Each pose describes individual foot positions and the ski points each hand holds.
  const poses={
    'Mute':{feet:[[-.18,.36,.22],[.18,.30,.16]],hands:[[1,.27],null],twist:-.38},
    'Tail':{feet:[[-.19,.33,-.05],[.20,.43,-.20]],hands:[null,[1,-.72]],twist:.48},
    'Japan':{feet:[[-.12,.50,-.25],[.22,.60,-.35]],hands:[[1,-.35],null],twist:-.68},
    'Safety':{feet:[[-.25,.36,.14],[.25,.36,.14]],hands:[[0,.12],[1,.12]],twist:0},
    'Truck Driver':{feet:[[-.19,.43,.30],[.19,.43,.30]],hands:[[0,.51],[1,.51]],twist:0},
    'Octograb':{feet:[[-.21,.46,.06],[.21,.56,-.08]],hands:[[1,.25],[0,-.25]],twist:-.30},
    'Rocket Air':{feet:[[-.12,.30,.44],[.12,.30,.44]],hands:[[0,.70],[1,.70]],twist:0},
    'Superman':{feet:[[-.22,.10,-.46],[.22,.10,-.46]],hands:[null,null],twist:0,super:true},
    'Stalefish Tweak':{feet:[[-.25,.42,-.16],[.20,.52,-.25]],hands:[[1,-.48],null],twist:-.60},
    'Seatbelt':{feet:[[-.18,.40,.14],[.23,.50,.05]],hands:[[1,-.12],null],twist:-.65},
    'Iron Cross':{feet:[[-.27,.30,.06],[.27,.30,.06]],hands:[null,null],twist:0,cross:true}
  };
  const p=air&&P.grab?poses[P.grab]:null;
  r.blend=mix(r.blend,p?1:0);if(p)r.grabPose=p;
  const pose=p||r.grabPose,b=r.blend;
  if(pose){r.up.rotation.y=mix(r.up.rotation.y,pose.twist*b*.45);
    if(pose.super)r.up.rotation.x=mix(r.up.rotation.x,-.7*b)}
  const height=r.up.position.y;
  r.legs.forEach((l,i)=>{
    const s=i?1:-1;
    let f=pose?pose.feet[i]:[s*.14,0,0];
    const dest=new T.Vector3(s*.14+(f[0]-s*.14)*b,f[1]*b,f[2]*b);
    // Solve hip/knee in the sagittal plane. Bend knees forward and keep each ski attached to its boot.
    l.hip.position.x=mix(l.hip.position.x,s*.13+(dest.x-s*.13)*.35);
    const dy=height-.11-dest.y,dz=dest.z;
    const distance=Math.min(.855,Math.max(.15,Math.hypot(dy,dz)));
    const bend=Math.acos(distance/.86),aim=Math.atan2(dz,dy);
    if(air||b>.01){l.hip.rotation.x=mix(l.hip.rotation.x,-bend-aim);l.knee.rotation.x=mix(l.knee.rotation.x,2*bend);
      l.boot.rotation.x=mix(l.boot.rotation.x,-bend+aim);l.hip.rotation.z=mix(l.hip.rotation.z,-s*b*.11)}
    else l.hip.rotation.z=mix(l.hip.rotation.z,-steer*.07);
    r.g.updateMatrixWorld(true);
    const boot=l.boot.getWorldPosition(new T.Vector3());r.low.worldToLocal(boot);
    r.ski[i].position.copy(boot);r.ski[i].position.y-=.16;
    r.ski[i].rotation.x=air?mix(r.ski[i].rotation.x,pose&&pose.super?-.35*b:.12*b):0;
    r.ski[i].rotation.y=mix(r.ski[i].rotation.y,pose&&pose.cross?-s*.55*b:ground?r.ski[i].rotation.y:0);
    r.ski[i].rotation.z=mix(r.ski[i].rotation.z,pose&&pose.cross?s*.12*b:0);
  });
  // Contact IK. Solve two arm segments in world space, then convert into shoulder and elbow space.
  r.g.updateMatrixWorld(true);
  if(pose&&b>.02)r.arms.forEach((arm,i)=>{
    const hold=pose.hands[i];
    if(!hold){if(pose.super){arm.rotation.x=mix(arm.rotation.x,-2.65*b);arm.el.rotation.x=mix(arm.el.rotation.x,-.12)}return}
    const shoulder=arm.getWorldPosition(new T.Vector3());
    const target=r.ski[hold[0]].localToWorld(new T.Vector3(0,.07,hold[1]));
    const dir=target.clone().sub(shoulder),d=Math.max(.025,Math.min(.585,dir.length()));dir.normalize();
    const pole=new T.Vector3(i?1:-1,.12,.35).transformDirection(r.up.matrixWorld);
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    const along=(.30*.30-.29*.29+d*d)/(2*d),h=Math.sqrt(Math.max(0,.30*.30-along*along));
    const elbow=shoulder.clone().addScaledVector(dir,along).addScaledVector(pole,h);
    const parentQ=r.up.getWorldQuaternion(new T.Quaternion()).invert();
    const upperQ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),elbow.clone().sub(shoulder).normalize());
    const local=parentQ.clone().multiply(upperQ);arm.quaternion.slerp(local,b);
    const lowerQ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),target.clone().sub(elbow).normalize());
    arm.el.quaternion.slerp(upperQ.clone().invert().multiply(lowerQ),b);
    arm.pole.rotation.x=mix(arm.pole.rotation.x,2.7);
  });
}
