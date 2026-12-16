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
import android.widget.ImageView;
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
    private MutoonView mutoon;
    private MoreView more;
    private TextView[] labels;
    private ImageView[] icons;
    private LinearLayout[] items;
    private int tab = 0;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Ui.init(this);
        Data.init(this);

        FrameLayout root = new FrameLayout(this);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        root.setBackgroundColor(Ui.BG);
        root.setClipChildren(false);

        content = new FrameLayout(this);
        content.setPadding(0, 0, 0, Ui.dp(this, 72));
        root.addView(content, new FrameLayout.LayoutParams(-1, -1));

        nav = buildNav();
        FrameLayout.LayoutParams nlp = new FrameLayout.LayoutParams(-1, Ui.dp(this, 72));
        nlp.gravity = Gravity.BOTTOM;
        root.addView(nav, nlp);

        setContentView(root);
        selectTab(0);
        handleIntent(getIntent());
        askPermissions();
        startService(new Intent(this, PrayerService.class));
    }

    private LinearLayout buildNav() {
        LinearLayout bar = Ui.row(this);
        bar.setClipChildren(false);
        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{0xFB0B1A15, 0xFE050D0A});
        bar.setBackground(bg);
        bar.setPadding(Ui.dp(this, 4), Ui.dp(this, 8), Ui.dp(this, 4), Ui.dp(this, 8));
        bar.setWeightSum(5);

        String[] names = {"الرئيسية", "المتون", "المصحف", "الأذكار", "المزيد"};
        int[] res = {R.drawable.ic_home, R.drawable.ic_book, R.drawable.ic_mushaf,
                R.drawable.ic_adhkar, R.drawable.ic_more};
        labels = new TextView[5];
        icons = new ImageView[5];
        items = new LinearLayout[5];
        for (int i = 0; i < 5; i++) {
            final int idx = i;
            LinearLayout item = Ui.col(this);
            item.setGravity(Gravity.CENTER);
            item.setLayoutParams(new LinearLayout.LayoutParams(0, -1, 1f));
            item.setClipChildren(false);

            if (i == 2) {
                LinearLayout circle = Ui.col(this);
                circle.setGravity(Gravity.CENTER);
                circle.setBackground(Ui.goldGrad(this, 26));
                circle.setElevation(Ui.dp(this, 6));
                LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(Ui.dp(this, 52), Ui.dp(this, 52));
                clp.topMargin = -Ui.dp(this, 19);
                circle.setLayoutParams(clp);
                ImageView ic = Ui.icon(this, res[i], 23, 0xFF0B1A15);
                circle.addView(ic);
                item.addView(circle);
                icons[i] = ic;
            } else {
                ImageView ic = Ui.icon(this, res[i], 21, 0xFFC2D3CA);
                item.addView(ic);
                icons[i] = ic;
            }

            TextView lb = Ui.tv(this, names[i], 11.5f, 0xFFC2D3CA, true);
            lb.setGravity(Gravity.CENTER);
            lb.setPadding(0, Ui.dp(this, 4), 0, 0);
            item.addView(lb);
            labels[i] = lb;

            item.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { selectTab(idx); }
            });
            items[i] = item;
            bar.addView(item);
        }
        return bar;
    }

    public void selectTab(int i) {
        tab = i;
        for (int k = 0; k < 5; k++) {
            boolean on = k == i;
            labels[k].setTextColor(on ? 0xFFF4DDA4 : 0xFFC2D3CA);
            if (k != 2) icons[k].setColorFilter(on ? 0xFFF4DDA4 : 0xFFC2D3CA);
        }
        Screen s;
        if (i == 0) {
            if (home == null) home = new HomeView(this);
            s = home;
        } else if (i == 1) {
            if (mutoon == null) mutoon = new MutoonView(this);
            s = mutoon;
        } else if (i == 2) {
            if (mushaf == null) mushaf = new MushafView(this);
            s = mushaf;
        } else if (i == 3) {
            if (adhkar == null) adhkar = new AdhkarView(this);
            s = adhkar;
        } else {
            if (more == null) more = new MoreView(this);
            s = more;
        }
        if (!stack.isEmpty()) stack.get(stack.size() - 1).onHide();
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
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleIntent(intent);
    }

    private void handleIntent(Intent intent) {
        if (intent == null) return;
        String open = intent.getStringExtra("open");
        if (open == null) return;
        if ("adhkar".equals(open)) selectTab(3);
        else if ("qibla".equals(open)) {
            selectTab(0);
            push(new QiblaView(this));
        } else if ("reciters".equals(open)) {
            selectTab(0);
            push(new RecitersView(this));
        } else if ("times".equals(open)) {
            selectTab(0);
            push(new TimesView(this));
        } else if ("settings".equals(open)) {
            selectTab(4);
            push(new SettingsView(this));
        } else if ("tuhfa".equals(open)) {
            selectTab(0);
            push(new MatnView(this, "tuhfa"));
        } else if ("jaz".equals(open)) {
            selectTab(0);
            push(new MatnView(this, "jaz"));
        } else if ("wird".equals(open)) {
            selectTab(0);
            push(new WirdView(this));
        } else if ("event".equals(open)) {
            selectTab(0);
            push(new EventView(this));
        }
        intent.removeExtra("open");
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
        if (!need.isEmpty()) requestPermissions(need.toArray(new String[0]), 11);
        else locateNow();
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
    }
}
