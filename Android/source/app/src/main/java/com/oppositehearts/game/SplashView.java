package com.oppositehearts.game;

import android.annotation.SuppressLint;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.util.DisplayMetrics;
import android.view.View;

import java.io.IOException;
import java.io.InputStream;

/** Экран запуска: рисунок меню и название стоят там же, где в самом меню, поэтому оно продолжает заставку без скачка */
@SuppressLint("ViewConstructor")
final class SplashView extends View {
    private final Paint smooth = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);
    private final Bitmap picture, logo;
    private final RectF to = new RectF();
    private int safeTop;

    SplashView(Context c) {
        super(c);
        DisplayMetrics m = getResources().getDisplayMetrics();
        boolean tall = m.heightPixels > m.widthPixels;
        picture = asset(tall ? "art/s_menu_tall.jpg" : "art/s_menu.jpg", Math.max(m.widthPixels, m.heightPixels));
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inScaled = false;
        logo = BitmapFactory.decodeResource(getResources(), R.drawable.logo, o);
        setClickable(true); // нажатия не проходят к игре, пока она не готова
    }

    /** Тот же рисунок, что в игре. На небольшом экране он читается вдвое мельче: так быстрее, а на вид то же самое */
    private Bitmap asset(String name, int screen) {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inSampleSize = screen <= 1344 ? 2 : 1;
        try (InputStream in = getContext().getAssets().open(name)) {
            return BitmapFactory.decodeStream(in, null, o);
        } catch (IOException | OutOfMemoryError e) {
            return null;
        }
    }

    void setSafeTop(int px) {
        safeTop = px;
        invalidate();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        float w = getWidth(), h = getHeight(), dp = getResources().getDisplayMetrics().density;
        canvas.drawColor(getContext().getColor(R.color.night));
        if (picture != null) {
            float k = Math.max(w / picture.getWidth(), h / picture.getHeight()), pw = picture.getWidth() * k, ph = picture.getHeight() * k;
            to.set((w - pw) / 2, (h - ph) / 2, (w + pw) / 2, (h + ph) / 2);
            canvas.drawBitmap(picture, null, to, smooth);
        }
        if (logo == null) return;
        /* Те же размеры, что у #logo в shell.html. Поля logo.png по 80 точек, само название 1520 */
        float size = w < h ? Math.min(w * .86f, 560 * dp) : h < 480 * dp ? Math.min(w * .56f, h * .8f) : Math.min(820 * dp, Math.min(w * .8f, h * .76f));
        float k = size / 1520, lw = logo.getWidth() * k, lh = logo.getHeight() * k, top = Math.max(h * .036f, safeTop) + (w < h ? h * .01f : 0) - 80 * k;
        to.set((w - lw) / 2, top, (w + lw) / 2, top + lh);
        canvas.drawBitmap(logo, null, to, smooth);
    }
}
