import test from 'node:test';import assert from 'node:assert/strict';
import {corridorRing,segmentDistance,mergedCorridorPolygons} from '../src/fleet/circuit-corridors';
test('click corridor has round endcaps and an 80 metre total width',()=>{
 const ring=corridorRing([0,0],[100,0]);assert.deepEqual(ring[0],ring.at(-1));
 assert.ok(Math.abs(Math.min(...ring.map(p=>p[0]))+40)<1e-8);assert.ok(Math.abs(Math.max(...ring.map(p=>p[0]))-140)<1e-8);
 assert.ok(Math.abs(Math.min(...ring.map(p=>p[1]))+40)<1e-8);assert.ok(Math.abs(Math.max(...ring.map(p=>p[1]))-40)<1e-8);
});
test('distance resolves overlapping candidates by closest centerline including endpoints',()=>{
 assert.equal(segmentDistance([50,10],[0,0],[100,0]),10);assert.equal(segmentDistance([110,0],[0,0],[100,0]),10);
 assert.ok(segmentDistance([50,8],[0,0],[100,0])<segmentDistance([50,8],[0,30],[100,30]));
});
test('degenerate segments do not create a false selectable asset',()=>{
 assert.deepEqual(corridorRing([1,1],[1,1]),[]);assert.throws(()=>corridorRing([0,0],[1,1],0));
});

test('connected overlapping span buffers dissolve into one exterior',()=>{
 const polygons=mergedCorridorPolygons([[[0,0],[100,0]],[[100,0],[200,0]],[[200,0],[200,100]]],40);
 assert.equal(polygons.length,1);assert.equal(polygons[0].length,1);
 // No interior semicircle at the straight span join.
 assert.ok(!polygons[0][0].some(([x,y])=>Math.abs(x-100)<39&&Math.abs(y)<39));
});
test('disconnected corridors stay separate and empty input remains empty',()=>{
 assert.equal(mergedCorridorPolygons([[[0,0],[100,0]],[[1000,0],[1100,0]]],40).length,2);
 assert.deepEqual(mergedCorridorPolygons([]),[]);
});
test('a closed corridor retains its unfilled central hole',()=>{
 const polygons=mergedCorridorPolygons([[[0,0],[200,0]],[[200,0],[200,200]],[[200,200],[0,200]],[[0,200],[0,0]]],20);
 assert.equal(polygons.length,1);assert.equal(polygons[0].length,2);
});
