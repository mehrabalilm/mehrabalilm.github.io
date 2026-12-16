package com.mehrabalilm.app;

import android.content.Context;
import android.content.SharedPreferences;

public class Prefs {
    private static SharedPreferences sp(Context c) {
        return c.getSharedPreferences("mehrab", Context.MODE_PRIVATE);
    }

    public static float lat(Context c) { return sp(c).getFloat("lat", 30.0444f); }
    public static float lon(Context c) { return sp(c).getFloat("lon", 31.2357f); }
    public static boolean hasLocation(Context c) { return sp(c).getBoolean("hasLoc", false); }
    public static String cityName(Context c) { return sp(c).getString("city", "القاهرة"); }
    public static String method(Context c) { return sp(c).getString("method", "EG"); }

    public static void setLocation(Context c, double lat, double lon, String name) {
        sp(c).edit().putFloat("lat", (float) lat).putFloat("lon", (float) lon)
                .putBoolean("hasLoc", true).putString("city", name).apply();
    }

    public static void setCity(Context c, String name, double lat, double lon) {
        sp(c).edit().putFloat("lat", (float) lat).putFloat("lon", (float) lon)
                .putString("city", name).apply();
    }

    public static void setMethod(Context c, String m) { sp(c).edit().putString("method", m).apply(); }

    public static boolean notifOn(Context c) { return sp(c).getBoolean("notif", true); }
    public static void setNotif(Context c, boolean v) { sp(c).edit().putBoolean("notif", v).apply(); }

    public static int mushafPage(Context c) { return sp(c).getInt("mpage", 1); }
    public static void setMushafPage(Context c, int p) { sp(c).edit().putInt("mpage", p).apply(); }

    public static int bookmark(Context c) { return sp(c).getInt("bm", 0); }
    public static void setBookmark(Context c, int p) { sp(c).edit().putInt("bm", p).apply(); }

    public static String adhkarDone(Context c) { return sp(c).getString("adhkar", ""); }
    public static void setAdhkarDone(Context c, String v) { sp(c).edit().putString("adhkar", v).apply(); }

    private static String day() {
        java.util.Calendar c = java.util.Calendar.getInstance();
        return c.get(java.util.Calendar.YEAR) + "-" + (c.get(java.util.Calendar.MONTH) + 1) + "-" + c.get(java.util.Calendar.DAY_OF_MONTH);
    }

    public static int wird(Context c) {
        if (!day().equals(sp(c).getString("wirdDay", ""))) return 0;
        return sp(c).getInt("wird", 0);
    }

    public static void setWird(Context c, int v) {
        sp(c).edit().putString("wirdDay", day()).putInt("wird", v).apply();
        if (v > wirdBest(c)) sp(c).edit().putInt("wirdBest", v).apply();
    }

    public static int wirdBest(Context c) { return sp(c).getInt("wirdBest", 0); }
}
