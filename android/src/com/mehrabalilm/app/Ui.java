package com.mehrabalilm.app;

import android.content.Context;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.LayerDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

public class Ui {
    // هوية الموقع — الاتجاه ٣ «زمرد» (themes/v3.css)
    public static final int BG = 0xFF08130F;
    public static final int BG2 = 0xFF0C1D17;
    public static final int CARD = 0xFF0F231C;
    public static final int CARD2 = 0xFF123028;
    public static final int GOLD = 0xFFE3C073;
    public static final int GOLD2 = 0xFFF6E3B0;
    public static final int INK = 0xFFF4F1E6;
    public static final int INK_DIM = 0xFFA9BDB4;
    public static final int INK_FAINT = 0xFF6F8B80;
    public static final int BORDER = 0x17FFFFFF;

    // أسماء قديمة مستخدمة في الشاشات الأخرى
    public static final int SURFACE = CARD;
    public static final int SURFACE2 = CARD2;
    public static final int GOLD_L = GOLD2;
    public static final int TEXT = INK;
    public static final int MUTED = INK_DIM;
    public static final int LINE = BORDER;

    private static Typeface body, semi, bold, head, quran;

    public static void init(Context c) {
        body = load(c, "ibm_regular.ttf", Typeface.NORMAL);
        semi = load(c, "ibm_semibold.ttf", Typeface.NORMAL);
        bold = load(c, "ibm_bold.ttf", Typeface.BOLD);
        head = load(c, "aref.ttf", Typeface.NORMAL);
        quran = load(c, "amiri_quran.ttf", Typeface.NORMAL);
    }

    private static Typeface load(Context c, String name, int style) {
        try {
            return Typeface.createFromAsset(c.getAssets(), name);
        } catch (Exception e) {
            return Typeface.create(Typeface.DEFAULT, style);
        }
    }

    public static Typeface font() { return body == null ? Typeface.DEFAULT : body; }
    public static Typeface fontSemi() { return semi == null ? Typeface.DEFAULT : semi; }
    public static Typeface fontBold() { return bold == null ? Typeface.DEFAULT_BOLD : bold; }
    public static Typeface fontHead() { return head == null ? Typeface.DEFAULT : head; }
    public static Typeface fontQuran() { return quran == null ? Typeface.DEFAULT : quran; }

    public static int dp(Context c, float v) {
        return Math.round(v * c.getResources().getDisplayMetrics().density);
    }

    public static TextView tv(Context c, String s, float sp, int color, boolean isBold) {
        TextView t = new TextView(c);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        t.setTypeface(isBold ? fontSemi() : font());
        t.setIncludeFontPadding(false);
        return t;
    }

    /** عنوان بخط الرقعة (Aref Ruqaa) — زي عناوين الموقع. */
    public static TextView head(Context c, String s, float sp, int color) {
        TextView t = tv(c, s, sp, color, false);
        t.setTypeface(fontHead());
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

    /** تدرّج ذهبي زي أزرار الموقع. */
    public static GradientDrawable goldGrad(Context c, float radiusDp) {
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{0xFFF6E3B0, 0xFFC9A227});
        g.setCornerRadius(dp(c, radiusDp));
        return g;
    }

    /** خلفية الهيرو: تدرّج أخضر + وهج ذهبي أعلى اليمين + زوايا سفلية 28. */
    public static LayerDrawable heroBg(Context c) {
        GradientDrawable base = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{0xFF134236, 0xFF0D2B23, 0xFF08130F});
        base.setCornerRadii(new float[]{0, 0, 0, 0, dp(c, 28), dp(c, 28), dp(c, 28), dp(c, 28)});

        GradientDrawable glow = new GradientDrawable();
        glow.setShape(GradientDrawable.RECTANGLE);
        glow.setGradientType(GradientDrawable.RADIAL_GRADIENT);
        glow.setGradientCenter(0.88f, -0.05f);
        glow.setGradientRadius(c.getResources().getDisplayMetrics().widthPixels * 1.1f);
        glow.setColors(new int[]{0x4DE3C073, 0x00E3C073});
        glow.setCornerRadii(new float[]{0, 0, 0, 0, dp(c, 28), dp(c, 28), dp(c, 28), dp(c, 28)});

        return new LayerDrawable(new GradientDrawable[]{base, glow});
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

    /** كارت الموقع: خلفية --card، حدود، زوايا 20، ظل خفيف. */
    public static LinearLayout card(Context c) {
        LinearLayout l = col(c);
        l.setBackground(roundStroke(c, CARD, 20, BORDER, 1));
        l.setPadding(dp(c, 16), dp(c, 14), dp(c, 16), dp(c, 14));
        l.setElevation(dp(c, 3));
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

    public static ImageView icon(Context c, int res, int sizeDp, int tint) {
        ImageView v = new ImageView(c);
        v.setImageResource(res);
        v.setColorFilter(tint);
        v.setLayoutParams(w(sizeDp, sizeDp, c));
        return v;
    }

    /** مربّع أيقونة ذهبي بزوايا 10 زي بطاقات الموقع. */
    public static LinearLayout iconBox(Context c, int res, int sizeDp, int boxColor, int tint) {
        LinearLayout b = col(c);
        b.setGravity(Gravity.CENTER);
        b.setBackground(round(c, boxColor, 10));
        b.addView(icon(c, res, Math.round(sizeDp * 0.55f), tint));
        b.setLayoutParams(w(sizeDp, sizeDp, c));
        return b;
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

    /** 12 ساعة زي الموقع: 5:12 ص — بأرقام لاتينية. */
    public static String clock(int hour24, int minute) {
        int h = hour24 % 12;
        if (h == 0) h = 12;
        String ampm = hour24 < 12 ? "ص" : "م";
        return h + ":" + two(minute) + " " + ampm;
    }

    /** عدّاد تنازلي h:mm:ss أو m:ss. */
    public static String countdown(long millis) {
        if (millis < 0) millis = 0;
        long total = millis / 1000L;
        long h = total / 3600;
        long m = (total % 3600) / 60;
        long s = total % 60;
        if (h > 0) return h + ":" + two((int) m) + ":" + two((int) s);
        return m + ":" + two((int) s);
    }

    public static String countdownAr(long millis) {
        return ar(countdown(millis));
    }
}
