import test from 'node:test';import assert from 'node:assert/strict';
import {structureFamily,modeledStructure,sagCurve} from '../src/fleet/dock-structure-model';
test('explicit families are distinct; numeric codes do not imply lattice',()=>{
 for(const [text,family]of [['Wood pole','wood-pole'],['Steel Pole','steel-pole'],['Wooden H-frame','wood-hframe'],['Steel H Frame','steel-hframe'],['Lattice tower','lattice'],['3 POLE DEADEND','three-post']])assert.equal(structureFamily({STANDARD:text}),family);
 assert.equal(structureFamily({STRUCTURE_TYPE:1,STANDARD:'CS11'}),'unknown');
});
test('variant overrides keep XY and source unchanged and produce finite geometry',()=>{
 const source={id:'test',coord:[0,0],heightM:null,properties:{STRUCTURE_TYPE:1}};const before=JSON.stringify(source);
 for(const family of ['wood-pole','steel-pole','wood-hframe','steel-hframe','lattice','unknown'] as const){const m=modeledStructure(source,[1,0,2],0,36,family);assert.equal(m.family,family);assert.equal(m.phases.length,3);assert.ok(m.edges.every(e=>[...e.a,...e.b].every(Number.isFinite)));}
 assert.equal(JSON.stringify(source),before);
 assert.notDeepEqual(modeledStructure(source,[0,0,0],0,36,'wood-hframe').edges,modeledStructure(source,[0,0,0],0,36,'wood-pole').edges);
});
test('sag preserves endpoints and falls below chord',()=>{const c=sagCurve([0,30,0],[200,40,0]);assert.deepEqual(c[0],[0,30,0]);assert.deepEqual(c.at(-1),[200,40,0]);assert.ok(c[12][1]<35);});
