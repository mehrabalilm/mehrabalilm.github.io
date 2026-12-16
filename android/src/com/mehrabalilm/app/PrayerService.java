package com.mehrabalilm.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.res.Configuration;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.widget.RemoteViews;

import java.util.Date;

/**
 * إشعار ثابت كبير بالصلاة القادمة: الشعار + اسم الصلاة + الوقت + عدّاد حيّ + زرّي أذكار والقبلة.
 * صامت (مش heads-up) وبيرجع بعد إعادة التشغيل.
 */
public class PrayerService extends Service {
    public static final String CH = "prayer_ongoing";
    public static final int ID = 1001;
    private Handler handler;
    private Runnable tick;
    private String lastKey = "";
    private boolean started = false;

    @Override
    public void onCreate() {
        super.onCreate();
        handler = new Handler(Looper.getMainLooper());
        createChannel();
        try { Data.init(this); } catch (Exception ignored) {}
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            NotificationChannel ch = new NotificationChannel(CH, "مواقيت الصلاة", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("إشعار ثابت بالصلاة القادمة والوقت الباقي");
            ch.setShowBadge(false);
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
    }

    /** [الاسم، الوقت، العدّاد، وقت الصلاة بالمللي] */
    private String[] compute() {
        Date now = new Date();
        Date[] t = Prayer.times(this, now);
        int idx = Prayer.nextIndex(t, now);
        if (idx < 0) {
            Date[] tm = Prayer.times(this, Prayer.tomorrow(now));
            if (tm == null || tm[0] == null) return new String[]{"مواقيت الصلاة", "--", "", "0"};
            return new String[]{"فجر غد", Prayer.hhmm(this, tm[0]),
                    Ui.countdownAr(tm[0].getTime() - now.getTime()), "" + tm[0].getTime()};
        }
        if (t == null || t[idx] == null) return new String[]{"مواقيت الصلاة", "--", "", "0"};
        String name = Prayer.NAMES[idx];
        if (idx == 0 && Prayer.currentIndex(t, now) > 0) name = "فجر غد";
        return new String[]{name, Prayer.hhmm(this, t[idx]),
                Ui.countdownAr(t[idx].getTime() - now.getTime()), "" + t[idx].getTime()};
    }

    private PendingIntent open(String hash, int code) {
        Intent i = new Intent(this, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (hash != null) i.putExtra("url", MainActivity.SITE + hash);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(this, code, i, flags);
    }

    private boolean isNight() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
    }

    private Notification build(String name, String time, String cd, long target) {
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) b = new Notification.Builder(this, CH);
        else b = new Notification.Builder(this);

        b.setSmallIcon(R.drawable.ic_stat_logo)
                .setContentTitle(name)
                .setContentText(time + " · باقي " + cd)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(true)
                .setWhen(target)
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .setColor(0xFFE3C073)
                .setContentIntent(open(null, 1))
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setCategory(Notification.CATEGORY_SERVICE)
                .setPriority(Notification.PRIORITY_LOW);

        boolean night = isNight();
        int cMain = night ? 0xFFFFFFFF : 0xFF1B1B1F;
        int cGold = night ? 0xFFE3C073 : 0xFF8A6D1F;
        RemoteViews big = new RemoteViews(getPackageName(), R.layout.notif_prayer);
        big.setImageViewResource(R.id.nf_logo, R.mipmap.ic_launcher);
        big.setTextViewText(R.id.nf_name, name);
        big.setTextViewText(R.id.nf_time, time);
        big.setTextViewText(R.id.nf_cd, "باقي " + cd);
        big.setTextColor(R.id.nf_name, cMain);
        big.setTextColor(R.id.nf_time, cMain);
        big.setTextColor(R.id.nf_cd, cGold);
        if (Build.VERSION.SDK_INT >= 24) {
            b.setStyle(new Notification.DecoratedCustomViewStyle());
            b.setCustomBigContentView(big);
        } else {
            b.setCustomContentView(big);
        }

        if (Build.VERSION.SDK_INT >= 23) {
            b.addAction(new Notification.Action.Builder(
                    android.graphics.drawable.Icon.createWithResource(this, R.drawable.ic_stat_logo),
                    "أذكار", open("#/adhkar", 2)).build());
            b.addAction(new Notification.Action.Builder(
                    android.graphics.drawable.Icon.createWithResource(this, R.drawable.ic_stat_logo),
                    "القبلة", open("#/qibla", 3)).build());
        } else {
            b.addAction(R.drawable.ic_stat_logo, "أذكار", open("#/adhkar", 2));
            b.addAction(R.drawable.ic_stat_logo, "القبلة", open("#/qibla", 3));
        }

        return b.build();
    }

    private void refresh() {
        String[] s = compute();
        String key = s[0] + "|" + s[1] + "|" + (isNight() ? "n" : "d");
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification n = build(s[0], s[1], s[2], Long.parseLong(s[3]));
        if (!started) {
            startForeground(ID, n);
            started = true;
            lastKey = key;
            return;
        }
        if (!key.equals(lastKey)) {
            lastKey = key;
            nm.notify(ID, n);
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
                    handler.postDelayed(this, 30000);
                }
            };
            handler.postDelayed(tick, 30000);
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
