package com.lore.todo;

import android.os.Bundle;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.os.LocaleListCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppearancePlugin.class);
        super.onCreate(savedInstanceState);
        // app in inglese: anche i selettori nativi (data, ora, elenco, colore), qualunque sia la lingua del telefono
        AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags("en-GB"));
        // tema scelto nell'app, non quello del dispositivo
        AppearancePlugin.paint(this, getBridge().getWebView());
    }
}
