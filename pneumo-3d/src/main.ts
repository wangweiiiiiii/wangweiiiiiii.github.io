import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CityWorld } from './world';
import { ModelCar, VEHICLES, type VehicleKind } from './vehicle';
import { ToyAudio } from './audio';
import './style.css';

const canvas=document.querySelector<HTMLCanvasElement>('#world')!;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
const world=new CityWorld();
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,180);camera.position.set(-24,19,25);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.065;controls.minDistance=8;controls.maxDistance=65;controls.maxPolarAngle=Math.PI*.48;controls.target.set(0,0,0);
const car=new ModelCar(world.scene),audio=new ToyAudio();
const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const intro=$('intro'),start=$('start'),pump=$('pump'),pressureText=$('pressure'),speedText=$('speed'),fill=$('gauge-fill'),gaugeValue=$('gauge-value'),hint=$('pump-hint'),status=$('status'),toast=$('toast');
let running=false,charging=false,pressure=0,steer=0,throttle=0,mode=0,dusk=false,follow=true,last=performance.now(),toastTimer=0;\nconst vehiclePicker=$('vehicle-picker');\nvehiclePicker.innerHTML=VEHICLES.map(v=>'<button data-kind="'+v.id+'" class="vehicle-chip '+(v.id==='car'?'active':'')+'">'+v.short+'</button>').join('');\nvehiclePicker.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-kind]');if(!b)return;const kind=b.dataset.kind as VehicleKind;car.setKind(kind);vehiclePicker.querySelectorAll('.vehicle-chip').forEach(x=>x.classList.toggle('active',x===b));pressure=0;throttle=0;notify(VEHICLES.find(v=>v.id===kind)!.label+' 已就位');});
function notify(s:string){toast.textContent=s;toast.classList.add('show');window.clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>toast.classList.remove('show'),1500);}
function chargeStart(e:Event){e.preventDefault();if(!running)return;charging=true;audio.unlock();hint.textContent='正在压缩空气';status.textContent='CHARGING';}
function chargeEnd(e:Event){if(!charging)return;e.preventDefault();charging=false;audio.release();hint.textContent='气压释放 · 惯性滑行';status.textContent='PROPULSION';}
pump.addEventListener('pointerdown',chargeStart);window.addEventListener('pointerup',chargeEnd);pump.addEventListener('pointercancel',chargeEnd);
start.addEventListener('click',()=>{running=true;intro.classList.add('hidden');audio.unlock();notify('按住气泵，为小车储存动力');});
$('sound').addEventListener('click',()=>{const on=audio.toggle();$('sound').textContent=on?'SOUND ON':'SOUND OFF';});
$('light').addEventListener('click',()=>{dusk=!dusk;world.setDusk(dusk);$('light').textContent=dusk?'DAYLIGHT':'DUSK';});
$('camera').addEventListener('click',()=>{mode=(mode+1)%3;follow=mode===0;controls.enabled=!follow;$('camera').textContent=['FOLLOW','ORBIT','CITY'][mode];if(mode===2){controls.target.set(0,0,0);camera.position.set(0,48,36);}else if(mode===0){notify('微距跟随视角');}else notify('自由环绕视角');});
window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!charging)chargeStart(e);}if(['ArrowLeft','KeyA'].includes(e.code))steer=-1;if(['ArrowRight','KeyD'].includes(e.code))steer=1;});
window.addEventListener('keyup',e=>{if(e.code==='Space')chargeEnd(e);if(['ArrowLeft','KeyA','ArrowRight','KeyD'].includes(e.code))steer=0;});
let pointerX:number|null=null, pumpSoundClock=0;
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')pointerX=e.clientX;});
canvas.addEventListener('pointermove',e=>{if(pointerX!==null&&e.pointerType==='touch'&&mode===0){steer=THREE.MathUtils.clamp((e.clientX-pointerX)/65,-1,1);}});
canvas.addEventListener('pointerup',()=>{pointerX=null;steer=0;});
function nearestRoadDistance(p:THREE.Vector3){let best=100;for(const curve of world.roads){for(let i=0;i<=45;i++){const q=curve.getPoint(i/45);best=Math.min(best,p.distanceTo(new THREE.Vector3(q.x,0,q.z)));}}return best;}
function frame(now:number){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;
  if(running){
    if(charging){pressure=Math.min(100,pressure+dt*31);pumpSoundClock+=dt;if(pumpSoundClock>.14){audio.pump();pumpSoundClock=0;}}else{pumpSoundClock=0;pressure=Math.max(0,pressure-dt*(car.speed>0.1?5.5:1.4));}
    throttle=charging?Math.min(1,pressure/100):Math.min(.82,pressure/100);
    const dist=nearestRoadDistance(car.root.position),grip=dist<1.7?1:dist<2.6?.45:0;
    car.update(dt,throttle,steer,grip);
    if(car.speed>0.5&&Math.random()<.09)audio.rolling(car.speed);
    if(follow){const offset=new THREE.Vector3(-Math.sin(car.yaw)*7,3.7,-Math.cos(car.yaw)*7);const desired=car.root.position.clone().add(offset);camera.position.lerp(desired,1-Math.pow(.001,dt));controls.target.lerp(car.root.position.clone().add(new THREE.Vector3(0,.6,0)),1-Math.pow(.001,dt));}
    pressureText.textContent=(pressure/10).toFixed(1);speedText.textContent=String(Math.round(car.speed*9));fill.style.height=pressure+'%';gaugeValue.textContent=Math.round(pressure)+'%';
    if(dist>2.6)status.textContent='OFF ROAD';else if(!charging&&pressure<2)status.textContent='COASTING';
  }
  controls.update();renderer.render(world.scene,camera);
}
requestAnimationFrame(frame);
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));}
window.addEventListener('resize',resize);window.addEventListener('orientationchange',()=>setTimeout(resize,250));document.addEventListener('visibilitychange',()=>{if(document.hidden)last=performance.now();});
