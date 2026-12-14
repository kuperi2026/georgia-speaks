import { Capacitor, registerPlugin } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation'

export type Coordinates = { latitude: number; longitude: number; accuracy?: number }
export type AudioJob = { id: string; url: string; revision?: string }
export function publicAudioRevision(url:string):string|undefined {
  try {
    const version = new URL(url,'https://offline.georgia-speaks.invalid').searchParams.get('v')
    return version && /^[a-f0-9]{16,64}$/.test(version) ? version : undefined
  } catch { return undefined }
}
export function audioCacheId(id:string, revision?:string):string {
  // NUL separates editions from legacy keys. DB UUIDs and demo IDs never contain NUL.
  return revision ? id+'\0'+revision : id
}
type GeoError = Error & { code?: string }
const native = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation')
const DB = 'georgia-speaks-offline-v1'
const CACHE = 'georgia-speaks-audio-v1'
const STORE = 'tracks'
const LIMIT = 30_000_000
const rad = Math.PI / 180

export function validCoordinates(p: Coordinates): boolean {
  return Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90
    && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180
}
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  if (!validCoordinates(a) || !validCoordinates(b)) return Number.POSITIVE_INFINITY
  const dLat = (b.latitude - a.latitude) * rad
  const dLon = (b.longitude - a.longitude) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2
  return 12_742_000 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))))
}

function asError(problem: unknown): Error {
  return problem instanceof Error ? problem : new Error(typeof problem === 'string' ? problem : 'A media or location operation failed.')
}
function geoError(code: string, message: string): GeoError {
  return Object.assign(new Error(message), { code })
}
export function distanceFilterForSpeed(speed: number | null | undefined): number {
  if (speed == null || !Number.isFinite(speed) || speed < 0) return 25
  return speed < 1.3 ? 8 : speed < 9 ? 18 : 35
}
export async function watchPosition(
  onPosition: (p: Coordinates) => void,
  onError: (error: Error) => void,
): Promise<() => Promise<void>> {
  if (typeof window === 'undefined') throw new Error('Location is available only in the app or browser.')
  if (!Capacitor.isNativePlatform()) {
    if (!window.isSecureContext || !navigator.geolocation) throw new Error('Browser location requires HTTPS and permission. You can still simulate a stop.')
    const id = navigator.geolocation.watchPosition(({coords}) => {
      const p = {latitude:coords.latitude, longitude:coords.longitude, accuracy:coords.accuracy}
      if (validCoordinates(p)) onPosition(p)
    }, (e) => onError(geoError(String(e.code), e.code === 1 ? 'Location permission was denied.' : e.message || 'Location is temporarily unavailable.')), {
      enableHighAccuracy:true, maximumAge:4000, timeout:20_000,
    })
    return async () => { navigator.geolocation.clearWatch(id) }
  }
  if(Capacitor.getPlatform()==='android'){
    const current=await LocalNotifications.checkPermissions()
    const granted=current.display==='granted'?current:await LocalNotifications.requestPermissions()
    if(granted.display!=='granted')throw geoError('NOT_AUTHORIZED','Allow notifications to run a background tour on Android.')
  }
  let stopped = false
  let id: string | null = null
  let filter = 25
  let lastChange = Date.now()
  let pending: Promise<void> | null = null
  async function install(next: number, requestPermissions: boolean) {
    const added = await native.addWatcher({
      backgroundTitle:'Georgia Speaks tour is active',
      backgroundMessage:'Location is used on this device to play nearby stories.',
      requestPermissions, stale:false, distanceFilter:next,
    }, (loc, problem) => {
      if (stopped) return
      if (problem) {
        const code = problem.code || 'NATIVE_LOCATION_ERROR'
        onError(geoError(code, code === 'NOT_AUTHORIZED' ? 'Allow location access in your device settings.' : problem.message))
        return
      }
      if (!loc) return
      const p = {latitude:loc.latitude, longitude:loc.longitude, accuracy:loc.accuracy ?? undefined}
      if (validCoordinates(p)) onPosition(p)
      const desired = distanceFilterForSpeed(loc.speed)
      if (desired !== filter && id && !pending && Date.now() - lastChange >= 30_000) {
        lastChange = Date.now()
        const old = id
        pending = (async () => {
          await native.removeWatcher({id:old})
          id = null
          if (!stopped) await install(desired,false)
        })().catch((e) => { if (!stopped) onError(asError(e)) }).finally(() => { pending=null })
      }
    })
    if (stopped) { await native.removeWatcher({id:added}); return }
    id = added
    filter = next
  }
  await install(filter,true)
  return async () => {
    stopped = true
    await pending
    const current=id
    id=null
    if (current) await native.removeWatcher({id:current})
  }
}

