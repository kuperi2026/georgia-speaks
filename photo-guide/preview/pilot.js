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
function info(){
 let n=index+1,box=el('nextInfo');
 if(n>=S.length){box.textContent=tr('გერგეტი · ბოლო გაჩერება','Gergeti · Final stop','Гергети · Конечная остановка');return}
 let length=S[n].km-S[index].km,ratio=1,direct=loc?gap(loc,pos(n)):0;
 if(loc)ratio=direct/gap(pos(index),pos(n));
 let estimate=ratio<=1.35?'≈ '+km(Math.max(direct,length*ratio))+' · '+min(mins[n]*ratio):'';
 let label=loc?tr('GPS · შემდეგი ამბავი','GPS · Next story','GPS · Далее'):tr('გეგმით · შემდეგი ამბავი','Planned · Next story','По плану · Далее');
 box.innerHTML=label+'<br><b>'+S[n].name[lang]+' &nbsp; '+estimate+'</b><br><small>'+(loc?tr('პირდაპირი მანძილი ','Direct distance ','По прямой ')+km(direct)+' · ':'')+tr('საცობებისა და გაჩერებების გარეშე','No traffic or stops included','Без пробок и остановок')+'</small>'
}
function show(n,scroll=false){
 index=n;let s=S[n];el('cover').src=photo(n);el('cover').alt=s.name[lang];put('number',(n+1)+' / 11 · '+km(s.km)+(n===4?' · 1870s':''));put('place',s.name[lang]);
 put('summary',s.brief[lang]);put('question',s.question[lang]);put('storyText',s.story[lang]);el('full').open=false;
 el('extra').hidden=!s.feedImage&&s.photos.length===1;el('extra').src=s.feedImage||photo(s.photos[1]??n);put('photoCredit',s.credit||'');
 el('prev').disabled=n===0;el('next').disabled=n===10;info();
 el('browse').replaceChildren();S.forEach((x,j)=>{const b=document.createElement('button'),im=new Image();im.src=photo(j);im.alt='';b.append(im,(j+1)+' · '+x.name[lang]);b.className=n===j?'sel':'';b.onclick=()=>jump(j);el('browse').append(b)});
 if(scroll)el('photos').scrollIntoView({block:'start'})
}
function jump(j){if(live)toggleGPS();show(j,true);choose(anchors[j],true)}
function gpsText(){put('gps',live?tr('GPS-ის გათიშვა','Stop GPS','Отключить GPS'):tr('GPS-ის ჩართვა','Start GPS','Включить GPS'));put('status',live?(loc?tr('GPS ჩართულია','GPS active','GPS активен'):tr('ველოდებით მდებარეობას','Locating…','Поиск GPS…')):tr('საორიენტაციო რუკა · მძღოლმა წაიკითხოს მხოლოდ გაჩერებისას.','Overview only · Drivers should read while parked.','Обзорная карта · Читайте на стоянке.'))}
function updateFix(x,y){loc=[x,y];stamp=Date.now();if(follow){center=loc;zoom=Math.max(zoom,8)}gpsText();info();list();draw()}
window.nativeState=(n,on,p,ps,status,x,y,valid)=>{
 live=on;if(!on||!valid)loc=null;
 if(on&&n>=0&&n<11&&tracking!==n){tracking=n;show(n);choose(anchors[n],false)}
 if(valid&&on)updateFix(x,y);else{gpsText();info();list();draw()}
 if(['precision','service-error','gps-off'].includes(status))put('status',tr('გადაამოწმე GPS და მდებარეობის ნებართვა','Check location permissions and GPS','Проверьте разрешения GPS'))
};
function toggleGPS(){
 if(window.TourAndroid){follow=true;tracking=-1;window.TourAndroid.command(live?'stop':'start',index,lang);return}
 if(!navigator.geolocation){put('status','GPS unavailable');return}
 if(live){navigator.geolocation.clearWatch(tracking);tracking=-1;live=false;loc=null;gpsText();info();list();draw();return}
 live=follow=true;gpsText();tracking=navigator.geolocation.watchPosition(p=>{
 if(!live||p.coords.accuracy>90||Date.now()-p.timestamp>15000)return;
 updateFix(p.coords.latitude,p.coords.longitude);
 if(index<10&&gap(loc,pos(index+1))<.25)show(index+1)
 },()=>{if(live)toggleGPS();put('status',tr('GPS მიუწვდომელია','GPS unavailable','GPS недоступен'))},{enableHighAccuracy:true,maximumAge:0})
}
setInterval(()=>{if(loc&&Date.now()-stamp>20000){loc=null;gpsText();info();list();draw()}},5000)
const canvas=el('canvas'),ctx=canvas.getContext('2d');
let w=360,h=365,f=1;
function xy(a){return [w/2+(a[1]-center[1])*.742*f,h/2-(a[0]-center[0])*f]}
function draw(){
 w=canvas.clientWidth||360;h=canvas.clientHeight||365;f=Math.min((w-32)/.55,(h-30)/1.06)*zoom;
 canvas.width=w*2;canvas.height=h*2;ctx.scale(2,2);ctx.lineJoin='round';
 let current=-1;for(const [kind,path] of roads){
 if(kind===0&&zoom<3)continue;
 if(current!==kind){if(current>=0)ctx.stroke();ctx.beginPath();current=kind;ctx.lineWidth=[.8,1.4,1.6,2.6][kind];ctx.strokeStyle=['#c0c8b9','#a5a798','#7faebd','#c87642'][kind]}
 let [x,y]=xy(path[0]);ctx.moveTo(x,y);for(let z=1;z<path.length;z++)ctx.lineTo(...xy(path[z]))
 }ctx.stroke();markers=[];
 function dot(x,y,r,c){ctx.fillStyle=c;ctx.strokeStyle='white';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke()}
 for(let p of [...items.filter(o=>o.j!==chosen),items[chosen]]){
 let [x,y]=xy(p.xy);if(x<0||x>w||y<0||y>h)continue;
 markers.push({x,y,p});let sel=p.j===chosen;
 dot(x,y,sel?9:zoom>5?6:4,p.ad?'#aa491b':sel?'#0f332b':'#28735d');
 if(sel||p.ad||[0,21,30,39].includes(p.j)&&zoom<4){
 let str=(p.ad?ad()+' · ':'')+title(p).split(',')[0].slice(0,25);ctx.font='bold 12px sans-serif';let mw=ctx.measureText(str).width;let at=Math.max(4,Math.min(w-mw-6,x+9)),top=Math.max(16,y-9);
 ctx.fillStyle='#fffef6ee';ctx.fillRect(at-3,top-13,mw+6,18);ctx.fillStyle=p.ad?'#97380b':'#143d32';ctx.fillText(str,at,top)}
 }
 if(loc)dot(...xy(loc),7,'#235bd3')
}
function choose(j,focus){
 chosen=j;let p=items[j],panel=el('pin');panel.replaceChildren();
 let b=document.createElement('b');b.textContent=(p.ad?ad()+' · ':'')+title(p);if(p.ad)b.className='ad';panel.append(b,document.createElement('br'),type(p)+' · ≈ '+p.xy.join(', '));
 if(p.description)panel.append(document.createElement('br'),p.ad||lang==='ka'?p.description:p.en);
 if(p.feedImage){let im=new Image();im.src=p.feedImage;im.alt=title(p);im.style.width='100%';let credit=document.createElement('small');credit.className='legal';credit.textContent=p.credit;panel.append(im,credit)}
 let n=anchors.indexOf(j);if(n>=0){let button=document.createElement('button');button.className='plain';button.textContent=tr('ფოტო და ისტორია','Photo & story','Фото и история');button.onclick=()=>jump(n);panel.append(document.createElement('br'),button)}
 if(focus){follow=false;center=p.xy;zoom=Math.max(zoom,23)}
 draw()
}
function list(){
 let search=el('query').value.toLowerCase().trim();el('places').replaceChildren();
 let a=items.filter(p=>[p.name,p.mapName,type(p)].join(' ').toLowerCase().includes(search));if(loc)a.sort((a,b)=>gap(loc,a.xy)-gap(loc,b.xy));
 for(let p of a){let b=document.createElement('button');b.className='poi'+(p.ad?' ad':'');b.textContent=(p.ad?ad()+' · ':p.j+1+'. ')+title(p);let sub=document.createElement('span');sub.textContent=type(p)+(loc?' · '+km(gap(loc,p.xy))+tr(' პირდაპირ',' direct',' по прямой'):'');b.append(sub);b.onclick=()=>{choose(p.j,true);el('canvas').scrollIntoView({block:'center'})};el('places').append(b)}
 if(loc){let near=items.filter(p=>!p.ad).sort((a,b)=>gap(loc,a.xy)-gap(loc,b.xy))[0];put('nearby',tr('ახლოს · ','Nearby · ','Рядом · ')+title(near)+' · '+km(gap(loc,near.xy))+tr(' პირდაპირ',' direct',' по прямой'))}else put('nearby','');
 if(!a.length)put('places',tr('ვერ მოიძებნა','No matches','Нет результатов'))
}
let drag=null;
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,center];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!drag)return;let dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(Math.hypot(dx,dy)>5){follow=false;center=[drag[2][0]+dy/f,drag[2][1]-dx/(.742*f)];draw()}};
canvas.onpointerup=e=>{if(!drag)return;let click=Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6;drag=null;if(!click)return;let rect=canvas.getBoundingClientRect(),dist=m=>Math.hypot(e.clientX-rect.left-m.x,e.clientY-rect.top-m.y);let m=markers.slice().sort((a,b)=>dist(a)-dist(b))[0];if(m&&dist(m)<20)choose(m.p.j,true)};
canvas.onpointercancel=()=>drag=null;
el('plus').onclick=()=>{zoom=Math.min(600,zoom*2);draw()};el('minus').onclick=()=>{zoom=Math.max(1,zoom/2);draw()};el('all').onclick=()=>{center=[42.215,44.642];follow=false;zoom=1;draw()};
el('prev').onclick=()=>jump(index-1);el('next').onclick=()=>jump(index+1);el('gps').onclick=toggleGPS;
el('goMap').onclick=()=>{if(loc){follow=true;center=loc;zoom=12;draw()}el('mapbox').scrollIntoView()};
el('goList').onclick=()=>el('kazbegi-catalog').scrollIntoView();el('query').oninput=list;
function render(){
 document.documentElement.lang=lang;el('language').value=lang;
 put('tag',tr('გამარჯობა!','Gamarjoba!','Гамарджоба!'));put('title',tr('თბილისი — ყაზბეგი','Tbilisi to Kazbegi','Тбилиси — Казбеги'));
 put('subtitle',tr('11 ფოტოამბავი · 59 ადგილი','11 photo stories · 59 places','11 фотоисторий · 59 мест')+' · ≈ '+km(160));
 put('prev',tr('წინა','Previous','Назад'));put('next',tr('შემდეგი','Next','Далее'));put('goMap',tr('რუკა და GPS','Map & GPS','Карта и GPS'));put('goList',tr('59 ადგილი','59 places','59 мест'));put('mapTitle',tr('გზაზე და მის გარშემო','Along the road','Вдоль дороги'));put('all',tr('მთელი გზა','Full route','Весь путь'));
 for(const id of ['goList','subtitle'])put(id,el(id).textContent.replace('59',String(items.filter(p=>!p.ad).length)));
 el('query').placeholder=tr('მოძებნე ადგილი','Find a place','Поиск места');show(index);gpsText();choose(chosen,false);list()
}
el('language').onchange=e=>{lang=e.target.value;try{localStorage.setItem('gs-language',lang)}catch{}render()};window.addEventListener('resize',draw);render();
