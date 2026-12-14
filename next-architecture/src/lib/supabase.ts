import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export const LANGUAGES = ['en','ru','fr','ka'] as const
export type Language = (typeof LANGUAGES)[number]
export type Localized = Record<Language,string>
export type Route = {id:string;slug:string;title:Localized;description:Localized;cover_image_url:string|null;price_minor:number;currency:string;story_count?:number}
export type StoryPoint = {
  id:string;route_id:string;latitude:number;longitude:number;trigger_radius_meters:number;
  is_free_preview:boolean;title:Localized;sort_order:number;
  audio_url_en:string|null;audio_url_ru:string|null;audio_url_fr:string|null;audio_url_ka:string|null;
}
export type Entitlement={expires_at:string|null;revoked_at:string|null}
const apiUrl=process.env.NEXT_PUBLIC_SUPABASE_URL
const publicKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
export const supabase=apiUrl&&publicKey?createClient(apiUrl,publicKey):null
export const PAID_AUDIO_BUCKET='georgia-paid-audio'
const CATALOG='id,slug,title,description,cover_image_url,price_minor,currency,story_points(count)'
const STORIES='id,route_id,latitude,longitude,trigger_radius_meters,is_free_preview,title,sort_order,audio_url_en,audio_url_ru,audio_url_fr,audio_url_ka'

export async function listRoutes(client:SupabaseClient|null=supabase):Promise<Route[]> {
  if(!client)return []
  const {data,error}=await client.from('routes').select(CATALOG).eq('is_published',true).order('slug')
  if(error)throw error
  return (data??[]).map(({story_points,...route})=>({...route,story_count:story_points?.[0]?.count??0})) as Route[]
}
export async function listStories(routeId:string,client:SupabaseClient|null=supabase):Promise<StoryPoint[]> {
  if(!client)return []
  const {data,error}=await client.from('story_points').select(STORIES).eq('route_id',routeId).order('sort_order')
  if(error)throw error
  return (data??[]) as StoryPoint[]
}
export async function readTourEntitlement(routeId:string,client:SupabaseClient|null=supabase):Promise<Entitlement|null>{
  if(!client)return null
  const {data:{session}}=await client.auth.getSession()
  if(!session)return null
  const {data,error}=await client.from('tour_entitlements').select('expires_at,revoked_at')
    .eq('user_id',session.user.id).eq('route_id',routeId).is('revoked_at',null).maybeSingle()
  if(error)throw error
  return data&&(!data.expires_at||Date.parse(data.expires_at)>Date.now())?data:null
}
export async function getTourEntitlement(routeId:string,client:SupabaseClient|null=supabase):Promise<boolean>{
  return !!(await readTourEntitlement(routeId,client))
}
export async function getAuthorizedAudio(routeId:string,points:readonly StoryPoint[],lang:Language,client:SupabaseClient|null=supabase):Promise<{id:string;url:string}[]>{
  const selected=points.filter(p=>p.route_id===routeId)
  const result=new Map<string,string>()
  for(const p of selected){
    const u=p[`audio_url_${lang}`]
    if(p.is_free_preview&&u)result.set(p.id,u)
  }
  const locked=[...new Set(selected.filter(p=>!p.is_free_preview).map(p=>p.id))]
  // This check is UX; private metadata and signing are independently gated by database and storage RLS.
  if(client&&locked.length&&await getTourEntitlement(routeId,client)){
    const {data:rows,error}=await client.from('story_audio').select('story_id,object_path')
      .eq('route_id',routeId).eq('language',lang).in('story_id',locked)
    if(error)throw error
    const paths=new Map<string,string>((rows??[]).map(r=>[r.object_path,r.story_id] as const))
    if(paths.size){
      const {data:links,error:signError}=await client.storage.from(PAID_AUDIO_BUCKET).createSignedUrls([...paths.keys()],300)
      if(signError)throw signError
      for(const link of links??[]){
        const id=link.path?paths.get(link.path):undefined
        if(id&&link.signedUrl&&!link.error)result.set(id,link.signedUrl)
      }
    }
  }
  return selected.flatMap(p=>{const url=result.get(p.id);return url?[{id:p.id,url}]:[]})
}
