'use client'

import {type FormEvent,useEffect,useRef,useState} from 'react'
import {Capacitor} from '@capacitor/core'
import {LANGUAGES,type Language,type Route,type StoryPoint,listRoutes,listStories,readTourEntitlement,getAuthorizedAudio,supabase} from '@/lib/supabase'
import {deleteOfflineAccount,publicAudioRevision,type AudioJob} from '@/lib/geofencing'
import {demoRoute,demoStories} from '@/lib/demo'
import TourPlayer from '@/components/TourPlayer'

const TEXT={
 en:{choose:'Choose your language', intro:'Stories for the road',subtitle:'Local stories, mountain roads, and a tour you can download before you drive.',routes:'Available routes',back:'Back to routes',change:'Language',loading:'Loading routes…',empty:'No published routes',cannot:'Could not load routes. Check the connection and try again.',auth:'Sign in',out:'Sign out',email:'Email',pass:'Password',open:'Open tour',stops:'story stops',retry:'Retry',demo:'Desktop demo · No account required',offline:'Offline copy',signError:'Unable to sign in. Check your email and password.',locked:'Free preview available',settings:'Demo settings',failed:'Could not open this tour.',signed:'Signed in',cache:'Remove downloads before signing out failed. You can still sign out.',profile:'Account'},
 ka:{choose:'აირჩიე ენა',intro:'ამბები გზად',subtitle:'ადგილობრივი ამბები, მთის გზები და ტური, რომელსაც წინასწარ ჩამოტვირთავ.',routes:'ხელმისაწვდომი მარშრუტები',back:'მარშრუტებზე დაბრუნება',change:'ენა',loading:'მარშრუტები იტვირთება…',empty:'გამოქვეყნებული მარშრუტები არ არის',cannot:'მარშრუტები ვერ ჩაიტვირთა. კავშირი გადაამოწმე და ისევ სცადე.',auth:'შესვლა',out:'გამოსვლა',email:'ელფოსტა',pass:'პაროლი',open:'ტურის გახსნა',stops:'ამბის გაჩერება',retry:'თავიდან ცდა',demo:'კომპიუტერის დემო · ანგარიში არ გჭირდება',offline:'ოფლაინ ასლი',signError:'შესვლა ვერ მოხერხდა. გადაამოწმე ელფოსტა და პაროლი.',locked:'უფასო ნიმუშები ხელმისაწვდომია',settings:'დემოს პარამეტრები',failed:'ტური ვერ გაიხსნა.',signed:'შესული ხარ',cache:'ჩამოტვირთული ფაილების წაშლა ვერ მოხერხდა.',profile:'ანგარიში'},
 ru:{choose:'Выберите язык',intro:'Истории в дороге',subtitle:'Местные истории, горные дороги и тур, который можно скачать заранее.',routes:'Доступные маршруты',back:'К маршрутам',change:'Язык',loading:'Загрузка маршрутов…',empty:'Опубликованных маршрутов нет',cannot:'Не удалось загрузить маршруты. Проверьте подключение и повторите.',auth:'Войти',out:'Выйти',email:'Эл. почта',pass:'Пароль',open:'Открыть тур',stops:'остановок с историями',retry:'Повторить',demo:'Демо на компьютере · Аккаунт не нужен',offline:'Офлайн-копия',signError:'Не удалось войти. Проверьте адрес и пароль.',locked:'Есть бесплатные отрывки',settings:'Настройки демо',failed:'Не удалось открыть тур.',signed:'Вход выполнен',cache:'Не удалось удалить скачанные записи.',profile:'Аккаунт'},
 fr:{choose:'Choisissez votre langue',intro:'Histoires en chemin',subtitle:'Des histoires locales et des routes de montagne. Téléchargez la visite avant de partir.',routes:'Itinéraires disponibles',back:'Retour aux itinéraires',change:'Langue',loading:'Chargement des itinéraires…',empty:'Aucun itinéraire publié',cannot:'Impossible de charger les itinéraires. Vérifiez votre connexion.',auth:'Connexion',out:'Déconnexion',email:'E-mail',pass:'Mot de passe',open:'Ouvrir la visite',stops:'étapes audio',retry:'Réessayer',demo:'Démo sur ordinateur · Sans compte',offline:'Copie hors ligne',signError:'Connexion impossible. Vérifiez votre adresse et votre mot de passe.',locked:'Extraits gratuits disponibles',settings:'Réglages de la démo',failed:'Impossible d’ouvrir la visite.',signed:'Vous êtes connecté',cache:'Impossible de supprimer les téléchargements.',profile:'Compte'},
} as const
const languageNames:Record<Language,string>={en:'English',ru:'Русский',fr:'Français',ka:'ქართული'}
const LOCALES:Record<Language,string>={en:'en-US',ru:'ru-RU',fr:'fr-FR',ka:'ka-GE'}
const control='rounded-xl border border-emerald-900/20 bg-white px-4 py-3 font-semibold text-emerald-950 hover:bg-emerald-50'
const primary='rounded-xl bg-emerald-950 px-5 py-3 font-semibold text-white hover:bg-emerald-800'
const Demo=!supabase
const MAX_LEASE=24*60*60*1000
type Guide={route:Route;points:StoryPoint[];lang:Language;entitled:boolean;userId:string|null;leaseUntil:number}
function read<T>(name:string):T|null{try{return JSON.parse(localStorage.getItem(name)??'null') as T|null}catch{return null}}
function save(name:string,data:unknown){try{localStorage.setItem(name,JSON.stringify(data))}catch{}}
function clear(name:string){try{localStorage.removeItem(name)}catch{}}
function formatPrice(route:Route,lang:Language){
 const f=new Intl.NumberFormat(LOCALES[lang],{style:'currency',currency:route.currency})
 return f.format(route.price_minor/10**(f.resolvedOptions().maximumFractionDigits??2))
}
function safeCover(raw:string|null){try{if(!raw)return null;const u=new URL(raw,location.href);return u.protocol==='https:'||u.origin===location.origin?u.href:null}catch{return null}}
function gKey(route:Route,lang:Language,userId:string|null){return 'gs:guide:'+route.id+':'+lang+':'+(userId??'guest')}
function upgradeLink(route:Route,lang:Language){
 try{const u=new URL(process.env.NEXT_PUBLIC_UPGRADE_URL??'');if(u.protocol!=='https:')return
  u.searchParams.set('route',route.slug);u.searchParams.set('lang',lang);return u.href
 }catch{return}
}

