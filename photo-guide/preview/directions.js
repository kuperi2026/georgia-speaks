(() => {
'use strict';
// Stable direction IDs and ordered, region-local place references.
// All routes are planning cards. The one built-in GPS tour is offered separately.
const seed = `
tbilisi|old-town|ძველი ქალაქი|Old Town|Старый город|0,1
tbilisi|botanical|სოლოლაკი და ბოტანიკური ბაღი|Sololaki and Botanical Garden|Сололаки и ботанический сад|2
mtskheta-mtianeti|mtskheta|მცხეთა და ჯვარი|Mtskheta and Jvari|Мцхета и Джвари|0,1
mtskheta-mtianeti|highway|საქართველოს სამხედრო გზა|Georgian Military Highway|Военно-Грузинская дорога|2,3,4
kakheti|telavi|თელავი და ალავერდი|Telavi and Alaverdi|Телави и Алаверди|0,1
kakheti|sighnaghi|სიღნაღი და ალაზნის ხედები|Sighnaghi and Alazani views|Сигнахи и виды на Алазанскую долину|2
kakheti|lagodekhi|ლაგოდეხის ბუნება|Nature in Lagodekhi|Природа Лагодехи|3
shida-kartli|gori|გორი და უფლისციხე|Gori and Uplistsikhe|Гори и Уплисцихе|0,1
shida-kartli|ateni|ატენის ხეობა|Ateni Valley|Долина Атени|2
kvemo-kartli|bolnisi|ბოლნისი და დმანისი|Bolnisi and Dmanisi|Болниси и Дманиси|0,1
kvemo-kartli|tsalka|წალკის კანიონი|Tsalka Canyon|Цалкский каньон|2
kvemo-kartli|algeti|მანგლისი და ალგეთი|Manglisi and Algeti|Манглиси и Алгети|3
samtskhe-javakheti|borjomi|ბორჯომის ხეობა|Borjomi Valley|Боржомское ущелье|0
samtskhe-javakheti|vardzia|ახალციხე და ვარძია|Akhaltsikhe and Vardzia|Ахалцихе и Вардзия|1,2
samtskhe-javakheti|paravani|ჯავახეთის ტბები|Lakes of Javakheti|Озёра Джавахети|3
imereti|kutaisi|ქუთაისი და გელათი|Kutaisi and Gelati|Кутаиси и Гелати|0,1
imereti|caves|წყალტუბოს მიდამოები|Around Tskaltubo|Окрестности Цхалтубо|2,3
imereti|okatse|ოკაცეს ხეობა|Okatse Valley|Ущелье Окаце|4
racha-lechkhumi-kvemo-svaneti|racha|შაორი და ქვემო რაჭა|Shaori and Lower Racha|Шаори и Нижняя Рача|0,1,2
racha-lechkhumi-kvemo-svaneti|lechkhumi|ლეჩხუმი|Lechkhumi|Лечхуми|3
racha-lechkhumi-kvemo-svaneti|lower-svaneti|ქვემო სვანეთი|Lower Svaneti|Нижняя Сванетия|4
samegrelo-zemo-svaneti|zugdidi|ზუგდიდი|Zugdidi|Зугдиди|0
samegrelo-zemo-svaneti|martvili|ნოქალაქევი და მარტვილი|Nokalakevi and Martvili|Нокалакеви и Мартвили|1,2
samegrelo-zemo-svaneti|upper-svaneti|ზემო სვანეთი|Upper Svaneti|Верхняя Сванетия|3,4
guria|ozurgeti|ოზურგეთი და შემოქმედი|Ozurgeti and Shemokmedi|Озургети и Шемокмеди|0,1
guria|coast|გურიის სანაპირო|Guria coast|Побережье Гурии|2
guria|mountains|მთიანი გურია|Mountain Guria|Горная Гурия|3
adjara|coast|ბათუმი და გონიო|Batumi and Gonio|Батуми и Гонио|0,1
adjara|mtirala|მტირალას ტყეები|Mtirala forests|Леса Мтиралы|2
adjara|upper-adjara|აჭარისწყლის ხეობა|Acharistsqali Valley|Долина Аджарисцкали|3
`.trim().split('\n');
const groups=window.NATIONAL_ROUTES;
const defaults=Object.fromEntries(groups.map(g=>[g.id,[]]));
const localized=(ka,en,ru)=>({ka,en,ru});
for(const row of seed){
 const [region,id,ka,en,ru,numbers]=row.split('|'),cards=numbers.split(',').map(Number),name=localized(ka,en,ru);
 const stops=groups.find(g=>g.id===region).places;
 const steps=Object.fromEntries(['ka','en','ru'].map(lang=>[lang,cards.map(k=>stops[k].name[lang]).join(' → ')]));
 defaults[region].push({id,name,cards,routes:[{id:'main',name:steps,stops:cards}]});
}
defaults.kakheti.find(x=>x.id==='lagodekhi').routes[0].name=localized('ვიზიტორთა ცენტრი → ბუნების ბილიკი','Visitor Centre → Nature Interpretation Path','Визит-центр → познавательная тропа');
defaults.tbilisi.find(x=>x.id==='old-town').routes[0].name=localized('მეტეხი → აბანოთუბანი → ნარიყალას ხედი','Metekhi → Abanotubani → Narikala view','Метехи → Абанотубани → вид на Нарикалу');

let current=defaults;
const idOk=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,32}$/.test(s);
const labelsOk=(n,max=160)=>n&&['ka','en','ru'].every(k=>typeof n[k]==='string'&&n[k].trim().length&&n[k].length<=max);
const labelCopy=n=>localized(n.ka,n.en,n.ru);
function indicesOk(list,size,allowed=null){
 return Array.isArray(list)&&list.length>0&&list.length<=size&&new Set(list).size===list.length&&list.every(i=>Number.isInteger(i)&&i>=0&&i<size&&(!allowed||allowed.includes(i)));
}
// A snapshot can reorder directions and add/edit route plans for known places.
// Reject an invalid region atomically, keeping its bundled grouping. No HTML,
// external URLs, shell code, or auto-GPS route authority can come from data.
function applyDirectory(input){
 current={...defaults};
 if(!input||typeof input!=='object'||Array.isArray(input))return;
 for(const g of groups){
  const list=input[g.id],size=g.places.length;
  if(!size||!Array.isArray(list)||!list.length||list.length>24)continue;
  const names=new Set(),all=[];
  if(!list.every(d=>{
   if(!d||!idOk(d.id)||names.has(d.id)||!labelsOk(d.name)||!indicesOk(d.cards,size)||!Array.isArray(d.routes)||!d.routes.length||d.routes.length>12)return false;
   names.add(d.id);all.push(...d.cards);
   const routes=new Set();
   return d.routes.every(r=>{
    if(!r||!idOk(r.id)||routes.has(r.id)||!labelsOk(r.name)||(r.note!==undefined&&!labelsOk(r.note,800))||!indicesOk(r.stops,size,d.cards))return false;
    routes.add(r.id);return true
   })
  })||all.length!==size||new Set(all).size!==size)continue;
  current[g.id]=list.map(d=>({id:d.id,name:labelCopy(d.name),cards:d.cards.slice(),routes:d.routes.map(r=>({id:r.id,name:labelCopy(r.name),stops:r.stops.slice(),note:r.note?labelCopy(r.note):null}))}));
 }
}
window.guideDirectory={apply:applyDirectory,forRegion:id=>current[id]||[]};
})();
