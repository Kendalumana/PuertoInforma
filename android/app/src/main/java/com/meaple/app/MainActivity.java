package com.meaple.app;

import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import java.io.File;

public class MainActivity extends BridgeActivity {

    private static void deleteDir(File dir) {
        if (dir == null || !dir.exists()) return;
        File[] files = dir.listFiles();
        if (files != null) {
            for (File f : files) {
                if (f.isDirectory()) {
                    deleteDir(f);
                } else {
                    f.delete();
                }
            }
        }
        dir.delete();
    }

    private boolean purgeStaleServiceWorkerOnUpdate() {
        try {
            PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
            long currentUpdate = info.lastUpdateTime;
            SharedPreferences prefs = getSharedPreferences("meaple_app_meta", MODE_PRIVATE);
            long savedUpdate = prefs.getLong("last_update_time", -1L);
            File swDir = new File(getApplicationInfo().dataDir, "app_webview/Default/Service Worker");
            File swLegacyDir = new File(getApplicationInfo().dataDir, "app_webview/Service Worker");

            if (savedUpdate != currentUpdate || swDir.exists() || swLegacyDir.exists()) {
                deleteDir(swDir);
                deleteDir(swLegacyDir);
                deleteDir(new File(getApplicationInfo().dataDir, "app_webview/Default/Cache"));
                deleteDir(new File(getCacheDir(), "WebView"));
                prefs.edit().putLong("last_update_time", currentUpdate).apply();
                return true;
            }
        } catch (Exception ignored) {
            // Continuar arranque normal si falla la limpieza
        }
        return false;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        boolean cachePurged = purgeStaleServiceWorkerOnUpdate();
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        if (cachePurged && getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().clearCache(true);
        }

        View rootView = findViewById(android.R.id.content);
        if (rootView != null) {
            rootView.setBackgroundColor(Color.parseColor("#1A1A1A"));
            ViewCompat.setOnApplyWindowInsetsListener(rootView, (view, windowInsets) -> {
                Insets insets = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                view.setPadding(insets.left, insets.top, insets.right, insets.bottom);
                return windowInsets;
            });
        }
    }
}
