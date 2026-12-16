package com.mehrabalilm.app;

import android.content.Context;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;

public class Ui {
    public static final int BG = 0xFF07110F;
    public static final int SURFACE = 0xFF0E1F18;
    public static final int SURFACE2 = 0xFF143126;
    public static final int GOLD = 0xFFC9A227;
    public static final int GOLD_L = 0xFFE3C25A;
    public static final int TEXT = 0xFFF2F5F3;
    public static final int MUTED = 0xFF9DB3A8;
    public static final int LINE = 0x33C9A227;

    private static Typeface tf, tfb;

    public static void init(Context c) {
        try {
            tf = Typeface.createFromAsset(c.getAssets(), "cairo.ttf");
        } catch (Exception e) {
            tf = Typeface.DEFAULT;
        }
        tfb = Typeface.create(tf, Typeface.BOLD);
    }

    public static Typeface font() { return tf == null ? Typeface.DEFAULT : tf; }
    public static Typeface fontBold() { return tfb == null ? Typeface.DEFAULT_BOLD : tfb; }

    public static int dp(Context c, float v) {
        return Math.round(v * c.getResources().getDisplayMetrics().density);
    }

    public static TextView tv(Context c, String s, float sp, int color, boolean bold) {
        TextView t = new TextView(c);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        t.setTypeface(bold ? fontBold() : font());
        t.setIncludeFontPadding(false);
        return t;
    }

    public static GradientDrawable round(Context c, int fill, float radiusDp) {
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.RECTANGLE);
        g.setColor(fill);
        g.setCornerRadius(dp(c, radiusDp));
        return g;
    }

    public static GradientDrawable roundStroke(Context c, int fill, float radiusDp, int strokeColor, float w) {
        GradientDrawable g = round(c, fill, radiusDp);
        g.setStroke(dp(c, w), strokeColor);
        return g;
    }

    public static LinearLayout col(Context c) {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.VERTICAL);
        return l;
    }

    public static LinearLayout row(Context c) {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.HORIZONTAL);
        l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }

    public static View gap(Context c, int hDp) {
        View v = new View(c);
        v.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(c, hDp)));
        return v;
    }

    public static LinearLayout.LayoutParams w(int widthDp, int heightDp, Context c) {
        return new LinearLayout.LayoutParams(
                widthDp < 0 ? widthDp : dp(c, widthDp),
                heightDp < 0 ? heightDp : dp(c, heightDp));
    }

    public static LinearLayout card(Context c) {
        LinearLayout l = col(c);
        l.setBackground(roundStroke(c, SURFACE, 16, LINE, 1));
        l.setPadding(dp(c, 14), dp(c, 14), dp(c, 14), dp(c, 14));
        return l;
    }

    public static TextView pill(Context c, String label, int bg, int fg) {
        TextView t = tv(c, label, 13, fg, true);
        t.setGravity(Gravity.CENTER);
        t.setBackground(round(c, bg, 14));
        t.setPadding(dp(c, 14), dp(c, 10), dp(c, 14), dp(c, 10));
        t.setClickable(true);
        return t;
    }

    public static String ar(String s) {
        if (s == null) return "";
        StringBuilder b = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch >= '0' && ch <= '9') b.append((char) ('\u0660' + (ch - '0')));
            else b.append(ch);
        }
        return b.toString();
    }

    public static String two(int v) {
        return v < 10 ? "0" + v : "" + v;
    }

    public static String clock(int hour24, int minute) {
        int h = hour24 % 12;
        if (h == 0) h = 12;
        String ampm = hour24 < 12 ? "ص" : "م";
        return ar(h + ":" + two(minute)) + " " + ampm;
    }

    public static String countdown(long millis) {
        if (millis < 0) millis = 0;
        long totalMin = millis / 60000L;
        long h = totalMin / 60;
        long m = totalMin % 60;
        if (h > 0) return "باقي " + ar(h + ":" + two((int) m));
        return "باقي " + ar(two((int) m)) + " دقيقة";
    }
}
