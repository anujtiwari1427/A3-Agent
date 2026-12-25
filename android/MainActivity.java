package com.anujtiwari.a3agent;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintManager;
import android.view.*;
import android.webkit.*;
import android.widget.*;

public final class MainActivity extends Activity {
    private static final String HOST = "a3-agent-omega.vercel.app";
    private static final String HOME = "https://" + HOST + "/dashboard";
    private static final int PICK = 21;
    private WebView web;
    private ValueCallback<Uri[]> pending;
    private LinearLayout error;
    private ProgressBar progress;

    private boolean trusted(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority());
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets pad = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(pad.left, pad.top, pad.right, pad.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        web = new WebView(this);
        web.setBackgroundColor(0xff0b0d15);
        root.addView(web);
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        root.addView(progress, new FrameLayout.LayoutParams(-1, (int)(4*getResources().getDisplayMetrics().density), Gravity.TOP));
        error = new LinearLayout(this);
        error.setBackgroundColor(0xff0b0d15);
        error.setOrientation(LinearLayout.VERTICAL);
        error.setGravity(Gravity.CENTER);
        TextView title = new TextView(this);
        title.setText("A3 Agent");
        title.setTextSize(26);
        title.setTextColor(0xffc2b2ff);
        error.addView(title);
        TextView help = new TextView(this);
        help.setText("Couldn’t load the workspace.\nCheck your connection and try again.");
        help.setGravity(Gravity.CENTER);
        help.setPadding(24,32,24,32);
        error.addView(help);
        Button retry = new Button(this);
        retry.setText("Try again");
        retry.setOnClickListener(v -> { error.setVisibility(View.GONE); web.loadUrl(HOME); });
        error.addView(retry);
        error.setVisibility(View.GONE);
        root.addView(error);
        setContentView(root);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (trusted(u)) return false;
                if (req.isForMainFrame() && "a3print".equals(u.getScheme()) && view.getUrl()!=null
                        && trusted(Uri.parse(view.getUrl()))) {
                    PrintManager pm = (PrintManager)getSystemService(PRINT_SERVICE);
                    pm.print("A3 Report", view.createPrintDocumentAdapter("A3 Report"), null);
                }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest req, WebResourceError e) {
                if(req.isForMainFrame()) error.setVisibility(View.VISIBLE);
            }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest req, WebResourceResponse res) {
                if(req.isForMainFrame()) error.setVisibility(View.VISIBLE);
            }
            @Override public void onPageFinished(WebView v, String url) {
                if(trusted(Uri.parse(url))) v.evaluateJavascript("window.print=function(){location.href='a3print://report'}",null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView v,int percent) {
                progress.setProgress(percent);
                progress.setVisibility(percent==100 ? View.GONE : View.VISIBLE);
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if(v.getUrl()==null || !trusted(Uri.parse(v.getUrl()))) return false;
                if(pending!=null) pending.onReceiveValue(null);
                pending = callback;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(pick,PICK); }
                catch(android.content.ActivityNotFoundException ex) { pending=null; callback.onReceiveValue(null); }
                return true;
            }
        });
        web.loadUrl(HOME);
    }

    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if(request==PICK && pending!=null) {
            Uri uri = result==RESULT_OK && data!=null ? data.getData() : null;
            ValueCallback<Uri[]> callback=pending;
            pending=null;
            callback.onReceiveValue(uri!=null && "content".equals(uri.getScheme()) ? new Uri[]{uri} : null);
        }
    }

    @Override public void onBackPressed() {
        if(web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if(pending!=null) pending.onReceiveValue(null);
        ((ViewGroup)web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
