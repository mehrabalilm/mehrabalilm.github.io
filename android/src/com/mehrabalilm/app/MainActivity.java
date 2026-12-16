package com.mehrabalilm.app;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.ArrayList;

public class MainActivity extends Activity {
    public FrameLayout content;
    private LinearLayout nav;
    private final ArrayList<Screen> stack = new ArrayList<Screen>();
    private HomeView home;
    private MushafView mushaf;
    private AdhkarView adhkar;
    private RecitersView reciters;
    private MoreView more;
    private TextView[] tabs;
    private int tab = 0;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Ui.init(this);
        Data.init(this);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Ui.BG);

        content = new FrameLayout(this);
        content.setPadding(0, 0, 0, Ui.dp(this, 62));
        root.addView(content, new FrameLayout.LayoutParams(-1, -1));

        nav = buildNav();
        FrameLayout.LayoutParams nlp = new FrameLayout.LayoutParams(-1, Ui.dp(this, 62));
        nlp.gravity = Gravity.BOTTOM;
        root.addView(nav, nlp);

        setContentView(root);
        selectTab(0);
        askPermissions();
        startService(new Intent(this, PrayerService.class));
    }

    private LinearLayout buildNav() {
        LinearLayout bar = Ui.row(this);
        bar.setBackgroundColor(0xFF0A1712);
        bar.setPadding(0, Ui.dp(this, 6), 0, Ui.dp(this, 6));
        String[] names = {"الرئيسية", "المصحف", "الأذكار", "القراء", "المزيد"};
        tabs = new TextView[names.length];
        for (int i = 0; i < names.length; i++) {
            final int idx = i;
            TextView t = Ui.tv(this, names[i], 12, Ui.MUTED, false);
            t.setGravity(Gravity.CENTER);
            t.setLayoutParams(new LinearLayout.LayoutParams(0, -1, 1f));
            t.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { selectTab(idx); }
            });
            tabs[i] = t;
            bar.addView(t);
        }
        return bar;
    }

    public void selectTab(int i) {
        tab = i;
        for (int k = 0; k < tabs.length; k++) {
            tabs[k].setTextColor(k == i ? Ui.GOLD : Ui.MUTED);
            tabs[k].setTypeface(k == i ? Ui.fontBold() : Ui.font());
        }
        Screen s;
        if (i == 0) {
            if (home == null) home = new HomeView(this);
            s = home;
        } else if (i == 1) {
            if (mushaf == null) mushaf = new MushafView(this);
            s = mushaf;
        } else if (i == 2) {
            if (adhkar == null) adhkar = new AdhkarView(this);
            s = adhkar;
        } else if (i == 3) {
            if (reciters == null) reciters = new RecitersView(this);
            s = reciters;
        } else {
            if (more == null) more = new MoreView(this);
            s = more;
        }
        stack.clear();
        content.removeAllViews();
        stack.add(s);
        content.addView(s, new FrameLayout.LayoutParams(-1, -1));
        s.onShow();
    }

    public void push(Screen s) {
        Screen top = stack.get(stack.size() - 1);
        top.onHide();
        stack.add(s);
        content.addView(s, new FrameLayout.LayoutParams(-1, -1));
        s.onShow();
    }

    public void pop() {
        if (stack.size() <= 1) return;
        Screen top = stack.remove(stack.size() - 1);
        top.onHide();
        content.removeView(top);
        stack.get(stack.size() - 1).onShow();
    }

    @Override
    public void onBackPressed() {
        if (stack.size() > 1) {
            Screen top = stack.get(stack.size() - 1);
            if (!top.onBack()) pop();
            return;
        }
        Screen top = stack.get(0);
        if (top.onBack()) return;
        if (tab != 0) { selectTab(0); return; }
        super.onBackPressed();
    }

    public void refreshHome() {
        if (home != null) home.reload();
    }

    private void askPermissions() {
        ArrayList<String> need = new ArrayList<String>();
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED)
            need.add(Manifest.permission.ACCESS_FINE_LOCATION);
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED)
            need.add("android.permission.POST_NOTIFICATIONS");
        if (!need.isEmpty()) {
            requestPermissions(need.toArray(new String[0]), 11);
        } else {
            locateNow();
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        locateNow();
    }

    public void locateNow() {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) return;
        try {
            final LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            Location best = null;
            for (String p : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
                try {
                    Location l = lm.getLastKnownLocation(p);
                    if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
                } catch (Exception ignored) {}
            }
            if (best != null) apply(best);
            final LocationListener listener = new LocationListener() {
                public void onLocationChanged(Location l) {
                    apply(l);
                    try { lm.removeUpdates(this); } catch (Exception ignored) {}
                }
                public void onStatusChanged(String a, int b, Bundle c) {}
                public void onProviderEnabled(String a) {}
                public void onProviderDisabled(String a) {}
            };
            boolean asked = false;
            for (String p : new String[]{LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER}) {
                try {
                    if (lm.isProviderEnabled(p)) { lm.requestLocationUpdates(p, 0, 0, listener, Looper.getMainLooper()); asked = true; }
                } catch (Exception ignored) {}
            }
            if (asked) {
                new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                    public void run() {
                        try { lm.removeUpdates(listener); } catch (Exception ignored) {}
                    }
                }, 25000);
            }
        } catch (Exception ignored) {}
    }

    private void apply(Location l) {
        Prefs.setLocation(this, l.getLatitude(), l.getLongitude(), "موقعي الحالي");
        refreshHome();
        sendBroadcast(new Intent("com.mehrabalilm.app.REFRESH"));
    }
}
