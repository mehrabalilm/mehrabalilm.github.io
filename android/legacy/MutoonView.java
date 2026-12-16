package com.mehrabalilm.app;

import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;

public class MutoonView extends Screen {
    private static final String BASE = "https://mehrab-matn-preview.hamodedarwish86.workers.dev";
    private final LinearLayout root;
    private final TextView header;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private int level = 0; // 0 sections, 1 books, 2 reader
    private String sectionId = null;

    public MutoonView(MainActivity a) {
        super(a);
        setBackgroundColor(Ui.BG);
        LinearLayout col = Ui.col(a);
        col.setPadding(Ui.dp(a, 14), Ui.dp(a, 18), Ui.dp(a, 14), 0);

        LinearLayout head = Ui.row(a);
        TextView back = Ui.tv(a, "‹ رجوع", 14, Ui.GOLD, true);
        back.setPadding(0, 0, Ui.dp(a, 12), 0);
        back.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { act.pop(); }
        });
        head.addView(back);
        header = Ui.tv(a, "مكتبة المتون", 19, Ui.GOLD_L, true);
        head.addView(header);
        col.addView(head);
        col.addView(Ui.gap(a, 10));

        ScrollView sv = new ScrollView(a);
        root = Ui.col(a);
        root.setPadding(0, 0, 0, Ui.dp(a, 24));
        sv.addView(root);
        col.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1f));
        addView(col);
        showSections();
    }

    @Override
    public boolean onBack() {
        if (level == 2) { showBooks(); return true; }
        if (level == 1) { showSections(); return true; }
        return false;
    }

    private void showSections() {
        level = 0;
        sectionId = null;
        header.setText("مكتبة المتون");
        root.removeAllViews();
        if (Data.mutoon == null) return;
        try {
            JSONArray secs = Data.mutoon.getJSONArray("sections");
            for (int i = 0; i < secs.length(); i++) {
                final JSONObject s = secs.getJSONObject(i);
                int count = s.optJSONArray("books") == null ? 0 : s.optJSONArray("books").length();
                LinearLayout card = Ui.card(act);
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
                lp.setMargins(0, 0, 0, Ui.dp(act, 10));
                card.setLayoutParams(lp);
                card.addView(Ui.tv(act, s.optString("n"), 16, Ui.TEXT, true));
                card.addView(Ui.tv(act, Ui.ar("" + count) + " كتابًا", 11, Ui.MUTED, false));
                card.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        sectionId = s.optString("id");
                        showBooks();
                    }
                });
                root.addView(card);
            }
        } catch (Exception e) {
            root.addView(Ui.tv(act, "تعذّر تحميل قائمة المتون", 14, Ui.MUTED, false));
        }
    }

    private void showBooks() {
        level = 1;
        root.removeAllViews();
        if (Data.mutoon == null) return;
        try {
            JSONArray secs = Data.mutoon.getJSONArray("sections");
            JSONObject sec = null;
            for (int i = 0; i < secs.length(); i++) {
                if (secs.getJSONObject(i).optString("id").equals(sectionId)) sec = secs.getJSONObject(i);
            }
            if (sec == null) { showSections(); return; }
            header.setText(sec.optString("n"));
            JSONArray ids = sec.optJSONArray("books");
            JSONArray books = Data.mutoon.getJSONArray("books");
            for (int i = 0; i < ids.length(); i++) {
                String id = ids.getString(i);
                JSONObject book = null;
                for (int k = 0; k < books.length(); k++) {
                    if (books.getJSONObject(k).optString("id").equals(id)) { book = books.getJSONObject(k); break; }
                }
                if (book == null) continue;
                final JSONObject bk = book;
                LinearLayout card = Ui.card(act);
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
                lp.setMargins(0, 0, 0, Ui.dp(act, 8));
                card.setLayoutParams(lp);
                card.addView(Ui.tv(act, book.optString("n"), 15, Ui.TEXT, true));
                card.addView(Ui.tv(act, Ui.ar("" + book.optInt("pages")) + " صفحة", 11, Ui.MUTED, false));
                card.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) { openBook(bk); }
                });
                root.addView(card);
            }
        } catch (Exception e) {
            root.addView(Ui.tv(act, "تعذّر تحميل الكتب", 14, Ui.MUTED, false));
        }
    }

    private void openBook(final JSONObject book) {
        level = 2;
        header.setText(book.optString("n"));
        root.removeAllViews();
        final TextView loading = Ui.tv(act, "جارٍ تحميل النص…", 14, Ui.MUTED, false);
        root.addView(loading);
        final String id = book.optString("id");
        final String path = book.optString("path");
        new Thread(new Runnable() {
            public void run() {
                String json = null;
                File cache = new File(act.getFilesDir(), "mutoon_" + id + ".json");
                try {
                    if (cache.exists()) json = new String(java.nio.file.Files.readAllBytes(cache.toPath()), "UTF-8");
                } catch (Exception ignored) {}
                if (json == null) {
                    try {
                        String url = path.startsWith("http") ? path : BASE + path;
                        json = Net.text(url);
                        FileOutputStream fo = new FileOutputStream(cache);
                        fo.write(json.getBytes("UTF-8"));
                        fo.close();
                    } catch (Exception e) {
                        json = null;
                    }
                }
                final String data = json;
                ui.post(new Runnable() {
                    public void run() { render(data); }
                });
            }
        }).start();
    }

    private void render(String json) {
        root.removeAllViews();
        if (json == null) {
            root.addView(Ui.tv(act, "تعذّر تحميل نص الكتاب. تأكد من الإنترنت.", 14, Ui.MUTED, false));
            return;
        }
        try {
            JSONObject o = new JSONObject(json);
            JSONArray pages = o.getJSONArray("pages");
            for (int p = 0; p < pages.length(); p++) {
                JSONObject pg = pages.getJSONObject(p);
                JSONArray lines = pg.optJSONArray("l");
                if (lines == null) continue;
                for (int i = 0; i < lines.length(); i++) {
                    JSONArray l = lines.getJSONArray(i);
                    String type = l.getString(0);
                    String text = l.getString(1);
                    TextView t;
                    if ("h".equals(type)) {
                        t = Ui.tv(act, text, 17, Ui.GOLD, true);
                        t.setPadding(0, Ui.dp(act, 14), 0, Ui.dp(act, 6));
                    } else {
                        t = Ui.tv(act, text, 16, Ui.TEXT, false);
                        t.setPadding(0, Ui.dp(act, 5), 0, Ui.dp(act, 5));
                        t.setLineSpacing(Ui.dp(act, 7), 1f);
                    }
                    root.addView(t);
                }
            }
        } catch (Exception e) {
            root.addView(Ui.tv(act, "تعذّر عرض نص الكتاب", 14, Ui.MUTED, false));
        }
    }
}
