package com.mehrabalilm.app;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;

import java.util.Calendar;
import java.util.Date;

/** الرئيسية — نسخة من تصميم الموقع (الاتجاه ٣). */
public class HomeView extends Screen {
    private TextView greet, dateLine, dialName, dialTime, dialCd;
    private LinearLayout chips;
    private Dial dial;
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

        // ===== الهيرو =====
        LinearLayout hero = Ui.col(a);
        hero.setBackground(Ui.heroBg(a));
        hero.setPadding(Ui.dp(a, 20), Ui.dp(a, 22), Ui.dp(a, 20), Ui.dp(a, 24));

        LinearLayout brand = Ui.row(a);
        ImageView moon = Ui.icon(a, R.drawable.ic_moon, 15, Ui.GOLD2);
        brand.addView(moon);
        TextView bname = Ui.head(a, "محراب العلم", 16, Ui.GOLD2);
        LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(-2, -2);
        blp.setMargins(Ui.dp(a, 8), 0, 0, 0);
        brand.addView(bname, blp);
        hero.addView(brand);

        greet = Ui.head(a, "", 27, 0xFFFFFDF6);
        greet.setPadding(0, Ui.dp(a, 14), 0, 0);
        hero.addView(greet);

        dateLine = Ui.tv(a, "", 12, Ui.INK_FAINT, false);
        dateLine.setPadding(0, Ui.dp(a, 6), 0, 0);
        hero.addView(dateLine);

