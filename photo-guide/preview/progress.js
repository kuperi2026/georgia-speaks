// Linear referencing along the selected northbound road, in metres.
const chain=[0],segments=[];
for(let j=1;j<highway.length;j++){
 const [y,x]=highway[j-1],b=highway[j],scale=111195*Math.cos((y+b[0])*Math.PI/360);
 const dx=(b[1]-x)*scale,dy=(b[0]-y)*111195,length=Math.hypot(dx,dy);
 segments.push({x,y,dx,dy,scale,length});chain.push(chain[j-1]+length);
}
const marks=waypoints.map(k=>chain[k]),finish=marks[10];
function atRoad(m){
 let a=0,b=chain.length-1;
 while(b-a>1){const k=(a+b)>>1;if(chain[k]<=m)a=k;else b=k}
 const t=(m-chain[a])/(chain[b]-chain[a]||1);
 return highway[a].map((x,j)=>x+(highway[b][j]-x)*t)
}
function project(point,previous=null,seconds=0){
 let best=null,score=Infinity;
 for(let j=0;j<segments.length;j++){
  const {x,y,dx,dy,scale,length}=segments[j],a=(point[1]-x)*scale,b=(point[0]-y)*111195;
  if(!length||Math.abs(a)>length+95||Math.abs(b)>length+95)continue;
  const t=Math.min(1,Math.max(0,(a*dx+b*dy)/(length*length)));
  const error=Math.hypot(a-t*dx,b-t*dy),m=chain[j]+t*length;
  if(error>85)continue;
  let penalty=0;
  if(previous!==null&&seconds<20){
   let delta=m-previous;
   if(Math.abs(delta)>100+seconds*50)continue;
   penalty=Math.abs(delta)*.035+Math.max(0,-delta-8)*.3;
  }
  if(error+penalty<score){best=m;score=error+penalty}
 }
 return best
}
function chapterAt(m){
 let j=0;while(j<10&&m>=marks[j+1]-15)j++;return j
}
function remaining(m){
 const j=chapterAt(m),next=Math.min(j+1,10),left=Math.max(0,marks[next]-m);
 const eta=j===10?0:mins[next]*left/(marks[next]-marks[j]);
 return {j,next,left,eta,end:Math.max(0,finish-m),endTime:eta+mins.slice(next+1).reduce((a,b)=>a+b,0)}
}
// Use route metres, not compass bearing (the highway doubles back at hairpins).
// Hold the current direction through noise or a short GPS gap. Only a sequence
// of fresh, accurate fixes with real net travel can change it.
function roadDirection(state,m,t,accuracy){
 const reversing=state?.reversing??false;
 if(!Number.isFinite(accuracy)||accuracy<0||accuracy>35)return state;
 const baseline={reversing,anchor:m,extreme:m,samples:0,at:t,accuracy};
 if(state?.anchor==null||t-state.at>20000)return baseline;
 if(t<=state.at)return state;
 const sign=reversing?1:-1;
 const sinceAnchor=sign*(m-state.anchor);
 if(sinceAnchor<=0)return baseline;
 if(Math.round(sign*(m-state.extreme))<5)return {...state,at:t};
 const samples=state.samples+1;
 if(samples>=3&&Math.round(sinceAnchor)>=Math.max(45,state.accuracy+accuracy)){
  return {...baseline,reversing:!reversing}
 }
 return {...state,extreme:m,samples,at:t}
}
let roadM=null,displayM=null,motion=0,travelAt=0,direction=null;
function clearRoad(keepDirection=false){
 cancelAnimationFrame(motion);roadM=displayM=null;travelAt=0;
 direction=keepDirection&&direction?.reversing?{reversing:true}:null
}
function meter(n){
 return n>=1000?(n/1000).toFixed(2)+tr(' კმ',' km',' км'):Math.round(n)+tr(' მ',' m',' м')
}
// These are markers on the known pilot road, not entrances or parking pins.
function nearbyRoadStory(m){
 const j=chapterAt(m),r=remaining(m);
 if(m>=marks[j]-15&&m<=marks[j]+110)return {stop:j,phase:'here'};
 if(r.j===10)return null;
 if(r.left<=420)return {stop:r.next,phase:'near'};
 if(r.eta<=5)return {stop:r.next,phase:'soon',mins:Math.max(1,Math.ceil(r.eta))};
 return null
}
function driveStory(){
 const card=el('roadStory'), preview=live&&loc&&displayM!==null&&!direction?.reversing?nearbyRoadStory(displayM):null;
 card.hidden=!preview;
 if(!preview){delete card.dataset.stop;return}
 const {stop,phase,mins:minutes}=preview,s=S[stop],title=s.name[lang],brief=s.brief[lang]||'';
 const sentences=brief.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/gu)||[];
 let intro=sentences[0]?.trim()||brief;
 // A very short lead such as “Mtskheta is ahead” only repeats the heading.
 if(intro.length<42&&sentences[1])intro=(intro+' '+sentences[1].trim());
 if(intro.length>145)intro=intro.slice(0,142).replace(/\s+\S*$/u,'')+'…';
 const label=phase==='here'?tr('ამ ნიშნულთან ხარ','At this landmark','Вы у этой отметки'):phase==='near'?tr('უახლოვდები','Approaching','Вы приближаетесь'):tr('წინ · ≈ ','Ahead · ≈ ','Впереди · ≈ ')+min(minutes);
 const set=(id,value)=>{if(el(id).textContent!==value)put(id,value)};
 card.dataset.stop=String(stop);
 set('roadStoryTitle',title);set('roadStoryIntro',intro);set('roadStoryState',label);
 set('roadStoryOpen',tr('ამბის წაკითხვა','Read the story','Читать историю'));
 const image=el('roadStoryPhoto'),url=photo(stop);
 if(image.getAttribute('src')!==url)image.src=url;
}
function driveInfo(){
 driveStory();
 const box=el('nextInfo'),panel=el('roadLive');box.hidden=live;
 if(live&&(!loc||displayM===null)){
  panel.hidden=false;
  panel.textContent=box.textContent=loc?tr('მარშრუტის გარეთ · მანძილი უცნობია','Off route · distance unavailable','Вне маршрута · расстояние неизвестно'):tr('ველოდებით GPS სიგნალს','Waiting for GPS','Поиск GPS');
  return
 }
 if(live&&direction?.reversing){
  panel.hidden=false;
  panel.textContent=box.textContent=tr('მარშრუტის საპირისპირო მიმართულებით მოძრაობ','Traveling opposite the selected route','Вы движетесь в обратном направлении');
  return
 }
 const m=live?displayM:marks[index],r=remaining(m);
 const dest=r.j===10?tr('გერგეტი · ბოლო გაჩერება','Gergeti · Final stop','Гергети · Конечная остановка'):S[r.next].name[lang]+' · '+meter(r.left)+' · ≈ '+min(r.eta);
 const label=live?tr('GPS · შემდეგი გაჩერება','GPS · Next stop','GPS · Следующая остановка'):tr('გეგმით · შემდეგი გაჩერება','Planned · Next stop','По плану · Далее');
 let text='<small>'+(r.j===10?'100%':label)+'</small><br><b>'+dest+'</b><br><progress max="'+finish+'" value="'+m+'"></progress>';
 if(r.j<10)text+='<small>'+tr('გერგეტამდე','To Gergeti','До Гергети')+' · '+meter(r.end)+' · ≈ '+min(r.endTime)+'</small>';
 box.innerHTML=text;panel.hidden=!live;if(live)panel.innerHTML=text
}
function moveRoad(raw,accuracy,fixTime){
 const now=performance.now(),delay=travelAt?(now-travelAt)/1000:30;
 let target=project(raw,roadM,delay);
 if(target===null){clearRoad(true);if(follow)center=raw;return}
 direction=roadDirection(direction,target,fixTime,accuracy);
 if(roadM!==null&&delay<20&&target<roadM&&target>roadM-12)target=roadM;
 if(roadM!==null&&Math.abs(target-roadM)<3)target=roadM;
 let start=displayM;roadM=target;travelAt=now;cancelAnimationFrame(motion);
 if(follow)zoom=Math.max(zoom,60);
 function paint(m){
  displayM=m;if(follow)center=atRoad(m);
  const chapter=chapterAt(m);
  if(!direction?.reversing&&index!==chapter&&el('stopPane').hidden){show(chapter,false);if(follow)choose(anchors[chapter],false)}
  driveInfo()
 }
 if(start===null||delay>8||Math.abs(target-start)>200||Math.abs(target-start)<2){paint(target);return}
 const duration=Math.min(1050,Math.max(200,delay*850));let last=0;
 function step(time){
  if(!live||!loc)return;
  let t=Math.max(0,Math.min(1,(time-now)/duration));
  if(t===1||time-last>=60){paint(start+(target-start)*t);draw();last=time}
  if(t<1)motion=requestAnimationFrame(step)
 }
 motion=requestAnimationFrame(step)
}
function paintRoad(ctx,xy){
 const m=loc?displayM:null;
 const split=m===null?0:chain.findIndex(v=>v>=m);
 function trace(start,end,color,before,after){
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=4.5;
  let begun=false;
  function add(pt){const [x,y]=xy(pt);if(begun)ctx.lineTo(x,y);else ctx.moveTo(x,y);begun=true}
  if(before)add(before);for(let k=start;k<end;k++)add(highway[k]);if(after)add(after);ctx.stroke()
 }
 const current=m===null?null:atRoad(m);
 if(current)trace(0,split,'#899995',null,current);
 trace(split,highway.length,'#1362bc',current,null)
}
