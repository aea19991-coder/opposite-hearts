package com.oppositehearts.game;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/** Отдаёт файл с переносом сохранений тому приложению, которое игрок выбрал в окне «Поделиться». Больше ничего через него не видно */
public final class ShareProvider extends ContentProvider {
    @Override
    public boolean onCreate() {
        return true;
    }

    private File file(Uri u) throws FileNotFoundException {
        String n = u.getLastPathSegment();
        Context c = getContext();
        if (c == null || n == null || !n.matches("OppositeHearts_[\\w-]+\\.txt")) throw new FileNotFoundException(String.valueOf(u));
        return new File(new File(c.getCacheDir(), "share"), n);
    }

    @Override
    public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public String getType(Uri u) {
        return "text/plain";
    }

    @Override
    public Cursor query(Uri u, String[] want, String where, String[] args, String order) {
        try {
            File f = file(u);
            MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
            c.addRow(new Object[]{f.getName(), f.length()});
            return c;
        } catch (FileNotFoundException e) {
            return null;
        }
    }

    /** Имя файла, который игрок выбрал сам */
    static String nameOf(Context c, Uri u) {
        try (Cursor q = c.getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (q != null && q.moveToFirst() && q.getString(0) != null) return q.getString(0);
        } catch (RuntimeException e) {
            return "";
        }
        return "";
    }

    @Override
    public Uri insert(Uri u, ContentValues v) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int update(Uri u, ContentValues v, String where, String[] args) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int delete(Uri u, String where, String[] args) {
        throw new UnsupportedOperationException();
    }
}
