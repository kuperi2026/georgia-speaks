/* Apply complete snapshots to the bundled guide. Remote values are plain text
   or checked JPEGs only. Keep the reader's open story, location and map zoom. */
(()=>{
 const clone=x=>JSON.parse(JSON.stringify(x));
 const base=clone({stops:S,regions:REG,catalog:KAZBEGI_CATALOG,partners:window.PARTNERS});
 let revision=0;
 const txt=v=>typeof v==='string'&&v.trim().length>0&&v.length<20000;
 const key=v=>Number.isInteger(v)&&v>=0;
 const photoOK=(data,id)=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id)&&typeof data.images?.[id]==='string';
 function attach(row,patch,feed){
  if(photoOK(feed,patch.photo)){
   row.feedImage='data:image/jpeg;base64,'+feed.images[patch.photo];
   row.credit=txt(patch.credit)?patch.credit:''
  }
 }
 function apply(data){
  if(!data||data.schema!==1||!Number.isSafeInteger(data.revision)||revision>=data.revision)return;
  if(!['stories','places','partners','regions'].every(k=>Array.isArray(data[k])&&data[k].every(v=>v&&typeof v==='object')))return;
  const {stops,regions,catalog,partners}=clone(base);
  for(const patch of data.stories){
   let row=stops.find(s=>s.id===patch.id);if(!row)continue;
   for(const f of ['brief','question','story'])for(const k of ['ka','en','ru'])if(txt(patch[f]?.[k]))row[f][k]=patch[f][k];
   attach(row,patch,data)
  }
  for(const patch of data.regions){
   if(!key(patch.index)||!regions[patch.index])continue;
   let r=regions[patch.index];
   if(txt(patch.title))r.title=patch.title;
   for(const k of ['ka','en','ru']){
    // An optional article preserves the original in the split catalog.
    // Older APKs read the legacy field instead.
    const body=patch.article?.[k]??patch[k];
    if(txt(body))r.story[k]=body;
   }
   attach(r,patch,data)
  }
  let pins=catalog.flatMap(g=>g.places),points=coords.map(a=>a.slice());
  for(const patch of data.places){
   let p=key(patch.index)?pins[patch.index]:null;
   const valid=Number.isFinite(patch.lat)&&Number.isFinite(patch.lon)&&patch.lat>=41.65&&patch.lat<=42.76&&patch.lon>=44.31&&patch.lon<=44.98;
   if(!p){
    if(patch.index!==undefined||!valid||!txt(patch.ka)||!txt(patch.en))continue;
    if(pins.length===coords.length)catalog.push({id:'more',name:{ka:'დამატებითი ადგილები',en:'More places',ru:'Другие места'},places:[]});
    p={mode:['visit','hike','branch','city','drive'].includes(patch.mode)?patch.mode:'visit',description:'',en:'',url:'https://www.google.com/maps/search/?api=1&query='+patch.lat+','+patch.lon};
    catalog[catalog.length-1].places.push(p);pins.push(p);points.push([patch.lat,patch.lon])
   }
   for(const [src,dst] of [['ka','name'],['en','mapName'],['descriptionKa','description'],['descriptionEn','en']])if(txt(patch[src]))p[dst]=patch[src];
   attach(p,patch,data)
  }
  let open=el('full').open,oldScroll=el('browse').scrollLeft,where=window.scrollY;
  S.splice(0,S.length,...stops);REG.splice(0,REG.length,...regions);KAZBEGI_CATALOG.splice(0,KAZBEGI_CATALOG.length,...catalog);
  items.splice(0,items.length,...pins.map((p,j)=>({...p,xy:points[j],j})));
  addPartners([...partners,...data.partners]);
  if(chosen>=items.length)chosen=0;
  window.guideDirectory?.apply(data.directory);
  revision=data.revision;
  render();el('full').open=open;el('browse').scrollLeft=oldScroll;
  if(window.renderCatalog)window.renderCatalog();
  window.scrollTo(0,where)
 }
 if(window.BUNDLED_GUIDE)apply(window.BUNDLED_GUIDE);
 window.syncGuide=()=>{try{let payload=window.TourAndroid?.guideData?.();if(payload)apply(JSON.parse(payload))}catch{}};
 window.syncGuide()
})();
