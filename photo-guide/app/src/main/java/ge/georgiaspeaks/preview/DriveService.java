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
 private double previousDistance=Double.NaN,previousForward=Double.NaN;
 private long lastAuto=0;
 @Override public void onCreate(){
  super.onCreate(); gps=(LocationManager)getSystemService(LOCATION_SERVICE); 
  try(InputStream in=getAssets().open("stops.js"); ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);
   String raw=out.toString("UTF-8");stops=new JSONArray(raw.substring(raw.indexOf('['),raw.lastIndexOf(']')+1));
  }catch(Exception e){stops=new JSONArray();}
  if(Build.VERSION.SDK_INT>=26){
   NotificationChannel c=new NotificationChannel("drive","Georgia Speaks tour",NotificationManager.IMPORTANCE_LOW);c.setSound(null,null);
   getSystemService(NotificationManager.class).createNotificationChannel(c);
  }
 }
 @Override public IBinder onBind(Intent i){return null;}
 @Override public int onStartCommand(Intent i,int flags,int id){
  if(i==null)return START_NOT_STICKY;
  String mode=i.getAction(); if(mode==null)return START_NOT_STICKY;
  String l=i.getStringExtra("lang"); if(l!=null && Arrays.asList("en","ka","ru").contains(l))lang=l;
  if(STOP.equals(mode)){status="idle";stopForeground(true);stopSelf();return START_NOT_STICKY;}
  if(START.equals(mode) && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){
   status="precision";emit();if(!active)stopSelf();return START_NOT_STICKY;
  }
  try {
   int type=0;
   if(START.equals(mode) || (active && !simulation))type|=android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION;
   if(Build.VERSION.SDK_INT>=29)startForeground(47,note(),type);else startForeground(47,note());
  }catch(RuntimeException bad){status="service-error";emit();stopSelf();return START_NOT_STICKY;}
  if(PLAY.equals(mode)){return START_NOT_STICKY;}
  else {
   gps.removeUpdates(this);handler.removeCallbacksAndMessages(null);gate.reset();gate.next=Math.max(1,Math.min(i.getIntExtra("index",0)+1,stops.length()-1));previousDistance=previousForward=Double.NaN;lastAuto=0;active=true;simulation=SIM.equals(mode);
   index=-1;fixAt=0;if(simulation){stopSelf();return START_NOT_STICKY;}
   else try {
    if(!gps.isProviderEnabled(LocationManager.GPS_PROVIDER)){status="gps-off";active=false;emit();stopSelf();return START_NOT_STICKY;}
    status="locating";gps.requestLocationUpdates(LocationManager.GPS_PROVIDER,1000,0,this);
   }catch(SecurityException e){status="precision";active=false;emit();stopSelf();return START_NOT_STICKY;}
  }
  emit();return START_NOT_STICKY;
 }
 private Notification note(){
  PendingIntent front=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,DriveService.class).setAction(STOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,"drive"):new Notification.Builder(this);
  return b.setSound(null).setOnlyAlertOnce(true).setSmallIcon(android.R.drawable.ic_menu_mylocation).setContentTitle("Georgia Speaks · Tbilisi to Kazbegi").setContentText("GPS · Photo guide").setContentIntent(front).setOngoing(true).addAction(android.R.drawable.ic_delete,"End tour",stop).build();
 }
 private void emit(){
  sendBroadcast(new Intent(EVENT).setPackage(getPackageName()));
  if(active || playing || paused)getSystemService(NotificationManager.class).notify(47,note());
 }
 static double lat,lon;
 static float accuracy=90;
 static long fixAt;
 @Override public void onLocationChanged(Location x){
  if(!active||simulation||!x.hasAccuracy()||Float.isNaN(x.getAccuracy())||x.getAccuracy()>90)return;
  if(SystemClock.elapsedRealtimeNanos()-x.getElapsedRealtimeNanos()>15000000000L)return;
  long receivedAt=x.getElapsedRealtimeNanos()/1000000L;
  if(receivedAt<=fixAt)return;
  lat=x.getLatitude();lon=x.getLongitude();accuracy=x.getAccuracy();fixAt=receivedAt;
  // Stay on the selected established pilot sequence. A later nearby stop must not
  // jump the pointer across a hairpin, a branch, or a story still in progress.
  if(gate.next>=stops.length()){emit();return;}
  JSONObject stop=stops.optJSONObject(gate.next), before=stops.optJSONObject(Math.max(0,gate.next-1));
  double d=RouteGate.distance(x.getLatitude(),x.getLongitude(),stop.optDouble("lat"),stop.optDouble("lon"));
  double forward=RouteGate.distance(x.getLatitude(),x.getLongitude(),before.optDouble("lat"),before.optDouble("lon"));
  double separation=RouteGate.distance(stop.optDouble("lat"),stop.optDouble("lon"),before.optDouble("lat"),before.optDouble("lon"));
  boolean routeSide=forward < separation+Math.max(120,stop.optDouble("radius")*.30);
  if(!playing&&!paused&&routeSide && RouteGate.approaching(previousDistance,d,stop.optDouble("radius"),x.getAccuracy(),previousForward,forward)
    && SystemClock.elapsedRealtime()-lastAuto>3500){
   int fire=gate.next++;lastAuto=SystemClock.elapsedRealtime();previousDistance=previousForward=Double.NaN;index=fire;status="tracking";emit();return;
  }
  previousDistance=d;previousForward=forward;
  if(!playing&&!paused){status="tracking";emit();}
 }
 @Override public void onProviderEnabled(String name){}
 @Override public void onStatusChanged(String provider,int status,Bundle extras){}
 @Override public void onProviderDisabled(String name){if(active&&!simulation){status="gps-off";fixAt=0;emit();}}
 @Override public void onDestroy(){
  handler.removeCallbacksAndMessages(null);if(gps!=null)gps.removeUpdates(this);fixAt=0;
  active=false;simulation=false;index=-1;if(!Arrays.asList("gps-off","precision","service-error","voice-unavailable","audio-error").contains(status))status="idle";stopForeground(true);emit();super.onDestroy();
 }
}

