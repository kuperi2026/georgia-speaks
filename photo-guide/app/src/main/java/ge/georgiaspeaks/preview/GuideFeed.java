package ge.georgiaspeaks.preview;

import android.content.Context;
import android.util.AtomicFile;
import android.util.Base64;
import java.io.*;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

// GitHub is a read-only source of data. Never send location, evaluate downloaded
// JavaScript or accept a URL from the feed.
final class GuideFeed {
 private static final String ROOT="https://raw.githubusercontent.com/kuperi2026/georgia-speaks/main/photo-guide/feed/";
 private static final int MAX=12*1024*1024;
 private static volatile String active="";
 private static boolean loaded;
 private static synchronized String read(Context context){
  if(!loaded){
   try{
    byte[] bytes=cache(context).readFully();
    if(bytes.length<MAX){String text=new String(bytes,"UTF-8");new JSONObject(text);active=text;}
   }catch(Exception ignored){}
   loaded=true;
  }
  return active;
 }
 static String current(Context c){return read(c);}
 private static AtomicFile cache(Context context){return new AtomicFile(new File(context.getFilesDir(),"guide-v1.json"));}
 private static byte[] fetch(String path,int limit)throws Exception{
  HttpsURLConnection c=(HttpsURLConnection)new URL(ROOT+path).openConnection();
  c.setUseCaches(false);c.setInstanceFollowRedirects(false);c.setConnectTimeout(10000);c.setReadTimeout(18000);
  c.setRequestProperty("User-Agent","GeorgiaSpeaks-Android/0.7");
  try{
   if(c.getResponseCode()!=200)throw new IOException();
   try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
    byte[] b=new byte[8192];for(int n;(n=in.read(b))!=-1;){if(out.size()+n>limit)throw new IOException();out.write(b,0,n);}return out.toByteArray();
   }
  }finally{c.disconnect();}
 }
 private static String digest(byte[] bytes)throws Exception{
  StringBuilder s=new StringBuilder();
  for(byte b:MessageDigest.getInstance("SHA-256").digest(bytes))s.append(String.format(Locale.ROOT,"%02x",b&255));
  return s.toString();
 }
 static synchronized boolean commit(Context c,JSONObject data)throws Exception{
  if(!active.isEmpty()&&new JSONObject(active).getLong("revision")>=data.getLong("revision"))return false;
  String value=data.toString();byte[] bytes=value.getBytes("UTF-8");if(bytes.length>=MAX)return false;
  AtomicFile file=cache(c);FileOutputStream out=file.startWrite();
  try{out.write(bytes);file.finishWrite(out);}catch(Exception e){file.failWrite(out);throw e;}
  active=value;return true;
 }
 static boolean refresh(Context c){
  try{
   String saved=read(c);
   JSONObject prior=new JSONObject(saved.isEmpty()?"{}":saved);
   JSONObject data=new JSONObject(new String(fetch("guide.json",750000),"UTF-8"));
   if(data.getInt("schema")!=1||data.getLong("revision")<=prior.optLong("revision",0))return false;
   String[] fields={"stories","places","partners","regions"};
   for(String field:fields){
    JSONArray values=data.getJSONArray(field);if(values.length()>500)return false;
    for(int i=0;i<values.length();i++)values.getJSONObject(i);
   }
   JSONObject photos=new JSONObject(),old=prior.optJSONObject("images");
   JSONArray ids=data.getJSONArray("photos");if(ids.length()>50)return false;
   int total=0;
   for(int i=0;i<ids.length();i++){
    String id=ids.getString(i);if(!id.matches("[a-f0-9]{64}"))return false;
    String image=old==null?"":old.optString(id,"");
    if(image.isEmpty()){
     byte[] bytes=fetch(id+".jpg",1800000);
     if(bytes.length<4||bytes[0]!=(byte)255||bytes[1]!=(byte)216||!digest(bytes).equals(id))return false;
     image=Base64.encodeToString(bytes,Base64.NO_WRAP);
    }
    total+=image.length();if(total>MAX-800000)return false;
    photos.put(id,image);
   }
   data.put("images",photos);
   for(String field:new String[]{"stories","places","regions"}){
    JSONArray values=data.getJSONArray(field);
    for(int i=0;i<values.length();i++){
     String id=values.getJSONObject(i).optString("photo","");
     if(!id.isEmpty()&&!photos.has(id))return false;
    }
   }
   return commit(c,data);
  }catch(Exception offline){return false;}
 }
}
