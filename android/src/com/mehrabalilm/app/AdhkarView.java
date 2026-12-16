package com.mehrabalilm.app;

import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

/** الأذكار — شبكة أقسام زي الموقع. */
public class AdhkarView extends Screen {
    private LinearLayout grid;
    private MainActivity a;

    public AdhkarView(MainActivity a) {
        super(a);
        this.a = a;
        setBackgroundColor(Ui.BG);
        ScrollView sv = new ScrollView(a);
        LinearLayout root = Ui.col(a);
        root.setPadding(Ui.dp(a, 16), Ui.dp(a, 26), Ui.dp(a, 16), Ui.dp(a, 24));

        TextView title = Ui.head(a, "الأذكار", 22, Ui.INK);
        title.setGravity(Gravity.CENTER);
        title.setLayoutParams(new LinearLayout.LayoutParams(-1, -2));
        root.addView(title);
        TextView sub = Ui.tv(a, "من حصن المسلم. اختر القسم.", 12, Ui.INK_DIM, false);
        sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, Ui.dp(a, 8), 0, Ui.dp(a, 18));
        root.addView(sub);

        grid = Ui.col(a);
        root.addView(grid);
        sv.addView(root);
        addView(sv);
        fill();
    }

    private void fill() {
        grid.removeAllViews();
        if (Data.adhkarTabs == null) return;
        for (int i = 0; i < Data.adhkarTabs.length(); i += 2) {
            LinearLayout row = Ui.row(a);
            row.setLayoutParams(new LinearLayout.LayoutParams(-1, -2));
            row.addView(card(i));
            if (i + 1 < Data.adhkarTabs.length()) row.addView(card(i + 1));
            else {
                View v = new View(a);
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, 1, 1f);
                lp.setMargins(Ui.dp(a, 5), 0, Ui.dp(a, 5), 0);
                v.setLayoutParams(lp);
                row.addView(v);
            }
            grid.addView(row);
        }
    }

    private LinearLayout card(final int i) {
        LinearLayout c = Ui.col(a);
        c.setBackground(Ui.roundStroke(a, Ui.CARD, 18, Ui.BORDER, 1));
        c.setPadding(Ui.dp(a, 14), Ui.dp(a, 14), Ui.dp(a, 14), Ui.dp(a, 14));
        c.setElevation(Ui.dp(a, 3));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1f);
        lp.setMargins(Ui.dp(a, 5), 0, Ui.dp(a, 5), Ui.dp(a, 10));
        c.setLayoutParams(lp);
        try {
            final JSONArray t = Data.adhkarTabs.getJSONArray(i);
            final String id = t.getString(0);
            String name = t.getString(1);
            int count = Data.adhkar == null ? 0 : Data.adhkar.optJSONArray(id) == null ? 0 : Data.adhkar.optJSONArray(id).length();
            int icon = R.drawable.ic_adhkar;
            if (id.equals("morning")) icon = R.drawable.ic_clock;
            else if (id.equals("evening")) icon = R.drawable.ic_moon;
            else if (id.equals("prayer")) icon = R.drawable.ic_mushaf;
            else if (id.equals("sleep")) icon = R.drawable.ic_moon;
            else if (id.equals("wake")) icon = R.drawable.ic_clock;
            c.addView(Ui.iconBox(a, icon, 34, 0x1AE3C073, Ui.GOLD));
            TextView n = Ui.tv(a, name.replaceAll("^[^\\p{L}]+", ""), 15, Ui.INK, true);
            n.setPadding(0, Ui.dp(a, 12), 0, 0);
            c.addView(n);
            TextView s = Ui.tv(a, Ui.ar("" + count) + " ذكر", 12, Ui.INK_FAINT, false);
            s.setPadding(0, Ui.dp(a, 4), 0, 0);
            c.addView(s);
            c.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) { act.push(new AdhkarList(act, id)); }
            });
        } catch (Exception ignored) {}
        return c;
    }
}
