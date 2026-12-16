package com.mehrabalilm.app;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

public class QiblaView extends Screen implements SensorEventListener {
    private Compass compass;
    private TextView deg, heading;
    private SensorManager sm;
    private float azimuth = 0f;
    private boolean hasSensor = false;

    public QiblaView(MainActivity a) {
        super(a);
        setBackgroundColor(Ui.BG);
        LinearLayout col = Ui.col(a);
        col.setPadding(Ui.dp(a, 16), Ui.dp(a, 20), Ui.dp(a, 16), Ui.dp(a, 20));

        LinearLayout head = Ui.row(a);
        TextView back = Ui.tv(a, "‹ رجوع", 14, Ui.GOLD, true);
        back.setPadding(0, 0, Ui.dp(a, 12), 0);
        back.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { act.pop(); }
        });
        head.addView(back);
        head.addView(Ui.tv(a, "اتجاه القبلة", 20, Ui.GOLD_L, true));
        col.addView(head);

        compass = new Compass(a);
        LinearLayout.LayoutParams cl = new LinearLayout.LayoutParams(-1, 0, 1f);
        cl.setMargins(0, Ui.dp(a, 16), 0, Ui.dp(a, 16));
        col.addView(compass, cl);

        deg = Ui.tv(a, "", 16, Ui.GOLD_L, true);
        col.addView(deg);
        heading = Ui.tv(a, "", 12, Ui.MUTED, false);
        heading.setPadding(0, Ui.dp(a, 6), 0, 0);
        col.addView(heading);

        TextView hint = Ui.tv(a, "حرّك الهاتف على شكل ∞ لمعايرة البوصلة، وضعه أفقيًا. الاتجاه يشير إلى الكعبة من موقعك الحالي (" + Prefs.cityName(a) + ").", 11, Ui.MUTED, false);
        hint.setPadding(0, Ui.dp(a, 12), 0, 0);
        hint.setLineSpacing(Ui.dp(a, 4), 1f);
        col.addView(hint);

        addView(col);
        double q = Prayer.qibla(a);
        deg.setText("القبلة على " + Ui.ar("" + Math.round(q)) + "° من الشمال");
    }

    @Override
    public void onShow() {
        sm = (SensorManager) act.getSystemService(Context.SENSOR_SERVICE);
        if (sm == null) return;
        Sensor rot = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (rot == null) rot = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        if (rot != null) {
            hasSensor = true;
            sm.registerListener(this, rot, SensorManager.SENSOR_DELAY_UI);
        }
        compass.invalidate();
    }

    @Override
    public void onHide() {
        if (sm != null) sm.unregisterListener(this);
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        if (e.sensor.getType() == Sensor.TYPE_ROTATION_VECTOR) {
            float[] r = new float[9];
            float[] o = new float[3];
            SensorManager.getRotationMatrixFromVector(r, e.values);
            SensorManager.getOrientation(r, o);
            azimuth = (float) Math.toDegrees(o[0]);
        } else {
            float ax = e.values[0], ay = e.values[1], az = e.values[2];
            azimuth = (float) Math.toDegrees(Math.atan2(ay, ax));
        }
        if (azimuth < 0) azimuth += 360f;
        compass.setAzimuth(azimuth);
        if (heading != null) heading.setText("اتجاه هاتفك: " + Ui.ar("" + Math.round(azimuth)) + "°");
    }

    @Override
    public void onAccuracyChanged(Sensor s, int a) {}

    private class Compass extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        private float az = 0f;
        private final double qibla;

        Compass(Context c) {
            super(c);
            qibla = Prayer.qibla(act);
        }

        void setAzimuth(float a) {
            az = a;
            invalidate();
        }

        @Override
        protected void onDraw(Canvas cv) {
            int w = getWidth(), h = getHeight();
            float cx = w / 2f, cy = h / 2f;
            float r = Math.min(w, h) / 2f - 24;

            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(2f);
            p.setColor(0x55C9A227);
            cv.drawCircle(cx, cy, r, p);
            p.setColor(0x22C9A227);
            cv.drawCircle(cx, cy, r * 0.72f, p);

            p.setStyle(Paint.Style.FILL);
            for (int i = 0; i < 72; i++) {
                double ang = Math.toRadians(i * 5 - az);
                float x1 = cx + (float) (Math.sin(ang) * r);
                float y1 = cy - (float) (Math.cos(ang) * r);
                float rr = (i % 6 == 0) ? r - 14 : r - 6;
                float x2 = cx + (float) (Math.sin(ang) * rr);
                float y2 = cy - (float) (Math.cos(ang) * rr);
                p.setColor(i % 6 == 0 ? Ui.GOLD : 0x55C9A227);
                p.setStrokeWidth(i % 6 == 0 ? 3f : 1.5f);
                p.setStyle(Paint.Style.STROKE);
                cv.drawLine(x1, y1, x2, y2, p);
            }

            // north marker
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xFF9DB3A8);
            double na = Math.toRadians(-az);
            float nx = cx + (float) (Math.sin(na) * (r - 34));
            float ny = cy - (float) (Math.cos(na) * (r - 34));
            cv.drawCircle(nx, ny, 5f, p);

            // qibla needle
            p.setColor(Ui.GOLD);
            double qa = Math.toRadians(qibla - az);
            float ex = cx + (float) (Math.sin(qa) * (r - 40));
            float ey = cy - (float) (Math.cos(qa) * (r - 40));
            p.setStrokeWidth(6f);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            cv.drawLine(cx, cy, ex, ey, p);

            // kaaba dot
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xFFE3C25A);
            cv.drawCircle(ex, ey, 12f, p);
            p.setColor(0xFF07110F);
            cv.drawCircle(ex, ey, 5f, p);

            // center
            p.setColor(0x33C9A227);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.5f);
            cv.drawCircle(cx, cy, 40f, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(Ui.GOLD);
            cv.drawCircle(cx, cy, 5f, p);
        }
    }
}
