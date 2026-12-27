import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const mount = document.querySelector('#game-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#182a40');
scene.fog = new THREE.Fog('#182a40', 24, 55);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 100);
camera.position.set(17, 20, 22);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight('#a9d8e6', '#344157', 2.1));
const moon = new THREE.DirectionalLight('#fff0d3', 3.2);
moon.position.set(-8, 18, 12);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.camera.left = -18; moon.shadow.camera.right = 18; moon.shadow.camera.top = 18; moon.shadow.camera.bottom = -18;
moon.shadow.bias = -.0004;
scene.add(moon);
const fill = new THREE.PointLight('#64b8d3', 95, 30, 2);
fill.position.set(7, 7, -6); scene.add(fill);
const warm = new THREE.PointLight('#ffc17c', 72, 22, 2);
warm.position.set(-7, 5, 6); scene.add(warm);

const mat = (color, roughness=.8, metalness=0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const mats = {
  roof: mat('#536c78'), roofDark: mat('#334d5d'), trim: mat('#d5b987'), teal: mat('#438f91'), pale: mat('#dbe3d3'), navy: mat('#25394b'), gold: mat('#f3bb68', .42), pink: mat('#ec9290'), blue: mat('#74d6d1'), water: new THREE.MeshStandardMaterial({ color:'#226b83', roughness:.2, metalness:.18, transparent:true, opacity:.86 }),
};
const box = (w,h,d,material,x,y,z, parent=scene, cast=true) => { const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material); m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=true; parent.add(m); return m; };
const sphere = (r,material,x,y,z,parent=scene,scale=null) => {const m=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),material);m.position.set(x,y,z);if(scale)m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
const cylinder = (r1,r2,h,material,x,y,z,parent=scene,segments=12) => {const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};

// Rooftop arena, raised above the storm-water streets.
box(22, .75, 20, mats.roof, 0, -.42, 0);
box(22.5,.18,20.5,mats.trim,0,-.83,0,scene,false);
// Rooftop tile seams and painted route markings
for (let x=-9; x<=9; x+=3) box(.035,.012,19,mats.roofDark,x,.0,0,scene,false);
for (let z=-8; z<=8; z+=3) box(21,.012,.035,mats.roofDark,0,.005,z,scene,false);
// Scuffed painted lane arrows
const stripeMat = new THREE.MeshStandardMaterial({color:'#e4b46c', roughness:.8, transparent:true, opacity:.65});
for(const [x,z,r] of [[-4,-3,.5],[3,2,-.7],[0,6,0]]) { const a=box(.08,.02,1.3,stripeMat,x,.018,z,scene,false); a.rotation.y=r; }
// flooded city border
const water=box(46,.18,44,mats.water,0,-1.38,0,scene,false);
// Skyline blocks around the play space
const cityMats=['#33485c','#415970','#263c51','#526b78'].map(c=>mat(c));
for(let i=0;i<24;i++){
  const angle=i/24*Math.PI*2, radius=14+Math.random()*4, w=1.5+Math.random()*2, h=2+Math.random()*8;
  const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
  const b=box(w,h,w,cityMats[i%cityMats.length],x,h/2-1.25,z,scene,false);
  for(let wy=0;wy<Math.floor(h/1.5);wy++) for(let wx=0;wx<2;wx++){
    const win=box(.19,.28,.035,mat(i%2?'#f4c778':'#85c9d1',.3),x+(wx-.5)*.58,h/2-1.1-wy*.9,z+(Math.sin(angle)>.2?1:-1)*(w/2+.02),scene,false);
  }
}
// Rooftop parapets and little warm lights
for(let x=-10;x<=10;x+=2){box(1.7,.35,.32,mats.roofDark,x,.12,-9.85);box(1.7,.35,.32,mats.roofDark,x,.12,9.85);}
for(let z=-8;z<=8;z+=2){box(.32,.35,1.7,mats.roofDark,-10.85,.12,z);box(.32,.35,1.7,mats.roofDark,10.85,.12,z);}

// Flood zones become dangerous at high tide; amber lamps warn before the surge.
const puddles=[];
for(const [x,z,w,d] of [[-3,3,3.8,2.4],[4,-1,3.2,3],[-1,-6,3.4,1.7]]){
  const m=box(w,.028,d,new THREE.MeshStandardMaterial({color:'#2eb0bf',roughness:.22,metalness:.1,transparent:true,opacity:.46,emissive:'#0b5262',emissiveIntensity:.3}),x,.025,z,scene,false);
  const rim=box(w+.12,.04,.08,mats.blue,x,.045,z-d/2,scene,false); box(w+.12,.04,.08,mats.blue,x,.045,z+d/2,scene,false);
  puddles.push({x,z,w,d,mesh:m,flash:0});
}

