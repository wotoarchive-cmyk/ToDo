package com.lore.todo;

import android.app.Activity;
import android.content.Context;
import android.view.Window;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Replica sul lato Android il tema scelto nell'app (src/theme): tema dei dialoghi nativi,
 * sfondo di finestra e barre, e scelta ricordata per il prossimo avvio.
 *
 * Il tema viene scelto esplicitamente (e non con la modalità notte di AppCompat, che la WebView
 * annulla): così non dipende mai dal tema del dispositivo.
 */
@CapacitorPlugin(name = "Appearance")
public class AppearancePlugin extends Plugin {

    private static final String PREFS = "appearance";
    private static final String KEY = "theme";

    private static boolean isLight(Context context) {
        return "light".equals(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "dark"));
    }

    /** Scuro se non è stato scelto altro */
    @SuppressWarnings("deprecation")
    static void paint(Activity activity, android.view.View webView) {
        boolean light = isLight(activity);
        activity.setTheme(light ? R.style.AppTheme_Light : R.style.AppTheme_NoActionBar);
        int color = ContextCompat.getColor(activity, light ? R.color.app_bg_light : R.color.app_bg_dark);
        Window window = activity.getWindow();
        window.getDecorView().setBackgroundColor(color);
        // ignorati da Android 15 in poi (barre trasparenti), necessari sulle versioni precedenti
        window.setStatusBarColor(color);
        window.setNavigationBarColor(color);
        webView.setBackgroundColor(color);
    }

    @PluginMethod
    public void setTheme(PluginCall call) {
        String theme = "light".equals(call.getString("theme")) ? "light" : "dark";
        Activity activity = getActivity();
        activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, theme).apply();
        activity.runOnUiThread(() -> {
            paint(activity, getBridge().getWebView());
            call.resolve();
        });
    }
}
