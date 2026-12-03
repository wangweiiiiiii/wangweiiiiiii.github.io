import * as THREE from 'three';

export class CityWorld {
  scene = new THREE.Scene();
  roads: THREE.CatmullRomCurve3[] = [];
  roadMeshes: THREE.Mesh[] = [];
  sun = new THREE.DirectionalLight(0xffe5c2, 3.0);
  ambient = new THREE.HemisphereLight(0xe8efff, 0x8b806e, 2.0);
  private dusk = false;

  constructor() {
    this.scene.background = new THREE.Color(0xc9d0cf);
    this.scene.fog = new THREE.Fog(0xc9d0cf, 34, 105);
    this.scene.add(this.ambient);
    this.sun.position.set(-22, 34, 18);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536,1536);
    this.sun.shadow.camera.left = -42; this.sun.shadow.camera.right = 42;
    this.sun.shadow.camera.top = 42; this.sun.shadow.camera.bottom = -42;
    this.scene.add(this.sun);
    this.buildGround();
    this.buildRoadNetwork();
    this.buildBlocks();
    this.buildRiverAndBridge();
    this.buildHillAndTunnel();
    this.buildDetails();
    this.buildVehicleInfrastructure();
  }
  private mat(color:number, roughness=0.85) { return new THREE.MeshStandardMaterial({color,roughness}); }
  private addBox(x:number,y:number,z:number,sx:number,sy:number,sz:number,color:number, cast=true) {
    const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),this.mat(color));
    m.position.set(x,y+sy/2,z); m.castShadow=cast; m.receiveShadow=true; this.scene.add(m); return m;
  }
  private buildGround() {
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),this.mat(0xb8b7a7));
    ground.rotation.x=-Math.PI/2; ground.position.y=-.16; ground.receiveShadow=true; this.scene.add(ground);
    const base=new THREE.Mesh(new THREE.BoxGeometry(52,.7,52),this.mat(0x77796e));
    base.position.y=-.52; base.receiveShadow=true; this.scene.add(base);
  }
  private road(points:THREE.Vector3[],width=2.15,color=0x555957) {
    const curve=new THREE.CatmullRomCurve3(points);
    this.roads.push(curve);
    const verts:number[]=[],uv:number[]=[],idx:number[]=[];
    const steps= Math.max(80,points.length*28);
    for(let i=0;i<=steps;i++){
      const t=i/steps,p=curve.getPoint(t),tan=curve.getTangent(t);
      const side=new THREE.Vector3(-tan.z,0,tan.x).normalize();
      for(const s of [-1,1]) { const v=p.clone().addScaledVector(side,s*width/2); v.y+=.035; verts.push(v.x,v.y,v.z); uv.push(i/steps,s===-1?0:1); }
      if(i<steps){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.94,side:THREE.DoubleSide}));
    mesh.receiveShadow=true;mesh.castShadow=true;this.scene.add(mesh);this.roadMeshes.push(mesh);
    // Thin road shoulders make the miniature scale legible.
    const edgeMat=this.mat(0xc6c0ae);
    for(const s of [-1,1]){
      const line=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p,i)=>{const tan=curve.getTangent(i/(points.length-1));return p.clone().add(new THREE.Vector3(-tan.z,0,tan.x).normalize().multiplyScalar(s*(width/2+.09))).add(new THREE.Vector3(0,.025,0));})),120,.045,5,false),edgeMat);
      this.scene.add(line);
    }
    return curve;
  }
  private buildRoadNetwork() {
    this.road([new THREE.Vector3(-20,0,-13),new THREE.Vector3(-13,0,-16),new THREE.Vector3(-4,0,-15),new THREE.Vector3(5,0,-13),new THREE.Vector3(15,0,-14),new THREE.Vector3(21,0,-8),new THREE.Vector3(19,0,3),new THREE.Vector3(15,.45,13),new THREE.Vector3(6,.6,18),new THREE.Vector3(-5,.2,17),new THREE.Vector3(-16,0,13),new THREE.Vector3(-21,0,5),new THREE.Vector3(-20,0,-13)],2.6);
    this.road([new THREE.Vector3(-17,0,-2),new THREE.Vector3(-10,0,-1),new THREE.Vector3(-3,0,0),new THREE.Vector3(5,0,1),new THREE.Vector3(13,0,2),new THREE.Vector3(19,0,4)],2.15);
    this.road([new THREE.Vector3(-3,0,-15),new THREE.Vector3(-2,0,-9),new THREE.Vector3(0,0,-3),new THREE.Vector3(1,0,4),new THREE.Vector3(2,.3,10),new THREE.Vector3(6,.6,18)],2.0);
    this.road([new THREE.Vector3(-20,0,5),new THREE.Vector3(-13,.2,6),new THREE.Vector3(-7,.55,8),new THREE.Vector3(-2,.9,11),new THREE.Vector3(3,1.25,14)],2.0);
    this.road([new THREE.Vector3(7,0,-13),new THREE.Vector3(9,0,-8),new THREE.Vector3(12,0,-4),new THREE.Vector3(15,0,0),new THREE.Vector3(17,0,6)],1.8);
    // Fine-grained street grid: short connectors, curved lanes and neighborhood loops.
    this.road([new THREE.Vector3(-15,0,-16),new THREE.Vector3(-14,0,-10),new THREE.Vector3(-12,0,-5),new THREE.Vector3(-10,0,-1)],1.65);
    this.road([new THREE.Vector3(-5,0,-15),new THREE.Vector3(-7,0,-10),new THREE.Vector3(-8,0,-6),new THREE.Vector3(-7,0,-2)],1.55);
    this.road([new THREE.Vector3(5,0,-13),new THREE.Vector3(4,0,-8),new THREE.Vector3(5,0,-4),new THREE.Vector3(7,0,0)],1.65);
    this.road([new THREE.Vector3(13,0,2),new THREE.Vector3(9,0,5),new THREE.Vector3(5,0,7),new THREE.Vector3(1,.1,8)],1.7);
    this.road([new THREE.Vector3(-16,0,13),new THREE.Vector3(-14,0,9),new THREE.Vector3(-12,0,6),new THREE.Vector3(-10,0,3)],1.55);
    this.road([new THREE.Vector3(-8,.2,12),new THREE.Vector3(-5,.35,9),new THREE.Vector3(-2,.5,7),new THREE.Vector3(1,.65,6)],1.55);
    this.road([new THREE.Vector3(6,.6,18),new THREE.Vector3(9,.45,14),new THREE.Vector3(11,.25,10),new THREE.Vector3(13,0,6)],1.65);
    this.road([new THREE.Vector3(15,0,-14),new THREE.Vector3(18,0,-17),new THREE.Vector3(21,0,-16),new THREE.Vector3(22,0,-11)],1.5);
    this.road([new THREE.Vector3(-20,0,5),new THREE.Vector3(-17,0,1),new THREE.Vector3(-15,0,-3),new THREE.Vector3(-14,0,-8)],1.6);
    this.road([new THREE.Vector3(-2,0,17),new THREE.Vector3(-1,0,13),new THREE.Vector3(0,0,9),new THREE.Vector3(1,0,4)],1.55);
    this.road([new THREE.Vector3(17,0,6),new THREE.Vector3(19,0,9),new THREE.Vector3(18,.1,13),new THREE.Vector3(15,.25,16)],1.5);
  }
  private building(x:number,y:number,z:number,w:number,h:number,d:number,color:number) {
    const body=this.addBox(x,0,z,w,h,d,color);
    const roof=this.addBox(x,h,z,w+.12,.12,d+.12,0xaaa392,false);
    // Window bands on two visible facades.
    const winMat=new THREE.MeshStandardMaterial({color:0x71817f,roughness:.35,metalness:.12});
    for(let y=1.05;y<h-.25;y+=1.15){
      for(let xx=-w/2+.45;xx<w/2-.25;xx+=.85){
        const win=new THREE.Mesh(new THREE.BoxGeometry(.42,.48,.035),winMat);win.position.set(x+xx,y,z+d/2+.022);this.scene.add(win);
        const win2=win.clone();win2.position.set(x+w/2+.022,y,z+xx*d/w);win2.rotation.y=Math.PI/2;this.scene.add(win2);
      }
    }
    return body;
  }
  private buildBlocks() {
    // Central civic square and varied urban blocks.
    this.addBox(-7,0,-7,7,.16,5,0xc9c1ae,false);
    this.building(-7,0,-7,2.7,5.2,2.5,0xb5aa96);
    this.building(-12,0,-8,2.5,3.4,2.6,0xd0c6b4);
    this.building(-5,0,-11,2.4,2.7,2.6,0x9caaa4);
    this.building(9,0,-8,3.4,7.8,3.1,0xb2a994);
    this.building(14,0,-9,2.5,4.2,2.4,0xd1c5ae);
    this.building(9,0,8,3.3,4.5,3.0,0x9daaa2);
    this.building(14,0,11,2.5,3.1,2.4,0xc8b99f);
    this.building(-13,0,9,3.2,3.8,3.0,0xc6b49e);
    this.building(-8,0,12,2.7,2.6,2.5,0xb3b6a8);
    this.building(-15,0,-15,3.2,2.4,2.8,0xc5bca9);
    this.building(16,0,-16,3.2,2.9,2.8,0xa7b0a8);
    // Residential row houses.
    for(let i=0;i<4;i++){const x=-17+i*2.35;this.building(x,0,16,1.65,1.8+(i%2)*.5,2.0,[0xcbbda9,0xaab6b0,0xd2c8b6,0xb8aa98][i]);}
    // Industrial sheds, tanks and pipes.
    this.addBox(17,0,17,5,2.5,4,0x8e9188);
    const tank=new THREE.Mesh(new THREE.CylinderGeometry(.85,.85,2.8,24),this.mat(0x9ca29d));tank.position.set(12,1.4,18);tank.castShadow=true;this.scene.add(tank);
    const pipe=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(10,1,16),new THREE.Vector3(10,3,16),new THREE.Vector3(13,3,16),new THREE.Vector3(13,1,16)]),32,.12,8,false),this.mat(0x747c79));this.scene.add(pipe);
  }
  private buildRiverAndBridge() {
    const water=new THREE.Mesh(new THREE.PlaneGeometry(8,42),new THREE.MeshPhysicalMaterial({color:0x789a9c,roughness:.22,metalness:.18,clearcoat:.8}));
    water.rotation.x=-Math.PI/2;water.position.set(-1,.02,-1);this.scene.add(water);
    // banks
    this.addBox(-5,-.03,-1,.5,.2,42,0x9b9d89,false);this.addBox(3.1,-.03,-1,.5,.2,42,0x9b9d89,false);
    // bridge deck across the water; road section raised above the river.
    const deck=this.addBox(-1,.55,-1,10,.38,3.5,0xaaa99d);
    for(let z of [-2.25,.25]){const rail=this.addBox(-1,1.0,z,10,.5,.12,0x777f79,false);}
    for(let x of [-4,2]){const pier=new THREE.Mesh(new THREE.BoxGeometry(.5,1.5,.55),this.mat(0x85877e));pier.position.set(x,-.15,-1);this.scene.add(pier);}
    this.road([new THREE.Vector3(-6,.75,-2.1),new THREE.Vector3(-3,.75,-2),new THREE.Vector3(0,.75,-1.8),new THREE.Vector3(4,.75,-1.5)],2.1,0x666966);
  }
  private buildHillAndTunnel() {
    const hill=new THREE.Mesh(new THREE.SphereGeometry(9,32,18,0,Math.PI*2,0,Math.PI/2),this.mat(0x9b9e87));
    hill.scale.set(1.2,.7,1);hill.position.set(-15,0,-1);hill.receiveShadow=true;this.scene.add(hill);
    // Tunnel portal and dark mouth.
    const portal=this.addBox(-18,0,-1,3.8,2.7,1.1,0x77796f);
    const hole=new THREE.Mesh(new THREE.BoxGeometry(1.65,1.9,.08),new THREE.MeshBasicMaterial({color:0x242b2a}));hole.position.set(-18,1.0,-.42);this.scene.add(hole);
    this.road([new THREE.Vector3(-21,0,2),new THREE.Vector3(-20,.2,0),new THREE.Vector3(-18,.45,-2),new THREE.Vector3(-15,.65,-4),new THREE.Vector3(-12,.35,-5)],1.9);
  }
  private buildDetails() {
    // Repeated trees instanced for low draw-call count.
    const trunkGeo=new THREE.CylinderGeometry(.09,.13,.85,7), crownGeo=new THREE.IcosahedronGeometry(.58,1);
    const trunkMat=this.mat(0x77644d), crownMat=this.mat(0x71836e);
    const positions:[number,number][]=[[-18,-9],[-16,-6],[-18,10],[-12,14],[-5,15],[8,15],[18,13],[19,-11],[12,-18],[-12,-17],[5,-18]];
    const trunks=new THREE.InstancedMesh(trunkGeo,trunkMat,positions.length),crowns=new THREE.InstancedMesh(crownGeo,crownMat,positions.length);
    positions.forEach(([x,z],i)=>{const a=new THREE.Object3D();a.position.set(x,.43,z);a.updateMatrix();trunks.setMatrixAt(i,a.matrix);const b=new THREE.Object3D();b.position.set(x,1.25,z);b.scale.set(1,1.1,1);b.updateMatrix();crowns.setMatrixAt(i,b.matrix);});
    trunks.castShadow=true;crowns.castShadow=true;this.scene.add(trunks,crowns);
    // street lamps
    for(const [x,z] of [[-9,-3],[5,-6],[13,5],[-12,5],[4,13]] as [number,number][]){
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,2.1,7),this.mat(0x5d625d));pole.position.set(x,1.05,z);this.scene.add(pole);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(.48,.05,.05),this.mat(0x5d625d));arm.position.set(x+.2,2.08,z);this.scene.add(arm);
      const bulb=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),new THREE.MeshStandardMaterial({color:0xffe4ae,emissive:0xffbd68,emissiveIntensity:0}));bulb.position.set(x+.4,2.02,z);this.scene.add(bulb);(bulb as any).userData.lamp=true;
    }
    // benches and traffic islands
    for(const [x,z] of [[-8,-4],[8,5],[-12,11]] as [number,number][]){this.addBox(x,0,z,.9,.12,.32,0x9a8064,false);this.addBox(x,0,z-.12,.9,.38,.08,0x9a8064,false);}
  }
  private buildVehicleInfrastructure() {
    // Dashed center markings on principal streets.
    const lineMat=new THREE.MeshStandardMaterial({color:0xe6dfc8,roughness:1});
    for(const curve of this.roads.slice(0,3)){
      for(let t=.025;t<.98;t+=.055){const p=curve.getPoint(t),tan=curve.getTangent(t);const dash=new THREE.Mesh(new THREE.BoxGeometry(.08,.025,.48),lineMat);dash.position.set(p.x,.08,p.z);dash.rotation.y=-Math.atan2(tan.z,tan.x);this.scene.add(dash);}
    }
  }
  setDusk(value:boolean) {
    this.dusk=value;
    const bg=value?0x424d52:0xc9d0cf;this.scene.background=new THREE.Color(bg);(this.scene.fog as THREE.Fog).color.setHex(bg);
    this.ambient.intensity=value?0.75:2.0;this.sun.intensity=value?0.7:3.0;this.sun.color.setHex(value?0xffbd83:0xffe5c2);
    this.scene.traverse(o=>{if((o as any).userData.lamp){const m=(o as THREE.Mesh).material as THREE.MeshStandardMaterial;m.emissiveIntensity=value?1.8:0;}});
  }
}
