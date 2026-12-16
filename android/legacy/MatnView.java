package com.mehrabalilm.app;

import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

public class MatnView extends Screen {
    private final String kind;

    public MatnView(MainActivity a, String kind) {
        super(a);
        this.kind = kind;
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
        head.addView(Ui.tv(a, kind.equals("tuhfa") ? "تحفة الأطفال" : "المقدمة الجزرية", 20, Ui.GOLD_L, true));
        root.addView(head);
        root.addView(Ui.gap(a, 12));

        try {
            JSONArray verses = Data.matn.getJSONArray(kind);
            String lessonsKey = kind.equals("tuhfa") ? "tuhfa_lessons" : "jaz_chapters";
            JSONArray lessons = Data.content.getJSONArray(lessonsKey);
            for (int i = 0; i < lessons.length(); i++) {
                JSONObject l = lessons.getJSONObject(i);
                LinearLayout card = Ui.card(act);
                LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-1, -2);
                cp.setMargins(0, 0, 0, Ui.dp(act, 12));
                card.setLayoutParams(cp);

                card.addView(Ui.tv(act, l.optString("title", ""), 16, Ui.GOLD, true));

                JSONArray range = l.optJSONArray("range");
                StringBuilder b = new StringBuilder();
                if (range != null) {
                    int from = range.getInt(0), to = range.getInt(1);
                    for (int n = from; n <= to; n++) {
                        for (int k = 0; k < verses.length(); k++) {
                            JSONObject v = verses.getJSONObject(k);
                            if (v.optInt("n") == n) {
                                JSONArray h = v.optJSONArray("h");
                                if (h != null) {
                                    for (int z = 0; z < h.length(); z++) b.append(h.getString(z)).append("\n");
                                }
                                b.append("\n");
                            }
                        }
                    }
                }
                TextView body = Ui.tv(act, b.toString().trim(), 17, Ui.TEXT, false);
                body.setPadding(0, Ui.dp(act, 10), 0, 0);
                body.setLineSpacing(Ui.dp(act, 7), 1f);
                card.addView(body);

                String ex = l.optString("explanation", "");
                if (ex.length() > 0) {
                    TextView e = Ui.tv(act, "الشرح: " + ex, 13, Ui.MUTED, false);
                    e.setPadding(0, Ui.dp(act, 12), 0, 0);
                    e.setLineSpacing(Ui.dp(act, 5), 1f);
                    card.addView(e);
                }
                root.addView(card);
            }
        } catch (Exception e) {
            root.addView(Ui.tv(act, "تعذّر تحميل النص", 14, Ui.MUTED, false));
        }

        sv.addView(root);
        addView(sv);
    }
}
