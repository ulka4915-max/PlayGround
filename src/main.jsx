import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import './style.css';

function App() {
  const mount = useRef(null);
  const [started, setStarted] = useState(false);
  const [hud, setHud] = useState({ shards: 0, health: 100, quest: 'Find the 5 Skyshards', objective: 'Reach the Ancient Shrine', level: 3, time: 'Dawn', enemies: 0 });
  const gameRef = useRef({});

  useEffect(() => {
    if (!mount.current) return;
    const el = mount.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x88b9c9);
    scene.fog = new THREE.FogExp2(0x88b9c9, 0.011);
    const camera = new THREE.PerspectiveCamera(48, el.clientWidth/el.clientHeight, 0.1, 500);
    camera.position.set(0, 9, 15);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xd9f4ff, 0x5a7652, 2.5); scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe7c2, 3.2); sun.position.set(-25,35,-15); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;scene.add(sun);

    // Terrain
    const groundGeo = new THREE.CircleGeometry(75, 64); groundGeo.rotateX(-Math.PI/2);
    const pos=groundGeo.attributes.position;
    for(let i=0;i<pos.count;i++){ const x=pos.getX(i), z=pos.getZ(i); pos.setY(i, Math.sin(x*.12)*.7+Math.cos(z*.1)*.8 + Math.max(0, (Math.sqrt(x*x+z*z)-38)*.08)); }
    groundGeo.computeVertexNormals();
    const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({color:0x6f9a68,roughness:.95})); ground.receiveShadow=true; scene.add(ground);

    // Lakes and river
    const lakeGeo=new THREE.CircleGeometry(9,32);lakeGeo.rotateX(-Math.PI/2);
    const lake=new THREE.Mesh(lakeGeo,new THREE.MeshStandardMaterial({color:0x55aabb,roughness:.18,metalness:.15,transparent:true,opacity:.9})); lake.position.set(-20,-.05,-12);scene.add(lake);

    // Mountains
    for(let i=0;i<18;i++){
      const a=i/18*Math.PI*2, dist=58+(i%3)*5;
      const h=12+(i%4)*5, r=8+(i%3)*3;
      const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),new THREE.MeshStandardMaterial({color:i%3===0?0x718b83:0x839a8d,roughness:1}));
      m.position.set(Math.cos(a)*dist,h*.38,Math.sin(a)*dist); m.rotation.y=a; scene.add(m);
      if(i%2===0){const cap=new THREE.Mesh(new THREE.ConeGeometry(r*.43,h*.28,7),new THREE.MeshStandardMaterial({color:0xe6eee9}));cap.position.copy(m.position);cap.position.y+=h*.36;scene.add(cap)}
    }

    function tree(x,z,s=1){
      const group=new THREE.Group();
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22*s,.35*s,2.4*s,7),new THREE.MeshStandardMaterial({color:0x79533a}));trunk.position.y=1.2*s;trunk.castShadow=true;group.add(trunk);
      for(let i=0;i<3;i++){const cone=new THREE.Mesh(new THREE.ConeGeometry((1.7-i*.35)*s,(2.2)*s,8),new THREE.MeshStandardMaterial({color:i===0?0x2d6448:0x3d7a50}));cone.position.y=(2.2+i*1.15)*s;cone.castShadow=true;group.add(cone)}
      group.position.set(x,0,z);scene.add(group);
    }
    [[-8,-8],[7,-13],[13,-5],[18,8],[-15,10],[-28,8],[24,-15],[29,3],[31,18],[-32,-15],[-35,18],[9,25],[-5,30],[20,28],[-20,-28]].forEach((p,i)=>tree(p[0],p[1],.8+(i%3)*.18));

    // Ruins / shrine
    const shrine=new THREE.Group();
    for(let i=0;i<6;i++){const stone=new THREE.Mesh(new THREE.BoxGeometry(1.5,.8,1.5),new THREE.MeshStandardMaterial({color:0x8d9a91,roughness:.9}));const a=i/6*Math.PI*2;stone.position.set(Math.cos(a)*4,0.4,Math.sin(a)*4);stone.castShadow=true;stone.rotation.y=a;shrine.add(stone)}
    const altar=new THREE.Mesh(new THREE.BoxGeometry(3,1.2,3),new THREE.MeshStandardMaterial({color:0xa2aaa1,roughness:.8}));altar.position.y=.6;altar.castShadow=true;shrine.add(altar);
    const archMat=new THREE.MeshStandardMaterial({color:0x929f96,roughness:.85});
    [-2.4,2.4].forEach(x=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.8,5,.8),archMat);p.position.set(x,2.5,0);p.castShadow=true;shrine.add(p)});
    const lintel=new THREE.Mesh(new THREE.BoxGeometry(5.7,.8,.8),archMat);lintel.position.y=5;lintel.castShadow=true;shrine.add(lintel);
    const crystalCore=new THREE.Mesh(new THREE.OctahedronGeometry(1.15),new THREE.MeshStandardMaterial({color:0x9ef2ff,emissive:0x42c9df,emissiveIntensity:2,roughness:.15,metalness:.2}));crystalCore.position.y=3.3;crystalCore.name='core';shrine.add(crystalCore);shrine.position.set(0,0,-34);scene.add(shrine);

    // Character
    const hero=new THREE.Group();
    const body=new THREE.Mesh(new THREE.CapsuleGeometry(.55,1.2,5,10),new THREE.MeshStandardMaterial({color:0x315d78,roughness:.7}));body.position.y=1.55;body.castShadow=true;hero.add(body);
    const cloak=new THREE.Mesh(new THREE.ConeGeometry(.82,1.65,8),new THREE.MeshStandardMaterial({color:0x6c8e70,side:THREE.DoubleSide}));cloak.position.set(0,1.35,.25);cloak.rotation.x=.12;cloak.castShadow=true;hero.add(cloak);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.48,16,12),new THREE.MeshStandardMaterial({color:0xe1af86,roughness:.8}));head.position.y=2.65;head.castShadow=true;hero.add(head);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.5,12,8,0,Math.PI*2,0,Math.PI*.55),new THREE.MeshStandardMaterial({color:0x4a3428}));hair.position.y=2.85;hero.add(hair);
    const sword=new THREE.Group();const blade=new THREE.Mesh(new THREE.BoxGeometry(.08,1.25,.25),new THREE.MeshStandardMaterial({color:0xe4edf0,metalness:.8,roughness:.2}));blade.position.y=.55;sword.add(blade);const guard=new THREE.Mesh(new THREE.BoxGeometry(.65,.08,.12),new THREE.MeshStandardMaterial({color:0xc5a85a,metalness:.7}));sword.add(guard);sword.position.set(.85,1.4,.15);sword.rotation.z=-.35;hero.add(sword);hero.position.set(0,0,18);scene.add(hero);

    const shards=[];
    [[-10,8],[14,-5],[23,15],[-25,-8],[7,-27]].forEach((p,i)=>{const g=new THREE.Group();const c=new THREE.Mesh(new THREE.OctahedronGeometry(.55),new THREE.MeshStandardMaterial({color:0x76dcf3,emissive:0x16a7cc,emissiveIntensity:1.6,metalness:.3,roughness:.15}));g.add(c);const ring=new THREE.Mesh(new THREE.TorusGeometry(.9,.035,8,24),new THREE.MeshStandardMaterial({color:0xb9f7ff,emissive:0x72ddea,emissiveIntensity:1}));ring.rotation.x=Math.PI/2;g.add(ring);g.position.set(p[0],1.1,p[1]);g.userData.collected=false;scene.add(g);shards.push(g)});

    const enemies=[];
    [[-10,-8],[15,8],[25,-14],[-20,18]].forEach((p,i)=>{const g=new THREE.Group();const body=new THREE.Mesh(new THREE.DodecahedronGeometry(.8),new THREE.MeshStandardMaterial({color:0x5b4b65,roughness:.7}));body.position.y=1;body.castShadow=true;g.add(body);const eye=new THREE.Mesh(new THREE.SphereGeometry(.12),new THREE.MeshBasicMaterial({color:0xff7766}));eye.position.set(.3,1.15,.7);g.add(eye);g.position.set(p[0],0,p[1]);g.userData={health:2,phase:i};scene.add(g);enemies.push(g)});

    const keys={}; let attackCooldown=0, health=100, shardCount=0, won=false;
    const down=e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventEvent?.()};
    const up=e=>{keys[e.code]=false}; window.addEventListener('keydown',down);window.addEventListener('keyup',up);

    // Touch controls
    const touchDir={x:0,y:0};let attackTouch=false;
    gameRef.current={setTouch:(x,y)=>{touchDir.x=x;touchDir.y=y},attack:()=>attackTouch=true};

    let camYaw=0, frame=0,last=performance.now();
    function attack(){if(attackCooldown>0)return; attackCooldown=.55; sword.rotation.z=-1.5; let nearest=null,dist=99; enemies.forEach(en=>{if(!en.userData.dead){const d=hero.position.distanceTo(en.position);if(d<dist&&d<3.2){nearest=en;dist=d}}});if(nearest){nearest.userData.health--; if(nearest.userData.health<=0){nearest.userData.dead=true;scene.remove(nearest)}} }

    function animate(now){
      requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;frame+=dt;
      if(started){
        let dx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touchDir.x;
        let dz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+touchDir.y;
        const len=Math.hypot(dx,dz);if(len>0){dx/=Math.max(1,len);dz/=Math.max(1,len);hero.position.x+=dx*5.5*dt;hero.position.z+=dz*5.5*dt;hero.position.x=Math.max(-38,Math.min(38,hero.position.x));hero.position.z=Math.max(-38,Math.min(38,hero.position.z));hero.rotation.y=Math.atan2(dx,dz);}
        if(keys.Space||attackTouch){attack();attackTouch=false}
        attackCooldown-=dt;if(attackCooldown<.35)sword.rotation.z+=(-.35-sword.rotation.z)*Math.min(1,dt*12);
        shards.forEach(s=>{if(!s.userData.collected){s.rotation.y+=dt; s.position.y=1.1+Math.sin(frame*2+s.position.x)*.18; if(hero.position.distanceTo(s.position)<1.3){s.userData.collected=true;scene.remove(s);shardCount++;}}});
        enemies.forEach((en,i)=>{if(!en.userData.dead){en.position.y=Math.sin(frame*2+en.userData.phase)*.08;const d=hero.position.distanceTo(en.position);if(d<7){en.lookAt(hero.position);const dir=hero.position.clone().sub(en.position).normalize();en.position.addScaledVector(dir,dt*.9);if(d<1.3&&frame%1<dt){health=Math.max(0,health-10)}}}});
        if(hero.position.distanceTo(shrine.position)<3.5&&shardCount===5&&!won){won=true;health=Math.min(100,health+100)}
        if(hero.position.distanceTo(shrine.position)<4.5&&shardCount===5)crystalCore.scale.setScalar(1+Math.sin(frame*5)*.15);
        setHud(h=>({shards:shardCount,health,quest:won?'Journey Complete':'Find the 5 Skyshards',objective:won?'The sky is restored':'Reach the Ancient Shrine',level:3,time:won?'Sunrise':'Dawn',enemies:enemies.filter(e=>!e.userData.dead).length}));
      }
      const target=hero.position.clone();const desired=new THREE.Vector3(target.x+Math.sin(camYaw)*12,target.y+8,target.z+12);camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target.x,target.y+1.5,target.z);
      crystalCore.rotation.y+=dt*.8;crystalCore.rotation.x+=dt*.35;
      renderer.render(scene,camera);
    }
    requestAnimationFrame(animate);

    const resize=()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)};window.addEventListener('resize',resize);
    return()=>{window.removeEventListener('resize',resize);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);el.removeChild(renderer.domElement);renderer.dispose()};
  }, [started]);

  const start=()=>setStarted(true);
  return <><div className="game" ref={mount}/>
    {!started&&<div className="start"><div className="mist"></div><div className="title"><div className="kicker">THE WHISPERING VALLEY</div><h1>Wilds of<br/><em>Aether</em></h1><p>Five Skyshards are scattered across the ancient valley.<br/>Find them. Wake the shrine. Restore the dawn.</p><button onClick={start}>BEGIN JOURNEY <span>→</span></button></div></div>}
    <div className="hud"><div className="brand"><span>W</span><div><b>WILDs</b><small>OF AETHER</small></div></div><div className="location"><small>{hud.time}</small><b>THE WHISPERING VALLEY</b></div></div>
    <div className="left-panel"><div className="portrait"><div className="face">♙</div><div><small>LVL {hud.level}</small><b>ELARA</b></div></div><div className="health"><span style={{width:`${hud.health}%`}}></span></div></div>
    <div className="quest"><div className="quest-top"><span>◆ MAIN QUEST</span><small>{hud.shards}/5</small></div><h3>{hud.quest}</h3><p>{hud.objective}</p><div className="shards">{[0,1,2,3,4].map(i=><i key={i} className={i<hud.shards?'on':''}></i>)}</div></div>
    <div className="actions"><button className="action" onPointerDown={()=>gameRef.current.attack?.()}><span>⚔</span><small>ATTACK</small></button></div>
    <div className="joystick" onPointerMove={e=>{if(e.buttons){const r=e.currentTarget.getBoundingClientRect();gameRef.current.setTouch?.((e.clientX-r.left-r.width/2)/(r.width/2),(e.clientY-r.top-r.height/2)/(r.height/2))}}} onPointerUp={()=>gameRef.current.setTouch?.(0,0)} onPointerLeave={()=>gameRef.current.setTouch?.(0,0)}><div>◆</div></div>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
