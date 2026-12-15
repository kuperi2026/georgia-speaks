/* Merge a complete reviewed route-note file into the cumulative guide feed.
   Pass the next revision explicitly. It is not a publishing command. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const [input,revisionArgument]=process.argv.slice(2), next=Number(revisionArgument);
if(!input||!Number.isSafeInteger(next))throw Error('Usage: node tools/build-direction-feed.cjs NOTES.json NEXT_REVISION');
const root=path.resolve(__dirname,'..'),out=path.join(root,'feed/guide.json');
const reviewed=JSON.parse(fs.readFileSync(input,'utf8')),feed=JSON.parse(fs.readFileSync(out,'utf8'));
if(next<=feed.revision)throw Error('New revision must be greater than the current revision.');
const ctx=vm.createContext({window:{}});
for(const f of ['nationwide','directions','regions']) vm.runInContext(fs.readFileSync(path.join(root,'preview',f+'.js'),'utf8'),ctx);
const baseArticles=vm.runInContext('REG',ctx), groups=ctx.window.NATIONAL_ROUTES;
const langs=['ka','en','ru'],byIndex=new Map(feed.regions.map(p=>[p.index,p]));
if(byIndex.size!==feed.regions.length)throw Error('Duplicate regional article index');
const directory={}; let offset=0,count=0;
for(const group of groups){
 const dirs=ctx.window.guideDirectory.forRegion(group.id);
 if(!dirs.length){offset+=group.places.length;continue}
 if(Object.keys(reviewed[group.id]||{}).length!==dirs.length)throw Error('Missing or stray direction in '+group.id);
 directory[group.id]=dirs.map(direction=>{
  const note=reviewed[group.id][direction.id];
  if(!note||!langs.every(k=>typeof note[k]==='string'&&note[k].trim()&&note[k].length<=800))throw Error('Invalid route note: '+group.id+'/'+direction.id);
  const index=offset+direction.cards[0],old=byIndex.get(index)||{index},article=baseArticles[index];
  if(!article)throw Error('Missing article at '+index);
  const original=old.article?.en??old.en??article.story.en;
  const existingTitle=old.articleTitle??old.title??article.title;
  const intro=direction.name.ka+'\n'+note.ka+'\n\n'+direction.name.en+'\n'+note.en;
  byIndex.set(index,{...old,title:existingTitle,article:{...old.article,en:original},
   en:group.id==='kakheti'&&direction.id==='lagodekhi'?original:intro+'\n\n'+original});
  count++;
  return {...direction,routes:direction.routes.map(r=>({...r,note}))}
 });
 offset+=group.places.length;
}
if(Object.keys(reviewed).length!==Object.keys(directory).length)throw Error('Unexpected region in the editorial input');
feed.directory=directory;feed.regions=[...byIndex.values()].sort((a,b)=>a.index-b.index);feed.revision=next;
const result=JSON.stringify(feed,null,2)+'\n';
if(Buffer.byteLength(result)>750000)throw Error('Feed exceeds Android limit');
fs.writeFileSync(out,result);
console.log('Prepared',count,'directions across',Object.keys(directory).length,'catalog groups for revision',next);
