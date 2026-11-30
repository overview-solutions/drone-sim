import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hurricaneState,hurricaneTrack} from '../src/fleet/hurricane-scenario';
test('recorded track reveals no future points and each forecast starts at advisory center',()=>{for(let i=0;i<17;i++){const s=hurricaneState(i);assert.equal(s.observed.length,i+1);assert.deepEqual(s.observed.at(-1),s.current);assert.deepEqual(s.forecast[0],s.current);assert.equal(s.hours,i*6);}});
test('progression travels from Gulf to Texas inland and clamps replay bounds',()=>{assert.equal(hurricaneState(-1).index,0);assert.equal(hurricaneState(100).index,16);assert.match(hurricaneState(8).phase,/landfall/);assert.equal(hurricaneState(16).observed.length,hurricaneTrack.length);assert.notDeepEqual(hurricaneState(0).forecast.at(-1),hurricaneTrack.at(-1));});
