(() => {
'use strict';
const E=id=>document.getElementById(id);
const page=document.querySelector('main');
const L={
 en:{drive:'Tbilisi–Kazbegi',nation:'Explore Georgia',provisional:'Regional destinations · map links require internet',route:'Full Tbilisi–Kazbegi route',routeNote:'59 places · optional stops and detours',modes:{drive:'On the road',branch:'Optional detour',visit:'Stop and visit',hike:'On foot',manual:'Manual intro',city:'City walk'}},
 ka:{drive:'თბილისი–ყაზბეგი',nation:'აღმოაჩინე საქართველო',provisional:'რეგიონები · რუკის ბმულებს ინტერნეტი სჭირდება',route:'თბილისი–ყაზბეგის სრული მარშრუტი',routeNote:'59 ადგილი · გზად და მარშრუტის განშტოებებზე',modes:{drive:'გზად',branch:'არჩევითი გადახვევა',visit:'გაჩერება',hike:'ფეხით',manual:'ხელით',city:'ქალაქში ფეხით'}},
 ru:{drive:'Тбилиси–Казбеги',nation:'Исследуйте Грузию',provisional:'Регионы · для карт нужен интернет',route:'Полный маршрут Тбилиси — Казбеги',routeNote:'59 мест и дополнительных остановок',modes:{drive:'По дороге',branch:'Дополнительная поездка',visit:'Остановка',hike:'Пешком',manual:'Вручную',city:'Прогулка по городу'}}
};
const kaz=E('kazbegi-catalog'),national=E('country-catalog');
const browseLabels={
 ka:{region:'აირჩიე მხარე',all:'ყველა მხარე',planning:'აირჩიე მიმართულება. GPS ხელმისაწვდომია მხოლოდ მონიშნულ მარშრუტებზე.',directions:'მიმართულებები',routes:'მარშრუტები',cards:'საინფორმაციო ბარათები',map:'რუკაზე ნახვა',planned:'წასაკითხი გეგმა',gps:'GPS · საცდელი',short:'თბილისი → მცხეთა',outbound:'თბილისიდან მცხეთისკენ',open:'მარშრუტის გახსნა',arrival:'მცხეთის გზის ნიშნულამდე. ეს არ არის ჯვრის მონასტრის შესასვლელი.'},
 en:{region:'Choose a region',all:'All regions',planning:'Pick a direction. GPS is available only on marked routes.',directions:'Directions',routes:'Routes',cards:'Information cards',map:'View on map',planned:'Read-only plan',gps:'GPS · Pilot',short:'Tbilisi → Mtskheta',outbound:'From Tbilisi towards Mtskheta',open:'Open route',arrival:'Ends at the Mtskheta roadside marker, not at the entrance to Jvari Monastery.'},
 ru:{region:'Выберите регион',all:'Все регионы',planning:'Выберите направление. GPS доступен только на отмеченных маршрутах.',directions:'Направления',routes:'Маршруты',cards:'Информационные карточки',map:'На карте',planned:'План для чтения',gps:'GPS · Пилотный',short:'Тбилиси → Мцхета',outbound:'Из Тбилиси в сторону Мцхеты',open:'Открыть маршрут',arrival:'До дорожной отметки у Мцхеты, не до входа в монастырь Джвари.'}
};
let selectedRegion='';

const tabIds={map:'goMap',stops:'goList',country:'tab-country'};
const paneIds={map:'mapPane',stops:'stopPane',country:'country-catalog'};
let activeView='map';
function paintGuideHeading(){
 if(activeView==='country'){
  put('title',tr('საქართველოს მხარეები','Explore Georgia by region','Регионы Грузии'));
  put('routeBadge',tr('საქართველოს ფოტოგიდი','Georgia photo guide','Фотогид по Грузии'));
  put('subtitle',tr('მიმართულებები, მარშრუტები და ფოტოამბები','Directions, routes and photo stories','Направления, маршруты и фотоистории'));
 }else routeHeading()
}
window.paintGuideHeading=paintGuideHeading;

function openView(name){
 if(!Object.hasOwn(paneIds,name))return;
 const changed=activeView!==name;activeView=name;
 for(const key of Object.keys(paneIds)){
  E(paneIds[key]).hidden=key!==name;
  E(tabIds[key]).setAttribute('aria-pressed',String(key===name));
 }
 paintGuideHeading();if(name==='map')draw();
 if(changed)window.scrollTo({top:0,behavior:'instant'});
}
window.openGuideView=openView;
for(const [name,id] of Object.entries(tabIds))E(id).onclick=()=>openView(name);
function add(parent,tag,text,klass){let node=document.createElement(tag);if(klass)node.className=klass;if(text)node.textContent=text;parent.append(node);return node;}
function maplink(li,name,url){
 const a=add(li,'a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';
 if(typeof window.TourAndroid?.openMap==='function')a.onclick=e=>{e.preventDefault();window.TourAndroid.openMap(url);};
}
function infoCard(parent,place,story,lang,labels){
 const card=add(parent,'details',null,'geo-info');
 add(card,'summary',place.name[lang]);
 if(story){
  add(card,'strong',story.title,'geo-story-title');
  const body=story.story[lang]||story.story.en;
  if(body){const p=add(card,'p',body,'geo-story');if(!story.story[lang])p.lang='en'}
  if(story.feedImage){const im=add(card,'img');im.src=story.feedImage;im.alt='';im.loading='lazy';add(card,'small',story.credit,'legal')}
 }
 const href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place.query);
 maplink(card,labels.map,href);
}
function nativeRoute(parent,labels){
 const card=add(parent,'div',null,'geo-route geo-gps');
 add(card,'small',labels.gps,'geo-tag');
 add(card,'h4',labels.short);add(card,'p',labels.arrival);
 const button=add(card,'button',labels.open,'secondary');
 button.type='button';button.onclick=()=>selectRoadPlan('mtskheta')
}
function westRoute(parent,labels){
 const card=add(parent,'div',null,'geo-route geo-gps');
 add(card,'small',labels.gps,'geo-tag');
 add(card,'h4',tr('ქუთაისი → მარტვილი','Kutaisi → Martvili','Кутаиси → Мартвили'));
 add(card,'p',tr('ხონისა და მათხოჯის გავლით. ოკაცე ცალკე გადასახვევია.','Via Khoni and Matkhoji. Okatse is a separate detour.','Через Хони и Матходжи. Окаце — отдельный съезд.'));
 const button=add(card,'button',labels.open,'secondary');
 button.type='button';button.onclick=()=>selectRoadPlan('western')
}
function render(){
 const lang=E('language').value, i=L[lang]||L.en;
 E('tab-country').textContent=i.nation;
 const wasOpen=new Set([...page.querySelectorAll('.catalog details[open],.catalog-kaz details[open]')].map(x=>x.id));
 kaz.replaceChildren();national.replaceChildren();
 add(kaz,'h2',i.route);add(kaz,'p',i.routeNote.replace('59',String(items.filter(p=>!p.ad).length)),'small');
 let flatIndex=0;for(const group of window.KAZBEGI_CATALOG){
  const box=add(kaz,'details');box.id='kaz-'+group.id;box.open=wasOpen.has(box.id);
  add(box,'summary',group.name[lang]);
  const list=add(box,'ul',null,'catalog-list');
  for(const place of group.places){
   const li=add(list,'li');
   const key=flatIndex++;
   const pin=add(li,'button',lang==='ka'?'რუკაზე':lang==='ru'?'На карте':'Show on map','plain');
   pin.onclick=()=>showPinOnMap(key);
   maplink(li,lang==='ka'?place.name:place.mapName,place.url);
   if(lang!=='ka')add(li,'span',place.name,'catalog-name-ka');
   add(li,'span',i.modes[place.mode]+' · '+(lang==='ka'?place.description:place.en),'catalog-meta');
  }
 }
 add(national,'h2',i.nation);add(national,'p',i.provisional,'small');
 const labels=browseLabels[lang]||browseLabels.en;
 const picker=add(national,'div',null,'region-picker');
 const pickerLabel=add(picker,'label',labels.region);pickerLabel.htmlFor='regionPicker';
 const select=add(picker,'select');select.id='regionPicker';
 add(select,'option',labels.all).value='';
 for(const region of window.NATIONAL_ROUTES)add(select,'option',region.name[lang]).value=region.id;
 select.value=selectedRegion;
 add(picker,'small',labels.planning);
 select.onchange=()=>{
  selectedRegion=select.value;
  for(const box of national.querySelectorAll(':scope > details')){
   box.hidden=!!selectedRegion&&box.id!=='country-'+selectedRegion;
   if(selectedRegion&&!box.hidden)box.open=true;
  }
 };
 let reg=0;for(const group of window.NATIONAL_ROUTES){
  const box=add(national,'details');box.id='country-'+group.id;box.hidden=!!selectedRegion&&selectedRegion!==group.id;
  box.open=selectedRegion===group.id||wasOpen.has(box.id);
  add(box,'summary',group.name[lang]);add(box,'p',group.intro[lang],'small');
  const stories=group.places.map(()=>REG[reg++]);
  const dirs=window.guideDirectory.forRegion(group.id);
  if(!dirs.length){
   if(group.source)add(box,'code',group.source,'reference-source');
   continue
  }
  add(box,'h3',labels.directions,'geo-heading');
  for(const dir of dirs){
   const pane=add(box,'details',null,'geo-direction');pane.id='dir-'+group.id+'-'+dir.id;pane.open=wasOpen.has(pane.id);
   add(pane,'summary',dir.name[lang]);
   add(pane,'h4',labels.routes,'geo-heading');
   for(const route of dir.routes){
    const card=add(pane,'div',null,'geo-route');
    add(card,'small',labels.planned,'geo-tag');add(card,'h5',route.name[lang]);
    if(route.note?.[lang])add(card,'p',route.note[lang],'geo-route-note');
    if(route.stops.length>1){const steps=add(card,'ol');for(const i of route.stops)add(steps,'li',group.places[i].name[lang]);}
   }
   if(group.id==='mtskheta-mtianeti'&&dir.cards.includes(0))nativeRoute(pane,labels);
   if(group.id==='samegrelo-zemo-svaneti'&&dir.cards.includes(2))westRoute(pane,labels);
   add(pane,'h4',labels.cards,'geo-heading');
   for(const i of dir.cards)infoCard(pane,group.places[i],stories[i],lang,labels);
  }
  if(group.id==='imereti'){
   const pane=add(box,'details',null,'geo-direction');pane.id='dir-imereti-martvili';pane.open=wasOpen.has(pane.id);
   add(pane,'summary',tr('ქუთაისიდან მარტვილისკენ','From Kutaisi towards Martvili','Из Кутаиси в сторону Мартвили'));
   add(pane,'h4',labels.routes,'geo-heading');westRoute(pane,labels)
  }
  if(group.id==='tbilisi'){
   const pane=add(box,'details',null,'geo-direction');pane.id='dir-tbilisi-mtskheta-link';pane.open=wasOpen.has(pane.id);
   add(pane,'summary',labels.outbound);add(pane,'h4',labels.routes,'geo-heading');nativeRoute(pane,labels);
   const next=window.NATIONAL_ROUTES.find(x=>x.id==='mtskheta-mtianeti');
   add(pane,'h4',labels.cards,'geo-heading');
   infoCard(pane,next.places[0],REG[group.places.length],lang,labels)
  }
 }
}
E('language').addEventListener('change',render);
window.renderCatalog=render;openView('map');render();
})();

