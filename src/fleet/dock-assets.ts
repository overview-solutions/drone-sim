import {mergedCorridorPolygons,segmentDistance} from './circuit-corridors';
import * as THREE from 'three';
import {modeledStructure,sagCurve,type Support,type V3,type ModelEdge,type StructureFamily} from './dock-structure-model';
import {localFrame} from '../gis/core.js';
type Circuit={id:string;name:string;source:string;voltage:number;lengthM:number;segments:number[][][];supports:Support[];status:string;geometryStatus:string;modeledHeightM:number};
type DockInventory={id:string;name:string;coordinates:number[];circuits:Circuit[];coverage:string};
export function dockAssets(scene:THREE.Scene,host:HTMLElement,origin:number[],focus:(points:THREE.Vector3[])=>void){
 const frame=localFrame(origin),group=new THREE.Group(),corridors=new THREE.Group();group.add(corridors);scene.add(group);let camera:THREE.Camera|undefined;let manifest:{missions:{circuitId:string;name:string;file?:string;preview?:string;photos?:number;summary?:string}[]}|undefined;let data:DockInventory[]=[],selected:string|undefined,current:Circuit|undefined,disposed=false;let mode='fleet',stage='operations';
 const ui=document.createElement('div');ui.className='dock-circuit-tools';ui.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:7px;padding:8px 0;font-size:11px';ui.hidden=true;
 const title=document.createElement('span');title.textContent='Circuit drafts';const select=document.createElement('select');select.setAttribute('aria-label','Dock circuit drafts — review required');select.style.width='auto';select.style.maxWidth='260px';const fit=document.createElement('button');fit.textContent='Fit circuit';const exportButton=document.createElement('button');exportButton.textContent='Export 3D GeoJSON';const status=document.createElement('small');status.style.cssText='display:block;width:100%;color:#b1c6c1';const previewMission=document.createElement('button');previewMission.textContent='Preview mission draft';const downloadMission=document.createElement('a');downloadMission.textContent='Download mission';const bundle=document.createElement('a');bundle.textContent='All Ohio drafts (.zip)';bundle.href='/flightline-fixed/gis/ohio-dock-mission-drafts.zip';bundle.download='ohio-dock-mission-drafts.zip';ui.append(title,select,fit,previewMission,downloadMission,bundle,exportButton,status);host.append(ui);
 const missionSelection:string[]=[];
 const addCircuit=document.createElement('button'),planSelected=document.createElement('button'),selectionMenu=document.createElement('details'),selectionSummary=document.createElement('summary'),selectionBody=document.createElement('div');
 addCircuit.textContent='Add circuit to mission';planSelected.textContent='Plan selected (0)';planSelected.disabled=true;selectionSummary.textContent='Mission circuits (0)';selectionMenu.style.position='relative';selectionBody.style.cssText='position:absolute;bottom:32px;left:0;width:360px;max-height:300px;overflow:auto;padding:12px;background:#102c29;border:1px solid #7adaca;border-radius:8px;z-index:30';selectionMenu.append(selectionSummary,selectionBody);ui.insertBefore(addCircuit,previewMission);ui.insertBefore(planSelected,previewMission);ui.append(selectionMenu);
 function selectionControls(){
  const dock=data.find(d=>d.id===selected);addCircuit.disabled=!current;addCircuit.textContent=current&&missionSelection.includes(current.id)?'Remove circuit from mission':'Add circuit to mission';planSelected.textContent='Plan selected ('+missionSelection.length+')';planSelected.disabled=!missionSelection.length;selectionSummary.textContent='Mission circuits ('+missionSelection.length+')';selectionBody.replaceChildren();
  const note=document.createElement('p');note.textContent='Outbound order below; split-return captures run in reverse. Transfers climb to at least dock/crossing height; terrain, clearance and battery endurance require review.';selectionBody.append(note);
  missionSelection.forEach((id,index)=>{const row=document.createElement('div'),label=document.createElement('span');label.textContent=(index+1)+'. '+(dock?.circuits.find(c=>c.id===id)?.name??id);row.append(label);for(const [text,delta]of [['↑',-1],['↓',1],['Remove',0]] as const){const button=document.createElement('button');button.textContent=text;button.setAttribute('aria-label',text+' mission circuit '+(index+1));button.disabled=delta!==0&&(index+delta<0||index+delta>=missionSelection.length);button.onclick=()=>{if(delta===0)missionSelection.splice(index,1);else [missionSelection[index],missionSelection[index+delta]]=[missionSelection[index+delta],missionSelection[index]];draw();};row.append(button);}selectionBody.append(row);});
 }
 addCircuit.onclick=()=>{if(!current)return;const i=missionSelection.indexOf(current.id);if(i>=0)missionSelection.splice(i,1);else missionSelection.push(current.id);explicitSelection=true;draw();};
 planSelected.onclick=async()=>{
  const dockId=selected,ids=[...missionSelection];if(!ids.length)return;planSelected.disabled=true;const request=++previewRequest;status.textContent='Loading selected circuit targets…';
  try{const drafts=ids.map(id=>manifest?.missions.find(m=>m.circuitId===id));const previews=await Promise.all(drafts.map(async d=>{if(!d?.preview)throw Error('Circuit draft unavailable');const r=await fetch('/flightline-fixed/gis/ohio-missions/'+d.preview);if(!r.ok)throw Error('Circuit targets unavailable');return r.json();}));if(request!==previewRequest||selected!==dockId||mode!=='dock')return;
   const features:any[]=[],seen=new Set<string>();
   previews.forEach((preview,i)=>{for(const f of preview.features.filter((f:any)=>f.properties?.layer==='structure')){const key=f.geometry.coordinates.slice(0,2).map((v:number)=>v.toFixed(7)).join(',');if(seen.has(key))continue;seen.add(key);features.push({...f,properties:{...f.properties,mission_circuit_id:ids[i],source_structure_number:f.properties.source_structure_number??f.properties.STRUCTURE_NUMBER,STRUCTURE_NUMBER:features.length+1}});}});
   if(!features.length)throw Error('No structure targets selected');previewed='combined';window.parent.postMessage({type:'flightline:mission-preview',features,missionFile:drafts[0]!.file,circuitId:'combined-'+dockId,name:'Combined mission · '+ids.length+' circuit sections'},location.origin);status.textContent=ids.length+' circuit sections · '+features.length+' unique structures. Review settings, click Preview mission, then Download current draft in the planner.';downloadMission.hidden=true;
  }catch(error){status.textContent=error instanceof Error?error.message:'Combined mission unavailable';}finally{planSelected.disabled=!missionSelection.length;}
 };
 const typeVariants:[StructureFamily,string][]=[['unknown','Unassigned / neutral pole'],['wood-pole','Wood pole'],['steel-pole','Steel monopole'],['wood-hframe','Wood H-frame'],['steel-hframe','Steel H-frame'],['hframe','H-frame · material unknown'],['twin-post','Two-pole braced structure'],['three-post','Three-pole portal'],['lattice','Steel lattice tower']];
 let assignments:Record<string,StructureFamily>={};
 try{const saved=JSON.parse(localStorage.getItem('flightline.structure-type-variants')??'{}');for(const [key,value]of Object.entries(saved))if(typeVariants.some(([family])=>family===value))assignments[key]=value as StructureFamily;}catch{}
 const typeMenu=document.createElement('details');typeMenu.style.position='relative';const typeSummary=document.createElement('summary');typeSummary.textContent='Structure types';const typeBody=document.createElement('div');typeBody.style.cssText='position:absolute;bottom:32px;left:0;width:300px;max-height:320px;overflow:auto;padding:12px;background:#102c29;border:1px solid #7adaca;border-radius:8px;z-index:30';typeMenu.append(typeSummary,typeBody);ui.append(typeMenu);
 function typeControls(dock:DockInventory|undefined){
  typeBody.replaceChildren();const note=document.createElement('p');note.textContent='Display variants only. Type-code meanings and heights await confirmation; missions are unchanged.';typeBody.append(note);
  const codes=[...new Set((dock?.circuits??[]).flatMap(c=>c.supports.map(s=>String(s.properties?.STRUCTURE_TYPE??'missing'))))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  for(const code of codes){const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:8px;margin:6px 0';const text=document.createElement('span');text.textContent='Type '+code;text.style.minWidth='70px';const choose=document.createElement('select');choose.style.cssText='width:200px;max-width:200px';choose.setAttribute('aria-label','Display shape for structure type '+code);choose.add(new Option('Automatic from explicit description','auto'));for(const [family,name]of typeVariants)choose.add(new Option(name,family));choose.value=assignments[code]??'auto';choose.onchange=()=>{if(choose.value==='auto')delete assignments[code];else assignments[code]=choose.value as StructureFamily;try{localStorage.setItem('flightline.structure-type-variants',JSON.stringify(assignments));}catch{}draw();};label.append(text,choose);typeBody.append(label);}
 }
 const project=(p:number[],height=0)=>new THREE.Vector3(...frame.project(p,height));
 const clear=()=>{group.traverse(object=>{const line=object as THREE.Line;line.geometry?.dispose();if(line.material&&!Array.isArray(line.material))line.material.dispose();});group.clear();corridors.clear();group.add(corridors);};
 let previewed='',previewRequest=0,explicitSelection=false;
 async function showProfile(){
  const draft=manifest?.missions.find(m=>m.circuitId===current?.id);
  if(!explicitSelection||mode!=='dock'||stage!=='planning'||!draft?.preview||previewed===draft.preview)return;
  const request=++previewRequest;previewed=draft.preview;
  try{const response=await fetch('/flightline-fixed/gis/ohio-missions/'+draft.preview);if(!response.ok)throw Error();const data=await response.json();if(request!==previewRequest||disposed||mode!=='dock'||stage!=='planning')return;window.parent.postMessage({type:'flightline:mission-preview',features:data.features,auto:true,missionFile:draft.file,circuitId:current?.id,name:current?.name},location.origin);}catch{previewed='';}
 }
 let packet:unknown,visiblePoints:THREE.Vector3[]=[];
 let privateDockScenes=false,loadedDockId:string|undefined,sceneRequest:AbortController|undefined;
 function releaseDockData(){sceneRequest?.abort();sceneRequest=undefined;loadedDockId=undefined;if(privateDockScenes){data=data.map(d=>({...d,circuits:[]}));if(manifest)manifest.missions=[];current=undefined;packet=undefined;select.replaceChildren();typeBody.replaceChildren();selectionBody.replaceChildren();}}
 const corridorCache=new WeakMap<Circuit,ReturnType<typeof mergedCorridorPolygons>>();
 const missionCircuits=(dock:DockInventory|undefined)=>(dock?.circuits??[]).filter(c=>manifest?.missions.some(m=>m.circuitId===c.id&&m.file&&m.preview&&(m.photos??0)>0));
 function applyContext(){
   const planning=mode==='dock'&&stage==='planning'&&Boolean(selected);
   group.visible=mode==='dock';corridors.visible=planning;
   for(const object of group.children)if(object.userData.circuitCorridor)object.visible=planning;
   ui.hidden=!planning;
 }

 function draw(){
  clear();visiblePoints=[];
  const dock=data.find(d=>d.id===selected);if(!dock)return;
  current=dock.circuits.find(c=>c.id===select.value);if(!current)return;
  const palette=[0x3adac4,0x5ba7ff,0xf49a4d,0xb58bff,0x92d44f,0xf06ba3];
  for(const [index,candidate] of missionCircuits(dock).entries()){
    const selected=explicitSelection&&(candidate.id===current.id||missionSelection.includes(candidate.id)),muted=explicitSelection&&!selected,color=candidate.id===current.id&&selected?0xffcf60:selected?0x42e8ce:muted?0x77928b:palette[index%palette.length];
    const shapes:THREE.Shape[]=[],segments:number[][][]=[];
    const p=candidate.supports[0]?.coord;
    const hitSegments=candidate.segments.length?candidate.segments:p?[[[p[0]-.00005,p[1]],[p[0]+.00005,p[1]]]]:[]; // UI hit area only; no fabricated span.
    for(const segment of hitSegments){
      const a=project(segment[0]),b=project(segment[1]);
      segments.push([[a.x,a.z],[b.x,b.z]]);
    }
    let polygons=corridorCache.get(candidate);
    if(!polygons){polygons=mergedCorridorPolygons(segments,100);corridorCache.set(candidate,polygons);}
    for(const polygon of polygons){
      const shape=new THREE.Shape(polygon[0].map(([x,z])=>new THREE.Vector2(x,-z)));
      for(const hole of polygon.slice(1))shape.holes.push(new THREE.Path(hole.map(([x,z])=>new THREE.Vector2(x,-z))));
      shapes.push(shape);
      // Outline only the dissolved boundary, never individual span endcaps.
      for(const ring of polygon){
        const border=new THREE.Line(new THREE.BufferGeometry().setFromPoints(ring.map(([x,z])=>new THREE.Vector3(x,4,z))),new THREE.LineBasicMaterial({color,transparent:true,opacity:selected?1:muted?.26:.85,depthTest:false,depthWrite:false}));border.renderOrder=4;border.userData.circuitCorridor=true;group.add(border);
      }
    }
    // A single hit target represents the whole SOCC, never an individual span.
    if(shapes.length){
      const geometry=new THREE.ShapeGeometry(shapes);geometry.rotateX(-Math.PI/2);
      const material=new THREE.MeshBasicMaterial({color,transparent:true,opacity:selected?.46:muted?.035:.23,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
      const surface=new THREE.Mesh(geometry,material);surface.position.y=4;surface.renderOrder=selected?4:3;
      surface.userData.sensorIgnore=true;surface.userData.circuitId=candidate.id;surface.userData.segments=segments;corridors.add(surface);
    }
  }
  const c=current,height=c.modeledHeightM;
  const draft=manifest?.missions.find(m=>m.circuitId===c.id);previewMission.disabled=!draft?.preview;downloadMission.hidden=!draft?.file;bundle.hidden=c.source.startsWith('AEP confidential')||!selected||!data.find(d=>d.id===selected)?.name.startsWith('OH-001');if(draft?.file){downloadMission.href='/flightline-fixed/gis/ohio-missions/'+draft.file;downloadMission.download=draft.file;}
  const features:unknown[]=[],batches=new Map<string,THREE.Vector3[]>();let unresolved=0;
  const add=(edge:ModelEdge,active:boolean,circuit:Circuit)=>{
   const key=edge.kind+':'+active;const points=batches.get(key)??[];points.push(new THREE.Vector3(...edge.a),new THREE.Vector3(...edge.b));batches.set(key,points);
   if(active)features.push({type:'Feature',properties:{assetType:edge.kind==='phase'?'PhaseConductor':edge.kind==='shield'?'ShieldWire':'StructureMember',structure:edge.structure,phase_template:edge.phase,source:circuit.source,geometryStatus:'Predicted dimensions/material layout; not surveyed; no electrical connectivity asserted',height_reference:'assumed flat base relative to dock; display only'},geometry:{type:'LineString',coordinates:[frame.geographic(edge.a),frame.geographic(edge.b)]}});
  };
  for(const candidate of dock.circuits){
   const active=candidate.id===c.id,models=candidate.supports.map((support,i)=>{
    const base=project(support.coord),before=candidate.supports[Math.max(0,i-1)].coord,after=candidate.supports[Math.min(candidate.supports.length-1,i+1)].coord;
    const a=project(before),b=project(after),orientation=support.properties?.ORIENTATION;
    const bearing=typeof orientation==='number'&&Number.isFinite(orientation)?orientation*Math.PI/180:Math.atan2(b.x-a.x,-(b.z-a.z));
    const model=modeledStructure(support,base.toArray() as V3,bearing,candidate.modeledHeightM,assignments[String(support.properties?.STRUCTURE_TYPE??'missing')]);if(model.family==='unknown')unresolved++;
    for(const edge of model.edges)add(edge,active,candidate);
    if(active){visiblePoints.push(base,base.clone().add(new THREE.Vector3(0,model.height,0)));features.push({type:'Feature',properties:{assetType:'StructureJunction',structure:support.id,source_properties:support.properties,family:model.family,height_measured:support.heightM,height_modeled:model.height,geometryStatus:'Predicted shape; numeric type domain unresolved unless explicit description',height_reference:'assumed flat base'},geometry:{type:'Point',coordinates:frame.geographic(base.toArray())}});}
    return {support,model};
   });
   for(const segment of candidate.segments){
    const find=(p:number[])=>models.find(m=>Math.abs(m.support.coord[0]-p[0])<1e-8&&Math.abs(m.support.coord[1]-p[1])<1e-8)?.model;
    const first=find(segment[0]),last=find(segment[1]);if(!first||!last)continue;
    for(let phase=0;phase<4;phase++){
     const curve=sagCurve(phase===3?first.shield:first.phases[phase],phase===3?last.shield:last.phases[phase]);
     for(let i=1;i<curve.length;i++)add({a:curve[i-1],b:curve[i],kind:phase===3?'shield':'phase',phase:phase===3?undefined:phase},active,candidate);
    }
   }
  }
  const colors:Record<string,number>={wood:0xbb8955,steel:0xd9e4e4,unknown:0xa0aca9,insulator:0x8ce8dc,phase:0xffbf68,shield:0x92aecb};
  for(const [key,points]of batches){const [kind,active]=key.split(':');const object=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:explicitSelection&&active!=='true'?0x77928b:colors[kind],transparent:true,opacity:explicitSelection?(active==='true'?1:.22):.72,depthTest:true,depthWrite:false}));object.renderOrder=6;group.add(object);}
  packet={type:'FeatureCollection',schema:'flightline-open-un/1.0',metadata:{dock:dock.name,circuit:c.id,buffer_radius_miles:3,source:c.source,sourceRepository:c.source.startsWith('AEP confidential')?'https://github.aepsc.com/s268548/dock2str':undefined,limitations:c.geometryStatus,phaseConnectivity:'Unknown; no electrical phase topology asserted'},features};
  status.textContent=`${c.source.startsWith('AEP confidential')?'AEP CONFIDENTIAL · REVIEW REQUIRED · ':''}${(c.lengthM/1000).toFixed(2)} km in buffer · ${c.supports.length} supplied supports · ${Math.round(height/.3048)} ft assumed height · predicted 3D · ${unresolved} unresolved type codes · 200 m clickable SOCC corridor · not clearance verified`;
  selectionControls();applyContext();void showProfile();
  window.parent.postMessage({type:'flightline:circuit-selected',circuit:{id:c.id,name:c.name,status:c.status,source:c.source}},location.origin);
 }
 async function fetchDockScene(id:string){
  sceneRequest?.abort();const controller=new AbortController();sceneRequest=controller;status.textContent='Loading confidential dock structures…';
  try{const response=await fetch('/api/dock-scene?dock='+encodeURIComponent(id),{signal:controller.signal,cache:'no-store'});if(!response.ok)throw Error('Selected dock structure package unavailable');const result=await response.json();if(controller.signal.aborted||disposed||selected!==id||mode!=='dock')return;data=data.map(d=>d.id===id?result.dock:{...d,circuits:[]});manifest={missions:result.missions};loadedDockId=id;sceneRequest=undefined;loadDock();}
  catch(error){if(!controller.signal.aborted){sceneRequest=undefined;status.textContent=error instanceof Error?error.message:'Dock structures unavailable';}}
 }
 function loadDock(){
  if(privateDockScenes&&mode==='dock'&&selected&&loadedDockId!==selected){if(!sceneRequest)void fetchDockScene(selected);applyContext();return;}
  const dock=data.find(d=>d.id===selected),ready=missionCircuits(dock),previous=select.value;typeControls(dock);
  select.replaceChildren(...ready.map(c=>new Option(`${c.name}${c.voltage?' · '+c.voltage/1000+' kV':''}`,c.id)));
  fit.disabled=exportButton.disabled=previewMission.disabled=!ready.length;
  downloadMission.hidden=bundle.hidden=!ready.length;
  if(!ready.length){clear();current=undefined;packet=undefined;status.textContent=manifest?'No local circuit drafts for this dock.':'Loading mission SOCCs…';applyContext();return;}
  select.value=ready.some(c=>c.id===previous)?previous:ready[0].id;if(mode==='dock')draw();applyContext();
 }
 previewMission.onclick=async()=>{const draft=manifest?.missions.find(m=>m.circuitId===current?.id);if(!draft?.preview)return;explicitSelection=true;previewed=draft.preview;draw();const response=await fetch('/flightline-fixed/gis/ohio-missions/'+draft.preview);if(!response.ok){status.textContent='Draft preview unavailable';return;}const data=await response.json();window.parent.postMessage({type:'flightline:mission-preview',features:data.features,missionFile:draft.file,circuitId:current?.id,name:current?.name},location.origin);status.textContent=(current?.source.startsWith('AEP confidential')?'AEP CONFIDENTIAL · REVIEW REQUIRED · ':'')+'Local draft · '+draft.photos+' captures · not scheduled';};
 select.onchange=()=>{explicitSelection=true;draw();focus(visiblePoints);};fit.onclick=()=>focus(visiblePoints);
 exportButton.onclick=()=>{if(!packet)return;const url=URL.createObjectURL(new Blob([JSON.stringify(packet,null,2)],{type:'application/geo+json'}));const link=Object.assign(document.createElement('a'),{href:url,download:'dock-circuit-schematic-3d.geojson'});link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const raycaster=new THREE.Raycaster();let pointerStart:number[]|undefined,lastPick:{x:number;y:number;time:number;ids:string[];index:number}|undefined;
 const down=(event:PointerEvent)=>{pointerStart=[event.clientX,event.clientY];};
 const click=(event:MouseEvent)=>{
   if(mode!=='dock'||stage!=='planning'||!corridors.visible||!group.visible||!camera||!pointerStart||Math.hypot(event.clientX-pointerStart[0],event.clientY-pointerStart[1])>5||(event.target as HTMLElement).closest('button,select,input,details,a'))return;
   const rect=host.querySelector('.inspection-canvas')?.getBoundingClientRect();if(!rect)return;
   const width=host.querySelector('.inspection-canvas.camera-split')?rect.width/2:rect.width;
   if(event.clientX<rect.left||event.clientX>rect.left+width||event.clientY<rect.top||event.clientY>rect.bottom)return;
   raycaster.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/width*2-1,-(event.clientY-rect.top)/rect.height*2+1),camera);
   const candidates=new Map<string,number>();
   for(const hit of raycaster.intersectObjects(corridors.children,false)){
     const segments=hit.object.userData.segments as number[][][],distance=Math.min(...segments.map(segment=>segmentDistance([hit.point.x,hit.point.z],segment[0],segment[1]))),id=hit.object.userData.circuitId;
     candidates.set(id,Math.min(candidates.get(id)??Infinity,distance));
   }
   const ids=[...candidates].sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0])).map(([id])=>id);if(!ids.length)return;
   // Repeated clicks cycle coincident candidates instead of making one impossible to select.
   const repeated=lastPick&&performance.now()-lastPick.time<1800&&Math.hypot(event.clientX-lastPick.x,event.clientY-lastPick.y)<8&&ids.join()===lastPick.ids.join();
   const index=repeated?(lastPick!.index+1)%ids.length:0;
   lastPick={x:event.clientX,y:event.clientY,time:performance.now(),ids,index};
   explicitSelection=true;select.value=ids[index];draw();event.stopImmediatePropagation();
   status.textContent+=ids.length>1?' · '+ids.length+' overlapping candidates; click again to cycle':'';
 };
 host.addEventListener('pointerdown',down,true);host.addEventListener('click',click,true);
 const receive=(event:MessageEvent)=>{if(event.origin!==location.origin||event.source!==window.parent)return;
  if(event.data?.type==='flightline:focus-dock'){if(selected===event.data.id)return;releaseDockData();clear();missionSelection.length=0;selected=event.data.id;previewed='';previewRequest++;explicitSelection=false;loadDock();}
  if(event.data?.type==='flightline:workspace-mode'){const previousMode=mode;mode=event.data.mode;if(previousMode!==mode){previewRequest++;previewed='';explicitSelection=false;if(mode==='dock')loadDock();else{clear();visiblePoints=[];releaseDockData();}}applyContext();}
  if(event.data?.type==='flightline:stage'){stage=event.data.stage;applyContext();lastPick=undefined;void showProfile();}
 };
 window.addEventListener('message',receive);
 if(location.pathname.startsWith('/flightline-fixed/'))fetch('/flightline-fixed/gis/ohio-missions/manifest.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(value=>{if(disposed||loadedDockId)return;manifest=value;loadDock();}).catch(()=>{});
 if(location.pathname.startsWith('/flightline-fixed/'))fetch('/flightline-fixed/gis/dock-assets.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(result=>{if(disposed)return;data=result.docks;privateDockScenes=Boolean(result.privateDockScenes);loadDock();}).catch(()=>{status.textContent='Local dock circuit inventory unavailable.';});
 return {update(viewCamera:THREE.Camera){camera=viewCamera;},dispose(){host.removeEventListener('pointerdown',down,true);host.removeEventListener('click',click,true);disposed=true;sceneRequest?.abort();window.removeEventListener('message',receive);clear();scene.remove(group);ui.remove();}};
}
