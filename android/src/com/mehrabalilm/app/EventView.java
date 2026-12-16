package com.mehrabalilm.app;

import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** المسابقة — حالة مسابقة الذكر. */
public class EventView extends Screen {
    public EventView(MainActivity a) {
        super(a);
        setBackgroundColor(Ui.BG);
        ScrollView sv = new ScrollView(a);
        LinearLayout root = Ui.col(a);
        root.setPadding(Ui.dp(a, 16), Ui.dp(a, 20), Ui.dp(a, 16), Ui.dp(a, 24));

        LinearLayout head = Ui.row(a);
        TextView back = Ui.tv(a, "‹ رجوع", 13, Ui.GOLD, true);
        back.setPadding(0, 0, Ui.dp(a, 10), 0);
        back.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { act.pop(); }
        });
        head.addView(back);
        head.addView(Ui.head(a, "المسابقة", 20, Ui.INK));
        root.addView(head);
        root.addView(Ui.gap(a, 16));

        LinearLayout card = Ui.card(a);
        card.setGravity(Gravity.CENTER);
        card.setPadding(Ui.dp(a, 18), Ui.dp(a, 26), Ui.dp(a, 18), Ui.dp(a, 26));
        card.addView(Ui.iconBox(a, R.drawable.ic_trophy, 56, 0x1AE3C073, Ui.GOLD));
        TextView st = Ui.head(a, "انتهت المسابقة", 22, Ui.GOLD2);
        st.setGravity(Gravity.CENTER);
        st.setPadding(0, Ui.dp(a, 14), 0, 0);
        card.addView(st);
        TextView d = Ui.tv(a, "«وَفِي ذَلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ»\n\nمسابقة الذكر الأولى خلصت. جزى الله كل من شارك خيرًا، وهنعلن المسابقة الجديدة هنا أول ما تبدأ.",
                13, Ui.INK_DIM, false);
        d.setGravity(Gravity.CENTER);
        d.setLineSpacing(Ui.dp(a, 6), 1f);
        d.setPadding(0, Ui.dp(a, 12), 0, 0);
        card.addView(d);
        root.addView(card);

        sv.addView(root);
        addView(sv);
    }
}
