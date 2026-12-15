(() => {
'use strict';
const data=window.WESTERN_DRIVE;
if(!data)return;
const engine=window.JourneyProgress.make(data.points,data.times);
const l=(ka,en,ru)=>({ka,en,ru});
const markers=[
 {id:'kutaisi',kind:'town',i:0,short:l('ქუთაისი','Kutaisi','Кутаиси'),
  title:l('ქუთაისი · მარშრუტის დასაწყისი','Kutaisi · Route start','Кутаиси · Начало маршрута'),
  teaser:l('ქუთაისის ცენტრიდან ხონის გავლით მარტვილისკენ მივდივართ.','This route leaves central Kutaisi for Martvili via Khoni.','Из центра Кутаиси маршрут идёт через Хони в Мартвили.'),
  detail:l('გზად მათხოჯთან ოკაცესკენ გასასვლელს შევხვდებით. ეს გორდისკენ ცალკე განშტოებაა, არა მარტვილის მარშრუტის ნაწილი.','Near Matkhoji, the Gordi road branches off towards Okatse. That is an optional separate trip, not part of the Martvili route.','У Матходжи от маршрута отходит дорога через Горди к Окаце. Это отдельная поездка, а не часть маршрута в Мартвили.')},
 {id:'okatse',kind:'turnoff',i:data.junctionIndex,short:l('ოკაცესკენ','To Okatse','К Окаце'),
  title:l('ოკაცესკენ გადასახვევი','Okatse turn-off','Поворот к Окаце'),
  teaser:l('გორდის გზა აქ გამოეყოფა მარტვილის გზას. კანიონი ამ ნიშნულთან არ არის.','The road to Gordi branches off here. The canyon itself is not at this junction.','Здесь отходит дорога в Горди. Сам каньон находится не у этого перекрёстка.'),
  detail:l('თუ ოკაცეში გაჩერებას გეგმავ, გორდის ვიზიტორთა ცენტრში გადაამოწმე ბილიკის პირობები. საფეხმავლო გზა დადიანების ისტორიულ ტყე-პარკს კვეთს და კლდეზე დაკიდებულ ბილიკამდე მიდის.','If you plan to visit Okatse, ask at the visitor centre in Gordi about trail conditions. The walking route crosses the historic Dadiani Forest Park before reaching the cliffside walkway.','Если планируете посетить Окаце, уточните состояние тропы в визит-центре Горди. Пеший маршрут проходит через исторический лесопарк Дадиани и ведёт к подвесной тропе вдоль скалы.')},
 {id:'martvili',kind:'finish',i:data.points.length-1,short:l('მარტვილი','Martvili','Мартвили'),
  title:l('მარტვილი · ქალაქის ნიშნული','Martvili · Town landmark','Мартвили · Отметка в городе'),
  teaser:l('აბაშის მდინარემ მარტვილის კანიონი გამოკვეთა. ეს გზა ქალაქში მთავრდება, კანიონი კი ცალკე სანახავია.','The Abasha River carved Martvili Canyon. This route ends in town; the canyon is a separate visit.','Река Абаша вырезала каньон Мартвили. Маршрут заканчивается в городе, а каньон стоит запланировать отдельно.'),
  detail:l('თუ კანიონს მოინახულებ, ვიზიტორთა ცენტრში ჰკითხე, რომელი ბილიკია ხელმისაწვდომი. თუ ღია ხედთან მიხვალ, დააკვირდი, როგორ მიედინება წყალი ხავსიან კლდეებს შორის.','If visiting the canyon, check which paths are open at the visitor centre. From an open viewpoint, look for the water flowing between moss-covered rocks.','Если решите посетить каньон, уточните в визит-центре, какие тропы открыты. Со смотровой площадки обратите внимание на воду между покрытыми мхом скалами.')}
].map(m=>({...m,m:engine.chain[m.i]}));
let travelled=null,previousAt=0,dir=null,expanded=null,suggested=null,lastLang=null;
const style=(ids,hidden)=>{for(const id of ids)el(id).hidden=hidden};
const east=['eastMapWrap','eastMapTools','eastMapCredits','eastMapSide'];
const xs=data.points.map(x=>x[1]),ys=data.points.map(x=>x[0]),x0=Math.min(...xs),y0=Math.min(...ys);
const spanX=Math.max(...xs)-x0,spanY=Math.max(...ys)-y0;
const scale=Math.min(332/spanX/.74,190/spanY);
function shape(p){return [200+(p[1]-x0-spanX/2)*scale*.74,130-(p[0]-y0-spanY/2)*scale]}
const path=p=>p.map((a,i)=>(i?'L':'M')+shape(a).map(v=>v.toFixed(2)).join(',')).join(' ');
const svg=(tag)=>document.createElementNS('http://www.w3.org/2000/svg',tag);
function labelText(a){return a[lang]||a.en}
function reset(keepReading=false){travelled=null;previousAt=0;dir=keepReading&&dir?.reversing?{reversing:true}:null;if(!keepReading)expanded=null;suggested=null}
function fix(raw,accuracy,t){
 const now=performance.now(),dt=previousAt?(now-previousAt)/1000:30;
 const estimate=Number.isFinite(accuracy)&&accuracy>70?null:engine.project(raw,travelled,dt);
 if(estimate===null){travelled=null;previousAt=0;dir=dir?.reversing?{reversing:true}:null;return}
 dir=roadDirection(dir,estimate,t,accuracy);previousAt=now;travelled=estimate
}
function render(){
 const on=roadPlan==='western';style(east,on);el('westernJourney').hidden=!on;
 if(!on)return;
 el('roadStory').hidden=true;
 put('journeyMapLabel',tr('ქუთაისი–მარტვილის მონიშნული გზა','Mapped Kutaisi–Martvili corridor','Маршрут Кутаиси — Мартвили'));
 put('journeyAttribution','© OpenStreetMap contributors · ODbL · openstreetmap.org/copyright');
 el('journeyLine').setAttribute('d',path(data.points));
 const active=live&&loc&&travelled!==null;
 const dot=el('journeyDot'),done=el('journeyDone');dot.style.display=active?'':'none';
 if(active){
  const xy=engine.at(travelled),[x,y]=shape(xy);
  dot.setAttribute('cx',x);dot.setAttribute('cy',y);
  const i=engine.chain.findIndex(n=>n>=travelled);
  done.setAttribute('d',path([...data.points.slice(0,Math.max(0,i)),xy]));
 }else done.removeAttribute('d');
 if(lastLang!==lang){
  lastLang=lang;const pin=el('journeyMarkers'),list=el('journeyList');pin.replaceChildren();list.replaceChildren();
  for(const m of markers){
   const [x,y]=shape(data.points[m.i]),c=svg('circle'),tx=svg('text');
   c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',4);pin.append(c);
   tx.setAttribute('x',Math.max(14,Math.min(385,x+(x>200?-8:8))));tx.setAttribute('y',y+(m.id==='okatse'?19:-10));
   tx.setAttribute('text-anchor',x>200?'end':'start');tx.textContent=labelText(m.short);pin.append(tx);
   const b=document.createElement('button');b.type='button';b.className='poi';b.textContent=labelText(m.title);
   b.onclick=()=>{expanded=m;render();el('journeyFull').scrollIntoView({block:'nearest'})};list.append(b)
  }
 }
 const panel=el('roadLive');panel.hidden=false;
 if(!live)panel.textContent=tr('ხონის გავლით · გეგმით ≈ ','Via Khoni · planned ≈ ','Через Хони · по плану ≈ ')+meter(engine.end);
 else if(!loc)panel.textContent=tr('ველოდებით GPS სიგნალს','Waiting for GPS','Поиск GPS');
 else if(!active)panel.textContent=tr('მონიშნული გზის გარეთ · დარჩენილი მანძილი უცნობია','Off the mapped route · remaining distance unavailable','Вне отмеченного маршрута · оставшееся расстояние неизвестно');
 else if(dir?.reversing)panel.textContent=tr('მარშრუტის საპირისპირო მიმართულებით მოძრაობ','Traveling opposite the selected route','Вы движетесь в обратном направлении');
 else panel.textContent=tr('მარტვილამდე: ','To Martvili: ','До Мартвили: ')+meter(Math.max(0,engine.end-travelled))+' · ≈ '+min(Math.max(0,engine.clock(engine.end)-engine.clock(travelled))/60);
 const card=el('journeyNow');suggested=active&&!dir?.reversing?window.JourneyProgress.nextMarker(engine,markers,travelled):null;
 card.hidden=!suggested;
 if(suggested){
  const {marker,phase,d}=suggested;
  const status=phase==='here'?(marker.kind==='turnoff'?tr('გადასახვევთან ხარ','At the turn-off','У поворота'):tr('ნიშნულთან ხარ','At this landmark','У отметки')):tr('წინ · ','Ahead · ','Впереди · ')+meter(d);
  put('journeyPhase',status);put('journeyStoryTitle',labelText(marker.title));put('journeyTeaser',labelText(marker.teaser));
  const isOpen=expanded?.id===marker.id;
  put('journeyRead',isOpen?tr('ამბის დახურვა','Close story','Закрыть историю'):tr('ამბის წაკითხვა','Read the story','Читать историю'));
  el('journeyRead').setAttribute('aria-expanded',String(isOpen))
 }
 el('journeyFull').hidden=!expanded;
 if(expanded){put('journeyFullTitle',labelText(expanded.title));put('journeyDetails',labelText(expanded.detail))}
 put('journeyListTitle',tr('რა შეგხვდება გზად','Landmarks on this route','Что встретится по пути'))
}
el('journeyRead').onclick=()=>{if(!suggested)return;expanded=expanded?.id===suggested.marker.id?null:suggested.marker;render()};
window.WesternJourney={reset,fix,render,engine,markers};
})();
