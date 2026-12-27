package ir.soltanshahr.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Button;
import android.widget.LinearLayout;
import android.view.Gravity;
import android.net.Uri;
import java.io.IOException;
import java.io.ByteArrayInputStream;

/** Private origin backed exclusively by APK assets. No JavaScript bridge or network permission. */
public final class GameActivity extends Activity {
    private WebView game;
    private static long lastRendererFailure;
    private static final String START = "https://game.local/index.html";

    private static String contentType(String name) {
        if (name.endsWith(".js")) return "application/javascript";
        if (name.endsWith(".css")) return "text/css";
        if (name.endsWith(".woff2")) return "font/woff2";
        if (name.endsWith(".png")) return "image/png";
        if (name.endsWith(".mp3")) return "audio/mpeg";
        if (name.endsWith(".webp")) return "image/webp";
        if (name.endsWith(".webmanifest")) return "application/manifest+json";
        return "text/html";
    }
    private final class LocalContent extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !START.equals(request.getUrl().toString());
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri=request.getUrl();
            String path=uri.getPath();
            if ("https".equals(uri.getScheme()) && "game.local".equals(uri.getHost()) &&
                    path != null && path.matches("/((art|audio)/)?[a-zA-Z0-9_-]+[.][a-zA-Z0-9]+")) {
                try {
                    String mime=contentType(path);
                    String encoding=(mime.startsWith("text") || mime.startsWith("application")) ? "UTF-8" : null;
                    return new WebResourceResponse(mime, encoding, getAssets().open(path.substring(1)));
                } catch (IOException ignored) { }
            }
            return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
        }
        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            ((FrameLayout)view.getParent()).removeView(view);
            view.destroy();
            game=null;
            long now = android.os.SystemClock.elapsedRealtime();
            if (lastRendererFailure > 0 && now - lastRendererFailure < 90000) {
                // A broken system WebView must never cause an endless restart loop.
                LinearLayout screen = new LinearLayout(GameActivity.this);
                screen.setOrientation(LinearLayout.VERTICAL);
                screen.setGravity(Gravity.CENTER);
                screen.setPadding(40,40,40,40);
                screen.setBackgroundColor(0xff122e27);
                TextView text = new TextView(GameActivity.this);
                text.setText("اجرای بازی متوقف شد. لطفاً Android System WebView را به‌روز کن و دوباره وارد شو.");
                text.setGravity(Gravity.CENTER);
                text.setTextSize(17);
                text.setTextColor(0xffffebce);
                screen.addView(text);
                Button retry = new Button(GameActivity.this);
                retry.setText("تلاش دوباره");
                retry.setOnClickListener(v -> recreate());
                screen.addView(retry);
                setContentView(screen);
            } else {
                lastRendererFailure = now;
                recreate();
            }
            return true;
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root=new FrameLayout(this);
        game=new WebView(this);
        game.setBackgroundColor(0xff122e27);
        WebSettings settings=game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        game.setWebViewClient(new LocalContent());
        root.addView(game);
        if (Build.VERSION.SDK_INT>=30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets)->{
                android.graphics.Insets edges=insets.getInsets(WindowInsets.Type.navigationBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(edges.left,edges.top,edges.right,edges.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        game.loadUrl(START);
    }

    @Override protected void onPause() {
        if (game!=null) game.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (game!=null) game.onResume();
    }
    @Override public void onBackPressed() {
        if (game==null) { finish();return; }
        game.evaluateJavascript("window.gameBack && window.gameBack()", result->{
            if (!"true".equals(result)) moveTaskToBack(true);
        });
    }
    @Override protected void onDestroy() {
        if (game!=null) {
            ((FrameLayout)game.getParent()).removeView(game);
            game.destroy();
        }
        super.onDestroy();
    }
}
