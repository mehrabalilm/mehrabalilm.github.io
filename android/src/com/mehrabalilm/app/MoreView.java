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
        root.setPadding(Ui.dp(a, 16), Ui.dp(a, 20), Ui.dp(a, 16), Ui.dp(a, 24));
        TextView title = Ui.tv(a, "المزيد", 22, Ui.GOLD_L, true);
        root.addView(title);
        root.addView(Ui.gap(a, 14));

        root.addView(item("المواقيت وطريقة الحساب", "اختيار المدينة وطريقة حساب المواقيت", new Runnable() {
            public void run() { act.push(new TimesView(act)); }
        }));
        root.addView(Ui.gap(a, 10));
        root.addView(item("اتجاه القبلة", "بوصلة نحو الكعبة من موقعك", new Runnable() {
            public void run() { act.push(new QiblaView(act)); }
        }));
        root.addView(Ui.gap(a, 10));
        root.addView(item("تحفة الأطفال", "الأبواب والنظم والشرح", new Runnable() {
            public void run() { act.push(new MatnView(act, "tuhfa")); }
        }));
        root.addView(Ui.gap(a, 10));
        root.addView(item("المقدمة الجزرية", "الأبواب والنظم والشرح", new Runnable() {
            public void run() { act.push(new MatnView(act, "jaz")); }
        }));
        root.addView(Ui.gap(a, 10));
        root.addView(item("مكتبة المتون", "كتب المتون: قائمة الكتب والأقسام وقراءة النص", new Runnable() {
            public void run() { act.push(new MutoonView(act)); }
        }));
        root.addView(Ui.gap(a, 10));
        root.addView(item("إعدادات التطبيق", "الإشعار الثابت، الصلاحيات، عن التطبيق", new Runnable() {
            public void run() { act.push(new SettingsView(act)); }
        }));

        sv.addView(root);
        addView(sv);
    }

    private LinearLayout item(String t, String sub, final Runnable r) {
        LinearLayout c = Ui.card(act);
        TextView tt = Ui.tv(act, t, 16, Ui.TEXT, true);
        TextView ss = Ui.tv(act, sub, 12, Ui.MUTED, false);
        ss.setPadding(0, Ui.dp(act, 4), 0, 0);
        c.addView(tt);
        c.addView(ss);
        c.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { r.run(); }
        });
        return c;
    }
}
