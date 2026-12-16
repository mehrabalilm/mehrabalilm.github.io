package com.mehrabalilm.app;

import android.widget.FrameLayout;

public abstract class Screen extends FrameLayout {
    protected MainActivity act;

    public Screen(MainActivity a) {
        super(a);
        this.act = a;
        setLayoutDirection(android.view.View.LAYOUT_DIRECTION_RTL);
    }

    public void onShow() {}

    public void onHide() {}

    /** Return true when the screen consumed the back press. */
    public boolean onBack() { return false; }
}
