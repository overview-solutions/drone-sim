import * as THREE from 'three';
import {geodesicCircle} from '../gis/core.js';
type Site={id:string;name:string;coordinates:number[]};
type Tier={id:string;name:string;color:string;radius:number;enabled:boolean;spacing:number;note:string};
/** Hypothetical colocated network alternatives, not vendor performance specifications. */
export function dockTiers(scene:THREE.Scene,host:HTMLElement,project:(p:number[],height?:number)=>THREE.Vector3,camera:THREE.PerspectiveCamera){
 const defaults:Tier[]=[
  {id:'spanrunner',name:'SpanRunner mobile microdock',color:'#e9a6ce',radius:12,enabled:true,spacing:1,note:'Created concept: portable dock for targeted follow-up; 12 mi assumed radius.'},
  {id:'sofly',name:'SoFly dock',color:'#79cbea',radius:50,enabled:true,spacing:1,note:'50 mi planning radius requested by user; hypothetical dock.'},
  {id:'censys',name:'CensysTech dock',color:'#ffc477',radius:100,enabled:true,spacing:1.5,note:'Hypothetical regional dock; 100 mi scenario assumption, not a vendor specification.'},
  {id:'voltair',name:'Voltair dock',color:'#b7a2ff',radius:150,enabled:true,spacing:1.7,note:'Hypothetical backbone hub; 150 mi scenario assumption, not a vendor specification.'},
 ];
 let tiers=defaults.map(t=>({...t})),sites:Site[]=[],stage='operations',features:any[]=[];
 try{const saved=JSON.parse(localStorage.getItem('flightline.dock-tier-scenario')??'[]');for(const t of tiers){const s=saved.find((v:any)=>v.id===t.id);if(s&&Number.isFinite(s.radius)&&s.radius>=1&&s.radius<=300){t.radius=s.radius;t.enabled=!!s.enabled;}}}catch{}
 const group=new THREE.Group();scene.add(group);group.visible=false;
 const panel=document.createElement('details');panel.className='dock-tier-panel';panel.hidden=true;
 const summary=document.createElement('summary');summary.textContent='Hypothetical dock network';panel.append(summary);
 const body=document.createElement('div');body.className='dock-tier-body';panel.append(body);
 const intro=document.createElement('p');intro.textContent='Four planning tiers · proposed co-location at existing dock sites. Circles show nominal one-way radius, not battery, weather, terrain or regulatory feasibility.';body.append(intro);
 const rows=new Map<string,HTMLElement>();
 for(const [i,t]of tiers.entries()){
  const row=document.createElement('div');row.className='dock-tier-row';row.style.setProperty('--tier-color',t.color);
  const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=t.enabled;check.setAttribute('aria-label','Show '+t.name);const name=document.createElement('span');name.textContent=`T${i+1} · ${t.name}`;label.append(check,name);
  const radiusLabel=document.createElement('label');radiusLabel.className='dock-tier-radius';const radius=document.createElement('input');radius.type='number';radius.min='1';radius.max='300';radius.step='1';radius.value=String(t.radius);radius.setAttribute('aria-label',t.name+' radius in miles');radiusLabel.append(radius,' mi radius');
  const note=document.createElement('small');note.textContent=t.note;row.append(label,radiusLabel,note);body.append(row);rows.set(t.id,row);
  check.onchange=()=>{t.enabled=check.checked;redraw();};radius.onchange=()=>{const n=Number(radius.value);if(!Number.isFinite(n)||n<1||n>300){radius.value=String(t.radius);return;}t.radius=n;redraw();};
 }
 const footer=document.createElement('div'),linksLabel=document.createElement('label'),links=document.createElement('input');links.type='checkbox';linksLabel.append(links,' Show nearest-tier links (concept only)');body.append(linksLabel);
 const exportButton=document.createElement('button');exportButton.textContent='Export scenario GeoJSON';exportButton.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({type:'FeatureCollection',name:'Hypothetical tiered dock network',features},null,2)],{type:'application/geo+json'}));const a=document.createElement('a');a.href=url;a.download='flightline-hypothetical-dock-network.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};body.append(exportButton,footer);
 links.onchange=redraw;host.append(panel);
 const markers:THREE.Mesh[]=[];
 function distance(a:number[],b:number[]){const r=Math.PI/180,dlat=(b[1]-a[1])*r,dlon=(b[0]-a[0])*r,h=Math.sin(dlat/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dlon/2)**2;return 6371008.8*2*Math.asin(Math.min(1,Math.sqrt(h)));}
 function clear(){group.traverse(o=>{const m=o as THREE.Mesh;m.geometry?.dispose();if(m.material&&!Array.isArray(m.material))m.material.dispose();});group.clear();markers.length=0;}
 function redraw(){
  clear();features=[];const chosen=new Map<string,Site[]>();let total=0;
  for(const t of tiers){
   const candidates:Site[]=[];
   for(const site of sites){if(candidates.every(s=>distance(site.coordinates,s.coordinates)>t.radius*1609.344*t.spacing))candidates.push(site);}
   chosen.set(t.id,candidates);rows.get(t.id)!.querySelector('small')!.textContent=t.note+` ${candidates.length} proposed sites.`;
   if(!t.enabled)continue;
   total+=candidates.length;
   for(const s of candidates){
    const props={tier:t.id,tier_name:t.name,scenario:'hypothetical',radius_miles:t.radius,anchor_dock:s.id,anchor_name:s.name,siting:'Greedy spacing of existing dock coordinates; no actual vendor installations implied',range_basis:t.id==='sofly'?'User-requested scenario radius':'Editable scenario assumption; not vendor specification',clearance_validated:false};
    const ring=geodesicCircle(s.coordinates,t.radius*1609.344);
    features.push({type:'Feature',id:t.id+':'+s.id,properties:{...props,assetType:'ProposedDock'},geometry:{type:'Point',coordinates:s.coordinates.slice(0,2)}},{type:'Feature',properties:{...props,assetType:'NominalCoverage'},geometry:{type:'Polygon',coordinates:[ring]}});
    const points=ring.map(p=>project(p,12));const outline=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:t.color,transparent:true,opacity:.45,depthTest:false,depthWrite:false}));outline.renderOrder=2;group.add(outline);
    const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(p.x,-p.z))),geometry=new THREE.ShapeGeometry(shape);geometry.rotateX(-Math.PI/2);const disk=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:t.color,transparent:true,opacity:.025,side:THREE.DoubleSide,depthWrite:false,depthTest:false}));disk.position.y=10;disk.renderOrder=1;group.add(disk);
    const marker=new THREE.Mesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial({color:t.color,depthTest:false}));marker.position.copy(project(s.coordinates,25));marker.renderOrder=9;group.add(marker);markers.push(marker);
   }
  }
  if(links.checked)for(let i=0;i<tiers.length-1;i++){
   const a=tiers[i],b=tiers.slice(i+1).find(t=>t.enabled);if(!a.enabled||!b)continue;
   for(const s of chosen.get(a.id)??[]){const parent=(chosen.get(b.id)??[]).slice().sort((x,y)=>distance(s.coordinates,x.coordinates)-distance(s.coordinates,y.coordinates))[0];if(!parent)continue;
    const coords=[s.coordinates,parent.coordinates];features.push({type:'Feature',properties:{scenario:'hypothetical',assetType:'ConceptTierLink',from_tier:a.id,to_tier:b.id,route_validated:false},geometry:{type:'LineString',coordinates:coords}});
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(coords.map(p=>project(p,18))),new THREE.LineDashedMaterial({color:b.color,transparent:true,opacity:.4,depthTest:false,dashSize:3000,gapSize:3000}));line.computeLineDistances();group.add(line);
   }
  }
  footer.textContent=`${total} proposed sites · SIMULATION ONLY`;exportButton.disabled=!features.length;
  try{localStorage.setItem('flightline.dock-tier-scenario',JSON.stringify(tiers.map(({id,radius,enabled})=>({id,radius,enabled}))));}catch{}
 }
 return {setSites(value:Site[]){const next=value.filter(s=>s.coordinates?.length>=2&&s.coordinates.slice(0,2).every(Number.isFinite));if(JSON.stringify(next)===JSON.stringify(sites))return;sites=next;redraw();},setStage(value:string){stage=value;group.visible=stage==='simulations';panel.hidden=stage!=='simulations';},update(){if(group.visible)for(const m of markers)m.scale.setScalar(Math.max(30,camera.position.distanceTo(m.position)*.0035));},dispose(){clear();scene.remove(group);panel.remove();}};
}
