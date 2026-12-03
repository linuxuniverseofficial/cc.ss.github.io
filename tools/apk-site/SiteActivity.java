package __PACOTE__;

/* Construtor genérico de APK (tools/apk-site): uma Activity com WebView que serve a pasta do site embutida no APK.
   Sem bibliotecas externas (só o android.jar da plataforma), para compilar com javac + d8, sem Gradle.
   - O site é aberto em https://appassets.androidplatform.net/ (origem segura: WebGL, localStorage, áudio e fetch funcionam
     como num site https). Os arquivos vêm de assets/site/ (shouldInterceptRequest).
   - Link para fora do site abre no navegador do aparelho.
   - Ponte JavaScript (nome configurável, padrão "AndroidApp"): isApp(), exit()/exitGame(), save(nome,texto)/saveFile(nome,texto).
   - Voltar: volta no histórico do site; sem histórico, fecha (API 33+ usa OnBackInvokedCallback, exigido pelo voltar preditivo).
   Valores entre __ __ são trocados pelo build-apk.sh. */

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;

public class SiteActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final boolean FULLSCREEN = __TELA_CHEIA__;
    static final String START = "__INICIO__";
    static final String BRIDGE = "__PONTE__";
    WebView web;
    Object backCallback;

    static final HashMap<String, String> MIME = new HashMap<>();
    static {
        String[][] m = {
            {"html", "text/html"}, {"htm", "text/html"}, {"js", "text/javascript"}, {"mjs", "text/javascript"},
            {"cjs", "text/javascript"}, {"css", "text/css"}, {"json", "application/json"}, {"map", "application/json"},
            {"webmanifest", "application/manifest+json"}, {"txt", "text/plain"}, {"md", "text/plain"}, {"xml", "application/xml"},
            {"csv", "text/csv"}, {"png", "image/png"}, {"jpg", "image/jpeg"}, {"jpeg", "image/jpeg"}, {"gif", "image/gif"},
            {"webp", "image/webp"}, {"avif", "image/avif"}, {"svg", "image/svg+xml"}, {"ico", "image/x-icon"},
            {"mp3", "audio/mpeg"}, {"ogg", "audio/ogg"}, {"oga", "audio/ogg"}, {"wav", "audio/wav"}, {"m4a", "audio/mp4"},
            {"aac", "audio/aac"}, {"flac", "audio/flac"}, {"mp4", "video/mp4"}, {"webm", "video/webm"},
            {"woff", "font/woff"}, {"woff2", "font/woff2"}, {"ttf", "font/ttf"}, {"otf", "font/otf"},
            {"wasm", "application/wasm"}, {"glb", "model/gltf-binary"}, {"gltf", "model/gltf+json"},
            {"bin", "application/octet-stream"}, {"zip", "application/zip"}, {"pdf", "application/pdf"}
        };
        for (String[] p : m) MIME.put(p[0], p[1]);
    }

    static String mime(String path) {
        int i = path.lastIndexOf('.');
        String ext = i < 0 ? "" : path.substring(i + 1).toLowerCase();
        String t = MIME.get(ext);
        return t != null ? t : "application/octet-stream";
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window win = getWindow();
        win.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String p = u.getPath();
                if (p == null || p.isEmpty()) p = "/";
                if (p.endsWith("/")) p = p + "index.html";
                try {
                    InputStream in = getAssets().open("site" + p);
                    WebResourceResponse res = new WebResourceResponse(mime(p), null, in);
                    HashMap<String, String> h = new HashMap<>();
                    h.put("Cache-Control", "no-cache");
                    h.put("Access-Control-Allow-Origin", "*");
                    res.setResponseHeaders(h);
                    return res;
                } catch (IOException e) {
                    WebResourceResponse nf = new WebResourceResponse("text/plain", "utf-8",
                        new ByteArrayInputStream(("404: " + p).getBytes(StandardCharsets.UTF_8)));
                    nf.setStatusCodeAndReasonPhrase(404, "Not Found");
                    return nf;
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), BRIDGE);
        setContentView(web);
        if (FULLSCREEN) immersive(); else padForBars();
        registerBack();
        web.loadUrl("https://" + HOST + "/" + START);
    }

    /* tela cheia imersiva: some barra de status e de navegação; voltam com um deslize e somem de novo */
    void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    /* sem tela cheia: o Android 15+ desenha o app por baixo das barras (edge-to-edge); aqui o site ganha margem do tamanho delas */
    void padForBars() {
        if (Build.VERSION.SDK_INT < 30) return;
        web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return in;
            }
        });
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && FULLSCREEN) immersive();
    }

    void goBackOrClose() {
        if (web != null && web.canGoBack()) web.goBack(); else finish();
    }

    void registerBack() {
        if (Build.VERSION.SDK_INT >= 33) {
            android.window.OnBackInvokedCallback cb = new android.window.OnBackInvokedCallback() {
                @Override public void onBackInvoked() { goBackOrClose(); }
            };
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, cb);
            backCallback = cb;
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { goBackOrClose(); }

    @Override
    protected void onPause() { super.onPause(); if (web != null) web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); if (web != null) web.onResume(); if (FULLSCREEN) immersive(); }

    @Override
    protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }

    /* salva texto em Downloads (Android 10+ via MediaStore; antes, na pasta de downloads do próprio app) */
    boolean saveText(String name, String text) {
        try {
            byte[] data = text.getBytes(StandardCharsets.UTF_8);
            String safe = name.replaceAll("[\\\\/:*?\"<>|]", "_");
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/octet-stream");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) return false;
                OutputStream o = getContentResolver().openOutputStream(u);
                if (o == null) return false;
                o.write(data); o.close();
            } else {
                File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null) return false;
                FileOutputStream o = new FileOutputStream(new File(dir, safe));
                o.write(data); o.close();
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public class Bridge {
        @JavascriptInterface public boolean isApp() { return true; }
        @JavascriptInterface public int androidVersion() { return Build.VERSION.SDK_INT; }
        @JavascriptInterface public void exit() { runOnUiThread(new Runnable() { public void run() { finishAndRemoveTask(); } }); }
        @JavascriptInterface public void exitGame() { exit(); }
        @JavascriptInterface public boolean save(String name, String text) { return saveText(name, text); }
        @JavascriptInterface public boolean saveFile(String name, String text) { return saveText(name, text); }
    }
}
