package com.mehrabalilm.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;

public class SettingsView extends Screen {
    public SettingsView(MainActivity a) {
        super(a);
        setBackgroundColor(Ui.BG);
        ScrollView sv = new ScrollView(a);
        LinearLayout root = Ui.col(a);
        root.setPadding(Ui.dp(a, 16), Ui.dp(a, 20), Ui.dp(a, 16), Ui.dp(a, 24));

        LinearLayout head = Ui.row(a);
        TextView back = Ui.tv(a, "‹ رجوع", 14, Ui.GOLD, true);
        back.setPadding(0, 0, Ui.dp(a, 12), 0);
        back.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { act.pop(); }
        });
        head.addView(back);
        head.addView(Ui.tv(a, "الإعدادات", 20, Ui.GOLD_L, true));
        root.addView(head);
        root.addView(Ui.gap(a, 14));

        LinearLayout notifCard = Ui.card(a);
        LinearLayout nr = Ui.row(a);
        nr.addView(Ui.tv(a, "الإشعار الثابت بالصلاة القادمة", 15, Ui.TEXT, true),
                new LinearLayout.LayoutParams(0, -2, 1f));
        final Switch sw = new Switch(a);
        sw.setChecked(Prefs.notifOn(a));
        sw.setOnCheckedChangeListener(new android.widget.CompoundButton.OnCheckedChangeListener() {
            public void onCheckedChanged(android.widget.CompoundButton b, boolean v) {
                Prefs.setNotif(act, v);
                Intent i = new Intent(act, PrayerService.class);
                if (v) act.startService(i);
                else act.stopService(i);
            }
        });
        nr.addView(sw);
        notifCard.addView(nr);
        TextView hint = Ui.tv(a, "إشعار دائم يعرض الصلاة القادمة والوقت الباقي، ويتحدّث كل دقيقة ويتبع الصلاة التالية تلقائيًا، ويعود بعد إعادة تشغيل الهاتف.", 12, Ui.MUTED, false);
        hint.setPadding(0, Ui.dp(a, 6), 0, 0);
        hint.setLineSpacing(Ui.dp(a, 4), 1f);
        notifCard.addView(hint);
        root.addView(notifCard);

        root.addView(Ui.gap(a, 12));
        LinearLayout batt = Ui.card(a);
        batt.addView(Ui.tv(a, "تشغيل دائم في الخلفية", 15, Ui.TEXT, true));
        TextView bh = Ui.tv(a, "لو الإشعار وقف لوحده بعد فترة، اسمح للتطبيق بالعمل بدون تحسين البطارية.", 12, Ui.MUTED, false);
        bh.setPadding(0, Ui.dp(a, 6), 0, Ui.dp(a, 10));
        batt.addView(bh);
        TextView open = Ui.pill(a, "فتح إعدادات البطارية", Ui.SURFACE2, Ui.GOLD_L);
        open.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                try {
                    if (Build.VERSION.SDK_INT >= 23) {
                        Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                                Uri.parse("package:" + act.getPackageName()));
                        act.startActivity(i);
                    }
                } catch (Exception e) {
                    try {
                        act.startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
                    } catch (Exception ignored) {}
                }
            }
        });
        batt.addView(open);
        root.addView(batt);

        root.addView(Ui.gap(a, 12));
        LinearLayout about = Ui.card(a);
        about.addView(Ui.tv(a, "عن التطبيق", 15, Ui.TEXT, true));
        TextView av = Ui.tv(a, "محراب العلم — تطبيق أندرويد أصلي: المواقيت والقبلة والمصحف والأذكار ومتون التجويد ومكتبة القرّاء ومكتبة المتون.\n\nالمواقيت تُحسب على الجهاز بدون إنترنت. صور المصحف تُحمَّل عند فتح الصفحة وتُخزَّن على الجهاز. صوت القرّاء من mp3quran.net.\n\nالإصدار 1.0", 12, Ui.MUTED, false);
        av.setPadding(0, Ui.dp(a, 6), 0, 0);
        av.setLineSpacing(Ui.dp(a, 5), 1f);
        about.addView(av);
        root.addView(about);

        sv.addView(root);
        addView(sv);
    }
}
