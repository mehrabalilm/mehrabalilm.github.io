package com.mehrabalilm.app;

import android.content.Context;
import android.graphics.Typeface;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;

import java.util.Calendar;
import java.util.Date;

public class HomeView extends Screen {
    private TextView heroName, heroTime, heroCount, cityLabel, ayahText, ayahRef;
    private LinearLayout timesRow;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable tick = new Runnable() {
        public void run() {
            updateCountdown();
            h.postDelayed(this, 1000);
        }
    };

    public HomeView(MainActivity a) {
        super(a);
        setBackgroundColor(Ui.BG);
        ScrollView sv = new ScrollView(a);
        sv.setFillViewport(true);
        LinearLayout root = Ui.col(a);
        root.setPadding(Ui.dp(a, 16), Ui.dp(a, 20), Ui.dp(a, 16), Ui.dp(a, 24));

        LinearLayout head = Ui.row(a);
        ImageView logo = new ImageView(a);
        logo.setImageResource(R.drawable.logo_gold);
        int ls = Ui.dp(a, 46);
        head.addView(logo, Ui.w(46, 46, a));
        LinearLayout hcol = Ui.col(a);
        hcol.setPadding(Ui.dp(a, 10), 0, 0, 0);
        TextView title = Ui.tv(a, "محراب العلم", 20, Ui.GOLD_L, true);
        cityLabel = Ui.tv(a, "", 12, Ui.MUTED, false);
        hcol.addView(title);
        hcol.addView(cityLabel);
        head.addView(hcol, new LinearLayout.LayoutParams(0, -2, 1f));
        root.addView(head);

        root.addView(Ui.gap(a, 16));

        LinearLayout hero = Ui.card(a);
        hero.setBackground(Ui.roundStroke(a, 0xFF10321F, 18, 0x66C9A227, 1));
        TextView lbl = Ui.tv(a, "الصلاة القادمة", 13, Ui.MUTED, false);
        hero.addView(lbl);
        heroName = Ui.tv(a, "—", 26, Ui.GOLD_L, true);
        heroName.setPadding(0, Ui.dp(a, 4), 0, 0);
        hero.addView(heroName);
        LinearLayout hrow = Ui.row(a);
        heroTime = Ui.tv(a, "", 18, Ui.TEXT, true);
        heroCount = Ui.tv(a, "", 14, Ui.MUTED, false);
        hrow.addView(heroTime);
        TextView dot = Ui.tv(a, "  ·  ", 14, Ui.MUTED, false);
        hrow.addView(dot);
        hrow.addView(heroCount);
        hero.addView(hrow);
        root.addView(hero);

        root.addView(Ui.gap(a, 14));

        LinearLayout tc = Ui.card(a);
        TextView tl = Ui.tv(a, "مواقيت اليوم", 14, Ui.GOLD, true);
        tc.addView(tl);
        timesRow = Ui.row(a);
        timesRow.setPadding(0, Ui.dp(a, 10), 0, 0);
        tc.addView(timesRow);
        root.addView(tc);

        root.addView(Ui.gap(a, 14));

        LinearLayout ac = Ui.card(a);
        ac.addView(Ui.tv(a, "آية اليوم", 14, Ui.GOLD, true));
        ayahText = Ui.tv(a, "", 17, Ui.TEXT, false);
        ayahText.setPadding(0, Ui.dp(a, 8), 0, 0);
        ayahText.setLineSpacing(Ui.dp(a, 6), 1f);
        ac.addView(ayahText);
        ayahRef = Ui.tv(a, "", 12, Ui.MUTED, false);
        ayahRef.setPadding(0, Ui.dp(a, 6), 0, 0);
        ac.addView(ayahRef);
        root.addView(ac);

        root.addView(Ui.gap(a, 16));

        TextView sl = Ui.tv(a, "الأقسام", 14, Ui.GOLD, true);
        root.addView(sl);
        root.addView(Ui.gap(a, 8));

        LinearLayout grid = Ui.col(a);
        grid.addView(row(a, "المصحف الشريف", 1, new Runnable() { public void run() { act.selectTab(1); } },
                "الأذكار", 2, new Runnable() { public void run() { act.selectTab(2); } }));
        grid.addView(Ui.gap(a, 8));
        grid.addView(row(a, "مكتبة القرّاء", 3, new Runnable() { public void run() { act.selectTab(3); } },
                "المتون", 4, new Runnable() { public void run() { act.push(new MutoonView(act)); } }));
        grid.addView(Ui.gap(a, 8));
        grid.addView(row(a, "تحفة الأطفال", 5, new Runnable() { public void run() { act.push(new MatnView(act, "tuhfa")); } },
                "الجزرية", 6, new Runnable() { public void run() { act.push(new MatnView(act, "jaz")); } }));
        grid.addView(Ui.gap(a, 8));
        grid.addView(row(a, "اتجاه القبلة", 7, new Runnable() { public void run() { act.push(new QiblaView(act)); } },
                "المواقيت والإعدادات", 8, new Runnable() { public void run() { act.push(new TimesView(act)); } }));
        root.addView(grid);

        sv.addView(root);
        addView(sv);
    }

