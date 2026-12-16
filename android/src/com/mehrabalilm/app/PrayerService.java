package com.mehrabalilm.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

import java.util.Date;

public class PrayerService extends Service {
    public static final String CH = "prayer_ongoing";
    public static final int ID = 1001;
    private Handler handler;
    private Runnable tick;
    private String lastText = "";
    private boolean started = false;

    @Override
    public void onCreate() {
        super.onCreate();
        handler = new Handler(Looper.getMainLooper());
        createChannel();
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            NotificationChannel ch = new NotificationChannel(CH, "مواقيت الصلاة", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("إشعار ثابت بالصلاة القادمة والوقت الباقي");
            ch.setShowBadge(false);
            ch.setSound(null, null);
            ch.enableVibration(false);
            nm.createNotificationChannel(ch);
        }
    }

    private String[] compute() {
        Date now = new Date();
        Date[] t = Prayer.times(this, now);
        int idx = Prayer.nextIndex(t, now);
        if (idx < 0) {
            t = Prayer.times(this, Prayer.tomorrow(now));
            idx = 0;
        }
        if (t == null || t[idx] == null) return new String[]{"مواقيت الصلاة", "تعذّر حساب المواقيت"};
        String title = "الصلاة القادمة: " + Prayer.NAMES[idx];
        String text = Prayer.hhmm(this, t[idx]) + " · " + Ui.countdown(t[idx].getTime() - now.getTime());
        return new String[]{title, text};
    }

    private Notification build(String title, String text) {
        Intent i = new Intent(this, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, i,
                Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                        : PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) b = new Notification.Builder(this, CH);
        else b = new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_stat_logo)
                .setContentTitle(title)
                .setContentText(text)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setColor(0xFFC9A227)
                .setContentIntent(pi)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setCategory(Notification.CATEGORY_SERVICE);
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }

    private void refresh() {
        String[] s = compute();
        String key = s[0] + "|" + s[1];
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (!started) {
            startForeground(ID, build(s[0], s[1]));
            started = true;
            lastText = key;
            return;
        }
        if (!key.equals(lastText)) {
            lastText = key;
            nm.notify(ID, build(s[0], s[1]));
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (!Prefs.notifOn(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        refresh();
        if (tick == null) {
            tick = new Runnable() {
                public void run() {
                    refresh();
                    handler.postDelayed(this, 15000);
                }
            };
            handler.postDelayed(tick, 15000);
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        if (handler != null && tick != null) handler.removeCallbacks(tick);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
