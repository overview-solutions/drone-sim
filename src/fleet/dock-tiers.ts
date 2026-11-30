import {siteCoverageGaps,distanceMeters} from './dock-siting';
import * as THREE from 'three';
import {geodesicCircle} from '../gis/core.js';
type Site={id:string;name:string;coordinates:number[]};
type Tier={id:string;name:string;color:string;radius:number;enabled:boolean;spacing:number;note:string};
/** Hypothetical gap-filling network alternatives, not vendor performance specifications. */
export function dockTiers(scene:THREE.Scene,host:HTMLElement,project:(p:number[],height?:number)=>THREE.Vector3,camera:THREE.PerspectiveCamera){
 const defaults:Tier[]=[
  {id:'spanrunner',name:'SpanRunner mobile microdock',color:'#e9a6ce',radius:12,enabled:true,spacing:1,note:'Created concept: portable dock for targeted follow-up; 12 mi assumed radius.'},
  {id:'sofly',name:'SoFly dock',color:'#79cbea',radius:50,enabled:true,spacing:1,note:'50 mi planning radius requested by user; hypothetical dock.'},
  {id:'censys',name:'CensysTech dock',color:'#ffc477',radius:100,enabled:true,spacing:1.5,note:'Hypothetical regional dock; 100 mi scenario assumption, not a vendor specification.'},
  {id:'voltair',name:'Voltair dock',color:'#b7a2ff',radius:150,enabled:true,spacing:1.7,note:'Hypothetical backbone hub; 150 mi scenario assumption, not a vendor specification.'},
 ];
 let area:((p:number[])=>boolean)|undefined;
 let tiers=defaults.map(t=>({...t})),sites:Site[]=[],stage='operations',features:any[]=[];
 try{const saved=JSON.parse(localStorage.getItem('flightline.dock-tier-scenario')??'[]');for(const t of tiers){const s=saved.find((v:any)=>v.id===t.id);if(s&&Number.isFinite(s.radius)&&s.radius>=1&&s.radius<=300){t.radius=s.radius;t.enabled=!!s.enabled;}}}catch{}
 const group=new THREE.Group();scene.add(group);group.visible=false;
 const panel=document.createElement('details');panel.className='dock-tier-panel';panel.hidden=true;
 const summary=document.createElement('summary');summary.textContent='Hypothetical dock network';panel.append(summary);
 const body=document.createElement('div');body.className='dock-tier-body';panel.append(body);
 const intro=document.createElement('p');intro.textContent='Four planning tiers · new centers fill gaps outside existing 3-mile dock ranges and previously placed enabled tiers. Circles show nominal one-way radius, not battery, weather, terrain or regulatory feasibility.';body.append(intro);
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
 const distance=distanceMeters;
 function clear(){group.traverse(o=>{const m=o as THREE.Mesh;m.geometry?.dispose();if(m.material&&!Array.isArray(m.material))m.material.dispose();});group.clear();markers.length=0;}
 function redraw(){
  clear();features=[];const chosen=new Map<string,Site[]>();let total=0;
  const covered=sites.map(s=>({coordinates:s.coordinates,radius:3}));
  const grid:number[][]=[];
  if(sites.length&&area){const xs=sites.map(s=>s.coordinates[0]),ys=sites.map(s=>s.coordinates[1]);
   for(let lat=Math.floor(Math.min(...ys)-1);lat<=Math.max(...ys)+1;lat+=.3)for(let lon=Math.floor(Math.min(...xs)-1);lon<=Math.max(...xs)+1;lon+=.4){const p=[lon,lat];if(area(p)&&sites.some(s=>distance(p,s.coordinates)<250*1609.344))grid.push(p);}}

  for(const t of tiers){
   const anchors:Site[]=[];for(const site of sites)if(anchors.every(s=>distance(site.coordinates,s.coordinates)>t.radius*1609.344*t.spacing))anchors.push(site);
   const candidates:Site[]=t.enabled?siteCoverageGaps(grid,covered,t.radius,anchors.length).map((coordinates,i)=>({id:t.id+'-gap-'+(i+1),name:t.name+' proposed '+(i+1),coordinates})):[];
   for(const s of candidates)covered.push({coordinates:s.coordinates,radius:t.radius});
   chosen.set(t.id,candidates);rows.get(t.id)!.querySelector('small')!.textContent=t.note+` ${candidates.length} proposed sites.`;
   if(!t.enabled)continue;
   total+=candidates.length;
   for(const s of candidates){
    const props={tier:t.id,tier_name:t.name,scenario:'hypothetical',radius_miles:t.radius,proposed_site:s.id,site_name:s.name,siting:'Greedy uncovered-area grid within AEP states near current fleet; new centers outside existing coverage. Not surveyed or approved sites',range_basis:t.id==='sofly'?'User-requested scenario radius':'Editable scenario assumption; not vendor specification',clearance_validated:false};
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
 return {setArea(value:(p:number[])=>boolean){area=value;redraw();},setSites(value:Site[]){const next=value.filter(s=>(s as Site&{kind?:string}).kind==='dock'&&s.coordinates?.length>=2&&s.coordinates.slice(0,2).every(Number.isFinite));if(JSON.stringify(next)===JSON.stringify(sites))return;sites=next;redraw();},setStage(value:string){stage=value;group.visible=stage==='simulations';panel.hidden=stage!=='simulations';},update(){if(group.visible)for(const m of markers)m.scale.setScalar(Math.max(30,camera.position.distanceTo(m.position)*.0035));},dispose(){clear();scene.remove(group);panel.remove();}};
}
