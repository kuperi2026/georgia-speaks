import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const root='out';
async function files(dir){
 const result=[];
 for(const e of await readdir(dir,{withFileTypes:true})){
  const p=join(dir,e.name);
  if(e.isDirectory())result.push(...await files(p));else if(/\.(js|css|woff2?)$/.test(p))result.push('/'+p.slice(root.length+1).replaceAll('\\','/'));
 }
 return result.sort();
}
const paths=['/index.html',...await files(join(root,'_next','static'))];
const html=await readFile(join(root,'index.html'));
const ver=createHash('sha256').update(JSON.stringify(paths)).update(html).digest('hex').slice(0,12);
const script=`const shell='gs-static-${ver}', assets=${JSON.stringify(paths)};
self.addEventListener('install',event=>event.waitUntil(caches.open(shell).then(cache=>cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gs-static-')&&k!==shell).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{
 if(event.data==='gs-shell-version' && event.ports[0])event.ports[0].postMessage(shell);
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin)return;
 if(req.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/index.html')){
  event.respondWith(fetch(req).catch(()=>caches.open(shell).then(c=>c.match('/index.html')).then(r=>r||Response.error())));return;
 }
 if(assets.includes(u.pathname)){
  event.respondWith(caches.open(shell).then(c=>c.match(u.pathname)).then(r=>r||fetch(req)));
 }
});
// MP3s are downloaded explicitly by the tour; signed URLs and account data never enter shell caching.
`;
await writeFile(join(root,'sw.js'),script);
console.log(`Offline shell ${ver}: ${paths.length} resources`);
