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
console.log('route metres',marks.map(Math.round))
let start=marks[5]-6000;
console.log([0,10,20,30,40,50].map(d=>remaining(project(atRoad(start+d))).left))
`,{console,assert,mins:[0,30,36,12,24,45,10,7,9,25,15]})
