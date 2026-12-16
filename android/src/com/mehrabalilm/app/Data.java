package com.mehrabalilm.app;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;

public class Data {
    public static JSONObject root;
    public static JSONObject mutoon;
    public static JSONArray reciters;
    public static JSONArray quran;
    public static JSONArray pageStart;
    public static JSONObject adhkar;
    public static JSONArray adhkarTabs;
    public static JSONObject matn;
    public static JSONObject content;
    public static JSONArray cities;
    public static JSONObject methods;

    private static boolean loaded = false;

    public static String asset(Context c, String name) {
        try {
            InputStream in = c.getAssets().open(name);
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            int n;
            while ((n = in.read(b)) > 0) bo.write(b, 0, n);
            in.close();
            return new String(bo.toByteArray(), "UTF-8");
        } catch (Exception e) {
            return null;
        }
    }

    public static void init(Context c) {
        if (loaded) return;
        try {
            root = new JSONObject(asset(c, "data.json"));
            adhkarTabs = root.optJSONArray("tabs");
            adhkar = root.optJSONObject("adhkar");
            matn = root.optJSONObject("matn");
            content = root.optJSONObject("content");
            cities = root.optJSONArray("cities");
            methods = root.optJSONObject("methods");
            quran = root.optJSONArray("quran");
            pageStart = root.optJSONArray("pageStart");
            reciters = new JSONArray(asset(c, "reciters.json"));
            mutoon = new JSONObject(asset(c, "mutoon.json"));
            loaded = true;
        } catch (Exception e) {
            loaded = true;
        }
    }

    public static JSONArray surah(int n) {
        try {
            return quran.getJSONObject(n - 1).getJSONArray("a");
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    public static String surahName(int n) {
        try {
            return quran.getJSONObject(n - 1).getString("n");
        } catch (Exception e) {
            return "";
        }
    }

    public static String verse(int s, int a) {
        try {
            JSONArray arr = surah(s);
            return arr.getString(a - 1);
        } catch (Exception e) {
            return "";
        }
    }

    /** 1-based page containing (surah, ayah). */
    public static int pageOf(int s, int a) {
        int page = 1;
        if (pageStart == null) return 1;
        for (int i = 0; i < pageStart.length(); i++) {
            try {
                JSONArray p = pageStart.getJSONArray(i);
                int ps = p.getInt(0), pa = p.getInt(1);
                if (ps < s || (ps == s && pa <= a)) page = i + 1;
                else break;
            } catch (Exception e) {
                break;
            }
        }
        return page;
    }

    public static String stripDiacritics(String s) {
        if (s == null) return "";
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch >= 0x0610 && ch <= 0x061A) continue;
            if (ch >= 0x064B && ch <= 0x065F) continue;
            if (ch == 0x0670 || ch == 0x06D6 || ch == 0x06D7 || ch == 0x06D8 || ch == 0x06D9
                    || ch == 0x06DA || ch == 0x06DB || ch == 0x06DC || ch == 0x06DF || ch == 0x06E0
                    || ch == 0x06E1 || ch == 0x06E2 || ch == 0x06E3 || ch == 0x06E4 || ch == 0x06E7
                    || ch == 0x06E8 || ch == 0x06EA || ch == 0x06EB || ch == 0x06EC || ch == 0x06ED) continue;
            if (ch == 0x0622 || ch == 0x0623 || ch == 0x0625) ch = 0x0627; // alef forms
            if (ch == 0x0649) ch = 0x064A;
            if (ch == 0x0629) ch = 0x0647;
            b.append(ch);
        }
        return b.toString();
    }
}
