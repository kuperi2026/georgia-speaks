(() => {
'use strict';
const E=id=>document.getElementById(id);
const page=document.querySelector('main');
const L={
 en:{drive:'Tbilisi–Kazbegi',nation:'Explore Georgia',provisional:'Regional destinations · map links require internet',route:'Full Tbilisi–Kazbegi route',routeNote:'59 places · optional stops and detours',modes:{drive:'On the road',branch:'Optional detour',visit:'Stop and visit',hike:'On foot',manual:'Manual intro',city:'City walk'}},
 ka:{drive:'თბილისი–ყაზბეგი',nation:'აღმოაჩინე საქართველო',provisional:'რეგიონები · რუკის ბმულებს ინტერნეტი სჭირდება',route:'თბილისი–ყაზბეგის სრული მარშრუტი',routeNote:'59 ადგილი · გზად და მარშრუტის განშტოებებზე',modes:{drive:'გზად',branch:'არჩევითი გადახვევა',visit:'გაჩერება',hike:'ფეხით',manual:'ხელით',city:'ქალაქში ფეხით'}},
 ru:{drive:'Тбилиси–Казбеги',nation:'Исследуйте Грузию',provisional:'Регионы · для карт нужен интернет',route:'Полный маршрут Тбилиси — Казбеги',routeNote:'59 мест и дополнительных остановок',modes:{drive:'По дороге',branch:'Дополнительная поездка',visit:'Остановка',hike:'Пешком',manual:'Вручную',city:'Прогулка по городу'}}
};
const routePane=document.createElement('div');
for(const child of [...page.children])routePane.appendChild(child);
const kaz=document.createElement('section');kaz.className='catalog catalog-kaz';
routePane.appendChild(kaz);
const national=document.createElement('section');national.className='catalog';
const tabs=document.createElement('nav');tabs.className='tabs';
const t1=document.createElement('button'),t2=document.createElement('button');
for(const t of [t1,t2]){t.className='secondary';t.type='button';tabs.appendChild(t);}
t1.id='tab-kazbegi';t2.id='tab-country';kaz.id='kazbegi-catalog';national.id='country-catalog';
page.append(tabs,routePane,national);
function choose(isNational){national.hidden=!isNational;routePane.hidden=isNational;t1.setAttribute('aria-pressed',!isNational);t2.setAttribute('aria-pressed',isNational);}
t1.onclick=()=>choose(false);t2.onclick=()=>choose(true);
function add(parent,tag,text,klass){let node=document.createElement(tag);if(klass)node.className=klass;if(text)node.textContent=text;parent.append(node);return node;}
function maplink(li,name,url){
 const a=add(li,'a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';
 if(window.TourAndroid)a.onclick=e=>{e.preventDefault();window.TourAndroid.openMap(url);};
}
function render(){
 const lang=E('language').value, i=L[lang]||L.en;
 t1.textContent=i.drive;t2.textContent=i.nation;
 const wasOpen=new Set([...page.querySelectorAll('.catalog details[open]')].map(x=>x.id));
 kaz.replaceChildren();national.replaceChildren();
 add(kaz,'h2',i.route);add(kaz,'p',i.routeNote.replace('59',String(items.filter(p=>!p.ad).length)),'small');
 for(const group of window.KAZBEGI_CATALOG){
  const box=add(kaz,'details');box.id='kaz-'+group.id;box.open=wasOpen.has(box.id);
  add(box,'summary',group.name[lang]);
  const list=add(box,'ul',null,'catalog-list');
  for(const place of group.places){
   const li=add(list,'li');
   const key=KAZBEGI_CATALOG.flatMap(g=>g.places).indexOf(place);
   const pin=add(li,'button',lang==='ka'?'რუკაზე':lang==='ru'?'На карте':'Show on map','plain');
   pin.onclick=()=>{choose(key,true);el('canvas').scrollIntoView({block:'center'})};
   maplink(li,lang==='ka'?place.name:place.mapName,place.url);
   if(lang!=='ka')add(li,'span',place.name,'catalog-name-ka');
   add(li,'span',i.modes[place.mode]+' · '+(lang==='ka'?place.description:place.en),'catalog-meta');
  }
 }
 add(national,'h2',i.nation);add(national,'p',i.provisional,'small');
 let reg=0;for(const group of window.NATIONAL_ROUTES){
  const box=add(national,'details');box.id='country-'+group.id;box.open=wasOpen.has(box.id);
  add(box,'summary',group.name[lang]);add(box,'p',group.intro[lang],'small');
  const list=add(box,'ul',null,'catalog-list');
  for(const place of group.places){
   const li=add(list,'li'),url='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place.query);
   maplink(li,place.name[lang],url);
   const story=REG[reg++];if(story){const d=add(li,'details');add(d,'summary',story.title+' · EN');add(d,'p',story.story.en);if(story.feedImage){const im=add(d,'img');im.src=story.feedImage;im.style.width='100%';add(d,'small',story.credit,'legal')}}
  }
 }
}
E('language').addEventListener('change',render);
window.renderCatalog=render;choose(false);render();
})();

