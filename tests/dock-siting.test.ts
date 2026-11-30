import {test} from 'node:test';
import assert from 'node:assert/strict';
import {siteCoverageGaps,distanceMeters} from '../src/fleet/dock-siting';
test('new centers avoid actual dock coverage and preceding tiers',()=>{
 const covered=[{coordinates:[-82,38],radius:3}];const candidates=Array.from({length:20},(_,i)=>[-82+i*.12,38]);
 const first=siteCoverageGaps(candidates,covered,12,3);assert(first.length>0);
 for(const p of first){assert(distanceMeters(p,covered[0].coordinates)>3*1609.344);covered.push({coordinates:p,radius:12});}
 const next=siteCoverageGaps(candidates,covered,50,3);for(const p of next){assert(covered.every(s=>distanceMeters(p,s.coordinates)>s.radius*1609.344));covered.push({coordinates:p,radius:50});}
});
test('no placement when candidate demand is fully covered',()=>{assert.deepEqual(siteCoverageGaps([[-82,38]],[{coordinates:[-82,38],radius:3}],50,2),[]);});