    private LinearLayout row(Context c, String t1, int id1, final Runnable r1, String t2, int id2, final Runnable r2) {
        LinearLayout row = Ui.row(c);
        TextView b1 = Ui.pill(c, t1, Ui.SURFACE2, Ui.TEXT);
        b1.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { r1.run(); } });
        TextView b2 = Ui.pill(c, t2, Ui.SURFACE2, Ui.TEXT);
        b2.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { r2.run(); } });
        LinearLayout.LayoutParams p1 = new LinearLayout.LayoutParams(0, Ui.dp(c, 46), 1f);
        p1.setMargins(0, 0, Ui.dp(c, 4), 0);
        LinearLayout.LayoutParams p2 = new LinearLayout.LayoutParams(0, Ui.dp(c, 46), 1f);
        p2.setMargins(Ui.dp(c, 4), 0, 0, 0);
        row.addView(b1, p1);
        row.addView(b2, p2);
        return row;
    }

    @Override
    public void onShow() {
        reload();
        h.removeCallbacks(tick);
        h.post(tick);
    }

    @Override
    public void onHide() { h.removeCallbacks(tick); }

    public void reload() {
        cityLabel.setText(Prefs.cityName(act));
        Date now = new Date();
        Date[] t = Prayer.times(act, now);
        int cur = Prayer.currentIndex(t, now);
        timesRow.removeAllViews();
        for (int i = 0; i < 6; i++) {
            LinearLayout col = Ui.col(act);
            col.setGravity(Gravity.CENTER);
            TextView n = Ui.tv(act, Prayer.NAMES[i], 11, i == cur + 1 ? Ui.GOLD : Ui.MUTED, i == cur + 1);
            TextView v = Ui.tv(act, t == null ? "--" : Prayer.hhmm(act, t[i]), 12,
                    i == cur + 1 ? Ui.GOLD_L : Ui.TEXT, i == cur + 1);
            n.setGravity(Gravity.CENTER);
            v.setGravity(Gravity.CENTER);
            col.addView(n);
            col.addView(v);
            col.setLayoutParams(new LinearLayout.LayoutParams(0, -2, 1f));
            timesRow.addView(col);
        }
        // ayah of the day
        Calendar cal = Calendar.getInstance();
        int doy = cal.get(Calendar.DAY_OF_YEAR);
        int idx = (doy * 137) % 6236;
        int s = 1, a = 1;
        try {
            int count = 0;
            JSONArray q = Data.quran;
            for (int i = 0; i < q.length(); i++) {
                int c = q.getJSONObject(i).getJSONArray("a").length();
                if (idx < count + c) { s = i + 1; a = idx - count + 1; break; }
                count += c;
            }
        } catch (Exception ignored) {}
        ayahText.setText("﴿ " + Data.verse(s, a) + " ﴾");
        ayahRef.setText("سورة " + Data.surahName(s) + " — الآية " + Ui.ar("" + a));
        updateCountdown();
    }

    private void updateCountdown() {
        Date now = new Date();
        Date[] t = Prayer.times(act, now);
        int idx = Prayer.nextIndex(t, now);
        if (idx < 0) {
            Date[] tm = Prayer.times(act, Prayer.tomorrow(now));
            if (tm == null) { heroName.setText("—"); return; }
            heroName.setText("فجر الغد");
            heroTime.setText(Prayer.hhmm(act, tm[0]));
            heroCount.setText(Ui.countdown(tm[0].getTime() - now.getTime()));
            return;
        }
        heroName.setText(Prayer.NAMES[idx]);
        heroTime.setText(Prayer.hhmm(act, t[idx]));
        heroCount.setText(Ui.countdown(t[idx].getTime() - now.getTime()));
    }
}
