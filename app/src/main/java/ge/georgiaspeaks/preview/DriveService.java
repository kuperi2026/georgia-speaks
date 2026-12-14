package ge.georgiaspeaks.preview;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.location.*;
import android.media.*;
import android.os.*;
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
 private double previousDistance=Double.NaN,previousForward=Double.NaN;
 private long lastAuto=0;
 @Override public void onCreate(){
  super.onCreate(); gps=(LocationManager)getSystemService(LOCATION_SERVICE); audio=(AudioManager)getSystemService(AUDIO_SERVICE);
  try(InputStream in=getAssets().open("stops.js"); ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);
   String raw=out.toString("UTF-8");stops=new JSONArray(raw.substring(raw.indexOf('['),raw.lastIndexOf(']')+1));
  }catch(Exception e){stops=new JSONArray();}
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
   gps.removeUpdates(this);handler.removeCallbacksAndMessages(null);gate.reset();gate.next=Math.max(1,Math.min(i.getIntExtra("index",0),stops.length()-1));previousDistance=previousForward=Double.NaN;lastAuto=0;active=true;simulation=SIM.equals(mode);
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
  if(Build.VERSION.SDK_INT>=26 && focusRequest!=null)audio.abandonAudioFocusRequest(focusRequest);
  else audio.abandonAudioFocus(focus);
  playing=false;paused=false;
 }
 private void pause(){
  if(player!=null && playing){player.pause();paused=true;playing=false;}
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
  JSONObject recordings=story.optJSONObject("recordings");
  String track=recordings==null?story.optString("audio"):recordings.optString(lang,story.optString("audio"));
  try(AssetFileDescriptor afd=getAssets().openFd(track)){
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
  // Stay on the selected established pilot sequence. A later nearby stop must not
  // jump the pointer across a hairpin, a branch, or a story still in progress.
  JSONObject stop=stops.optJSONObject(gate.next), before=stops.optJSONObject(Math.max(0,gate.next-1));
  double d=RouteGate.distance(x.getLatitude(),x.getLongitude(),stop.optDouble("lat"),stop.optDouble("lon"));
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
  active=false;simulation=false;index=-1;if(!Arrays.asList("gps-off","precision","service-error","voice-unavailable","audio-error").contains(status))status="idle";stopForeground(true);emit();super.onDestroy();
 }
}
