import * as THREE from 'three';
import {geodesicCircle} from '../gis/core.js';
import {hurricaneState,hurricaneTrack} from './hurricane-scenario';
export function hurricaneScenario(scene:THREE.Scene,project:(p:number[])=>THREE.Vector3,focus:(p:THREE.Vector3[])=>void){
 const group=new THREE.Group();scene.add(group);let selected=false,review=window.parent===window,step=0,mode='compare';
 let output:HTMLElement|undefined,slider:HTMLInputElement|undefined;
 function clear(){for(const child of [...group.children]){const mesh=child as THREE.Mesh;mesh.geometry?.dispose();(mesh.material as THREE.Material)?.dispose();}group.clear();}
 function line(coords:number[][],color:number,dashed=false){if(coords.length<2)return;const points=coords.map(p=>project(p).setY(45));const material=dashed?new THREE.LineDashedMaterial({color,dashSize:12000,gapSize:7000,depthTest:false,depthWrite:false}):new THREE.LineBasicMaterial({color,depthTest:false,depthWrite:false});const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),material);if(dashed)l.computeLineDistances();l.renderOrder=15;group.add(l);}
 function render(){
  clear();const state=hurricaneState(step);group.visible=selected&&review;
  if(mode!=='forecast')line(state.observed,0x6ce6ca);
  if(mode!=='recorded'){
   line(state.forecast,0xffc76a,true);
   // Illustrative widening corridor, not an NHC probability cone or wind footprint.
   const left=state.forecast.map((p,i)=>[p[0]-(.10+i*.055),p[1]]),right=state.forecast.map((p,i)=>[p[0]+(.10+i*.055),p[1]]).reverse();
   line([...left,...right,left[0]],0xbba16c,true);
  }
  line(geodesicCircle(state.current,22000),0xffffff);line([[state.current[0]-.15,state.current[1]],[state.current[0]+.15,state.current[1]]],0xffffff);
  if(output)output.textContent=`T+${state.hours} h · ${state.phase} · ${state.windMph} mph assumed sustained wind · advisory ${state.index+1}/17`;
  if(slider)slider.value=String(state.index);
 }
 return {open(panel:HTMLElement){
  selected=true;step=0;mode='compare';
  const box=document.createElement('section');box.className='hurricane-controls';box.innerHTML='<p><strong>HYPOTHETICAL EXERCISE · no live weather</strong></p><p>Teal solid: simulated recorded path through selected time. Gold dashed: illustrative forecast issued at that time. Pale outline: assumed widening corridor, not an official probability cone or damage boundary.</p>';
  const label=document.createElement('label');label.textContent='Storm view ';const select=document.createElement('select');select.setAttribute('aria-label','Hurricane progression view');for(const [value,text]of [['compare','Forecast + recorded'],['forecast','Forecast advisory'],['recorded','Recorded replay']]){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}select.onchange=()=>{mode=select.value;render();};label.append(select);box.append(label);
  const progress=document.createElement('label');progress.textContent='Storm progression ';slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='16';slider.step='1';slider.value='0';slider.setAttribute('aria-label','Hurricane progression in six-hour steps');slider.oninput=()=>{step=Number(slider!.value);render();};progress.append(slider);box.append(progress);
  const nav=document.createElement('div');for(const [name,delta]of [['Previous advisory',-1],['Next advisory',1]] as const){const b=document.createElement('button');b.textContent=name;b.onclick=()=>{step=Math.max(0,Math.min(16,step+delta));render();};nav.append(b);}const fit=document.createElement('button');fit.textContent='Fit storm path';fit.onclick=()=>focus(hurricaneTrack.map(project));nav.append(fit);box.append(nav);
  output=document.createElement('p');output.setAttribute('aria-live','polite');box.append(output);panel.append(box);render();focus(hurricaneTrack.map(project));
 },close(){selected=false;group.visible=false;clear();},setReview(value:boolean){review=value;group.visible=selected&&review;},dispose(){clear();group.removeFromParent();}};
}
