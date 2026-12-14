package ge.georgiaspeaks.preview;

import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.*;
import android.webkit.*;

public class MainActivity extends Activity {
 private WebView view;
 private final Handler refreshHandler=new Handler(Looper.getMainLooper());
 private boolean fetching=false;
 private final Runnable poll=new Runnable(){
  public void run(){
   refreshHandler.removeCallbacks(this);
   refreshHandler.postDelayed(this,300000);
   if(fetching)return;
   fetching=true;
   new Thread(()->{
    boolean changed=GuideFeed.refresh(getApplicationContext());
    runOnUiThread(()->{
     fetching=false;
     if(changed&&!isDestroyed()&&view!=null)view.evaluateJavascript("window.syncGuide&&window.syncGuide()",null);
    });
   },"GuideFeed").start();
  }
 };
 private String language="en";
 private int requestedAnchor=0;
 private final BroadcastReceiver receiver=new BroadcastReceiver(){public void onReceive(Context c,Intent i){update();}};
 @Override public void onCreate(Bundle state){
  super.onCreate(state);view=new WebView(this);
  view.getSettings().setJavaScriptEnabled(true);view.getSettings().setDomStorageEnabled(true);
  view.getSettings().setAllowFileAccess(false);view.getSettings().setAllowContentAccess(false);
  view.getSettings().setBlockNetworkLoads(true);view.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);
  view.getSettings().setAllowFileAccessFromFileURLs(false);view.getSettings().setAllowUniversalAccessFromFileURLs(false);
  view.setWebViewClient(new WebViewClient(){
    @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
    @Override public void onPageFinished(WebView w,String u){update();}
  });
  view.addJavascriptInterface(new Bridge(),"TourAndroid");
  setContentView(view);view.loadUrl("file:///android_asset/index.html");
 }
 @Override protected void onStart(){
  super.onStart();refreshHandler.post(poll);IntentFilter f=new IntentFilter(DriveService.EVENT);
  if(Build.VERSION.SDK_INT>=33)registerReceiver(receiver,f,Context.RECEIVER_NOT_EXPORTED);else registerReceiver(receiver,f);
  update();
 }
 @Override protected void onStop(){refreshHandler.removeCallbacks(poll);unregisterReceiver(receiver);super.onStop();}
 @Override protected void onDestroy(){view.removeJavascriptInterface("TourAndroid");view.destroy();super.onDestroy();}
 private void update(){
  if(view!=null)view.evaluateJavascript("window.nativeState&&window.nativeState("+DriveService.index+","+DriveService.active+","+DriveService.playing+","+DriveService.paused+","+org.json.JSONObject.quote(DriveService.status)+","+DriveService.lat+","+DriveService.lon+","+(DriveService.fixAt>0 && SystemClock.elapsedRealtime()-DriveService.fixAt<15000)+","+DriveService.accuracy+","+DriveService.fixAt+")",null);
 }
 private void send(String mode,int index){
  Intent intent=new Intent(this,DriveService.class).setAction(mode).putExtra("index",index).putExtra("lang",language);
  if(DriveService.STOP.equals(mode)||DriveService.PAUSE.equals(mode)||DriveService.RESUME.equals(mode)){
   if(DriveService.active || DriveService.playing || DriveService.paused || DriveService.index>=0)startService(intent);
  }else if(Build.VERSION.SDK_INT>=26)startForegroundService(intent);else startService(intent);
 }
 final class Bridge {
  @JavascriptInterface public String guideData(){return GuideFeed.current(getApplicationContext());}
  @JavascriptInterface public void openMap(String href){
   runOnUiThread(()->{
    android.net.Uri uri=android.net.Uri.parse(href);
    if(!"https".equals(uri.getScheme()) || !"www.google.com".equals(uri.getHost()) || !"/maps/search/".equals(uri.getPath()) || !"1".equals(uri.getQueryParameter("api")))return;
    try {startActivity(new Intent(Intent.ACTION_VIEW,uri));} catch(ActivityNotFoundException ignored) {}
   });
  }
  @JavascriptInterface public void command(String mode,int index,String lang){
   runOnUiThread(()->{
    if(!java.util.Arrays.asList("en","ka","ru").contains(lang))return;
    if(!java.util.Arrays.asList("start","stop").contains(mode))return;
    language=lang;
    if("start".equals(mode) && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){
     requestedAnchor=index;
     requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},12);
    }else send(mode,index);
   });
  }
 }
 @Override public void onRequestPermissionsResult(int r,String[] permissions,int[] results){
  super.onRequestPermissionsResult(r,permissions,results);
  if(r==12 && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED)send("start",requestedAnchor);
  else if(r==12)view.evaluateJavascript("window.nativeState&&window.nativeState(-1,false,false,false,'precision')",null);
 }
}

