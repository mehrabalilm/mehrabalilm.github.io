package com.mehrabalilm.app;

import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/** قائمة أذكار قسم واحد مع العدّاد. */
public class AdhkarList extends Screen {
    private final String tab;
    private final LinearLayout list;
    private final TextView progress;
    private final TextView title;

    public AdhkarList(MainActivity a, String tab) {
        super(a);
        this.tab = tab;
        setBackgroundColor(Ui.BG);
        LinearLayout root = Ui.col(a);
        root.setPadding(Ui.dp(a, 16), Ui.dp(a, 20), Ui.dp(a, 16), Ui.dp(a, 10));

        LinearLayout head = Ui.row(a);
        TextView back = Ui.tv(a, "‹ رجوع", 13, Ui.GOLD, true);
        back.setPadding(0, 0, Ui.dp(a, 10), 0);
        back.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { act.pop(); }
        });
        head.addView(back);
        title = Ui.head(a, "", 20, Ui.INK);
        head.addView(title);
        root.addView(head);

        progress = Ui.tv(a, "", 11, Ui.INK_FAINT, false);
        progress.setPadding(0, Ui.dp(a, 6), 0, Ui.dp(a, 8));
        root.addView(progress);

        ScrollView sv = new ScrollView(a);
        list = Ui.col(a);
        list.setPadding(0, 0, 0, Ui.dp(a, 24));
        sv.addView(list);
        root.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1f));
        addView(root);

        if (Data.adhkarTabs != null) {
            for (int i = 0; i < Data.adhkarTabs.length(); i++) {
                try {
                    JSONArray t = Data.adhkarTabs.getJSONArray(i);
                    if (t.getString(0).equals(tab)) title.setText(t.getString(1).replaceAll("^[^\\p{L}]+", ""));
                } catch (Exception ignored) {}
            }
        }
        fill();
    }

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
            TextView body = Ui.tv(act, text, 16, isDone ? Ui.INK_DIM : Ui.INK, false);
            body.setLineSpacing(Ui.dp(act, 6), 1f);
            card.addView(body);

            String src = it.optString("src", "");
            if (src.length() > 0) {
                TextView s = Ui.tv(act, src, 11, Ui.INK_FAINT, false);
                s.setPadding(0, Ui.dp(act, 8), 0, 0);
                s.setLineSpacing(Ui.dp(act, 4), 1f);
                card.addView(s);
            }

            final int count = it.optInt("n", 1);
            TextView counter = Ui.tv(act, isDone ? "تم ✓" : "التكرار: " + Ui.ar("" + count),
                    13, Ui.GOLD, true);
            counter.setPadding(0, Ui.dp(act, 10), 0, 0);
            card.addView(counter);
            final TextView cRef = counter;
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
