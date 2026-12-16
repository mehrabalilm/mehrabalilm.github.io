package com.mehrabalilm.app;

import android.app.AlertDialog;
import android.content.DialogInterface;
import android.media.MediaPlayer;
import android.media.PlaybackParams;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.AdapterView;
import android.widget.BaseAdapter;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;

public class RecitersView extends Screen {
    private static MediaPlayer player;
    private static String nowPlaying = "";

    private ListView list;
    private EditText search;
    private final ArrayList<JSONObject> items = new ArrayList<JSONObject>();
    private RecAdapter adapter;

    private LinearLayout playerPanel;
    private TextView pName, pSurah, pTime;
    private SeekBar seek;
    private TextView playBtn;
    private float speed = 1f;
    private int sleepMinutes = 0;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final Runnable progress = new Runnable() {
        public void run() {
            if (player != null) {
                try {
                    if (player.isPlaying()) {
                        seek.setProgress(player.getCurrentPosition());
                        pTime.setText(fmt(player.getCurrentPosition()) + " / " + fmt(player.getDuration()));
                    }
                } catch (Exception ignored) {}
            }
            ui.postDelayed(this, 700);
        }
    };

    public RecitersView(MainActivity a) {
        super(a);
        setBackgroundColor(Ui.BG);
        FrameLayout root = new FrameLayout(a);

        LinearLayout col = Ui.col(a);
        col.setPadding(Ui.dp(a, 14), Ui.dp(a, 18), Ui.dp(a, 14), 0);
        col.addView(Ui.tv(a, "مكتبة القرّاء", 20, Ui.GOLD_L, true));
        TextView sub = Ui.tv(a, "٢٤٤ قارئًا · الصوت من mp3quran.net", 11, Ui.MUTED, false);
        sub.setPadding(0, Ui.dp(a, 4), 0, Ui.dp(a, 10));
        col.addView(sub);

        search = new EditText(a);
        search.setHint("ابحث باسم القارئ");
        search.setTextSize(14);
        search.setTextColor(Ui.TEXT);
        search.setHintTextColor(Ui.MUTED);
        search.setSingleLine(true);
        search.setBackground(Ui.round(a, Ui.SURFACE2, 12));
        search.setPadding(Ui.dp(a, 12), Ui.dp(a, 8), Ui.dp(a, 12), Ui.dp(a, 8));
        search.setTypeface(Ui.font());
        search.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a1, int b, int c) {}
            public void onTextChanged(CharSequence s, int a1, int b, int c) { filter(s.toString()); }
            public void afterTextChanged(Editable s) {}
        });
        col.addView(search);

        list = new ListView(a);
        list.setDivider(null);
        list.setDividerHeight(0);
        list.setBackgroundColor(Ui.BG);
        adapter = new RecAdapter();
        list.setAdapter(adapter);
        list.setOnItemClickListener(new AdapterView.OnItemClickListener() {
            public void onItemClick(AdapterView<?> p, View v, int pos, long id) {
                pickMoshaf(items.get(pos));
            }
        });
        col.addView(list, new LinearLayout.LayoutParams(-1, 0, 1f));

        root.addView(col, new FrameLayout.LayoutParams(-1, -1));
        playerPanel = buildPlayer();
        playerPanel.setVisibility(View.GONE);
        FrameLayout.LayoutParams pp = new FrameLayout.LayoutParams(-1, -2);
        pp.gravity = Gravity.BOTTOM;
        root.addView(playerPanel, pp);
        addView(root);
        filter("");
    }

    private LinearLayout buildPlayer() {
        LinearLayout p = Ui.col(act);
        p.setBackground(Ui.roundStroke(act, 0xFF0F2A20, 0, 0x66C9A227, 1));
        p.setPadding(Ui.dp(act, 14), Ui.dp(act, 12), Ui.dp(act, 14), Ui.dp(act, 12));

        LinearLayout top = Ui.row(act);
        LinearLayout names = Ui.col(act);
        pName = Ui.tv(act, "", 15, Ui.GOLD_L, true);
        pSurah = Ui.tv(act, "", 12, Ui.MUTED, false);
        names.addView(pName);
        names.addView(pSurah);
        top.addView(names, new LinearLayout.LayoutParams(0, -2, 1f));
        TextView close = Ui.tv(act, "✕", 16, Ui.MUTED, true);
        close.setPadding(Ui.dp(act, 8), 0, 0, Ui.dp(act, 8));
        close.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                stopPlayer();
                playerPanel.setVisibility(View.GONE);
            }
        });
        top.addView(close);
        p.addView(top);

        seek = new SeekBar(act);
        seek.setPadding(0, Ui.dp(act, 6), 0, 0);
        seek.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            public void onProgressChanged(SeekBar s, int v, boolean fromUser) {}
            public void onStartTrackingTouch(SeekBar s) {}
            public void onStopTrackingTouch(SeekBar s) {
                if (player != null) player.seekTo(s.getProgress());
            }
        });
        p.addView(seek);
        pTime = Ui.tv(act, "٠:٠٠ / ٠:٠٠", 11, Ui.MUTED, false);
        p.addView(pTime);

        LinearLayout btns = Ui.row(act);
        btns.setPadding(0, Ui.dp(act, 6), 0, 0);
        TextView b5 = Ui.pill(act, "‒٥ث", Ui.SURFACE2, Ui.TEXT);
        b5.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (player != null) player.seekTo(Math.max(0, player.getCurrentPosition() - 5000));
            }
        });
        playBtn = Ui.pill(act, "تشغيل", Ui.GOLD, 0xFF07110F);
        playBtn.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { toggle(); }
        });
        TextView f5 = Ui.pill(act, "+٥ث", Ui.SURFACE2, Ui.TEXT);
        f5.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (player != null) player.seekTo(player.getCurrentPosition() + 5000);
            }
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, Ui.dp(act, 40), 1f);
        lp.setMargins(Ui.dp(act, 4), 0, Ui.dp(act, 4), 0);
        btns.addView(b5, lp);
        LinearLayout.LayoutParams lp2 = new LinearLayout.LayoutParams(0, Ui.dp(act, 40), 1f);
        lp2.setMargins(Ui.dp(act, 4), 0, Ui.dp(act, 4), 0);
        btns.addView(playBtn, lp2);
        LinearLayout.LayoutParams lp3 = new LinearLayout.LayoutParams(0, Ui.dp(act, 40), 1f);
        lp3.setMargins(Ui.dp(act, 4), 0, Ui.dp(act, 4), 0);
        btns.addView(f5, lp3);
        p.addView(btns);

        LinearLayout btns2 = Ui.row(act);
        btns2.setPadding(0, Ui.dp(act, 8), 0, 0);
        final TextView sp = Ui.pill(act, "السرعة ١×", Ui.SURFACE2, Ui.TEXT);
        sp.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                float[] opts = {1f, 1.25f, 1.5f, 2f, 0.75f};
                int idx = 0;
                for (int i = 0; i < opts.length; i++) if (Math.abs(opts[i] - speed) < 0.01f) idx = i;
                speed = opts[(idx + 1) % opts.length];
                applySpeed();
                sp.setText("السرعة " + speedLabel(speed));
            }
        });
        final TextView sl = Ui.pill(act, "مؤقت النوم: لا", Ui.SURFACE2, Ui.TEXT);
        sl.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (sleepMinutes == 0) sleepMinutes = 15;
                else if (sleepMinutes == 15) sleepMinutes = 30;
                else if (sleepMinutes == 30) sleepMinutes = 60;
                else sleepMinutes = 0;
                sl.setText(sleepMinutes == 0 ? "مؤقت النوم: لا" : "مؤقت النوم: " + Ui.ar("" + sleepMinutes) + " د");
                ui.removeCallbacks(sleeper);
                if (sleepMinutes > 0) ui.postDelayed(sleeper, sleepMinutes * 60000L);
            }
        });
        LinearLayout.LayoutParams lq = new LinearLayout.LayoutParams(0, Ui.dp(act, 40), 1f);
        lq.setMargins(Ui.dp(act, 4), 0, Ui.dp(act, 4), 0);
        LinearLayout.LayoutParams lr = new LinearLayout.LayoutParams(0, Ui.dp(act, 40), 1f);
        lr.setMargins(Ui.dp(act, 4), 0, Ui.dp(act, 4), 0);
        btns2.addView(sp, lq);
        btns2.addView(sl, lr);
        p.addView(btns2);
        return p;
    }

    private final Runnable sleeper = new Runnable() {
        public void run() {
            if (player != null && player.isPlaying()) player.pause();
            if (playBtn != null) playBtn.setText("تشغيل");
            sleepMinutes = 0;
        }
    };

    private String speedLabel(float s) {
        if (Math.abs(s - 1f) < 0.01f) return "١×";
        if (Math.abs(s - 1.25f) < 0.01f) return "١.٢٥×";
        if (Math.abs(s - 1.5f) < 0.01f) return "١.٥×";
        if (Math.abs(s - 2f) < 0.01f) return "٢×";
        return "٠.٧٥×";
    }

    private void applySpeed() {
        if (player == null) return;
        if (Build.VERSION.SDK_INT >= 23) {
            try {
                PlaybackParams pp = player.getPlaybackParams();
                pp.setSpeed(speed);
                player.setPlaybackParams(pp);
            } catch (Exception ignored) {}
        }
    }

    private String fmt(int ms) {
        int s = ms / 1000;
        return Ui.ar((s / 60) + ":" + Ui.two(s % 60));
    }

    private void filter(String q) {
        items.clear();
        if (Data.reciters != null) {
            String needle = Data.stripDiacritics(q).trim();
            for (int i = 0; i < Data.reciters.length(); i++) {
                try {
                    JSONObject r = Data.reciters.getJSONObject(i);
                    String n = r.optString("n", "");
                    if (needle.length() == 0 || Data.stripDiacritics(n).contains(needle)) items.add(r);
                } catch (Exception ignored) {}
            }
        }
        adapter.notifyDataSetChanged();
    }

    private void pickMoshaf(final JSONObject rec) {
        try {
            final JSONArray m = rec.getJSONArray("m");
            if (m.length() == 1) { pickSurah(rec, m.getJSONObject(0)); return; }
            String[] names = new String[m.length()];
            for (int i = 0; i < m.length(); i++) names[i] = m.getJSONObject(i).optString("t", "رواية " + (i + 1));
            new AlertDialog.Builder(act)
                    .setTitle(rec.optString("n"))
                    .setItems(names, new DialogInterface.OnClickListener() {
                        public void onClick(DialogInterface d, int which) {
                            try { pickSurah(rec, m.getJSONObject(which)); } catch (Exception ignored) {}
                        }
                    }).show();
        } catch (Exception ignored) {}
    }

    private void pickSurah(final JSONObject rec, final JSONObject moshaf) {
        String[] names = new String[114];
        for (int i = 0; i < 114; i++) names[i] = Ui.ar("" + (i + 1)) + ". " + Data.surahName(i + 1);
        new AlertDialog.Builder(act)
                .setTitle("اختر السورة")
                .setItems(names, new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int which) {
                        play(rec.optString("n"), which + 1, moshaf.optString("s", ""));
                    }
                }).show();
    }

    private void play(String reciter, int surah, String base) {
        stopPlayer();
        String url = base + String.format("%03d", surah) + ".mp3";
        try {
            player = new MediaPlayer();
            player.setDataSource(url);
            player.prepareAsync();
            player.setOnPreparedListener(new MediaPlayer.OnPreparedListener() {
                public void onPrepared(MediaPlayer mp) {
                    mp.start();
                    applySpeed();
                    seek.setMax(mp.getDuration());
                    playBtn.setText("إيقاف مؤقت");
                }
            });
            player.setOnErrorListener(new MediaPlayer.OnErrorListener() {
                public boolean onError(MediaPlayer mp, int what, int extra) {
                    android.widget.Toast.makeText(act, "هذه السورة غير متاحة لهذا القارئ", android.widget.Toast.LENGTH_SHORT).show();
                    stopPlayer();
                    playerPanel.setVisibility(View.GONE);
                    return true;
                }
            });
            player.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                public void onCompletion(MediaPlayer mp) {
                    playBtn.setText("تشغيل");
                }
            });
            pName.setText(reciter);
            pSurah.setText("سورة " + Data.surahName(surah));
            playerPanel.setVisibility(View.VISIBLE);
            ui.removeCallbacks(progress);
            ui.post(progress);
        } catch (Exception e) {
            android.widget.Toast.makeText(act, "تعذّر تشغيل التلاوة", android.widget.Toast.LENGTH_SHORT).show();
        }
    }

    private void toggle() {
        if (player == null) return;
        try {
            if (player.isPlaying()) { player.pause(); playBtn.setText("تشغيل"); }
            else { player.start(); applySpeed(); playBtn.setText("إيقاف مؤقت"); }
        } catch (Exception ignored) {}
    }

    private void stopPlayer() {
        ui.removeCallbacks(progress);
        if (player != null) {
            try { player.stop(); } catch (Exception ignored) {}
            try { player.release(); } catch (Exception ignored) {}
            player = null;
        }
    }

    @Override
    public void onHide() { ui.removeCallbacks(progress); }

    private class RecAdapter extends BaseAdapter {
        public int getCount() { return items.size(); }
        public Object getItem(int i) { return items.get(i); }
        public long getItemId(int i) { return i; }

        public View getView(int pos, View convert, ViewGroup parent) {
            LinearLayout row = Ui.row(act);
            row.setPadding(Ui.dp(act, 12), Ui.dp(act, 12), Ui.dp(act, 12), Ui.dp(act, 12));
            row.setBackgroundColor(pos % 2 == 0 ? Ui.SURFACE : 0xFF0B1B15);
            JSONObject r = items.get(pos);
            TextView n = Ui.tv(act, r.optString("n"), 15, Ui.TEXT, false);
            row.addView(n, new LinearLayout.LayoutParams(0, -2, 1f));
            int count = 0;
            try { count = r.getJSONArray("m").length(); } catch (Exception ignored) {}
            TextView c = Ui.tv(act, count > 1 ? Ui.ar("" + count) + " روايات" : "", 11, Ui.MUTED, false);
            row.addView(c);
            return row;
        }
    }
}