function key(scope: string,id: string): string {
  if (!scope || scope.length > 400 || !id || id.length > 200) throw new TypeError('Invalid offline media key.')
  return 'https://offline.georgia-speaks.invalid/'+encodeURIComponent(scope)+'/'+encodeURIComponent(id)
}
async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore, done: (value: T)=>void, fail:(err:unknown)=>void)=>void):Promise<T> {
  return new Promise((resolve,reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('Offline storage is unavailable on this device.'));return }
    const req=indexedDB.open(DB,1)
    req.onupgradeneeded=()=>{ if(!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE) }
    req.onblocked=()=>reject(new Error('Close other Georgia Speaks tabs and try again.'))
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const db=req.result
      let tx:IDBTransaction
      try{tx=db.transaction(STORE,mode)}catch(e){db.close();reject(e);return}
      let result:T
      tx.oncomplete=()=>{db.close();resolve(result)}
      tx.onabort=()=>{db.close();reject(tx.error ?? new Error('Offline storage transaction aborted.'))}
      tx.onerror=()=>reject(tx.error)
      try{
        run(tx.objectStore(STORE),(v)=>{result=v},(e)=>{reject(e);try{tx.abort()}catch{}})
      }catch(e){reject(e);try{tx.abort()}catch{}}
    }
  })
}
async function cache():Promise<Cache|null> {
  try{return typeof caches==='undefined'?null:await caches.open(CACHE)}catch{return null}
}
export async function getOfflineAudio(scope:string,id:string):Promise<Blob|null> {
  const url=key(scope,id)
  const c=await cache()
  if(c) {
    try{const response=await c.match(url);if(response)return await response.blob()}catch{}
  }
  if(typeof indexedDB==='undefined') return null
  return withStore<Blob|null>('readonly',(s,done,fail)=>{
    const r=s.get(url)
    r.onsuccess=()=>done(r.result instanceof Blob?r.result:null)
    r.onerror=()=>fail(r.error)
  }).catch(()=>null)
}
async function save(scope:string,id:string,blob:Blob):Promise<void>{
  const url=key(scope,id)
  const c=await cache()
  if(c){try{await c.put(url,new Response(blob,{headers:{'Content-Type':'audio/mpeg'}}));return}catch{}}
  await withStore<void>('readwrite',(s,done,fail)=>{
    const r=s.put(blob,url)
    r.onsuccess=()=>done(undefined)
    r.onerror=()=>fail(r.error)
  })
}
async function fetchTrack(input:string, signal?:AbortSignal):Promise<Blob>{
  const u=new URL(input,window.location.href)
  if(u.protocol!=='https:' && !(u.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(u.hostname))) {
    throw new Error('Audio needs a secure URL.')
  }
  const r=await fetch(u,{signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
  if(!r.ok||r.type==='opaque')throw new Error('Audio could not download. Check the connection or reopen the route for fresh access.')
  if(Number(r.headers.get('content-length'))>LIMIT)throw new Error('An audio file exceeds the allowed download size.')
  const chunks:BlobPart[]=[]
  if(r.body){
    const reader=r.body.getReader()
    let size=0
    try{
      for(;;){
        const {done,value}=await reader.read();if(done)break
        size+=value.byteLength
        if(size>LIMIT)throw new Error('An audio file exceeds the allowed download size.')
        chunks.push(value.slice().buffer)
      }
    }catch(e){await reader.cancel().catch(()=>undefined);throw e}
    finally{reader.releaseLock()}
  }else{
    const raw=await r.arrayBuffer()
    if(raw.byteLength>LIMIT)throw new Error('An audio file exceeds the allowed download size.')
    chunks.push(raw)
  }
  const blob=new Blob(chunks,{type:'audio/mpeg'})
  const sig=new Uint8Array(await blob.slice(0,3).arrayBuffer())
  if(sig.length<3||!((sig[0]===73&&sig[1]===68&&sig[2]===51)||(sig[0]===255&&(sig[1]&224)===224))){
    throw new Error('The audio server did not return a playable MP3.')
  }
  return blob
}
export async function downloadTourAudio(
  scope:string,jobs:AudioJob[],signal?:AbortSignal,onProgress?:(done:number,total:number)=>void,
):Promise<void>{
  const unique=[...new Map(jobs.map(j=>[j.id,j])).values()]
  if(!unique.length)throw new Error('There is no playable recording in this language yet.')
  onProgress?.(0,unique.length)
  const abort=new AbortController()
  const cancel=()=>abort.abort(signal?.reason)
  if(signal?.aborted)cancel()
  else signal?.addEventListener('abort',cancel,{once:true})
  let complete=0,next=0
  try{
    await Promise.all(Array.from({length:Math.min(3,unique.length)},async()=>{
      while(next<unique.length){
        abort.signal.throwIfAborted()
        const j=unique[next++]
        if(!(await getOfflineAudio(scope,audioCacheId(j.id,j.revision)))){
          if(!j.url)throw new Error('A required recording is no longer cached.');
          const media=await fetchTrack(j.url,abort.signal)
          abort.signal.throwIfAborted()
          await save(scope,audioCacheId(j.id,j.revision),media)
        }
        abort.signal.throwIfAborted()
        onProgress?.(++complete,unique.length)
      }
    }))
  }catch(e){abort.abort();throw asError(e)}
  finally{signal?.removeEventListener('abort',cancel)}
}

export async function deleteOfflineTour(scope:string):Promise<void>{
  const prefix=key(scope,'0').slice(0,-1)
  await deleteOfflinePrefix(prefix)
}
export async function deleteOfflineAccount(userId:string):Promise<void>{
  const prefix='https://offline.georgia-speaks.invalid/'+encodeURIComponent('user:'+userId+':')
  await deleteOfflinePrefix(prefix)
}
async function deleteOfflinePrefix(prefix:string):Promise<void>{
  const c=await cache()
  if(c)await Promise.all((await c.keys()).filter(r=>r.url.startsWith(prefix)).map(r=>c.delete(r)))
  if(typeof indexedDB==='undefined')return
  await withStore<void>('readwrite',(s,done,fail)=>{
    const r=s.openCursor()
    r.onerror=()=>fail(r.error)
    r.onsuccess=()=>{
      const cur=r.result
      if(!cur){done(undefined);return}
      if(String(cur.key).startsWith(prefix))cur.delete()
      cur.continue()
    }
  })
}
