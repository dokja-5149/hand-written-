package studio.penroom.mobile;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;

public final class MainActivity extends Activity {
    private static final int IMAGE = 1, SAVE = 2;
    private WebView editor;
    private ValueCallback<Uri[]> imageCallback;
    private final Exports exports = new Exports();

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        editor = new WebView(this);
        setContentView(editor);
        editor.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        WebSettings settings = editor.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        editor.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
        });
        editor.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                        FileChooserParams params) {
                if (imageCallback != null) imageCallback.onReceiveValue(null);
                imageCallback = callback;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*");
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                startActivityForResult(pick, IMAGE);
                return true;
            }
        });
        editor.addJavascriptInterface(exports, "PenroomFiles");
        editor.loadUrl("file:///android_asset/index.html");
    }

    private void notifyUser(String message) {
        runOnUiThread(() -> Toast.makeText(this, message, Toast.LENGTH_LONG).show());
    }

    // Stage one export at a time. Only Android's system picker chooses the destination.
    public final class Exports {
        private File file;
        private OutputStream stream;

        @JavascriptInterface public synchronized boolean begin() {
            if (file != null) return false;
            try {
                file = File.createTempFile("penroom-", ".tmp", getCacheDir());
                stream = new BufferedOutputStream(new FileOutputStream(file));
                return true;
            } catch (IOException e) {
                clear();
                return false;
            }
        }

        @JavascriptInterface public synchronized boolean append(String encoded) {
            if (stream == null) return false;
            try {
                stream.write(Base64.decode(encoded, Base64.DEFAULT));
                return true;
            } catch (IOException | IllegalArgumentException e) {
                clear();
                return false;
            }
        }

        @JavascriptInterface public synchronized void finish(String name) {
            if (stream == null) return;
            try {
                stream.close();
                stream = null;
            } catch (IOException e) {
                clear();
                notifyUser("Could not prepare export");
                return;
            }
            String type = name.endsWith(".jpg") ? "image/jpeg" :
                name.endsWith(".svg") ? "image/svg+xml" : "application/pdf";
            runOnUiThread(() -> {
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(type);
                save.addCategory(Intent.CATEGORY_OPENABLE);
                save.putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(save, SAVE);
            });
        }

        synchronized void clear() {
            if (stream != null) try { stream.close(); } catch (IOException ignored) {}
            if (file != null) file.delete();
            file = null;
            stream = null;
        }

        synchronized void copyTo(Uri destination) {
            try {
                if (file == null) throw new IOException();
                try (InputStream in = new FileInputStream(file);
                     OutputStream out = getContentResolver().openOutputStream(destination, "wt")) {
                    if (out == null) throw new IOException();
                    byte[] buffer = new byte[65536];
                    int n;
                    while ((n = in.read(buffer)) != -1) out.write(buffer, 0, n);
                }
                notifyUser("Export saved");
            } catch (IOException | SecurityException e) {
                notifyUser("Could not save. Try another folder.");
            } finally {
                clear();
            }
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (request == IMAGE && imageCallback != null) {
            imageCallback.onReceiveValue(uri == null ? null : new Uri[]{uri});
            imageCallback = null;
        } else if (request == SAVE) {
            final Uri target = uri;
            if (target == null) exports.clear();
            else new Thread(() -> exports.copyTo(target)).start();
        }
    }

    @Override protected void onDestroy() {
        editor.removeJavascriptInterface("PenroomFiles");
        editor.destroy();
        super.onDestroy();
    }
}
