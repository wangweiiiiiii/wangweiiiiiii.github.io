import * as THREE from 'three';
export class ModelCar {
  root=new THREE.Group(); wheels:THREE.Group[]=[]; frontSteer=new THREE.Group();
  speed=0; pressure=0; yaw=0; steering=0; private wheelRadius=.28;
  constructor(scene:THREE.Scene){
    const paint=new THREE.MeshPhysicalMaterial({color:0x9d5140,roughness:.28,metalness:.18,clearcoat:.8});
    const dark=new THREE.MeshStandardMaterial({color:0x252a29,roughness:.78});
    const glass=new THREE.MeshPhysicalMaterial({color:0x9eafb0,roughness:.16,metalness:.1,transparent:true,opacity:.72});
    const body=new THREE.Mesh(new THREE.BoxGeometry(1.45,.38,2.45),paint);body.position.y=.62;body.castShadow=true;this.root.add(body);
    const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.16,.55,1.16),glass);cabin.position.set(0,1.02,-.12);cabin.castShadow=true;this.root.add(cabin);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(1.12,.08,.88),paint);roof.position.set(0,1.32,-.15);this.root.add(roof);
    const bumper=new THREE.Mesh(new THREE.BoxGeometry(1.52,.13,.16),dark);bumper.position.set(0,.48,1.18);this.root.add(bumper);
    for(const x of [-.48,.48])for(const z of [-.78,.78]){
      const mount=new THREE.Group();mount.position.set(x,.43,z);
      const wheel=new THREE.Group();
      const tire=new THREE.Mesh(new THREE.CylinderGeometry(this.wheelRadius,this.wheelRadius,.18,20),dark);tire.rotation.z=Math.PI/2;tire.castShadow=true;wheel.add(tire);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.115,.115,.19,16),new THREE.MeshStandardMaterial({color:0xc5bda8,metalness:.65,roughness:.3}));hub.rotation.z=Math.PI/2;wheel.add(hub);
      if(z>0){this.frontSteer.add(wheel);this.frontSteer.position.set(0,0,0);mount.add(this.frontSteer);}else mount.add(wheel);
      this.root.add(mount);this.wheels.push(wheel);
    }
    const lightMat=new THREE.MeshStandardMaterial({color:0xffedcf,emissive:0xffd69a,emissiveIntensity:.4});
    for(const x of [-.48,.48]){const l=new THREE.Mesh(new THREE.BoxGeometry(.28,.12,.035),lightMat);l.position.set(x,.68,1.235);this.root.add(l);}
    this.root.position.set(-17,.04,-14);this.yaw=1.95;this.root.rotation.y=this.yaw;scene.add(this.root);
  }
  update(dt:number,throttle:number,steer:number,roadGrip:number){
    this.steering=THREE.MathUtils.damp(this.steering,steer,.13,dt);
    const accel=throttle*9.2;
    this.speed+=accel*dt;
    this.speed*=Math.pow(.986,dt*60);
    if(roadGrip<.3)this.speed*=Math.pow(.90,dt*60);
    this.speed=THREE.MathUtils.clamp(this.speed,-1.2,8.5);
    this.yaw+=this.steering*this.speed*.095*dt;
    this.root.position.x+=Math.sin(this.yaw)*this.speed*dt;
    this.root.position.z+=Math.cos(this.yaw)*this.speed*dt;
    this.root.rotation.y=this.yaw;
    this.root.rotation.z=THREE.MathUtils.damp(this.root.rotation.z,-this.steering*this.speed*.025,.12,dt);
    this.root.position.y=.04+Math.sin(this.speed*.7)*.018;
    this.frontSteer.rotation.y=this.steering*.42;
    for(const w of this.wheels)w.rotation.x-=this.speed*dt/this.wheelRadius;
  }
}
