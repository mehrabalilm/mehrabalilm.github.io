package com.mehrabalilm.app;

import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

public class AdhkarView extends Screen {
    private LinearLayout list;
    private LinearLayout tabsRow;
    private String tab = "morning";
    private TextView progress;

    public AdhkarView(MainActivity a) {
        super(a);
        setBackgroundColor(Ui.BG);
        LinearLayout root = Ui.col(a);
        root.setPadding(Ui.dp(a, 14), Ui.dp(a, 18), Ui.dp(a, 14), Ui.dp(a, 10));

        TextView title = Ui.tv(a, "الأذكار", 20, Ui.GOLD_L, true);
        root.addView(title);
        progress = Ui.tv(a, "", 11, Ui.MUTED, false);
        progress.setPadding(0, Ui.dp(a, 4), 0, 0);
        root.addView(progress);

        ScrollView tabScroll = new ScrollView(a);
        tabScroll.setHorizontalScrollBarEnabled(false);
        tabsRow = Ui.row(a);
        tabsRow.setPadding(0, Ui.dp(a, 10), 0, Ui.dp(a, 6));
        tabScroll.addView(tabsRow);
        root.addView(tabScroll, new LinearLayout.LayoutParams(-1, -2));

        ScrollView sv = new ScrollView(a);
        list = Ui.col(a);
        list.setPadding(0, 0, 0, Ui.dp(a, 20));
        sv.addView(list);
        root.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1f));
        addView(root);
        buildTabs();
    }

    private void buildTabs() {
        tabsRow.removeAllViews();
        if (Data.adhkarTabs == null) return;
        for (int i = 0; i < Data.adhkarTabs.length(); i++) {
            try {
                JSONArray t = Data.adhkarTabs.getJSONArray(i);
                final String id = t.getString(0);
                String name = t.getString(1);
                TextView b = Ui.pill(act, name, id.equals(tab) ? Ui.GOLD : Ui.SURFACE2,
                        id.equals(tab) ? 0xFF07110F : Ui.TEXT);
                LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
                p.setMargins(0, 0, Ui.dp(act, 8), 0);
                b.setLayoutParams(p);
                b.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) { tab = id; buildTabs(); fill(); }
                });
                tabsRow.addView(b);
            } catch (Exception ignored) {}
        }
    }

    @Override
    public void onShow() { fill(); }

    private String today() {
        Calendar c = Calendar.getInstance();
        return c.get(Calendar.YEAR) + "-" + (c.get(Calendar.MONTH) + 1) + "-" + c.get(Calendar.DAY_OF_MONTH);
    }

    private void fill() {
        list.removeAllViews();
        if (Data.adhkar == null) return;
        String done = Prefs.adhkarDone(act);
        String day = today();
        if (!done.startsWith(day)) {
            done = day + "|";
            Prefs.setAdhkarDone(act, done);
        }
        JSONArray arr = Data.adhkar.optJSONArray(tab);
        if (arr == null) return;
        int doneCount = 0;
        for (int i = 0; i < arr.length(); i++) {
            final JSONObject it = arr.optJSONObject(i);
            if (it == null) continue;
            final String key = tab + "#" + i;
            final boolean isDone = done.contains(key + ",");
            if (isDone) doneCount++;

            LinearLayout card = Ui.card(act);
            LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-1, -2);
            cp.setMargins(0, Ui.dp(act, 6), 0, Ui.dp(act, 6));
            card.setLayoutParams(cp);

            String text = it.optString("t", "");
            if (text.length() == 0) text = versesOf(it.optJSONArray("q"));
            TextView body = Ui.tv(act, text, 16, isDone ? Ui.MUTED : Ui.TEXT, false);
            body.setLineSpacing(Ui.dp(act, 6), 1f);
            card.addView(body);

            String src = it.optString("src", "");
            if (src.length() > 0) {
                TextView s = Ui.tv(act, src, 11, Ui.MUTED, false);
                s.setPadding(0, Ui.dp(act, 8), 0, 0);
                s.setLineSpacing(Ui.dp(act, 4), 1f);
                card.addView(s);
            }

            final int count = it.optInt("n", 1);
            TextView counter = Ui.tv(act, isDone ? "تم ✓" : "التكرار: " + Ui.ar("" + count),
                    13, isDone ? Ui.GOLD : Ui.GOLD_L, true);
            counter.setPadding(0, Ui.dp(act, 10), 0, 0);
            card.addView(counter);
            final TextView cRef = counter;
            final int total = count;
            final boolean[] remaining = new boolean[]{false};
            final int[] left = new int[]{count};
            card.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    String cur = Prefs.adhkarDone(act);
                    if (cur.contains(key + ",")) return;
                    left[0]--;
                    if (left[0] <= 0) {
                        Prefs.setAdhkarDone(act, cur + key + ",");
                        cRef.setText("تم ✓");
                        fill();
                    } else {
                        cRef.setText("التكرار: " + Ui.ar("" + left[0]));
                    }
                }
            });
            list.addView(card);
        }
        progress.setText("أُنجز " + Ui.ar("" + doneCount) + " من " + Ui.ar("" + arr.length()));
    }

    private String versesOf(JSONArray q) {
        if (q == null) return "";
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < q.length(); i++) {
            try {
                JSONArray r = q.getJSONArray(i);
                int s = r.getInt(0), from = r.getInt(1), to = r.getInt(2);
                for (int a = from; a <= to; a++) {
                    b.append(Data.verse(s, a)).append(" ﴿").append(Ui.ar("" + a)).append("﴾ ");
                }
                b.append("\n");
            } catch (Exception ignored) {}
        }
        return b.toString().trim();
    }
}