// Obstacles: mechanical clutter to weave around.
const blockers=[];
function obstacle(x,z,w,d,h,material,kind='box'){
  let m;
  if(kind==='cylinder'){m=cylinder(w/2,w/2,h,material,x,h/2,z);}
  else {m=box(w,h,d,material,x,h/2,z);}
  blockers.push({x,z,w:w*.5+.32,d:d*.5+.32}); return m;
}
obstacle(-4,-.2,1.7,1.4,1.15,mats.navy);
obstacle(2,-4,1.7,1.4,1.15,mats.navy);
obstacle(5,3.7,1.7,1.4,1.15,mats.navy);
obstacle(-1,4.7,1.8,1.3,.85,mats.teal);
obstacle(7,-3.3,1.0,1.0,1.15,mats.pink,'cylinder');
// AC fan details
for(const [x,z] of [[-4,-.2],[2,-4],[5,3.7]]){
  box(1.15,.06,.06,mats.pale,x,.82,z+.72);
  const fan=cylinder(.32,.32,.08,mat('#728b91',.45),x,.61,z-.02); fan.rotation.x=Math.PI/2;
  cylinder(.045,.045,.1,mats.gold,x,.61,z-.1).rotation.x=Math.PI/2;
}
// Rooftop exhaust stacks and vents
for(const [x,z] of [[-7,1],[0,-1.3],[7,6],[-1,-7]]){
  cylinder(.36,.43,.65,mats.roofDark,x,.33,z);
  cylinder(.42,.42,.12,mats.gold,x,.69,z);
  const glow=new THREE.PointLight('#f0b970',3,2); glow.position.set(x,.9,z); scene.add(glow);
}

// Home bell tower / delivery pad
const home=new THREE.Group(); home.position.set(-8.1,.02,-7.2); scene.add(home);
cylinder(1.55,1.7,.16,mats.gold,0,.04,0,home,32);
cylinder(1.28,1.28,.16,mats.teal,0,.17,0,home,32);
const homeGlow=new THREE.PointLight('#ffc976',3.3,5);homeGlow.position.set(-8,1,-7);scene.add(homeGlow);
const archMat=mats.trim;
box(.16,1.65,.16,archMat,-.65,.97,-.45,home);box(.16,1.65,.16,archMat,.65,.97,-.45,home);box(1.48,.16,.16,archMat,0,1.73,-.45,home);
const bell=cylinder(.36,.22,.42,mats.gold,0,1.93,-.45,home); bell.rotation.z=Math.PI;
sphere(.1,mats.pink,0,1.67,-.45,home);
const homeRing=new THREE.Mesh(new THREE.TorusGeometry(1.08,.035,8,40),new THREE.MeshBasicMaterial({color:'#ffe0a2'}));homeRing.rotation.x=Math.PI/2;homeRing.position.y=.26;home.add(homeRing);

