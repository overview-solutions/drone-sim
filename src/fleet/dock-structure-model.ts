/** Display predictions only. Coded AEP types are unresolved until a domain legend is supplied. */
export type V3=[number,number,number];
export type Support={id:string;coord:number[];heightM:number|null;properties?:Record<string,unknown>};
export type StructureFamily='wood-pole'|'steel-pole'|'wood-hframe'|'steel-hframe'|'hframe'|'lattice'|'twin-post'|'three-post'|'unknown';
export function structureFamily(properties:Record<string,unknown>={}):StructureFamily{
 const text=[properties.STRUCTURE_TYPE,properties.STANDARD,properties.material,properties.structure_type_name].filter(v=>typeof v==='string').join(' ').toLowerCase();
 const wood=/\b(wood|wooden|timber)\b/.test(text),steel=/\b(steel|metal|tubular)\b/.test(text);
 if(/\b(lattice|truss)\b/.test(text))return 'lattice';
 if(/\bh[ -]?frame\b/.test(text))return wood?'wood-hframe':steel?'steel-hframe':'hframe';
 if(/\b3[ -]?pole\b|three[ -]?pole/.test(text))return 'three-post';
 if(/\b2[ -]?pole\b|two[ -]?pole/.test(text))return 'twin-post';
 return wood?'wood-pole':steel?'steel-pole':'unknown';
}
export type ModelEdge={a:V3;b:V3;kind:'wood'|'steel'|'unknown'|'insulator'|'phase'|'shield';structure?:string;phase?:number};
export function modeledStructure(support:Support,base:V3,bearing:number,assumedHeight=36.576,override?:StructureFamily){
 const family=override??structureFamily(support.properties),h=support.heightM??assumedHeight;
 const edges:ModelEdge[]=[],kind=family.startsWith('wood')?'wood':family==='unknown'?'unknown':'steel';
 const local=(across:number,along:number,y:number):V3=>[base[0]+Math.cos(bearing)*across+Math.sin(bearing)*along,base[1]+y,base[2]+Math.sin(bearing)*across-Math.cos(bearing)*along];
 const edge=(a:V3,b:V3,k:ModelEdge['kind']=kind)=>edges.push({a,b,kind:k,structure:support.id});
 const pole=(x:number)=>{const sides=6;for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2,b=(i+1)/sides*Math.PI*2,r=kind==='wood'?.24:.36;edge(local(x+Math.cos(a)*r,Math.sin(a)*r,0),local(x+Math.cos(a)*r*.5,Math.sin(a)*r*.5,h));for(const y of [0,h])edge(local(x+Math.cos(a)*r,Math.sin(a)*r,y),local(x+Math.cos(b)*r,Math.sin(b)*r,y));}};
 if(family==='lattice'){
  const levels=[0,.25,.5,.75,1],corners=levels.map(t=>[-1,1].flatMap(x=>[-1,1].map(z=>local(x*(3-2*t),z*(3-2*t),t*h))));const order=[0,1,3,2];
  for(let l=0;l<levels.length;l++)for(let j=0;j<4;j++){const a=order[j],b=order[(j+1)%4];edge(corners[l][a],corners[l][b]);if(l){edge(corners[l-1][a],corners[l][a]);edge(corners[l-1][a],corners[l][b]);edge(corners[l-1][b],corners[l][a]);}}
 }else if(['wood-hframe','steel-hframe','hframe','twin-post','three-post'].includes(family)){
  pole(-5);pole(5);if(family==='three-post')pole(0);edge(local(-7,0,h-2),local(7,0,h-2));edge(local(-5,0,h*.6),local(5,0,h-3));edge(local(5,0,h*.6),local(-5,0,h-3));
 }else pole(0);
 // Three-phase horizontal display template; circuit count/phase identity not asserted.
 const armHeight=h-3,reach=['wood-hframe','steel-hframe','hframe','three-post'].includes(family)?7:family==='lattice'?9:4;
 edge(local(-reach,0,armHeight),local(reach,0,armHeight));
 const phases=[-1,0,1].map((side,phase)=>{const upper=local(side*reach,0,armHeight),at=local(side*reach,0,armHeight-1.5);edge(upper,at,'insulator');return at;});
 const shield=local(0,0,h);return {family,edges,phases,shield,height:h};
}
export function sagCurve(a:V3,b:V3):V3[]{
 const distance=Math.hypot(b[0]-a[0],b[2]-a[2]),sag=Math.min(12,distance*.02);
 return Array.from({length:25},(_,i)=>{const t=i/24;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),a[2]+(b[2]-a[2])*t] as V3;});
}
