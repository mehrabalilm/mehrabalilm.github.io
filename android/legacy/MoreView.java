package com.mehrabalilm.app;

import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

public class MoreView extends Screen {
    public MoreView(MainActivity a) {
        super(a);
        setBackgroundColor(Ui.BG);
        ScrollView sv = new ScrollView(a);
        LinearLayout root = Ui.col(a);
        root.setPadding(Ui.dp(a, 16), Ui.dp(a, 26), Ui.dp(a, 16), Ui.dp(a, 24));

        TextView title = Ui.head(a, "المزيد", 22, Ui.INK);
        title.setGravity(Gravity.CENTER);
        title.setLayoutParams(new LinearLayout.LayoutParams(-1, -2));
        root.addView(title);
        root.addView(Ui.gap(a, 18));

        LinearLayout list = Ui.col(a);
        list.setBackground(Ui.roundStroke(a, Ui.CARD, 14, Ui.BORDER, 1));
        list.setClipToOutline(true);

        list.addView(item(R.drawable.ic_headset, "مكتبة القرّاء", "٢٤٤ قارئًا · بحث وتلاوة كاملة", new Runnable() {
            public void run() { act.push(new RecitersView(act)); }
        }, true));
        list.addView(item(R.drawable.ic_clock, "المواقيت وطريقة الحساب", "اختيار المدينة وطريقة حساب المواقيت", new Runnable() {
            public void run() { act.push(new TimesView(act)); }
        }, true));
        list.addView(item(R.drawable.ic_qibla, "اتجاه القبلة", "بوصلة نحو الكعبة من موقعك", new Runnable() {
            public void run() { act.push(new QiblaView(act)); }
        }, true));
        list.addView(item(R.drawable.ic_book, "تحفة الأطفال", "الأبواب والنظم والشرح", new Runnable() {
            public void run() { act.push(new MatnView(act, "tuhfa")); }
        }, true));
        list.addView(item(R.drawable.ic_book, "المقدمة الجزرية", "الأبواب والنظم والشرح", new Runnable() {
            public void run() { act.push(new MatnView(act, "jaz")); }
        }, true));
        list.addView(item(R.drawable.ic_mushaf, "مكتبة المتون", "٩٠ كتابًا في ٦ أقسام مع قارئ النص", new Runnable() {
            public void run() { act.push(new MutoonView(act)); }
        }, true));
        list.addView(item(R.drawable.ic_settings, "إعدادات التطبيق", "الإشعار الثابت والبطارية وعن التطبيق", new Runnable() {
            public void run() { act.push(new SettingsView(act)); }
        }, false));

        root.addView(list);
        root.addView(Ui.gap(a, 14));
        TextView note = Ui.tv(a, "محراب العلم · الإصدار ١.٠", 11, Ui.INK_FAINT, false);
        note.setGravity(Gravity.CENTER);
        root.addView(note);

        sv.addView(root);
        addView(sv);
    }

    private LinearLayout item(int icon, String t, String sub, final Runnable r, boolean divider) {
        LinearLayout row = Ui.row(act);
        row.setPadding(Ui.dp(act, 14), Ui.dp(act, 14), Ui.dp(act, 14), Ui.dp(act, 14));
        row.addView(Ui.iconBox(act, icon, 34, 0x1FFFFFFF, Ui.GOLD));
        LinearLayout tx = Ui.col(act);
        tx.setPadding(Ui.dp(act, 12), 0, 0, 0);
        tx.addView(Ui.tv(act, t, 14.5f, Ui.INK, true));
        TextView s = Ui.tv(act, sub, 11.5f, Ui.INK_FAINT, false);
        s.setPadding(0, Ui.dp(act, 3), 0, 0);
        tx.addView(s);
        row.addView(tx, new LinearLayout.LayoutParams(0, -2, 1f));
        row.addView(Ui.tv(act, "‹", 17, Ui.INK_FAINT, false));
        row.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { r.run(); }
        });
        if (divider) {
            LinearLayout wrap = Ui.col(act);
            wrap.addView(row);
            View line = new View(act);
            line.setBackgroundColor(0x14FFFFFF);
            wrap.addView(line, new LinearLayout.LayoutParams(-1, 1));
            return wrap;
        }
        return row;
    }
}
