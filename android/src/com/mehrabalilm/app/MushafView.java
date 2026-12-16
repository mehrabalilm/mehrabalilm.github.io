package com.mehrabalilm.app;

import android.app.AlertDialog;
import android.content.Context;
import android.content.DialogInterface;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.GestureDetector;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.ScaleGestureDetector;
import android.view.View;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;

import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;

public class MushafView extends Screen {
    private static final String BASE_LIVE = "https://mehrabalilm.github.io/mushaf/pages/";
    private static final String BASE_WORKER = "https://mehrab-matn-preview.hamodedarwish86.workers.dev/mushaf/pages/";

    private Zoom img;
    private TextView pageLabel, status;
    private int page = 1;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ArrayList<Integer> queue = new ArrayList<Integer>();

    public MushafView(MainActivity a) {
        super(a);
        setBackgroundColor(0xFF050B09);
        page = Prefs.mushafPage(a);

        LinearLayout top = Ui.row(a);
        top.setBackgroundColor(0xFF0A1712);
        top.setPadding(Ui.dp(a, 10), Ui.dp(a, 6), Ui.dp(a, 10), Ui.dp(a, 6));
        pageLabel = Ui.tv(a, "", 14, Ui.GOLD_L, true);
        pageLabel.setGravity(Gravity.CENTER);
        top.addView(pageLabel, new LinearLayout.LayoutParams(0, -2, 1f));
        TextView search = Ui.tv(a, "بحث", 13, Ui.GOLD, true);
        search.setPadding(Ui.dp(a, 8), Ui.dp(a, 6), Ui.dp(a, 8), Ui.dp(a, 6));
        search.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { doSearch(); }
        });
        top.addView(search);
        TextView jump = Ui.tv(a, "انتقال", 13, Ui.GOLD, true);
        jump.setPadding(Ui.dp(a, 8), Ui.dp(a, 6), Ui.dp(a, 8), Ui.dp(a, 6));
        jump.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { doJump(); }
        });
        top.addView(jump);
        TextView bm = Ui.tv(a, "علامة", 13, Ui.GOLD, true);
        bm.setPadding(Ui.dp(a, 8), Ui.dp(a, 6), Ui.dp(a, 8), Ui.dp(a, 6));
        bm.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (Prefs.bookmark(act) == page) Prefs.setBookmark(act, 0);
                else Prefs.setBookmark(act, page);
                toast(Prefs.bookmark(act) == 0 ? "تم مسح العلامة" : "تم حفظ العلامة: صفحة " + Ui.ar("" + page));
            }
        });
        top.addView(bm);
        TextView bmj = Ui.tv(a, "◂", 16, Ui.GOLD, true);
        bmj.setPadding(Ui.dp(a, 8), 0, 0, 0);
        bmj.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                int b = Prefs.bookmark(act);
                if (b > 0) goTo(b);
                else toast("لا توجد علامة محفوظة");
            }
        });
        top.addView(bmj);

        FrameLayout stage = new FrameLayout(a);
        img = new Zoom(a);
        img.onFlip = new Zoom.Flip() {
            public void next() { goTo(page + 1); }
            public void prev() { goTo(page - 1); }
            public void tap() { toggleBars(); }
        };
        stage.addView(img, new FrameLayout.LayoutParams(-1, -1));
        status = Ui.tv(a, "", 13, Ui.MUTED, false);
        status.setGravity(Gravity.CENTER);
        FrameLayout.LayoutParams sp = new FrameLayout.LayoutParams(-1, -2);
        sp.gravity = Gravity.CENTER;
        stage.addView(status, sp);

        LinearLayout bottom = Ui.row(a);
        bottom.setBackgroundColor(0xFF0A1712);
        TextView prev = Ui.tv(a, "›", 22, Ui.GOLD, true);
        prev.setGravity(Gravity.CENTER);
        prev.setPadding(Ui.dp(a, 24), 0, Ui.dp(a, 24), 0);
        prev.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { goTo(page - 1); }
        });
        TextView next = Ui.tv(a, "‹", 22, Ui.GOLD, true);
        next.setGravity(Gravity.CENTER);
        next.setPadding(Ui.dp(a, 24), 0, Ui.dp(a, 24), 0);
        next.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { goTo(page + 1); }
        });
        TextView mid = Ui.tv(a, "", 12, Ui.MUTED, false);
        mid.setGravity(Gravity.CENTER);
        mid.setId(9001);
        bottom.addView(prev);
        bottom.addView(mid, new LinearLayout.LayoutParams(0, -2, 1f));
        bottom.addView(next);

        LinearLayout root = Ui.col(a);
        root.addView(top, new LinearLayout.LayoutParams(-1, Ui.dp(a, 44)));
        root.addView(stage, new LinearLayout.LayoutParams(-1, 0, 1f));
        root.addView(bottom, new LinearLayout.LayoutParams(-1, Ui.dp(a, 46)));
        addView(root);
        updateLabels();
    }

    private void toggleBars() {
    }

    private void toast(String s) {
        android.widget.Toast.makeText(act, s, android.widget.Toast.LENGTH_SHORT).show();
    }

    private void updateLabels() {
        pageLabel.setText("صفحة " + Ui.ar("" + page) + " من ٦٠٤");
        TextView mid = (TextView) findViewById(9001);
        if (mid != null) mid.setText(surahOfPage(page));
    }

    private String surahOfPage(int p) {
        try {
            JSONArray ps = Data.pageStart.getJSONArray(p - 1);
            return "سورة " + Data.surahName(ps.getInt(0));
        } catch (Exception e) {
            return "";
        }
    }

    public void goTo(int p) {
        if (p < 1) p = 1;
        if (p > 604) p = 604;
        page = p;
        Prefs.setMushafPage(act, p);
        updateLabels();
        load();
    }

    private File cacheFile(int p) {
        File dir = new File(act.getFilesDir(), "mushaf");
        if (!dir.exists()) dir.mkdirs();
        return new File(dir, "p" + String.format("%03d", p) + ".webp");
    }

    private void load() {
        final int p = page;
        File f = cacheFile(p);
        if (f.exists() && f.length() > 1000) {
            Bitmap b = BitmapFactory.decodeFile(f.getAbsolutePath());
            if (b != null) {
                img.setBitmap(b);
                status.setText("");
                prefetch(p + 1);
                prefetch(p + 2);
                return;
            }
        }
        status.setText("جارٍ تحميل الصفحة…");
        new Thread(new Runnable() {
            public void run() {
                final Bitmap b = fetch(p);
                ui.post(new Runnable() {
                    public void run() {
                        if (b != null && p == page) {
                            img.setBitmap(b);
                            status.setText("");
                        } else if (b == null && p == page) {
                            status.setText("تعذّر تحميل الصفحة. تأكد من الإنترنت وحاول مرة أخرى.");
                        }
                    }
                });
            }
        }).start();
    }

    private void prefetch(final int p) {
        if (p < 1 || p > 604) return;
        final File f = cacheFile(p);
        if (f.exists() && f.length() > 1000) return;
        synchronized (queue) {
            if (queue.contains(p)) return;
            queue.add(p);
        }
        new Thread(new Runnable() {
            public void run() {
                fetch(p);
                synchronized (queue) { queue.remove(Integer.valueOf(p)); }
            }
        }).start();
    }

    private Bitmap fetch(int p) {
        File f = cacheFile(p);
        if (f.exists() && f.length() > 1000) return BitmapFactory.decodeFile(f.getAbsolutePath());
        String name = "p" + String.format("%03d", p) + ".webp";
        byte[] data = null;
        try { data = Net.bytes(BASE_LIVE + name); } catch (Exception e) { data = null; }
        if (data == null) {
            try { data = Net.bytes(BASE_WORKER + name); } catch (Exception e) { data = null; }
        }
        if (data == null) return null;
        try {
            FileOutputStream fo = new FileOutputStream(f);
            fo.write(data);
            fo.close();
        } catch (Exception ignored) {}
        return BitmapFactory.decodeByteArray(data, 0, data.length);
    }

    @Override
    public void onShow() { goTo(Prefs.mushafPage(act)); }

    private void doJump() {
        final EditText e = new EditText(act);
        e.setInputType(InputType.TYPE_CLASS_NUMBER);
        e.setHint("رقم الصفحة (١ - ٦٠٤)");
        new AlertDialog.Builder(act)
                .setTitle("انتقال إلى صفحة")
                .setView(e)
                .setPositiveButton("اذهب", new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int w) {
                        try { goTo(Integer.parseInt(e.getText().toString().trim())); } catch (Exception ignored) {}
                    }
                })
                .setNeutralButton("بالسورة", new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int w) { pickSurah(); }
                })
                .setNegativeButton("إلغاء", null)
                .show();
    }

    private void pickSurah() {
        if (Data.quran == null) return;
        String[] names = new String[114];
        for (int i = 0; i < 114; i++) {
            try { names[i] = (i + 1) + ". " + Data.quran.getJSONObject(i).getString("n"); }
            catch (Exception e) { names[i] = "" + (i + 1); }
        }
        new AlertDialog.Builder(act)
                .setTitle("اختر السورة")
                .setItems(names, new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int which) {
                        goTo(Data.pageOf(which + 1, 1));
                    }
                }).show();
    }

    private void doSearch() {
        final EditText e = new EditText(act);
        e.setHint("اكتب كلمة من الآية");
        LinearLayout box = Ui.col(act);
        box.setPadding(Ui.dp(act, 16), Ui.dp(act, 8), Ui.dp(act, 16), 0);
        box.addView(e);
        new AlertDialog.Builder(act)
                .setTitle("بحث في المصحف")
                .setView(box)
                .setPositiveButton("بحث", new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int w) { runSearch(e.getText().toString()); }
                })
                .setNegativeButton("إلغاء", null)
                .show();
    }

    private void runSearch(String q) {
        final String needle = Data.stripDiacritics(q).trim();
        if (needle.length() < 2) { toast("اكتب كلمتين على الأقل"); return; }
        final ArrayList<String> labels = new ArrayList<String>();
        final ArrayList<Integer> pages = new ArrayList<Integer>();
        try {
            for (int s = 0; s < Data.quran.length() && labels.size() < 200; s++) {
                JSONArray arr = Data.quran.getJSONObject(s).getJSONArray("a");
                String name = Data.quran.getJSONObject(s).getString("n");
                for (int a = 0; a < arr.length(); a++) {
                    String v = Data.stripDiacritics(arr.getString(a));
                    if (v.contains(needle)) {
                        labels.add("سورة " + name + " — آية " + Ui.ar("" + (a + 1)));
                        pages.add(Data.pageOf(s + 1, a + 1));
                    }
                }
            }
        } catch (Exception ignored) {}
        if (labels.isEmpty()) { toast("لا توجد نتائج"); return; }
        final String[] arr = labels.toArray(new String[0]);
        new AlertDialog.Builder(act)
                .setTitle("نتائج البحث (" + Ui.ar("" + arr.length) + ")")
                .setItems(arr, new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int which) {
                        goTo(pages.get(which));
                    }
                }).show();
    }

    /** Image view with pinch-zoom, pan and RTL page flips. */
    static class Zoom extends ImageView {
        interface Flip { void next(); void prev(); void tap(); }
        Flip onFlip;
        private final Matrix m = new Matrix();
        private Bitmap bmp;
        private float base = 1f, scale = 1f, dx = 0, dy = 0;
        private float lastX, lastY;
        private final ScaleGestureDetector pinch;
        private final GestureDetector taps;

        Zoom(Context c) {
            super(c);
            setScaleType(ScaleType.MATRIX);
            pinch = new ScaleGestureDetector(c, new ScaleGestureDetector.SimpleOnScaleGestureListener() {
                public boolean onScale(ScaleGestureDetector d) {
                    float target = scale * d.getScaleFactor();
                    if (target < 1f) target = 1f;
                    if (target > 5f) target = 5f;
                    scale = target;
                    apply();
                    return true;
                }
            });
            taps = new GestureDetector(c, new GestureDetector.SimpleOnGestureListener() {
                public boolean onDown(MotionEvent e) { return true; }

                public boolean onSingleTapConfirmed(MotionEvent e) {
                    if (onFlip != null) onFlip.tap();
                    return true;
                }

                public boolean onDoubleTap(MotionEvent e) {
                    scale = scale > 1.2f ? 1f : 2.2f;
                    dx = 0;
                    dy = 0;
                    apply();
                    return true;
                }

                public boolean onFling(MotionEvent a, MotionEvent b, float vx, float vy) {
                    if (scale > 1.05f || a == null || b == null) return false;
                    float d = b.getX() - a.getX();
                    if (Math.abs(d) < 60) return false;
                    if (d > 0) { if (onFlip != null) onFlip.next(); }
                    else { if (onFlip != null) onFlip.prev(); }
                    return true;
                }
            });
        }

        void setBitmap(Bitmap b) {
            bmp = b;
            scale = 1f;
            dx = 0;
            dy = 0;
            setImageBitmap(b);
            post(new Runnable() { public void run() { fit(); } });
        }

        private void fit() {
            if (bmp == null || getWidth() == 0) return;
            base = Math.min((float) getWidth() / bmp.getWidth(), (float) getHeight() / bmp.getHeight());
            apply();
        }

        private void apply() {
            if (bmp == null) return;
            float s = base * scale;
            float w = bmp.getWidth() * s, h = bmp.getHeight() * s;
            float maxX = Math.max(0, (w - getWidth()) / 2f);
            float maxY = Math.max(0, (h - getHeight()) / 2f);
            if (dx > maxX) dx = maxX;
            if (dx < -maxX) dx = -maxX;
            if (dy > maxY) dy = maxY;
            if (dy < -maxY) dy = -maxY;
            m.reset();
            m.postScale(s, s);
            m.postTranslate((getWidth() - w) / 2f + dx, (getHeight() - h) / 2f + dy);
            setImageMatrix(m);
        }

        @Override
        public boolean onTouchEvent(MotionEvent e) {
            pinch.onTouchEvent(e);
            taps.onTouchEvent(e);
            if (e.getAction() == MotionEvent.ACTION_DOWN) {
                lastX = e.getX();
                lastY = e.getY();
            } else if (e.getAction() == MotionEvent.ACTION_MOVE && scale > 1.05f && !pinch.isInProgress()) {
                dx += e.getX() - lastX;
                dy += e.getY() - lastY;
                lastX = e.getX();
                lastY = e.getY();
                apply();
            }
            return true;
        }
    }
}
