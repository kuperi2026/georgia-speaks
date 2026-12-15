'use strict';
const el=id=>document.getElementById(id),S=window.STOPS,anchors=[0,4,20,21,24,30,31,32,33,39,42],mins=[0,30,36,12,24,45,10,7,9,25,15];
let lang='ka',index=0,live=false,loc=null,stamp=0,tracking=-1,chosen=0,center=[42.215,44.642],zoom=1,markers=[],follow=true;
try{let v=localStorage.getItem('gs-language');if(['ka','en','ru'].includes(v))lang=v}catch{}
const tr=(ka,en,ru)=>({ka,en,ru})[lang],put=(id,s)=>el(id).textContent=s,km=x=>(x<10?+x.toFixed(1):Math.round(x))+tr(' კმ',' km',' км'),min=x=>Math.ceil(x)+tr(' წთ',' min',' мин'),gap=(u,v)=>Math.hypot((u[0]-v[0])*111.2,(u[1]-v[1])*82.4),pos=i=>coords[anchors[i]],photo=n=>window.PHOTOS?.[n]||'photos/'+n+'.jpg';
const items=KAZBEGI_CATALOG.flatMap(g=>g.places).map((p,j)=>({...p,xy:coords[j],j}));
function addPartners(data,day=new Date().toISOString().slice(0,10)){
 for(const p of data){
 if(!p||!['hotel','food','shop','tour','other'].includes(p.type)||!p.name||typeof p.name!=='string'||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||p.lat<41.65||p.lat>42.76||p.lon<44.31||p.lon>44.98||p.enabled!==true||!/^\d{4}-\d{2}-\d{2}$/.test(p.from)||!/^\d{4}-\d{2}-\d{2}$/.test(p.to)||day<p.from||day>p.to)continue;
 items.push({name:p.name,mapName:p.name,description:String(p.description||''),xy:[p.lat,p.lon],mode:p.type,ad:true,j:items.length})
 }
}
addPartners(window.PARTNERS||[]);
const title=p=>lang==='ka'?p.name:p.mapName,ad=()=>tr('რეკლამა','Sponsored','Реклама');
function type(p){
 if(p.ad)return ad()+' · '+p.mode;
 const label={hike:['საფეხმავლო','Hike','Пешком'],branch:['გადასახვევი','Detour','Ответвление'],drive:['გზაზე','Roadside','По дороге'],city:['ქალაქში','City','Город'],visit:['მოსანახულებელი','Visit','Посещение'],manual:['დასაწყისი','Start','Старт']}[p.mode];return label?tr(...label):''
}
function info(){driveInfo()}
function show(n,scroll=false){
 index=n;let s=S[n];el('cover').src=photo(n);el('cover').alt=s.name[lang];put('number',(n+1)+' / 11 · '+km(marks[n]/1000)+(n===4?' · 1870s':''));put('place',s.name[lang]);
 put('summary',s.brief[lang]);put('question',s.question[lang]);put('storyText',s.story[lang]);el('full').open=false;
 el('extra').hidden=!s.feedImage&&s.photos.length===1;el('extra').src=s.feedImage||photo(s.photos[1]??n);el('extra').alt=s.name[lang];put('photoCredit',s.credit||'');
 el('prev').disabled=n===0;el('next').disabled=n===10;info();
 el('browse').replaceChildren();S.forEach((x,j)=>{const b=document.createElement('button'),im=new Image();im.src=photo(j);im.alt='';b.append(im,(j+1)+' · '+x.name[lang]);b.className=n===j?'sel':'';b.onclick=()=>jump(j);el('browse').append(b)});
 if(scroll){window.openGuideView?.('stops');el('photos').scrollIntoView({block:'start'})}
}
function jump(j){show(j,true);if(!live)choose(anchors[j],false)}
function showPinOnMap(j){window.openGuideView?.('map');choose(j,true);el('pin').scrollIntoView({block:'nearest'});}
function selectRoadPlan(id){
 if(!['full','mtskheta','western'].includes(id)||id==='western'&&!window.WesternJourney)return;
 if(id!==roadPlan){
  roadPlan=id;clearRoad();follow=true;
  center=atRoad(marks[routeEnd()]/2);zoom=id==='mtskheta'?5:1;
  index=0;chosen=0;
  if(live&&loc)moveRoad(loc);
 }
 window.openGuideView?.('map');render();draw()
}
function renderShortRouteCards(){
 const short=roadPlan==='mtskheta',d=el('shortRouteInfo');d.hidden=!short;
 if(!short)return;
 put('shortRouteHeading',tr('რა ვნახოთ გზად და მცხეთაში','What to see on the way and in Mtskheta','Что посмотреть по пути и в Мцхете'));
 const box=el('shortRouteCards');box.replaceChildren();
 const sections=[
  [tr('თბილისში · გამგზავრებამდე','In Tbilisi · before departure','В Тбилиси · перед выездом'),[0,1,2,3]],
  [tr('გზად და მცხეთაში','On the way and in Mtskheta','По дороге и в Мцхете'),[4,7,8]],
  [tr('ცალკე გადასახვევები · GPS ტურის გარეთ','Optional detours · outside this GPS tour','Отдельные поездки · вне этого GPS-маршрута'),[5,6,9,10,11]]
 ];
 for(const [label,indices] of sections){
  const h=document.createElement('h3');h.textContent=label;box.append(h);
  for(const j of indices){
   const b=document.createElement('button');b.type='button';b.className='poi';
   b.textContent=title(items[j]);b.onclick=()=>showPinOnMap(j);box.append(b)
  }
 }
}
function gpsText(){
 put('gps',live?tr('GPS-ის გათიშვა','Stop GPS','Отключить GPS'):tr('GPS-ის ჩართვა','Start GPS','Включить GPS'));
 el('gps').setAttribute('aria-pressed',String(live));el('followMe').hidden=!live;
 put('status',live?(loc?tr('GPS ჩართულია · დრო სავარაუდოა','GPS on · Times are estimates','GPS включён · Время примерное'):tr('ველოდებით მდებარეობას','Getting your location…','Определяем местоположение…')):tr('GPS გამორთულია · რუკა მაინც მუშაობს','GPS off · You can still browse','GPS выключен · Карта доступна'));
}
let lastNativeFix=0;
function updateFix(x,y,accuracy,fixTime){loc=[x,y];stamp=Date.now();moveRoad(loc,accuracy,fixTime);gpsText();info();list();draw()}
window.nativeState=(n,on,p,ps,status,x,y,valid,accuracy,fixTime)=>{
 live=on;if(!on||!valid){loc=null;clearRoad(on);if(!on)lastNativeFix=0}
 if(valid&&on){
  if(fixTime!==undefined&&fixTime<=lastNativeFix)return;
  if(fixTime!==undefined)lastNativeFix=fixTime;
  updateFix(x,y,accuracy,fixTime??performance.now())
 }else{gpsText();info();list();draw()}
 if(['precision','service-error','gps-off'].includes(status))put('status',tr('გადაამოწმე GPS და მდებარეობის ნებართვა','Check location permissions and GPS','Проверьте разрешения GPS'))
};
function toggleGPS(){
 if(typeof window.TourAndroid?.command==='function'){follow=true;tracking=-1;window.TourAndroid.command(live?'stop':'start',index,lang);return}
 if(!navigator.geolocation){put('status','GPS unavailable');return}
 if(live){navigator.geolocation.clearWatch(tracking);tracking=-1;live=false;loc=null;clearRoad();gpsText();info();list();draw();return}
 live=follow=true;gpsText();tracking=navigator.geolocation.watchPosition(p=>{
 if(!live||p.coords.accuracy>90||Date.now()-p.timestamp>15000)return;
 updateFix(p.coords.latitude,p.coords.longitude,p.coords.accuracy,p.timestamp);

 },()=>{if(live)toggleGPS();put('status',tr('GPS მიუწვდომელია','GPS unavailable','GPS недоступен'))},{enableHighAccuracy:true,maximumAge:0})
}
setInterval(()=>{if(loc&&Date.now()-stamp>20000){loc=null;clearRoad(live);gpsText();info();list();draw()}},5000)
const canvas=el('canvas'),ctx=canvas.getContext('2d');
const bounded=roads.map(([k,path])=>{
 let lo=90,hi=-90,west=180,east=-180;
 for(const [y,x] of path){lo=Math.min(lo,y);hi=Math.max(hi,y);west=Math.min(west,x);east=Math.max(east,x)}
 return [k,path,lo,hi,west,east]
});
let w=360,h=365,f=1;
function xy(a){return [w/2+(a[1]-center[1])*.742*f,h/2-(a[0]-center[0])*f]}
function draw(){
 w=canvas.clientWidth||360;h=canvas.clientHeight||365;f=Math.min((w-32)/.55,(h-30)/1.06)*zoom;
 if(canvas.width!==w*2||canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2}ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h);ctx.beginPath();ctx.lineJoin='round';
 let current=-1;for(const [kind,path,lo,hi,west,east] of bounded){if(hi<center[0]-h/f||lo>center[0]+h/f||east<center[1]-w/f||west>center[1]+w/f)continue;
 if(kind===0&&zoom<3)continue;
 if(current!==kind){if(current>=0)ctx.stroke();ctx.beginPath();current=kind;ctx.lineWidth=[.8,1.4,1.6,2.6][kind];ctx.strokeStyle=['#c0c8b9','#a5a798','#7faebd','#c87642'][kind]}
 let [x,y]=xy(path[0]);ctx.moveTo(x,y);for(let z=1;z<path.length;z++)ctx.lineTo(...xy(path[z]))
 }ctx.stroke();paintRoad(ctx,xy);markers=[];
 function dot(x,y,r,c){ctx.fillStyle=c;ctx.strokeStyle='white';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke()}
 for(let p of [...items.filter(o=>o.j!==chosen),items[chosen]]){
 let [x,y]=xy(p.xy);if(x<0||x>w||y<0||y>h)continue;
 markers.push({x,y,p});let sel=p.j===chosen;
 dot(x,y,sel?9:zoom>5?6:4,p.ad?'#aa491b':sel?'#0f332b':'#28735d');
 const anchor=anchors.indexOf(p.j);
 if(sel||p.ad||[0,3,5,9].includes(anchor)&&zoom<4){
  let full=(p.ad?ad()+' · ':'')+(anchor>=0?S[anchor].name[lang]:title(p)).split(',')[0];
  ctx.font='bold 12px sans-serif';
  const cap=Math.max(50,Math.min(175,w*.54));
  let str=full;
  while(str.length>1&&ctx.measureText(str).width>cap)str=str.slice(0,-1);
  if(str!==full)str=str.slice(0,-1)+'…';
  const mw=ctx.measureText(str).width,limit=w-(y>h*.72?56:5);
  const at=Math.max(6,Math.min(limit-mw-6,x+10)),top=Math.max(17,y-10);
  ctx.fillStyle='#fffef6ee';ctx.fillRect(at-4,top-13,mw+8,19);ctx.fillStyle=p.ad?'#97380b':'#143d32';ctx.fillText(str,at,top)
 }

 }
 if(loc)dot(...xy(displayM===null?loc:atRoad(displayM)),8,'#235bd3')
}
function choose(j,focus){
 chosen=j;let p=items[j],panel=el('pin');panel.replaceChildren();
 let typeLabel=document.createElement('small');typeLabel.className='meta-tag';typeLabel.textContent=type(p);
 let heading=document.createElement('h3');heading.textContent=title(p);if(p.ad)heading.className='ad';panel.append(typeLabel,heading);
 const desc=p.ad||lang==='ka'?p.description:p.en;
 if(desc){const text=document.createElement('p');text.textContent=desc;panel.append(text)}
 const n=anchors.indexOf(j);
 if(p.feedImage||n>=0){let im=new Image();im.src=p.feedImage||photo(n);im.alt=title(p);panel.append(im);if(p.credit){let credit=document.createElement('small');credit.className='legal';credit.textContent=p.credit;panel.append(credit)}}
 if(n>=0){let button=document.createElement('button');button.className='plain';button.textContent=tr('ფოტო და ისტორია','Photo & story','Фото и история');button.onclick=()=>jump(n);panel.append(button)}
 if(focus){follow=false;center=p.xy;zoom=Math.max(zoom,23)}
 draw()
}
function list(){
 let search=el('query').value.toLowerCase().trim();el('places').replaceChildren();
 let a=items.filter(p=>[p.name,p.mapName,type(p)].join(' ').toLowerCase().includes(search));if(loc)a.sort((a,b)=>gap(loc,a.xy)-gap(loc,b.xy));
 for(let p of a){let b=document.createElement('button');b.className='poi'+(p.ad?' ad':'');b.textContent=(p.ad?ad()+' · ':p.j+1+'. ')+title(p);let sub=document.createElement('span');sub.textContent=type(p)+(loc?' · '+km(gap(loc,p.xy))+tr(' პირდაპირ',' direct',' по прямой'):'');b.append(sub);b.onclick=()=>showPinOnMap(p.j);el('places').append(b)}
 if(loc&&roadPlan!=='western'){let near=items.filter(p=>!p.ad).sort((a,b)=>gap(loc,a.xy)-gap(loc,b.xy))[0];put('nearby',tr('ახლოს · ','Nearby · ','Рядом · ')+title(near)+' · '+km(gap(loc,near.xy))+tr(' პირდაპირ',' direct',' по прямой'))}else put('nearby','');
 if(!a.length)put('places',tr('ვერ მოიძებნა','No matches','Нет результатов'))
}
let drag=null;
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,center];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!drag)return;let dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(Math.hypot(dx,dy)>5){follow=false;center=[drag[2][0]+dy/f,drag[2][1]-dx/(.742*f)];draw()}};
canvas.onpointerup=e=>{if(!drag)return;let click=Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6;drag=null;if(!click)return;let rect=canvas.getBoundingClientRect(),dist=m=>Math.hypot(e.clientX-rect.left-m.x,e.clientY-rect.top-m.y);let m=markers.slice().sort((a,b)=>dist(a)-dist(b))[0];if(m&&dist(m)<20){choose(m.p.j,false);el('pin').scrollIntoView({block:'nearest'})}};
canvas.onpointercancel=()=>drag=null;
el('plus').onclick=()=>{zoom=Math.min(600,zoom*2);draw()};el('minus').onclick=()=>{zoom=Math.max(1,zoom/2);draw()};el('all').onclick=()=>{center=[42.215,44.642];follow=false;zoom=1;draw()};
el('prev').onclick=()=>jump(index-1);el('next').onclick=()=>jump(index+1);el('gps').onclick=toggleGPS;
el('followMe').onclick=()=>{follow=true;if(loc){center=displayM===null?loc:atRoad(displayM);zoom=90;draw()}};
el('query').oninput=list;
el('roadPlanBack').onclick=()=>{if(roadPlan==='western')window.openGuideView?.('country');else selectRoadPlan('full')};
el('roadStoryOpen').onclick=()=>{
 const stop=el('roadStory').dataset.stop;
 if(stop===undefined)return;
 const detail=el('roadStoryDetail');detail.hidden=!detail.hidden;
 if(!detail.hidden)put('roadStoryDetail',S[Number(stop)].story[lang]||S[Number(stop)].story.en);
 el('roadStoryOpen').setAttribute('aria-expanded',String(!detail.hidden));driveStory()
};
function routeHeading(){
 put('title',routeName());
 put('mapDataTitle',tr('რუკის მონაცემები და ლიცენზია','Map data and license','Данные карты и лицензия'));
 put('mapDataNote',tr('საქართველოს OpenStreetMap-ის ამონაწერი: Geofabrik. რუკის მონაცემები ვრცელდება ODbL 1.0 ლიცენზიით.','Georgia extract from OpenStreetMap via Geofabrik. Map data is available under ODbL 1.0.','Данные OpenStreetMap по Грузии получены из Geofabrik и доступны на условиях ODbL 1.0.'));
 put('mapDataFiles',tr('ამ ვერსიაში ჩაშენებული მონაცემები','Data bundled with this version','Данные в этой версии'));
 put('routeBadge',tr('საცდელი მარშრუტი','Pilot route','Пилотный маршрут'));
 el('roadPlanBack').hidden=roadPlan==='full';
 put('roadPlanBack',roadPlan==='western'?tr('მარშრუტების არჩევა','Choose a route','Выбрать маршрут'):tr('თბილისი–ყაზბეგის სრული გზა','Full Tbilisi–Kazbegi route','Полный маршрут Тбилиси — Казбеги'));
 if(roadPlan==='western'){put('subtitle',tr('ხონისა და მათხოჯის გავლით · GPS პილოტი','Via Khoni and Matkhoji · GPS pilot','Через Хони и Матходжи · GPS-пилот'));return}
 put('subtitle',(roadPlan==='mtskheta'?tr('2 ფოტოამბავი','2 photo stories','2 фотоистории'):tr('11 ფოტოამბავი','11 photo stories','11 фотоисторий')+' · '+items.filter(p=>!p.ad).length+tr(' ადგილი',' places',' мест'))+' · ≈ '+km(marks[routeEnd()]/1000));
}
function render(){
 document.documentElement.lang=lang;el('language').value=lang;
 put('tag',tr('უხმო ფოტოგიდი','Silent photo guide','Фотогид без звука'));
 if(window.paintGuideHeading)window.paintGuideHeading();else routeHeading();
 renderShortRouteCards();
 put('prev',tr('წინა ამბავი','Previous story','Предыдущая история'));put('next',tr('შემდეგი ამბავი','Next story','Следующая история'));put('goMap',tr('რუკა','Map','Карта'));put('goList',tr('გაჩერებები','Stops','Остановки'));put('mapTitle',tr('მარშრუტის რუკა','Route map','Карта маршрута'));put('all',tr('მთელი გზა','Full route','Весь маршрут'));
 put('followMe',tr('ჩემი მდებარეობა','My location','Моё местоположение'));put('storyOpen',tr('ისტორიის წაკითხვა','Read the story','Читать историю'));put('quizTitle',tr('შეკითხვა','Question','Вопрос'));put('searchLabel',tr('ადგილის ძიება','Search for a place','Поиск места'));
 el('query').placeholder=tr('მოძებნე ადგილი','Find a place','Поиск места');show(index);gpsText();choose(chosen,false);list()
}
el('language').onchange=e=>{lang=e.target.value;try{localStorage.setItem('gs-language',lang)}catch{}render()};window.addEventListener('resize',draw);render();