        LinearLayout cta = Ui.row(a);
        cta.setPadding(0, Ui.dp(a, 18), 0, 0);
        TextView sec = Ui.tv(a, "المصحف", 13.5f, Ui.INK, true);
        sec.setGravity(Gravity.CENTER);
        sec.setBackground(Ui.roundStroke(a, 0x14FFFFFF, 14, 0x24FFFFFF, 1));
        sec.setPadding(0, Ui.dp(a, 12), 0, Ui.dp(a, 12));
        sec.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { act.selectTab(2); }
        });
        TextView pri = Ui.tv(a, "تابع أذكارك", 13.5f, 0xFF0B1A15, true);
        pri.setGravity(Gravity.CENTER);
        pri.setBackground(Ui.goldGrad(a, 14));
        pri.setPadding(0, Ui.dp(a, 12), 0, Ui.dp(a, 12));
        pri.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { act.selectTab(3); }
        });
        LinearLayout.LayoutParams p1 = new LinearLayout.LayoutParams(0, -2, 1f);
        p1.setMargins(0, 0, Ui.dp(a, 9), 0);
        LinearLayout.LayoutParams p2 = new LinearLayout.LayoutParams(0, -2, 1f);
        p2.setMargins(Ui.dp(a, 9), 0, 0, 0);
        cta.addView(sec, p1);
        cta.addView(pri, p2);
        hero.addView(cta);
        root.addView(hero);

        // ===== قرص الصلاة =====
        dial = new Dial(a);
        FrameLayout dwrap = new FrameLayout(a);
        FrameLayout.LayoutParams dlp = new FrameLayout.LayoutParams(Ui.dp(a, 228), Ui.dp(a, 228));
        dlp.gravity = Gravity.CENTER_HORIZONTAL;
        dlp.topMargin = Ui.dp(a, 22);
        dwrap.addView(dial, dlp);
        dwrap.setLayoutParams(new LinearLayout.LayoutParams(-1, Ui.dp(a, 250)));
        root.addView(dwrap);

        // ===== شرائح المواقيت =====
        chips = Ui.row(a);
        chips.setPadding(Ui.dp(a, 16), Ui.dp(a, 2), Ui.dp(a, 16), 0);
        root.addView(chips);

        // ===== الشريط السريع =====
        LinearLayout strip = Ui.row(a);
        strip.setPadding(Ui.dp(a, 14), Ui.dp(a, 20), Ui.dp(a, 14), 0);
        strip.setWeightSum(5);
        strip.addView(quick(a, R.drawable.ic_mushaf, "المصحف", 2));
        strip.addView(quick(a, R.drawable.ic_adhkar, "الأذكار", 3));
        strip.addView(quick(a, R.drawable.ic_clock, "المواقيت", -1));
        strip.addView(quick(a, R.drawable.ic_wird, "الورد", -2));
        strip.addView(quick(a, R.drawable.ic_trophy, "المسابقة", -3));
        root.addView(strip);

        // ===== مكتبة القرّاء =====
        LinearLayout lib = Ui.card(a);
        LinearLayout.LayoutParams libp = new LinearLayout.LayoutParams(-1, -2);
        libp.setMargins(Ui.dp(a, 20), Ui.dp(a, 16), Ui.dp(a, 20), 0);
        lib.setLayoutParams(libp);
        LinearLayout libRow = Ui.row(a);
        libRow.addView(Ui.iconBox(a, R.drawable.ic_headset, 38, 0x1AE3C073, Ui.GOLD));
        LinearLayout libTx = Ui.col(a);
        libTx.setPadding(Ui.dp(a, 12), 0, 0, 0);
        libTx.addView(Ui.tv(a, "مكتبة القرّاء", 14, Ui.INK, true));
        libTx.addView(Ui.tv(a, "٢٤٤ قارئًا · استمع للسور كاملة", 11, Ui.INK_FAINT, false));
        libRow.addView(libTx, new LinearLayout.LayoutParams(0, -2, 1f));
        libRow.addView(Ui.tv(a, "‹", 16, Ui.GOLD, false));
        lib.addView(libRow);
        lib.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { act.push(new RecitersView(act)); }
        });
        root.addView(lib);

        // ===== آية اليوم =====
        LinearLayout wide = Ui.col(a);
        LinearLayout.LayoutParams wp = new LinearLayout.LayoutParams(-1, -2);
        wp.setMargins(Ui.dp(a, 20), Ui.dp(a, 12), Ui.dp(a, 20), Ui.dp(a, 18));
        wide.setLayoutParams(wp);
        wide.setBackground(Ui.roundStroke(a, 0xFF0D1F19, 22, 0x2EE3C073, 1));
        wide.setPadding(Ui.dp(a, 18), Ui.dp(a, 18), Ui.dp(a, 18), Ui.dp(a, 18));
        wide.addView(Ui.tv(a, "آية اليوم", 10.5f, Ui.GOLD, true));
        final TextView q = Ui.tv(a, "", 19, 0xFFF7F3E6, false);
        q.setTypeface(Ui.fontQuran());
        q.setLineSpacing(Ui.dp(a, 8), 1f);
        q.setPadding(0, Ui.dp(a, 10), 0, 0);
        wide.addView(q);
        final TextView ref = Ui.tv(a, "", 11.5f, Ui.INK_FAINT, false);
        ref.setPadding(0, Ui.dp(a, 12), 0, 0);
        wide.addView(ref);
        root.addView(wide);

        int[] v = verseOfDay();
        q.setText("﴿ " + Data.verse(v[0], v[1]) + " ﴾");
        ref.setText("سورة " + Data.surahName(v[0]) + " — الآية " + Ui.ar("" + v[1]));

        sv.addView(root);
        addView(sv);
        reload();
    }

    private int[] verseOfDay() {
        Calendar cal = Calendar.getInstance();
        int idx = (cal.get(Calendar.DAY_OF_YEAR) * 137) % 6236;
        int s = 1, a = 1, count = 0;
        try {
            JSONArray q = Data.quran;
            for (int i = 0; i < q.length(); i++) {
                int c = q.getJSONObject(i).getJSONArray("a").length();
                if (idx < count + c) { s = i + 1; a = idx - count + 1; break; }
                count += c;
            }
        } catch (Exception ignored) {}
        return new int[]{s, a};
    }

    private LinearLayout quick(final Context c, int icon, String label, final int target) {
        LinearLayout card = Ui.col(c);
        card.setGravity(Gravity.CENTER);
        card.setBackground(Ui.roundStroke(c, Ui.CARD, 18, Ui.BORDER, 1));
        card.setPadding(0, Ui.dp(c, 14), 0, Ui.dp(c, 12));
        card.addView(Ui.icon(c, icon, 22, Ui.GOLD));
        TextView t = Ui.tv(c, label, 11.5f, Ui.INK, true);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, Ui.dp(c, 8), 0, 0);
        card.addView(t);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1f);
        lp.setMargins(Ui.dp(c, 4), 0, Ui.dp(c, 4), 0);
        card.setLayoutParams(lp);
        card.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (target >= 0) act.selectTab(target);
                else if (target == -1) act.push(new TimesView(act));
                else if (target == -2) act.push(new WirdView(act));
                else act.push(new EventView(act));
            }
        });
        return card;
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
        Date now = new Date();
        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        String hi = hour < 12 ? "صباح الخير، محمد" : (hour < 18 ? "مساء الخير، محمد" : "مساء الخير، محمد");
        greet.setText(hi);
        dateLine.setText(dateText(now) + "، " + Prefs.cityName(act));

        Date[] t = Prayer.times(act, now);
        int cur = Prayer.currentIndex(t, now);
        chips.removeAllViews();
        int[] order = {0, 2, 3, 4, 5};
        for (int k = 0; k < order.length; k++) {
            int i = order[k];
            boolean isNow = (cur == i);
            LinearLayout chip = Ui.col(act);
            chip.setGravity(Gravity.CENTER);
            if (isNow) chip.setBackground(Ui.roundStroke(act, 0x1AE3C073, 14, 0x8CE3C073, 1));
            else chip.setBackground(Ui.roundStroke(act, Ui.CARD, 14, Ui.BORDER, 1));
            chip.setPadding(0, Ui.dp(act, 9), 0, Ui.dp(act, 9));
            TextView n = Ui.tv(act, Prayer.NAMES[i], 10, isNow ? Ui.GOLD2 : Ui.INK_FAINT, true);
            n.setGravity(Gravity.CENTER);
            TextView v = Ui.tv(act, t == null ? "--" : Prayer.hhmm(act, t[i]), 12, isNow ? Ui.GOLD2 : Ui.INK, isNow);
            v.setGravity(Gravity.CENTER);
            v.setPadding(0, Ui.dp(act, 4), 0, 0);
            chip.addView(n);
            chip.addView(v);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1f);
            lp.setMargins(Ui.dp(act, 2), 0, Ui.dp(act, 2), 0);
            chip.setLayoutParams(lp);
            chips.addView(chip);
        }
        updateCountdown();
    }

    private String dateText(Date d) {
        Calendar c = Calendar.getInstance();
        c.setTime(d);
        String[] days = {"الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"};
        String[] months = {"يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو",
                "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"};
        return days[c.get(Calendar.DAY_OF_WEEK) - 1] + " " + Ui.ar("" + c.get(Calendar.DAY_OF_MONTH))
                + " " + months[c.get(Calendar.MONTH)] + " " + Ui.ar("" + c.get(Calendar.YEAR));
    }

    private void updateCountdown() {
        Date now = new Date();
        Date[] t = Prayer.times(act, now);
        int idx = Prayer.nextIndex(t, now);
        if (idx < 0) {
            Date[] tm = Prayer.times(act, Prayer.tomorrow(now));
            if (tm == null) return;
            dial.set("الصلاة القادمة", "الفجر (غداً)", Prayer.hhmm(act, tm[0]),
                    Ui.countdown(tm[0].getTime() - now.getTime()), 0);
            return;
        }
        dial.set("الصلاة القادمة", Prayer.NAMES[idx], Prayer.hhmm(act, t[idx]),
                Ui.countdown(t[idx].getTime() - now.getTime()), idx);
    }

    /** القرص الدائري: إطار + نقاط + الوقت والعدّاد. */
    static class Dial extends FrameLayout {
        private final TextView label, name, time, cd;
        private int active = 0;

        Dial(Context c) {
            super(c);
            android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable(
                    android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
                    new int[]{0xFF15382E, 0xFF0B1D17});
            bg.setShape(android.graphics.drawable.GradientDrawable.OVAL);
            bg.setStroke(Ui.dp(c, 1.5f), 0x73E3C073);
            setBackground(bg);
            setElevation(Ui.dp(c, 8));

            addView(new Dots(c), new FrameLayout.LayoutParams(-1, -1));

            LinearLayout box = Ui.col(c);
            box.setGravity(Gravity.CENTER);
            label = Ui.tv(c, "الصلاة القادمة", 10.5f, Ui.INK_FAINT, true);
            name = Ui.head(c, "—", 19, Ui.GOLD2);
            time = Ui.tv(c, "—", 38, Ui.GOLD2, true);
            cd = Ui.tv(c, "", 14.5f, Ui.GOLD2, false);
            label.setGravity(Gravity.CENTER);
            name.setGravity(Gravity.CENTER);
            time.setGravity(Gravity.CENTER);
            cd.setGravity(Gravity.CENTER);
            name.setPadding(0, Ui.dp(c, 5), 0, Ui.dp(c, 2));
            cd.setPadding(0, Ui.dp(c, 5), 0, 0);
            box.addView(label);
            box.addView(name);
            box.addView(time);
            box.addView(cd);
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-2, -2);
            lp.gravity = Gravity.CENTER;
            addView(box, lp);
        }

        void set(String l, String n, String tm, String c, int idx) {
            label.setText(l);
            name.setText(n);
            time.setText(tm);
            cd.setText(c);
            active = idx;
            invalidate();
        }

        class Dots extends View {
            private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

            Dots(Context c) { super(c); }

            @Override
            protected void onDraw(Canvas cv) {
                float w = getWidth(), h = getHeight();
                float cx = w / 2f, cy = h / 2f;
                float r = Math.min(w, h) / 2f - Ui.dp(getContext(), 11);
                for (int i = 0; i < 8; i++) {
                    double a = Math.toRadians(-90 + i * 45);
                    float x = cx + (float) (Math.cos(a) * r);
                    float y = cy + (float) (Math.sin(a) * r);
                    boolean on = i == 0;
                    p.setColor(on ? Ui.GOLD : 0x42FFFFFF);
                    cv.drawCircle(x, y, Ui.dp(getContext(), on ? 4.5f : 4f), p);
                }
            }
        }
    }
}
