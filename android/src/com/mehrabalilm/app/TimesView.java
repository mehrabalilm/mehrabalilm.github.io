package com.mehrabalilm.app;

import android.app.AlertDialog;
import android.content.DialogInterface;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;

import java.util.Date;

public class TimesView extends Screen {
    private LinearLayout list;
    private TextView placeLabel;

    public TimesView(MainActivity a) {
        super(a);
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
        head.addView(Ui.tv(a, "المواقيت", 20, Ui.GOLD_L, true));
        root.addView(head);

        root.addView(Ui.gap(a, 12));
        placeLabel = Ui.tv(a, "", 13, Ui.MUTED, false);
        root.addView(placeLabel);

        root.addView(Ui.gap(a, 12));
        LinearLayout c = Ui.card(a);
        list = Ui.col(a);
        c.addView(list);
        root.addView(c);

        root.addView(Ui.gap(a, 14));
        TextView loc = Ui.pill(a, "تحديد موقعي بالـGPS", Ui.SURFACE2, Ui.GOLD_L);
        loc.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { act.locateNow(); refresh(); }
        });
        root.addView(loc);
        root.addView(Ui.gap(a, 10));

        TextView city = Ui.pill(a, "اختيار المدينة", Ui.SURFACE2, Ui.TEXT);
        city.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { pickCity(); }
        });
        root.addView(city);
        root.addView(Ui.gap(a, 10));

        TextView method = Ui.pill(a, "طريقة الحساب", Ui.SURFACE2, Ui.TEXT);
        method.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { pickMethod(); }
        });
        root.addView(method);

        sv.addView(root);
        addView(sv);
    }

    @Override
    public void onShow() { refresh(); }

    private void refresh() {
        placeLabel.setText("الموقع: " + Prefs.cityName(act) + " · الطريقة: " + methodName());
        Date now = new Date();
        Date[] t = Prayer.times(act, now);
        Date[] tm = Prayer.times(act, Prayer.tomorrow(now));
        int cur = Prayer.currentIndex(t, now);
        list.removeAllViews();
        for (int i = 0; i < 6; i++) {
            LinearLayout r = Ui.row(act);
            r.setPadding(0, Ui.dp(act, 7), 0, Ui.dp(act, 7));
            TextView n = Ui.tv(act, Prayer.NAMES[i], 15, i == cur + 1 ? Ui.GOLD_L : Ui.TEXT, i == cur + 1);
            TextView v = Ui.tv(act, t == null ? "--" : Prayer.hhmm(act, t[i]), 15,
                    i == cur + 1 ? Ui.GOLD_L : Ui.TEXT, false);
            r.addView(n, new LinearLayout.LayoutParams(0, -2, 1f));
            r.addView(v);
            list.addView(r);
        }
        LinearLayout r = Ui.row(act);
        r.setPadding(0, Ui.dp(act, 7), 0, Ui.dp(act, 7));
        r.addView(Ui.tv(act, "فجر الغد", 15, Ui.MUTED, false), new LinearLayout.LayoutParams(0, -2, 1f));
        r.addView(Ui.tv(act, tm == null ? "--" : Prayer.hhmm(act, tm[0]), 15, Ui.MUTED, false));
        list.addView(r);
    }

    private String methodName() {
        try {
            return Data.methods.getJSONObject(Prefs.method(act)).getString("n");
        } catch (Exception e) {
            return "الهيئة المصرية";
        }
    }

    private void pickCity() {
        if (Data.cities == null) return;
        final String[] names = new String[Data.cities.length()];
        for (int i = 0; i < names.length; i++) {
            try { names[i] = Data.cities.getJSONArray(i).getString(0); } catch (Exception e) { names[i] = ""; }
        }
        new AlertDialog.Builder(act)
                .setTitle("اختر المدينة")
                .setItems(names, new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int which) {
                        try {
                            JSONArray c = Data.cities.getJSONArray(which);
                            Prefs.setCity(act, c.getString(0), c.getDouble(1), c.getDouble(2));
                            refresh();
                            act.refreshHome();
                        } catch (Exception ignored) {}
                    }
                }).show();
    }

    private void pickMethod() {
        if (Data.methods == null) return;
        final String[] keys = new String[]{"EG", "MWL", "UQ", "KW", "GULF", "TR", "ISNA"};
        final String[] names = new String[keys.length];
        for (int i = 0; i < keys.length; i++) {
            try { names[i] = Data.methods.getJSONObject(keys[i]).getString("n"); }
            catch (Exception e) { names[i] = keys[i]; }
        }
        new AlertDialog.Builder(act)
                .setTitle("طريقة حساب المواقيت")
                .setItems(names, new DialogInterface.OnClickListener() {
                    public void onClick(DialogInterface d, int which) {
                        Prefs.setMethod(act, keys[which]);
                        refresh();
                        act.refreshHome();
                    }
                }).show();
    }
}
