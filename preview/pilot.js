'use strict';
const S=window.STOPS, E=id=>document.getElementById(id);
const langs={
 en:{tag:'Georgian Military Highway · Audio tour',title:'Tbilisi to Kazbegi',subtitle:'Follow the Aragvi north, through ancient Mtskheta and over the Greater Caucasus, with a story at every stop.',count:'11 stories',length:'≈160 km',uploaded:'Offline audio · 3 languages',start:'Start GPS tour',demo:'Try virtual drive',end:'End tour',route:'Explore the route',schematic:'Schematic overview, not a navigation map. Distances are approximate. Stops and road conditions require local verification.',play:'Play story',pause:'Pause',resume:'Resume',next:'Next stop',stop:'STOP',audio:'The 11 stories include English, Georgian and Russian synthetic recordings for offline listening.',idle:'Choose a stop to listen, try a virtual drive, or start GPS before setting off.',demoRun:'Virtual drive. Use Next stop to move along the route.',locating:'Waiting for a precise GPS fix. Keep the phone somewhere with a clear view of the sky.',tracking:'GPS active. Stories play when you approach stops northbound. Set your phone aside while driving.',playing:'Playing the selected story.',precision:'GPS needs precise location permission. You can still listen manually.',gpsOff:'Turn location on in Android settings, then start the tour again.',noVoice:'No offline voice is available in that language. The text is available, or switch to English to hear the bundled recording.',nativeOnly:'GPS requires the Android app. You can listen and try the virtual drive here.',busy:'The phone is using audio for something else. Try again shortly.',error:'Could not start playback or GPS. Try again or listen to a story manually.',loading:'Preparing the device voice.'},
 ka:{tag:'საქართველოს სამხედრო გზა · აუდიოგიდი',title:'თბილისიდან ყაზბეგამდე',subtitle:'გაჰყევი არაგვს ჩრდილოეთით, გაიარე მცხეთა და კავკასიონის უღელტეხილი. თითოეულ გაჩერებას თავისი ამბავი აქვს.',count:'11 ამბავი',length:'დაახლ. 160 კმ',uploaded:'ოფლაინ აუდიო · 3 ენა',start:'GPS ტურის დაწყება',demo:'ვირტუალური მგზავრობა',end:'ტურის დასრულება',route:'მარშრუტის გაჩერებები',schematic:'სქემატური რუკაა და არა ნავიგაცია. მანძილი მიახლოებითია. გზის მდგომარეობა გამგზავრებამდე გადაამოწმე.',play:'მოსმენა',pause:'პაუზა',resume:'გაგრძელება',next:'შემდეგი გაჩერება',stop:'გაჩერება',audio:'11 ამბის ქართული, ინგლისური და რუსული სინთეზური ჩანაწერები აპშია და ინტერნეტი არ სჭირდება.',idle:'აირჩიე გაჩერება, სცადე ვირტუალური მგზავრობა ან GPS ჩართე გამგზავრებამდე.',demoRun:'ვირტუალური მგზავრობა. გზის გასაგრძელებლად აირჩიე შემდეგი გაჩერება.',locating:'ველოდებით ზუსტ GPS სიგნალს.',tracking:'GPS ჩართულია. ჩრდილოეთისკენ მიმავალ გზაზე ამბები გაჩერებებთან მიახლოებისას ირთვება.',playing:'არჩეული ამბავი ირთვება.',precision:'GPS-ს მდებარეობის ზუსტი ნებართვა სჭირდება. ხელით მოსმენა მაინც შეგიძლია.',gpsOff:'ჩართე მდებარეობა ტელეფონის პარამეტრებში და ხელახლა დაიწყე ტური.',noVoice:'ეს ოფლაინ ხმა არ არის ხელმისაწვდომი. წაიკითხე ტექსტი ან ჩართე ინგლისური ჩანაწერი.',nativeOnly:'GPS-ს Android აპი სჭირდება. აქ შეგიძლია მოუსმინო ამბებს და სცადო ვირტუალური მგზავრობა.',busy:'სხვა აპი იყენებს ხმას. ცოტა ხანში სცადე.',error:'GPS ან აუდიო ვერ ჩაირთო. თავიდან სცადე ან ამბავი ხელით გაუშვი.',loading:'ტელეფონის ხმა იტვირთება.'},
 ru:{tag:'Военно-Грузинская дорога · Аудиогид',title:'Из Тбилиси в Казбеги',subtitle:'Вдоль Арагви через древнюю Мцхету и Большой Кавказ. На каждой остановке своя история.',count:'11 историй',length:'≈160 км',uploaded:'Офлайн-аудио · 3 языка',start:'Начать GPS-тур',demo:'Виртуальная поездка',end:'Завершить тур',route:'Маршрут и остановки',schematic:'Схема маршрута, не навигационная карта. Расстояния приблизительны. Проверьте состояние дороги перед выездом.',play:'Слушать',pause:'Пауза',resume:'Продолжить',next:'Следующая остановка',stop:'ОСТАНОВКА',audio:'11 историй записаны на русском, английском и грузинском синтетическими голосами и работают офлайн.',idle:'Выберите остановку, виртуальную поездку или начните GPS-тур перед выездом.',demoRun:'Виртуальная поездка. Нажмите «Следующая остановка», чтобы продолжить.',locating:'Ждём точный сигнал GPS.',tracking:'GPS включён. При движении на север рассказы включаются у остановок.',playing:'Воспроизводится выбранная история.',precision:'Для GPS нужен доступ к точной геопозиции. Можно слушать вручную.',gpsOff:'Включите геолокацию в Android и снова начните тур.',noVoice:'Офлайн-голос недоступен. Можно прочитать текст или включить английскую запись.',nativeOnly:'GPS доступен в приложении Android. Здесь можно слушать и пробовать виртуальную поездку.',busy:'Звук занят другим приложением. Попробуйте снова.',error:'Не удалось запустить звук или GPS. Попробуйте запустить рассказ вручную.',loading:'Подготовка голоса.'}
};
let lang='en',selected=0,active=false,playing=false,paused=false,cur=-1,key='idle', webDemo=false;
try{const v=localStorage.getItem('gs-language');if(langs[v])lang=v;}catch(e){}
let playbackRequest=0;
const audio=new Audio(); audio.preload='none';
const statusMap={idle:'idle',demo:'demoRun',locating:'locating',tracking:'tracking',playing:'playing',precision:'precision','gps-off':'gpsOff','voice-unavailable':'noVoice','voice-pending':'loading','audio-busy':'busy','audio-error':'error','service-error':'error',nativeOnly:'nativeOnly'};
function msg(k){return langs[lang][k]||langs.en[k]||''}
function native(mode,i=-1){if(window.TourAndroid){window.TourAndroid.command(mode,i,lang);return true}return false}
window.nativeState=(i,a,p,ps,k)=>{if(i>=0 && (i!==cur || p)) selected=i;cur=i;active=a;playing=p;paused=ps;key=k;render()};
function buildMap(){
  const points=S.map(s=>[(s.lon-44.42)/.42*290+30,220-(s.lat-41.69)/.99*202]);
  E('map').querySelectorAll('g').forEach(e=>e.remove());
  const NS='http://www.w3.org/2000/svg';const group=document.createElementNS(NS,'g');
  const path=document.createElementNS(NS,'polyline');path.setAttribute('points',points.map(p=>p.join(',')).join(' '));path.setAttribute('stroke','#446b58');path.setAttribute('stroke-width','3');path.setAttribute('stroke-linejoin','round');path.setAttribute('fill','none');group.appendChild(path);
  points.forEach(([x,y],i)=>{const c=document.createElementNS(NS,'circle');Object.entries({cx:x,cy:y,r:i===selected?6:3.5,fill:i===selected?'#9d4f28':'#205544',stroke:'#f8f5ed','stroke-width':2}).forEach(([k,v])=>c.setAttribute(k,v));group.appendChild(c)});
  for(const i of [0,1,3,5,9]){const [x,y]=points[i];const t=document.createElementNS(NS,'text');const right=i===5||i===9;t.setAttribute('x',x+(right?9:-8));t.setAttribute('y',y+(i===9?-4:3));t.setAttribute('text-anchor',right?'start':'end');t.setAttribute('fill','#17332b');t.setAttribute('font-size','10');t.textContent=S[i].name[lang];group.appendChild(t)}
  E('map').appendChild(group);
}
function render(){
 document.documentElement.lang=lang;E('language').value=lang;
 for(const id of ['tag','title','subtitle','count','length','uploaded','start','demo','end','next'])E(id).textContent=msg(id);
 E('routeTitle').textContent=msg('route');E('routeNote').textContent=msg('schematic');E('mapCaption').textContent=msg('schematic');
 E('status').textContent=msg(statusMap[key]||'idle');E('end').hidden=!(active||webDemo||playing||paused);
 const s=S[selected];E('storyMarker').textContent=msg('stop')+' '+(selected+1)+' / '+S.length;E('storyName').textContent=s.name[lang];E('storyTitle').textContent=lang==='en'?s.title:'';E('storyText').textContent=s.story[lang];E('play').textContent=msg(selected===cur&&playing?'pause':selected===cur&&paused?'resume':'play');E('audioNote').textContent=msg('audio');E('next').disabled=selected===S.length-1;
 if(E('route').children.length!==S.length){
  S.forEach((_,i)=>{const b=document.createElement('button');b.className='stop';b.innerHTML='<span class="marker"></span><span class="stop-name"></span><span class="distance"></span>';b.onclick=()=>{selected=i;render();if(matchMedia('(max-width:729px)').matches)E('storyName').scrollIntoView({block:'nearest'});};E('route').appendChild(b);});
 }
 [...E('route').children].forEach((b,i)=>{b.classList.toggle('selected',selected===i);b.setAttribute('aria-pressed',selected===i?'true':'false');b.children[0].textContent=i+1;b.children[1].textContent=S[i].name[lang];b.children[2].textContent=S[i].km+' '+(lang==='en'?'km':lang==='ka'?'კმ':'км');});
 buildMap();
}
function listen(i){
 if(native('play',i))return;
 const ticket=++playbackRequest; audio.pause();audio.src=S[i].recordings?.[lang]||S[i].audio;cur=i;paused=false;playing=true;key=webDemo?'demo':'playing';render();
 audio.play().catch(error=>{if(ticket===playbackRequest&&error.name!=='AbortError'){playing=false;key='audio-error';render()}});
}
audio.addEventListener('ended',()=>{playing=false;paused=false;key=webDemo?'demo':'idle';render()});
E('language').onchange=e=>{lang=e.target.value;try{localStorage.setItem('gs-language',lang)}catch(_){}render()};
E('start').onclick=()=>{if(!native('start',selected)){key='nativeOnly';render()}};
E('demo').onclick=()=>{selected=0;if(!native('sim')){webDemo=true;listen(0)}};
E('end').onclick=()=>{if(!native('stop')){playbackRequest++;audio.pause();webDemo=active=playing=paused=false;cur=-1;key='idle';render()}};
E('next').onclick=()=>{if(selected<S.length-1){selected++;render();listen(selected)}};
E('play').onclick=()=>{
 if(selected===cur && playing){if(!native('pause')){playbackRequest++;audio.pause();paused=true;playing=false;render()}return}
 if(selected===cur && paused){if(!native('resume')){audio.play().then(()=>{playing=true;paused=false;render()}).catch(()=>{key='audio-error';render()})}return}
 listen(selected);
};
render();
