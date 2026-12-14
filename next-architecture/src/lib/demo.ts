import type { Language, Route, StoryPoint } from './supabase'
import revisions from './demo-media.json'
const mediaRevisions: Readonly<Record<string,string>> = revisions

const id='demo-tbilisi-kazbegi'
export const demoRoute:Route={
 id,slug:'tbilisi-kazbegi',
 title:{en:'Tbilisi to Kazbegi',ru:'Из Тбилиси в Казбеги',fr:'De Tbilissi à Kazbegui',ka:'თბილისიდან ყაზბეგამდე'},
 description:{en:'Follow two rivers into the Caucasus. Three demos in every language, no live GPS required.',ru:'От двух рек к Кавказу. Три демозаписи на каждом языке, без GPS.',fr:'Suivez deux rivières jusqu’au Caucase. Trois extraits par langue, sans GPS.',ka:'ორი მდინარის კვალით კავკასიონისკენ. სამ-სამი აუდიო ოთხივე ენაზე; GPS სავალდებულო არ არის.'},
 cover_image_url:'/demo/mtskheta-cover.jpg',currency:'GEL',price_minor:1900,story_count:4,
}
const demos=[
 ['tbilisi',{en:'The Warm City',ru:'Тёплый город',fr:'La ville chaude',ka:'თბილი ქალაქი'},41.7151,44.7990],
 ['mtskheta',{en:'Where Two Rivers Meet',ru:'Где встречаются две реки',fr:'Au confluent des deux rivières',ka:'სადაც ორი მდინარე ერთდება'},41.8523,44.7440],
 ['zhinvali',{en:'A Lake in the Aragvi Valley',ru:'Озеро в долине Арагви',fr:'Un lac dans la vallée de l’Aragvi',ka:'ტბა არაგვის ხეობაში'},42.1290,44.7660],
 ['ananuri',{en:'A Fortress Above the Water',ru:'Крепость над водой',fr:'Une forteresse au-dessus de l’eau',ka:'ციხე წყალსაცავის თავზე'},42.1636,44.7026]
] as const
export const demoStories:StoryPoint[]=demos.map(([key,title,latitude,longitude],i)=>{
 const free=i<3
 const url=(lang:Language)=>{
  if (!free) return null
  const path=`/demo/${key}/${lang}.mp3`
  return `${path}?v=${mediaRevisions[path]}`
 }
 return {id:key,route_id:id,title,latitude,longitude,sort_order:i+1,
  trigger_radius_meters:400,is_free_preview:free,audio_url_en:url('en'),audio_url_ru:url('ru'),audio_url_fr:url('fr'),audio_url_ka:url('ka')}
})
