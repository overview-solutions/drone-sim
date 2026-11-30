export type CoverageSite={coordinates:number[];radius:number};
export function distanceMeters(a:number[],b:number[]){const r=Math.PI/180,h=Math.sin((b[1]-a[1])*r/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin((b[0]-a[0])*r/2)**2;return 6371008.8*2*Math.asin(Math.min(1,Math.sqrt(h)));}
/** Greedy coverage of candidate demand points; every new center is outside existing coverage. */
export function siteCoverageGaps(candidates:number[][],covered:CoverageSite[],radiusMiles:number,limit:number){
 const radius=radiusMiles*1609.344,result:number[][]=[];
 const remaining=new Set(candidates.map((_,i)=>i).filter(i=>covered.every(s=>distanceMeters(candidates[i],s.coordinates)>s.radius*1609.344)));
 while(result.length<limit&&remaining.size){
  let best=-1,bestCount=0;
  for(const i of remaining){let score=0;for(const j of remaining)if(distanceMeters(candidates[i],candidates[j])<=radius)score++;if(score>bestCount){best=i;bestCount=score;}}
  if(best<0)break;const p=candidates[best];result.push(p);
  for(const i of remaining)if(distanceMeters(p,candidates[i])<=radius)remaining.delete(i);
 }
 return result;
}
