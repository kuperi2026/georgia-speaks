const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const p=require('../preview/journey-progress.js'),c={window:{}};
vm.runInNewContext(fs.readFileSync('preview/western-data.js','utf8'),c);
const d=c.window.WESTERN_DRIVE,r=p.make(d.points,d.times),m=r.chain[d.junctionIndex];
assert(r.end>44000&&r.end<46000&&m>33000&&m<36000);
assert.deepEqual(Array.from(r.at(m)),[42.389887,42.439372]);
assert.equal(r.project([42.4561337,42.5276341]),null); // visitor centre ≠ junction
assert.equal(r.project([42.4544745,42.5491065]),null); // canyon ≠ junction
const markers=[{id:'okatse',kind:'turnoff',m},{id:'martvili',kind:'finish',m:r.end}];
assert.equal(p.nextMarker(r,markers,m-620).marker.id,'okatse');
assert.equal(p.nextMarker(r,markers,m).phase,'here');
assert.notEqual(p.nextMarker(r,markers,m+160)?.marker.id,'okatse');
let prev=null;
for(let x=0;x<=r.end;x+=27){
 const found=r.project(r.at(x),prev,1);assert(found!==null&&Math.abs(found-x)<1.2);prev=found;
}
console.log('PASS: OSM junction matches exact polyline; no canyon or visitor-centre match; progress resolves across the whole western corridor.')
