package ge.georgiaspeaks.preview;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.location.*;
import android.media.*;
import android.os.*;
import android.speech.tts.TextToSpeech;
import org.json.*;
import java.io.*;
import java.util.*;

public class DriveService extends Service implements LocationListener {
 static final String EVENT="ge.georgiaspeaks.preview.STATE";
 static final String START="start",PLAY="play",STOP="stop",PAUSE="pause",RESUME="resume",SIM="sim";
 static boolean active=false, playing=false, paused=false;
 static int index=-1;
 static String status="idle";
 private String lang="en";
 private boolean simulation=false;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final RouteGate gate=new RouteGate();
 private JSONArray stops;
 private LocationManager gps;
 private MediaPlayer player;
 private AudioManager audio;
 private AudioFocusRequest focusRequest;
 private final AudioAttributes attrs=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
 private final AudioManager.OnAudioFocusChangeListener focus = v -> { if(v<0) pause(); };
 private TextToSpeech speech;
 private boolean ttsReady=false;
 private boolean narrationPending=false;
 private int pendingIndex=-1;
 private double previousDistance=Double.NaN,previousForward=Double.NaN;
 private long lastAuto=0;
 @Override public void onCreate(){
  super.onCreate(); gps=(LocationManager)getSystemService(LOCATION_SERVICE); audio=(AudioManager)getSystemService(AUDIO_SERVICE);
  try(InputStream in=getAssets().open("stops.js"); ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);
   String raw=out.toString("UTF-8");stops=new JSONArray(raw.substring(raw.indexOf('['),raw.lastIndexOf(']')+1));
  }catch(Exception e){stops=new JSONArray();}
  speech=new TextToSpeech(this, s->{ttsReady=s==TextToSpeech.SUCCESS;if(narrationPending && pendingIndex>=0)play(pendingIndex);});
  if(Build.VERSION.SDK_INT>=26){
   NotificationChannel c=new NotificationChannel("drive","Georgia Speaks tour",NotificationManager.IMPORTANCE_LOW);
   getSystemService(NotificationManager.class).createNotificationChannel(c);
  }
 }
 @Override public IBinder onBind(Intent i){return null;}
 @Override public int onStartCommand(Intent i,int flags,int id){
  if(i==null)return START_NOT_STICKY;
  String mode=i.getAction(); if(mode==null)return START_NOT_STICKY;
  String l=i.getStringExtra("lang"); if(l!=null && Arrays.asList("en","ka","ru").contains(l))lang=l;
  if(STOP.equals(mode)){status="idle";stopForeground(true);stopSelf();return START_NOT_STICKY;}
  if(PAUSE.equals(mode)){pause();return START_NOT_STICKY;}
  if(RESUME.equals(mode)){if(player!=null && paused && requestFocus()){player.start();paused=false;playing=true;emit();}else if(index>=0)play(index);return START_NOT_STICKY;}
  if(START.equals(mode) && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){
   status="precision";emit();if(!active)stopSelf();return START_NOT_STICKY;
  }
  try {
   int type=android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK;
   if(START.equals(mode) || (active && !simulation))type|=android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION;
   if(Build.VERSION.SDK_INT>=29)startForeground(47,note(),type);else startForeground(47,note());
  }catch(RuntimeException bad){status="service-error";emit();stopSelf();return START_NOT_STICKY;}
  if(PLAY.equals(mode)){play(i.getIntExtra("index",-1));}
  else {
   gps.removeUpdates(this);handler.removeCallbacksAndMessages(null);gate.reset();previousDistance=previousForward=Double.NaN;lastAuto=0;active=true;simulation=SIM.equals(mode);
   if(simulation){status="demo";play(0);}
   else try {
    if(!gps.isProviderEnabled(LocationManager.GPS_PROVIDER)){status="gps-off";active=false;emit();stopSelf();return START_NOT_STICKY;}
    status="locating";gps.requestLocationUpdates(LocationManager.GPS_PROVIDER,2500,8,this);
   }catch(SecurityException e){status="precision";active=false;emit();stopSelf();return START_NOT_STICKY;}
  }
  emit();return START_NOT_STICKY;
 }
 private Notification note(){
  PendingIntent front=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,DriveService.class).setAction(STOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,"drive"):new Notification.Builder(this);
  return b.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("Georgia Speaks · Tbilisi to Kazbegi").setContentText(playing?"Playing a route story":"Tour controls").setContentIntent(front).setOngoing(true).addAction(android.R.drawable.ic_delete,"End tour",stop).build();
 }
 private void emit(){
  sendBroadcast(new Intent(EVENT).setPackage(getPackageName()));
  if(active || playing || paused)getSystemService(NotificationManager.class).notify(47,note());
 }
 private boolean requestFocus(){
  if(Build.VERSION.SDK_INT>=26){
   if(focusRequest==null)focusRequest=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(attrs).setOnAudioFocusChangeListener(focus,handler).build();
   return audio.requestAudioFocus(focusRequest)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
  }
  return audio.requestAudioFocus(focus,AudioManager.STREAM_MUSIC,AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
 }
 private void release(){
  if(player!=null){player.release();player=null;}
  if(speech!=null)speech.stop();
  narrationPending=false;pendingIndex=-1;
  if(Build.VERSION.SDK_INT>=26 && focusRequest!=null)audio.abandonAudioFocusRequest(focusRequest);
  else audio.abandonAudioFocus(focus);
  playing=false;paused=false;
 }
 private void pause(){
  narrationPending=false;pendingIndex=-1;
  if(player!=null && playing){player.pause();paused=true;playing=false;}
  else if(playing && speech!=null){speech.stop();paused=true;playing=false;}
  emit();
 }
 private void done(){
  release();emit();
  if(!active)stopSelf();
 }
 private void play(int target){
  if(target<0 || target>=stops.length())return;
  release();index=target;JSONObject story=stops.optJSONObject(target);
  if(!requestFocus()){status="audio-busy";emit();return;}
  if(!"en".equals(lang)){
   if(!ttsReady){narrationPending=true;pendingIndex=target;status="voice-pending";emit();handler.postDelayed(()->{if(narrationPending){narrationPending=false;status="voice-unavailable";emit();}},4000);return;}
   Locale locale=Locale.forLanguageTag(lang);boolean offline=false;
   try{Set<android.speech.tts.Voice> voices=speech.getVoices();if(voices!=null)for(android.speech.tts.Voice v:voices){
    if(v.getLocale().getLanguage().equals(lang) && !v.isNetworkConnectionRequired() && !v.getFeatures().contains("notInstalled")){offline=speech.setVoice(v)==TextToSpeech.SUCCESS;if(offline)break;}
   }}catch(RuntimeException ignored){}
   if(!offline){status="voice-unavailable";emit();return;}
   final String utterance=UUID.randomUUID().toString();
   speech.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener(){
    public void onStart(String id){}
    public void onDone(String id){if(utterance.equals(id))handler.post(()->done());}
    public void onError(String id){if(utterance.equals(id))handler.post(()->{status="voice-unavailable";done();});}
   });
   if(speech.speak(story.optJSONObject("story").optString(lang),TextToSpeech.QUEUE_FLUSH,null,utterance)==TextToSpeech.SUCCESS){
    status=simulation?"demo":"playing";playing=true;emit();
   }else{status="voice-unavailable";release();emit();}
   return;
  }
  try(AssetFileDescriptor afd=getAssets().openFd(story.optString("audio"))){
   player=new MediaPlayer();player.setAudioAttributes(attrs);
   player.setWakeMode(this,PowerManager.PARTIAL_WAKE_LOCK);
   player.setDataSource(afd.getFileDescriptor(),afd.getStartOffset(),afd.getLength());
   player.setOnCompletionListener(m->done());
   player.setOnErrorListener((m,a,b)->{status="audio-error";done();return true;});
   player.prepare();player.start();playing=true;status=simulation?"demo":"playing";
  }catch(Exception ex){status="audio-error";release();}
  emit();
 }
 @Override public void onLocationChanged(Location x){
  if(!active||simulation||gate.next>=stops.length()||x.getAccuracy()>90)return;
  if(SystemClock.elapsedRealtimeNanos()-x.getElapsedRealtimeNanos()>15000000000L)return;
  int candidate=gate.next;double d=Double.POSITIVE_INFINITY;
  for(int j=gate.next;j<stops.length();j++){
   JSONObject o=stops.optJSONObject(j);double gap=RouteGate.distance(x.getLatitude(),x.getLongitude(),o.optDouble("lat"),o.optDouble("lon"));
   if(gap<d){d=gap;candidate=j;}
  }
  if(candidate>gate.next && d<2500){gate.next=candidate;previousDistance=previousForward=Double.NaN;}
  JSONObject stop=stops.optJSONObject(gate.next), before=stops.optJSONObject(Math.max(0,gate.next-1));
  d=RouteGate.distance(x.getLatitude(),x.getLongitude(),stop.optDouble("lat"),stop.optDouble("lon"));
  double forward=RouteGate.distance(x.getLatitude(),x.getLongitude(),before.optDouble("lat"),before.optDouble("lon"));
  double separation=RouteGate.distance(stop.optDouble("lat"),stop.optDouble("lon"),before.optDouble("lat"),before.optDouble("lon"));
  boolean routeSide=forward < separation+Math.max(120,stop.optDouble("radius")*.30);
  if(!playing&&!paused&&routeSide && RouteGate.approaching(previousDistance,d,stop.optDouble("radius"),x.getAccuracy(),previousForward,forward)
    && SystemClock.elapsedRealtime()-lastAuto>3500){
   int fire=gate.next++;lastAuto=SystemClock.elapsedRealtime();previousDistance=previousForward=Double.NaN;play(fire);return;
  }
  previousDistance=d;previousForward=forward;
  if(!playing&&!paused){status="tracking";emit();}
 }
 @Override public void onProviderDisabled(String name){if(active&&!simulation){status="gps-off";emit();}}
 @Override public void onDestroy(){
  handler.removeCallbacksAndMessages(null);if(gps!=null)gps.removeUpdates(this);release();
  if(speech!=null){speech.shutdown();speech=null;}
  active=false;simulation=false;index=-1;if(!Arrays.asList("gps-off","precision","service-error","voice-unavailable","audio-error").contains(status))status="idle";stopForeground(true);emit();super.onDestroy();
 }
}
