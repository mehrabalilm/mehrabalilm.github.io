package com.mehrabalilm.app;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * التطبيق = الموقع نفسه داخل WebView: نفس HTML ونفس CSS، بدون أي إعادة رسم.
 */
public class MainActivity extends Activity {
    public static final String SITE = "https://mehrabalilm.github.io";
    private static final String HOST = "mehrabalilm.github.io";

    private WebView web;
    private FrameLayout splash;
    private LinearLayout offline;
    private android.webkit.ValueCallback<Uri[]> fileCallback;
    private String pendingUrl;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(0xFF08130F);
        getWindow().setNavigationBarColor(0xFF08130F);
        if (Build.VERSION.SDK_INT >= 23) {
            getWindow().getDecorView().setSystemUiVisibility(0);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF08130F);

        web = new WebView(this);
        web.setBackgroundColor(0xFF08130F);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setGeolocationEnabled(true);
        s.setAllowFileAccess(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(true);
        s.setSupportMultipleWindows(false);
        if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(false);
        CookieManager.getInstance().setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= 21) CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return handleUrl(req.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return handleUrl(Uri.parse(url));
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                if (splash != null) splash.setVisibility(View.GONE);
                offline.setVisibility(View.GONE);
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest req, WebResourceError err) {
                if (req != null && req.isForMainFrame()) loadOffline(v);
            }

            @Override
            public void onReceivedError(WebView v, int code, String desc, String failingUrl) {
                loadOffline(v);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                cb.invoke(origin, true, false);
            }

            @Override
            public boolean onShowFileChooser(WebView v, android.webkit.ValueCallback<Uri[]> cb,
                                             FileChooserParams params) {
                fileCallback = cb;
                try {
                    startActivityForResult(params.createIntent(), 12);
                    return true;
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() {
                    public void run() { request.deny(); }
                });
            }
        });

        web.setDownloadListener(new DownloadListener() {
            public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                try {
                    DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
                    r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    r.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS,
                            android.webkit.URLUtil.guessFileName(url, cd, mime));
                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    dm.enqueue(r);
                } catch (Exception ignored) {}
            }
        });

        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        splash = buildSplash();
        root.addView(splash, new FrameLayout.LayoutParams(-1, -1));
        offline = buildOffline();
        offline.setVisibility(View.GONE);
        root.addView(offline, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        pendingUrl = getIntent() == null ? null : getIntent().getStringExtra("url");
        web.loadUrl(pendingUrl != null ? pendingUrl : SITE);
        pendingUrl = null;

        askPermissions();
        try { startService(new Intent(this, PrayerService.class)); } catch (Exception ignored) {}
    }

    private void askPermissions() {
        java.util.ArrayList<String> need = new java.util.ArrayList<String>();
        if (checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION)
                != android.content.pm.PackageManager.PERMISSION_GRANTED)
            need.add(android.Manifest.permission.ACCESS_FINE_LOCATION);
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                != android.content.pm.PackageManager.PERMISSION_GRANTED)
            need.add("android.permission.POST_NOTIFICATIONS");
        if (!need.isEmpty()) requestPermissions(need.toArray(new String[0]), 11);
    }

    private boolean handleUrl(Uri uri) {
        if (uri == null) return false;
        String host = uri.getHost();
        if (host != null && (host.equals(HOST) || host.endsWith("." + HOST))) return false;
        // صفحات الموقع المستضافة على Workers (المصحف، بطاقات المتون) تفضل جوه التطبيق
        if (host != null && host.endsWith(".hamodedarwish86.workers.dev")) return false;
        if (host != null && (host.equals("cdn.islamic.network") || host.equals("everyayah.com"))) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException ignored) {}
        return true;
    }

    private FrameLayout buildSplash() {
        FrameLayout f = new FrameLayout(this);
        f.setBackgroundColor(0xFF08130F);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.mipmap.ic_launcher);
        int sz = (int) (96 * getResources().getDisplayMetrics().density);
        box.addView(logo, new LinearLayout.LayoutParams(sz, sz));
        TextView t = new TextView(this);
        t.setText("محراب العلم");
        t.setTextColor(0xFFE3C073);
        t.setTextSize(18);
        t.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.topMargin = (int) (14 * getResources().getDisplayMetrics().density);
        box.addView(t, lp);
        FrameLayout.LayoutParams blp = new FrameLayout.LayoutParams(-2, -2);
        blp.gravity = Gravity.CENTER;
        f.addView(box, blp);
        return f;
    }

    private LinearLayout buildOffline() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(0xFF08130F);
        TextView t = new TextView(this);
        t.setText("مفيش نت");
        t.setTextColor(0xFFF4F1E6);
        t.setTextSize(20);
        t.setGravity(Gravity.CENTER);
        box.addView(t);
        TextView sub = new TextView(this);
        sub.setText("اتأكد من الاتصال وحاول تاني");
        sub.setTextColor(0xFFA9BDB4);
        sub.setTextSize(13);
        sub.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(-2, -2);
        slp.topMargin = (int) (8 * getResources().getDisplayMetrics().density);
        box.addView(sub, slp);
        TextView btn = new TextView(this);
        btn.setText("حاول تاني");
        btn.setTextColor(0xFF0B1A15);
        btn.setTextSize(14);
        btn.setGravity(Gravity.CENTER);
        btn.setBackground(Ui.goldGrad(this, 14));
        int ph = (int) (12 * getResources().getDisplayMetrics().density);
        int pv = (int) (24 * getResources().getDisplayMetrics().density);
        btn.setPadding(pv, ph, pv, ph);
        LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(-2, -2);
        blp.topMargin = (int) (18 * getResources().getDisplayMetrics().density);
        blp.gravity = Gravity.CENTER;
        box.addView(btn, blp);
        btn.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                offline.setVisibility(View.GONE);
                splash.setVisibility(View.VISIBLE);
                web.reload();
            }
        });
        return box;
    }

    private void loadOffline(WebView v) {
        if (v == null) return;
        String cur = v.getUrl();
        if (cur != null && cur.startsWith("file:///android_asset/offline")) return;
        v.loadUrl("file:///android_asset/offline.html");
        if (offline != null) offline.setVisibility(View.GONE);
    }

    private void showOffline() {
        if (offline != null) offline.setVisibility(View.VISIBLE);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == 12 && fileCallback != null) {
            fileCallback.onReceiveValue(android.webkit.WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCallback = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String url = intent == null ? null : intent.getStringExtra("url");
        if (url != null && web != null) web.loadUrl(url);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }
}
