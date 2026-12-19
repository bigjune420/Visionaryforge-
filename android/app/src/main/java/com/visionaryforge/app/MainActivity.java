package com.visionaryforge.app;
import android.app.*;import android.os.*;import android.webkit.*;import android.util.Rational;import android.content.res.Configuration;
public class MainActivity extends Activity {
 android.widget.FrameLayout safeRoot;
 WebView web; boolean playing=false; Handler handler=new Handler(Looper.getMainLooper()); Runnable check=()->poll();
 
 private static final int MEDIA_PICKER_REQUEST=7401;
 private ValueCallback<android.net.Uri[]> pendingMedia;
 private boolean trustedPage(WebView view){
   android.net.Uri location=android.net.Uri.parse(view.getUrl()==null?"":view.getUrl());
   return "https".equals(location.getScheme()) &&
     "deploy-preview-1--visionaryforge-staging.netlify.app".equals(location.getHost()) &&
     (location.getPort()==-1 || location.getPort()==443);
 }
 private void finishMedia(android.net.Uri[] result){
   ValueCallback<android.net.Uri[]> callback=pendingMedia;
   pendingMedia=null;
   if(callback!=null)callback.onReceiveValue(result);
   if(!isDestroyed())params();
 }
 private boolean allowedMedia(android.net.Uri uri){
   if(uri==null || !"content".equals(uri.getScheme()) ||
       !android.provider.DocumentsContract.isDocumentUri(this,uri))return false;
   try {
     if(checkUriPermission(uri,android.os.Process.myPid(),android.os.Process.myUid(),android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)!=android.content.pm.PackageManager.PERMISSION_GRANTED)return false;
     String type=getContentResolver().getType(uri);
     return type!=null && (type.startsWith("image/")||type.startsWith("video/")||type.startsWith("audio/"));
   }catch(RuntimeException rejected){return false;}
 }
 private final class MediaChromeClient extends WebChromeClient {
   @Override public boolean onShowFileChooser(WebView view,ValueCallback<android.net.Uri[]> callback,FileChooserParams request){
     if(!trustedPage(view)||isInPictureInPictureMode()){callback.onReceiveValue(null);return true;}
     if(pendingMedia!=null){callback.onReceiveValue(null);return true;}
     pendingMedia=callback;
     params();
     android.content.Intent picker=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);
     picker.addCategory(android.content.Intent.CATEGORY_OPENABLE);
     picker.setType("*/*");
     picker.putExtra(android.content.Intent.EXTRA_MIME_TYPES,new String[]{"image/*","video/*","audio/*"});
     picker.putExtra(android.content.Intent.EXTRA_ALLOW_MULTIPLE,request.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
     picker.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
     try {startActivityForResult(picker,MEDIA_PICKER_REQUEST);}
     catch(android.content.ActivityNotFoundException unavailable){finishMedia(null);}
     return true;
   }
 }
 @Override protected void onActivityResult(int requestCode,int resultCode,android.content.Intent data){
   super.onActivityResult(requestCode,resultCode,data);
   if(requestCode!=MEDIA_PICKER_REQUEST||pendingMedia==null)return;
   java.util.ArrayList<android.net.Uri> selected=new java.util.ArrayList<>();
   if(resultCode==RESULT_OK && data!=null && trustedPage(web)){
     android.content.ClipData clips=data.getClipData();
     if(clips!=null){
       for(int i=0;i<clips.getItemCount();i++){
         android.net.Uri uri=clips.getItemAt(i).getUri();
         if(!allowedMedia(uri)){finishMedia(null);return;}
         selected.add(uri);
       }
     }else if(allowedMedia(data.getData()))selected.add(data.getData());
   }
   finishMedia(selected.isEmpty()?null:selected.toArray(new android.net.Uri[0]));
 }
 void params(){PictureInPictureParams.Builder b=new PictureInPictureParams.Builder().setAspectRatio(new Rational(16,9));if(Build.VERSION.SDK_INT>=31)b.setAutoEnterEnabled(playing&&pendingMedia==null);setPictureInPictureParams(b.build());}
 private void attachSafeWebView(){
   safeRoot=new android.widget.FrameLayout(this);
   safeRoot.setBackgroundColor(android.graphics.Color.rgb(19,18,32));
   if(Build.VERSION.SDK_INT>=30){
     getWindow().setDecorFitsSystemWindows(false);
     safeRoot.setOnApplyWindowInsetsListener((view,insets)->{
       int types=android.view.WindowInsets.Type.systemBars()|android.view.WindowInsets.Type.displayCutout();
       android.graphics.Insets safe=isInPictureInPictureMode()?android.graphics.Insets.NONE:insets.getInsets(types);
       view.setPadding(safe.left,safe.top,safe.right,safe.bottom);
       // The parent owns system-bar spacing; keep IME insets available to the WebView.
       return new android.view.WindowInsets.Builder(insets).setInsets(types,android.graphics.Insets.NONE).build();
     });
   }
   safeRoot.addView(web,new android.widget.FrameLayout.LayoutParams(-1,-1));
   setContentView(safeRoot);
   safeRoot.requestApplyInsets();
 }
 @Override public void onCreate(Bundle state){super.onCreate(state);web=new WebView(this);attachSafeWebView();web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowFileAccessFromFileURLs(false);web.getSettings().setAllowUniversalAccessFromFileURLs(false);web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);web.getSettings().setUseWideViewPort(true);web.getSettings().setLoadWithOverviewMode(true);web.getSettings().setTextZoom(100);web.setWebViewClient(new WebViewClient(){@Override public void onPageFinished(WebView v,String url){poll();}});web.setWebChromeClient(new MediaChromeClient());web.loadUrl("https://deploy-preview-1--visionaryforge-staging.netlify.app/");}
 void poll(){handler.removeCallbacks(check);web.evaluateJavascript("Array.from(document.querySelectorAll('video:not(.inline-preview)')).some(v=>!v.paused&&!v.ended&&!v.muted)",result->{if(isDestroyed())return;playing="true".equals(result);params();handler.postDelayed(check,500);});}
 @Override protected void onUserLeaveHint(){super.onUserLeaveHint();if(playing&&pendingMedia==null&&!isInPictureInPictureMode())enterPictureInPictureMode(new PictureInPictureParams.Builder().setAspectRatio(new Rational(16,9)).build());}
 @Override public void onPictureInPictureModeChanged(boolean inPip,Configuration config){super.onPictureInPictureModeChanged(inPip,config);if(Build.VERSION.SDK_INT>=30&&safeRoot!=null){if(inPip)safeRoot.setPadding(0,0,0,0);safeRoot.requestApplyInsets();}web.evaluateJavascript(inPip?"document.querySelectorAll('video').forEach(v=>v.classList.toggle('vf-native-active',!v.paused&&!v.ended&&!v.muted&&!v.classList.contains('inline-preview')));document.documentElement.classList.add('native-pip');if(!document.getElementById('native-pip-style')){let s=document.createElement('style');s.id='native-pip-style';s.textContent='.native-pip body *{visibility:hidden!important}.native-pip video.vf-native-active{visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-height:none!important;object-fit:contain!important;z-index:2147483647!important}.native-pip body{background:black!important}';document.head.append(s)}":"document.documentElement.classList.remove('native-pip')",null);}
 @Override protected void onDestroy(){handler.removeCallbacksAndMessages(null);if(pendingMedia!=null){pendingMedia.onReceiveValue(null);pendingMedia=null;}web.destroy();super.onDestroy();}
}