export function App(){
 const [ready,setReady]=useState(false)
 const [lang,setLang]=useState<Language|null>(null)
 const [routes,setRoutes]=useState<Route[]>(Demo?[demoRoute]:[])
 const [routesBusy,setRoutesBusy]=useState(!Demo)
 const [retry,setRetry]=useState(0)
 const [uid,setUid]=useState<string|null>(null)
 const [authenticated,setAuthenticated]=useState(false)
 const [guide,setGuide]=useState<Guide|null>(null)
 const [busyRoute,setBusyRoute]=useState<string|null>(null)
 const [error,setError]=useState<'load'|'tour'|null>(null)
 const [needAuth,setNeedAuth]=useState(false)
 const [authStatus,setAuthStatus]=useState<'error'|'cache'|null>(null)
 const [authBusy,setAuthBusy]=useState(false)
 const [offline,setOffline]=useState(false)
 const [desktop,setDesktop]=useState(false)
 const [now,setNow]=useState(Date.now)
 const opening=useRef(0)
 const t=TEXT[lang??'en']
 useEffect(()=>{
  const old=read<Language>('gs:lang')
  if(old&&LANGUAGES.includes(old))setLang(old)
  setReady(true)
  setDesktop(!Capacitor.isNativePlatform())
  const network=()=>setOffline(!navigator.onLine)
  network();window.addEventListener('online',network);window.addEventListener('offline',network)
  if(process.env.NODE_ENV==='production'&&!Capacitor.isNativePlatform()&&'serviceWorker' in navigator)void navigator.serviceWorker.register('/sw.js').catch(()=>{})
  const tick=()=>setNow(Date.now());
  const timer=window.setInterval(tick,20_000);
  document.addEventListener('visibilitychange',tick);
  const auth=supabase?.auth.onAuthStateChange((event,session)=>{
   const id=session?.user.id??null
   setUid(id);setAuthenticated(!!id)
   if(event==='SIGNED_OUT'){opening.current++;setGuide(null)}
  }).data.subscription
  return ()=>{window.removeEventListener('online',network);window.removeEventListener('offline',network);auth?.unsubscribe();clearInterval(timer);document.removeEventListener('visibilitychange',tick);opening.current++}
 },[])
 useEffect(()=>{
  if(Demo)return
  let live=true
  setRoutesBusy(true)
  listRoutes().then(r=>{if(live){setRoutes(r);save('gs:catalog',r);setError(null)}})
   .catch(()=>{if(live){const cached=read<Route[]>('gs:catalog');if(cached?.length)setRoutes(cached);else setError('load')}})
   .finally(()=>{if(live)setRoutesBusy(false)})
  return ()=>{live=false}
 },[retry])

 function selectLanguage(l:Language){opening.current++;setGuide(null);setBusyRoute(null);setLang(l);save('gs:lang',l);document.documentElement.lang=l}
 useEffect(()=>{if(lang)document.documentElement.lang=lang},[lang])
 async function openRoute(route:Route,l:Language){
  const epoch=++opening.current
  setError(null);setBusyRoute(route.id)
  let data:Guide|null=null
  try{
   if(Demo)data={route,points:demoStories,lang:l,entitled:false,userId:null,leaseUntil:0}
   else {
    const [points,entitlement]=await Promise.all([listStories(route.id),readTourEntitlement(route.id)])
    data={route,points,lang:l,entitled:!!uid&&!!entitlement,userId:uid,leaseUntil:entitlement?Math.min(Date.now()+MAX_LEASE,entitlement.expires_at?Date.parse(entitlement.expires_at):Infinity):0}
    save(gKey(route,l,uid),data)
    save(gKey(route,l,null),{...data,entitled:false,userId:null,leaseUntil:0})
   }
  }catch{
   const stored=read<Guide>(gKey(route,l,uid))??read<Guide>(gKey(route,l,null))
   if(stored&&stored.route.id===route.id&&stored.lang===l){
    data={...stored,userId:uid,entitled:!!uid&&stored.userId===uid&&stored.entitled&&stored.leaseUntil>Date.now()}
   }
  }
  if(epoch!==opening.current)return
  setBusyRoute(null)
  if(!data?.points.length){setError('tour');return}
  setGuide(data)
 }
 async function signIn(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(!supabase||authBusy)return
  const data=new FormData(e.currentTarget)
  setAuthStatus(null);setAuthBusy(true)
  try{
   const {error:err}=await supabase.auth.signInWithPassword({email:String(data.get('email')??'').trim(),password:String(data.get('password')??'')})
   if(err)throw err
   opening.current++;setGuide(null);setBusyRoute(null);setNeedAuth(false)
  }catch{setAuthStatus('error')}finally{setAuthBusy(false)}
 }
 async function signOut(){
  if(!supabase||!uid||authBusy)return
  setAuthBusy(true);opening.current++;setGuide(null);setBusyRoute(null)
  try{
   for(const r of routes)for(const l of LANGUAGES)clear(gKey(r,l,uid))
   try{await deleteOfflineAccount(uid)}catch{setAuthStatus('cache')}
   const {error:err}=await supabase.auth.signOut({scope:'local'})
   if(err)throw err
  }catch{setAuthStatus('error')}finally{setAuthBusy(false)}
 }

 if(!ready)return <div className="min-h-screen bg-[#f7f6ef]" aria-busy="true"/>
 if(!lang)return <main className="mx-auto grid min-h-screen max-w-xl content-center px-6 py-12"><p className="font-bold tracking-[.22em] text-emerald-800">GEORGIA SPEAKS</p>
  <h1 className="mt-3 text-4xl font-bold text-emerald-950">Choose your language</h1><p lang="ka" className="mt-2 text-lg">აირჩიე ენა</p>
  <div className="mt-7 grid grid-cols-2 gap-3">{LANGUAGES.map(l=><button type="button" key={l} lang={l} className={control} onClick={()=>selectLanguage(l)}>{languageNames[l]}</button>)}</div></main>

 const access=!!(guide?.entitled&&guide.userId===uid&&guide.leaseUntil>now)
 const jobs:AudioJob[]=guide?.points.flatMap(p=>{const url=p[`audio_url_${lang}`];return p.is_free_preview&&url?[{id:p.id,url,revision:publicAudioRevision(url)}]:[]})??[]
 const scope=guide?(access&&uid?'user:'+uid:'guest')+':'+guide.route.id+':'+lang+':v1':''
 return <div className="min-h-screen">
  <header className="bg-emerald-950 text-white">
   <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
    <button type="button" className="font-bold tracking-[.18em]" onClick={()=>{opening.current++;setBusyRoute(null);setGuide(null)}}>GEORGIA SPEAKS</button>
    <div className="flex flex-wrap items-center gap-3">
     {offline&&<span className="rounded-full bg-emerald-900 px-3 py-1 text-sm">{t.offline}</span>}
     <label className="flex items-center gap-2 text-sm"><span>{t.change}</span><select value={lang} onChange={e=>selectLanguage(e.target.value as Language)} className="rounded-lg border border-emerald-300/40 bg-emerald-900 px-2 py-2">{LANGUAGES.map(l=><option key={l} value={l}>{languageNames[l]}</option>)}</select></label>
     {!Demo&&<button type="button" className="rounded-lg border border-white/40 px-3 py-2 text-sm" disabled={authBusy} onClick={()=>authenticated?void signOut():setNeedAuth(!needAuth)}>{authenticated?t.out:t.auth}</button>}
    </div>
   </div>
  </header>
  <main className="mx-auto max-w-6xl px-5 py-7 sm:py-10">
   {needAuth&&!authenticated&&<form onSubmit={signIn} className="mb-6 max-w-sm space-y-3 rounded-2xl border border-emerald-900/15 bg-white p-5">
    <h2 className="text-lg font-bold">{t.profile}</h2>
    <label className="block text-sm font-semibold">{t.email}<input required type="email" name="email" autoComplete="email" className="mt-1 block w-full rounded border p-2"/></label>
    <label className="block text-sm font-semibold">{t.pass}<input required minLength={6} type="password" name="password" autoComplete="current-password" className="mt-1 block w-full rounded border p-2"/></label>
    <button className={primary} disabled={authBusy}>{t.auth}</button>
   </form>}
   {authStatus&&<p className="mb-5 text-sm text-red-800" role="alert">{authStatus==='cache'?t.cache:t.signError}</p>}
   {guide?<div>
      <button type="button" className={control+' mb-5'} onClick={()=>setGuide(null)}>{t.back}</button>
      <TourPlayer key={scope} route={guide.route} storyPoints={guide.points} lang={lang}
        watchGps={!Demo} audio={jobs} refreshAudio={Demo?undefined:()=>getAuthorizedAudio(guide.route.id,guide.points,lang)}
        entitled={access} cacheScope={scope} enableSimulation={(Demo&&desktop)||process.env.NEXT_PUBLIC_ENABLE_SIMULATION==='true'}
        upgradeHref={Demo?undefined:upgradeLink(guide.route,lang)}/>
   </div>:<div>
    <section className="mb-8 rounded-3xl bg-[#e3eadc] p-6 sm:p-9">
     {Demo&&<p className="text-sm font-semibold text-emerald-800">{t.demo}</p>}
     <h1 className="mt-2 text-4xl font-bold text-emerald-950 sm:text-5xl">{t.intro}</h1><p className="mt-3 max-w-xl text-emerald-950/85">{t.subtitle}</p>
    </section>
    <h2 className="mb-4 text-2xl font-bold text-emerald-950">{t.routes}</h2>
    {routesBusy&&<p role="status">{t.loading}</p>}
    {error&&<div role="alert" className="mb-4 text-red-800">{error==='load'?t.cannot:t.failed} {error==='load'&&<button className="underline" onClick={()=>setRetry(retry+1)}>{t.retry}</button>}</div>}
    {!routesBusy&&!routes.length&&!error&&<p>{t.empty}</p>}
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{routes.map(route=>{
     const cover=safeCover(route.cover_image_url)
     return <article key={route.id} className="overflow-hidden rounded-2xl border border-emerald-900/15 bg-white">
      {cover?<img src={cover} alt="" className="h-48 w-full object-cover"/>:<div className="h-48 bg-gradient-to-br from-emerald-950 via-emerald-800 to-lime-600" aria-hidden="true"/>}
      <div className="p-5"><h3 className="text-xl font-bold text-emerald-950">{route.title[lang]}</h3><p className="my-3 text-sm">{route.description[lang]}</p>
       <div className="my-4 flex justify-between gap-3 text-sm"><span>{route.story_count??0} {t.stops}</span><strong>{formatPrice(route,lang)}</strong></div>
       <button className={primary} type="button" disabled={busyRoute!==null} onClick={()=>void openRoute(route,lang)}>{busyRoute===route.id?t.loading:t.open}</button>
      </div>
     </article>
    })}</div>
   </div>}
  </main>
 </div>
}
