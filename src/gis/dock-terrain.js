/** Local DEM samples; display only, never modifies exported mission altitudes. */
export function dockTerrain(changed=()=>{}){
 const sites={'X10Dock-h45k':'amos','X10Dock-95t7':'jacksons-ferry'},cache=new Map();let selected='',mode='fleet',disposed=false;
 const note=document.createElement('div');note.setAttribute('role','status');note.style.cssText='position:absolute;left:12px;top:104px;z-index:8;background:#102c29e8;color:#b7f5e6;padding:5px 9px;border-radius:5px;font-size:12px;pointer-events:none';note.hidden=true;document.querySelector('.inspection-canvas')?.append(note);
 const active=()=>mode==='dock'?cache.get(selected):undefined;
 function receive(e){
  if(e.origin!==location.origin||e.source!==window.parent)return;
  const d=e.data??{};
  if(d.type==='flightline:workspace-mode'&&mode!==d.mode){mode=d.mode;note.hidden=mode!=='dock'||!sites[selected];changed();}
  if(['flightline:focus-dock','flightline:select-dock'].includes(d.type)){
   if(selected===d.id)return;selected=d.id;changed();const site=sites[selected];note.hidden=!site||mode!=='dock';note.textContent=site?(cache.has(selected)?'Terrain · 3-mile DEM · true scale':'Loading elevation…'):'';if(!site||cache.has(selected))return;
   const id=selected;fetch(`./gis/terrain/${site}.json`).then(r=>{if(!r.ok)throw Error('Terrain unavailable');return r.json();}).then(data=>{if(!disposed){cache.set(id,data);if(selected===id)note.textContent='Terrain · 3-mile DEM · true scale';changed();}}).catch(()=>{if(selected===id){note.textContent='Elevation unavailable · terrain is flat';note.hidden=false;}});
  }
 }
 window.addEventListener('message',receive);
 return {height(lon,lat){const d=active();if(!d)return 0;const [w,s,e,n]=d.bounds;const x=(lon-w)/(e-w)*d.width-.5,y=(n-lat)/(n-s)*d.height-.5;if(x<0||y<0||x>=d.width-1||y>=d.height-1)return 0;const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;const values=[d.values[j*d.width+i],d.values[j*d.width+i+1],d.values[(j+1)*d.width+i],d.values[(j+1)*d.width+i+1]];if(values.some(v=>v===null))return 0;return (values[0]*(1-u)+values[1]*u)*(1-v)+(values[2]*(1-u)+values[3]*u)*v-d.dockElevation;},get active(){return !!active();},dispose(){note.remove();disposed=true;window.removeEventListener('message',receive);}};
}