// Cute low-poly cats and dogs.
const critterMat={cat:mat('#f2ae62',.62),catDark:mat('#b96d50'),dog1:mat('#d98f70'),dog2:mat('#c9b57e'),dog3:mat('#8399ad'),muzzle:mat('#f3d9b8'),eye:mat('#26313c',.4),nose:mat('#613e50'),inner:mat('#e68583'),white:mat('#fff1d2')};
function makeCritter(type,colorMat,scale=1){
  const g=new THREE.Group();g.scale.setScalar(scale);
  const body=sphere(.48,colorMat,0,.55,0,g,[1.25,.84,1.08]);
  const head=sphere(.4,colorMat,0,.94,-.32,g,[1.03,.96,.93]);
  if(type==='cat'){
    for(const s of [-1,1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(.16,.42,4),colorMat);ear.position.set(s*.25,1.29,-.34);ear.rotation.z=s*-.22;ear.castShadow=true;g.add(ear);const inn=new THREE.Mesh(new THREE.ConeGeometry(.075,.24,4),critterMat.inner);inn.position.set(s*.25,1.31,-.34);inn.rotation.z=s*-.22;g.add(inn);}
    const tail=new THREE.Group();tail.position.set(0,.63,.4);g.add(tail);const t1=cylinder(.105,.13,.5,colorMat,0,.22,.18,tail,10);t1.rotation.x=-.5;const t2=sphere(.12,colorMat,0,.49,.33,tail);t2.scale.set(.9,.9,1.1);g.userData.tail=tail;
  } else {
    for(const s of [-1,1]){const ear=sphere(.16,colorMat,s*.34,1.06,-.2,g,[.7,1.25,.5]);ear.rotation.z=s*.48;}
    sphere(.22,critterMat.muzzle,0,.82,-.67,g,[1.18,.7,.7]);
  }
  sphere(.065,critterMat.eye,-.16,1.02,-.66,g);sphere(.065,critterMat.eye,.16,1.02,-.66,g);
  sphere(.055,critterMat.nose,0,.83,-.86,g,[1,.72,.7]);
  sphere(.11,critterMat.muzzle,-.27,.79,-.67,g,[1,.65,.6]);sphere(.11,critterMat.muzzle,.27,.79,-.67,g,[1,.65,.6]);
  for(const x of [-.29,.29])for(const z of [-.27,.28])cylinder(.1,.12,.34,colorMat,x,.19,z,g,10);
  g.userData.body=body;g.userData.head=head;return g;
}
const player=makeCritter('cat',critterMat.cat,1.03);scene.add(player);
const shadowDisc=new THREE.Mesh(new THREE.CircleGeometry(.65,24),new THREE.MeshBasicMaterial({color:'#142536',transparent:true,opacity:.25,depthWrite:false}));shadowDisc.rotation.x=-Math.PI/2;shadowDisc.position.y=.035;player.add(shadowDisc);

// Fish snacks and charge bells.
const treats=[];
function makeFish(x,z){
  const g=new THREE.Group();g.position.set(x,.5,z);scene.add(g);
  const fishMat=new THREE.MeshStandardMaterial({color:'#ffce78',roughness:.35,metalness:.12,emissive:'#8b4a1f',emissiveIntensity:.22});
  const body=sphere(.23,fishMat,0,0,0,g,[1.35,.72,.7]);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.15,.32,3),fishMat);tail.position.set(-.34,0,0);tail.rotation.z=Math.PI/2;g.add(tail);
  sphere(.035,critterMat.eye,.16,.055,-.1,g);
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.35,.018,6,28),new THREE.MeshBasicMaterial({color:'#ffd88d',transparent:true,opacity:.7}));halo.rotation.x=Math.PI/2;halo.position.y=-.14;g.add(halo);
  treats.push({group:g,x,z,got:false,phase:Math.random()*7});
}
[[-7,-4.3],[-2.2,-7.4],[5.3,-6.7],[7,1.1],[2.5,7.2]].forEach(p=>makeFish(...p));
const bells=[];
function makeBell(x,z){
 const g=new THREE.Group();g.position.set(x,.48,z);scene.add(g);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.3,.07,8,24),new THREE.MeshStandardMaterial({color:'#76e6d1',emissive:'#148876',emissiveIntensity:.7,metalness:.3,roughness:.3}));ring.rotation.x=Math.PI/2;g.add(ring);
 const stem=sphere(.075,mats.gold,0,0,0,g);const glow=new THREE.PointLight('#63e9cd',1.4,2);g.add(glow);
 bells.push({group:g,x,z,got:false,phase:Math.random()*5});
}
[[-5,2.2],[1,-1],[6,5.6]].forEach(p=>makeBell(...p));

// Dogs patrol, then sniff-chase the cat. The pulse and pounce can turn a chase around.
const dogs=[];
const dogSpots=[[-1.2,2.0], [5.9,-1.9], [2.4,5.9]];
for(let i=0;i<3;i++){
  const colors=[critterMat.dog1,critterMat.dog2,critterMat.dog3];
  const dog=makeCritter('dog',colors[i],.92);dog.position.set(dogSpots[i][0],0,dogSpots[i][1]);scene.add(dog);
  const collar=new THREE.Mesh(new THREE.TorusGeometry(.3,.05,7,18),[mats.gold,mats.pink,mats.blue][i]);collar.position.set(0,.78,-.31);dog.add(collar);
  dogs.push({mesh:dog,x:dogSpots[i][0],z:dogSpots[i][1],homeX:dogSpots[i][0],homeZ:dogSpots[i][1],stun:0,hitCd:0,phase:i*2.1,scale:.92});
}

