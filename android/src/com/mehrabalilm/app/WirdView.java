package com.mehrabalilm.app;

import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.Calendar;

/** الورد اليومي: هدف + عدّاد + سلسلة أيام. */
public class WirdView extends Screen {
    private TextView count, streak, hint;
    private LinearLayout bar;
    private int target = 10;

    public WirdView(MainActivity a) {
        super(a);
        setBackgroundColor(Ui.BG);
        ScrollView sv = new ScrollView(a);
        LinearLayout root = Ui.col(a);
        root.setPadding(Ui.dp(a, 16), Ui.dp(a, 20), Ui.dp(a, 16), Ui.dp(a, 24));

        LinearLayout head = Ui.row(a);
        TextView back = Ui.tv(a, "‹ رجوع", 13, Ui.GOLD, true);
        back.setPadding(0, 0, Ui.dp(a, 10), 0);
        back.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { act.pop(); }
        });
        head.addView(back);
        head.addView(Ui.head(a, "الورد اليومي", 20, Ui.INK));
        root.addView(head);
        root.addView(Ui.gap(a, 16));

        LinearLayout card = Ui.card(a);
        card.setGravity(Gravity.CENTER);
        card.setPadding(Ui.dp(a, 18), Ui.dp(a, 26), Ui.dp(a, 18), Ui.dp(a, 26));
        TextView lbl = Ui.tv(a, "آيات اليوم", 11, Ui.INK_FAINT, true);
        lbl.setGravity(Gravity.CENTER);
        card.addView(lbl);
        count = Ui.tv(a, "٠", 56, Ui.GOLD2, true);
        count.setGravity(Gravity.CENTER);
        count.setPadding(0, Ui.dp(a, 6), 0, 0);
        card.addView(count);
        hint = Ui.tv(a, "", 12, Ui.INK_DIM, false);
        hint.setGravity(Gravity.CENTER);
        hint.setPadding(0, Ui.dp(a, 6), 0, Ui.dp(a, 14));
        card.addView(hint);

        bar = Ui.col(a);
        bar.setLayoutParams(new LinearLayout.LayoutParams(-1, Ui.dp(a, 8)));
        card.addView(bar);

        LinearLayout btns = Ui.row(a);
        btns.setPadding(0, Ui.dp(a, 18), 0, 0);
        TextView plus = Ui.tv(a, "+ ١٠ آيات", 13.5f, 0xFF0B1A15, true);
        plus.setGravity(Gravity.CENTER);
        plus.setBackground(Ui.goldGrad(a, 14));
        plus.setPadding(0, Ui.dp(a, 12), 0, Ui.dp(a, 12));
        plus.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                Prefs.setWird(act, Prefs.wird(act) + 10);
                refresh();
            }
        });
        TextView reset = Ui.tv(a, "تصفير", 13.5f, Ui.INK, true);
        reset.setGravity(Gravity.CENTER);
        reset.setBackground(Ui.roundStroke(a, 0x14FFFFFF, 14, 0x24FFFFFF, 1));
        reset.setPadding(0, Ui.dp(a, 12), 0, Ui.dp(a, 12));
        reset.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                Prefs.setWird(act, 0);
                refresh();
            }
        });
        LinearLayout.LayoutParams p1 = new LinearLayout.LayoutParams(0, -2, 1f);
        p1.setMargins(0, 0, Ui.dp(a, 8), 0);
        LinearLayout.LayoutParams p2 = new LinearLayout.LayoutParams(0, -2, 1f);
        p2.setMargins(Ui.dp(a, 8), 0, 0, 0);
        btns.addView(plus, p1);
        btns.addView(reset, p2);
        card.addView(btns);
        root.addView(card);

        root.addView(Ui.gap(a, 12));
        LinearLayout st = Ui.card(a);
        st.addView(Ui.tv(a, "سلسلة الأيام", 12, Ui.INK_FAINT, true));
        streak = Ui.tv(a, "", 15, Ui.GOLD2, true);
        streak.setPadding(0, Ui.dp(a, 8), 0, 0);
        st.addView(streak);
        root.addView(st);

        root.addView(Ui.gap(a, 12));
        TextView note = Ui.tv(a, "الورد بيتصفّر كل يوم. الهدف الافتراضي ١٠ آيات، وبتقدر تزود ١٠ كل مرة.",
                11, Ui.INK_FAINT, false);
        note.setLineSpacing(Ui.dp(a, 4), 1f);
        root.addView(note);

        sv.addView(root);
        addView(sv);
        refresh();
    }

    private void refresh() {
        int v = Prefs.wird(act);
        count.setText(Ui.ar("" + v));
        int pct = Math.min(100, target == 0 ? 0 : v * 100 / target);
        hint.setText(v >= target ? "بلغت هدف اليوم ✓" : "باقي " + Ui.ar("" + (target - v)) + " آية للهدف");
        bar.removeAllViews();
        LinearLayout track = Ui.col(act);
        track.setBackground(Ui.round(act, 0x22FFFFFF, 6));
        LinearLayout.LayoutParams tl = new LinearLayout.LayoutParams(-1, Ui.dp(act, 8));
        track.setLayoutParams(tl);
        LinearLayout fill = Ui.col(act);
        fill.setBackground(Ui.goldGrad(act, 6));
        fill.setLayoutParams(new LinearLayout.LayoutParams(0, Ui.dp(act, 8), Math.max(1, pct)));
        LinearLayout rest = Ui.col(act);
        rest.setLayoutParams(new LinearLayout.LayoutParams(0, Ui.dp(act, 8), Math.max(1, 100 - pct)));
        LinearLayout inner = Ui.row(act);
        inner.setLayoutParams(new LinearLayout.LayoutParams(-1, Ui.dp(act, 8)));
        inner.addView(fill);
        inner.addView(rest);
        bar.addView(inner);
        streak.setText("أفضل سلسلة: " + Ui.ar("" + Prefs.wirdBest(act)) + " يوم");
    }
}
