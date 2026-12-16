package com.mehrabalilm.app;

import android.content.Context;

import com.batoulapps.adhan.CalculationParameters;
import com.batoulapps.adhan.Coordinates;
import com.batoulapps.adhan.Madhab;
import com.batoulapps.adhan.PrayerTimes;
import com.batoulapps.adhan.Qibla;
import com.batoulapps.adhan.data.DateComponents;

import org.json.JSONObject;

import java.util.Calendar;
import java.util.Date;

public class Prayer {
    public static final String[] NAMES = {"الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"};
    public static final String[] KEYS = {"fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"};

    public static CalculationParameters params(Context c) {
        String key = Prefs.method(c);
        double f = 19.5, i = 17.5;
        int interval = 0;
        try {
            JSONObject m = Data.methods.getJSONObject(key);
            if (m.has("f")) f = m.getDouble("f");
            if (m.has("i")) i = m.getDouble("i");
            if (m.has("im")) interval = m.getInt("im");
        } catch (Exception e) {
            // default: Egyptian General Authority
        }
        CalculationParameters p;
        if (interval > 0) p = new CalculationParameters(f, interval);
        else p = new CalculationParameters(f, i);
        p.madhab = Madhab.SHAFI;
        return p;
    }

    /** Six times (fajr, sunrise, dhuhr, asr, maghrib, isha) for the day containing {@code day}. */
    public static Date[] times(Context c, Date day) {
        try {
            Coordinates co = new Coordinates(Prefs.lat(c), Prefs.lon(c));
            PrayerTimes pt = new PrayerTimes(co, DateComponents.from(day), params(c));
            return new Date[]{pt.fajr, pt.sunrise, pt.dhuhr, pt.asr, pt.maghrib, pt.isha};
        } catch (Exception e) {
            return null;
        }
    }

    public static Date tomorrow(Date d) {
        Calendar cal = Calendar.getInstance();
        cal.setTime(d);
        cal.add(Calendar.DAY_OF_YEAR, 1);
        return cal.getTime();
    }

    /** Index (0..5) of the next upcoming time today, or -1 if all have passed. */
    public static int nextIndex(Date[] t, Date now) {
        if (t == null) return -1;
        for (int i = 0; i < t.length; i++) {
            if (t[i] != null && t[i].after(now)) return i;
        }
        return -1;
    }

    /** Index (0..5) of the time currently in effect, or -1 before fajr. */
    public static int currentIndex(Date[] t, Date now) {
        if (t == null) return -1;
        int cur = -1;
        for (int i = 0; i < t.length; i++) {
            if (t[i] != null && !t[i].after(now)) cur = i;
        }
        return cur;
    }

    public static double qibla(Context c) {
        try {
            Qibla q = new Qibla(new Coordinates(Prefs.lat(c), Prefs.lon(c)));
            return q.direction;
        } catch (Exception e) {
            return 136.0;
        }
    }

    public static String hhmm(Context c, Date d) {
        if (d == null) return "--";
        Calendar cal = Calendar.getInstance();
        cal.setTime(d);
        return Ui.clock(cal.get(Calendar.HOUR_OF_DAY), cal.get(Calendar.MINUTE));
    }
}