// Ring ripples are purely visual feedback for the new charge-and-blast mechanic.
const pulses=[];
function makePulse(x,z,color='#77f3d1'){
 const m=new THREE.Mesh(new THREE.TorusGeometry(.4,.055,8,36),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95}));m.rotation.x=Math.PI/2;m.position.set(x,.14,z);scene.add(m);pulses.push({mesh:m,age:0});
}
const keys=new Set();let running=false,ended=false,playerPos=new THREE.Vector3(-8.1,0,-7.2),velocity=new THREE.Vector3(),facing=new THREE.Vector3(0,0,-1),health=3,fishCount=0,pulseCharges=0,pounceTime=0,pounceCooldown=0,invuln=0,timer=0,tideDuration=22,tidePhase=0,highTide=false,lastTideState=false,toastTimer=0,soundOn=true,audioCtx=null;
const clock=new THREE.Clock();
const startOverlay=document.querySelector('#intro-overlay'),endOverlay=document.querySelector('#end-overlay');
const $=s=>document.querySelector(s);
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');toastTimer=1.7;}
function sound(freq=450,dur=.1,type='sine',volume=.045){if(!soundOn)return;try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(volume,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+dur);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+dur);}catch{}}
function updateHud(){ $('#treat-count').textContent=fishCount;$('#progress-fill').style.width=`${fishCount/5*100}%`;$('#pulse-fill').style.width=`${Math.min(pulseCharges,1)*100}%`;$('#pulse-status').textContent=pulseCharges?'READY — BLAST THE DOGS':'RING A FLOATING BELL';$('#touch-pulse').innerHTML=pulseCharges?'PULSE<br><small>READY</small>':'PULSE<br><small>EMPTY</small>';$('#lives-icons').textContent='♥ '.repeat(health).trim()||'—';}
function updateTide(dt){
 tidePhase=(tidePhase+dt)%tideDuration;const warning=tideDuration-tidePhase;
 highTide=warning<5;
 const banner=$('#storm-banner');
 if(highTide){$('#storm-text').innerHTML='<b>HIGH TIDE</b> · GET CLEAR';$('#storm-fill').style.width=`${(1-warning/5)*100}%`;}
 else{$('#storm-text').innerHTML=`HIGH TIDE IN <b>${Math.ceil(warning-5)}</b>`;$('#storm-fill').style.width=`${tidePhase/(tideDuration-5)*100}%`;}
 if(highTide!==lastTideState){lastTideState=highTide;toast(highTide?'SURGE! KEEP OFF THE BLUE PUDDLES':'WATER DROPPING — GO!');sound(highTide?165:570,.2,'triangle',.04);}
 for(const p of puddles){p.mesh.material.emissiveIntensity=highTide?.95:.3;p.mesh.material.opacity=highTide?.76:.46;}
 if(highTide){for(const p of puddles){if(Math.abs(playerPos.x-p.x)<p.w/2+.25&&Math.abs(playerPos.z-p.z)<p.d/2+.25&&invuln<=0){damage('THE SURGE CAUGHT YOU!');break;}}}
}
function isBlocked(x,z){if(Math.abs(x)>9.7||Math.abs(z)>8.95)return true;for(const b of blockers)if(Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.d)return true;return false;}
function knockDog(dog,force){dog.stun=force;dog.mesh.userData.body.material=mat('#a7f0dc');setTimeout(()=>{if(dog.mesh?.userData.body)dog.mesh.userData.body.material=dog===dogs[0]?critterMat.dog1:dog===dogs[1]?critterMat.dog2:critterMat.dog3;},Math.max(force,1)*1000);}
function pounce(){if(!running||ended||pounceCooldown>0)return;pounceTime=.3;pounceCooldown=1.05;velocity.addScaledVector(facing,8.5);sound(270,.11,'sawtooth',.035);makePulse(playerPos.x,playerPos.z,'#ffca76');}
function usePulse(){if(!running||ended||pulseCharges<1)return;pulseCharges=0;makePulse(playerPos.x,playerPos.z);sound(650,.22,'sine',.065);for(const d of dogs){const dx=d.x-playerPos.x,dz=d.z-playerPos.z,dist=Math.hypot(dx,dz);if(dist<5.4){const inv=1/Math.max(dist,.3);const nx=d.x+dx*inv*2.4,nz=d.z+dz*inv*2.4;if(!isBlocked(nx,nz)){d.x=nx;d.z=nz;}knockDog(d,3.2);}}velocity.addScaledVector(facing,3);toast('PURR PULSE! DOGS DISORIENTED');updateHud();}
function damage(message){if(invuln>0)return;health--;invuln=1.65;velocity.add(new THREE.Vector3(playerPos.x<0?2:-2,0,playerPos.z<0?2:-2));sound(130,.23,'square',.045);toast(message);updateHud();if(health<=0)finish(false);}
function finish(win){running=false;ended=true;$('#end-eyebrow').innerHTML=win?'<span></span> DELIVERY COMPLETE':'<span></span> RUN OVER';$('#end-title').innerHTML=win?'NICE<br><em>WORK!</em>':'OH<br><em>NO!</em>';$('#end-copy').textContent=win?'Every fish snack made it home. The whole rooftop crew is purring.':'The floodline got you this time. Take another run and watch the tide.';$('#result-score').textContent=`${fishCount} / 5`;endOverlay.classList.remove('hidden');sound(win?780:180,.35,'triangle',.06);}
function resetGame(){fishCount=0;health=3;pulseCharges=0;playerPos.set(-8.1,0,-7.2);velocity.set(0,0,0);facing.set(0,0,-1);invuln=0;pounceCooldown=0;pounceTime=0;tidePhase=0;highTide=false;lastTideState=false;ended=false;running=true;timer=0;for(const t of treats){t.got=false;t.group.visible=true;}for(const b of bells){b.got=false;b.group.visible=true;}for(let i=0;i<dogs.length;i++){const d=dogs[i];d.x=d.homeX;d.z=d.homeZ;d.stun=0;d.hitCd=0;}player.position.copy(playerPos);startOverlay.classList.add('hidden');endOverlay.classList.add('hidden');updateHud();toast('FIND THE FISH — WATCH THE FLOODLINE');}
function step(dt){
 timer+=dt;pounceCooldown=Math.max(0,pounceCooldown-dt);pounceTime=Math.max(0,pounceTime-dt);invuln=Math.max(0,invuln-dt);if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('#toast').classList.remove('show');}
 updateTide(dt);
 const move=new THREE.Vector3((keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),0,(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0));
 if(move.lengthSq()>0){move.normalize();facing.copy(move);}
 const maxSpeed=pounceTime>0?10:5.2;
 velocity.x+=move.x*24*dt;velocity.z+=move.z*24*dt;
 if(move.lengthSq()===0){velocity.x*=Math.pow(.001,dt);velocity.z*=Math.pow(.001,dt);}
 const speed=Math.hypot(velocity.x,velocity.z);if(speed>maxSpeed){velocity.x*=maxSpeed/speed;velocity.z*=maxSpeed/speed;}
 const nx=playerPos.x+velocity.x*dt,nz=playerPos.z+velocity.z*dt;
 if(!isBlocked(nx,playerPos.z))playerPos.x=nx;else velocity.x*=-.23;
 if(!isBlocked(playerPos.x,nz))playerPos.z=nz;else velocity.z*=-.23;
 // A short hop makes the tackle feel like a pounce, not a dash.
 const hop=pounceTime>0?Math.sin((.3-pounceTime)/.3*Math.PI)*.52:Math.max(0,Math.sin(timer*8)*.04*speed);
 player.position.set(playerPos.x,hop,playerPos.z);
 player.rotation.y=Math.atan2(facing.x,-facing.z);
 if(player.userData.tail)player.userData.tail.rotation.x=Math.sin(timer*8)*.35;
 if(player.userData.body)player.userData.body.scale.y=.84+Math.sin(timer*12)*.025;
 if(invuln>0)player.visible=Math.floor(timer*16)%2===0;else player.visible=true;
 // Snack and bell pickup
 for(const t of treats){if(t.got)continue;t.group.position.y=.5+Math.sin(timer*2+t.phase)*.1;t.group.rotation.y+=dt*.7;if(Math.hypot(playerPos.x-t.x,playerPos.z-t.z)<.83){t.got=true;t.group.visible=false;fishCount++;sound(610+fishCount*55,.12,'sine',.045);toast(`FISH SNACK ${fishCount} / 5`);updateHud();}}
 for(const b of bells){if(b.got)continue;b.group.position.y=.48+Math.sin(timer*2+b.phase)*.08;b.group.rotation.y+=dt*.6;if(Math.hypot(playerPos.x-b.x,playerPos.z-b.z)<.9){b.got=true;b.group.visible=false;pulseCharges=Math.min(1,pulseCharges+1);sound(840,.26,'triangle',.05);toast('BELL CHARGED — PRESS E TO PULSE');updateHud();}}
 // Dog behavior: cautious patrol until close, then chase. Pounce contact stuns.
 for(const d of dogs){d.hitCd=Math.max(0,d.hitCd-dt);if(d.stun>0){d.stun-=dt;d.mesh.position.set(d.x,.03+Math.sin(timer*20)*.08,d.z);d.mesh.rotation.y+=dt*4;continue;}
  const dx=playerPos.x-d.x,dz=playerPos.z-d.z,dist=Math.hypot(dx,dz);
  let vx=0,vz=0;
  if(dist<8){vx=dx/Math.max(dist,.01);vz=dz/Math.max(dist,.01);}else{const targetX=d.homeX+Math.cos(timer*.65+d.phase)*1.6,targetZ=d.homeZ+Math.sin(timer*.8+d.phase)*1.6;const tx=targetX-d.x,tz=targetZ-d.z,td=Math.hypot(tx,tz)||1;vx=tx/td*.48;vz=tz/td*.48;}
  const sp=dist<8?1.7:1.05;const tx=d.x+vx*sp*dt,tz=d.z+vz*sp*dt;if(!isBlocked(tx,d.z)){d.x=tx;}if(!isBlocked(d.x,tz)){d.z=tz;}
  d.mesh.position.set(d.x,Math.sin(timer*8+d.phase)*.035,d.z);d.mesh.rotation.y=Math.atan2(vx,-vz);
  if(dist<.9){if(pounceTime>0){knockDog(d,2.8);const push=1.1;d.x+=vx*push;d.z+=vz*push;sound(300,.09,'triangle',.04);}else if(d.hitCd<=0){damage('A DOCK DOG GOT TOO CLOSE!');d.hitCd=1.7;}}
 }
 // A pounce can tag dogs even when collision timing is tight.
 if(pounceTime>0)for(const d of dogs)if(d.stun<=0&&Math.hypot(playerPos.x-d.x,playerPos.z-d.z)<1.12)knockDog(d,2.8);
 if(fishCount===5&&Math.hypot(playerPos.x+8.1,playerPos.z+7.2)<1.45)finish(true);
 for(let i=pulses.length-1;i>=0;i--){const p=pulses[i];p.age+=dt;p.mesh.scale.setScalar(1+p.age*8);p.mesh.material.opacity=Math.max(0,1-p.age/.55);if(p.age>.55){scene.remove(p.mesh);pulses.splice(i,1);}}
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.035);if(running)step(dt);else{timer+=dt;for(const t of treats)if(!t.got){t.group.position.y=.5+Math.sin(timer*2+t.phase)*.1;t.group.rotation.y+=dt*.35;}for(const b of bells)if(!b.got){b.group.position.y=.48+Math.sin(timer*2+b.phase)*.08;b.group.rotation.y+=dt*.3;}}
 const target=new THREE.Vector3(playerPos.x,0,playerPos.z);const camGoal=target.clone().add(new THREE.Vector3(17,20,22));camera.position.lerp(camGoal,1-Math.pow(.001,dt));camera.lookAt(target.x,0,target.z);
 renderer.render(scene,camera);}
animate();

$('#start-button').addEventListener('click',()=>{resetGame();sound(520,.1);});$('#restart-button').addEventListener('click',()=>{resetGame();sound(520,.1);});
$('#sound-toggle').addEventListener('click',()=>{soundOn=!soundOn;$('#sound-toggle').innerHTML=soundOn?'♫ <span>SOUND ON</span>':'♫ <span>SOUND OFF</span>';if(soundOn)sound(540,.1);});
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(k===' '&&!e.repeat)pounce();if(k==='e'&&!e.repeat)usePulse();if(k==='enter'&&!running&&!ended)resetGame();});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
for(const button of document.querySelectorAll('[data-dir]')){const dir=button.dataset.dir;const k={up:'w',down:'s',left:'a',right:'d'}[dir];button.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);button.setPointerCapture(e.pointerId);});button.addEventListener('pointerup',()=>keys.delete(k));button.addEventListener('pointercancel',()=>keys.delete(k));button.addEventListener('lostpointercapture',()=>keys.delete(k));}
$('#touch-pulse').addEventListener('pointerdown',e=>{e.preventDefault();usePulse();});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
updateHud();
