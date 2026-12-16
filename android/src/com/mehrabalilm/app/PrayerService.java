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
import android.content.res.Configuration;
import android.widget.RemoteViews;

import java.util.Date;

/** إشعار ثابت بالصلاة القادمة: اسم الصلاة + الوقت + عدّاد كل ثانية + زرّي أذكار والقبلة. */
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
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            NotificationChannel ch = new NotificationChannel(CH, "مواقيت الصلاة", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("إشعار ثابت بالصلاة القادمة والوقت الباقي");
            ch.setShowBadge(false);
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setVibrationPattern(new long[]{0});
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
    }

    /** [الاسم، الوقت، العدّاد، وقت الصلاة بالمللي] للصلاة القادمة. */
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

    private PendingIntent open(String what, int code) {
        Intent i = new Intent(this, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (what != null) i.putExtra("open", what);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(this, code, i, flags);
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
                .setCategory(Notification.CATEGORY_SERVICE);

        boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
        int cMain = night ? 0xFFFFFFFF : 0xFF1B1B1F;
        int cGold = night ? 0xFFE3C073 : 0xFF8A6D1F;
        RemoteViews big = new RemoteViews(getPackageName(), R.layout.notif_prayer);
        big.setTextViewText(R.id.nf_name, name);
        big.setTextViewText(R.id.nf_time, time);
        big.setTextViewText(R.id.nf_cd, "باقي " + cd);
        big.setTextColor(R.id.nf_name, cMain);
        big.setTextColor(R.id.nf_time, cMain);
        big.setTextColor(R.id.nf_cd, cGold);
        b.setCustomBigContentView(big);
        if (Build.VERSION.SDK_INT >= 24) b.setStyle(new Notification.DecoratedCustomViewStyle());

        Notification.Action a1 = new Notification.Action.Builder(
                android.graphics.drawable.Icon.createWithResource(this, R.drawable.ic_adhkar),
                "أذكار", open("adhkar", 2)).build();
        Notification.Action a2 = new Notification.Action.Builder(
                android.graphics.drawable.Icon.createWithResource(this, R.drawable.ic_qibla),
                "القبلة", open("qibla", 3)).build();
        b.addAction(a1);
        b.addAction(a2);

        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }

    private void refresh() {
        String[] s = compute();
        boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
        String key = s[0] + "|" + s[1] + "|" + (night ? "n" : "d");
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
