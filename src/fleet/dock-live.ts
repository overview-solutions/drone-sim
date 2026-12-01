import * as THREE from 'three';
import {localFrame} from '../gis/core.js';
type Sample={id:string;name?:string;coordinates:number[];observedAt?:number;receivedAt:number;stale?:boolean;speed?:number;heightAboveLaunch?:number;altitudeAgl?:number;battery?:number;yaw?:number;mission?:{state?:string;name?:string;waypoint_index?:number;total_waypoints?:number;remaining_time_estimate?:number;remaining_distance_estimate?:number}|null};
export function dockLive(scene:THREE.Scene,host:HTMLElement,origin:number[],focus:(position:THREE.Vector3)=>void){
 const frame=localFrame(origin),group=new THREE.Group();scene.add(group);group.visible=false;
 const material=new THREE.MeshBasicMaterial({color:0x42ffe0,depthTest:false});
 const marker=new THREE.Group(),body=new THREE.Mesh(new THREE.OctahedronGeometry(1.5),material);marker.add(body);
 const arrow=new THREE.Mesh(new THREE.ConeGeometry(1.2,4,3),material);arrow.rotation.x=-Math.PI/2;arrow.position.z=-3;marker.add(arrow);group.add(marker);marker.renderOrder=20;
 const trail=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x42ffe0,transparent:true,opacity:.8,depthTest:false}));trail.renderOrder=19;group.add(trail);
 const panel=document.createElement('section');panel.setAttribute('aria-label','Live Skydio operations');panel.style.cssText='position:absolute;top:80px;left:12px;z-index:15;width:280px;max-width:calc(100% - 24px);padding:12px;border:1px solid #42ddc1;border-radius:9px;background:#082623ed;color:#e5fff8;font-size:13px;box-shadow:0 5px 20px #0005';panel.hidden=true;
 const title=document.createElement('strong'),details=document.createElement('div'),follow=document.createElement('button'),note=document.createElement('small');details.style.cssText='white-space:pre-line;margin:8px 0;line-height:1.5';follow.textContent='◎ Follow live aircraft';note.textContent='Read-only telemetry · no aircraft controls';note.style.cssText='display:block;margin-top:8px;opacity:.7';panel.append(title,details,follow,note);host.append(panel);
 let mode='fleet',stage='operations',dockId='',serial='',sample:Sample|null=null,stream='Waiting for telemetry',following=false,lastSample=0,lastText=0,lastTextValue='';const path:THREE.Vector3[]=[];let target=new THREE.Vector3();
 const valid=()=>sample&&Array.isArray(sample.coordinates)&&sample.coordinates.length===2&&sample.coordinates.every(Number.isFinite);
 const stale=()=>!sample||sample.stale||Date.now()-Math.min(sample.observedAt??sample.receivedAt,sample.receivedAt)>15000;
 function reset(){sample=null;serial='';lastSample=0;path.length=0;trail.geometry.dispose();trail.geometry=new THREE.BufferGeometry();following=false;}
 function context(){panel.hidden=!(mode==='dock'&&stage==='operations');group.visible=!panel.hidden&&!!valid();}
 function receive(event:MessageEvent){if(event.origin!==location.origin||event.source!==window.parent)return;const d=event.data;
  if(d?.type==='flightline:focus-dock'&&dockId!==d.id){dockId=d.id;reset();stream='Waiting for selected dock telemetry';context();}
  if(d?.type==='flightline:workspace-mode'){mode=d.mode;if(mode!=='dock'){reset();group.visible=false;}context();}
  if(d?.type==='flightline:stage'){stage=d.stage;if(stage!=='operations')following=false;context();}
  if(d?.type==='flightline:live-dock'&&d.dockId===dockId){if(serial&&serial!==d.vehicleSerial)reset();serial=d.vehicleSerial??'';stream=d.stream;sample=d.telemetry;context();if(valid()){
   target=new THREE.Vector3(...frame.project(sample!.coordinates,Number.isFinite(sample!.heightAboveLaunch)?sample!.heightAboveLaunch:0));
   if(lastSample===0)marker.position.copy(target);
   if(sample!.receivedAt!==lastSample){lastSample=sample!.receivedAt;if(!stale()){path.push(target.clone());if(path.length>300)path.shift();trail.geometry.dispose();trail.geometry=new THREE.BufferGeometry().setFromPoints(path);}}
   if(Number.isFinite(sample!.yaw))marker.rotation.y=sample!.yaw!-Math.PI/2;
  }}
 }
 follow.onclick=()=>{if(!valid())return;following=!following;follow.textContent=following?'◎ Stop following':'◎ Follow live aircraft';if(following)focus(target);};window.addEventListener('message',receive);
 return {update(camera:THREE.Camera){if(panel.hidden)return;const old=stale();material.color.set(old?0xcfae78:0x42ffe0);if(valid()){marker.position.lerp(target,.18);marker.scale.setScalar(Math.max(2,Math.min(18,camera.position.distanceTo(marker.position)/400)));if(following&&!old)focus(marker.position);}
  if(performance.now()-lastText<500)return;lastText=performance.now();title.textContent=sample?(old?'LAST KNOWN · Skydio':'LIVE · Skydio'):'Skydio · '+stream;
  const m=sample?.mission,ft=(v?:number)=>Number.isFinite(v)?Math.round(v!/.3048)+' ft':'unavailable',seconds=sample?Math.max(0,Math.floor((Date.now()-(sample.observedAt??sample.receivedAt))/1000)):null;
  const state=m?.state?.replaceAll('_',' ').toLowerCase();
  const text=sample?`${sample.name??serial}\nBattery ${Number.isFinite(sample.battery)?Math.round(sample.battery!*100)+'%':'unavailable'} · Speed ${Number.isFinite(sample.speed)?(sample.speed!*2.236936).toFixed(1)+' mph':'unavailable'}\nAbove launch ${ft(sample.heightAboveLaunch)} · AGL ${ft(sample.altitudeAgl)}\n${m?.name??'No mission status supplied'}${state?'\n'+state:''}${Number.isInteger(m?.waypoint_index)&&Number.isFinite(m?.total_waypoints)&&m!.total_waypoints!>0?'\nCompleted waypoint '+(m!.waypoint_index!<0?'none':m!.waypoint_index!+1)+' / '+m!.total_waypoints:''}${Number.isFinite(m?.remaining_time_estimate)?' · '+Math.ceil(m!.remaining_time_estimate!/60)+' min remaining':''}\nUpdated ${seconds}s ago${old?' · position frozen':''}`:`${serial||'No assigned aircraft reported'}\n${stream}\nWaiting for live telemetry; no simulated position shown.`;
  if(text!==lastTextValue){details.textContent=text;lastTextValue=text;}follow.disabled=!valid()||!!old;
 },dispose(){window.removeEventListener('message',receive);group.traverse(o=>{const m=o as THREE.Mesh;m.geometry?.dispose();if(m.material&&!Array.isArray(m.material))m.material.dispose();});scene.remove(group);panel.remove();}};
}
