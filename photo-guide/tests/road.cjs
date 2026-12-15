const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=['highway','progress'].map(n=>fs.readFileSync('preview/'+n+'.js','utf8')).join('\n');
vm.runInNewContext(code+`
let prev=null;
for(let n=0;n<=finish;n+=25){
 const fix=project(atRoad(n),prev,1);assert(fix!==null);assert(Math.abs(fix-n)<1);assert(remaining(fix).end<=remaining(prev||0).end+.01);prev=fix;
}
assert(project([41,43])===null);
assert(remaining(finish).end===0);
assert(marks.every((m,i)=>chapterAt(m)===i))
function replay(offsets,accuracy=10,state=null,startTime=1000){
 let prev=null;
 return offsets.map((offset,i)=>{
  const m=marks[5]-2000+offset;
  const fix=project(atRoad(m),prev,1);
  assert(fix!==null && Math.abs(fix-m)<1,'a U-turn still matches the same road');
  prev=fix;
  state=roadDirection(state,fix,startTime+i*1000,accuracy);
  return !!state?.reversing
 });
}
const trip=replay([0,25,50,75,100,75,50,25,0,-25,-50,-25,0,25,50]);
assert.deepStrictEqual(trip,[false,false,false,false,false,false,false,true,true,true,true,true,true,false,false]);
assert(replay([0,6,-7,8,-8,4,-4,7,-7,0]).every(x=>!x),'stationary jitter');
assert(replay([0,25,50,75,50,25,0,-25],70).every(x=>!x),'low-accuracy fixes cannot classify direction');
assert(replay([100,75,50],10).every(x=>!x),'two backward steps alone are not enough');
assert(replay([100,95,90,85,80,75,70,65,60,55,50]).at(-1),'slow reverse is detectable');
const reverse={...roadDirection(null,0,1000,10),reversing:true};
assert(roadDirection(reverse,90,22000,10).reversing,'gap resets evidence, not the last confident direction');
assert.strictEqual(roadDirection(reverse,90,1000,10),reverse,'a duplicate fix does not count');
console.log('PASS: forward, U-turn and recovery, slow reverse, jitter, rough fixes, stale evidence');
assert.equal(nearbyRoadStory(marks[1]-8000),null);
assert.equal(nearbyRoadStory(marks[1]-2500).phase,'soon');
assert.equal(nearbyRoadStory(marks[1]-300).phase,'near');
assert.equal(nearbyRoadStory(marks[1]).phase,'here');
assert.equal(nearbyRoadStory(marks[1]+80).stop,1);
assert.equal(nearbyRoadStory(marks[1]+180),null);
assert.equal(nearbyRoadStory(finish-100).stop,10);
assert(Math.abs(remaining(5000,1).end-(marks[1]-5000))<.01);
assert(remaining(10000,1).end<remaining(5000,1).end);
assert.equal(remaining(marks[1],1).next,1);
assert.equal(remaining(marks[1],1).endTime,0);
roadPlan='mtskheta';
assert.equal(nearbyRoadStory(marks[1]+80).stop,1);
assert.equal(nearbyRoadStory(marks[1]+180),null);
roadPlan='full';
console.log('route metres',marks.map(Math.round))
let start=marks[5]-6000;
console.log([0,10,20,30,40,50].map(d=>remaining(project(atRoad(start+d))).left))
`,{console,assert,mins:[0,30,36,12,24,45,10,7,9,25,15]})
